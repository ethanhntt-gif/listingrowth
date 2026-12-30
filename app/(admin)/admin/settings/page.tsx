import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Admin settings — Listingrowth" };

export default async function AdminSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("full_name, email, role, created_at").eq("id", user.id).maybeSingle()
    : { data: null };
  return <div className="admin-content">
    <div className="admin-page-heading"><div><span className="admin-eyebrow">ADMINISTRATION</span><h1>Settings</h1><p>Administrator account and access details.</p></div></div>
    <section className="admin-panel admin-settings-panel"><div className="admin-settings-title"><span><ShieldCheck size={18} /></span><div><h2>Administrator account</h2><p>Admin privileges are managed securely in Supabase.</p></div></div><dl className="admin-project-information"><div><dt>Name</dt><dd>{profile?.full_name || "—"}</dd></div><div><dt>Email</dt><dd>{profile?.email || user?.email || "—"}</dd></div><div><dt>Role</dt><dd><span className="admin-role-badge">{profile?.role ?? "admin"}</span></dd></div><div><dt>Registered</dt><dd>{profile?.created_at ? new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric" }).format(new Date(profile.created_at)) : "—"}</dd></div></dl><p className="admin-settings-note">To grant or remove administrator access, update the profile role from the Supabase SQL Editor using an authorized administrator account. Public registration cannot assign roles.</p></section>
  </div>;
}
