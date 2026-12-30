"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import { LogoutButton } from "@/components/logout-button";

export function AccountMenu({ name, email, compact = false }: { name: string; email: string; compact?: boolean }) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const label = name.trim() || email || "Account";
  const initial = label.slice(0, 1).toUpperCase();

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        menuRef.current?.removeAttribute("open");
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") menuRef.current?.removeAttribute("open");
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return <details ref={menuRef} className={`account-menu${compact ? " account-menu-compact" : ""}`}>
    <summary aria-label="Open account menu">
      <span className="account-menu-avatar">{initial}</span>
      {!compact && <span className="account-menu-name">{name.trim() || "My account"}</span>}
      <ChevronDown size={14} />
    </summary>
    <div className="account-menu-popover">
      <div className="account-menu-identity"><strong>{name.trim() || "Your account"}</strong><small>{email}</small></div>
      <Link href="/dashboard">Dashboard</Link>
      <Link href="/dashboard/settings">Account settings</Link>
      <LogoutButton />
    </div>
  </details>;
}
