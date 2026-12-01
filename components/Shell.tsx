"use client";

// The storefront shell: cart provider + header + bottom nav.

import { CartProvider } from "@/lib/client";
import type { Hub } from "@/lib/types";
import { BottomNav, Header, SearchHotkeys } from "./chrome";

export function ShopShell({ hubs, children }: { hubs: Hub[]; children: React.ReactNode }) {
  return (
    <CartProvider hubs={hubs}>
      <SearchHotkeys />
      <Header hubs={hubs} />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 lg:pb-10">{children}</main>
      <BottomNav />
    </CartProvider>
  );
}
