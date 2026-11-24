import "server-only";
import Stripe from "stripe";

export const PRO_PLAN = {
  name: "HookForge Pro",
  priceLabel: "$9.90",
  amountCents: 990,
  currency: "usd",
  interval: "month" as const,
};

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("Missing STRIPE_SECRET_KEY.");
    stripeClient = new Stripe(key, { typescript: true, appInfo: { name: "HookForge AI" } });
  }
  return stripeClient;
}

/**
 * Line item for the $9.90/month plan. Uses STRIPE_PRICE_ID when configured;
 * otherwise falls back to inline price_data so checkout works out of the box in test mode.
 */
export function getProLineItem(): Stripe.Checkout.SessionCreateParams.LineItem {
  const priceId = process.env.STRIPE_PRICE_ID;
  if (priceId) return { price: priceId, quantity: 1 };
  return {
    quantity: 1,
    price_data: {
      currency: PRO_PLAN.currency,
      unit_amount: PRO_PLAN.amountCents,
      recurring: { interval: PRO_PLAN.interval },
      product_data: {
        name: PRO_PLAN.name,
        description: "Unlimited AI content packs, custom Brand Voices, and the Content Vault.",
      },
    },
  };
}

export function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
}
