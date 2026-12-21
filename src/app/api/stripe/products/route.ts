import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripeClient, handleStripeError } from "@/lib/stripe-server";
import { toMinorUnits } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const { stripe } = getStripeClient(request);
    const body = await request.json();

    const name = body.name?.trim();
    const description = body.description?.trim() || undefined;
    const amountMajor = Number(body.amount);
    const currency = String(body.currency || "usd").toLowerCase();
    const interval = body.interval?.trim() as
      | Stripe.PriceCreateParams.Recurring.Interval
      | "one_time"
      | undefined;

    if (!name) {
      return NextResponse.json(
        { error: "Product name is required." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(amountMajor) || amountMajor <= 0) {
      return NextResponse.json(
        { error: "Price amount must be greater than 0." },
        { status: 400 }
      );
    }

    const defaultPriceData: Stripe.ProductCreateParams.DefaultPriceData = {
      currency,
      unit_amount: toMinorUnits(amountMajor, currency),
    };

    if (interval && interval !== "one_time") {
      defaultPriceData.recurring = { interval };
    }

    const product = await stripe.products.create({
      name,
      description,
      default_price_data: defaultPriceData,
    });

    return NextResponse.json({
      id: product.id,
      name: product.name,
      default_price: product.default_price,
    });
  } catch (error) {
    return handleStripeError(error);
  }
}
