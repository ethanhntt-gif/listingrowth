import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, CircleDashed, FolderKanban, Layers3, UsersRound, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Admin overview — Listingrowth" };

function Stat({ label, value, icon: Icon, tone }: { label: string; value: number | null; icon: typeof UsersRound; tone: string }) {
  return <article className="admin-stat-card"><span className={`admin-stat-icon ${tone}`}><Icon size={17} /></span><div><span>{label}</span><strong>{value === null ? "—" : value.toLocaleString()}</strong></div></article>;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export default async function AdminOverviewPage() {
  const supabase = await createClient();
  const [clients, projects, listings, published, inProgress, rejected, recent] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "client"),
    supabase.from("projects").select("id", { count: "exact", head: true }),
    supabase.from("listings").select("id", { count: "exact", head: true }),
    supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "in_progress"),
    supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "rejected"),
    supabase.from("projects").select("id, name, website_url, category, user_id, created_at").order("created_at", { ascending: false }).limit(8),
  ]);
  const recentProjects = recent.data ?? [];
  const clientIds = [...new Set(recentProjects.map((project) => project.user_id))];
  const profileResult = clientIds.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", clientIds)
    : { data: [], error: null };
  const profiles = new Map((profileResult.data ?? []).map((profile) => [profile.id, profile]));
  const hasCountError = [clients, projects, listings, published, inProgress, rejected].some((result) => result.error);

  return <div className="admin-content">
    <div className="admin-page-heading"><div><span className="admin-eyebrow">OVERVIEW</span><h1>Admin dashboard</h1><p>Monitor clients, projects, and directory publication activity.</p></div></div>
    {hasCountError && <div className="admin-alert" role="alert">Some statistics could not be loaded. Check admin read access in Supabase and refresh.</div>}
    <section className="admin-stat-grid" aria-label="Platform statistics">
      <Stat label="Total clients" value={clients.error ? null : clients.count ?? 0} icon={UsersRound} tone="admin-tone-blue" />
      <Stat label="Total projects" value={projects.error ? null : projects.count ?? 0} icon={FolderKanban} tone="admin-tone-green" />
      <Stat label="Total listings" value={listings.error ? null : listings.count ?? 0} icon={Layers3} tone="admin-tone-lilac" />
      <Stat label="Published" value={published.error ? null : published.count ?? 0} icon={CheckCircle2} tone="admin-tone-green" />
      <Stat label="In progress" value={inProgress.error ? null : inProgress.count ?? 0} icon={CircleDashed} tone="admin-tone-blue" />
      <Stat label="Rejected" value={rejected.error ? null : rejected.count ?? 0} icon={XCircle} tone="admin-tone-coral" />
    </section>
    <section className="admin-panel admin-recent-panel">
      <div className="admin-panel-heading"><div><h2>Recent projects</h2><p>Latest projects across all clients.</p></div><Link href="/admin/projects">All projects <ArrowRight size={14} /></Link></div>
      {recent.error ? <div className="admin-inline-error" role="alert">Could not load recent projects.</div> : recentProjects.length === 0 ? <div className="admin-empty-state"><FolderKanban size={21} /><strong>No projects yet</strong><span>Client projects will appear here.</span></div> : <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Project</th><th>Client</th><th>Category</th><th>Created</th><th /></tr></thead><tbody>{recentProjects.map((project) => {
        const client = profiles.get(project.user_id);
        return <tr key={project.id}><td><Link className="admin-primary-link" href={`/admin/projects/${project.id}`}>{project.name}<ArrowUpRight size={13} /></Link><small>{project.website_url}</small></td><td>{client?.full_name || client?.email || "Unknown client"}</td><td><span className="admin-category-badge">{project.category}</span></td><td>{formatDate(project.created_at)}</td><td><Link className="admin-row-link" href={`/admin/projects/${project.id}`} aria-label={`Open ${project.name}`}><ArrowRight size={15} /></Link></td></tr>;
      })}</tbody></table></div>}
    </section>
  </div>;
}
