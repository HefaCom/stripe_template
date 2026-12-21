"use client";

import { useMemo, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { CheckCircle2, CreditCard, KeyRound, Loader2 } from "lucide-react";
import { formatCurrency, SUPPORTED_CURRENCIES } from "@/lib/format";
import type { CustomerRow } from "@/types/stripe";

interface CardChargeFormProps {
  publishableKey: string;
  defaultCurrency: string;
  customers: CustomerRow[];
  apiHeaders: Record<string, string>;
  onSuccess: () => void;
  onOpenKeys: () => void;
}

function CheckoutInner({
  amountLabel,
  onDone,
}: {
  amountLabel: string;
  onDone: (paymentIntentId: string) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setError(null);

    const result = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
    });

    if (result.error) {
      setError(result.error.message || "Payment failed.");
      setSubmitting(false);
    } else if (result.paymentIntent) {
      onDone(result.paymentIntent.id);
    } else {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleConfirm} className="space-y-4">
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
        <PaymentElement />
      </div>
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}
      <button
        type="submit"
        disabled={!stripe || submitting}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Processing payment...
          </>
        ) : (
          <>
            <CreditCard className="h-4 w-4" />
            Charge {amountLabel}
          </>
        )}
      </button>
    </form>
  );
}

export function CardChargeForm({
  publishableKey,
  defaultCurrency,
  customers,
  apiHeaders,
  onSuccess,
  onOpenKeys,
}: CardChargeFormProps) {
  const [amount, setAmount] = useState("25.00");
  const [currency, setCurrency] = useState(defaultCurrency || "usd");
  const [description, setDescription] = useState("");
  const [receiptEmail, setReceiptEmail] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [intentAmount, setIntentAmount] = useState<number>(0);
  const [completedId, setCompletedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stripePromise = useMemo(
    () => (publishableKey ? loadStripe(publishableKey) : null),
    [publishableKey]
  );

  if (!publishableKey || !stripePromise) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-6 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
          <KeyRound className="h-5 w-5" />
        </div>
        <h4 className="text-sm font-semibold text-white">
          Publishable Key Required for Direct Card Entry
        </h4>
        <p className="mx-auto mt-1.5 max-w-sm text-xs text-slate-400">
          To collect card details inside the app using Stripe Elements, add your{" "}
          <code className="text-slate-300">pk_test_...</code> or{" "}
          <code className="text-slate-300">pk_live_...</code> key. Or use the{" "}
          <strong>Payment Link</strong> tab right now with just your Secret Key.
        </p>
        <button
          type="button"
          onClick={onOpenKeys}
          className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
        >
          Add Publishable Key
        </button>
      </div>
    );
  }

  if (completedId) {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
        <h4 className="mt-3 text-base font-semibold text-white">
          Payment Succeeded
        </h4>
        <p className="mt-1 font-mono text-xs text-emerald-300">{completedId}</p>
        <button
          type="button"
          onClick={() => {
            setCompletedId(null);
            setClientSecret(null);
          }}
          className="mt-4 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
        >
          Charge Another Card
        </button>
      </div>
    );
  }

  async function createIntent(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/stripe/payment-intents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...apiHeaders,
        },
        body: JSON.stringify({
          amount: Number(amount),
          currency,
          description,
          receiptEmail,
          customer: customerId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to initialize payment.");

      setClientSecret(data.client_secret);
      setIntentAmount(data.amount);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to initialize payment.");
    } finally {
      setLoading(false);
    }
  }

  if (clientSecret) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-2.5 text-xs">
          <span className="text-slate-400">
            Amount: <strong className="text-white">{formatCurrency(intentAmount, currency)}</strong>
          </span>
          <button
            type="button"
            onClick={() => setClientSecret(null)}
            className="text-indigo-400 hover:text-indigo-300"
          >
            Change amount
          </button>
        </div>

        <Elements
          stripe={stripePromise}
          options={{
            clientSecret,
            appearance: { theme: "night" },
          }}
        >
          <CheckoutInner
            amountLabel={formatCurrency(intentAmount, currency)}
            onDone={(id) => {
              setCompletedId(id);
              onSuccess();
            }}
          />
        </Elements>
      </div>
    );
  }

  return (
    <form onSubmit={createIntent} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Amount
          </label>
          <input
            type="number"
            step="0.01"
            min="0.50"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Currency
          </label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            {SUPPORTED_CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-slate-300">
          Customer (Optional)
        </label>
        <select
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
        >
          <option value="">Guest / No customer</option>
          {customers.map((cu) => (
            <option key={cu.id} value={cu.id}>
              {cu.name || cu.email || cu.id}
              {cu.email && cu.name ? ` (${cu.email})` : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Description (Optional)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Consulting deposit"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Receipt Email (Optional)
          </label>
          <input
            type="email"
            value={receiptEmail}
            onChange={(e) => setReceiptEmail(e.target.value)}
            placeholder="customer@example.com"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Preparing card form...
          </>
        ) : (
          "Continue to Card Entry"
        )}
      </button>
    </form>
  );
}
