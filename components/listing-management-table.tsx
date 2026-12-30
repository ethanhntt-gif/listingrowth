"use client";

import Link from "next/link";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { bulkUpdateListingStatusAction, updateListingQuickAction } from "@/app/(admin)/admin/projects/[id]/listing-actions";

export type ManagedListing = {
  id: string;
  directory_id: string | null;
  directory_name: string;
  directory_url: string | null;
  domain_rating: number | null;
  status: string;
  published_url: string | null;
  submitted_at: string | null;
  published_at: string | null;
  created_at: string;
  login: string;
  password: string;
};

const FILTER_STATUSES = ["pending", "in_progress", "published", "rejected"] as const;
const MANAGER_STATUSES = ["pending", "published", "rejected"] as const;
const STATUS_LABEL: Record<string, string> = { pending: "Pending", in_progress: "In progress", published: "Published", rejected: "Rejected" };

function dateLabel(value: string | null) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(parsed);
}

function safeExternalUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

export function ListingManagementTable({ projectId, listings }: { projectId: string; listings: ManagedListing[] }) {
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState<Set<string>>(new Set());
  const [targetStatus, setTargetStatus] = useState("pending");
  const [message, setMessage] = useState("");
  const [activeListing, setActiveListing] = useState<ManagedListing | null>(null);
  const [quickError, setQuickError] = useState("");
  const [quickFieldErrors, setQuickFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const [quickPending, startQuickTransition] = useTransition();
  const router = useRouter();
  const visible = useMemo(() => listings.filter((listing) =>
    (!filter || listing.status === filter)
    && (!query.trim() || listing.directory_name.toLowerCase().includes(query.trim().toLowerCase())),
  ), [listings, filter, query]);
  const allVisibleSelected = visible.length > 0 && visible.every((listing) => selection.has(listing.id));

  function updateSelected() {
    const ids = [...selection];
    if (!ids.length || !window.confirm(`Change the status of ${ids.length} selected ${ids.length === 1 ? "listing" : "listings"} to ${STATUS_LABEL[targetStatus]}? Published URLs and dates will stay unchanged.`)) return;
    setMessage("");
    startTransition(async () => {
      const result = await bulkUpdateListingStatusAction(projectId, ids, targetStatus);
      if (result.error) { setMessage(result.error); return; }
      setSelection(new Set());
      setMessage(`Updated ${result.updated ?? ids.length} listings.`);
      router.refresh();
    });
  }

  function openListing(listing: ManagedListing) {
    setActiveListing(listing);
    setQuickError("");
    setQuickFieldErrors({});
  }

  function saveQuickListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeListing || quickPending) return;
    const formData = new FormData(event.currentTarget);
    startQuickTransition(async () => {
      const result = await updateListingQuickAction(projectId, activeListing.id, formData);
      setQuickError(result.error);
      setQuickFieldErrors(result.fieldErrors ?? {});
      if (result.saved) {
        setActiveListing(null);
        router.refresh();
      }
    });
  }

  return <>
    <div className="admin-listing-controls">
      <label className="admin-search-box"><Search size={15} /><input type="search" placeholder="Search directory" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <div className="admin-listing-filter-tabs" aria-label="Filter listings">
        {[ ["", "All"], ...FILTER_STATUSES.map((status) => [status, STATUS_LABEL[status]]) ].map(([status, label]) => <button type="button" key={status} className={filter === status ? "is-active" : ""} onClick={() => setFilter(status)}>{label} <span>{status ? listings.filter((listing) => listing.status === status).length : listings.length}</span></button>)}
      </div>
    </div>
    {selection.size > 0 && <div className="admin-bulk-listing-bar"><strong>{selection.size} selected</strong><select className="admin-filter-select" value={targetStatus} onChange={(event) => setTargetStatus(event.target.value)} aria-label="New status">{MANAGER_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABEL[status]}</option>)}</select><button className="button button-dark button-small" type="button" onClick={updateSelected} disabled={pending}>{pending ? "Updating…" : "Update status"}</button><button className="admin-clear-search" type="button" onClick={() => setSelection(new Set())}>Clear selection</button></div>}
    {message && <div className={message.startsWith("Updated") ? "admin-success-alert" : "admin-inline-error"} role={message.startsWith("Updated") ? "status" : "alert"}>{message}</div>}
    {visible.length ? <div className="admin-table-scroll"><table className="admin-table admin-managed-listings"><thead><tr><th><input type="checkbox" aria-label="Select all visible listings" checked={allVisibleSelected} onChange={() => setSelection((current) => { const next = new Set(current); if (allVisibleSelected) visible.forEach((listing) => next.delete(listing.id)); else visible.forEach((listing) => next.add(listing.id)); return next; })} /></th><th>Directory</th><th>Website</th><th>DR</th><th>Status</th><th>Submitted</th><th>Published URL</th><th>Actions</th></tr></thead><tbody>{visible.map((listing) => {
      const website = safeExternalUrl(listing.directory_url);
      const published = listing.status === "published" ? safeExternalUrl(listing.published_url) : null;
      return <tr key={listing.id} className="admin-listing-row-clickable" tabIndex={0} aria-label={`Edit ${listing.directory_name} listing`} onClick={(event) => { if ((event.target as HTMLElement).closest("a,button,input,select")) return; openListing(listing); }} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) { event.preventDefault(); openListing(listing); } }}>
        <td><input type="checkbox" aria-label={`Select ${listing.directory_name}`} checked={selection.has(listing.id)} onChange={() => setSelection((current) => { const next = new Set(current); if (next.has(listing.id)) next.delete(listing.id); else next.add(listing.id); return next; })} /></td>
        <td><strong>{listing.directory_name}</strong></td>
        <td>{website ? <a href={website} target="_blank" rel="noopener noreferrer">{new URL(website).host}</a> : "—"}</td>
        <td>{listing.domain_rating ?? "—"}</td>
        <td><span className={`admin-listing-status status-${listing.status}`}>{STATUS_LABEL[listing.status] ?? listing.status}</span></td>
        <td>{dateLabel(listing.submitted_at ?? listing.created_at)}</td>
        <td>{published ? <a href={published} target="_blank" rel="noopener noreferrer">Open URL</a> : "—"}</td>
        <td><Link className="admin-icon-button" href={`/admin/projects/${projectId}/listings/${listing.id}/edit`} aria-label={`Open full edit for ${listing.directory_name} listing`}>Edit</Link></td>
      </tr>;
    })}</tbody></table></div> : <div className="admin-empty-state"><Search size={20} /><strong>No listings match</strong><span>Adjust the search or status filter.</span></div>}
    {activeListing && <div className="admin-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !quickPending) setActiveListing(null); }}>
      <section className="admin-listing-quick-dialog" role="dialog" aria-modal="true" aria-labelledby="listing-quick-title">
        <header className="admin-listing-quick-header"><div><span>Edit listing</span><h2 id="listing-quick-title">{activeListing.directory_name}</h2><p>Update publication details and sign-in information.</p></div><button className="admin-listing-quick-close" type="button" aria-label="Close listing editor" onClick={() => setActiveListing(null)} disabled={quickPending}>×</button></header>
        <form onSubmit={saveQuickListing} className="admin-listing-quick-form">
          <label className="project-field" htmlFor="quick-listing-status"><span>Status <b>*</b></span><select id="quick-listing-status" name="status" defaultValue={activeListing.status}>{activeListing.status === "in_progress" && <option value="in_progress">In progress</option>}<option value="pending">Pending</option><option value="published">Published</option><option value="rejected">Rejected</option></select>{quickFieldErrors.status && <small className="admin-form-field-error">{quickFieldErrors.status}</small>}</label>
          <label className="project-field" htmlFor="quick-listing-published-url"><span>Published page URL</span><input id="quick-listing-published-url" name="published_url" type="url" placeholder="https://directory.com/product" defaultValue={activeListing.published_url ?? ""} />{quickFieldErrors.published_url && <small className="admin-form-field-error">{quickFieldErrors.published_url}</small>}</label>
          <div className="admin-listing-quick-credentials"><label className="project-field" htmlFor="quick-listing-login"><span>Login</span><input id="quick-listing-login" name="login" type="text" autoComplete="off" defaultValue={activeListing.login} maxLength={500} />{quickFieldErrors.login && <small className="admin-form-field-error">{quickFieldErrors.login}</small>}</label><label className="project-field" htmlFor="quick-listing-password"><span>Password</span><input id="quick-listing-password" name="password" type="text" autoComplete="off" spellCheck={false} defaultValue={activeListing.password} maxLength={2000} />{quickFieldErrors.password && <small className="admin-form-field-error">{quickFieldErrors.password}</small>}</label></div>
          {quickError && <p className="admin-listing-quick-error" role="alert">{quickError}</p>}
          <footer className="admin-listing-quick-actions"><button className="button button-light" type="button" onClick={() => setActiveListing(null)} disabled={quickPending}>Cancel</button><button className="button button-dark" type="submit" disabled={quickPending}>{quickPending ? "Saving…" : "Save listing"}</button></footer>
        </form>
      </section>
    </div>}
  </>;
}
