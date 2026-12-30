import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { AccountMenu } from "@/components/account-menu";
import { Brand } from "@/components/brand";
import { AdminNav } from "@/components/admin-nav";

export function AdminShell({ children, name, email }: { children: React.ReactNode; name: string; email: string }) {
  return <div className="admin-frame">
    <aside className="admin-sidebar">
      <div className="admin-brand"><Brand /></div>
      <div className="admin-workspace"><span><ShieldCheck size={16} /></span><div><strong>Admin console</strong><small>Listingrowth operations</small></div></div>
      <span className="admin-nav-caption">MANAGEMENT</span>
      <AdminNav />
      <div className="admin-sidebar-bottom"><Link href="/dashboard"><ArrowLeft size={15} /> Client workspace</Link><div className="admin-signed-in"><span className="admin-mini-avatar">{(name || email || "A").slice(0, 1).toUpperCase()}</span><span><strong>{name || "Administrator"}</strong><small>{email}</small></span></div></div>
    </aside>
    <main className="admin-main"><header className="admin-topbar"><div><span>ADMINISTRATION</span><strong>Listingrowth</strong></div><AccountMenu name={name} email={email} compact /></header>{children}</main>
  </div>;
}
