import { ProjectForm } from "./project-form";
import { createClient } from "@/lib/supabase/server";
import type { Directory } from "@/lib/directories";

export const metadata = { title: "Add a project — Listingrowth" };

export default async function NewProjectPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("client_directory_catalog").select("id, name, website_url, submission_url, domain_rating, category, pricing_type, price").order("name", { ascending: true }).range(0, 4999);
  if (error) throw new Error("Could not load the directory catalog.");
  const directories = (data ?? []).map((directory) => ({ ...directory, notes: null, created_at: "", updated_at: "" })) as Directory[];
  return <ProjectForm aiConfigured={Boolean(process.env.DEEPSEEK_API_KEY)} directories={directories} />;
}
