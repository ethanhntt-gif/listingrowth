import Link from "next/link";
import { ArrowRight, FolderOpen, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Project } from "@/lib/projects";

export const metadata = { title: "My projects — Listingrowth" };

function ProjectCard({ project }: { project: Project }) {
  const createdAt = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(project.created_at));
  let websiteLabel = project.website_url;
  try {
    const parsedUrl = new URL(project.website_url);
    if (parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:") {
      websiteLabel = `${parsedUrl.host}${parsedUrl.pathname === "/" ? "" : parsedUrl.pathname}`;
    }
  } catch {
    websiteLabel = project.website_url;
  }
  return <Link className="project-card project-card-link" href={`/dashboard/projects/${project.id}`} aria-label={`Open ${project.name} details`}>
    <div className="project-card-top"><div className="project-card-logo">{project.logo_url ? <img src={project.logo_url} alt={`${project.name} logo`} /> : <span>{project.name.trim().slice(0, 1).toUpperCase()}</span>}</div><span className="project-category">{project.category}</span></div>
    <h2>{project.name}</h2>
    <span className="project-website">{websiteLabel}</span>
    <p className="project-description">{project.description}</p>
    <div className="project-card-footer"><span>Added {createdAt}</span><span className="project-card-open">View details <ArrowRight size={12} /></span></div>
  </Link>;
}

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ created?: string; logo?: string; deleted?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("projects")
    .select("id, name, website_url, description, category, logo_url, additional_info, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return <div className="dashboard-content projects-content">
    <div className="dash-topline"><div><span className="dash-date">WORKSPACE</span><h1>My projects</h1><p>Keep your product details and directory work together.</p></div><Link className="button button-dark button-small" href="/dashboard/projects/new"><Plus size={15} /> Add project</Link></div>
    {params.created === "1" && <div className="project-success-banner" role="status">Project created successfully.{params.logo === "skipped" ? " The project was saved without its logo because Storage isn’t configured yet." : " You can now track its listing progress here."}</div>}
    {params.deleted === "1" && <div className="project-success-banner" role="status">Project deleted. It is now hidden from your workspace.</div>}
    {error ? <section className="project-load-error" role="alert"><strong>We couldn’t load your projects.</strong><p>Refresh the page to try again. Your project data has not been changed.</p><Link className="button button-light button-small" href="/dashboard/projects">Try again</Link></section> : data?.length ? <div className="projects-grid">{(data as Project[]).map((project) => <ProjectCard key={project.id} project={project} />)}</div> : <section className="projects-empty"><div className="projects-empty-art"><span><FolderOpen size={24} /></span><i /><i /><i /></div><h2>Your first project starts here.</h2><p>Add a product to start organizing its directory submissions and keeping the details in one place.</p><Link className="button button-dark" href="/dashboard/projects/new"><Plus size={16} /> Add your first project</Link></section>}
  </div>;
}
