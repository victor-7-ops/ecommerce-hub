"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PlatformBadge } from "@/components/PlatformBadge";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCurrency, formatDate, ORDER_STATUS_FLOW, STATUS_LABELS } from "@/lib/utils";
import { ArrowLeft, AlertTriangle, Printer } from "lucide-react";

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [tracking, setTracking] = useState("");
  const [courier, setCourier] = useState("");

  const fetchOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${params.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Order not found");
      setOrder(data.order);
      setItems(data.items ?? []);
      setTracking(data.order.tracking_number ?? "");
      setCourier(data.order.courier ?? "");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  async function updateStatus(newStatus: string) {
    setUpdating(true);
    try {
      const res = await fetch(`/api/orders/${params.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, trackingNumber: tracking, courier }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOrder(data.order);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <p className="text-slate-400">Loading...</p>;
  if (error || !order)
    return (
      <div>
        <button onClick={() => router.back()} className="text-sm text-slate-500 mb-4 inline-flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <Card className="p-6 text-red-700 bg-red-50 border-red-200">{error || "Order not found"}</Card>
      </div>
    );

  const addr = order.shipping_address ?? {};

  return (
    <div>
      <Link href="/dashboard" className="text-sm text-slate-500 mb-4 inline-flex items-center gap-1 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to orders
      </Link>

      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold text-slate-900">
              Order {order.id.slice(0, 8).toUpperCase()}
            </h1>
            {order.platforms && (
              <PlatformBadge platform={order.platforms.name} label={order.platforms.display_name} />
            )}
            <StatusBadge status={order.status} />
          </div>
          <p className="text-sm text-slate-500 mt-1">{formatDate(order.created_at)}</p>
        </div>
        <a
          href={`/api/orders/${order.id}/packing-slip`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Printer className="h-4 w-4" /> Packing Slip
        </a>
      </div>

      {order.oversell_flag && (
        <Card className="mb-5 p-4 border-amber-200 bg-amber-50 flex items-start gap-2 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          This order pushed at least one product's stock below zero. Reconcile inventory before
          fulfilling.
        </Card>
      )}

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardHeader>
              <h2 className="font-medium text-slate-900 text-sm">Items</h2>
            </CardHeader>
            <CardBody>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 uppercase">
                    <th className="pb-2">SKU</th>
                    <th className="pb-2">Product</th>
                    <th className="pb-2 text-center">Qty</th>
                    <th className="pb-2 text-right">Unit</th>
                    <th className="pb-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((it) => (
                    <tr key={it.id}>
                      <td className="py-2 font-mono text-xs text-slate-500">{it.products?.sku ?? "—"}</td>
                      <td className="py-2 text-slate-800">{it.products?.product_name ?? "Unknown product"}</td>
                      <td className="py-2 text-center">{it.quantity}</td>
                      <td className="py-2 text-right">{formatCurrency(it.unit_price)}</td>
                      <td className="py-2 text-right">{formatCurrency(it.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 text-right text-sm space-y-1">
                <div className="text-slate-500">Subtotal: {formatCurrency(order.subtotal)}</div>
                <div className="text-slate-500">Shipping: {formatCurrency(order.shipping_fee)}</div>
                <div className="font-semibold text-slate-900">Total: {formatCurrency(order.total)}</div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-medium text-slate-900 text-sm">Shipping Address</h2>
            </CardHeader>
            <CardBody className="text-sm text-slate-700 space-y-1">
              <div>{order.customer_name}</div>
              <div>{addr.line1}</div>
              <div>
                {addr.city}, {addr.province} {addr.zip}
              </div>
              <div>{addr.country}</div>
              <div className="text-slate-500 mt-2">{order.customer_phone}</div>
              <div className="text-slate-500">{order.customer_email}</div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <h2 className="font-medium text-slate-900 text-sm">Update Status</h2>
            </CardHeader>
            <CardBody className="space-y-3">
              <input
                value={tracking}
                onChange={(e) => setTracking(e.target.value)}
                placeholder="Tracking number"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <input
                value={courier}
                onChange={(e) => setCourier(e.target.value)}
                placeholder="Courier (e.g. J&T, LBC)"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <div className="grid grid-cols-2 gap-2 pt-1">
                {ORDER_STATUS_FLOW.map((s) => (
                  <Button
                    key={s}
                    variant={order.status === s ? "primary" : "outline"}
                    size="sm"
                    disabled={updating}
                    onClick={() => updateStatus(s)}
                  >
                    {STATUS_LABELS[s]}
                  </Button>
                ))}
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-red-600 hover:bg-red-50"
                disabled={updating}
                onClick={() => updateStatus("cancelled")}
              >
                Cancel Order
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-medium text-slate-900 text-sm">Raw Payload</h2>
            </CardHeader>
            <CardBody>
              <pre className="text-xs bg-slate-50 rounded-lg p-3 overflow-x-auto max-h-64 text-slate-600">
                {JSON.stringify(order.raw_payload, null, 2)}
              </pre>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
