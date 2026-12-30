"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Settings2, UsersRound, Layers3, BookOpenText } from "lucide-react";

const nav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/clients", label: "Clients", icon: UsersRound },
  { href: "/admin/projects", label: "Projects", icon: Layers3 },
  { href: "/admin/directories", label: "Directories", icon: BookOpenText },
  { href: "/admin/settings", label: "Settings", icon: Settings2 },
];

export function AdminNav() {
  const pathname = usePathname();
  return <nav className="admin-nav" aria-label="Admin navigation">
    {nav.map(({ href, label, icon: Icon }) => {
      const active = href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
      return <Link key={href} href={href} className={`admin-nav-link${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}><Icon size={17} strokeWidth={1.8} />{label}</Link>;
    })}
  </nav>;
}
