import zlib from 'zlib';
import { createHash } from 'crypto';

export interface ServerExtractedPreviewBlock {
  type: 'heading' | 'paragraph' | 'list_item';
  level?: number;
  align?: 'left' | 'center' | 'right' | 'justify';
  runs: Array<{ text: string; bold?: boolean; italic?: boolean; underline?: boolean }>;
}

export interface ServerBinaryExtractResult {
  ok: boolean;
  status: 'PARSED' | 'NEEDS_OCR' | 'EMPTY' | 'CORRUPTED' | 'UNSUPPORTED';
  file_name: string;
  file_type: 'PDF' | 'DOCX' | 'TXT';
  file_size_bytes: number;
  checksum: string;
  raw_text: string;
  preview_blocks: ServerExtractedPreviewBlock[];
  is_scanned_pdf: boolean;
  needs_ocr: boolean;
  error?: string;
}

const PDF_OP_NOISE_RE =
  /^(?:\/(?:Producer|Creator|Author|Title|CreationDate|ModDate|Type|Subtype|Filter|FlateDecode|FontDescriptor|BaseFont|Encoding|Resources|XObject|ExtGState|StructTreeRoot|Catalog|Pages|MediaBox|CropBox|Annots|Rect|Border|BS|Dest|Action|URI|A|CA|ca|LC|LJ|LW|ML|SA|BM|F)\b|<<|>>|\d+\s+\d+\s+obj|\bendobj\b|\bxref\b|\bstartxref\b|\btrailer\b)/i;

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(parseInt(n, 10) || 32))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, h) => String.fromCodePoint(parseInt(h, 16) || 32));
}

export function buildTextPreviewBlocks(rawText: string): ServerExtractedPreviewBlock[] {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const blocks: ServerExtractedPreviewBlock[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (
      /^(SUMMARY|OBJECTIVE|PROFILE|SKILLS|TECHNICAL SKILLS|EXPERIENCE|WORK EXPERIENCE|EDUCATION|PROJECTS|CERTIFICATIONS|ACHIEVEMENTS):?$/i.test(
        trimmed
      )
    ) {
      blocks.push({
        type: 'heading',
        level: 2,
        runs: [{ text: trimmed, bold: true }],
      });
    } else if (/^[-*•]\s+/.test(trimmed)) {
      blocks.push({
        type: 'list_item',
        runs: [{ text: trimmed.replace(/^[-*•]\s+/, '') }],
      });
    } else {
      blocks.push({
        type: 'paragraph',
        runs: [{ text: trimmed }],
      });
    }
    if (blocks.length >= 400) break;
  }

  return blocks;
}

function inflateSafe(buf: Buffer): Buffer | null {
  try {
    return zlib.inflateSync(buf);
  } catch {
    try {
      return zlib.inflateRawSync(buf);
    } catch {
      return null;
    }
  }
}

function parseHexUnicode(hexStr: string): string {
  const clean = hexStr.replace(/\s+/g, '');
  if (!clean) return '';
  if (clean.length <= 2) {
    return String.fromCharCode(parseInt(clean, 16));
  }
  let out = '';
  const padded = clean.length % 4 === 0 ? clean : clean.padStart(Math.ceil(clean.length / 4) * 4, '0');
  for (let i = 0; i < padded.length; i += 4) {
    const code = parseInt(padded.slice(i, i + 4), 16);
    if (code === 0xfeff) continue;
    if (code >= 0x20 || code === 0x09 || code === 0x0a) {
      out += String.fromCharCode(code);
    }
  }
  return out;
}

function extractCMapFromStream(text: string, cmap: Map<string, string>): void {
  if (!text.includes('beginbfchar') && !text.includes('beginbfrange')) return;

  const bfCharBlocks = text.matchAll(/beginbfchar([\s\S]*?)endbfchar/g);
  for (const m of bfCharBlocks) {
    const pairs = m[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g);
    for (const p of pairs) {
      cmap.set(p[1].toUpperCase(), parseHexUnicode(p[2]));
    }
  }

  const bfRangeBlocks = text.matchAll(/beginbfrange([\s\S]*?)endbfrange/g);
  for (const m of bfRangeBlocks) {
    const body = m[1];
    const arrayRanges = body.matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\[([^\]]+)\]/g);
    for (const ar of arrayRanges) {
      const start = parseInt(ar[1], 16);
      const end = parseInt(ar[2], 16);
      const padLen = ar[1].length;
      const targets = Array.from(ar[3].matchAll(/<([0-9a-fA-F]+)>/g)).map((t) => parseHexUnicode(t[1]));
      for (let code = start, idx = 0; code <= end && idx < targets.length; code++, idx++) {
        const key = code.toString(16).toUpperCase().padStart(padLen, '0');
        cmap.set(key, targets[idx]);
      }
    }

    const simpleRanges = body.matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g);
    for (const sr of simpleRanges) {
      const start = parseInt(sr[1], 16);
      const end = parseInt(sr[2], 16);
      const padLen = sr[1].length;
      let dst = parseInt(sr[3], 16);
      if (end - start > 512) continue;
      for (let code = start; code <= end; code++, dst++) {
        const key = code.toString(16).toUpperCase().padStart(padLen, '0');
        cmap.set(key, String.fromCodePoint(dst));
      }
    }
  }
}

function unescapePdfLiteral(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    const next = raw[i + 1];
    if (next === undefined) break;
    if (next === 'n') {
      out += '\n';
      i++;
    } else if (next === 'r') {
      out += '\r';
      i++;
    } else if (next === 't') {
      out += '\t';
      i++;
    } else if (next === 'b' || next === 'f') {
      i++;
    } else if (next === '(' || next === ')' || next === '\\') {
      out += next;
      i++;
    } else if (/[0-7]/.test(next)) {
      const octMatch = raw.slice(i + 1, i + 4).match(/^[0-7]{1,3}/);
      if (octMatch) {
        out += String.fromCharCode(parseInt(octMatch[0], 8));
        i += octMatch[0].length;
      }
    } else if (next === '\n' || next === '\r') {
      if (next === '\r' && raw[i + 2] === '\n') i++;
      i++;
    } else {
      out += next;
      i++;
    }
  }
  return out;
}

function decodePdfHexString(hexRaw: string, cmap: Map<string, string>): string {
  const clean = hexRaw.replace(/\s+/g, '').toUpperCase();
  if (!clean) return '';

  if (clean.startsWith('FEFF')) {
    return parseHexUnicode(clean.slice(4));
  }

  if (cmap.size > 0) {
    // Try 4-hex-digit CID lookup (Identity-H / Google Docs Skia PDFs)
    if (clean.length % 4 === 0) {
      let mapped = '';
      let hits = 0;
      for (let i = 0; i < clean.length; i += 4) {
        const key4 = clean.slice(i, i + 4);
        const val = cmap.get(key4);
        if (val !== undefined) {
          mapped += val;
          hits++;
        }
      }
      if (hits > 0) return mapped;
    }
    // Try 2-hex-digit lookup
    if (clean.length % 2 === 0) {
      let mapped = '';
      let hits = 0;
      for (let i = 0; i < clean.length; i += 2) {
        const key2 = clean.slice(i, i + 2);
        const val = cmap.get(key2);
        if (val !== undefined) {
          mapped += val;
          hits++;
        }
      }
      if (hits > 0) return mapped;
    }
  }

  // Fallback ASCII decode if printable
  if (clean.length % 2 === 0) {
    let ascii = '';
    for (let i = 0; i < clean.length; i += 2) {
      const byte = parseInt(clean.slice(i, i + 2), 16);
      if (byte >= 0x20 && byte <= 0x7e) {
        ascii += String.fromCharCode(byte);
      }
    }
    if (ascii.length >= clean.length / 4) return ascii;
  }

  return '';
}

function readBalancedPdfParen(src: string, openIdx: number): { value: string; nextIdx: number } {
  let i = openIdx + 1;
  let depth = 1;
  let raw = '';
  while (i < src.length && depth > 0) {
    const ch = src[i];
    if (ch === '\\') {
      raw += ch;
      if (i + 1 < src.length) {
        raw += src[i + 1];
        i += 2;
        continue;
      }
      i++;
      break;
    }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) {
        i++;
        break;
      }
    }
    raw += ch;
    i++;
  }
  return { value: unescapePdfLiteral(raw), nextIdx: i };
}

function extractTextFromContentStream(streamText: string, cmap: Map<string, string>): string[] {
  const lines: string[] = [];
  let searchPos = 0;

  while (searchPos < streamText.length) {
    const btIdx = streamText.indexOf('BT', searchPos);
    if (btIdx === -1) break;
    const beforeBt = btIdx === 0 ? ' ' : streamText[btIdx - 1];
    const afterBt = btIdx + 2 >= streamText.length ? ' ' : streamText[btIdx + 2];
    if (!/\s/.test(beforeBt) || !/\s/.test(afterBt)) {
      searchPos = btIdx + 2;
      continue;
    }

    const etIdx = streamText.indexOf('ET', btIdx + 2);
    const blockEnd = etIdx === -1 ? streamText.length : etIdx;
    const content = streamText.slice(btIdx + 2, blockEnd);
    searchPos = blockEnd + 2;

    let currentLine = '';
    let i = 0;

    while (i < content.length) {
      const ch = content[i];

      if (ch === '(') {
        const { value, nextIdx } = readBalancedPdfParen(content, i);
        i = nextIdx;
        while (i < content.length && /\s/.test(content[i])) i++;
        if (content.startsWith('Tj', i)) {
          currentLine += value;
          i += 2;
        } else if (content[i] === "'" || content[i] === '"') {
          currentLine += value;
          if (currentLine.trim()) {
            lines.push(currentLine.trim());
            currentLine = '';
          }
          i++;
        }
        continue;
      }

      if (ch === '<' && content[i + 1] !== '<') {
        const closeAng = content.indexOf('>', i + 1);
        if (closeAng !== -1) {
          const hex = content.slice(i + 1, closeAng);
          i = closeAng + 1;
          while (i < content.length && /\s/.test(content[i])) i++;
          if (content.startsWith('Tj', i)) {
            currentLine += decodePdfHexString(hex, cmap);
            i += 2;
          }
          continue;
        }
      }

      if (ch === '[') {
        let j = i + 1;
        let arrayLine = '';
        while (j < content.length && content[j] !== ']') {
          const ach = content[j];
          if (ach === '(') {
            const { value, nextIdx } = readBalancedPdfParen(content, j);
            arrayLine += value;
            j = nextIdx;
          } else if (ach === '<' && content[j + 1] !== '<') {
            const endA = content.indexOf('>', j + 1);
            if (endA === -1) break;
            arrayLine += decodePdfHexString(content.slice(j + 1, endA), cmap);
            j = endA + 1;
          } else if (ach === '-' || (ach >= '0' && ach <= '9')) {
            let k = j + 1;
            while (k < content.length && /[0-9.]/.test(content[k])) k++;
            const kern = parseFloat(content.slice(j, k));
            if (!Number.isNaN(kern) && kern <= -120 && !arrayLine.endsWith(' ')) {
              arrayLine += ' ';
            }
            j = k;
          } else {
            j++;
          }
        }
        if (content[j] === ']') j++;
        while (j < content.length && /\s/.test(content[j])) j++;
        if (content.startsWith('TJ', j)) {
          currentLine += arrayLine;
          i = j + 2;
          continue;
        }
        i = j;
        continue;
      }

      // Line movement operators: Td, TD, T*, Tm
      if (ch === 'T' && (i === 0 || /\s/.test(content[i - 1]))) {
        const nextCh = content[i + 1];
        const afterCh = content[i + 2] || ' ';
        if ((nextCh === 'd' || nextCh === 'D' || nextCh === '*' || nextCh === 'm') && /\s/.test(afterCh)) {
          if (currentLine.trim()) {
            lines.push(currentLine.trim());
            currentLine = '';
          }
          i += 2;
          continue;
        }
      }

      i++;
    }

    if (currentLine.trim()) {
      lines.push(currentLine.trim());
    }
  }

  return lines.filter((l) => l.length > 0 && !PDF_OP_NOISE_RE.test(l));
}

function extractPdfTextNode(buf: Buffer): { text: string; isScanned: boolean } {
  const latin1 = buf.toString('latin1');
  const decompressedStreams: string[] = [];
  const cmap = new Map<string, string>();

  let pos = 0;
  while (pos < buf.length) {
    const streamIdx = latin1.indexOf('stream', pos);
    if (streamIdx === -1) break;

    let dataStart = streamIdx + 6;
    if (buf[dataStart] === 0x0d && buf[dataStart + 1] === 0x0a) dataStart += 2;
    else if (buf[dataStart] === 0x0a || buf[dataStart] === 0x0d) dataStart += 1;
    else {
      pos = streamIdx + 6;
      continue;
    }

    const endIdx = latin1.indexOf('endstream', dataStart);
    if (endIdx === -1) break;

    // Trim trailing newline right before endstream
    let dataEnd = endIdx;
    if (dataEnd > dataStart && buf[dataEnd - 1] === 0x0a) dataEnd--;
    if (dataEnd > dataStart && buf[dataEnd - 1] === 0x0d) dataEnd--;

    const dictWindow = latin1.slice(Math.max(0, streamIdx - 300), streamIdx);
    const slice = buf.subarray(dataStart, dataEnd);

    let textChunk: string | null = null;
    if (/\/FlateDecode\b/i.test(dictWindow) || slice[0] === 0x78) {
      const inflated = inflateSafe(slice);
      if (inflated) {
        textChunk = inflated.toString('latin1');
      }
    } else if (!/\/DCTDecode|\/JPXDecode/i.test(dictWindow)) {
      textChunk = slice.toString('latin1');
    }

    if (textChunk) {
      extractCMapFromStream(textChunk, cmap);
      if (textChunk.includes('BT') && textChunk.includes('ET')) {
        decompressedStreams.push(textChunk);
      }
    }

    pos = endIdx + 9;
  }

  const allLines: string[] = [];
  for (const st of decompressedStreams) {
    allLines.push(...extractTextFromContentStream(st, cmap));
  }

  if (allLines.length === 0) {
    // Uncompressed BT..ET fallback outside stream blocks
    allLines.push(...extractTextFromContentStream(latin1, cmap));
  }

  const cleaned = allLines
    .map((l) => l.replace(/[^\x20-\x7E\u00A0-\u024F\u2013\u2014\u2022]+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 0 && !PDF_OP_NOISE_RE.test(l) && /[A-Za-z0-9]/.test(l));

  const joined = cleaned.join('\n').trim();
  const alphaCount = (joined.match(/[A-Za-z]/g) || []).length;
  return {
    text: joined,
    isScanned: alphaCount < 25,
  };
}

function extractZipEntry(buf: Buffer, entryTarget: string): Buffer | null {
  // Prefer Central Directory (handles data-descriptor entries where local compSize is 0)
  let cdPos = -1;
  for (let i = Math.max(0, buf.length - 65560); i <= buf.length - 22; i++) {
    if (buf[i] === 0x50 && buf[i + 1] === 0x4b && buf[i + 2] === 0x05 && buf[i + 3] === 0x06) {
      cdPos = buf.readUInt32LE(i + 16);
      break;
    }
  }

  if (cdPos >= 0 && cdPos < buf.length) {
    let p = cdPos;
    while (p + 46 <= buf.length) {
      if (buf[p] !== 0x50 || buf[p + 1] !== 0x4b || buf[p + 2] !== 0x01 || buf[p + 3] !== 0x02) break;
      const compression = buf.readUInt16LE(p + 10);
      const compSize = buf.readUInt32LE(p + 20);
      const nameLen = buf.readUInt16LE(p + 28);
      const extraLen = buf.readUInt16LE(p + 30);
      const commentLen = buf.readUInt16LE(p + 32);
      const localHeaderOffset = buf.readUInt32LE(p + 42);
      const fileName = buf.subarray(p + 46, p + 46 + nameLen).toString('utf8');

      if (fileName === entryTarget && localHeaderOffset + 30 <= buf.length) {
        const lhNameLen = buf.readUInt16LE(localHeaderOffset + 26);
        const lhExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
        const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
        const dataSlice = buf.subarray(dataStart, dataStart + compSize);
        if (compression === 0) return dataSlice;
        if (compression === 8) return zlib.inflateRawSync(dataSlice);
      }

      p += 46 + nameLen + extraLen + commentLen;
    }
  }

  return null;
}

function extractDocxTextAndBlocks(buf: Buffer): { text: string; blocks: ServerExtractedPreviewBlock[] } {
  const xmlBuf = extractZipEntry(buf, 'word/document.xml');
  if (!xmlBuf) {
    throw new Error('Could not locate word/document.xml inside DOCX archive.');
  }

  const xml = xmlBuf.toString('utf8');
  const blocks: ServerExtractedPreviewBlock[] = [];
  const textLines: string[] = [];

  const paragraphs = xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g);
  for (const pm of paragraphs) {
    const pXml = pm[0];
    const isHeading = /<w:pStyle\s+w:val="Heading/i.test(pXml);
    const isList = /<w:numPr\b/i.test(pXml);
    const runsXml = pXml.matchAll(/<w:r\b[\s\S]*?<\/w:r>/g);
    const runs: Array<{ text: string; bold?: boolean }> = [];
    let fullPara = '';

    for (const rm of runsXml) {
      const rStr = rm[0];
      const bold = /<w:b(?:\s+w:val="true")?\s*\/>/i.test(rStr);
      const tMatches = rStr.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g);
      let runTxt = '';
      for (const tm of tMatches) {
        runTxt += decodeXmlEntities(tm[1]);
      }
      if (/<w:tab\b/.test(rStr)) runTxt += ' ';
      if (/<w:br\b/.test(rStr)) runTxt += '\n';
      if (runTxt) {
        runs.push({ text: runTxt, bold: bold || isHeading });
        fullPara += runTxt;
      }
    }

    const cleanLine = fullPara.replace(/\s+/g, ' ').trim();
    if (!cleanLine) continue;

    if (isList) {
      textLines.push(`- ${cleanLine}`);
      blocks.push({ type: 'list_item', runs: [{ text: cleanLine }] });
    } else if (isHeading || /^(SUMMARY|SKILLS|EXPERIENCE|EDUCATION|PROJECTS|CERTIFICATIONS):?$/i.test(cleanLine)) {
      textLines.push(cleanLine);
      blocks.push({ type: 'heading', level: 2, runs: [{ text: cleanLine, bold: true }] });
    } else {
      textLines.push(cleanLine);
      blocks.push({ type: 'paragraph', runs: runs.length > 0 ? runs : [{ text: cleanLine }] });
    }
  }

  return {
    text: textLines.join('\n').trim(),
    blocks: blocks.slice(0, 400),
  };
}

export function extractResumeBinaryOnServer(
  buffer: Buffer,
  fileName: string,
  mimeType?: string | null
): ServerBinaryExtractResult {
  const safeName = fileName || 'resume.txt';
  const lower = safeName.toLowerCase();
  const checksum = createHash('sha256').update(buffer).digest('hex');

  if (buffer.length === 0) {
    return {
      ok: false,
      status: 'EMPTY',
      file_name: safeName,
      file_type: lower.endsWith('.pdf') ? 'PDF' : lower.endsWith('.docx') ? 'DOCX' : 'TXT',
      file_size_bytes: 0,
      checksum,
      raw_text: '',
      preview_blocks: [],
      is_scanned_pdf: false,
      needs_ocr: false,
      error: 'Uploaded file is empty (0 bytes).',
    };
  }

  if (lower.endsWith('.pdf') || (mimeType || '').includes('pdf') || buffer.subarray(0, 5).toString('latin1') === '%PDF-') {
    if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
      return {
        ok: false,
        status: 'CORRUPTED',
        file_name: safeName,
        file_type: 'PDF',
        file_size_bytes: buffer.length,
        checksum,
        raw_text: '',
        preview_blocks: [],
        is_scanned_pdf: false,
        needs_ocr: false,
        error: 'Uploaded file does not have a valid %PDF header.',
      };
    }

    const { text, isScanned } = extractPdfTextNode(buffer);
    if (isScanned || text.trim().length < 20) {
      return {
        ok: false,
        status: 'NEEDS_OCR',
        file_name: safeName,
        file_type: 'PDF',
        file_size_bytes: buffer.length,
        checksum,
        raw_text: text,
        preview_blocks: [],
        is_scanned_pdf: true,
        needs_ocr: true,
        error:
          'No selectable text could be extracted from this PDF (it may be scanned or use unsupported font encoding). Please paste your resume text cleanly or upload a DOCX/TXT file.',
      };
    }

    return {
      ok: true,
      status: 'PARSED',
      file_name: safeName,
      file_type: 'PDF',
      file_size_bytes: buffer.length,
      checksum,
      raw_text: text,
      preview_blocks: buildTextPreviewBlocks(text),
      is_scanned_pdf: false,
      needs_ocr: false,
    };
  }

  if (lower.endsWith('.docx') || (mimeType || '').includes('wordprocessingml')) {
    try {
      const { text, blocks } = extractDocxTextAndBlocks(buffer);
      if (text.trim().length < 15) {
        return {
          ok: false,
          status: 'EMPTY',
          file_name: safeName,
          file_type: 'DOCX',
          file_size_bytes: buffer.length,
          checksum,
          raw_text: '',
          preview_blocks: [],
          is_scanned_pdf: false,
          needs_ocr: false,
          error: 'DOCX document appears empty.',
        };
      }
      return {
        ok: true,
        status: 'PARSED',
        file_name: safeName,
        file_type: 'DOCX',
        file_size_bytes: buffer.length,
        checksum,
        raw_text: text,
        preview_blocks: blocks,
        is_scanned_pdf: false,
        needs_ocr: false,
      };
    } catch {
      return {
        ok: false,
        status: 'CORRUPTED',
        file_name: safeName,
        file_type: 'DOCX',
        file_size_bytes: buffer.length,
        checksum,
        raw_text: '',
        preview_blocks: [],
        is_scanned_pdf: false,
        needs_ocr: false,
        error: 'Unable to open DOCX archive. Please upload a valid .docx, .pdf, or .txt file.',
      };
    }
  }

  if (lower.endsWith('.txt') || (mimeType || '').startsWith('text/')) {
    const text = buffer.toString('utf8').trim();
    if (text.length < 15) {
      return {
        ok: false,
        status: 'EMPTY',
        file_name: safeName,
        file_type: 'TXT',
        file_size_bytes: buffer.length,
        checksum,
        raw_text: '',
        preview_blocks: [],
        is_scanned_pdf: false,
        needs_ocr: false,
        error: 'Text file is empty or too short.',
      };
    }
    return {
      ok: true,
      status: 'PARSED',
      file_name: safeName,
      file_type: 'TXT',
      file_size_bytes: buffer.length,
      checksum,
      raw_text: text,
      preview_blocks: buildTextPreviewBlocks(text),
      is_scanned_pdf: false,
      needs_ocr: false,
    };
  }

  return {
    ok: false,
    status: 'UNSUPPORTED',
    file_name: safeName,
    file_type: 'TXT',
    file_size_bytes: buffer.length,
    checksum,
    raw_text: '',
    preview_blocks: [],
    is_scanned_pdf: false,
    needs_ocr: false,
    error: 'Unsupported format. Please upload PDF, DOCX, or TXT.',
  };
}
