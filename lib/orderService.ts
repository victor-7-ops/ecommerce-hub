import { getServiceClient } from "./supabaseClient";
import { orderConfirmationEmail, sendEmail } from "./mailer";
import type { NormalizedOrder } from "./types";

/**
 * Shared order-intake pipeline used by both the real webhook endpoints and
 * the platform simulator, so both paths exercise identical business logic:
 * normalize -> create order+items -> deduct inventory -> oversell check ->
 * notify (mocked without RESEND_API_KEY).
 */
export async function processIncomingOrder(normalized: NormalizedOrder) {
  const db = getServiceClient();

  const { data: platform, error: platformErr } = await db
    .from("platforms")
    .select("id")
    .eq("name", normalized.platform)
    .single();

  if (platformErr || !platform) {
    throw new Error(`Unknown platform "${normalized.platform}": ${platformErr?.message ?? ""}`);
  }

  // Idempotency: if this platform_order_id already exists, return it as-is.
  const { data: existing } = await db
    .from("orders")
    .select("id")
    .eq("platform_id", platform.id)
    .eq("platform_order_id", normalized.platformOrderId)
    .maybeSingle();

  if (existing) {
    return { orderId: existing.id, deduped: true };
  }

  const { data: order, error: orderErr } = await db
    .from("orders")
    .insert({
      platform_id: platform.id,
      platform_order_id: normalized.platformOrderId,
      customer_name: normalized.customerName,
      customer_email: normalized.customerEmail,
      customer_phone: normalized.customerPhone,
      shipping_address: normalized.shippingAddress,
      subtotal: normalized.subtotal,
      shipping_fee: normalized.shippingFee,
      total: normalized.total,
      status: "new",
      raw_payload: normalized.rawPayload,
    })
    .select("id")
    .single();

  if (orderErr || !order) {
    throw new Error(`Failed to create order: ${orderErr?.message}`);
  }

  let oversellFlag = false;

  for (const item of normalized.items) {
    const { data: product } = await db
      .from("products")
      .select("id, current_stock")
      .eq("sku", item.sku)
      .maybeSingle();

    await db.from("order_items").insert({
      order_id: order.id,
      product_id: product?.id ?? null,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      line_total: item.unitPrice * item.quantity,
    });

    if (product) {
      const newStock = product.current_stock - item.quantity;

      await db
        .from("products")
        .update({ current_stock: newStock })
        .eq("id", product.id);

      await db.from("inventory_log").insert({
        product_id: product.id,
        change_qty: -item.quantity,
        reason: "order_deduction",
        reference_order_id: order.id,
      });

      if (newStock < 0) oversellFlag = true;
    }
  }

  if (oversellFlag) {
    await db.from("orders").update({ oversell_flag: true }).eq("id", order.id);
  }

  if (normalized.customerEmail) {
    const { subject, html } = orderConfirmationEmail(
      order.id,
      normalized.customerName,
      normalized.total
    );
    await sendEmail({ to: normalized.customerEmail, subject, html });
    await db.from("notification_log").insert({
      order_id: order.id,
      notification_type: "order_confirmation",
      sent_to: normalized.customerEmail,
    });
  }

  return { orderId: order.id, deduped: false, oversellFlag };
}
