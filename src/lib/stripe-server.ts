import Stripe from "stripe";
import { NextResponse } from "next/server";

export type KeyMode = "test" | "live" | "restricted";

export interface StripeClientContext {
  stripe: Stripe;
  mode: KeyMode;
  keySource: "header" | "env";
}

export function detectKeyMode(key: string): KeyMode {
  if (key.startsWith("sk_test_") || key.startsWith("rk_test_")) return "test";
  if (key.startsWith("sk_live_") || key.startsWith("rk_live_")) return "live";
  return "restricted";
}

export function resolveSecretKey(request: Request): {
  key: string | null;
  source: "header" | "env" | null;
} {
  const headerKey = request.headers.get("x-stripe-secret-key")?.trim();
  if (headerKey) {
    return { key: headerKey, source: "header" };
  }
  const envKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (envKey) {
    return { key: envKey, source: "env" };
  }
  return { key: null, source: null };
}

export function getStripeClient(request: Request): StripeClientContext {
  const { key, source } = resolveSecretKey(request);
  if (!key || !source) {
    throw new StripeConfigError(
      "No Stripe secret key configured. Add STRIPE_SECRET_KEY to .env.local or enter your key in the API Keys modal.",
      401
    );
  }

  if (!key.startsWith("sk_") && !key.startsWith("rk_")) {
    throw new StripeConfigError(
      "Invalid Stripe secret key format. Secret keys must start with sk_test_, sk_live_, rk_test_, or rk_live_.",
      400
    );
  }

  const stripe = new Stripe(key, {
    typescript: true,
  });

  return {
    stripe,
    mode: detectKeyMode(key),
    keySource: source,
  };
}

export class StripeConfigError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "StripeConfigError";
    this.status = status;
  }
}

export function handleStripeError(error: unknown) {
  if (error instanceof StripeConfigError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  if (error instanceof Stripe.errors.StripeError) {
    return NextResponse.json(
      {
        error: error.message,
        type: error.type,
        code: error.code,
      },
      { status: error.statusCode ?? 400 }
    );
  }

  const message =
    error instanceof Error ? error.message : "An unexpected error occurred";
  return NextResponse.json({ error: message }, { status: 500 });
}
