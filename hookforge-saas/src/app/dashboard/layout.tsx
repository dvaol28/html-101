import { redirect } from "next/navigation";
import DashboardShell from "@/components/DashboardShell";
import { createClient } from "@/lib/supabase/server";
import { getUsage } from "@/lib/usage";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");

  const [{ data: profile }, usage] = await Promise.all([
    supabase.from("profiles").select("full_name, avatar_url, email").eq("id", user.id).maybeSingle(),
    getUsage(supabase, user.id),
  ]);

  return (
    <DashboardShell
      initialUsage={usage}
      user={{
        email: profile?.email || user.email || "",
        name: profile?.full_name ?? null,
        avatarUrl: profile?.avatar_url ?? null,
      }}
    >
      {children}
    </DashboardShell>
  );
}
