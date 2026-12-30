"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Search } from "lucide-react";
import { assignDirectoriesAction } from "@/app/(admin)/admin/projects/[id]/listing-actions";
import type { Directory } from "@/lib/directories";

export function DirectoryAssignmentTable({ projectId, directories, assignedIds }: { projectId: string; directories: Directory[]; assignedIds: string[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [pricing, setPricing] = useState("");
  const [sort, setSort] = useState<"desc" | "asc">("desc");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const assigned = useMemo(() => new Set(assignedIds), [assignedIds]);
  const categories = useMemo(() => [...new Set(directories.map((item) => item.category).filter((item): item is string => Boolean(item)))].sort(), [directories]);
  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return directories.filter((item) => (!normalized || item.name.toLowerCase().includes(normalized)) && (!category || item.category === category) && (!pricing || item.pricing_type === pricing))
      .sort((a, b) => sort === "desc" ? (b.domain_rating ?? -1) - (a.domain_rating ?? -1) : (a.domain_rating ?? 101) - (b.domain_rating ?? 101));
  }, [directories, query, category, pricing, sort]);
  const selectable = visible.filter((item) => !assigned.has(item.id));
  const allVisibleSelected = selectable.length > 0 && selectable.every((item) => selected.has(item.id));
  const websiteHost = (value: string) => { try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.host : null; } catch { return null; } };

  function toggleAll() {
    setSelected((current) => {
      const next = new Set(current);
      if (allVisibleSelected) selectable.forEach((item) => next.delete(item.id));
      else selectable.forEach((item) => next.add(item.id));
      return next;
    });
  }
  function submit() {
    const ids = [...selected];
    if (!ids.length) return;
    if (!window.confirm(`Assign ${ids.length} ${ids.length === 1 ? "directory" : "directories"} to this project?`)) return;
    setMessage("");
    startTransition(async () => {
      const result = await assignDirectoriesAction(projectId, ids);
      if (result.error) { setMessage(result.error); return; }
      setSelected(new Set());
      setMessage(`Assigned ${result.updated ?? ids.length} ${result.updated === 1 ? "directory" : "directories"}.`);
      router.refresh();
    });
  }

  return <div className="admin-assignment-wrap">
    <div className="admin-assignment-toolbar">
      <label className="admin-search-box"><Search size={15} /><input type="search" placeholder="Search directories" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <select className="admin-filter-select" aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select>
      <select className="admin-filter-select" aria-label="Filter by pricing" value={pricing} onChange={(event) => setPricing(event.target.value)}><option value="">Free and paid</option><option value="free">Free</option><option value="paid">Paid</option></select>
      <button className="admin-filter-select admin-sort-button" type="button" onClick={() => setSort((current) => current === "desc" ? "asc" : "desc")}>DR {sort === "desc" ? "high to low" : "low to high"} {sort === "desc" ? <ArrowDown size={13} /> : <ArrowUp size={13} />}</button>
    </div>
    <div className="admin-assignment-selection"><span>{selected.size} selected</span><button className="button button-dark button-small" type="button" onClick={submit} disabled={!selected.size || isPending}>{isPending ? <><span className="button-spinner" /> Assigning…</> : "Assign selected directories"}</button></div>
    {message && <p className={message.startsWith("Assigned") ? "admin-success-alert" : "admin-inline-error"} role={message.startsWith("Assigned") ? "status" : "alert"}>{message}</p>}
    {visible.length ? <div className="admin-table-scroll"><table className="admin-table admin-assignment-table"><thead><tr><th><input type="checkbox" aria-label="Select all visible unassigned directories" checked={allVisibleSelected} onChange={toggleAll} disabled={!selectable.length} /></th><th>Directory name</th><th>Website</th><th>DR</th><th>Category</th><th>Pricing</th></tr></thead><tbody>{visible.map((directory) => {
      const isAssigned = assigned.has(directory.id);
      const host = websiteHost(directory.website_url);
      return <tr key={directory.id} className={isAssigned ? "is-assigned" : undefined}><td><input type="checkbox" aria-label={`Select ${directory.name}`} checked={isAssigned || selected.has(directory.id)} disabled={isAssigned} onChange={() => setSelected((current) => { const next = new Set(current); if (next.has(directory.id)) next.delete(directory.id); else next.add(directory.id); return next; })} /></td><td><strong>{directory.name}</strong>{isAssigned && <small>Already assigned</small>}</td><td>{host ? <a href={directory.website_url} target="_blank" rel="noopener noreferrer">{host}</a> : "—"}</td><td>{directory.domain_rating ?? "—"}</td><td>{directory.category ?? "—"}</td><td>{directory.pricing_type === "free" ? "Free" : directory.price === null ? "Paid" : `Paid · $${directory.price.toFixed(2)}`}</td></tr>;
    })}</tbody></table></div> : <div className="admin-empty-state"><Search size={20} /><strong>No directories found</strong><span>Adjust the filters or add directories to the catalog.</span></div>}
  </div>;
}
