export type PlatformName = "shopify" | "lazada" | "tiktok" | "facebook";

export type OrderStatus = "new" | "processing" | "packed" | "shipped" | "delivered" | "cancelled";

export interface ShippingAddress {
  line1: string;
  city: string;
  province: string;
  zip: string;
  country: string;
}

export interface Platform {
  id: string;
  name: PlatformName;
  display_name: string;
  color_code: string;
  webhook_secret: string;
  created_at: string;
}

export interface Product {
  id: string;
  sku: string;
  product_name: string;
  current_stock: number;
  reorder_threshold: number;
  unit_price: number;
  created_at: string;
}

export interface Order {
  id: string;
  platform_id: string;
  platform_order_id: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  shipping_address: ShippingAddress;
  subtotal: number;
  shipping_fee: number;
  total: number;
  status: OrderStatus;
  tracking_number: string | null;
  courier: string | null;
  oversell_flag: boolean;
  raw_payload: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
}

/** Canonical, platform-agnostic shape produced by normalizeOrder(). */
export interface NormalizedOrder {
  platform: PlatformName;
  platformOrderId: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  shippingAddress: ShippingAddress;
  items: { sku: string; productName: string; quantity: number; unitPrice: number }[];
  subtotal: number;
  shippingFee: number;
  total: number;
  rawPayload: Record<string, unknown>;
}
