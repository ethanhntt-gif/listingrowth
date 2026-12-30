import { AuthForm } from "@/components/auth-form";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
export const metadata = { title: "Create account — Listingrowth" };
export default async function SignupPage() {
  if (hasSupabaseConfig()) {
    const { data: { user } } = await (await createClient()).auth.getUser();
    if (user) redirect("/dashboard");
  }
  return <AuthForm mode="signup" />;
}
