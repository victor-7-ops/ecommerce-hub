import { DEMO_PRODUCTS } from "./platformSimulator";
import type { NormalizedOrder, PlatformName, ShippingAddress } from "./types";

/**
 * This is the core value-prop of the app: each sales channel ships webhooks
 * with wildly different field names and nesting. normalizeOrder() maps every
 * supported platform's raw payload into one canonical NormalizedOrder shape
 * so the rest of the system (inventory, notifications, analytics, dashboard)
 * never has to know which platform an order came from.
 */
export function normalizeOrder(
  platform: PlatformName,
  payload: Record<string, unknown>
): NormalizedOrder {
  switch (platform) {
    case "shopify":
      return normalizeShopify(payload);
    case "lazada":
      return normalizeLazada(payload);
    case "tiktok":
      return normalizeTikTok(payload);
    case "facebook":
      return normalizeFacebook(payload);
    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
}

function priceOf(sku: string): number {
  const found = DEMO_PRODUCTS.find((p) => p.sku === sku);
  return found?.price ?? 0;
}

function normalizeShopify(p: any): NormalizedOrder {
  const items = (p.line_items ?? []).map((li: any) => ({
    sku: li.sku,
    productName: li.title,
    quantity: Number(li.quantity),
    unitPrice: Number(li.price),
  }));
  const addr = p.shipping_address ?? {};
  const address: ShippingAddress = {
    line1: addr.address1 ?? "",
    city: addr.city ?? "",
    province: addr.province ?? "",
    zip: addr.zip ?? "",
    country: addr.country ?? "Philippines",
  };
  return {
    platform: "shopify",
    platformOrderId: String(p.id),
    customerName: p.customer?.name ?? "Unknown",
    customerEmail: p.customer?.email ?? null,
    customerPhone: p.customer?.phone ?? null,
    shippingAddress: address,
    items,
    subtotal: Number(p.subtotal_price ?? 0),
    shippingFee: Number(p.total_shipping ?? 0),
    total: Number(p.total_price ?? 0),
    rawPayload: p,
  };
}

function normalizeLazada(p: any): NormalizedOrder {
  const items = (p.items ?? []).map((it: any) => ({
    sku: it.sellerSku,
    productName: it.name,
    quantity: Number(it.quantity),
    unitPrice: Number(it.itemPrice),
  }));
  const addr = p.shippingAddress ?? {};
  const address: ShippingAddress = {
    line1: addr.detailAddress ?? "",
    city: addr.city ?? "",
    province: addr.state ?? "",
    zip: addr.postCode ?? "",
    country: addr.country ?? "Philippines",
  };
  return {
    platform: "lazada",
    platformOrderId: String(p.orderNumber),
    customerName: p.buyer?.fullName ?? "Unknown",
    customerEmail: p.buyer?.email ?? null,
    customerPhone: p.buyer?.mobile ?? null,
    shippingAddress: address,
    items,
    subtotal: Number(p.itemsSubtotal ?? 0),
    shippingFee: Number(p.shippingFeeTotal ?? 0),
    total: Number(p.orderTotal ?? 0),
    rawPayload: p,
  };
}

function normalizeTikTok(p: any): NormalizedOrder {
  const items = (p.line_items ?? []).map((li: any) => ({
    sku: li.seller_sku,
    productName: li.product_name,
    quantity: Number(li.qty),
    unitPrice: Number(li.sale_price),
  }));
  const addr = p.recipient_address ?? {};
  const address: ShippingAddress = {
    line1: addr.full_address ?? "",
    city: addr.city ?? "",
    province: addr.district ?? "",
    zip: addr.zipcode ?? "",
    country: addr.region ?? "Philippines",
  };
  return {
    platform: "tiktok",
    platformOrderId: String(p.order_id),
    customerName: addr.name ?? "Unknown",
    customerEmail: p.buyer_email ?? null,
    customerPhone: addr.phone_number ?? null,
    shippingAddress: address,
    items,
    subtotal: Number(p.payment?.sub_total ?? 0),
    shippingFee: Number(p.payment?.shipping_fee ?? 0),
    total: Number(p.payment?.total_amount ?? 0),
    rawPayload: p,
  };
}

function normalizeFacebook(p: any): NormalizedOrder {
  const items = (p.products ?? []).map((it: any) => ({
    sku: it.sku_code,
    productName: it.product_title,
    quantity: Number(it.count),
    unitPrice: Number(it.unit_cost),
  }));
  const info = p.customer_info ?? {};
  const address: ShippingAddress = {
    line1: info.address_line ?? "",
    city: info.city_town ?? "",
    province: info.region ?? "",
    zip: info.postal_code ?? "",
    country: "Philippines",
  };
  return {
    platform: "facebook",
    platformOrderId: String(p.fb_order_id),
    customerName: info.full_name ?? "Unknown",
    customerEmail: info.email_address ?? null,
    customerPhone: info.contact_number ?? null,
    shippingAddress: address,
    items,
    subtotal: Number(p.cost_breakdown?.items_total ?? 0),
    shippingFee: Number(p.cost_breakdown?.delivery_fee ?? 0),
    total: Number(p.cost_breakdown?.grand_total ?? 0),
    rawPayload: p,
  };
}

export { priceOf };
