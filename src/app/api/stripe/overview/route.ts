import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripeClient, handleStripeError } from "@/lib/stripe-server";

function unwrapList<T>(result: PromiseSettledResult<{ data: T[] }>): T[] {
  return result.status === "fulfilled" ? result.value.data : [];
}

export async function GET(request: Request) {
  try {
    const { stripe, mode, keySource } = getStripeClient(request);
    const url = new URL(request.url);
    const daysParam = Number(url.searchParams.get("days") || "30");
    const days = [7, 30, 90].includes(daysParam) ? daysParam : 30;
    const sinceUnix = Math.floor(Date.now() / 1000) - days * 86400;

    const [
      balanceRes,
      chargesRes,
      customersRes,
      subscriptionsRes,
      invoicesRes,
      productsRes,
      pricesRes,
      payoutsRes,
      balanceTxRes,
    ] = await Promise.allSettled([
      stripe.balance.retrieve(),
      stripe.charges.list({
        limit: 100,
        created: { gte: sinceUnix },
      }),
      stripe.customers.list({ limit: 50 }),
      stripe.subscriptions.list({ limit: 50, status: "all" }),
      stripe.invoices.list({ limit: 50 }),
      stripe.products.list({ limit: 50, active: true }),
      stripe.prices.list({ limit: 100, active: true }),
      stripe.payouts.list({ limit: 25 }),
      stripe.balanceTransactions.list({ limit: 30 }),
    ]);

    const warnings: string[] = [];
    const checkWarning = (label: string, res: PromiseSettledResult<unknown>) => {
      if (res.status === "rejected") {
        const msg =
          res.reason instanceof Error ? res.reason.message : "Permission denied";
        warnings.push(`${label}: ${msg}`);
      }
    };
    checkWarning("Balance", balanceRes);
    checkWarning("Charges", chargesRes);
    checkWarning("Customers", customersRes);
    checkWarning("Subscriptions", subscriptionsRes);
    checkWarning("Invoices", invoicesRes);
    checkWarning("Products", productsRes);
    checkWarning("Prices", pricesRes);
    checkWarning("Payouts", payoutsRes);
    checkWarning("Balance Transactions", balanceTxRes);

    const balance: Stripe.Balance | null =
      balanceRes.status === "fulfilled" ? balanceRes.value : null;
    const charges = unwrapList(chargesRes);
    const customers = unwrapList(customersRes);
    const subscriptions = unwrapList(subscriptionsRes);
    const invoices = unwrapList(invoicesRes);
    const products = unwrapList(productsRes);
    const prices = unwrapList(pricesRes);
    const payouts = unwrapList(payoutsRes);
    const balanceTransactions = unwrapList(balanceTxRes);

    const primaryCurrency =
      balance?.available[0]?.currency ||
      charges[0]?.currency ||
      "usd";

    // Build daily time series for charts
    const dayMap = new Map<
      string,
      { date: string; gross: number; refunded: number; count: number }
    >();
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dayMap.set(key, { date: key, gross: 0, refunded: 0, count: 0 });
    }

    let grossVolume = 0;
    let refundedVolume = 0;
    let succeededCount = 0;
    let failedCount = 0;
    let pendingCount = 0;
    let refundedCount = 0;

    for (const ch of charges) {
      const dayKey = new Date(ch.created * 1000).toISOString().slice(0, 10);
      const bucket = dayMap.get(dayKey);

      if (ch.status === "succeeded") {
        succeededCount += 1;
        grossVolume += ch.amount;
        refundedVolume += ch.amount_refunded;
        if (ch.refunded || ch.amount_refunded > 0) {
          refundedCount += 1;
        }
        if (bucket) {
          bucket.gross += ch.amount;
          bucket.refunded += ch.amount_refunded;
          bucket.count += 1;
        }
      } else if (ch.status === "failed") {
        failedCount += 1;
      } else {
        pendingCount += 1;
      }
    }

    const activeSubscriptions = subscriptions.filter(
      (s) => s.status === "active" || s.status === "trialing"
    );

    const priceMap = new Map<string, Stripe.Price[]>();
    for (const price of prices) {
      const productId =
        typeof price.product === "string" ? price.product : price.product.id;
      const list = priceMap.get(productId) || [];
      list.push(price);
      priceMap.set(productId, list);
    }

    return NextResponse.json({
      mode,
      keySource,
      days,
      primaryCurrency,
      warnings,
      balance: {
        available: balance?.available ?? [],
        pending: balance?.pending ?? [],
      },
      kpis: {
        grossVolume,
        refundedVolume,
        netVolume: grossVolume - refundedVolume,
        totalCharges: charges.length,
        succeededCount,
        failedCount,
        pendingCount,
        refundedCount,
        successRate:
          charges.length > 0
            ? Math.round((succeededCount / charges.length) * 1000) / 10
            : 100,
        customerCount: customers.length,
        activeSubscriptionCount: activeSubscriptions.length,
      },
      chartSeries: Array.from(dayMap.values()),
      statusBreakdown: [
        { name: "Succeeded", value: succeededCount, color: "#10b981" },
        { name: "Pending", value: pendingCount, color: "#f59e0b" },
        { name: "Failed", value: failedCount, color: "#ef4444" },
        { name: "Refunded", value: refundedCount, color: "#6366f1" },
      ],
      charges: charges.map((c) => ({
        id: c.id,
        amount: c.amount,
        amount_refunded: c.amount_refunded,
        currency: c.currency,
        status: c.status,
        refunded: c.refunded,
        paid: c.paid,
        description: c.description,
        receipt_email: c.receipt_email,
        billing_email: c.billing_details?.email ?? null,
        billing_name: c.billing_details?.name ?? null,
        receipt_url: c.receipt_url,
        payment_intent:
          typeof c.payment_intent === "string"
            ? c.payment_intent
            : c.payment_intent?.id ?? null,
        customer:
          typeof c.customer === "string" ? c.customer : c.customer?.id ?? null,
        payment_method_brand: c.payment_method_details?.card?.brand ?? null,
        payment_method_last4: c.payment_method_details?.card?.last4 ?? null,
        failure_message: c.failure_message,
        created: c.created,
      })),
      customers: customers.map((cu) => ({
        id: cu.id,
        name: cu.name,
        email: cu.email,
        phone: cu.phone,
        description: cu.description,
        balance: cu.balance,
        currency: cu.currency ?? primaryCurrency,
        created: cu.created,
      })),
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        active: p.active,
        created: p.created,
        prices: (priceMap.get(p.id) ?? []).map((pr) => ({
          id: pr.id,
          unit_amount: pr.unit_amount,
          currency: pr.currency,
          type: pr.type,
          interval: pr.recurring?.interval ?? null,
        })),
      })),
      invoices: invoices.map((inv) => ({
        id: inv.id,
        number: inv.number,
        customer_name: inv.customer_name,
        customer_email: inv.customer_email,
        amount_due: inv.amount_due,
        amount_paid: inv.amount_paid,
        currency: inv.currency,
        status: inv.status,
        hosted_invoice_url: inv.hosted_invoice_url,
        created: inv.created,
      })),
      payouts: payouts.map((po) => ({
        id: po.id,
        amount: po.amount,
        currency: po.currency,
        status: po.status,
        method: po.method,
        description: po.description,
        arrival_date: po.arrival_date,
        created: po.created,
      })),
      balanceTransactions: balanceTransactions.map((tx) => ({
        id: tx.id,
        amount: tx.amount,
        fee: tx.fee,
        net: tx.net,
        currency: tx.currency,
        type: tx.type,
        status: tx.status,
        description: tx.description,
        created: tx.created,
      })),
    });
  } catch (error) {
    return handleStripeError(error);
  }
}
