"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { useDashboard } from "@/components/DashboardShell";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/format";
import type { Profile } from "@/lib/types";

const NICHES = ["SaaS & startups", "Marketing", "Personal brand", "Creator economy", "E-commerce", "Finance", "Health & fitness", "Tech & AI", "Education", "Other"];

export default function SettingsPage() {
  const { usage } = useDashboard();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [provider, setProvider] = useState<string>("email");
  const [fullName, setFullName] = useState("");
  const [niche, setNiche] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      setProvider((user.app_metadata?.provider as string | undefined) ?? "email");
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (data) {
        const p = data as Profile;
        setProfile(p);
        setFullName(p.full_name ?? "");
        setNiche(p.niche ?? "");
      }
    })();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setMessage(null);
    const { error } = await createClient()
      .from("profiles")
      .update({ full_name: fullName.trim() || null, niche: niche || null })
      .eq("id", profile.id);
    setSaving(false);
    setMessage(error ? { type: "error", text: "Couldn't save your profile. Please try again." } : { type: "ok", text: "Profile saved." });
  }

  if (!profile) {
    return <div className="card mx-auto h-96 max-w-3xl animate-pulse" />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Settings</h1>
        <p className="mt-1 text-zinc-400">Your profile and account details.</p>
      </div>

      <form onSubmit={save} className="card space-y-5 p-6">
        <h2 className="font-semibold">Profile</h2>
        <div>
          <label className="label" htmlFor="full-name">Display name</label>
          <input id="full-name" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={80} placeholder="Your name" />
        </div>
        <div>
          <label className="label" htmlFor="niche">Your niche</label>
          <select id="niche" className="input" value={niche} onChange={(e) => setNiche(e.target.value)}>
            <option value="">Select your niche</option>
            {NICHES.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-zinc-500">Helps us tailor examples and new templates to your audience.</p>
        </div>
        {message && (
          <p className={`text-sm ${message.type === "ok" ? "text-emerald-400" : "text-red-300"}`}>{message.text}</p>
        )}
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save changes
        </button>
      </form>

      <div className="card p-6">
        <h2 className="font-semibold">Account</h2>
        <dl className="mt-4 divide-y divide-white/5 text-sm">
          {[
            ["Email", profile.email],
            ["Sign-in method", provider === "google" ? "Google" : "Email & password"],
            ["Plan", usage.isPro ? "Pro — $9.90/month" : `Free (${usage.creditsUsed}/${usage.freeLimit} packs used)`],
            ["Member since", formatDate(profile.created_at)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3">
              <dt className="text-zinc-500">{k}</dt>
              <dd className="text-right font-medium text-zinc-200">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
