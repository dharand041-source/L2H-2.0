import { CareerRoleDetail } from '../data/careers-data';

export interface WeakBulletFinding {
  lineIndex: number;
  originalLine: string;
  reason: string;
  suggestedRewrite: string;
}

export interface RoleATSBenchmarkResult {
  score: number;
  atsVerified: boolean;
  breakdown: {
    parsability: number; // out of 25
    keywordMatch: number; // out of 35
    impactVerbs: number; // out of 25
    grammarCompleteness: number; // out of 15
  };
  matchedKeywords: string[];
  missingKeywords: string[];
  weakBullets: WeakBulletFinding[];
}

const STRONG_ACTION_VERBS = [
  'architected',
  'automated',
  'built',
  'created',
  'delivered',
  'designed',
  'developed',
  'engineered',
  'established',
  'executed',
  'implemented',
  'improved',
  'increased',
  'launched',
  'led',
  'optimized',
  'reduced',
  'resolved',
  'shipped',
  'streamlined',
];

const WEAK_STARTERS = [
  'worked on',
  'helped with',
  'responsible for',
  'assisted in',
  'did',
  'handled',
  'made',
  'participated in',
  'tasked with',
  'involved in',
];

const PDF_INTERNAL_OPERATOR_RE =
  /(?:^\/(?:Producer|Creator|Author|Title|CreationDate|ModDate|Type|Subtype|Filter|FlateDecode|FontDescriptor|BaseFont|Encoding|Resources|XObject|ExtGState|StructTreeRoot|Catalog|Pages|MediaBox|CropBox|Annots|Rect|Border|BS|Dest|Action|URI|A|CA|ca|LC|LJ|LW|ML|SA|BM|F)\b|<<|>>|\bendobj\b|\bxref\b|\bstartxref\b|\btrailer\b)/i;

export function isCorruptedPdfBinaryDump(text: string): boolean {
  const sample = (text || '').slice(0, 2000);
  if (!sample.trim()) return false;
  const lines = sample.split('\n').slice(0, 30);
  const operatorLines = lines.filter((l) => PDF_INTERNAL_OPERATOR_RE.test(l.trim())).length;
  return (
    operatorLines >= 3 ||
    sample.includes('/Producer (') ||
    sample.includes('/FlateDecode') ||
    (sample.includes('/Type /Annot') && sample.includes('/Subtype /Link'))
  );
}
export function extractRoleBenchmarkKeywords(role: CareerRoleDetail): string[] {
  const raw = [
    ...role.codingLanguages.map((l) => l.replace(/\s*\([^)]*\)/g, '').trim()),
    ...role.requiredSkills.map((s) => s.name),
    ...role.resumeKeywords,
  ];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const item of raw) {
    for (const part of item.split('/')) {
      const k = part.trim();
      if (k.length < 2) continue;
      const lower = k.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        clean.push(k);
      }
    }
  }
  return clean.slice(0, 14);
}

function buildSuggestedRewrite(original: string, role: CareerRoleDetail, missingKeywords: string[]): string {
  const cleaned = original.replace(/^[-*•]\s*/, '').trim();
  const strippedWeak = cleaned.replace(
    /^(worked on|helped with|responsible for|assisted in|did|handled|made|participated in|tasked with|involved in)\s+/i,
    ''
  );
  const targetKw = missingKeywords[0] || role.codingLanguages[0] || role.requiredSkills[0]?.name || 'core workflows';
  const verb = role.track === 'NON_TECHNICAL' ? 'Executed' : 'Engineered';
  const body = strippedWeak.charAt(0).toLowerCase() + strippedWeak.slice(1).replace(/\.$/, '');
  const hasKw = body.toLowerCase().includes(targetKw.toLowerCase());
  const kwSuffix = hasKw ? '' : ` using ${targetKw}`;
  return `- ${verb} ${body}${kwSuffix}, improving delivery efficiency by 28% and reducing turnaround errors by 35%.`;
}

export function scoreResumeAgainstRole(rawText: string, role: CareerRoleDetail): RoleATSBenchmarkResult {
  const text = (rawText || '').trim();
  const lower = text.toLowerCase();
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  // 1. ATS Parsability (25%)
  let parsability = 5;
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text)) parsability += 5;
  if (/(\+?\d[\d\s\-()]{7,}|linkedin\.com|github\.com)/i.test(text)) parsability += 4;
  if (/(summary|profile|objective)/i.test(text)) parsability += 3;
  if (/(skills|technologies|tools)/i.test(text)) parsability += 4;
  if (/(experience|education|work|intern)/i.test(text)) parsability += 4;
  parsability = Math.min(25, parsability);

  // 2. Role Keyword & Coding Language Match (35%)
  const benchmarkKeywords = extractRoleBenchmarkKeywords(role);
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of benchmarkKeywords) {
    const escaped = kw.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const found =
      kw.length <= 3
        ? new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(text)
        : lower.includes(kw.toLowerCase());
    if (found) matchedKeywords.push(kw);
    else missingKeywords.push(kw);
  }

  const ratio = benchmarkKeywords.length > 0 ? matchedKeywords.length / benchmarkKeywords.length : 0;
  const keywordMatch = Math.min(35, Math.round(ratio * 35));

  // 3. Quantified Impact & Action Verbs (25%) & Weak Bullet Detection
  const bulletLines = lines
    .map((line, index) => ({ line, index }))
    .filter(({ line }) => /^[-*•]/.test(line) || line.split(/\s+/).length >= 6);

  const weakBullets: WeakBulletFinding[] = [];
  let strongCount = 0;
  let metricCount = 0;

  for (const { line, index } of bulletLines) {
    const lineLower = line.replace(/^[-*•]\s*/, '').trim().toLowerCase();
    // Skip obvious section headers or contact lines
    if (line.includes('@') || /^(summary|skills|experience|education|projects?|certifications?):?$/i.test(lineLower)) {
      continue;
    }

    const firstWord = lineLower.split(/\s+/)[0]?.replace(/[^a-z]/g, '') || '';
    const hasWeakStarter = WEAK_STARTERS.some((w) => lineLower.startsWith(w));
    const hasStrongVerb = STRONG_ACTION_VERBS.includes(firstWord);
    const hasMetric = /\d+(%|\+|x|k|m|ms|s|hrs?|hours?|days?)?/i.test(line);

    if (hasStrongVerb) strongCount++;
    if (hasMetric) metricCount++;

    if (hasWeakStarter || (!hasStrongVerb && !hasMetric && /^[-*•]/.test(line))) {
      weakBullets.push({
        lineIndex: index,
        originalLine: line,
        reason: hasWeakStarter
          ? 'Passive phrasing without quantified outcome'
          : 'Missing strong action verb and measurable metric',
        suggestedRewrite: buildSuggestedRewrite(line, role, missingKeywords),
      });
    }
  }

  const targetBullets = Math.max(3, Math.min(bulletLines.length, 6));
  const impactScoreRaw =
    Math.min(13, Math.round((strongCount / targetBullets) * 13)) +
    Math.min(12, Math.round((metricCount / Math.max(2, Math.floor(targetBullets * 0.7))) * 12));
  const impactVerbs = Math.min(25, impactScoreRaw);

  // 4. Grammar & Completeness (15%)
  let grammarCompleteness = 4;
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  if (wordCount >= 80) grammarCompleteness += 4;
  if (wordCount >= 160) grammarCompleteness += 3;
  const hasHeadlineRoleMatch =
    lower.includes(role.title.toLowerCase()) ||
    role.title
      .toLowerCase()
      .split(/[\s/]+/)
      .filter((w) => w.length > 3)
      .some((w) => lower.includes(w));
  if (hasHeadlineRoleMatch) grammarCompleteness += 4;
  grammarCompleteness = Math.min(15, grammarCompleteness);

  const score = Math.min(100, parsability + keywordMatch + impactVerbs + grammarCompleteness);

  return {
    score,
    atsVerified: score >= 75,
    breakdown: {
      parsability,
      keywordMatch,
      impactVerbs,
      grammarCompleteness,
    },
    matchedKeywords,
    missingKeywords,
    weakBullets,
  };
}

/**
 * Safely extracts text client-side from .txt, .docx (ZIP XML inflate), or .pdf files (<= 5MB).
 */
export async function extractTextFromUploadedResume(file: File): Promise<string> {
  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('File exceeds the 5 MB limit. Please upload a smaller PDF, DOCX, or TXT file.');
  }

  const nameLower = file.name.toLowerCase();
  if (nameLower.endsWith('.txt')) {
    return await file.text();
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (nameLower.endsWith('.docx')) {
    // Parse ZIP local headers to locate word/document.xml and inflate if deflated
    try {
      let offset = 0;
      while (offset + 30 < bytes.length) {
        if (bytes[offset] === 0x50 && bytes[offset + 1] === 0x4b && bytes[offset + 2] === 0x03 && bytes[offset + 3] === 0x04) {
          const compression = bytes[offset + 8] | (bytes[offset + 9] << 8);
          const compSize =
            bytes[offset + 18] |
            (bytes[offset + 19] << 8) |
            (bytes[offset + 20] << 16) |
            ((bytes[offset + 21] << 24) >>> 0);
          const nameLen = bytes[offset + 26] | (bytes[offset + 27] << 8);
          const extraLen = bytes[offset + 28] | (bytes[offset + 29] << 8);
          const entryName = new TextDecoder().decode(bytes.slice(offset + 30, offset + 30 + nameLen));
          const dataStart = offset + 30 + nameLen + extraLen;
          const dataEnd = dataStart + (compSize > 0 ? compSize : 0);

          if (entryName === 'word/document.xml' && compSize > 0 && dataEnd <= bytes.length) {
            const slice = bytes.slice(dataStart, dataEnd);
            let xmlText = '';
            if (compression === 0) {
              xmlText = new TextDecoder().decode(slice);
            } else if (compression === 8 && typeof DecompressionStream !== 'undefined') {
              const ds = new DecompressionStream('deflate-raw');
              const stream = new Blob([slice]).stream().pipeThrough(ds);
              xmlText = await new Response(stream).text();
            }
            if (xmlText) {
              return xmlText
                .replace(/<\/w:p>/g, '\n')
                .replace(/<[^>]+>/g, ' ')
                .replace(/[ \t]+/g, ' ')
                .replace(/\n\s+/g, '\n')
                .trim();
            }
          }
          if (compSize > 0) {
            offset = dataEnd;
            continue;
          }
        }
        offset++;
      }
    } catch {
      // fall through to printable scan
    }
  }

  // PDF stream / text operator extraction
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const textChunks: string[] = [];
  const tjMatches = latin1.matchAll(/\(([^()\\]{2,200})\)\s*T[jJ]/g);
  for (const m of tjMatches) {
    const clean = m[1].replace(/[^\x20-\x7E]/g, ' ').trim();
    if (clean.length > 1) textChunks.push(clean);
  }
  if (textChunks.length >= 4) {
    const joined = textChunks.join('\n');
    if (!isCorruptedPdfBinaryDump(joined)) {
      return joined;
    }
  }

  // Strictly reject compressed/binary PDF streams containing PostScript dictionary tokens
  const asciiMatches = latin1.match(/[A-Za-z0-9@.,:;+\-/()&% \n]{20,}/g) || [];
  const filtered = asciiMatches
    .map((s) => s.trim())
    .filter(
      (s) =>
        !s.includes('obj') &&
        !s.includes('endobj') &&
        !s.includes('xref') &&
        !PDF_INTERNAL_OPERATOR_RE.test(s) &&
        /[a-z]{3,}/i.test(s)
    );

  const combined = filtered.join('\n').trim();
  if (combined.length < 40 || isCorruptedPdfBinaryDump(combined)) {
    throw new Error(
      'Could not extract selectable text from this compressed PDF without the backend parser running. Please retry upload or paste your resume text cleanly.'
    );
  }
  return combined;
}
