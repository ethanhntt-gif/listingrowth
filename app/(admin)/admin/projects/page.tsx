import Link from "next/link";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PROJECT_CATEGORIES } from "@/lib/projects";

export const metadata = { title: "Projects — Listingrowth Admin" };

function searchTerm(value: string) {
  return value.replace(/[^\p{L}\p{N}@._ -]/gu, " ").trim().slice(0, 80);
}
function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}
function safeWebsite(value: string) {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

export default async function AdminProjectsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; deleted?: string }> }) {
  const params = await searchParams;
  const query = searchTerm(params.q ?? "");
  const category = PROJECT_CATEGORIES.includes(params.category as typeof PROJECT_CATEGORIES[number]) ? params.category! : "";
  const supabase = await createClient();
  let projectQuery = supabase.from("projects").select("id, name, website_url, category, user_id, created_at").order("created_at", { ascending: false });
  if (query) projectQuery = projectQuery.or(`name.ilike.%${query}%,website_url.ilike.%${query}%`);
  if (category) projectQuery = projectQuery.eq("category", category);
  const [projectResult, clientResult, listingResult] = await Promise.all([
    projectQuery,
    supabase.from("profiles").select("id, full_name, email").eq("role", "client"),
    supabase.from("listings").select("id, project_id"),
  ]);
  const clients = new Map((clientResult.data ?? []).map((client) => [client.id, client]));
  const listingCounts = new Map<string, number>();
  for (const listing of listingResult.data ?? []) listingCounts.set(listing.project_id, (listingCounts.get(listing.project_id) ?? 0) + 1);
  const projects = projectResult.data ?? [];

  return <div className="admin-content">
    <div className="admin-page-heading"><div><span className="admin-eyebrow">MANAGEMENT</span><h1>All projects</h1><p>Search and review every project across client workspaces.</p></div></div>
    {params.deleted === "1" && <div className="admin-success-alert" role="status">Project deleted and hidden from all workspaces.</div>}
    <section className="admin-panel">
      <form className="admin-search-form admin-project-search" action="/admin/projects" method="get"><label className="admin-search-box"><Search size={15} /><input name="q" type="search" placeholder="Search project or website" defaultValue={params.q ?? ""} /></label><select className="admin-filter-select" name="category" defaultValue={category}><option value="">All categories</option>{PROJECT_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}</select><button className="button button-dark button-small" type="submit">Apply</button>{(query || category) && <Link className="admin-clear-search" href="/admin/projects">Clear</Link>}</form>
      {projectResult.error || clientResult.error || listingResult.error ? <div className="admin-inline-error" role="alert">We couldn’t load all project data. Check admin RLS read access and refresh.</div> : projects.length === 0 ? <div className="admin-empty-state"><Search size={21} /><strong>{query || category ? "No matching projects" : "No projects yet"}</strong><span>Try another search or category.</span></div> : <div className="admin-table-scroll"><table className="admin-table admin-projects-table"><thead><tr><th>Project name</th><th>Website</th><th>Client</th><th>Category</th><th>Created date</th><th>Listings</th><th /></tr></thead><tbody>{projects.map((project) => {
        const client = clients.get(project.user_id);
        const website = safeWebsite(project.website_url);
        return <tr key={project.id}><td><Link className="admin-primary-link" href={`/admin/projects/${project.id}`}>{project.name}<ArrowRight size={13} /></Link></td><td>{website ? <a className="admin-website-link" href={website} target="_blank" rel="noopener noreferrer">{new URL(website).host}<ArrowUpRight size={12} /></a> : project.website_url}</td><td>{client ? <Link className="admin-table-client-link" href={`/admin/clients/${client.id}`}>{client.full_name || client.email}</Link> : "Unknown client"}</td><td><span className="admin-category-badge">{project.category}</span></td><td>{formatDate(project.created_at)}</td><td>{listingCounts.get(project.id) ?? 0}</td><td><Link className="admin-row-link" href={`/admin/projects/${project.id}`} aria-label={`Open ${project.name}`}><ArrowRight size={15} /></Link></td></tr>;
      })}</tbody></table></div>}
      {!projectResult.error && projects.length > 0 && <div className="admin-table-foot">Showing {projects.length} {projects.length === 1 ? "project" : "projects"}</div>}
    </section>
  </div>;
}
