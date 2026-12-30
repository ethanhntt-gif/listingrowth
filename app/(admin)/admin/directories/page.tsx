import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, FileUp, Pencil, Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PROJECT_CATEGORIES } from "@/lib/projects";
import type { Directory } from "@/lib/directories";
import { DirectoryDeleteButton } from "@/components/directory-delete-button";

export const metadata = { title: "Directories — Listingrowth Admin" };
const PAGE_SIZE = 25;

function searchTerm(value: string) {
  return value.replace(/[^\p{L}\p{N}@._ -]/gu, " ").trim().slice(0, 80);
}
function safeWebsite(value: string) {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password ? url.toString() : null;
  } catch { return null; }
}
function paramsHref(values: { q?: string; category?: string; pricing?: string; sort?: string; page?: number }) {
  const params = new URLSearchParams();
  if (values.q) params.set("q", values.q);
  if (values.category) params.set("category", values.category);
  if (values.pricing) params.set("pricing", values.pricing);
  if (values.sort) params.set("sort", values.sort);
  if (values.page && values.page > 1) params.set("page", String(values.page));
  const query = params.toString();
  return `/admin/directories${query ? `?${query}` : ""}`;
}

export default async function AdminDirectoriesPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; pricing?: string; sort?: string; page?: string; created?: string; updated?: string; deleted?: string; imported?: string }> }) {
  const params = await searchParams;
  const query = searchTerm(params.q ?? "");
  const category = PROJECT_CATEGORIES.includes(params.category as typeof PROJECT_CATEGORIES[number]) ? params.category! : "";
  const pricing = params.pricing === "free" || params.pricing === "paid" ? params.pricing : "";
  const sort = params.sort === "asc" ? "asc" : "desc";
  const requestedPage = Number(params.page ?? 1);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const supabase = await createClient();
  let directoryQuery = supabase.from("directories").select("id, name, website_url, submission_url, domain_rating, category, pricing_type, price, notes, created_at, updated_at", { count: "exact" });
  if (query) directoryQuery = directoryQuery.or(`name.ilike.%${query}%,website_url.ilike.%${query}%`);
  if (category) directoryQuery = directoryQuery.eq("category", category);
  if (pricing) directoryQuery = directoryQuery.eq("pricing_type", pricing);
  const { data, count, error } = await directoryQuery.order("domain_rating", { ascending: sort === "asc", nullsFirst: false }).order("name", { ascending: true }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const directories = (data ?? []) as Directory[];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  if (!error && page > totalPages) redirect(paramsHref({ ...{ q: query, category, pricing, sort }, page: totalPages }));
  const filters = { q: query, category, pricing, sort };

  return <div className="admin-content">
    <div className="admin-page-heading"><div><span className="admin-eyebrow">CATALOG</span><h1>Directories</h1><p>Manage the global directory catalog available for future client submissions.</p></div><div className="admin-directory-heading-actions"><Link className="button button-light button-small" href="/admin/directories/import"><FileUp size={15} /> Import CSV</Link><Link className="button button-dark button-small" href="/admin/directories/new"><Plus size={15} /> Add directory</Link></div></div>
    {params.created === "1" && <div className="admin-success-alert" role="status">Directory created.</div>}
    {params.updated === "1" && <div className="admin-success-alert" role="status">Directory updated.</div>}
    {params.deleted === "1" && <div className="admin-success-alert" role="status">Directory deleted.</div>}
    {params.imported && /^\d+$/.test(params.imported) && <div className="admin-success-alert" role="status">Imported {params.imported} {params.imported === "1" ? "directory" : "directories"}.</div>}
    <section className="admin-panel admin-directories-panel">
      <form className="admin-search-form admin-directory-filters" action="/admin/directories" method="get">
        <label className="admin-search-box"><Search size={15} /><input name="q" type="search" placeholder="Search directory or website" defaultValue={params.q ?? ""} /></label>
        <select className="admin-filter-select" name="category" defaultValue={category}><option value="">All categories</option>{PROJECT_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}</select>
        <select className="admin-filter-select" name="pricing" defaultValue={pricing}><option value="">Free and paid</option><option value="free">Free</option><option value="paid">Paid</option></select>
        <select className="admin-filter-select" name="sort" defaultValue={sort}><option value="desc">DR: high to low</option><option value="asc">DR: low to high</option></select>
        <button className="button button-dark button-small" type="submit">Apply</button>
        {(query || category || pricing || sort !== "desc") && <Link className="admin-clear-search" href="/admin/directories">Clear</Link>}
      </form>
      {error ? <div className="admin-inline-error" role="alert">Could not load directories. Check the directories RLS policies and try again.</div> : directories.length === 0 ? <div className="admin-empty-state"><Search size={21} /><strong>{query || category || pricing ? "No matching directories" : "No directories yet"}</strong><span>{query || category || pricing ? "Adjust the search or filters." : "Add your first directory to start the catalog."}</span>{!query && !category && !pricing && <Link className="button button-dark button-small" href="/admin/directories/new"><Plus size={14} /> Add directory</Link>}</div> : <div className="admin-table-scroll"><table className="admin-table admin-directory-table"><thead><tr><th>Directory name</th><th>Website</th><th>Submission URL</th><th><Link className="admin-sort-link" href={paramsHref({ ...filters, sort: sort === "desc" ? "asc" : "desc", page: 1 })}>DR {sort === "desc" ? <ArrowDown size={12} /> : <ArrowUp size={12} />}</Link></th><th>Category</th><th>Pricing</th><th>Actions</th></tr></thead><tbody>{directories.map((directory) => {
        const website = safeWebsite(directory.website_url);
        const submission = safeWebsite(directory.submission_url ?? "");
        return <tr key={directory.id}><td><strong className="admin-directory-name">{directory.name}</strong>{directory.notes && <small className="admin-directory-note">{directory.notes}</small>}</td><td>{website ? <a className="admin-website-link" href={website} target="_blank" rel="noopener noreferrer">{new URL(website).host}<ArrowUpRight size={12} /></a> : directory.website_url}</td><td>{submission ? <a className="admin-website-link" href={submission} target="_blank" rel="noopener noreferrer">Open form<ArrowUpRight size={12} /></a> : <span className="admin-directory-muted">—</span>}</td><td>{directory.domain_rating === null ? <span className="admin-directory-muted">—</span> : <span className="admin-dr-badge">{directory.domain_rating}</span>}</td><td>{directory.category ? <span className="admin-category-badge">{directory.category}</span> : <span className="admin-directory-muted">—</span>}</td><td><span className={`admin-pricing-badge pricing-${directory.pricing_type}`}>{directory.pricing_type === "free" ? "Free" : directory.price === null ? "Paid" : `Paid · $${directory.price.toFixed(2)}`}</span></td><td><span className="admin-directory-actions"><Link className="admin-icon-button" href={`/admin/directories/${directory.id}/edit`} aria-label={`Edit ${directory.name}`}><Pencil size={14} /></Link><DirectoryDeleteButton id={directory.id} name={directory.name} /></span></td></tr>;
      })}</tbody></table></div>}
      {!error && count !== null && count > 0 && <footer className="admin-pagination"><span>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, count)} of {count}</span><div><Link aria-disabled={page <= 1} className={page <= 1 ? "is-disabled" : ""} href={paramsHref({ ...filters, page: Math.max(1, page - 1) })}><ArrowRight className="admin-pagination-prev" size={14} /> Previous</Link><span>Page {page} of {totalPages}</span><Link aria-disabled={page >= totalPages} className={page >= totalPages ? "is-disabled" : ""} href={paramsHref({ ...filters, page: Math.min(totalPages, page + 1) })}>Next <ArrowRight size={14} /></Link></div></footer>}
    </section>
  </div>;
}
