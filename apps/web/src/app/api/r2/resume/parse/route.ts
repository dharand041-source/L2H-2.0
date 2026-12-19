import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApi } from '@/lib/r2/api-proxy';
import { extractR2SkillsTS } from '@/lib/r2/r2-engine';
import { parseResumeContent, computeNormalizedTextHash } from '@/lib/resume/resume-parser';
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
        const nameLower = file.name.toLowerCase();
        if (!nameLower.endsWith('.pdf') && !nameLower.endsWith('.docx') && !nameLower.endsWith('.txt')) {
          return NextResponse.json(
            { ok: false, status: 'UNSUPPORTED', error: 'Unsupported format. Upload PDF, DOCX, or TXT.' },
            { status: 400 }
          );
        }
        if (file.size === 0) {
          return NextResponse.json(
            { ok: false, status: 'EMPTY', error: 'Uploaded file is empty (0 bytes).' },
            { status: 400 }
          );
        }
        return NextResponse.json(
          {
            ok: false,
            status: 'UNAVAILABLE',
            error: 'Python PDF/DOCX extractor (FastAPI :8000) is offline. Start `npm run dev:api` or paste resume text.',
          },
          { status: 503 }
        );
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
