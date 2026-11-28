export function fmtDate(d?: string | null): string {
  if (!d) return '';
  const m = String(d).match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/);
  if (!m) return String(d);
  if (!m[2]) return m[1];
  const dt = new Date(Date.UTC(+m[1], +m[2] - 1, +(m[3] || 1)));
  return dt.toLocaleDateString('en-GB', m[3]
    ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }
    : { month: 'short', year: 'numeric', timeZone: 'UTC' });
}
export const paras = (t?: string | null) => String(t || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
export const parseJson = <T,>(s: string | null | undefined, fallback: T): T => { try { return s ? JSON.parse(s) as T : fallback; } catch { return fallback; } };
// Media lives in R2. By default it is served by the /media route (every hit runs the Worker and counts toward the free 100,000 requests/day).
// Set MEDIA_BASE_URL (an R2 custom domain) in production so files are served by R2/CDN directly. Set once per request from db().
let mediaBase = '';
export const setMediaBase = (u?: string) => { mediaBase = /^https:\/\/[^\s/]+(\/[^\s]*)?$/.test(u || '') ? (u as string).replace(/\/+$/, '') : ''; };
export const mediaUrl = (key?: string | null) => (key ? (mediaBase ? `${mediaBase}/${key}` : '/media/' + key) : null);
