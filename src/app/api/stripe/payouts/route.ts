import { NextResponse } from "next/server";
import { getStripeClient, handleStripeError } from "@/lib/stripe-server";
import { toMinorUnits } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const { stripe } = getStripeClient(request);
    const body = await request.json();

    const amountMajor = Number(body.amount);
    const currency = String(body.currency || "usd").toLowerCase();
    const description = body.description?.trim() || undefined;

    if (!Number.isFinite(amountMajor) || amountMajor <= 0) {
      return NextResponse.json(
        { error: "Payout amount must be greater than 0." },
        { status: 400 }
      );
    }

    const payout = await stripe.payouts.create({
      amount: toMinorUnits(amountMajor, currency),
      currency,
      description,
    });

    return NextResponse.json({
      id: payout.id,
      amount: payout.amount,
      currency: payout.currency,
      status: payout.status,
      arrival_date: payout.arrival_date,
    });
  } catch (error) {
    return handleStripeError(error);
  }
}
