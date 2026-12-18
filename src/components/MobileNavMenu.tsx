import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useStore } from "@nanostores/react";
import type { AuthUser } from "../types/api";
import {
  $cartHydrated,
  $cartTotalQuantity,
  hydrateCart,
} from "../stores/cart";

interface MobileNavMenuProps {
  pathname: string;
  user: AuthUser | null;
}

export default function MobileNavMenu({ pathname, user }: MobileNavMenuProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);

  const hydrated = useStore($cartHydrated);
  const totalQty = useStore($cartTotalQuantity);

  useEffect(() => {
    setMounted(true);
    hydrateCart();
  }, []);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerBtnRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function handleClose() {
    setOpen(false);
    triggerBtnRef.current?.focus();
  }

  const linkClass = (active: boolean) =>
    `flex min-h-12 items-center justify-between rounded-xl px-4 py-3 text-base font-bold transition-colors ${
      active
        ? "bg-brand-green-soft text-brand-green"
        : "text-ink hover:bg-neutral-100"
    }`;

  const overlay = open ? (
    <div
      id="mobile-fullscreen-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi seluler"
      className="fixed inset-0 z-50 flex min-h-[100dvh] flex-col bg-white md:hidden"
    >
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
        <a
          href="/"
          onClick={() => setOpen(false)}
          aria-label="Lamonte Beranda"
          className="flex items-center"
        >
          <img
            src="/lamonte-logo.jpeg"
            alt="Lamonte"
            width={350}
            height={92}
            className="h-8 w-auto object-contain"
            draggable={false}
          />
        </a>
        <button
          ref={closeBtnRef}
          type="button"
          aria-label="Tutup menu navigasi"
          onClick={handleClose}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-surface text-xl font-semibold text-ink hover:bg-neutral-100"
        >
          ×
        </button>
      </div>

      <nav
        aria-label="Daftar menu utama"
        className="flex-1 space-y-1.5 overflow-y-auto px-4 py-5"
      >
        <a
          href="/"
          onClick={() => setOpen(false)}
          className={linkClass(pathname === "/")}
        >
          <span>Beranda</span>
        </a>
        <a
          href="/products"
          onClick={() => setOpen(false)}
          className={linkClass(pathname.startsWith("/products"))}
        >
          <span>Semua Produk</span>
        </a>
        <a
          href="/products?isPackage=true"
          onClick={() => setOpen(false)}
          className={linkClass(false)}
        >
          <span>Paket Usaha</span>
          <span className="rounded-full bg-brand-yellow px-2.5 py-0.5 text-xs font-bold text-ink">
            Grosir
          </span>
        </a>
        <a
          href="/cart"
          onClick={() => setOpen(false)}
          className={linkClass(pathname === "/cart")}
        >
          <span>Keranjang</span>
          {hydrated && totalQty > 0 ? (
            <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-brand-yellow px-2 py-0.5 text-xs font-bold text-ink tabular-nums">
              {totalQty > 99 ? "99+" : totalQty}
            </span>
          ) : null}
        </a>

        {user ? (
          <>
            <div className="my-3 border-t border-neutral-200" />
            <a
              href="/orders"
              onClick={() => setOpen(false)}
              className={linkClass(pathname.startsWith("/orders"))}
            >
              <span>Pesanan Saya</span>
            </a>
            {user.role === "admin" ? (
              <a
                href="/admin"
                onClick={() => setOpen(false)}
                className={linkClass(pathname.startsWith("/admin"))}
              >
                <span>Panel Admin</span>
                <span className="rounded-full bg-brand-green-soft px-2.5 py-0.5 text-xs font-semibold text-brand-green">
                  Admin
                </span>
              </a>
            ) : null}
          </>
        ) : null}
      </nav>

      <div className="border-t border-neutral-200 bg-surface p-4">
        {user ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">
                  {user.name}
                </p>
                <p className="truncate text-xs text-ink-muted">{user.email}</p>
              </div>
              <span className="shrink-0 rounded-full bg-brand-yellow-tint px-2.5 py-0.5 text-xs font-semibold text-amber-900 capitalize">
                {user.role}
              </span>
            </div>
            <form method="post" action="/api/auth/logout">
              <button
                type="submit"
                className="w-full rounded-xl border border-red-300 bg-white px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50"
              >
                Keluar dari Akun
              </button>
            </form>
          </div>
        ) : (
          <a
            href="/login"
            onClick={() => setOpen(false)}
            className="block w-full rounded-xl bg-brand-green px-4 py-3 text-center text-sm font-semibold text-white hover:bg-brand-green-dark"
          >
            Masuk ke Akun Lamonte
          </a>
        )}
      </div>
    </div>
  ) : null;

  return (
    <div className="flex items-center gap-2 md:hidden">
      <a
        href="/cart"
        aria-label="Buka keranjang"
        className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-neutral-200 bg-surface px-3 text-xs font-semibold text-ink hover:border-brand-green"
      >
        <span>Keranjang</span>
        {hydrated && totalQty > 0 ? (
          <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand-yellow px-1.5 py-0.5 text-[11px] font-bold text-ink tabular-nums">
            {totalQty > 99 ? "99+" : totalQty}
          </span>
        ) : null}
      </a>

      <button
        ref={triggerBtnRef}
        type="button"
        aria-label="Buka menu navigasi"
        aria-expanded={open}
        aria-controls="mobile-fullscreen-menu"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 w-11 flex-col items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white text-ink hover:border-brand-green hover:bg-brand-green-soft/40"
      >
        <span className="block h-0.5 w-5 rounded-full bg-current" />
        <span className="block h-0.5 w-5 rounded-full bg-current" />
        <span className="block h-0.5 w-5 rounded-full bg-current" />
      </button>

      {mounted && overlay ? createPortal(overlay, document.body) : null}
    </div>
  );
}
