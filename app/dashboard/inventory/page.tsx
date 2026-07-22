"use client";

import { useEffect, useState, useCallback } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { formatCurrency, cn } from "@/lib/utils";

interface Product {
  id: string;
  sku: string;
  product_name: string;
  current_stock: number;
  reorder_threshold: number;
  unit_price: number;
}

function stockLevel(p: Product): "critical" | "low" | "ok" {
  if (p.current_stock <= 0) return "critical";
  if (p.current_stock <= p.reorder_threshold) return "low";
  return "ok";
}

const LEVEL_STYLES: Record<string, string> = {
  critical: "bg-red-50 text-red-700 border-red-200",
  low: "bg-amber-50 text-amber-700 border-amber-200",
  ok: "bg-green-50 text-green-700 border-green-200",
};

const LEVEL_LABEL: Record<string, string> = {
  critical: "Out of stock",
  low: "Low stock",
  ok: "In stock",
};

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [adjusting, setAdjusting] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/products");
    const data = await res.json();
    setProducts(data.products ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  async function adjustStock(id: string, delta: number) {
    setAdjusting(id);
    try {
      await fetch(`/api/products/${id}/adjust-stock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ changeQty: delta, reason: "manual_adjust" }),
      });
      await fetchProducts();
    } finally {
      setAdjusting(null);
    }
  }

  const lowStockCount = products.filter((p) => stockLevel(p) !== "ok").length;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Inventory</h1>
        <p className="text-sm text-slate-500 mt-1">
          {products.length} SKUs tracked · {lowStockCount} need attention
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-medium text-slate-500 uppercase tracking-wide">
                <th className="px-5 py-3">SKU</th>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Stock</th>
                <th className="px-5 py-3">Threshold</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Level</th>
                <th className="px-5 py-3">Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading inventory...
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const level = stockLevel(p);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono text-xs text-slate-500">{p.sku}</td>
                      <td className="px-5 py-3 text-slate-800">{p.product_name}</td>
                      <td className="px-5 py-3 font-medium text-slate-900">{p.current_stock}</td>
                      <td className="px-5 py-3 text-slate-500">{p.reorder_threshold}</td>
                      <td className="px-5 py-3 text-slate-700">{formatCurrency(p.unit_price)}</td>
                      <td className="px-5 py-3">
                        <span
                          className={cn(
                            "inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium",
                            LEVEL_STYLES[level]
                          )}
                        >
                          {LEVEL_LABEL[level]}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={adjusting === p.id}
                            onClick={() => adjustStock(p.id, -1)}
                          >
                            −1
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={adjusting === p.id}
                            onClick={() => adjustStock(p.id, 1)}
                          >
                            +1
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={adjusting === p.id}
                            onClick={() => adjustStock(p.id, 20)}
                          >
                            Restock +20
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
