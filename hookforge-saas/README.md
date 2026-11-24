# HookForge AI

Turn one idea into an X thread, LinkedIn post, 30-second video script and newsletter — in your brand voice.
Free tier: 3 content packs. Pro: **$9.90/month** (unlimited packs, Brand Voices, Vault status tracker).

**Stack:** Next.js 15 (App Router) · Tailwind · Supabase (Auth + Postgres + RLS) · Anthropic Claude · Stripe · Remotion.

## Setup

1. `npm install`
2. Copy `.env.example` → `.env.local` and fill in every key.
3. **Supabase:** run `supabase/schema.sql` in the SQL editor. Enable Email and Google providers under
   Authentication → Providers, and add `http://localhost:3000/auth/callback` (and your production URL) to the redirect URLs.
4. **Stripe:** create a product "HookForge Pro" with a $9.90/month recurring price and set `STRIPE_PRICE_ID`
   (if unset, checkout uses an inline $9.90/month price). Enable the Customer Portal in the Stripe Dashboard.
   Add a webhook to `https://YOUR_DOMAIN/api/webhooks/stripe` with events
   `checkout.session.completed`, `customer.subscription.created|updated|deleted|paused|resumed`.
   Local testing: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.
5. `npm run dev` → http://localhost:3000

## How credits work

`consume_generation_credit()` (Postgres, row-locked) atomically reserves a free credit before calling Claude, so
parallel requests can't bypass the 3-pack cap. Failed generations are refunded through a service-role-only function.
Users can't write `credits_used`, `stripe_customer_id` or `subscriptions` — column grants + RLS block it.

## Promo video (`promo-video/`)

22s · 1080×1920 · 60fps vertical promo (Hook → Brand → Live demo → Generated cards → $9.90 CTA).

```bash
cd promo-video
npm install
npm run studio   # preview in the browser
npm run render   # → out/hookforge-promo.mp4
```
