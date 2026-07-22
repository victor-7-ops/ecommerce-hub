import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabaseClient";
import { sendEmail } from "@/lib/mailer";

const VALID_STATUSES = ["new", "processing", "packed", "shipped", "delivered", "cancelled"];

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db = getServiceClient();
    const body = await req.json();
    const { status, trackingNumber, courier } = body;

    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: `Invalid status "${status}"` }, { status: 400 });
    }

    const updates: Record<string, unknown> = { status };
    if (trackingNumber !== undefined) updates.tracking_number = trackingNumber;
    if (courier !== undefined) updates.courier = courier;

    const { data: order, error } = await db
      .from("orders")
      .update(updates)
      .eq("id", params.id)
      .select("*")
      .single();

    if (error || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.customer_email) {
      await sendEmail({
        to: order.customer_email,
        subject: `Order Update — Status: ${status}`,
        html: `<p>Your order ${order.id.slice(0, 8).toUpperCase()} is now <b>${status}</b>.</p>`,
      });
      await db.from("notification_log").insert({
        order_id: order.id,
        notification_type: "status_update",
        sent_to: order.customer_email,
      });
    }

    return NextResponse.json({ order });
  } catch (err: any) {
    console.error("[PATCH /api/orders/:id/status] error", err);
    return NextResponse.json({ error: err?.message ?? "Failed to update status" }, { status: 500 });
  }
}
