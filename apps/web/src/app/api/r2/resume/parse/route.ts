import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApi } from '@/lib/r2/api-proxy';
import { extractR2SkillsTS } from '@/lib/r2/r2-engine';
import { parseResumeContent, computeNormalizedTextHash } from '@/lib/resume/resume-parser';
import { extractResumeBinaryOnServer } from '@/lib/resume/server-binary-extractor';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      const rawText = formData.get('raw_text') as string | null;
      const resolved = await resolveServerLearner(request, formData.get('user_id') as string | null);
      if (!resolved.authenticated) {
        return NextResponse.json({ ok: false, error: resolved.error }, { status: resolved.status || 401 });
      }
      const userId = resolved.learnerKey;

      if (file && file.size > MAX_BYTES) {
        return NextResponse.json(
          { ok: false, status: 'UNSUPPORTED', error: 'File exceeds 5 MB limit.' },
          { status: 413 }
        );
      }

      // Forward multipart upload directly to FastAPI PyMuPDF / python-docx engine
      const forwardForm = new FormData();
      forwardForm.append('user_id', userId);
      if (file) forwardForm.append('file', file, file.name);
      if (rawText) forwardForm.append('raw_text', rawText);

      const apiRes = await forwardToFastApi('/resume/parse', {
        method: 'POST',
        headers: buildFastApiAuthHeaders(resolved),
        body: forwardForm,
      }, 25000);

      if (apiRes) {
        const data = await apiRes.json();
        return NextResponse.json(data, { status: apiRes.status });
      }

      // Fallback when FastAPI is offline (e.g., standalone Next.js runtime)
      if (rawText && rawText.trim().length >= 15) {
        const parsed = parseResumeContent(rawText);
        const skills = extractR2SkillsTS(rawText, 'RESUME');
        return NextResponse.json({
          ok: true,
          status: 'PARSED',
          file_name: 'pasted_resume.txt',
          file_type: 'TXT',
          file_size_bytes: rawText.length,
          checksum: computeNormalizedTextHash(rawText),
          raw_text: rawText,
          extracted_text_length: rawText.length,
          contact: parsed.contact,
          education: parsed.education,
          experience: parsed.experience,
          projects: parsed.projects,
          total_years_experience: parsed.totalYearsExperience,
          extracted_skills: skills,
          section_detection: parsed.sectionDetection,
          is_scanned_pdf: false,
          needs_ocr: false,
          extractor: 'nextjs-fallback',
        });
      }

      if (file) {
        const buffer = Buffer.from(await file.arrayBuffer());
        const extracted = extractResumeBinaryOnServer(buffer, file.name, file.type);
        if (!extracted.ok) {
          return NextResponse.json(
            {
              ok: false,
              status: extracted.status,
              file_name: extracted.file_name,
              file_type: extracted.file_type,
              needs_ocr: extracted.needs_ocr,
              is_scanned_pdf: extracted.is_scanned_pdf,
              error: extracted.error || 'Could not parse uploaded resume.',
              extractor: 'nextjs-binary-zlib',
            },
            { status: 400 }
          );
        }

        const parsed = parseResumeContent(extracted.raw_text);
        const skills = extractR2SkillsTS(extracted.raw_text, 'RESUME');
        return NextResponse.json({
          ok: true,
          status: 'PARSED',
          resume_id: `local-${extracted.checksum.slice(0, 16)}`,
          file_name: extracted.file_name,
          file_type: extracted.file_type,
          file_size_bytes: extracted.file_size_bytes,
          checksum: extracted.checksum,
          raw_text: extracted.raw_text,
          extracted_text_length: extracted.raw_text.length,
          preview_blocks: extracted.preview_blocks,
          contact: parsed.contact,
          education: parsed.education,
          experience: parsed.experience,
          projects: parsed.projects,
          certifications: [],
          total_years_experience: parsed.totalYearsExperience,
          extracted_skills: skills,
          section_detection: parsed.sectionDetection,
          is_scanned_pdf: false,
          needs_ocr: false,
          extractor: 'nextjs-binary-zlib',
        });
      }
    }

    // JSON raw_text fallback
    const body = await request.json();
    const resolved = await resolveServerLearner(request, body?.user_id);
    if (!resolved.authenticated) {
      return NextResponse.json({ ok: false, error: resolved.error }, { status: resolved.status || 401 });
    }
    const apiRes = await forwardToFastApi('/resume/parse-text', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildFastApiAuthHeaders(resolved),
      },
      body: JSON.stringify({ ...body, user_id: resolved.learnerKey }),
    });

    if (apiRes) {
      const data = await apiRes.json();
      return NextResponse.json(data, { status: apiRes.status });
    }

    const text = String(body.raw_text || '');
    if (text.trim().length < 15) {
      return NextResponse.json({ ok: false, status: 'EMPTY', error: 'Resume text is empty or too short.' }, { status: 400 });
    }
    const parsed = parseResumeContent(text);
    const skills = extractR2SkillsTS(text, 'RESUME');
    return NextResponse.json({
      ok: true,
      status: 'PARSED',
      file_name: body.file_name || 'pasted_resume.txt',
      file_type: 'TXT',
      file_size_bytes: text.length,
      checksum: computeNormalizedTextHash(text),
      raw_text: text,
      extracted_text_length: text.length,
      contact: parsed.contact,
      education: parsed.education,
      experience: parsed.experience,
      projects: parsed.projects,
      total_years_experience: parsed.totalYearsExperience,
      extracted_skills: skills,
      section_detection: parsed.sectionDetection,
      is_scanned_pdf: false,
      needs_ocr: false,
      extractor: 'nextjs-fallback',
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Resume parsing failed.' },
      { status: 500 }
    );
  }
}
