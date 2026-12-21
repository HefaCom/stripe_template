import { NextResponse } from "next/server";
import {
  detectKeyMode,
  getStripeClient,
  handleStripeError,
  resolveSecretKey,
} from "@/lib/stripe-server";

export async function GET(request: Request) {
  const envKey = process.env.STRIPE_SECRET_KEY?.trim() || null;
  const envPublishableKey =
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() || null;

  const { key } = resolveSecretKey(request);

  if (!key) {
    return NextResponse.json({
      connected: false,
      envConfigured: Boolean(envKey),
      envMode: envKey ? detectKeyMode(envKey) : null,
      envPublishableKey,
      account: null,
    });
  }

  try {
    const { stripe, mode, keySource } = getStripeClient(request);

    let accountInfo: {
      id: string;
      name: string | null;
      email: string | null;
      country: string | null;
      defaultCurrency: string;
    } | null = null;

    try {
      const account = await stripe.accounts.retrieve(null);
      accountInfo = {
        id: account.id,
        name:
          account.business_profile?.name ||
          account.settings?.dashboard?.display_name ||
          account.email ||
          account.id,
        email: account.email ?? null,
        country: account.country ?? null,
        defaultCurrency: account.default_currency ?? "usd",
      };
    } catch {
      // Restricted keys may not have `accounts` read permission; verify via balance
      const balance = await stripe.balance.retrieve();
      accountInfo = {
        id: "restricted-key-account",
        name: "Stripe Account (Restricted Key)",
        email: null,
        country: null,
        defaultCurrency: balance.available[0]?.currency ?? "usd",
      };
    }

    return NextResponse.json({
      connected: true,
      mode,
      keySource,
      envConfigured: Boolean(envKey),
      envMode: envKey ? detectKeyMode(envKey) : null,
      envPublishableKey,
      account: accountInfo,
    });
  } catch (error) {
    return handleStripeError(error);
  }
}
