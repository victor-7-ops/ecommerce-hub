import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export const PLATFORM_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  shopify: { bg: "bg-green-100", text: "text-green-800", dot: "bg-green-600" },
  lazada: { bg: "bg-orange-100", text: "text-orange-800", dot: "bg-orange-500" },
  tiktok: { bg: "bg-gray-200", text: "text-gray-900", dot: "bg-gray-900" },
  facebook: { bg: "bg-blue-100", text: "text-blue-800", dot: "bg-blue-600" },
};

export const STATUS_LABELS: Record<string, string> = {
  new: "New",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const STATUS_COLORS: Record<string, string> = {
  new: "bg-slate-100 text-slate-800",
  processing: "bg-yellow-100 text-yellow-800",
  packed: "bg-purple-100 text-purple-800",
  shipped: "bg-blue-100 text-blue-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

export const ORDER_STATUS_FLOW = [
  "new",
  "processing",
  "packed",
  "shipped",
  "delivered",
] as const;
