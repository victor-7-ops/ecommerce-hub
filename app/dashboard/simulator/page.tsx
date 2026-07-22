"use client";

import { useState } from "react";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PlatformBadge } from "@/components/PlatformBadge";
import Link from "next/link";
import { Zap, CheckCircle2, XCircle } from "lucide-react";

const PLATFORM_BUTTONS = [
  { value: "shopify", label: "Simulate Shopify Order" },
  { value: "lazada", label: "Simulate Lazada Order" },
  { value: "tiktok", label: "Simulate TikTok Shop Order" },
  { value: "facebook", label: "Simulate Facebook Shop Order" },
];

interface LogEntry {
  platform: string;
  status: number;
  orderId?: string;
  oversell?: boolean;
  error?: string;
}

export default function SimulatorPage() {
  const [log, setLog] = useState<LogEntry[]>([]);
  const [busy, setBusy] = useState(false);

  async function fireOrder(platform?: string, bulk = 1) {
    setBusy(true);
    try {
      const res = await fetch("/api/simulator/generate-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform, bulk }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Simulation failed");

      const entries: LogEntry[] = data.results.map((r: any) => ({
        platform: r.platform,
        status: r.status,
        orderId: r.body?.orderId,
        oversell: r.body?.oversellFlag,
        error: r.body?.error,
      }));
      setLog((prev) => [...entries, ...prev].slice(0, 50));
    } catch (err: any) {
      setLog((prev) => [{ platform: platform ?? "random", status: 500, error: err.message }, ...prev]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Platform Simulator</h1>
        <p className="text-sm text-slate-500 mt-1">
          Generates a realistic, platform-shaped fake order and posts it to the matching webhook
          endpoint — exercising the exact same normalize → persist → deduct-inventory → notify
          pipeline that a real integration would use.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-5 mb-6">
        <Card>
          <CardHeader>
            <h2 className="font-medium text-slate-900 text-sm">Single Order</h2>
          </CardHeader>
          <CardBody className="grid grid-cols-1 gap-2">
            {PLATFORM_BUTTONS.map((b) => (
              <Button key={b.value} variant="outline" disabled={busy} onClick={() => fireOrder(b.value)}>
                <Zap className="h-4 w-4" /> {b.label}
              </Button>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-medium text-slate-900 text-sm">Bulk</h2>
          </CardHeader>
          <CardBody className="space-y-3">
            <p className="text-sm text-slate-500">
              Fire 10 orders across randomly chosen platforms — good for stress-testing the
              dashboard and analytics views.
            </p>
            <Button disabled={busy} onClick={() => fireOrder(undefined, 10)} className="w-full">
              <Zap className="h-4 w-4" /> Simulate Bulk 10x
            </Button>
            <Link
              href="/dashboard"
              className="block text-center text-sm text-slate-500 hover:underline pt-1"
            >
              View orders in dashboard →
            </Link>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-medium text-slate-900 text-sm">Activity Log</h2>
        </CardHeader>
        <CardBody>
          {log.length === 0 ? (
            <p className="text-sm text-slate-400">No simulated orders yet.</p>
          ) : (
            <ul className="space-y-2">
              {log.map((entry, i) => (
                <li key={i} className="flex items-center gap-3 text-sm border-b border-slate-100 pb-2 last:border-0">
                  {entry.status === 200 ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600 shrink-0" />
                  )}
                  <PlatformBadge platform={entry.platform} label={entry.platform} />
                  {entry.orderId ? (
                    <Link href={`/dashboard/${entry.orderId}`} className="text-slate-700 hover:underline">
                      Order {entry.orderId.slice(0, 8).toUpperCase()}
                    </Link>
                  ) : (
                    <span className="text-red-600">{entry.error}</span>
                  )}
                  {entry.oversell && (
                    <span className="text-xs text-amber-600 font-medium">oversell flagged</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
