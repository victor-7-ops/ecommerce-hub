import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabaseClient";
import { formatDate, formatCurrency } from "@/lib/utils";

/**
 * GET /api/orders/:id/packing-slip
 * Returns a print-ready HTML packing slip (also used by the dashboard's
 * print view via a plain window.print() call — this route makes the slip
 * fetchable/embeddable independently, e.g. for a "download" link).
 */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db = getServiceClient();

    const { data: order, error } = await db
      .from("orders")
      .select("*, platforms(display_name)")
      .eq("id", params.id)
      .single();

    if (error || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const { data: items } = await db
      .from("order_items")
      .select("*, products(sku, product_name)")
      .eq("order_id", params.id);

    const addr = order.shipping_address ?? {};
    const rows = (items ?? [])
      .map(
        (it: any) => `
        <tr>
          <td>${it.products?.sku ?? "—"}</td>
          <td>${it.products?.product_name ?? "Unknown product"}</td>
          <td style="text-align:center">${it.quantity}</td>
          <td style="text-align:right">${formatCurrency(it.unit_price)}</td>
          <td style="text-align:right">${formatCurrency(it.line_total)}</td>
        </tr>`
      )
      .join("");

    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Packing Slip — ${order.id.slice(0, 8).toUpperCase()}</title>
<style>
  body { font-family: -apple-system, Arial, sans-serif; padding: 32px; color: #111; }
  h1 { font-size: 20px; margin-bottom: 4px; }
  .muted { color: #666; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin-top: 24px; }
  th, td { padding: 8px; border-bottom: 1px solid #ddd; font-size: 13px; text-align: left; }
  .totals { margin-top: 16px; text-align: right; font-size: 13px; }
  .totals .grand { font-size: 16px; font-weight: bold; }
  .box { border: 1px solid #ddd; padding: 12px; border-radius: 6px; margin-top: 16px; }
</style>
</head>
<body>
  <h1>Packing Slip</h1>
  <div class="muted">Order ${order.id.slice(0, 8).toUpperCase()} · ${order.platforms?.display_name ?? ""} · ${formatDate(order.created_at)}</div>

  <div class="box">
    <strong>Ship to:</strong><br/>
    ${order.customer_name}<br/>
    ${addr.line1 ?? ""}<br/>
    ${addr.city ?? ""}, ${addr.province ?? ""} ${addr.zip ?? ""}<br/>
    ${addr.country ?? ""}<br/>
    ${order.customer_phone ?? ""}
  </div>

  <table>
    <thead>
      <tr><th>SKU</th><th>Product</th><th style="text-align:center">Qty</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Line Total</th></tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>

  <div class="totals">
    <div>Subtotal: ${formatCurrency(order.subtotal)}</div>
    <div>Shipping: ${formatCurrency(order.shipping_fee)}</div>
    <div class="grand">Total: ${formatCurrency(order.total)}</div>
  </div>
</body>
</html>`;

    return new NextResponse(html, {
      status: 200,
      headers: { "Content-Type": "text/html" },
    });
  } catch (err: any) {
    console.error("[GET /api/orders/:id/packing-slip] error", err);
    return NextResponse.json({ error: err?.message ?? "Failed to build slip" }, { status: 500 });
  }
}
