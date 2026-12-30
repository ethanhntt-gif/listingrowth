"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { DirectoryFormState } from "@/lib/directories";
import { normalizeDirectoryInput, validateDirectoryInput, type DirectoryInput } from "@/lib/directory-validation.mjs";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function textField(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profileError || profile?.role !== "admin") redirect("/dashboard");
  return supabase;
}

function validateDirectory(formData: FormData) {
  const input: DirectoryInput = {
    name: textField(formData, "name"),
    website_url: textField(formData, "website_url"),
    submission_url: textField(formData, "submission_url"),
    domain_rating: textField(formData, "domain_rating"),
    category: textField(formData, "category"),
    pricing_type: textField(formData, "pricing_type"),
    price: textField(formData, "price"),
    notes: textField(formData, "notes"),
  };
  const fieldErrors = validateDirectoryInput(input);
  return { values: normalizeDirectoryInput(input), fieldErrors };
}

export async function createDirectoryAction(_previousState: DirectoryFormState, formData: FormData): Promise<DirectoryFormState> {
  const supabase = await requireAdmin();
  const { values, fieldErrors } = validateDirectory(formData);
  if (Object.keys(fieldErrors).length) return { fieldErrors, formError: "Check the highlighted fields and try again." };
  const { error } = await supabase.from("directories").insert(values);
  if (error) {
    console.error("[Admin directory create] Supabase insert failed", { code: error.code });
    return { fieldErrors: {}, formError: `Directory could not be created (code ${error.code}).` };
  }
  revalidatePath("/admin/directories");
  redirect("/admin/directories?created=1");
}

export async function updateDirectoryAction(id: string, _previousState: DirectoryFormState, formData: FormData): Promise<DirectoryFormState> {
  if (!UUID_PATTERN.test(id)) notFound();
  const supabase = await requireAdmin();
  const { values, fieldErrors } = validateDirectory(formData);
  if (Object.keys(fieldErrors).length) return { fieldErrors, formError: "Check the highlighted fields and try again." };
  const { data: current, error: currentError } = await supabase.from("directories").select("id").eq("id", id).maybeSingle();
  if (currentError) return { fieldErrors: {}, formError: "Could not load this directory. Try again." };
  if (!current) notFound();
  const { error } = await supabase.from("directories").update(values).eq("id", id);
  if (error) {
    console.error("[Admin directory update] Supabase update failed", { code: error.code });
    return { fieldErrors: {}, formError: `Directory could not be updated (code ${error.code}).` };
  }
  revalidatePath("/admin/directories");
  redirect("/admin/directories?updated=1");
}

export type DeleteDirectoryState = { error: string };

export async function deleteDirectoryAction(id: string): Promise<DeleteDirectoryState> {
  if (!UUID_PATTERN.test(id)) return { error: "Directory not found." };
  const supabase = await requireAdmin();
  const { data: directory, error: directoryError } = await supabase.from("directories").select("id, name").eq("id", id).maybeSingle();
  if (directoryError) return { error: "Could not check whether this directory is in use. Try again." };
  if (!directory) return { error: "Directory not found." };

  // listings currently stores only directory_name (no directory_id FK yet).
  // Case-insensitive exact LIKE protects historical rows with capitalization differences.
  const escapedName = directory.name.replace(/[\\%_]/g, "\\$&");
  const { count, error: listingError } = await supabase.from("listings").select("id", { count: "exact", head: true }).ilike("directory_name", escapedName);
  if (listingError) return { error: "Could not verify whether this directory has listing history. Nothing was deleted." };
  if ((count ?? 0) > 0) return { error: `This directory appears in ${count} existing project listing(s). It was kept to protect publication history.` };

  const { error, count: deletedCount } = await supabase.from("directories").delete({ count: "exact" }).eq("id", id);
  if (error) {
    console.error("[Admin directory delete] Supabase delete failed", { code: error.code });
    return { error: `Directory could not be deleted (code ${error.code}).` };
  }
  if (deletedCount === 0) return { error: "Directory not found." };
  revalidatePath("/admin/directories");
  redirect("/admin/directories?deleted=1");
}
