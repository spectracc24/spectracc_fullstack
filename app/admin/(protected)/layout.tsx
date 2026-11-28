import { requireAdmin } from '@/lib/auth';
import { LogoutButton } from '@/components/admin/LogoutButton';
import { AdminNav } from '@/components/admin/AdminNav';
export const dynamic = 'force-dynamic';
// Every page under /admin except /admin/login passes through this check.
export default async function Protected({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (<><header className="adm-bar"><b>Spectra CC admin</b><AdminNav /><span className="muted">{user.email}</span><LogoutButton /></header><div className="adm-body">{children}</div></>);
}
