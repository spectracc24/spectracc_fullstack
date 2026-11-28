'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
const ITEMS: [string, string][] = [['/admin', 'Dashboard'], ['/admin/team', 'Team'], ['/admin/disciplines', 'Disciplines'], ['/admin/cases', 'Case studies'], ['/admin/projects', 'Projects'], ['/admin/publications', 'Publications'], ['/admin/courses', 'Courses'], ['/admin/settings', 'Settings']];
export function AdminNav() {
  const p = usePathname();
  return (<nav className="adm-nav" aria-label="Admin">{ITEMS.map(([h, l]) => <Link key={h} href={h} aria-current={(h === '/admin' ? p === h : p.startsWith(h)) ? 'page' : undefined}>{l}</Link>)}</nav>);
}
