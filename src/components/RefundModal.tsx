"use client";

import { useState } from "react";
import { AlertTriangle, RotateCcw, X } from "lucide-react";
import { formatCurrency, fromMinorUnits } from "@/lib/format";
import type { ChargeRow, KeyMode } from "@/types/stripe";

interface RefundModalProps {
  charge: ChargeRow | null;
  mode: KeyMode;
  apiHeaders: Record<string, string>;
  onClose: () => void;
  onRefunded: (message: string) => void;
}

export function RefundModal({
  charge,
  mode,
  apiHeaders,
  onClose,
  onRefunded,
}: RefundModalProps) {
  const remainingMinor = charge ? charge.amount - charge.amount_refunded : 0;
  const [partialAmount, setPartialAmount] = useState("");
  const [reason, setReason] = useState("requested_by_customer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!charge) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!charge) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/stripe/refunds", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...apiHeaders,
        },
        body: JSON.stringify({
          chargeId: charge.id,
          currency: charge.currency,
          amount: partialAmount.trim() ? Number(partialAmount) : undefined,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Refund failed.");

      onRefunded(
        `Refunded ${formatCurrency(data.amount, data.currency)} (${data.id})`
      );
      setPartialAmount("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Refund failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <RotateCcw className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Issue Refund</h3>
              <p className="font-mono text-xs text-slate-400">{charge.id}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-xs">
            <span className="text-slate-400">Refundable remaining</span>
            <span className="text-sm font-semibold text-white">
              {formatCurrency(remainingMinor, charge.currency)}
            </span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Amount ({charge.currency.toUpperCase()}) — leave blank for full refund
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={fromMinorUnits(remainingMinor, charge.currency)}
              value={partialAmount}
              onChange={(e) => setPartialAmount(e.target.value)}
              placeholder={`Full (${fromMinorUnits(remainingMinor, charge.currency)})`}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Reason
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="requested_by_customer">Requested by customer</option>
              <option value="duplicate">Duplicate</option>
              <option value="fraudulent">Fraudulent</option>
            </select>
          </div>

          {mode === "live" && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>
                You are in <strong>LIVE MODE</strong>. This refund cannot be undone.
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-50"
            >
              {loading ? "Refunding..." : "Confirm Refund"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
