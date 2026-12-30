"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function deleteProjectAction(projectId: string): Promise<{ error: string }> {
  if (!UUID_PATTERN.test(projectId)) return { error: "This project could not be found." };
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profileError || profile?.role !== "admin") redirect("/dashboard");

  const { error } = await supabase.rpc("soft_delete_project", { p_project_id: projectId });
  if (error) {
    console.error("[Admin project soft delete] Supabase function failed", { code: error.code });
    if (error.code === "P0002") return { error: "This project could not be found or was already deleted." };
    return { error: `Project could not be deleted (code ${error.code}). Try again.` };
  }

  revalidatePath("/admin/projects");
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath("/admin");
  revalidatePath(`/dashboard/projects/${projectId}`);
  revalidatePath("/dashboard/projects");
  revalidatePath("/dashboard");
  redirect("/admin/projects?deleted=1");
}
