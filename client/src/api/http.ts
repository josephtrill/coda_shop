const BASE = import.meta.env.VITE_API_URL ?? '';

// Uploaded product photos come back as /api/uploads/..., which need the API address in production.
export const assetUrl = (path: string) => (path.startsWith('data:') || path.startsWith('blob:') ? path : `${BASE}${path}`);

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method: options.method ?? 'GET',
      credentials: 'include',
      // FormData (photo uploads) sets its own content type; everything else is JSON.
      headers: options.body === undefined || options.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
      body: options.body === undefined ? undefined : options.body instanceof FormData ? options.body : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, 'Can’t reach the server. Check that the API is running on port 4000.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`);
  return data as T;
}
