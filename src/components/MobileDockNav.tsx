import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useStore } from "@nanostores/react";
import {
  Home,
  LogOut,
  ReceiptText,
  ShieldCheck,
  ShoppingCart,
  Store,
  User,
} from "lucide-react";
import {
  $cartHydrated,
  $cartTotalQuantity,
  hydrateCart,
} from "../stores/cart";
import type { AuthUser } from "../types/api";
import { cn } from "../lib/utils";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";

interface MobileDockNavProps {
  pathname: string;
  user: AuthUser | null;
}

/** Dock navigasi bawah bergaya mobile e-commerce (tampil pada layar < md) + panel menu akun di antara header & dock. */
export default function MobileDockNav({ pathname, user }: MobileDockNavProps) {
  const [accountOpen, setAccountOpen] = useState(false);
  const [topOffset, setTopOffset] = useState(57);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const firstMenuItemRef = useRef<HTMLAnchorElement | null>(null);

  const hydrated = useStore($cartHydrated);
  const totalQty = useStore($cartTotalQuantity);

  useEffect(() => {
    hydrateCart();
  }, []);

  useEffect(() => {
    if (!accountOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.dataset.headerLocked = "true";
    window.dispatchEvent(new CustomEvent("lamonte:header-show"));

    const measureHeaderBottom = () => {
      const headerEl = document.getElementById("site-header");
      if (!headerEl) {
        setTopOffset(57);
        return;
      }
      const rect = headerEl.getBoundingClientRect();
      // Jika header sedang beranimasi turun dari atas, gunakan tinggi penuh header.
      const visibleBottom =
        rect.bottom > 0 ? Math.round(rect.bottom) : headerEl.offsetHeight || 57;
      setTopOffset(Math.max(headerEl.offsetHeight || 57, visibleBottom));
    };

    measureHeaderBottom();
    const rafId = window.requestAnimationFrame(measureHeaderBottom);
    window.addEventListener("resize", measureHeaderBottom, { passive: true });
    firstMenuItemRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAccountOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", measureHeaderBottom);
      document.body.style.overflow = prevOverflow;
      delete document.documentElement.dataset.headerLocked;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen]);

  const cartBadge = hydrated && totalQty > 0 ? totalQty : 0;
  const accountActive =
    accountOpen ||
    pathname.startsWith("/orders") ||
    pathname.startsWith("/admin");

  const dockItemClass = (active: boolean) =>
    cn(
      "relative flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] leading-none transition-colors",
      active
        ? "font-bold text-brand-green"
        : "font-medium text-ink-muted hover:text-ink",
    );

  const menuRowClass = (active: boolean) =>
    cn(
      "flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-base font-semibold transition-colors",
      active
        ? "bg-brand-green-soft text-brand-green"
        : "text-ink hover:bg-neutral-100",
    );

  const accountPanel =
    user && accountOpen ? (
      <div
        id="mobile-account-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu akun"
        style={{ top: `${topOffset}px` }}
        className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-[25] flex flex-col overflow-y-auto bg-surface md:hidden"
      >
        <div className="space-y-4 px-4 py-5">
          <div
            data-slot="card"
            className="rounded-xl border border-neutral-200 bg-card p-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-base font-bold text-ink">
                {user.name}
              </p>
              <Badge variant="secondary" className="capitalize">
                {user.role}
              </Badge>
            </div>
            <p className="mt-1 truncate text-xs text-ink-muted">{user.email}</p>
          </div>

          <nav
            aria-label="Menu akun seluler"
            className="space-y-1 rounded-xl border border-neutral-200 bg-card p-2 shadow-xs"
          >
            <a
              ref={firstMenuItemRef}
              href="/orders"
              aria-current={pathname.startsWith("/orders") ? "page" : undefined}
              onClick={() => setAccountOpen(false)}
              className={menuRowClass(pathname.startsWith("/orders"))}
            >
              <span className="inline-flex items-center gap-3">
                <ReceiptText className="size-5" aria-hidden="true" />
                <span>Pesanan</span>
              </span>
            </a>

            {user.role === "admin" ? (
              <a
                href="/admin"
                aria-current={
                  pathname.startsWith("/admin") ? "page" : undefined
                }
                onClick={() => setAccountOpen(false)}
                className={menuRowClass(pathname.startsWith("/admin"))}
              >
                <span className="inline-flex items-center gap-3">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                  <span>Admin</span>
                </span>
                <Badge variant="greenSoft">Panel</Badge>
              </a>
            ) : null}

            <div className="py-1">
              <Separator />
            </div>

            <form method="post" action="/api/auth/logout">
              <button
                type="submit"
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-base font-semibold text-red-700 transition-colors hover:bg-red-50"
              >
                <LogOut className="size-5" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            </form>
          </nav>
        </div>
      </div>
    ) : null;

  return (
    <>
      <nav
        aria-label="Navigasi seluler"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(23,29,24,0.06)] backdrop-blur md:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-4">
          <li>
            <a
              href="/"
              aria-current={!accountOpen && pathname === "/" ? "page" : undefined}
              onClick={(e) => {
                if (accountOpen && pathname === "/") e.preventDefault();
                setAccountOpen(false);
              }}
              className={dockItemClass(!accountOpen && pathname === "/")}
            >
              {!accountOpen && pathname === "/" ? (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-b-full bg-brand-green"
                />
              ) : null}
              <Home className="size-5" aria-hidden="true" />
              <span className="truncate">Beranda</span>
            </a>
          </li>

          <li>
            <a
              href="/products"
              aria-current={
                !accountOpen && pathname.startsWith("/products")
                  ? "page"
                  : undefined
              }
              onClick={(e) => {
                if (accountOpen && pathname === "/products") e.preventDefault();
                setAccountOpen(false);
              }}
              className={dockItemClass(
                !accountOpen && pathname.startsWith("/products"),
              )}
            >
              {!accountOpen && pathname.startsWith("/products") ? (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-b-full bg-brand-green"
                />
              ) : null}
              <Store className="size-5" aria-hidden="true" />
              <span className="truncate">Produk</span>
            </a>
          </li>

          <li>
            <a
              href="/cart"
              aria-current={
                !accountOpen && pathname === "/cart" ? "page" : undefined
              }
              onClick={(e) => {
                if (accountOpen && pathname === "/cart") e.preventDefault();
                setAccountOpen(false);
              }}
              className={dockItemClass(!accountOpen && pathname === "/cart")}
            >
              {!accountOpen && pathname === "/cart" ? (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-b-full bg-brand-green"
                />
              ) : null}
              <span className="relative inline-flex items-center justify-center">
                <ShoppingCart className="size-5" aria-hidden="true" />
                {cartBadge > 0 ? (
                  <span
                    aria-label={`${cartBadge} barang di keranjang`}
                    className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-yellow px-1 text-[10px] font-bold leading-none text-ink ring-2 ring-white tabular-nums"
                  >
                    {cartBadge > 99 ? "99+" : cartBadge}
                  </span>
                ) : null}
              </span>
              <span className="truncate">Keranjang</span>
            </a>
          </li>

          <li>
            {user ? (
              <button
                ref={triggerRef}
                type="button"
                aria-expanded={accountOpen}
                aria-controls="mobile-account-menu"
                onClick={() => setAccountOpen(true)}
                className={dockItemClass(accountActive)}
              >
                {accountActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-b-full bg-brand-green"
                  />
                ) : null}
                <User className="size-5" aria-hidden="true" />
                <span className="truncate">Akun</span>
              </button>
            ) : (
              <a
                href="/login"
                aria-current={pathname === "/login" ? "page" : undefined}
                className={dockItemClass(pathname === "/login")}
              >
                {pathname === "/login" ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-b-full bg-brand-green"
                  />
                ) : null}
                <User className="size-5" aria-hidden="true" />
                <span className="truncate">Akun</span>
              </a>
            )}
          </li>
        </ul>
      </nav>

      {accountPanel && typeof document !== "undefined"
        ? createPortal(accountPanel, document.body)
        : null}
    </>
  );
}
