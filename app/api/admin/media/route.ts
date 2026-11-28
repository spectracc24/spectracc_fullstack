import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { randomToken } from '@/lib/crypto';
import { HttpError } from '@/lib/validate';
export const dynamic = 'force-dynamic';

// Upload: PUT-style raw body, e.g. POST /api/admin/media?scope=team with Content-Type: image/webp. The browser shrinks images before sending
// (free plan: small files keep R2 and bandwidth low). The server re-checks type, size and the file's real signature; it never trusts the name.
const SCOPES = ['team', 'projects', 'cases', 'publications', 'courses', 'misc'];
const KINDS: Record<string, { ext: string; kind: 'image' | 'file'; dir: string; max: number; sig: (b: Uint8Array) => boolean }> = {
  'image/webp': { ext: 'webp', kind: 'image', dir: 'img', max: 1_500_000, sig: b => str4(b, 0) === 'RIFF' && str4(b, 8) === 'WEBP' },
  'image/jpeg': { ext: 'jpg', kind: 'image', dir: 'img', max: 1_500_000, sig: b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  'image/png': { ext: 'png', kind: 'image', dir: 'img', max: 1_500_000, sig: b => b[0] === 0x89 && str4(b, 1) === 'PNG\r' },
  'application/pdf': { ext: 'pdf', kind: 'file', dir: 'files', max: 15_000_000, sig: b => str4(b, 0) === '%PDF' }
};
const str4 = (b: Uint8Array, o: number) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);

export const POST = adminRoute(async ({ req, env, db, log }) => {
  const scope = new URL(req.url).searchParams.get('scope') || 'misc';
  if (!SCOPES.includes(scope)) throw new HttpError(400, 'Unknown scope.');
  const type = (req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase(), k = KINDS[type];
  if (!k) throw new HttpError(415, 'Only WebP, JPEG, PNG images and PDF files are accepted.');
  const declared = Number(req.headers.get('content-length') || 0); if (declared > k.max) throw new HttpError(413, `File is too large (max ${Math.round(k.max / 1e6 * 10) / 10} MB).`);
  const buf = new Uint8Array(await req.arrayBuffer());
  if (!buf.length) throw new HttpError(400, 'Empty file.'); if (buf.length > k.max) throw new HttpError(413, `File is too large (max ${Math.round(k.max / 1e6 * 10) / 10} MB).`);
  if (!k.sig(buf)) throw new HttpError(400, 'The file content does not match its type.');
  if (!env.MEDIA) throw new HttpError(500, 'File storage is not configured.');
  const key = `${k.dir}/${scope}/${randomToken(12)}.${k.ext}`;
  await env.MEDIA.put(key, buf, { httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' } });
  await db.prepare('INSERT INTO media (key,kind,mime,bytes) VALUES (?,?,?,?)').bind(key, k.kind, type, buf.length).run();
  await log('media_upload', `${key} ${buf.length}B`);
  return json({ key, url: '/media/' + key, bytes: buf.length }, 201);
}, { raw: true });
