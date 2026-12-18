import { useEffect } from "react";
import { useStore } from "@nanostores/react";
import { ShoppingCart } from "lucide-react";
import {
  $cartHydrated,
  $cartTotalQuantity,
  hydrateCart,
} from "../stores/cart";
import { Button } from "./ui/button";

interface CartIconButtonProps {
  active?: boolean;
}

/** Tombol ikon keranjang + badge angka hydration-safe untuk navbar tablet/desktop. */
export default function CartIconButton({
  active = false,
}: CartIconButtonProps) {
  const hydrated = useStore($cartHydrated);
  const totalQty = useStore($cartTotalQuantity);

  useEffect(() => {
    hydrateCart();
  }, []);

  const showBadge = hydrated && totalQty > 0;
  const label = showBadge
    ? `Keranjang belanja (${totalQty} barang)`
    : "Keranjang belanja";

  return (
    <Button
      asChild
      variant={active ? "secondary" : "ghost"}
      size="icon-lg"
      className={
        active
          ? "relative border-brand-green-border bg-brand-green-soft text-brand-green hover:bg-brand-green-soft"
          : "relative text-neutral-700 hover:bg-neutral-100 hover:text-ink"
      }
    >
      <a
        href="/cart"
        aria-label={label}
        aria-current={active ? "page" : undefined}
        title="Keranjang"
      >
        <ShoppingCart className="size-5" aria-hidden="true" />
        {showBadge ? (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-yellow px-1 text-[11px] font-bold leading-none text-ink ring-2 ring-white tabular-nums"
          >
            {totalQty > 99 ? "99+" : totalQty}
          </span>
        ) : null}
      </a>
    </Button>
  );
}
