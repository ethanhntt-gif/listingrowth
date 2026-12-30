"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validateProjectInput } from "@/lib/project-validation.mjs";
import type { ProjectFormState } from "@/lib/project-form-state";

const LOGO_BUCKET = "listingrowth-project-logos";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function textField(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function faviconUrl(website: URL) {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(website.hostname)}&sz=128`;
}

async function hasValidImageSignature(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (file.type === "image/png") return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte);
  if (file.type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (file.type === "image/webp") return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  return false;
}

export async function updateProjectAction(
  projectId: string,
  _previousState: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  if (!UUID_PATTERN.test(projectId)) notFound();

  const name = textField(formData, "name");
  const websiteUrl = textField(formData, "website_url");
  const description = textField(formData, "description");
  const category = textField(formData, "category");
  const additionalInfo = textField(formData, "additional_info");
  const logoValue = formData.get("logo");
  const logoFile = logoValue instanceof File && logoValue.size > 0 ? logoValue : null;
  const fieldErrors = validateProjectInput(
    { name, website_url: websiteUrl, description, category, additional_info: additionalInfo },
    logoFile ? { type: logoFile.type, size: logoFile.size } : null,
  );
  if (Object.keys(fieldErrors).length) return { fieldErrors, formError: "Check the highlighted fields and try again." };
  if (logoFile && !(await hasValidImageSignature(logoFile))) {
    return { fieldErrors: { logo: "That file doesn’t appear to be a supported image." }, formError: "Check the highlighted fields and try again." };
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");

  const { data: currentProject, error: projectError } = await supabase
    .from("projects")
    .select("id, logo_url, website_url")
    .eq("id", projectId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (projectError) return { fieldErrors: {}, formError: "We couldn’t load this project for editing. Try again." };
  if (!currentProject) notFound();

  let storedLogoIsSiteIcon = false;
  try {
    storedLogoIsSiteIcon = currentProject.logo_url === faviconUrl(new URL(currentProject.website_url));
  } catch {
    storedLogoIsSiteIcon = false;
  }
  let logoUrl = !currentProject.logo_url || storedLogoIsSiteIcon
    ? faviconUrl(new URL(websiteUrl))
    : currentProject.logo_url;
  let uploadedLogoPath: string | null = null;
  if (logoFile) {
    const extension = logoFile.type === "image/jpeg" ? "jpg" : logoFile.type === "image/png" ? "png" : "webp";
    const path = `${user.id}/${projectId}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from(LOGO_BUCKET).upload(path, logoFile, {
      cacheControl: "3600",
      contentType: logoFile.type,
      upsert: false,
    });
    if (uploadError) {
      return { fieldErrors: { logo: "The logo could not be uploaded. Check that Supabase Storage is configured, then try again." }, formError: "Project changes weren’t saved." };
    }
    uploadedLogoPath = path;
    logoUrl = supabase.storage.from(LOGO_BUCKET).getPublicUrl(path).data.publicUrl;
  }

  const { error: updateError } = await supabase
    .from("projects")
    .update({ name, website_url: websiteUrl, description, category, logo_url: logoUrl, additional_info: additionalInfo })
    .eq("id", projectId)
    .eq("user_id", user.id);
  if (updateError) {
    if (uploadedLogoPath) await supabase.storage.from(LOGO_BUCKET).remove([uploadedLogoPath]);
    console.error("[Project update] Supabase update failed", { code: updateError.code, table: "projects" });
    return { fieldErrors: {}, formError: `We couldn’t save the project changes (code ${updateError.code}).` };
  }

  revalidatePath("/dashboard/projects");
  revalidatePath(`/dashboard/projects/${projectId}`);
  redirect(`/dashboard/projects/${projectId}?updated=1`);
}

export type DeleteProjectState = { error: string };

export async function deleteProjectAction(projectId: string): Promise<DeleteProjectState> {
  if (!UUID_PATTERN.test(projectId)) return { error: "This project could not be found." };
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");

  const { error } = await supabase.rpc("soft_delete_project", { p_project_id: projectId });
  if (error) {
    console.error("[Project soft delete] Supabase function failed", { code: error.code });
    if (error.code === "P0002") return { error: "This project could not be found." };
    return { error: `We couldn’t delete this project (code ${error.code}). Try again.` };
  }
  revalidatePath("/dashboard/projects");
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/projects/${projectId}`);
  redirect("/dashboard/projects?deleted=1");
}

