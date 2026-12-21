"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  DollarSign,
  ExternalLink,
  FileText,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Link2,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";
import type { ChargeRow, OverviewData, StatusResponse } from "@/types/stripe";
import { ApiKeysModal } from "./ApiKeysModal";
import { ChartsSection } from "./ChartsSection";
import { RefundModal } from "./RefundModal";
import { type ActionTab, TransactionModal } from "./TransactionModal";

type NavTab =
  | "overview"
  | "payments"
  | "customers"
  | "products"
  | "invoices"
  | "payouts";

const SK_STORAGE_KEY = "stripe_local_console_sk";
const PK_STORAGE_KEY = "stripe_local_console_pk";

function StatusBadge({ status }: { status: string | null }) {
  const s = (status || "unknown").toLowerCase();
  const styles: Record<string, string> = {
    succeeded: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
    paid: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
    active: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
    available: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
    pending: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
    in_transit: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
    open: "bg-sky-500/15 text-sky-300 ring-sky-500/30",
    draft: "bg-slate-500/20 text-slate-300 ring-slate-500/30",
    failed: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
    canceled: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
    void: "bg-slate-500/20 text-slate-400 ring-slate-500/30",
    refunded: "bg-indigo-500/15 text-indigo-300 ring-indigo-500/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ring-1 ${
        styles[s] || "bg-slate-700/50 text-slate-300 ring-slate-600"
      }`}
    >
      {s.replace(/_/g, " ")}
    </span>
  );
}

export function StripeDashboard() {
  const [secretKey, setSecretKey] = useState("");
  const [publishableKey, setPublishableKey] = useState("");
  const [hydrated, setHydrated] = useState(false);

  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [keysModalOpen, setKeysModalOpen] = useState(false);
  const [txModalState, setTxModalState] = useState<{
    open: boolean;
    tab: ActionTab;
    customerId?: string;
  }>({ open: false, tab: "payment_link" });
  const [refundCharge, setRefundCharge] = useState<ChargeRow | null>(null);

  useEffect(() => {
    const savedSk = sessionStorage.getItem(SK_STORAGE_KEY) || "";
    const savedPk = sessionStorage.getItem(PK_STORAGE_KEY) || "";
    setSecretKey(savedSk);
    setPublishableKey(savedPk);
    setHydrated(true);
  }, []);

  const apiHeaders = useMemo(() => {
    const headers: Record<string, string> = {};
    if (secretKey.trim()) {
      headers["x-stripe-secret-key"] = secretKey.trim();
    }
    return headers;
  }, [secretKey]);

  const effectivePublishableKey =
    publishableKey.trim() || status?.envPublishableKey || "";

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  }, []);

  const fetchAll = useCallback(
    async (
      overrideSk?: string,
      selectedDays: number = days,
      silent = false
    ) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      setError(null);

      const headers: Record<string, string> = {};
      const keyToUse = overrideSk !== undefined ? overrideSk : secretKey;
      if (keyToUse.trim()) {
        headers["x-stripe-secret-key"] = keyToUse.trim();
      }

      try {
        const statusRes = await fetch("/api/stripe/status", { headers });
        const statusData = await statusRes.json();
        if (!statusRes.ok) {
          throw new Error(statusData.error || "Failed to connect to Stripe.");
        }
        setStatus(statusData);

        if (statusData.connected) {
          const ovRes = await fetch(`/api/stripe/overview?days=${selectedDays}`, {
            headers,
          });
          const ovData = await ovRes.json();
          if (!ovRes.ok) {
            throw new Error(ovData.error || "Failed to load Stripe data.");
          }
          setOverview(ovData);
        } else {
          setOverview(null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data.");
        throw err;
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [days, secretKey]
  );

  useEffect(() => {
    if (!hydrated) return;
    fetchAll(secretKey, days).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, days]);

  async function handleSaveKeys(newSk: string, newPk: string) {
    if (newSk) sessionStorage.setItem(SK_STORAGE_KEY, newSk);
    else sessionStorage.removeItem(SK_STORAGE_KEY);

    if (newPk) sessionStorage.setItem(PK_STORAGE_KEY, newPk);
    else sessionStorage.removeItem(PK_STORAGE_KEY);

    setSecretKey(newSk);
    setPublishableKey(newPk);
    await fetchAll(newSk, days, false);
    showToast("Connected to Stripe successfully.");
  }

  function handleClearKeys() {
    sessionStorage.removeItem(SK_STORAGE_KEY);
    sessionStorage.removeItem(PK_STORAGE_KEY);
    setSecretKey("");
    setPublishableKey("");
    fetchAll("", days, false).catch(() => {});
  }

  async function handleQuickPriceLink(priceId: string, productName: string) {
    try {
      const res = await fetch("/api/stripe/payment-links", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...apiHeaders },
        body: JSON.stringify({ priceId, quantity: 1 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create link.");
      await navigator.clipboard.writeText(data.url);
      showToast(`Payment link for "${productName}" copied to clipboard!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create link.");
    }
  }

  const q = search.trim().toLowerCase();

  const filteredCharges = useMemo(() => {
    if (!overview) return [];
    if (!q) return overview.charges;
    return overview.charges.filter(
      (c) =>
        c.id.toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        (c.billing_email || "").toLowerCase().includes(q) ||
        (c.billing_name || "").toLowerCase().includes(q) ||
        (c.receipt_email || "").toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q)
    );
  }, [overview, q]);

  const filteredCustomers = useMemo(() => {
    if (!overview) return [];
    if (!q) return overview.customers;
    return overview.customers.filter(
      (c) =>
        c.id.toLowerCase().includes(q) ||
        (c.name || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q)
    );
  }, [overview, q]);

  const filteredProducts = useMemo(() => {
    if (!overview) return [];
    if (!q) return overview.products;
    return overview.products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
    );
  }, [overview, q]);

  const filteredInvoices = useMemo(() => {
    if (!overview) return [];
    if (!q) return overview.invoices;
    return overview.invoices.filter(
      (i) =>
        i.id.toLowerCase().includes(q) ||
        (i.number || "").toLowerCase().includes(q) ||
        (i.customer_name || "").toLowerCase().includes(q) ||
        (i.customer_email || "").toLowerCase().includes(q)
    );
  }, [overview, q]);

  if (!hydrated || (loading && !status)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        <div className="flex items-center gap-3 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
          Connecting to local Stripe workspace...
        </div>
      </div>
    );
  }

  // Onboarding screen when no key is configured yet
  if (!status?.connected) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-12 text-slate-100">
        <div className="w-full max-w-xl rounded-3xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">
                Stripe Local Console
              </h1>
              <p className="text-xs text-slate-400">
                Visualize balances, revenue, and transact directly via API keys
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-slate-300">
            No Stripe dashboard login required. Connect with your{" "}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-indigo-300">
              sk_test_...
            </code>{" "}
            or{" "}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-indigo-300">
              sk_live_...
            </code>{" "}
            secret key (or add it to{" "}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-slate-200">
              .env.local
            </code>
            ) to view charts, manage customers, issue refunds, send invoices,
            and accept payments.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <TrendingUp className="h-4 w-4 text-indigo-400" />
              <p className="mt-2 text-xs font-semibold text-white">
                Live Analytics
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Balances, volume charts, and ledger fees
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <CreditCard className="h-4 w-4 text-emerald-400" />
              <p className="mt-2 text-xs font-semibold text-white">
                Direct Actions
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Payment links, card charges, invoices, refunds, payouts
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              <p className="mt-2 text-xs font-semibold text-white">
                100% Local
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Keys stay in `.env.local` or browser session only
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setKeysModalOpen(true)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500"
            >
              <KeyRound className="h-4 w-4" />
              Enter Stripe API Keys
            </button>
          </div>
        </div>

        <ApiKeysModal
          isOpen={keysModalOpen}
          onClose={() => setKeysModalOpen(false)}
          secretKey={secretKey}
          publishableKey={publishableKey}
          envConfigured={status?.envConfigured ?? false}
          envMode={status?.envMode ?? null}
          onSave={handleSaveKeys}
          onClear={handleClearKeys}
          allowClose={true}
        />
      </div>
    );
  }

  const mode = overview?.mode || status.mode || "test";
  const primaryCurrency = overview?.primaryCurrency || status.account?.defaultCurrency || "usd";

  const navItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "payments",
      label: "Payments",
      icon: CreditCard,
      count: overview?.charges.length,
    },
    {
      id: "customers",
      label: "Customers",
      icon: Users,
      count: overview?.customers.length,
    },
    {
      id: "products",
      label: "Products",
      icon: Package,
      count: overview?.products.length,
    },
    {
      id: "invoices",
      label: "Invoices",
      icon: FileText,
      count: overview?.invoices.length,
    },
    {
      id: "payouts",
      label: "Payouts & Ledger",
      icon: Landmark,
      count: overview?.payouts.length,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-slate-900 px-4 py-3 text-xs font-medium text-emerald-200 shadow-2xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/30">
              <Wallet className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-white">
                  {status.account?.name || "Stripe Console"}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    mode === "live"
                      ? "bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40"
                      : "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      mode === "live" ? "animate-pulse bg-rose-400" : "bg-amber-400"
                    }`}
                  />
                  {mode}
                </span>
              </div>
              <p className="font-mono text-[11px] text-slate-400">
                {status.account?.id} •{" "}
                {status.keySource === "env" ? ".env.local" : "session key"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Timeframe Selector */}
            <div className="flex rounded-xl border border-slate-800 bg-slate-900 p-0.5">
              {([7, 30, 90] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    days === d
                      ? "bg-slate-800 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => fetchAll(undefined, days, true).catch(() => {})}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => setKeysModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <KeyRound className="h-3.5 w-3.5" />
              API Keys
            </button>

            <button
              type="button"
              onClick={() =>
                setTxModalState({ open: true, tab: "payment_link" })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              New Transaction
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 overflow-x-auto px-4 sm:px-6">
          <nav className="flex gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-medium transition ${
                    active
                      ? "border-indigo-500 text-white"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                  {item.count !== undefined && (
                    <span className="rounded-full bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {activeTab !== "overview" && activeTab !== "payouts" && (
            <div className="relative my-1.5 hidden w-60 sm:block">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Filter ${activeTab}...`}
                className="w-full rounded-lg border border-slate-800 bg-slate-900 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {error && (
          <div className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              {error}
            </span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-rose-300 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {overview && overview.warnings.length > 0 && (
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <p className="font-semibold text-amber-300">
              Partial access notice (restricted key permissions):
            </p>
            <ul className="mt-1 list-disc pl-4 text-amber-200/80">
              {overview.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {loading && !overview ? (
          <div className="flex h-64 items-center justify-center text-sm text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-400" />
            Loading Stripe data...
          </div>
        ) : overview ? (
          <>
            {/* OVERVIEW TAB */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                {/* KPI Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Available Balance</span>
                      <Wallet className="h-4 w-4 text-emerald-400" />
                    </div>
                    <div className="mt-2 space-y-0.5">
                      {overview.balance.available.length > 0 ? (
                        overview.balance.available.map((b) => (
                          <p
                            key={b.currency}
                            className="text-2xl font-bold text-white"
                          >
                            {formatCurrency(b.amount, b.currency)}
                          </p>
                        ))
                      ) : (
                        <p className="text-2xl font-bold text-white">
                          {formatCurrency(0, primaryCurrency)}
                        </p>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">
                      Pending:{" "}
                      {overview.balance.pending.length > 0
                        ? overview.balance.pending
                            .map((p) => formatCurrency(p.amount, p.currency))
                            .join(" / ")
                        : formatCurrency(0, primaryCurrency)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Gross Volume ({days}d)</span>
                      <DollarSign className="h-4 w-4 text-indigo-400" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-white">
                      {formatCurrency(overview.kpis.grossVolume, primaryCurrency)}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-400">
                      Net after refunds:{" "}
                      <span className="text-slate-200">
                        {formatCurrency(overview.kpis.netVolume, primaryCurrency)}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Success Rate ({days}d)</span>
                      <Activity className="h-4 w-4 text-sky-400" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-white">
                      {overview.kpis.successRate}%
                    </p>
                    <p className="mt-1.5 text-xs text-slate-400">
                      {overview.kpis.succeededCount} succeeded •{" "}
                      {overview.kpis.failedCount} failed
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Customers & Subs</span>
                      <Users className="h-4 w-4 text-violet-400" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-white">
                      {overview.kpis.customerCount}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-400">
                      {overview.kpis.activeSubscriptionCount} active subscriptions
                    </p>
                  </div>
                </div>

                {/* Quick Action Strip */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <button
                    type="button"
                    onClick={() =>
                      setTxModalState({ open: true, tab: "payment_link" })
                    }
                    className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5 text-left transition hover:border-indigo-500/40 hover:bg-slate-900"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                      <Link2 className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">
                        Payment Link
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Instant checkout URL
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setTxModalState({ open: true, tab: "card_charge" })
                    }
                    className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5 text-left transition hover:border-emerald-500/40 hover:bg-slate-900"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                      <CreditCard className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">
                        Charge Card
                      </p>
                      <p className="text-[11px] text-slate-400">
                        In-app card entry
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setTxModalState({ open: true, tab: "invoice" })
                    }
                    className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5 text-left transition hover:border-sky-500/40 hover:bg-slate-900"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">
                        Send Invoice
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Bill a customer
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setTxModalState({ open: true, tab: "payout" })
                    }
                    className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5 text-left transition hover:border-amber-500/40 hover:bg-slate-900"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                      <Landmark className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">
                        Create Payout
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Withdraw balance
                      </p>
                    </div>
                  </button>
                </div>

                {/* Charts */}
                <ChartsSection
                  chartSeries={overview.chartSeries}
                  statusBreakdown={overview.statusBreakdown}
                  currency={primaryCurrency}
                  days={days}
                />

                {/* Recent Payments Preview */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70">
                  <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                    <h3 className="text-sm font-semibold text-white">
                      Recent Payments
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab("payments")}
                      className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-800/80 text-slate-400">
                        <tr>
                          <th className="px-5 py-3 font-medium">Amount</th>
                          <th className="px-5 py-3 font-medium">Status</th>
                          <th className="px-5 py-3 font-medium">Customer / Description</th>
                          <th className="px-5 py-3 font-medium">Date</th>
                          <th className="px-5 py-3 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {overview.charges.slice(0, 6).map((ch) => (
                          <tr key={ch.id} className="hover:bg-slate-800/30">
                            <td className="whitespace-nowrap px-5 py-3 font-semibold text-white">
                              {formatCurrency(ch.amount, ch.currency)}
                              {ch.amount_refunded > 0 && (
                                <span className="ml-1.5 text-[11px] font-normal text-indigo-300">
                                  (-{formatCurrency(ch.amount_refunded, ch.currency)})
                                </span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3">
                              <StatusBadge
                                status={ch.refunded ? "refunded" : ch.status}
                              />
                            </td>
                            <td className="px-5 py-3 text-slate-300">
                              <p className="truncate max-w-xs">
                                {ch.billing_email ||
                                  ch.receipt_email ||
                                  ch.billing_name ||
                                  ch.description ||
                                  ch.id}
                              </p>
                              {ch.payment_method_brand && (
                                <p className="text-[11px] capitalize text-slate-500">
                                  {ch.payment_method_brand} •••• {ch.payment_method_last4}
                                </p>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 text-slate-400">
                              {formatDate(ch.created)}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                {ch.receipt_url && (
                                  <a
                                    href={ch.receipt_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                                  >
                                    Receipt
                                  </a>
                                )}
                                {ch.status === "succeeded" &&
                                  ch.amount - ch.amount_refunded > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => setRefundCharge(ch)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20"
                                    >
                                      <RotateCcw className="h-3 w-3" />
                                      Refund
                                    </button>
                                  )}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {overview.charges.length === 0 && (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-5 py-8 text-center text-slate-500"
                            >
                              No charges found in the last {days} days. Create a Payment Link or Card Charge to test!
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* PAYMENTS TAB */}
            {activeTab === "payments" && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70">
                <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Payments & Charges ({filteredCharges.length})
                    </h3>
                    <p className="text-xs text-slate-400">
                      Showing charges from the last {days} days
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setTxModalState({ open: true, tab: "payment_link" })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Collect Payment
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-800/80 text-slate-400">
                      <tr>
                        <th className="px-5 py-3 font-medium">Amount</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                        <th className="px-5 py-3 font-medium">Description</th>
                        <th className="px-5 py-3 font-medium">Customer</th>
                        <th className="px-5 py-3 font-medium">Method</th>
                        <th className="px-5 py-3 font-medium">Date</th>
                        <th className="px-5 py-3 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredCharges.map((ch) => (
                        <tr key={ch.id} className="hover:bg-slate-800/30">
                          <td className="whitespace-nowrap px-5 py-3 font-semibold text-white">
                            {formatCurrency(ch.amount, ch.currency)}
                            {ch.amount_refunded > 0 && (
                              <div className="text-[11px] font-normal text-indigo-300">
                                Refunded {formatCurrency(ch.amount_refunded, ch.currency)}
                              </div>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3">
                            <StatusBadge
                              status={ch.refunded ? "refunded" : ch.status}
                            />
                            {ch.failure_message && (
                              <p className="mt-1 max-w-[180px] truncate text-[10px] text-rose-400">
                                {ch.failure_message}
                              </p>
                            )}
                          </td>
                          <td className="max-w-xs truncate px-5 py-3 text-slate-300">
                            {ch.description || (
                              <span className="font-mono text-slate-500">{ch.id}</span>
                            )}
                          </td>
                          <td className="px-5 py-3 text-slate-300">
                            {ch.billing_email || ch.receipt_email || ch.billing_name || "—"}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 capitalize text-slate-400">
                            {ch.payment_method_brand
                              ? `${ch.payment_method_brand} •••• ${ch.payment_method_last4}`
                              : "—"}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-slate-400">
                            {formatDate(ch.created)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              {ch.receipt_url && (
                                <a
                                  href={ch.receipt_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                                >
                                  Receipt
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              {ch.status === "succeeded" &&
                                ch.amount - ch.amount_refunded > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setRefundCharge(ch)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    Refund
                                  </button>
                                )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredCharges.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                            No matching payments found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* CUSTOMERS TAB */}
            {activeTab === "customers" && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70">
                <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                  <h3 className="text-sm font-semibold text-white">
                    Customers ({filteredCustomers.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setTxModalState({ open: true, tab: "customer" })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Customer
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-800/80 text-slate-400">
                      <tr>
                        <th className="px-5 py-3 font-medium">Name / ID</th>
                        <th className="px-5 py-3 font-medium">Email</th>
                        <th className="px-5 py-3 font-medium">Balance</th>
                        <th className="px-5 py-3 font-medium">Created</th>
                        <th className="px-5 py-3 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredCustomers.map((cu) => (
                        <tr key={cu.id} className="hover:bg-slate-800/30">
                          <td className="px-5 py-3">
                            <p className="font-medium text-white">
                              {cu.name || "Unnamed"}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {cu.id}
                            </p>
                          </td>
                          <td className="px-5 py-3 text-slate-300">
                            {cu.email || "—"}
                          </td>
                          <td className="px-5 py-3 text-slate-300">
                            {formatCurrency(cu.balance, cu.currency)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-slate-400">
                            {formatDate(cu.created)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setTxModalState({
                                  open: true,
                                  tab: "invoice",
                                  customerId: cu.id,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/20"
                            >
                              <FileText className="h-3 w-3" />
                              Send Invoice
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredCustomers.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                            No customers found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PRODUCTS TAB */}
            {activeTab === "products" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Active Products ({filteredProducts.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setTxModalState({ open: true, tab: "product" })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Product
                  </button>
                </div>

                {filteredProducts.length === 0 ? (
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-10 text-center text-xs text-slate-500">
                    No active products found. Click &ldquo;New Product&rdquo; to create one.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredProducts.map((prod) => (
                      <div
                        key={prod.id}
                        className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-semibold text-white">
                              {prod.name}
                            </h4>
                            <StatusBadge status="active" />
                          </div>
                          {prod.description && (
                            <p className="mt-1.5 text-xs text-slate-400">
                              {prod.description}
                            </p>
                          )}
                          <p className="mt-2 font-mono text-[11px] text-slate-500">
                            {prod.id}
                          </p>
                        </div>

                        <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
                          {prod.prices.length > 0 ? (
                            prod.prices.map((pr) => (
                              <div
                                key={pr.id}
                                className="flex items-center justify-between rounded-xl bg-slate-950/70 px-3 py-2 text-xs"
                              >
                                <span className="font-semibold text-white">
                                  {pr.unit_amount !== null
                                    ? formatCurrency(pr.unit_amount, pr.currency)
                                    : "Custom"}
                                  {pr.interval ? (
                                    <span className="font-normal text-slate-400">
                                      /{pr.interval}
                                    </span>
                                  ) : null}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuickPriceLink(pr.id, prod.name)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/20 px-2 py-1 text-[11px] font-medium text-indigo-300 hover:bg-indigo-600/30"
                                >
                                  <Link2 className="h-3 w-3" />
                                  Copy Link
                                </button>
                              </div>
                            ))
                          ) : (
                            <p className="text-[11px] text-slate-500">
                              No active prices attached
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* INVOICES TAB */}
            {activeTab === "invoices" && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70">
                <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                  <h3 className="text-sm font-semibold text-white">
                    Invoices ({filteredInvoices.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setTxModalState({ open: true, tab: "invoice" })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Invoice
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-800/80 text-slate-400">
                      <tr>
                        <th className="px-5 py-3 font-medium">Number / ID</th>
                        <th className="px-5 py-3 font-medium">Customer</th>
                        <th className="px-5 py-3 font-medium">Amount Due</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                        <th className="px-5 py-3 font-medium">Created</th>
                        <th className="px-5 py-3 text-right font-medium">Link</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredInvoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-slate-800/30">
                          <td className="px-5 py-3 font-mono text-white">
                            {inv.number || inv.id}
                          </td>
                          <td className="px-5 py-3 text-slate-300">
                            {inv.customer_name || inv.customer_email || "—"}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 font-semibold text-white">
                            {formatCurrency(inv.amount_due, inv.currency)}
                          </td>
                          <td className="px-5 py-3">
                            <StatusBadge status={inv.status} />
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-slate-400">
                            {formatDate(inv.created)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-right">
                            {inv.hosted_invoice_url ? (
                              <a
                                href={inv.hosted_invoice_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-indigo-300 hover:bg-slate-800"
                              >
                                Hosted Invoice
                                <ArrowUpRight className="h-3 w-3" />
                              </a>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                      {filteredInvoices.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                            No invoices found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PAYOUTS & LEDGER TAB */}
            {activeTab === "payouts" && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70">
                  <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                    <h3 className="text-sm font-semibold text-white">
                      Payouts ({overview.payouts.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setTxModalState({ open: true, tab: "payout" })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create Payout
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-800/80 text-slate-400">
                        <tr>
                          <th className="px-5 py-3 font-medium">Amount</th>
                          <th className="px-5 py-3 font-medium">Status</th>
                          <th className="px-5 py-3 font-medium">Method</th>
                          <th className="px-5 py-3 font-medium">Arrival Date</th>
                          <th className="px-5 py-3 font-medium">ID</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {overview.payouts.map((po) => (
                          <tr key={po.id} className="hover:bg-slate-800/30">
                            <td className="whitespace-nowrap px-5 py-3 font-semibold text-white">
                              {formatCurrency(po.amount, po.currency)}
                            </td>
                            <td className="px-5 py-3">
                              <StatusBadge status={po.status} />
                            </td>
                            <td className="px-5 py-3 capitalize text-slate-300">
                              {po.method}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 text-slate-400">
                              {formatDate(po.arrival_date)}
                            </td>
                            <td className="px-5 py-3 font-mono text-slate-500">
                              {po.id}
                            </td>
                          </tr>
                        ))}
                        {overview.payouts.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                              No payouts recorded yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900/70">
                  <div className="border-b border-slate-800 px-5 py-4">
                    <h3 className="text-sm font-semibold text-white">
                      Balance Ledger (Fees & Net Settlement)
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-800/80 text-slate-400">
                        <tr>
                          <th className="px-5 py-3 font-medium">Type</th>
                          <th className="px-5 py-3 font-medium">Gross</th>
                          <th className="px-5 py-3 font-medium">Stripe Fee</th>
                          <th className="px-5 py-3 font-medium">Net</th>
                          <th className="px-5 py-3 font-medium">Status</th>
                          <th className="px-5 py-3 font-medium">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {overview.balanceTransactions.map((tx) => (
                          <tr key={tx.id} className="hover:bg-slate-800/30">
                            <td className="px-5 py-3 capitalize text-slate-200">
                              {tx.type.replace(/_/g, " ")}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 text-slate-300">
                              {formatCurrency(tx.amount, tx.currency)}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 text-rose-300">
                              -{formatCurrency(tx.fee, tx.currency)}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 font-semibold text-emerald-300">
                              {formatCurrency(tx.net, tx.currency)}
                            </td>
                            <td className="px-5 py-3">
                              <StatusBadge status={tx.status} />
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 text-slate-400">
                              {formatDate(tx.created)}
                            </td>
                          </tr>
                        ))}
                        {overview.balanceTransactions.length === 0 && (
                          <tr>
                            <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                              No balance transactions yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : null}
      </main>

      {/* Modals */}
      <ApiKeysModal
        isOpen={keysModalOpen}
        onClose={() => setKeysModalOpen(false)}
        secretKey={secretKey}
        publishableKey={publishableKey}
        envConfigured={status.envConfigured}
        envMode={status.envMode}
        onSave={handleSaveKeys}
        onClear={handleClearKeys}
        allowClose={true}
      />

      {txModalState.open && (
        <TransactionModal
          isOpen={txModalState.open}
          initialTab={txModalState.tab}
          initialCustomerId={txModalState.customerId}
          mode={mode}
          defaultCurrency={primaryCurrency}
          publishableKey={effectivePublishableKey}
          customers={overview?.customers ?? []}
          apiHeaders={apiHeaders}
          onClose={() => setTxModalState((s) => ({ ...s, open: false }))}
          onSuccess={(msg) => {
            showToast(msg);
            fetchAll(undefined, days, true).catch(() => {});
          }}
          onOpenKeys={() => setKeysModalOpen(true)}
        />
      )}

      <RefundModal
        charge={refundCharge}
        mode={mode}
        apiHeaders={apiHeaders}
        onClose={() => setRefundCharge(null)}
        onRefunded={(msg) => {
          showToast(msg);
          fetchAll(undefined, days, true).catch(() => {});
        }}
      />
    </div>
  );
}
