import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ExternalLink, FolderKanban, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ListingManagementTable, type ManagedListing } from "@/components/listing-management-table";
import { AdminProjectDeleteButton } from "@/components/admin-project-delete-button";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type Listing = ManagedListing;
function safeUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password ? url.toString() : null;
  } catch { return null; }
}
function dateLabel(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export default async function AdminProjectDetailsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ listingUpdated?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!UUID_PATTERN.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: project, error: projectError }, { data: listingRows, error: listingError }] = await Promise.all([
    supabase.from("projects").select("id, name, website_url, description, category, logo_url, additional_info, user_id, created_at").eq("id", id).maybeSingle(),
    supabase.from("listings").select("id, directory_id, directory_name, directory_url, status, published_url, submitted_at, published_at, created_at").eq("project_id", id).order("created_at", { ascending: false }),
  ]);
  if (projectError || listingError) throw new Error("Could not load admin project details.");
  if (!project) notFound();
  const { data: client, error: clientError } = await supabase.from("profiles").select("id, full_name, email").eq("id", project.user_id).maybeSingle();
  if (clientError) throw new Error("Could not load the project owner.");
  const rawListings = (listingRows ?? []) as Omit<Listing, "domain_rating">[];
  const directoryIds = [...new Set(rawListings.flatMap((listing) => listing.directory_id ? [listing.directory_id] : []))];
  const listingIds = rawListings.map((listing) => listing.id);
  const [{ data: directoryRows, error: directoryError }, { data: credentialRows, error: credentialsError }] = await Promise.all([
    directoryIds.length
      ? supabase.from("directories").select("id, domain_rating").in("id", directoryIds)
      : Promise.resolve({ data: [], error: null }),
    listingIds.length
      ? supabase.from("listing_admin_credentials").select("listing_id, login_name, password").in("listing_id", listingIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (directoryError || credentialsError) throw new Error("Could not load listing details.");
  const ratings = new Map((directoryRows ?? []).map((directory) => [directory.id, directory.domain_rating]));
  const credentials = new Map((credentialRows ?? []).map((credential) => [credential.listing_id, credential]));
  const listings = rawListings.map((listing) => ({
    ...listing,
    domain_rating: listing.directory_id ? ratings.get(listing.directory_id) ?? null : null,
    login: credentials.get(listing.id)?.login_name ?? "",
    password: credentials.get(listing.id)?.password ?? "",
  })) as Listing[];
  const published = listings.filter((listing) => listing.status === "published");
  const website = safeUrl(project.website_url);

  return <div className="admin-content">
    <nav className="admin-breadcrumb" aria-label="Breadcrumb"><Link href="/admin/projects">All projects</Link><span>/</span><span aria-current="page">{project.name}</span></nav>
    {query.listingUpdated === "1" && <div className="admin-success-alert" role="status">Listing details updated.</div>}
    <header className="admin-project-detail-hero"><div className="admin-project-detail-logo">{project.logo_url ? <img src={project.logo_url} alt="" /> : <span>{project.name.slice(0, 1).toUpperCase()}</span>}</div><div className="admin-project-detail-title"><span className="admin-eyebrow">PROJECT DETAILS</span><h1>{project.name}</h1><div>{website ? <a href={website} target="_blank" rel="noopener noreferrer">{new URL(website).host}<ArrowUpRight size={13} /></a> : project.website_url}<span className="admin-category-badge">{project.category}</span></div></div><Link className="admin-owner-pill" href={client ? `/admin/clients/${client.id}` : "/admin/clients"}><span>CLIENT</span><strong>{client?.full_name || client?.email || "Unknown client"}</strong><ArrowUpRight size={14} /></Link><AdminProjectDeleteButton projectId={id} /></header>
    <section className="admin-project-overview-grid"><article><span>Total listings</span><strong>{listings.length}</strong></article><article><span>Pending</span><strong>{listings.filter((listing) => listing.status === "pending").length}</strong></article><article><span>Published</span><strong>{published.length}</strong></article><article><span>In progress</span><strong>{listings.filter((listing) => listing.status === "in_progress").length}</strong></article><article><span>Rejected</span><strong>{listings.filter((listing) => listing.status === "rejected").length}</strong></article></section>
    <div className="admin-project-detail-grid">
      <section className="admin-panel admin-project-listings-panel"><div className="admin-panel-heading"><div><h2>Directory listings</h2><p>Manage assigned directories, publication status, and published destinations.</p></div><Link className="button button-dark button-small" href={`/admin/projects/${id}/listings/new`}><Plus size={14} /> Add listings</Link></div>{listings.length ? <ListingManagementTable projectId={id} listings={listings} /> : <div className="admin-empty-state"><FolderKanban size={20} /><strong>No listings yet</strong><span>Assign directories from the global catalog to begin managing submissions.</span><Link className="button button-dark button-small" href={`/admin/projects/${id}/listings/new`}><Plus size={14} /> Add listings</Link></div>}</section>
      <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Project information</h2><p>Client-provided project profile.</p></div></div><dl className="admin-project-information"><div><dt>Client</dt><dd>{client ? <Link href={`/admin/clients/${client.id}`}>{client.full_name || client.email}</Link> : "Unknown client"}</dd></div><div><dt>Email</dt><dd>{client?.email ?? "—"}</dd></div><div><dt>Website</dt><dd>{website ? <a href={website} target="_blank" rel="noopener noreferrer">{new URL(website).host}<ArrowUpRight size={12} /></a> : project.website_url}</dd></div><div><dt>Category</dt><dd>{project.category}</dd></div><div><dt>Description</dt><dd>{project.description || "—"}</dd></div><div><dt>Additional information</dt><dd>{project.additional_info || "—"}</dd></div><div><dt>Created</dt><dd>{dateLabel(project.created_at)}</dd></div></dl></section>
    </div>
    <Link className="admin-back-link" href="/admin/projects"><ArrowLeft size={14} /> Back to all projects</Link>
  </div>;
}
