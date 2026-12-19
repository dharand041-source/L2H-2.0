/**
 * Shared server-side FastAPI proxy helper for `/api/r2/*` Next.js Route Handlers.
 * Attempts FastAPI (`API_URL` or `http://127.0.0.1:8000`) with a short timeout and
 * lets callers fall back cleanly to deterministic TypeScript logic if offline.
 */

export function isRemoteBackendConfigured(): boolean {
  if (process.env.API_URL && process.env.API_URL.trim().length > 0) {
    return true;
  }
  // On Vercel serverless without an explicit external API_URL, 127.0.0.1:8000 is not running.
  if (process.env.VERCEL) {
    return false;
  }
  return true;
}

export function getFastApiOrigin(): string {
  return (process.env.API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
}

export async function forwardToFastApiV1(
  fullV1Path: string,
  init: RequestInit = {},
  timeoutMs = 2000
): Promise<Response | null> {
  if (!isRemoteBackendConfigured()) {
    return null;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const cleanPath = fullV1Path.startsWith('/') ? fullV1Path : `/${fullV1Path}`;
    const res = await fetch(`${getFastApiOrigin()}/api/v1${cleanPath}`, {
      ...init,
      signal: controller.signal,
      cache: 'no-store',
    });
    return res;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function forwardToFastApi(
  path: string,
  init: RequestInit = {},
  timeoutMs = 1500
): Promise<Response | null> {
  return forwardToFastApiV1(`/r2${path}`, init, timeoutMs);
}
