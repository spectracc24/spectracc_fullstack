export type ApiResult<T = Record<string, unknown>> = { ok: boolean; status: number; data: T & { error?: string; field?: string } };
export async function api<T = Record<string, unknown>>(url: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown): Promise<ApiResult<T>> {
  const r = await fetch(url, { method, credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: body === undefined ? (method === 'DELETE' ? undefined : '{}') : JSON.stringify(body) });
  if (r.status === 401) { location.href = '/admin/login'; }
  return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) } as ApiResult<T>;
}
/** Shrinks an image in the browser (max side, WebP) so uploads stay small on the free plan. */
export async function shrinkImage(file: File, maxSide = 1600): Promise<Blob> {
  const bmp = await createImageBitmap(file), s = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  for (const q of [0.85, 0.72, 0.6, 0.45]) {
    const b = await new Promise<Blob | null>(res => c.toBlob(res, 'image/webp', q));
    if (b && b.type === 'image/webp' && b.size <= 1_400_000) return b;
    if (b && b.type !== 'image/webp') { const j = await new Promise<Blob | null>(res => c.toBlob(res, 'image/jpeg', q)); if (j && j.size <= 1_400_000) return j; }
  }
  throw new Error('This image is too large even after shrinking. Please choose a smaller one.');
}
export async function uploadMedia(scope: string, blob: Blob): Promise<{ key: string; url: string; bytes: number }> {
  const r = await fetch('/api/admin/media?scope=' + scope, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': blob.type }, body: blob });
  const d = await r.json().catch(() => ({})) as { error?: string; key: string; url: string; bytes: number }; if (!r.ok) throw new Error(d.error || 'Upload failed.'); return d;
}
