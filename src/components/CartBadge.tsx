import { useEffect } from "react";
import { useStore } from "@nanostores/react";
import {
  $cartHydrated,
  $cartTotalQuantity,
  hydrateCart,
} from "../stores/cart";

/** Badge jumlah item keranjang di navbar (hydration-safe, baca localStorage di efek). */
export default function CartBadge() {
  const hydrated = useStore($cartHydrated);
  const totalQty = useStore($cartTotalQuantity);

  useEffect(() => {
    hydrateCart();
  }, []);

  if (!hydrated || totalQty <= 0) return null;

  return (
    <span
      aria-label={`${totalQty} barang di keranjang`}
      className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand-yellow px-1.5 py-0.5 text-xs font-bold text-ink tabular-nums"
    >
      {totalQty > 99 ? "99+" : totalQty}
    </span>
  );
}
