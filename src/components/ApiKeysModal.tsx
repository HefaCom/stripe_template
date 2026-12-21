"use client";

import { useState } from "react";
import {
  Eye,
  EyeOff,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type { KeyMode } from "@/types/stripe";

interface ApiKeysModalProps {
  isOpen: boolean;
  onClose: () => void;
  secretKey: string;
  publishableKey: string;
  envConfigured: boolean;
  envMode: KeyMode | null;
  onSave: (secretKey: string, publishableKey: string) => Promise<void>;
  onClear: () => void;
  allowClose: boolean;
}

export function ApiKeysModal({
  isOpen,
  onClose,
  secretKey,
  publishableKey,
  envConfigured,
  envMode,
  onSave,
  onClear,
  allowClose,
}: ApiKeysModalProps) {
  const [sk, setSk] = useState(secretKey);
  const [pk, setPk] = useState(publishableKey);
  const [showSk, setShowSk] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isLive = sk.trim().startsWith("sk_live_") || sk.trim().startsWith("rk_live_");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedSk = sk.trim();
    const trimmedPk = pk.trim();

    if (!trimmedSk && !envConfigured) {
      setError("Please enter a Stripe Secret Key (sk_test_..., sk_live_..., or rk_...).");
      return;
    }

    if (trimmedSk && !trimmedSk.startsWith("sk_") && !trimmedSk.startsWith("rk_")) {
      setError("Secret key must start with sk_test_, sk_live_, rk_test_, or rk_live_.");
      return;
    }

    if (trimmedPk && !trimmedPk.startsWith("pk_")) {
      setError("Publishable key must start with pk_test_ or pk_live_.");
      return;
    }

    setSaving(true);
    try {
      await onSave(trimmedSk, trimmedPk);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect with these keys.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Stripe API Keys
              </h2>
              <p className="text-xs text-slate-400">
                Connect directly to Stripe without logging into the dashboard
              </p>
            </div>
          </div>
          {allowClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {envConfigured && (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <p className="font-medium text-emerald-300">
                  Server `.env.local` key detected ({envMode?.toUpperCase()} mode)
                </p>
                <p className="mt-0.5 text-emerald-200/80">
                  Leave the Secret Key field blank to use `.env.local`, or paste a key below to temporarily override it for this browser session.
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Secret Key {!envConfigured && <span className="text-rose-400">*</span>}
            </label>
            <div className="relative">
              <input
                type={showSk ? "text" : "password"}
                value={sk}
                onChange={(e) => setSk(e.target.value)}
                placeholder="sk_test_51... or sk_live_51... or rk_..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 pr-10 font-mono text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={() => setShowSk((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-white"
              >
                {showSk ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Publishable Key{" "}
              <span className="font-normal text-slate-500">
                (Optional — enables in-app Card Charge via Stripe Elements)
              </span>
            </label>
            <input
              type="text"
              value={pk}
              onChange={(e) => setPk(e.target.value)}
              placeholder="pk_test_51... or pk_live_51..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              autoComplete="off"
              spellCheck={false}
            />
          </div>

          {isLive && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <p>
                <strong>Live Mode Key Detected:</strong> Charges, refunds, invoices, and payouts created with this key will affect real money on your Stripe account.
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400">
            Keys entered here are kept only in your browser&apos;s <code className="text-slate-300">sessionStorage</code> and sent only to your local Next.js API routes (<code className="text-slate-300">localhost</code>) to call <code className="text-slate-300">api.stripe.com</code>. For persistent setup, add them to <code className="text-slate-300">.env.local</code>.
          </div>

          <div className="flex items-center justify-between pt-2">
            {secretKey ? (
              <button
                type="button"
                onClick={() => {
                  setSk("");
                  setPk("");
                  onClear();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Session Keys
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              {allowClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
              >
                {saving ? "Verifying..." : "Test & Connect"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
