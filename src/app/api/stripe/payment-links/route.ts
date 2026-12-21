import { NextResponse } from "next/server";
import { getStripeClient, handleStripeError } from "@/lib/stripe-server";
import { toMinorUnits } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const { stripe } = getStripeClient(request);
    const body = await request.json();

    let priceId: string | undefined = body.priceId?.trim() || undefined;
    const quantity = Math.max(1, Number(body.quantity) || 1);

    if (!priceId) {
      const productName = String(body.name || "").trim();
      const amountMajor = Number(body.amount);
      const currency = String(body.currency || "usd").toLowerCase();

      if (!productName) {
        return NextResponse.json(
          { error: "Item name is required." },
          { status: 400 }
        );
      }
      if (!Number.isFinite(amountMajor) || amountMajor <= 0) {
        return NextResponse.json(
          { error: "Amount must be greater than 0." },
          { status: 400 }
        );
      }

      const price = await stripe.prices.create({
        currency,
        unit_amount: toMinorUnits(amountMajor, currency),
        product_data: {
          name: productName,
        },
      });
      priceId = price.id;
    }

    const paymentLink = await stripe.paymentLinks.create({
      line_items: [{ price: priceId, quantity }],
    });

    return NextResponse.json({
      id: paymentLink.id,
      url: paymentLink.url,
      active: paymentLink.active,
    });
  } catch (error) {
    return handleStripeError(error);
  }
}
