import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";
import { DirectoryCsvImportForm } from "@/components/directory-csv-import-form";

export const metadata = { title: "Import directories — Listingrowth Admin" };

export default function ImportDirectoriesPage() {
  return <div className="admin-content admin-directory-form-page">
    <Link className="admin-back-link" href="/admin/directories"><ArrowLeft size={14} /> Back to directories</Link>
    <div className="admin-page-heading"><div><span className="admin-eyebrow">CATALOG</span><h1>Import directories</h1><p>Upload a CSV to add multiple directories to the global catalog.</p></div></div>
    <section className="admin-panel admin-csv-import-panel">
      <a className="admin-csv-template-link" href="/directory-import-template.csv" download><Download size={15} /> Download CSV template</a>
      <DirectoryCsvImportForm />
    </section>
  </div>;
}
