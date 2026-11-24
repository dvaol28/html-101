"use client";

import { useState } from "react";
import { ExternalLink, Loader2, Zap } from "lucide-react";
import { startCheckout } from "@/components/PaywallModal";

export function UpgradeButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        className="btn-primary w-full py-3 text-base"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setError(null);
          const err = await startCheckout();
          if (err) {
            setError(err);
            setLoading(false);
          }
        }}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
        Upgrade to Pro — $9.90/month
      </button>
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
    </div>
  );
}

export function ManageButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        className="btn-secondary w-full"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setError(null);
          const res = await fetch("/api/stripe/portal", { method: "POST" });
          const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
          if (res.ok && data.url) {
            window.location.href = data.url;
            return;
          }
          setError(data.error ?? "Couldn't open the billing portal.");
          setLoading(false);
        }}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ExternalLink className="h-4 w-4" />}
        Manage subscription
      </button>
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
    </div>
  );
}
