import { getCloudflareContext } from '@opennextjs/cloudflare';
// Serves files stored in R2. Only img/ and files/ keys are served, with safe headers; cached for a year (a replaced file gets a new key).
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { env } = await getCloudflareContext({ async: true });
  const key = (await params).key.join('/');
  if (!env.MEDIA || key.includes('..') || !/^(img|files)\//.test(key)) return new Response('Not found', { status: 404 });
  const obj = await env.MEDIA.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  const h = new Headers(); obj.writeHttpMetadata(h);
  h.set('etag', obj.httpEtag); h.set('cache-control', 'public, max-age=31536000, immutable'); h.set('x-content-type-options', 'nosniff');
  if ((h.get('content-type') || '').startsWith('image/')) h.set('content-security-policy', "default-src 'none'; sandbox");
  return new Response(obj.body, { headers: h });
}
