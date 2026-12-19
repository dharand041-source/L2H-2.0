import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { forwardToFastApi } from '@/lib/r2/api-proxy';

export const dynamic = 'force-dynamic';

export async function GET() {
  const apiRes = await forwardToFastApi('/evaluation/report');
  if (apiRes && apiRes.ok) {
    return NextResponse.json(await apiRes.json());
  }

  // Fallback: read generated report directly from apps/api/eval/evaluation_report.json
  const candidates = [
    path.resolve(process.cwd(), 'apps/api/eval/evaluation_report.json'),
    path.resolve(process.cwd(), '../api/eval/evaluation_report.json'),
    path.resolve(process.cwd(), '../../apps/api/eval/evaluation_report.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return NextResponse.json(JSON.parse(fs.readFileSync(p, 'utf-8')));
    }
  }

  return NextResponse.json({ error: 'Evaluation report not found.' }, { status: 404 });
}
