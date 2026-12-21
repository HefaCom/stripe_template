import { NextResponse } from "next/server";
import { getStripeClient, handleStripeError } from "@/lib/stripe-server";
import { toMinorUnits } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const { stripe } = getStripeClient(request);
    const body = await request.json();

    const customerId = body.customerId?.trim();
    const description = body.description?.trim() || "Invoice item";
    const amountMajor = Number(body.amount);
    const currency = String(body.currency || "usd").toLowerCase();
    const daysUntilDue = Math.max(1, Number(body.daysUntilDue) || 7);
    const sendEmail = Boolean(body.sendEmail);

    if (!customerId) {
      return NextResponse.json(
        { error: "Customer is required." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(amountMajor) || amountMajor <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0." },
        { status: 400 }
      );
    }

    const invoice = await stripe.invoices.create({
      customer: customerId,
      collection_method: "send_invoice",
      days_until_due: daysUntilDue,
      auto_advance: true,
    });

    await stripe.invoiceItems.create({
      customer: customerId,
      invoice: invoice.id,
      amount: toMinorUnits(amountMajor, currency),
      currency,
      description,
    });

    let finalInvoice = await stripe.invoices.finalizeInvoice(invoice.id);
    if (sendEmail) {
      finalInvoice = await stripe.invoices.sendInvoice(invoice.id);
    }

    return NextResponse.json({
      id: finalInvoice.id,
      number: finalInvoice.number,
      status: finalInvoice.status,
      hosted_invoice_url: finalInvoice.hosted_invoice_url,
      amount_due: finalInvoice.amount_due,
      currency: finalInvoice.currency,
    });
  } catch (error) {
    return handleStripeError(error);
  }
}
