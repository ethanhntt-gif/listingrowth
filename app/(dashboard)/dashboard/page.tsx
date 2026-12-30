import Link from "next/link";
import { ArrowRight, ArrowUpRight, FolderPlus, Globe2, ListChecks, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Overview — Listingrowth" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { count } = user ? await supabase.from("projects").select("id", { count: "exact", head: true }).eq("user_id", user.id) : { count: null };
  return <div className="dashboard-content"><div className="dash-topline"><div><span className="dash-date">YOUR WORKSPACE</span><h1>Welcome back!</h1><p>Manage your projects and track their listing progress in one place.</p></div><Link className="button button-dark button-small" href="/dashboard/projects/new"><Plus size={15} /> Add project</Link></div>
    <div className="dash-summary"><div><span className="summary-icon summary-blue"><FolderPlus size={18} /></span><span className="summary-label">Projects</span><strong>{count ?? "—"}</strong><small>{count ? "In your workspace" : "Ready when you are"}</small></div><div><span className="summary-icon summary-lilac"><ListChecks size={18} /></span><span className="summary-label">Submissions</span><strong>—</strong><small>Nothing to track yet</small></div><div><span className="summary-icon summary-green"><Globe2 size={18} /></span><span className="summary-label">Published links</span><strong>—</strong><small>Your wins will show here</small></div></div>
    {count === 0 ? <section className="empty-projects"><div className="empty-art"><div className="empty-art-center"><span className="mini-mark"><i /><i /><i /></span></div><span className="empty-art-chip chip-one"><Globe2 size={15} /></span><span className="empty-art-chip chip-two"><ListChecks size={15} /></span><span className="empty-art-chip chip-three"><ArrowUpRight size={14} /></span><span className="empty-art-line line-one" /><span className="empty-art-line line-two" /></div><h2>Your first project starts here.</h2><p>Add your product to start organizing directory submissions and tracking the links you earn.</p><Link className="button button-dark" href="/dashboard/projects/new">Add your first project <ArrowRight size={15} /></Link><span className="empty-hint">Your projects stay private to your workspace.</span></section> : <section className="overview-projects-panel"><div><span className="summary-icon summary-blue"><FolderPlus size={18} /></span><h2>{count === null ? "Projects are ready when you are." : "Your project workspace is growing."}</h2><p>{count === null ? "Open My Projects to view your saved products." : `${count} ${count === 1 ? "project is" : "projects are"} saved in your workspace.`}</p></div><Link className="button button-light" href="/dashboard/projects">View my projects <ArrowRight size={15} /></Link></section>}
    <div className="dash-bottom-note"><span>Need a hand getting started?</span><a href="mailto:hello@listingrowth.com">Talk to our team <ArrowUpRight size={14} /></a></div>
  </div>;
}
