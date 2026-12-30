import Link from "next/link";
import { ArrowUpRight, CircleHelp } from "lucide-react";
import { Brand } from "@/components/brand";
import { DashboardNav } from "@/components/dashboard-nav";
import { LogoutButton } from "@/components/logout-button";
import { AccountMenu } from "@/components/account-menu";

export function DashboardShell({ children, email, name, isAdmin = false }: { children: React.ReactNode; email: string; name: string; isAdmin?: boolean }) {
  return <div className="dashboard-frame">
    <aside className="sidebar">
      <Brand />
      <div className="workspace-picker"><span className="workspace-avatar">{(name || email).slice(0, 1).toUpperCase()}</span><span><strong>{name || "My workspace"}</strong><small>Client workspace</small></span><span className="chevron">⌄</span></div>
      <p className="nav-heading">Workspace</p>
      <DashboardNav isAdmin={isAdmin} />
      <div className="sidebar-bottom"><a className="side-link" href="mailto:hello@listingrowth.com"><CircleHelp size={17} />Help & support<ArrowUpRight size={14} className="side-external" /></a><div className="account-row"><span className="account-avatar">{(name || email).slice(0, 1).toUpperCase()}</span><span className="account-copy"><strong>{name || "Your account"}</strong><small>{email}</small></span><details className="profile-menu"><summary aria-label="Account menu">•••</summary><div className="profile-popover"><Link href="/dashboard/settings">Account settings</Link><LogoutButton /></div></details></div></div>
    </aside>
    <main className="dashboard-main"><div className="dashboard-top-account"><AccountMenu name={name} email={email} compact /></div>{children}</main>
  </div>;
}
