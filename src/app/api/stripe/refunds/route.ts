import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripeClient, handleStripeError } from "@/lib/stripe-server";
import { toMinorUnits } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const { stripe } = getStripeClient(request);
    const body = await request.json();

    const chargeId = body.chargeId?.trim();
    const currency = String(body.currency || "usd").toLowerCase();
    const amountMajor =
      body.amount !== undefined && body.amount !== ""
        ? Number(body.amount)
        : undefined;
    const reason = body.reason?.trim() as
      | Stripe.RefundCreateParams.Reason
      | undefined;

    if (!chargeId) {
      return NextResponse.json(
        { error: "Charge ID is required." },
        { status: 400 }
      );
    }

    const params: Stripe.RefundCreateParams = {
      charge: chargeId,
    };

    if (amountMajor !== undefined) {
      if (!Number.isFinite(amountMajor) || amountMajor <= 0) {
        return NextResponse.json(
          { error: "Partial refund amount must be greater than 0." },
          { status: 400 }
        );
      }
      params.amount = toMinorUnits(amountMajor, currency);
    }

    if (
      reason &&
      ["duplicate", "fraudulent", "requested_by_customer"].includes(reason)
    ) {
      params.reason = reason;
    }

    const refund = await stripe.refunds.create(params);

    return NextResponse.json({
      id: refund.id,
      amount: refund.amount,
      currency: refund.currency,
      status: refund.status,
    });
  } catch (error) {
    return handleStripeError(error);
  }
}
