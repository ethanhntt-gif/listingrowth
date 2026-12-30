import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import "@/app/project-dashboard.css";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  if (!hasSupabaseConfig()) redirect("/login?setup=required");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const name = typeof user.user_metadata.full_name === "string" ? user.user_metadata.full_name : "";
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return <DashboardShell email={user.email ?? ""} name={name} isAdmin={profile?.role === "admin"}>{children}</DashboardShell>;
}
