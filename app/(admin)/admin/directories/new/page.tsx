import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DirectoryForm } from "@/components/directory-form";

export const metadata = { title: "Add directory — Listingrowth Admin" };

export default function NewDirectoryPage() {
  return <div className="admin-content admin-directory-form-page"><Link className="admin-back-link" href="/admin/directories"><ArrowLeft size={14} /> Back to directories</Link><div className="admin-page-heading"><div><span className="admin-eyebrow">CATALOG</span><h1>Add directory</h1><p>Add a directory to the global Listingrowth catalog.</p></div></div><DirectoryForm /></div>;
}
