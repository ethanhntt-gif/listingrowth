import { AuthForm } from "@/components/auth-form";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
export const metadata = { title: "Log in — Listingrowth" };
export default async function LoginPage() {
  if (hasSupabaseConfig()) {
    const { data: { user } } = await (await createClient()).auth.getUser();
    if (user) redirect("/dashboard");
  }
  return <AuthForm mode="login" />;
}
