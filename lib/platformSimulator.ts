import type { PlatformName, ShippingAddress } from "./types";

// ─────────────────────────────────────────────────────────────
// Demo catalog: phone-accessories niche, matches supabase/seed.sql
// Each product also carries a per-platform SKU string so the generated
// payloads exercise real-looking, divergent field shapes.
// ─────────────────────────────────────────────────────────────
export const DEMO_PRODUCTS = [
  { sku: "PHC-CLR-001", name: "Clear Silicone Case (iPhone 15)", price: 349 },
  { sku: "PHC-CLR-002", name: "Clear Silicone Case (iPhone 14)", price: 329 },
  { sku: "PHC-MAG-003", name: "MagSafe-Compatible Case (iPhone 15 Pro)", price: 549 },
  { sku: "PHC-RUG-004", name: "Rugged Armor Case (Samsung S24)", price: 449 },
  { sku: "SCR-TG-005", name: "Tempered Glass Screen Protector (2-pack)", price: 199 },
  { sku: "SCR-TG-006", name: "Privacy Tempered Glass Protector", price: 249 },
  { sku: "CHG-FST-007", name: "20W Fast USB-C Wall Charger", price: 399 },
  { sku: "CHG-WL-008", name: "15W Wireless Charging Pad", price: 699 },
  { sku: "CBL-USC-009", name: "USB-C to USB-C Braided Cable (1m)", price: 249 },
  { sku: "CBL-LTN-010", name: "Lightning to USB-C Cable (1m)", price: 279 },
  { sku: "PWB-10K-011", name: "10,000mAh Slim Power Bank", price: 899 },
  { sku: "PWB-20K-012", name: "20,000mAh Fast-Charge Power Bank", price: 1499 },
  { sku: "EAR-TWS-013", name: "TWS Bluetooth Earbuds", price: 999 },
  { sku: "HLD-CAR-014", name: "Magnetic Car Phone Mount", price: 349 },
  { sku: "HLD-DSK-015", name: "Adjustable Desk Phone Stand", price: 279 },
  { sku: "RNG-POP-016", name: "Pop-Out Phone Grip / Ring Holder", price: 149 },
  { sku: "PRO-CAM-017", name: "Camera Lens Protector (3-pack)", price: 199 },
  { sku: "BAG-POU-018", name: "Waterproof Phone Pouch", price: 229 },
] as const;

const PH_CITIES: { city: string; province: string; zip: string }[] = [
  { city: "Cebu City", province: "Cebu", zip: "6000" },
  { city: "Mandaue City", province: "Cebu", zip: "6014" },
  { city: "Lapu-Lapu City", province: "Cebu", zip: "6015" },
  { city: "Manila", province: "Metro Manila", zip: "1000" },
  { city: "Quezon City", province: "Metro Manila", zip: "1100" },
  { city: "Makati City", province: "Metro Manila", zip: "1200" },
  { city: "Davao City", province: "Davao del Sur", zip: "8000" },
  { city: "Taguig City", province: "Metro Manila", zip: "1630" },
  { city: "Pasig City", province: "Metro Manila", zip: "1600" },
];

const FIRST_NAMES = [
  "Maria", "Jose", "Juan", "Angela", "Mark", "Kristine", "Paolo", "Bea",
  "Carlo", "Nica", "Ronnel", "Jhoana", "Miguel", "Charmaine", "Erwin", "Divine",
];
const LAST_NAMES = [
  "Santos", "Reyes", "Cruz", "Bautista", "Gonzales", "Ramos", "Mendoza",
  "Torres", "Flores", "Villanueva", "Aquino", "Del Rosario", "Pascual",
];

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomAddress(): ShippingAddress {
  const loc = pick(PH_CITIES);
  const streetNum = Math.floor(Math.random() * 900) + 100;
  return {
    line1: `${streetNum} ${pick(["Mabini", "Rizal", "Osmeña", "Colon", "Gorordo", "Ayala"])} St., Brgy. ${pick(
      ["Lahug", "Guadalupe", "Poblacion", "San Antonio", "Bagong Pag-asa"]
    )}`,
    city: loc.city,
    province: loc.province,
    zip: loc.zip,
    country: "Philippines",
  };
}

function randomCustomerName(): string {
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
}

function randomItems(count = Math.ceil(Math.random() * 3)) {
  const shuffled = [...DEMO_PRODUCTS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((p) => ({
    ...p,
    quantity: Math.ceil(Math.random() * 3),
  }));
}

function randomId(prefix: string, len = 8): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let out = "";
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}-${out}`;
}

/**
 * Generates a raw, platform-shaped fake payload — deliberately using each
 * platform's real-world field-naming conventions (different id/customer/line
 * item keys) so normalizeOrder() has real normalization work to do.
 */
export function generateFakeOrder(platform: PlatformName): Record<string, unknown> {
  const name = randomCustomerName();
  const address = randomAddress();
  const items = randomItems();
  const phone = `09${Math.floor(100000000 + Math.random() * 899999999)}`;
  const email = `${name.split(" ")[0].toLowerCase()}.${name.split(" ")[1].toLowerCase()}@example.com`;
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const shippingFee = pick([0, 49, 59, 79, 99]);

  switch (platform) {
    case "shopify":
      return {
        id: randomId("SHOP", 10),
        created_at: new Date().toISOString(),
        customer: { name, email, phone },
        shipping_address: {
          address1: address.line1,
          city: address.city,
          province: address.province,
          zip: address.zip,
          country: address.country,
        },
        line_items: items.map((i) => ({
          sku: i.sku,
          title: i.name,
          quantity: i.quantity,
          price: i.price.toFixed(2),
        })),
        subtotal_price: subtotal.toFixed(2),
        total_shipping: shippingFee.toFixed(2),
        total_price: (subtotal + shippingFee).toFixed(2),
      };

    case "lazada":
      return {
        orderNumber: randomId("LZD", 9),
        orderCreationDate: new Date().toISOString(),
        buyer: { fullName: name, email, mobile: phone },
        shippingAddress: {
          detailAddress: address.line1,
          city: address.city,
          state: address.province,
          postCode: address.zip,
          country: address.country,
        },
        items: items.map((i) => ({
          sellerSku: i.sku,
          name: i.name,
          quantity: i.quantity,
          itemPrice: i.price,
        })),
        itemsSubtotal: subtotal,
        shippingFeeTotal: shippingFee,
        orderTotal: subtotal + shippingFee,
      };

    case "tiktok":
      return {
        order_id: randomId("TT", 12),
        create_time: Math.floor(Date.now() / 1000),
        recipient_address: {
          name,
          phone_number: phone,
          full_address: address.line1,
          city: address.city,
          district: address.province,
          zipcode: address.zip,
          region: address.country,
        },
        buyer_email: email,
        line_items: items.map((i) => ({
          seller_sku: i.sku,
          product_name: i.name,
          qty: i.quantity,
          sale_price: i.price,
        })),
        payment: {
          sub_total: subtotal,
          shipping_fee: shippingFee,
          total_amount: subtotal + shippingFee,
        },
      };

    case "facebook":
      return {
        fb_order_id: randomId("FB", 11),
        timestamp: new Date().toISOString(),
        customer_info: {
          full_name: name,
          email_address: email,
          contact_number: phone,
          address_line: address.line1,
          city_town: address.city,
          region: address.province,
          postal_code: address.zip,
        },
        products: items.map((i) => ({
          sku_code: i.sku,
          product_title: i.name,
          count: i.quantity,
          unit_cost: i.price,
        })),
        cost_breakdown: {
          items_total: subtotal,
          delivery_fee: shippingFee,
          grand_total: subtotal + shippingFee,
        },
      };

    default:
      throw new Error(`Unknown platform: ${platform}`);
  }
}
