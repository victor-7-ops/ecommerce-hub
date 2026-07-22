/**
 * Seeds the database with demo products and 50-80 historical orders spread
 * across all 4 platforms, various statuses, and the last 30 days.
 *
 * Usage:
 *   npx tsx scripts/seed.ts
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or the
 * anon key, if RLS allows inserts) to be set — e.g. via `.env.local` loaded
 * through `dotenv/config`, or exported in your shell.
 */
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { DEMO_PRODUCTS, generateFakeOrder } from "../lib/platformSimulator";
import { normalizeOrder } from "../lib/normalizeOrder";
import type { PlatformName } from "../lib/types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Set them in .env.local before seeding."
  );
  process.exit(1);
}

const db = createClient(url, key);

const PLATFORMS: PlatformName[] = ["shopify", "lazada", "tiktok", "facebook"];
const STATUSES = ["new", "processing", "packed", "shipped", "delivered", "cancelled"];

function randomPastDate(daysBack: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysBack));
  d.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));
  return d;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function seedProducts() {
  console.log("Seeding products...");
  const rows = DEMO_PRODUCTS.map((p, i) => ({
    sku: p.sku,
    product_name: p.name,
    // 2-3 products intentionally low/out of stock, 1-2 comfortably healthy,
    // the rest randomized around a normal range.
    current_stock:
      i < 2 ? Math.floor(Math.random() * 5) : i === 2 ? 0 : Math.floor(Math.random() * 80) + 15,
    reorder_threshold: 10,
    unit_price: p.price,
  }));

  const { error } = await db.from("products").upsert(rows, { onConflict: "sku" });
  if (error) throw error;
  console.log(`  Seeded ${rows.length} products.`);
}

async function getPlatformIds(): Promise<Record<PlatformName, string>> {
  const { data, error } = await db.from("platforms").select("id, name");
  if (error) throw error;
  const map = {} as Record<PlatformName, string>;
  for (const p of data ?? []) map[p.name as PlatformName] = p.id;
  return map;
}

async function getProductBySku(sku: string) {
  const { data } = await db.from("products").select("id, current_stock").eq("sku", sku).maybeSingle();
  return data;
}

async function seedOrders(orderCount: number) {
  console.log(`Seeding ${orderCount} historical orders...`);
  const platformIds = await getPlatformIds();

  let oversellsPlanted = 0;

  for (let i = 0; i < orderCount; i++) {
    const platform = pick(PLATFORMS);
    const raw = generateFakeOrder(platform);
    const normalized = normalizeOrder(platform, raw);
    const status = pick(STATUSES);
    const createdAt = randomPastDate(30);

    const { data: order, error: orderErr } = await db
      .from("orders")
      .insert({
        platform_id: platformIds[platform],
        platform_order_id: normalized.platformOrderId,
        customer_name: normalized.customerName,
        customer_email: normalized.customerEmail,
        customer_phone: normalized.customerPhone,
        shipping_address: normalized.shippingAddress,
        subtotal: normalized.subtotal,
        shipping_fee: normalized.shippingFee,
        total: normalized.total,
        status,
        raw_payload: normalized.rawPayload,
        created_at: createdAt.toISOString(),
        // Plant 1-2 oversell-flagged orders deliberately, near the end.
        oversell_flag: oversellsPlanted < 2 && i > orderCount - 5,
      })
      .select("id")
      .single();

    if (orderErr || !order) {
      console.warn("  Skipped order due to error:", orderErr?.message);
      continue;
    }

    if (order && oversellsPlanted < 2 && i > orderCount - 5) oversellsPlanted++;

    for (const item of normalized.items) {
      const product = await getProductBySku(item.sku);
      await db.from("order_items").insert({
        order_id: order.id,
        product_id: product?.id ?? null,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        line_total: item.unitPrice * item.quantity,
      });

      if (product && status !== "cancelled") {
        const newStock = product.current_stock - item.quantity;
        await db.from("products").update({ current_stock: newStock }).eq("id", product.id);
        await db.from("inventory_log").insert({
          product_id: product.id,
          change_qty: -item.quantity,
          reason: "order_deduction",
          reference_order_id: order.id,
        });
      }
    }
  }

  console.log(`  Seeded ${orderCount} orders (${oversellsPlanted} flagged oversell).`);
}

async function main() {
  await seedProducts();
  await seedOrders(65);
  console.log("Seed complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
