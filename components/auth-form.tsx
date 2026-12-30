"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { hasSupabaseConfig } from "@/lib/supabase/config";

type Mode = "login" | "signup" | "forgot" | "update";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const configured = hasSupabaseConfig();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!hasSupabaseConfig()) {
      setError("Authentication is not configured yet. Add your Supabase URL and anon key to .env.local.");
      return;
    }
    setPending(true);
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "");
    const password = String(data.get("password") ?? "");
    const supabase = createClient();

    if (mode === "signup") {
      const { data: result, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: String(data.get("name") ?? "").trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (authError) setError(authError.message);
      else if (result.session) window.location.replace("/dashboard");
      else setMessage("Check your inbox to confirm your email, then sign in.");
    } else if (mode === "login") {
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) setError(authError.message);
      else window.location.replace("/dashboard");
    } else if (mode === "forgot") {
      const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
      });
      if (authError) setError(authError.message);
      else setMessage("If an account exists for that email, a password reset link is on its way.");
    } else {
      const { error: authError } = await supabase.auth.updateUser({ password });
      if (authError) setError(authError.message);
      else {
        setMessage("Your password has been updated.");
        window.setTimeout(() => router.push("/dashboard"), 900);
      }
    }
    setPending(false);
  }

  const title = { login: "Welcome back", signup: "Create your account", forgot: "Reset your password", update: "Choose a new password" }[mode];
  const submitLabel = { login: "Sign in", signup: "Create account", forgot: "Send reset link", update: "Save new password" }[mode];

  return (
    <form className="auth-form" onSubmit={submit}>
      <div className="auth-title"><h1>{title}</h1><p>{mode === "signup" ? "Start building a more discoverable product." : mode === "login" ? "Sign in to pick up where you left off." : mode === "forgot" ? "We’ll email you a link to reset it." : "Make it something only you know."}</p></div>
      {!configured && <p className="form-message form-setup" role="status">Account access is not connected yet. Add your Supabase URL and anon key to <code>.env.local</code>.</p>}
      {mode === "signup" && <label>Full name<input name="name" autoComplete="name" placeholder="Alex Morgan" required maxLength={100} /></label>}
      {mode !== "update" && <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@company.com" required /></label>}
      {mode !== "forgot" && <label>{mode === "update" ? "New password" : "Password"}<input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder={mode === "update" ? "At least 8 characters" : "8 characters or more"} minLength={8} required /></label>}
      {error && <p className="form-message form-error" role="alert">{error}</p>}
      {message && <p className="form-message form-success" role="status">{message}</p>}
      <button className="button button-dark button-wide" type="submit" disabled={pending || !configured}>{pending ? "Please wait…" : submitLabel}</button>
      {mode === "signup" && <p className="auth-terms">By creating an account, you agree to our <Link href="/terms">Terms of Service</Link> and acknowledge our <Link href="/privacy">Privacy Policy</Link>. Purchases are subject to our <Link href="/refund-policy">Refund Policy</Link>.</p>}
      {mode === "login" && <Link className="auth-forgot" href="/forgot-password">Forgot password?</Link>}
      <p className="auth-switch">{mode === "login" ? <>New to Listingrowth? <Link href="/signup">Create an account</Link></> : mode === "signup" ? <>Already have an account? <Link href="/login">Sign in</Link></> : mode === "forgot" ? <>Remember it? <Link href="/login">Sign in</Link></> : <>Back to <Link href="/login">sign in</Link></>}</p>
    </form>
  );
}
