import { NextResponse } from "next/server";
import { getStripeClient, handleStripeError } from "@/lib/stripe-server";

export async function POST(request: Request) {
  try {
    const { stripe } = getStripeClient(request);
    const body = await request.json();

    const name = body.name?.trim() || undefined;
    const email = body.email?.trim() || undefined;
    const phone = body.phone?.trim() || undefined;
    const description = body.description?.trim() || undefined;

    if (!name && !email) {
      return NextResponse.json(
        { error: "Provide at least a customer name or email." },
        { status: 400 }
      );
    }

    const customer = await stripe.customers.create({
      name,
      email,
      phone,
      description,
    });

    return NextResponse.json({
      id: customer.id,
      name: customer.name,
      email: customer.email,
      created: customer.created,
    });
  } catch (error) {
    return handleStripeError(error);
  }
}
