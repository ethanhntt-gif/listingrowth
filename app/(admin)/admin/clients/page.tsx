import Link from "next/link";
import { ArrowRight, Search, UsersRound } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Clients — Listingrowth Admin" };

function searchTerm(value: string) {
  return value.replace(/[^\p{L}\p{N}@._ -]/gu, " ").trim().slice(0, 80);
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export default async function AdminClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  const query = searchTerm(params.q ?? "");
  const supabase = await createClient();
  let clientQuery = supabase.from("profiles").select("id, full_name, email, created_at").eq("role", "client").order("created_at", { ascending: false });
  if (query) clientQuery = clientQuery.or(`full_name.ilike.%${query}%,email.ilike.%${query}%`);
  const [clientResult, projectResult] = await Promise.all([
    clientQuery,
    supabase.from("projects").select("id, user_id"),
  ]);
  const counts = new Map<string, number>();
  for (const project of projectResult.data ?? []) counts.set(project.user_id, (counts.get(project.user_id) ?? 0) + 1);
  const clients = clientResult.data ?? [];

  return <div className="admin-content">
    <div className="admin-page-heading"><div><span className="admin-eyebrow">MANAGEMENT</span><h1>Clients</h1><p>Search registered client accounts and open their workspace details.</p></div></div>
    <section className="admin-panel">
      <form className="admin-search-form" action="/admin/clients" method="get"><label className="admin-search-box"><Search size={15} /><input name="q" type="search" placeholder="Search name or email" defaultValue={params.q ?? ""} /></label><button className="button button-dark button-small" type="submit">Search</button>{query && <Link className="admin-clear-search" href="/admin/clients">Clear</Link>}</form>
      {clientResult.error || projectResult.error ? <div className="admin-inline-error" role="alert">We couldn’t load client records. Check Supabase admin read policies and try again.</div> : clients.length === 0 ? <div className="admin-empty-state"><UsersRound size={21} /><strong>{query ? "No matching clients" : "No clients yet"}</strong><span>{query ? "Try another name or email." : "Registered client accounts will appear here."}</span></div> : <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Client name</th><th>Email</th><th>Registration date</th><th>Projects</th><th>Actions</th></tr></thead><tbody>{clients.map((client) => <tr key={client.id}><td><Link className="admin-primary-link" href={`/admin/clients/${client.id}`}>{client.full_name || "Unnamed client"}<ArrowRight size={13} /></Link></td><td>{client.email}</td><td>{formatDate(client.created_at)}</td><td><span className="admin-count-pill">{counts.get(client.id) ?? 0}</span></td><td><Link className="admin-row-link" href={`/admin/clients/${client.id}`} aria-label={`Open ${client.full_name || client.email}`}><ArrowRight size={15} /></Link></td></tr>)}</tbody></table></div>}
      {!clientResult.error && clients.length > 0 && <div className="admin-table-foot">{clients.length} {clients.length === 1 ? "client" : "clients"}{query ? " found" : " total"}</div>}
    </section>
  </div>;
}
