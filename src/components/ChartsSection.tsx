"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency, fromMinorUnits } from "@/lib/format";

interface ChartsSectionProps {
  chartSeries: {
    date: string;
    gross: number;
    refunded: number;
    count: number;
  }[];
  statusBreakdown: {
    name: string;
    value: number;
    color: string;
  }[];
  currency: string;
  days: number;
}

export function ChartsSection({
  chartSeries,
  statusBreakdown,
  currency,
  days,
}: ChartsSectionProps) {
  const formattedSeries = chartSeries.map((d) => ({
    ...d,
    label: d.date.slice(5),
    grossMajor: fromMinorUnits(d.gross, currency),
    refundedMajor: fromMinorUnits(d.refunded, currency),
  }));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-2">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Gross Volume & Refunds
            </h3>
            <p className="text-xs text-slate-400">
              Daily payment volume over the last {days} days ({currency.toUpperCase()})
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
              Gross
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              Refunded
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={formattedSeries}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="grossGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="refundGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#fb7185" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#fb7185" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="label"
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />
              <YAxis
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                width={56}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  border: "1px solid #1e293b",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "#f8fafc",
                }}
                formatter={(value, name, props) => {
                  const rawMinor =
                    name === "grossMajor"
                      ? props.payload.gross
                      : props.payload.refunded;
                  return [
                    formatCurrency(rawMinor, currency),
                    name === "grossMajor" ? "Gross Volume" : "Refunded",
                  ];
                }}
              />
              <Area
                type="monotone"
                dataKey="grossMajor"
                stroke="#6366f1"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#grossGrad)"
              />
              <Area
                type="monotone"
                dataKey="refundedMajor"
                stroke="#fb7185"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#refundGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-white">
            Payment Outcomes
          </h3>
          <p className="text-xs text-slate-400">
            Charge counts by status ({days}d)
          </p>
        </div>

        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={statusBreakdown}
              margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="name"
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#64748b"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  border: "1px solid #1e293b",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "#f8fafc",
                }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {statusBreakdown.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {statusBreakdown.map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-xs"
            >
              <span className="flex items-center gap-1.5 text-slate-400">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}
              </span>
              <span className="font-semibold text-white">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
