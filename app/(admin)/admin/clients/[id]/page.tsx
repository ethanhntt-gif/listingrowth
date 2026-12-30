import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, FolderKanban, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric" }).format(date);
}

export default async function AdminClientDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: client, error: clientError }, { data: projects, error: projectsError }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, created_at, role").eq("id", id).eq("role", "client").maybeSingle(),
    supabase.from("projects").select("id, name, website_url, category, created_at, logo_url").eq("user_id", id).order("created_at", { ascending: false }),
  ]);
  if (clientError || projectsError) throw new Error("Could not load client details.");
  if (!client) notFound();

  return <div className="admin-content">
    <nav className="admin-breadcrumb" aria-label="Breadcrumb"><Link href="/admin/clients">Clients</Link><span>/</span><span aria-current="page">{client.full_name || client.email}</span></nav>
    <header className="admin-client-hero"><span className="admin-client-avatar"><UserRound size={21} /></span><div><span className="admin-eyebrow">CLIENT ACCOUNT</span><h1>{client.full_name || "Unnamed client"}</h1><a href={`mailto:${client.email}`}>{client.email}</a></div><div className="admin-client-registered"><span>Registered</span><strong>{formatDate(client.created_at)}</strong></div></header>
    <section className="admin-client-projects-section"><div className="admin-section-heading"><div><h2>Projects</h2><p>{projects?.length ?? 0} projects in this client workspace.</p></div><span className="admin-total-badge">{projects?.length ?? 0}</span></div>
      {projectsError ? <div className="admin-inline-error" role="alert">Could not load this client’s projects.</div> : !projects?.length ? <div className="admin-panel admin-empty-state"><FolderKanban size={21} /><strong>No projects yet</strong><span>This client has not added a project.</span></div> : <div className="admin-client-project-grid">{projects.map((project) => <Link className="admin-project-card" href={`/admin/projects/${project.id}`} key={project.id}><div className="admin-project-card-logo">{project.logo_url ? <img src={project.logo_url} alt="" /> : <span>{project.name.slice(0, 1).toUpperCase()}</span>}</div><div className="admin-project-card-copy"><strong>{project.name}</strong><span>{project.website_url}</span><small>{project.category} · {formatDate(project.created_at)}</small></div><ArrowUpRight size={15} /></Link>)}</div>}
    </section>
    <Link className="admin-back-link" href="/admin/clients"><ArrowRight size={14} /> Back to clients</Link>
  </div>;
}
