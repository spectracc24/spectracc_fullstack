'use client';
import { useRef, useState, type ReactNode } from 'react';
import { shrinkImage, uploadMedia } from './api';

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (<label className="adm-f"><span>{label}</span>{children}{hint && <small className="muted">{hint}</small>}{error && <small className="adm-err" role="alert">{error}</small>}</label>);
}
/** One text item per line group: add, edit, remove, reorder with arrows. */
export function StringList({ label, items, onChange, hint, error, placeholder }: { label: string; items: string[]; onChange: (v: string[]) => void; hint?: string; error?: string; placeholder?: string }) {
  const set = (i: number, v: string) => onChange(items.map((x, j) => (j === i ? v : x)));
  const move = (i: number, d: number) => { const n = [...items], j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  return (<fieldset className="adm-list"><legend>{label}</legend>{hint && <small className="muted">{hint}</small>}
    {items.map((x, i) => (<div className="adm-li" key={i}><input value={x} placeholder={placeholder} aria-label={`${label} ${i + 1}`} onChange={e => set(i, e.target.value)} />
      <button type="button" className="adm-ib" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
      <button type="button" className="adm-ib" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1}>↓</button>
      <button type="button" className="adm-ib" aria-label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</button></div>))}
    <button type="button" className="btn btn-o adm-add" onClick={() => onChange([...items, ''])}>Add</button>{error && <small className="adm-err" role="alert">{error}</small>}</fieldset>);
}
export function TagsInput({ label, tags, onChange, hint, error }: { label: string; tags: string[]; onChange: (v: string[]) => void; hint?: string; error?: string }) {
  const [t, setT] = useState('');
  const add = () => { const v = t.trim(); if (v && !tags.includes(v)) onChange([...tags, v]); setT(''); };
  return (<Field label={label} hint={hint} error={error}><div className="adm-tags">{tags.map(x => <span className="tag" key={x}>{x}<button type="button" aria-label={`Remove ${x}`} onClick={() => onChange(tags.filter(y => y !== x))}>✕</button></span>)}
    <input value={t} placeholder="Type and press Enter" onChange={e => setT(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } }} onBlur={add} /></div></Field>);
}
export function ImageField({ label, scope, value, onChange, error, hint }: { label: string; scope: string; value: string | null; onChange: (key: string | null) => void; error?: string; hint?: string }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), inp = useRef<HTMLInputElement>(null);
  async function pick(f?: File) {
    if (!f) return; setErr(''); setBusy(true);
    try { if (!/^image\/(png|jpe?g|webp|gif|avif)$/.test(f.type)) throw new Error('Choose a PNG, JPEG or WebP image.'); const up = await uploadMedia(scope, await shrinkImage(f)); onChange(up.key); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Upload failed.'); } finally { setBusy(false); if (inp.current) inp.current.value = ''; }
  }
  return (<div className="adm-f"><span>{label}</span>
    <div className="adm-img">{value ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={'/media/' + value} alt="" /> : <div className="adm-img-ph">No image</div>}
      <div className="adm-img-act"><input ref={inp} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e => pick(e.target.files?.[0])} />
        <button type="button" className="btn btn-o" disabled={busy} onClick={() => inp.current?.click()}>{busy ? 'Uploading…' : value ? 'Replace' : 'Choose image'}</button>
        {value && <button type="button" className="btn btn-o" onClick={() => onChange(null)}>Remove</button>}</div></div>
    {hint && <small className="muted">{hint}</small>}{(err || error) && <small className="adm-err" role="alert">{err || error}</small>}</div>);
}
