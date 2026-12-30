import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DirectoryAssignmentTable } from "@/components/directory-assignment-table";
import type { Directory } from "@/lib/directories";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const metadata = { title: "Assign directories — Listingrowth Admin" };

export default async function AssignProjectDirectoriesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: project, error: projectError }, { data: directoryRows, error: directoryError }, { data: listingRows, error: listingError }] = await Promise.all([
    supabase.from("projects").select("id, name").eq("id", id).maybeSingle(),
    supabase.from("directories").select("id, name, website_url, submission_url, domain_rating, category, pricing_type, price, notes, created_at, updated_at").order("name", { ascending: true }).range(0, 4999),
    supabase.from("listings").select("directory_id, directory_name, directory_url").eq("project_id", id),
  ]);
  if (projectError || directoryError || listingError) throw new Error("Could not load directory assignment data.");
  if (!project) notFound();
  const assignedIds = new Set((listingRows ?? []).flatMap((listing) => {
    if (listing.directory_id) return [listing.directory_id];
    const matchingDirectory = (directoryRows ?? []).find((directory) =>
      directory.name.trim().toLowerCase() === listing.directory_name.trim().toLowerCase()
      && (!listing.directory_url || directory.website_url.trim().toLowerCase() === listing.directory_url.trim().toLowerCase()));
    return matchingDirectory ? [matchingDirectory.id] : [];
  }));
  return <div className="admin-content admin-directory-form-page">
    <Link className="admin-back-link" href={`/admin/projects/${id}`}><ArrowLeft size={14} /> Back to project</Link>
    <div className="admin-page-heading"><div><span className="admin-eyebrow">{project.name}</span><h1>Add listings</h1><p>Select directories from the global catalog to assign to this project.</p></div></div>
    {directoryRows?.length ? <DirectoryAssignmentTable projectId={id} directories={directoryRows as Directory[]} assignedIds={[...assignedIds]} /> : <section className="admin-panel"><div className="admin-empty-state"><strong>No directories in the catalog</strong><span>Add directories before assigning project listings.</span><Link className="button button-dark button-small" href="/admin/directories/new">Add directory</Link></div></section>}
  </div>;
}
