import { ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <main className="auth-page"><div className="auth-aside"><Link href="/" className="auth-back"><ArrowLeft size={15} /> Back to home</Link><div className="auth-aside-content"><div className="auth-aside-mark"><span className="mini-mark"><i /><i /><i /></span></div><h2>Good products<br />deserve to be found.</h2><p>Keep every submission, update, and published link moving in the same direction.</p><div className="auth-aside-foot"><ShieldCheck size={16} /> Your workspace, kept private.</div></div><span className="auth-aside-copyright">© {new Date().getFullYear()} Listingrowth</span></div><section className="auth-main"><div className="auth-mobile-brand"><Brand /></div>{children}<Link className="auth-legal" href="mailto:hello@listingrowth.com?subject=Privacy%20Policy">Privacy & support</Link></section></main>;
}
