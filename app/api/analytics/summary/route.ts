import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabaseClient";

export const dynamic = "force-dynamic";

/**
 * GET /api/analytics/summary
 * Returns: orders-by-platform counts, 30-day revenue trend, top SKUs by
 * revenue, and headline stats for the landing page / analytics dashboard.
 */
export async function GET(_req: NextRequest) {
  try {
    const db = getServiceClient();

    const { data: orders } = await db
      .from("orders")
      .select("id, total, status, created_at, platform_id, platforms(name, display_name, color_code)")
      .neq("status", "cancelled");

    const { data: items } = await db
      .from("order_items")
      .select("quantity, line_total, product_id, products(sku, product_name)");

    const { data: products } = await db.from("products").select("*");

    const allOrders: any[] = orders ?? [];
    const allItems: any[] = items ?? [];
    const allProducts: any[] = products ?? [];

    // Orders by platform
    const byPlatformMap = new Map<string, { name: string; displayName: string; color: string; count: number; revenue: number }>();
    for (const o of allOrders) {
      const plat: any = o.platforms;
      const key = plat?.name ?? "unknown";
      const entry = byPlatformMap.get(key) ?? {
        name: key,
        displayName: plat?.display_name ?? key,
        color: plat?.color_code ?? "#999",
        count: 0,
        revenue: 0,
      };
      entry.count += 1;
      entry.revenue += Number(o.total);
      byPlatformMap.set(key, entry);
    }

    // Revenue trend, last 30 days
    const trendMap = new Map<string, number>();
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      trendMap.set(d.toISOString().slice(0, 10), 0);
    }
    for (const o of allOrders) {
      const day = new Date(o.created_at).toISOString().slice(0, 10);
      if (trendMap.has(day)) {
        trendMap.set(day, (trendMap.get(day) ?? 0) + Number(o.total));
      }
    }
    const revenueTrend = Array.from(trendMap.entries()).map(([date, revenue]) => ({
      date,
      revenue: Math.round(revenue * 100) / 100,
    }));

    // Top SKUs by revenue
    const skuMap = new Map<string, { sku: string; name: string; unitsSold: number; revenue: number }>();
    for (const it of allItems as any[]) {
      const sku = it.products?.sku ?? "unknown";
      const entry = skuMap.get(sku) ?? {
        sku,
        name: it.products?.product_name ?? "Unknown",
        unitsSold: 0,
        revenue: 0,
      };
      entry.unitsSold += it.quantity;
      entry.revenue += Number(it.line_total);
      skuMap.set(sku, entry);
    }
    const topSkus = Array.from(skuMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    const totalRevenue = allOrders.reduce((sum, o) => sum + Number(o.total), 0);
    const totalOrders = allOrders.length;
    const lowStockCount = allProducts.filter((p) => p.current_stock <= p.reorder_threshold).length;
    const oversellCount = allOrders.length
      ? (await db.from("orders").select("id", { count: "exact", head: true }).eq("oversell_flag", true)).count ?? 0
      : 0;

    return NextResponse.json({
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalOrders,
      lowStockCount,
      oversellCount,
      byPlatform: Array.from(byPlatformMap.values()),
      revenueTrend,
      topSkus,
    });
  } catch (err: any) {
    console.error("[GET /api/analytics/summary] error", err);
    return NextResponse.json({ error: err?.message ?? "Failed to build analytics summary" }, { status: 500 });
  }
}
