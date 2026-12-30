import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowUpRight, CalendarDays, ExternalLink, FolderOpen, Globe2, Pencil, Rows3 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ProjectActionsMenu } from "./project-actions-menu";
import { CopyableCredential } from "@/components/copyable-credential";
import type { Project } from "@/lib/projects";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type ListingStatus = "pending" | "in_progress" | "published" | "rejected";
type Listing = {
  id: string;
  directory_name: string;
  directory_url: string | null;
  submission_url: string | null;
  status: ListingStatus;
  published_url: string | null;
  submitted_at: string | null;
  created_at: string;
  login: string;
  password: string;
};

export const metadata = { title: "Project details — Listingrowth" };

function safeExternalUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return (parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.hostname && !parsed.username && !parsed.password
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function statusLabel(status: string) {
  return ({ pending: "Pending", in_progress: "In progress", published: "Published", rejected: "Rejected" } as Record<string, string>)[status] ?? status;
}

function StatCard({ label, value, tone }: { label: string; value: string | number; tone: string }) {
  return <article className="detail-stat-card"><span className={`detail-stat-icon ${tone}`}><Rows3 size={17} /></span><div><span>{label}</span><strong>{value}</strong></div></article>;
}

export default async function ProjectDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ updated?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!UUID_PATTERN.test(id)) notFound();

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");

  const { data: rawProject, error: projectError } = await supabase
    .from("projects")
    .select("id, name, website_url, description, category, logo_url, additional_info, created_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (projectError) throw new Error("Could not load this project.");
  if (!rawProject) notFound();
  const project = rawProject as Project;

  const { data: listingRows, error: listingQueryError } = await supabase
    .from("listings")
    .select("id, directory_name, directory_url, submission_url, status, published_url, submitted_at, created_at")
    .eq("project_id", project.id)
    .order("created_at", { ascending: false });
  const rawListings = listingRows ?? [];
  const listingIds = rawListings.map((listing) => listing.id);
  const { data: credentialRows, error: credentialsError } = listingIds.length
    ? await supabase.from("listing_admin_credentials").select("listing_id, login_name, password").in("listing_id", listingIds)
    : { data: [], error: null };
  const credentials = new Map((credentialRows ?? []).map((credential) => [credential.listing_id, credential]));
  const listings = rawListings.map((listing) => ({
    ...listing,
    login: credentials.get(listing.id)?.login_name ?? "",
    password: credentials.get(listing.id)?.password ?? "",
  })) as Listing[];
  const listingsError = listingQueryError || credentialsError;
  const total = listings.length;
  const pending = listings.filter((listing) => listing.status === "pending").length;
  const published = listings.filter((listing) => listing.status === "published").length;
  const inProgress = listings.filter((listing) => listing.status === "in_progress").length;
  const rejected = listings.filter((listing) => listing.status === "rejected").length;
  const hasAnyCredentials = listings.some((listing) => listing.login || listing.password);
  const progress = total === 0 ? 0 : Math.round((published / total) * 100);
  const publishedLinks = listings.filter((listing) => listing.status === "published" && safeExternalUrl(listing.published_url));
  const website = safeExternalUrl(project.website_url);

  return <div className="dashboard-content project-details-content">
    <nav className="project-breadcrumb" aria-label="Breadcrumb"><Link href="/dashboard/projects">My projects</Link><span>/</span><span aria-current="page">{project.name}</span></nav>
    {query.updated === "1" && <div className="project-success-banner" role="status">Project details updated successfully.</div>}

    <header className="project-detail-hero">
      <div className="project-detail-identity">
        <div className="project-detail-logo">{project.logo_url ? <img src={project.logo_url} alt={`${project.name} logo`} /> : <span>{project.name.trim().slice(0, 1).toUpperCase()}</span>}</div>
        <div className="project-detail-heading"><span className="dash-date">PROJECT</span><h1>{project.name}</h1><div className="project-detail-meta">{website ? <a href={website} target="_blank" rel="noopener noreferrer">{new URL(website).host}<ArrowUpRight size={14} /></a> : <span>{project.website_url}</span>}<span className="project-category">{project.category}</span></div></div>
      </div>
      <div className="project-detail-actions"><Link className="button button-light" href={`/dashboard/projects/${id}/edit`}><Pencil size={14} /> Edit project</Link><ProjectActionsMenu projectId={id} /></div>
    </header>

    <section className="project-stats-section" aria-label="Publication statistics">
      <div className="project-section-title"><div><h2>Publication overview</h2><p>Directory listing progress for this project.</p></div></div>
      <div className="detail-stats-grid">
        <StatCard label="Total listings" value={listingsError ? "—" : total} tone="stat-tone-blue" />
        <StatCard label="Pending" value={listingsError ? "—" : pending} tone="stat-tone-blue" />
        <StatCard label="Published" value={listingsError ? "—" : published} tone="stat-tone-green" />
        <StatCard label="In progress" value={listingsError ? "—" : inProgress} tone="stat-tone-lilac" />
        <StatCard label="Rejected" value={listingsError ? "—" : rejected} tone="stat-tone-coral" />
      </div>
      <div className="project-publication-progress"><div><strong>Publication progress</strong><span>{listingsError ? "Unavailable" : `${published} / ${total} published`}</span></div><div className="project-progress-track" role="progressbar" aria-label="Published listings" aria-valuemin={0} aria-valuemax={total || 1} aria-valuenow={published}><span style={{ width: `${progress}%` }} /></div>{listingsError && <p role="alert">Listing statistics are temporarily unavailable. Refresh to try again.</p>}</div>
    </section>

    <section className="project-details-panel project-listings-panel">
      <div className="project-section-title"><div><h2>Directory listings</h2><p>Track each directory submission and its publication status.</p></div></div>
      {listingsError ? <div className="project-inline-error" role="alert">We couldn’t load listings for this project. Refresh to try again.</div> : listings.length === 0 ? <div className="project-listings-empty"><span><FolderOpen size={20} /></span><h3>No listings yet</h3><p>Your directory submissions will appear here once the process begins.</p></div> : <div className="project-table-scroll"><table className="project-listings-table"><thead><tr><th>Directory name</th><th>Status</th><th>Submission date</th><th>Published URL</th>{hasAnyCredentials && <th>Login details</th>}</tr></thead><tbody>{listings.map((listing) => {
        const publishedUrl = listing.status === "published" ? safeExternalUrl(listing.published_url) : null;
        return <tr key={listing.id}><td><strong>{listing.directory_name}</strong>{listing.directory_url && <small>{listing.directory_url}</small>}</td><td><span className={`listing-status-badge status-${listing.status}`}>{statusLabel(listing.status)}</span></td><td>{formatDate(listing.submitted_at ?? listing.created_at)}</td><td>{publishedUrl ? <a className="listing-published-link" href={publishedUrl} target="_blank" rel="noopener noreferrer">Open listing <ExternalLink size={13} /></a> : <span className="table-muted">—</span>}</td>{hasAnyCredentials && <td><div className="project-listing-credentials">{listing.login && <CopyableCredential label="Login" value={listing.login} />}{listing.password && <CopyableCredential label="Password" value={listing.password} />}</div></td>}</tr>;
      })}</tbody></table></div>}
    </section>

    <div className="project-detail-lower-grid">
      <section className="project-details-panel project-published-panel"><div className="project-section-title"><div><h2>Published links</h2><p>Live directory pages for your product.</p></div></div>{listingsError ? <p className="project-panel-empty">Published links are temporarily unavailable.</p> : publishedLinks.length ? <ul className="published-links-list">{publishedLinks.map((listing) => <li key={listing.id}><span className="published-link-mark"><Globe2 size={15} /></span><span className="published-link-copy"><strong>{listing.directory_name}</strong><a href={safeExternalUrl(listing.published_url)!} target="_blank" rel="noopener noreferrer">{new URL(safeExternalUrl(listing.published_url)!).host}</a></span><a className="published-link-open" href={safeExternalUrl(listing.published_url)!} target="_blank" rel="noopener noreferrer" aria-label={`Open ${listing.directory_name}`}><ExternalLink size={15} /></a></li>)}</ul> : <p className="project-panel-empty">No published links yet.</p>}</section>
      <section className="project-details-panel project-information-panel"><div className="project-section-title"><div><h2>Project information</h2><p>Details saved in your workspace.</p></div><Link href={`/dashboard/projects/${id}/edit`} aria-label="Edit project information"><Pencil size={14} /></Link></div><dl className="project-information-list"><div><dt>Project name</dt><dd>{project.name}</dd></div><div><dt>Website</dt><dd>{website ? <a href={website} target="_blank" rel="noopener noreferrer">{new URL(website).host}<ArrowUpRight size={12} /></a> : project.website_url}</dd></div><div><dt>Category</dt><dd>{project.category}</dd></div><div><dt>Short description</dt><dd>{project.description || "—"}</dd></div><div><dt>Additional information</dt><dd>{project.additional_info?.trim() || "—"}</dd></div><div><dt><CalendarDays size={13} /> Created</dt><dd>{formatDate(project.created_at)}</dd></div></dl></section>
    </div>
  </div>;
}
