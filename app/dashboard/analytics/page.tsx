"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { formatCurrency } from "@/lib/utils";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

interface Summary {
  totalRevenue: number;
  totalOrders: number;
  lowStockCount: number;
  oversellCount: number;
  byPlatform: { name: string; displayName: string; color: string; count: number; revenue: number }[];
  revenueTrend: { date: string; revenue: number }[];
  topSkus: { sku: string; name: string; unitsSold: number; revenue: number }[];
}

export default function AnalyticsPage() {
  const [data, setData] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics/summary")
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-slate-400">Loading analytics...</p>;
  if (!data) return <p className="text-red-600">Failed to load analytics.</p>;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Analytics</h1>
        <p className="text-sm text-slate-500 mt-1">Aggregated performance across all channels</p>
      </div>

      <div className="grid sm:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Revenue" value={formatCurrency(data.totalRevenue)} />
        <StatCard label="Total Orders" value={String(data.totalOrders)} />
        <StatCard label="Low Stock SKUs" value={String(data.lowStockCount)} tone="warn" />
        <StatCard label="Oversold Orders" value={String(data.oversellCount)} tone="danger" />
      </div>

      <div className="grid lg:grid-cols-2 gap-5 mb-5">
        <Card>
          <CardHeader>
            <h2 className="font-medium text-slate-900 text-sm">Orders by Platform</h2>
          </CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={data.byPlatform}
                  dataKey="count"
                  nameKey="displayName"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={(entry: any) => `${entry.displayName}: ${entry.count}`}
                >
                  {data.byPlatform.map((p) => (
                    <Cell key={p.name} fill={p.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => [`${value} orders`, ""]} />
              </PieChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-medium text-slate-900 text-sm">Revenue Trend (30 days)</h2>
          </CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={data.revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(d) => d.slice(5)}
                  interval={4}
                />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(value: any) => formatCurrency(Number(value))} />
                <Line type="monotone" dataKey="revenue" stroke="#0f172a" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-medium text-slate-900 text-sm">Top SKUs by Revenue</h2>
        </CardHeader>
        <CardBody className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 uppercase">
                <th className="pb-2">SKU</th>
                <th className="pb-2">Product</th>
                <th className="pb-2 text-right">Units Sold</th>
                <th className="pb-2 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.topSkus.map((s) => (
                <tr key={s.sku}>
                  <td className="py-2 font-mono text-xs text-slate-500">{s.sku}</td>
                  <td className="py-2 text-slate-800">{s.name}</td>
                  <td className="py-2 text-right">{s.unitsSold}</td>
                  <td className="py-2 text-right font-medium text-slate-900">
                    {formatCurrency(s.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}

function StatCard({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "warn" | "danger";
}) {
  const toneClass =
    tone === "warn" ? "text-amber-600" : tone === "danger" ? "text-red-600" : "text-slate-900";
  return (
    <Card className="p-4">
      <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</div>
      <div className={`mt-1.5 text-2xl font-semibold ${toneClass}`}>{value}</div>
    </Card>
  );
}
