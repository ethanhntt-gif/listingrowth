import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Directory } from "@/lib/directories";
import { DirectoryForm } from "@/components/directory-form";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const metadata = { title: "Edit directory — Listingrowth Admin" };

export default async function EditDirectoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase.from("directories").select("id, name, website_url, submission_url, domain_rating, category, pricing_type, price, notes, created_at, updated_at").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load directory for editing.");
  if (!data) notFound();
  return <div className="admin-content admin-directory-form-page"><Link className="admin-back-link" href="/admin/directories"><ArrowLeft size={14} /> Back to directories</Link><div className="admin-page-heading"><div><span className="admin-eyebrow">CATALOG</span><h1>Edit directory</h1><p>Update catalog information for {data.name}.</p></div></div><DirectoryForm directory={data as Directory} /></div>;
}
