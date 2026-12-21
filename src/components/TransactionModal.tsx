"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  CreditCard,
  FileText,
  Landmark,
  Link2,
  Package,
  UserPlus,
  X,
} from "lucide-react";
import { SUPPORTED_CURRENCIES } from "@/lib/format";
import type { CustomerRow, KeyMode } from "@/types/stripe";
import { CardChargeForm } from "./CardChargeForm";

export type ActionTab =
  | "payment_link"
  | "card_charge"
  | "invoice"
  | "customer"
  | "product"
  | "payout";

interface TransactionModalProps {
  isOpen: boolean;
  initialTab: ActionTab;
  initialCustomerId?: string;
  mode: KeyMode;
  defaultCurrency: string;
  publishableKey: string;
  customers: CustomerRow[];
  apiHeaders: Record<string, string>;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onOpenKeys: () => void;
}

const TABS: { id: ActionTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "payment_link", label: "Payment Link", icon: Link2 },
  { id: "card_charge", label: "Card Charge", icon: CreditCard },
  { id: "invoice", label: "Send Invoice", icon: FileText },
  { id: "customer", label: "Customer", icon: UserPlus },
  { id: "product", label: "Product", icon: Package },
  { id: "payout", label: "Payout", icon: Landmark },
];

export function TransactionModal({
  isOpen,
  initialTab,
  initialCustomerId,
  mode,
  defaultCurrency,
  publishableKey,
  customers,
  apiHeaders,
  onClose,
  onSuccess,
  onOpenKeys,
}: TransactionModalProps) {
  const [tab, setTab] = useState<ActionTab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultLabel, setResultLabel] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Payment Link state
  const [plName, setPlName] = useState("");
  const [plAmount, setPlAmount] = useState("49.00");
  const [plCurrency, setPlCurrency] = useState(defaultCurrency || "usd");

  // Invoice state
  const [invCustomer, setInvCustomer] = useState(
    initialCustomerId || customers[0]?.id || ""
  );
  const [invDesc, setInvDesc] = useState("");
  const [invAmount, setInvAmount] = useState("100.00");
  const [invCurrency, setInvCurrency] = useState(defaultCurrency || "usd");
  const [invDueDays, setInvDueDays] = useState("7");
  const [invSendEmail, setInvSendEmail] = useState(false);

  // Customer state
  const [custName, setCustName] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custDesc, setCustDesc] = useState("");

  // Product state
  const [prodName, setProdName] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodAmount, setProdAmount] = useState("29.00");
  const [prodCurrency, setProdCurrency] = useState(defaultCurrency || "usd");
  const [prodInterval, setProdInterval] = useState("one_time");

  // Payout state
  const [payoutAmount, setPayoutAmount] = useState("100.00");
  const [payoutCurrency, setPayoutCurrency] = useState(defaultCurrency || "usd");
  const [payoutDesc, setPayoutDesc] = useState("");

  if (!isOpen) return null;

  function resetFeedback() {
    setError(null);
    setResultUrl(null);
    setResultLabel(null);
    setCopied(false);
  }

  async function postJson(path: string, payload: Record<string, unknown>) {
    setLoading(true);
    resetFeedback();
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...apiHeaders,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed.");
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy(url: string) {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-white">
              Transact with Stripe
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                mode === "live"
                  ? "bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40"
                  : "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
              }`}
            >
              {mode} mode
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1 overflow-x-auto border-b border-slate-800 bg-slate-950/50 px-4 py-2">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  resetFeedback();
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="overflow-y-auto p-6">
          {resultUrl && (
            <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <p className="text-xs font-semibold text-emerald-300">
                {resultLabel || "Created successfully"}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={resultUrl}
                  className="w-full rounded-lg border border-emerald-500/30 bg-slate-950 px-3 py-1.5 font-mono text-xs text-emerald-200"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(resultUrl)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <a
                  href={resultUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-500/30 px-2.5 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20"
                >
                  Open
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          {tab === "payment_link" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const data = await postJson("/api/stripe/payment-links", {
                  name: plName,
                  amount: Number(plAmount),
                  currency: plCurrency,
                });
                if (data?.url) {
                  setResultUrl(data.url);
                  setResultLabel("Shareable Stripe Checkout link ready:");
                  onSuccess(`Payment Link created (${data.id})`);
                }
              }}
              className="space-y-4"
            >
              <p className="text-xs text-slate-400">
                Generate a hosted Stripe Checkout link you can open immediately or send to a customer — works with just your Secret Key.
              </p>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Item / Service Name
                </label>
                <input
                  type="text"
                  required
                  value={plName}
                  onChange={(e) => setPlName(e.target.value)}
                  placeholder="e.g. Design Retainer or Pro Plan"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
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
                    value={plAmount}
                    onChange={(e) => setPlAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Currency
                  </label>
                  <select
                    value={plCurrency}
                    onChange={(e) => setPlCurrency(e.target.value)}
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
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {loading ? "Creating Payment Link..." : "Create Payment Link"}
              </button>
            </form>
          )}

          {tab === "card_charge" && (
            <CardChargeForm
              publishableKey={publishableKey}
              defaultCurrency={defaultCurrency}
              customers={customers}
              apiHeaders={apiHeaders}
              onSuccess={() => onSuccess("Card payment completed!")}
              onOpenKeys={() => {
                onClose();
                onOpenKeys();
              }}
            />
          )}

          {tab === "invoice" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const data = await postJson("/api/stripe/invoices", {
                  customerId: invCustomer,
                  description: invDesc,
                  amount: Number(invAmount),
                  currency: invCurrency,
                  daysUntilDue: Number(invDueDays),
                  sendEmail: invSendEmail,
                });
                if (data) {
                  if (data.hosted_invoice_url) {
                    setResultUrl(data.hosted_invoice_url);
                    setResultLabel(
                      `Invoice ${data.number || data.id} finalized (${data.status}):`
                    );
                  }
                  onSuccess(`Invoice created (${data.id})`);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Customer
                </label>
                {customers.length === 0 ? (
                  <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                    No customers found yet. Create one in the <strong>Customer</strong> tab first.
                  </p>
                ) : (
                  <select
                    required
                    value={invCustomer}
                    onChange={(e) => setInvCustomer(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Select a customer...</option>
                    {customers.map((cu) => (
                      <option key={cu.id} value={cu.id}>
                        {cu.name || cu.email || cu.id}
                        {cu.email && cu.name ? ` (${cu.email})` : ""}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Line Item Description
                </label>
                <input
                  type="text"
                  required
                  value={invDesc}
                  onChange={(e) => setInvDesc(e.target.value)}
                  placeholder="Monthly retainer — December"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.50"
                    required
                    value={invAmount}
                    onChange={(e) => setInvAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Currency
                  </label>
                  <select
                    value={invCurrency}
                    onChange={(e) => setInvCurrency(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Due (days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={invDueDays}
                    onChange={(e) => setInvDueDays(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={invSendEmail}
                  onChange={(e) => setInvSendEmail(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-950 text-indigo-600"
                />
                Email invoice to customer immediately via Stripe
              </label>

              <button
                type="submit"
                disabled={loading || customers.length === 0}
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {loading ? "Finalizing Invoice..." : "Create & Finalize Invoice"}
              </button>
            </form>
          )}

          {tab === "customer" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const data = await postJson("/api/stripe/customers", {
                  name: custName,
                  email: custEmail,
                  phone: custPhone,
                  description: custDesc,
                });
                if (data) {
                  setCustName("");
                  setCustEmail("");
                  setCustPhone("");
                  setCustDesc("");
                  onSuccess(`Customer created (${data.id})`);
                  onClose();
                }
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="Ada Lovelace"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Email
                  </label>
                  <input
                    type="email"
                    value={custEmail}
                    onChange={(e) => setCustEmail(e.target.value)}
                    placeholder="ada@example.com"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Phone (Optional)
                  </label>
                  <input
                    type="text"
                    value={custPhone}
                    onChange={(e) => setCustPhone(e.target.value)}
                    placeholder="+1 555 0100"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Notes / Description
                  </label>
                  <input
                    type="text"
                    value={custDesc}
                    onChange={(e) => setCustDesc(e.target.value)}
                    placeholder="VIP enterprise account"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {loading ? "Creating Customer..." : "Create Customer"}
              </button>
            </form>
          )}

          {tab === "product" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const data = await postJson("/api/stripe/products", {
                  name: prodName,
                  description: prodDesc,
                  amount: Number(prodAmount),
                  currency: prodCurrency,
                  interval: prodInterval,
                });
                if (data) {
                  setProdName("");
                  setProdDesc("");
                  onSuccess(`Product "${data.name}" created (${data.id})`);
                  onClose();
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Pro Subscription"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Includes unlimited access"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Price
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.50"
                    required
                    value={prodAmount}
                    onChange={(e) => setProdAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Currency
                  </label>
                  <select
                    value={prodCurrency}
                    onChange={(e) => setProdCurrency(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Billing
                  </label>
                  <select
                    value={prodInterval}
                    onChange={(e) => setProdInterval(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="one_time">One-time</option>
                    <option value="month">Monthly</option>
                    <option value="year">Yearly</option>
                    <option value="week">Weekly</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {loading ? "Creating Product..." : "Create Product & Price"}
              </button>
            </form>
          )}

          {tab === "payout" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const data = await postJson("/api/stripe/payouts", {
                  amount: Number(payoutAmount),
                  currency: payoutCurrency,
                  description: payoutDesc,
                });
                if (data) {
                  onSuccess(`Payout initiated (${data.id})`);
                  onClose();
                }
              }}
              className="space-y-4"
            >
              <p className="text-xs text-slate-400">
                Send funds from your Stripe available balance to your default connected bank account or debit card.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Amount
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1.00"
                    required
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Currency
                  </label>
                  <select
                    value={payoutCurrency}
                    onChange={(e) => setPayoutCurrency(e.target.value)}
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
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={payoutDesc}
                  onChange={(e) => setPayoutDesc(e.target.value)}
                  placeholder="Weekly settlement"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {loading ? "Initiating Payout..." : "Create Payout"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
