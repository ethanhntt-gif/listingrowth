import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ListingEditForm } from "@/components/listing-edit-form";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const metadata = { title: "Edit listing — Listingrowth Admin" };

export default async function EditProjectListingPage({ params }: { params: Promise<{ id: string; listingId: string }> }) {
  const { id, listingId } = await params;
  if (!UUID_PATTERN.test(id) || !UUID_PATTERN.test(listingId)) notFound();
  const supabase = await createClient();
  const [{ data: project, error: projectError }, { data: listing, error: listingError }, { data: adminNotes, error: notesError }] = await Promise.all([
    supabase.from("projects").select("id, name").eq("id", id).maybeSingle(),
    supabase.from("listings").select("id, status, published_url, submitted_at, published_at, directory_name").eq("id", listingId).eq("project_id", id).maybeSingle(),
    supabase.from("listing_admin_notes").select("notes").eq("listing_id", listingId).maybeSingle(),
  ]);
  if (projectError || listingError || notesError) throw new Error("Could not load listing details.");
  if (!project || !listing) notFound();
  return <div className="admin-content admin-directory-form-page">
    <Link className="admin-back-link" href={`/admin/projects/${id}`}><ArrowLeft size={14} /> Back to project</Link>
    <div className="admin-page-heading"><div><span className="admin-eyebrow">{project.name}</span><h1>Edit listing</h1><p>Update status and publication details for {listing.directory_name}.</p></div></div>
    <ListingEditForm projectId={id} listing={{ ...listing, notes: adminNotes?.notes ?? "" }} />
  </div>;
}
