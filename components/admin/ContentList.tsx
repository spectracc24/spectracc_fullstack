'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from './api';
export type CRow = { id: number; title: string; sub?: string; state: 'draft' | 'published'; badges?: string[] };
/** Generic list for modules with publish_state + sort_order: reorder, publish/unpublish, edit, delete. */
export function ContentList({ base, noun, rows, addLabel }: { base: string; noun: string; rows: CRow[]; addLabel: string }) {
  const router = useRouter(), [list, setList] = useState(rows), [msg, setMsg] = useState('');
  async function move(i: number, d: number) {
    const j = i + d; if (j < 0 || j >= list.length) return; const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; setList(n);
    const r = await api(`/api/admin/${base}/reorder`, 'POST', { ids: n.map(x => x.id) }); if (!r.ok) { setMsg(r.data.error || 'Could not save the order.'); setList(list); } else setMsg('');
  }
  async function toggle(x: CRow) {
    const next = x.state === 'published' ? 'draft' : 'published', r = await api(`/api/admin/${base}/${x.id}`, 'PATCH', { publish_state: next });
    if (r.ok) { setList(list.map(y => (y.id === x.id ? { ...y, state: next } : y))); setMsg(''); } else setMsg(r.data.error || 'Failed.');
  }
  async function del(x: CRow) {
    if (!confirm(`Delete "${x.title}"? This cannot be undone.`)) return;
    const r = await api(`/api/admin/${base}/${x.id}`, 'DELETE'); if (r.ok) { setList(list.filter(y => y.id !== x.id)); router.refresh(); } else setMsg(r.data.error || 'Failed.');
  }
  return (<section className="adm-sec"><div className="adm-sec-h"><h2>{list.length} {noun}</h2><Link className="btn btn-p" href={`/admin/${base}/new`}>{addLabel}</Link></div>
    {msg && <p className="adm-err" role="alert">{msg}</p>}
    {!list.length ? <p className="muted">Nothing here yet.</p> : (<table className="adm-table"><thead><tr><th>Title</th><th>Details</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead><tbody>
      {list.map((x, i) => (<tr key={x.id}><td><Link href={`/admin/${base}/${x.id}`}><b>{x.title}</b></Link>{(x.badges || []).map(b => <span key={b} className="chip ghost">{b}</span>)}</td><td>{x.sub}</td>
        <td><button type="button" className={`adm-state ${x.state}`} onClick={() => toggle(x)} aria-label={`${x.state === 'published' ? 'Unpublish' : 'Publish'} ${x.title}`}>{x.state === 'published' ? 'Published' : 'Draft'}</button></td>
        <td className="adm-acts"><button type="button" className="adm-ib" aria-label={`Move ${x.title} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button><button type="button" className="adm-ib" aria-label={`Move ${x.title} down`} disabled={i === list.length - 1} onClick={() => move(i, 1)}>↓</button>
          <Link className="adm-ib" href={`/admin/${base}/${x.id}`} aria-label={`Edit ${x.title}`}>Edit</Link><button type="button" className="adm-ib" aria-label={`Delete ${x.title}`} onClick={() => del(x)}>Delete</button></td></tr>))}</tbody></table>)}</section>);
}
