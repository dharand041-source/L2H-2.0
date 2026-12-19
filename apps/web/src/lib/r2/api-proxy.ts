/**
 * Shared server-side FastAPI proxy helper for `/api/r2/*` Next.js Route Handlers.
 * Attempts FastAPI (`API_URL` or `http://127.0.0.1:8000`) with a short timeout and
 * lets callers fall back cleanly to deterministic TypeScript logic if offline.
 */

export function getFastApiOrigin(): string {
  return (process.env.API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
}

export async function forwardToFastApiV1(
  fullV1Path: string,
  init: RequestInit = {},
  timeoutMs = 2000
): Promise<Response | null> {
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
