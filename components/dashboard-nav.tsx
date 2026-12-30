"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderKanban, LayoutDashboard, Settings2, ShieldCheck } from "lucide-react";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/projects", label: "My projects", icon: FolderKanban },
  { href: "/dashboard/settings", label: "Settings", icon: Settings2 },
];

export function DashboardNav({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const items = isAdmin ? [...nav, { href: "/admin", label: "Admin", icon: ShieldCheck }] : nav;
  return <nav className="side-nav" aria-label="Dashboard navigation">
    {items.map(({ href, label, icon: Icon }) => {
      const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
      return <Link className={`side-link${active ? " side-link-active" : ""}`} key={href} href={href} aria-current={active ? "page" : undefined}><Icon size={17} strokeWidth={1.8} />{label}</Link>;
    })}
  </nav>;
}
