import { randomUUID } from "crypto";
import { DEMO_PRODUCTS, generateFakeOrder } from "./platformSimulator";
import { normalizeOrder } from "./normalizeOrder";
import type { PlatformName } from "./types";

/**
 * Zero-configuration in-memory database used when Supabase env vars are not
 * set (see lib/supabaseClient.ts). Implements just the slice of the
 * supabase-js query-builder API that this codebase actually calls
 * (.from/.select/.eq/.neq/.ilike/.order/.range/.insert/.update/.single/
 * .maybeSingle, plus `{ count: "exact" }` / `{ head: true }`), backed by
 * plain arrays. This lets every API route run unmodified against either a
 * real Supabase client or this mock — the routes never need to know which
 * one they're talking to.
 *
 * State lives for the lifetime of the Node process (reset on `next dev`
 * restart), which is the expected behavior for a portfolio demo run with no
 * database provisioned.
 *
 * Stored on `globalThis` (the same fix commonly used for Prisma client
 * singletons under Next.js) rather than as plain module-level variables:
 * Next's dev server disposes and re-evaluates inactive route module
 * instances ("on-demand entries"), which would otherwise silently reset
 * these arrays — and the simulated order you just created — a few seconds
 * after you stop looking at that route.
 */

type Row = Record<string, any>;

function nowIso() {
  return new Date().toISOString();
}

interface MockTables {
  platforms: Row[];
  products: Row[];
  orders: Row[];
  order_items: Row[];
  inventory_log: Row[];
  notification_log: Row[];
  seeded: boolean;
}

const globalForMockDb = globalThis as unknown as { __ecomHubMockDb?: MockTables };

const TABLES: MockTables =
  globalForMockDb.__ecomHubMockDb ??
  (globalForMockDb.__ecomHubMockDb = {
    platforms: [],
    products: [],
    orders: [],
    order_items: [],
    inventory_log: [],
    notification_log: [],
    seeded: false,
  });

const { platforms, products, orders, order_items: orderItems, inventory_log: inventoryLog } = TABLES;

// ─────────────────────────────────────────────────────────────
// Seed data — mirrors scripts/seed.ts so the dashboard isn't empty on first
// run, and matches supabase/schema.sql's seed platform rows.
// ─────────────────────────────────────────────────────────────
const PLATFORM_SEED: { name: PlatformName; display_name: string; color_code: string }[] = [
  { name: "shopify", display_name: "Shopify", color_code: "#16a34a" },
  { name: "lazada", display_name: "Lazada", color_code: "#f97316" },
  { name: "tiktok", display_name: "TikTok Shop", color_code: "#111827" },
  { name: "facebook", display_name: "Facebook Shop", color_code: "#2563eb" },
];

function seedPlatforms() {
  for (const p of PLATFORM_SEED) {
    platforms.push({
      id: randomUUID(),
      name: p.name,
      display_name: p.display_name,
      color_code: p.color_code,
      webhook_secret: randomUUID(),
      created_at: nowIso(),
    });
  }
}

function seedProducts() {
  DEMO_PRODUCTS.forEach((p, i) => {
    products.push({
      id: randomUUID(),
      sku: p.sku,
      product_name: p.name,
      // A couple of products intentionally low/out of stock so the
      // inventory + low-stock views have something to show immediately.
      current_stock:
        i < 2 ? Math.floor(Math.random() * 5) : i === 2 ? 0 : Math.floor(Math.random() * 80) + 15,
      reorder_threshold: 10,
      unit_price: p.price,
      created_at: nowIso(),
    });
  });
}

function randomPastDate(daysBack: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysBack));
  d.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));
  return d;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const PLATFORM_NAMES: PlatformName[] = ["shopify", "lazada", "tiktok", "facebook"];
const STATUSES = ["new", "processing", "packed", "shipped", "delivered", "cancelled"];

function seedOrders(count: number) {
  const platformIds = Object.fromEntries(platforms.map((p) => [p.name, p.id])) as Record<
    PlatformName,
    string
  >;

  let oversellsPlanted = 0;

  for (let i = 0; i < count; i++) {
    const platform = pick(PLATFORM_NAMES);
    const raw = generateFakeOrder(platform);
    const normalized = normalizeOrder(platform, raw);
    const status = pick(STATUSES);
    const createdAt = randomPastDate(30).toISOString();
    const plantOversell = oversellsPlanted < 2 && i > count - 5;

    const order: Row = {
      id: randomUUID(),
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
      tracking_number: null,
      courier: null,
      oversell_flag: plantOversell,
      raw_payload: normalized.rawPayload,
      created_at: createdAt,
      updated_at: createdAt,
    };
    orders.push(order);
    if (plantOversell) oversellsPlanted++;

    for (const item of normalized.items) {
      const product = products.find((p) => p.sku === item.sku);
      orderItems.push({
        id: randomUUID(),
        order_id: order.id,
        product_id: product?.id ?? null,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        line_total: item.unitPrice * item.quantity,
      });

      if (product && status !== "cancelled") {
        product.current_stock -= item.quantity;
        inventoryLog.push({
          id: randomUUID(),
          product_id: product.id,
          change_qty: -item.quantity,
          reason: "order_deduction",
          reference_order_id: order.id,
          created_at: createdAt,
        });
      }
    }
  }
}

function seed() {
  seedPlatforms();
  seedProducts();
  seedOrders(65);
  TABLES.seeded = true;
}

if (!TABLES.seeded) seed();

// ─────────────────────────────────────────────────────────────
// Embeds — supabase-js "foreign table" select syntax, e.g.
// `select("*, platforms(name, display_name, color_code)")`. We only need to
// support the exact relations this codebase actually requests.
// ─────────────────────────────────────────────────────────────
function withEmbeds(table: string, row: Row, selectCols?: string): Row {
  if (!selectCols) return row;
  const out = { ...row };

  if (table === "orders" && /platforms\(/.test(selectCols)) {
    const p = platforms.find((pl) => pl.id === row.platform_id);
    out.platforms = p ? { name: p.name, display_name: p.display_name, color_code: p.color_code } : null;
  }

  if (table === "order_items" && /products\(/.test(selectCols)) {
    const p = products.find((pr) => pr.id === row.product_id);
    out.products = p ? { sku: p.sku, product_name: p.product_name } : null;
  }

  return out;
}

type Filter = { type: "eq" | "neq" | "ilike"; col: string; val: unknown };

class MockQueryBuilder implements PromiseLike<any> {
  private table: string;
  private store: Row[];
  private filters: Filter[] = [];
  private mode: "select" | "insert" | "update" = "select";
  private insertPayload: Row[] = [];
  private updatePayload: Row = {};
  private selectCols?: string;
  private countOpt?: string;
  private headOnly = false;
  private orderCol?: string;
  private orderAsc = true;
  private rangeFrom?: number;
  private rangeTo?: number;
  private singleMode: "none" | "single" | "maybeSingle" = "none";

  constructor(table: string, store: Row[]) {
    this.table = table;
    this.store = store;
  }

  select(cols?: string, opts?: { count?: string; head?: boolean }) {
    this.selectCols = cols;
    if (opts?.count) this.countOpt = opts.count;
    if (opts?.head) this.headOnly = true;
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push({ type: "eq", col, val });
    return this;
  }

  neq(col: string, val: unknown) {
    this.filters.push({ type: "neq", col, val });
    return this;
  }

  ilike(col: string, val: unknown) {
    this.filters.push({ type: "ilike", col, val });
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orderCol = col;
    this.orderAsc = opts?.ascending !== false;
    return this;
  }

  range(from: number, to: number) {
    this.rangeFrom = from;
    this.rangeTo = to;
    return this;
  }

  insert(obj: Row | Row[]) {
    this.mode = "insert";
    this.insertPayload = Array.isArray(obj) ? obj : [obj];
    return this;
  }

  update(obj: Row) {
    this.mode = "update";
    this.updatePayload = obj;
    return this;
  }

  single() {
    this.singleMode = "single";
    return this;
  }

  maybeSingle() {
    this.singleMode = "maybeSingle";
    return this;
  }

  private matches(row: Row): boolean {
    return this.filters.every((f) => {
      if (f.type === "eq") return row[f.col] === f.val;
      if (f.type === "neq") return row[f.col] !== f.val;
      if (f.type === "ilike") {
        const needle = String(f.val).replace(/%/g, "").toLowerCase();
        return String(row[f.col] ?? "").toLowerCase().includes(needle);
      }
      return true;
    });
  }

  private async execute(): Promise<{ data: any; error: any; count?: number }> {
    if (this.mode === "insert") {
      const inserted = this.insertPayload.map((obj) => {
        const row: Row = {
          id: randomUUID(),
          created_at: nowIso(),
          ...(this.table === "orders" ? { updated_at: nowIso() } : {}),
          ...obj,
        };
        this.store.push(row);
        return row;
      });
      const data = inserted.map((r) => withEmbeds(this.table, r, this.selectCols));
      if (this.singleMode === "single") {
        return data[0]
          ? { data: data[0], error: null }
          : { data: null, error: { message: "Insert returned no row" } };
      }
      if (this.singleMode === "maybeSingle") return { data: data[0] ?? null, error: null };
      return { data, error: null };
    }

    if (this.mode === "update") {
      const matched = this.store.filter((r) => this.matches(r));
      matched.forEach((r) => {
        Object.assign(r, this.updatePayload);
        if (this.table === "orders") r.updated_at = nowIso();
      });
      const data = matched.map((r) => withEmbeds(this.table, r, this.selectCols));
      if (this.singleMode === "single") {
        return data[0]
          ? { data: data[0], error: null }
          : { data: null, error: { message: "Row not found" } };
      }
      if (this.singleMode === "maybeSingle") return { data: data[0] ?? null, error: null };
      return { data, error: null };
    }

    // select
    let rows = this.store.filter((r) => this.matches(r));
    const totalCount = rows.length;

    if (this.orderCol) {
      const col = this.orderCol;
      const asc = this.orderAsc;
      rows = [...rows].sort((a, b) => {
        const av = a[col];
        const bv = b[col];
        if (av === bv) return 0;
        return (av > bv ? 1 : -1) * (asc ? 1 : -1);
      });
    }

    if (this.rangeFrom != null && this.rangeTo != null) {
      rows = rows.slice(this.rangeFrom, this.rangeTo + 1);
    }

    const data = this.headOnly ? [] : rows.map((r) => withEmbeds(this.table, r, this.selectCols));

    if (this.singleMode === "single") {
      return data[0]
        ? { data: data[0], error: null, count: totalCount }
        : { data: null, error: { message: "Row not found" }, count: totalCount };
    }
    if (this.singleMode === "maybeSingle") {
      return { data: data[0] ?? null, error: null, count: totalCount };
    }
    return { data, error: null, count: this.countOpt ? totalCount : undefined };
  }

  // Makes the builder awaitable, matching supabase-js's thenable query
  // builders (`await db.from(...).select(...)`).
  then<TResult1 = any, TResult2 = never>(
    onfulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    return this.execute().then(onfulfilled as any, onrejected as any);
  }
}

export interface MockSupabaseClient {
  from(table: string): MockQueryBuilder;
}

export function createMockClient(): MockSupabaseClient {
  return {
    from(table: string) {
      const store = (TABLES as unknown as Record<string, Row[]>)[table];
      if (!store) throw new Error(`[mockDb] Unknown table "${table}"`);
      return new MockQueryBuilder(table, store);
    },
  };
}
