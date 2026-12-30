import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Project } from "@/lib/projects";
import { ProjectEditForm } from "../project-edit-form";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const metadata = { title: "Edit project — Listingrowth" };

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");
  const { data, error } = await supabase
    .from("projects")
    .select("id, name, website_url, description, category, logo_url, additional_info, created_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error("Could not load this project for editing.");
  if (!data) notFound();

  const project = data as Project;
  return <div className="project-form-page project-edit-page">
    <Link className="project-back-link" href={`/dashboard/projects/${id}`}><ArrowLeft size={15} /> Back to project</Link>
    <div className="project-form-heading"><span className="section-kicker">PROJECT SETTINGS</span><h1>Edit project</h1><p>Changes apply to this project and its future directory submissions.</p></div>
    <ProjectEditForm project={project} />
  </div>;
}
