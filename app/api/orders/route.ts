import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabaseClient";

export const dynamic = "force-dynamic";

/**
 * GET /api/orders?platform=shopify&status=new&search=maria&page=1&pageSize=20
 */
export async function GET(req: NextRequest) {
  try {
    const db = getServiceClient();
    const { searchParams } = req.nextUrl;
    const platform = searchParams.get("platform");
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const page = Number(searchParams.get("page") ?? "1");
    const pageSize = Number(searchParams.get("pageSize") ?? "20");

    let query = db
      .from("orders")
      .select("*, platforms(name, display_name, color_code)", { count: "exact" })
      .order("created_at", { ascending: false });

    if (status) query = query.eq("status", status);
    if (search) query = query.ilike("customer_name", `%${search}%`);

    if (platform) {
      const { data: p } = await db.from("platforms").select("id").eq("name", platform).maybeSingle();
      if (p) query = query.eq("platform_id", p.id);
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;
    if (error) throw error;

    return NextResponse.json({ orders: data ?? [], total: count ?? 0, page, pageSize });
  } catch (err: any) {
    console.error("[GET /api/orders] error", err);
    return NextResponse.json({ error: err?.message ?? "Failed to fetch orders" }, { status: 500 });
  }
}
