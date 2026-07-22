import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "E-Commerce Order Automation Hub",
  description:
    "Portfolio demo: a unified order + inventory hub that normalizes orders from Shopify, Lazada, TikTok Shop, and Facebook Shop into one pipeline.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
