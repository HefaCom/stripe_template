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
    const receiptEmail = body.receiptEmail?.trim() || undefined;
    const customer = body.customer?.trim() || undefined;

    if (!Number.isFinite(amountMajor) || amountMajor <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0." },
        { status: 400 }
      );
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: toMinorUnits(amountMajor, currency),
      currency,
      description,
      receipt_email: receiptEmail,
      customer,
      automatic_payment_methods: { enabled: true },
    });

    return NextResponse.json({
      id: paymentIntent.id,
      client_secret: paymentIntent.client_secret,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
    });
  } catch (error) {
    return handleStripeError(error);
  }
}
