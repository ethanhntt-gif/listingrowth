"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { dateInputToIso, validateListingUpdate } from "@/lib/listing-validation.mjs";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VALID_STATUSES = new Set(["pending", "published", "rejected"]);
export type ListingFormState = { fieldErrors: Record<string, string>; formError: string };
export type BulkListingState = { error: string; updated?: number };

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profileError || profile?.role !== "admin") redirect("/dashboard");
  return supabase;
}

function value(formData: FormData, name: string) {
  const result = formData.get(name);
  return typeof result === "string" ? result.trim() : "";
}

export async function assignDirectoriesAction(projectId: string, directoryIds: string[]): Promise<BulkListingState> {
  if (!UUID_PATTERN.test(projectId) || directoryIds.length === 0 || directoryIds.length > 1000 || directoryIds.some((id) => !UUID_PATTERN.test(id))) {
    return { error: "Select between 1 and 1,000 valid directories." };
  }
  const supabase = await requireAdmin();
  const { data: project, error: projectError } = await supabase.from("projects").select("id").eq("id", projectId).maybeSingle();
  if (projectError || !project) return { error: "Project could not be found." };
  const uniqueIds = [...new Set(directoryIds)];
  const { data: directories, error: directoryError } = await supabase
    .from("directories")
    .select("id, name, website_url, submission_url")
    .in("id", uniqueIds);
  if (directoryError || directories?.length !== uniqueIds.length) return { error: "Some selected directories are no longer available. Refresh and try again." };
  const { data: existing, error: existingError } = await supabase.from("listings").select("directory_id, directory_name, directory_url").eq("project_id", projectId).range(0, 9999);
  if (existingError) return { error: "Could not check existing project assignments. Nothing was added." };
  const rows = directories.filter((directory) => !(existing ?? []).some((listing) =>
    listing.directory_id === directory.id
    || (listing.directory_id === null
      && listing.directory_name.trim().toLowerCase() === directory.name.trim().toLowerCase()
      && (!listing.directory_url || listing.directory_url.trim().toLowerCase() === directory.website_url.trim().toLowerCase())))
  ).map((directory) => ({
    project_id: projectId,
    directory_id: directory.id,
    directory_name: directory.name,
    directory_url: directory.website_url,
    submission_url: directory.submission_url,
    status: "in_progress" as const,
  }));
  if (!rows.length) return { error: "All selected directories are already assigned to this project." };
  const { error, count } = await supabase.from("listings").upsert(rows, { onConflict: "project_id,directory_id", ignoreDuplicates: true, count: "exact" });
  if (error) {
    console.error("[Admin listing assignment] Supabase upsert failed", { code: error.code });
    return { error: `Directories could not be assigned (code ${error.code}). Check whether the listing migration is applied.` };
  }
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath(`/dashboard/projects/${projectId}`);
  return { error: "", updated: count ?? rows.length };
}

export async function updateListingAction(projectId: string, listingId: string, _previousState: ListingFormState, formData: FormData): Promise<ListingFormState> {
  if (!UUID_PATTERN.test(projectId) || !UUID_PATTERN.test(listingId)) notFound();
  const supabase = await requireAdmin();
  const input = {
    status: value(formData, "status"),
    published_url: value(formData, "published_url"),
    submitted_at: value(formData, "submitted_at"),
    published_at: value(formData, "published_at"),
    notes: value(formData, "notes"),
  };
  const fieldErrors = validateListingUpdate(input);
  if (Object.keys(fieldErrors).length) return { fieldErrors, formError: "Check the highlighted fields and try again." };
  const { data: existing, error: existingError } = await supabase.from("listings").select("id").eq("id", listingId).eq("project_id", projectId).maybeSingle();
  if (existingError) return { fieldErrors: {}, formError: "Could not load this listing." };
  if (!existing) notFound();
  const { error } = await supabase.rpc("admin_update_listing", {
    p_project_id: projectId,
    p_listing_id: listingId,
    p_status: input.status,
    p_published_url: input.published_url || null,
    p_submitted_at: dateInputToIso(input.submitted_at),
    p_published_at: dateInputToIso(input.published_at),
    p_notes: input.notes,
  });
  if (error) {
    console.error("[Admin listing update] Supabase update failed", { code: error.code });
    return { fieldErrors: {}, formError: `Listing could not be updated (code ${error.code}).` };
  }
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath(`/dashboard/projects/${projectId}`);
  redirect(`/admin/projects/${projectId}?listingUpdated=1`);
}

export type QuickListingState = { error: string; fieldErrors?: Record<string, string>; saved?: boolean };

export async function updateListingQuickAction(projectId: string, listingId: string, formData: FormData): Promise<QuickListingState> {
  if (!UUID_PATTERN.test(projectId) || !UUID_PATTERN.test(listingId)) return { error: "This listing could not be found." };
  const supabase = await requireAdmin();
  const status = value(formData, "status");
  const publishedUrl = value(formData, "published_url");
  const login = value(formData, "login");
  const password = value(formData, "password");
  const fieldErrors: Record<string, string> = {};
  if (!VALID_STATUSES.has(status) && status !== "in_progress") fieldErrors.status = "Choose a valid status.";
  const validation = validateListingUpdate({ status, published_url: publishedUrl, submitted_at: "", published_at: "", notes: "" });
  if (validation.published_url) fieldErrors.published_url = validation.published_url;
  if (login.length > 500) fieldErrors.login = "Use 500 characters or fewer.";
  if (password.length > 2000) fieldErrors.password = "Use 2,000 characters or fewer.";
  if (Object.keys(fieldErrors).length) return { error: "Check the highlighted fields and try again.", fieldErrors };

  const { error } = await supabase.rpc("admin_update_listing_quick", {
    p_project_id: projectId,
    p_listing_id: listingId,
    p_status: status,
    p_published_url: publishedUrl || null,
    p_login: login,
    p_password: password,
  });
  if (error) {
    console.error("[Admin quick listing update] Supabase function failed", { code: error.code });
    return { error: `Listing could not be saved (code ${error.code}).` };
  }
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath(`/dashboard/projects/${projectId}`);
  return { error: "", saved: true };
}

export async function bulkUpdateListingStatusAction(projectId: string, listingIds: string[], status: string): Promise<BulkListingState> {
  if (!UUID_PATTERN.test(projectId) || listingIds.length === 0 || listingIds.length > 1000 || listingIds.some((id) => !UUID_PATTERN.test(id)) || !VALID_STATUSES.has(status)) {
    return { error: "Select valid listings and a status." };
  }
  const supabase = await requireAdmin();
  const uniqueIds = [...new Set(listingIds)];
  const { data, error } = await supabase.from("listings").update({ status }).eq("project_id", projectId).in("id", uniqueIds).select("id");
  if (error) {
    console.error("[Admin bulk listing update] Supabase update failed", { code: error.code });
    return { error: `Listings could not be updated (code ${error.code}).` };
  }
  if ((data?.length ?? 0) !== uniqueIds.length) return { error: "Some listings no longer belong to this project. Refresh and try again." };
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath(`/dashboard/projects/${projectId}`);
  return { error: "", updated: uniqueIds.length };
}
