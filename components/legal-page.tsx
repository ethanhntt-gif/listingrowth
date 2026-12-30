import type { ReactNode } from "react";
import Link from "next/link";
import { Brand } from "@/components/brand";

export type LegalSection = { id: string; title: string; content: ReactNode };

export function LegalPage({ label, title, intro, sections }: { label: string; title: string; intro: ReactNode; sections: LegalSection[] }) {
  return <div className="legal-page">
    <header className="legal-header"><div className="legal-header-inner"><Brand /><nav aria-label="Main navigation"><Link href="/">Home</Link><Link href="/login">Log in</Link></nav></div></header>
    <main className="legal-main">
      <div className="legal-heading"><span className="legal-eyebrow">{label}</span><h1>{title}</h1><div className="legal-intro">{intro}</div></div>
      <div className="legal-layout">
        <nav className="legal-toc" aria-label={title + " table of contents"}><strong>On this page</strong><ol>{sections.map((section, index) => <li key={section.id}><a href={"#" + section.id}><span>{String(index + 1).padStart(2, "0")}</span>{section.title}</a></li>)}</ol></nav>
        <div className="legal-sections">{sections.map((section, index) => <section className="legal-section" id={section.id} key={section.id}><span className="legal-section-index">{String(index + 1).padStart(2, "0")}</span><div><h2>{section.title}</h2><div className="legal-section-content">{section.content}</div></div></section>)}<p className="legal-contact">Questions? Email us at <a href="mailto:hello@listingrowth.com">hello@listingrowth.com</a>.</p></div>
      </div>
    </main>
    <footer className="legal-footer"><div><Brand /><span>© {new Date().getFullYear()} Listingrowth</span></div><nav aria-label="Legal navigation"><Link href="/terms">Terms of Service</Link><Link href="/privacy">Privacy Policy</Link><Link href="/refund-policy">Refund Policy</Link><a href="mailto:hello@listingrowth.com">Contact</a></nav></footer>
  </div>;
}
