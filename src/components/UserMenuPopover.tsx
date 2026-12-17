import { useEffect, useId, useRef, useState } from "react";
import type { AuthUser } from "../types/api";

interface UserMenuPopoverProps {
  user: AuthUser;
  pathname: string;
}

export default function UserMenuPopover({
  user,
  pathname,
}: UserMenuPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const itemClass = (active: boolean) =>
    `flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      active
        ? "bg-brand-green-soft font-semibold text-brand-green"
        : "text-ink hover:bg-neutral-100"
    }`;

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-sm font-semibold text-ink shadow-2xs transition-colors hover:border-brand-green hover:bg-brand-green-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green/40 cursor-pointer"
      >
        <span className="max-w-36 truncate">{user.name}</span>
        <span
          aria-hidden="true"
          className="flex flex-col items-center justify-center gap-1 text-neutral-700"
        >
          <span className="block h-0.5 w-4 rounded-full bg-current" />
          <span className="block h-0.5 w-4 rounded-full bg-current" />
          <span className="block h-0.5 w-4 rounded-full bg-current" />
        </span>
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Menu akun"
          className="absolute right-0 top-full z-40 mt-2 w-60 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg"
        >
          <div className="border-b border-neutral-100 px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-bold text-ink">{user.name}</p>
              <span className="shrink-0 rounded-full bg-brand-yellow-tint px-2 py-0.5 text-[11px] font-semibold text-amber-900 capitalize">
                {user.role}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-ink-muted">
              {user.email}
            </p>
          </div>

          <div className="space-y-0.5 py-1">
            <a
              href="/orders"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={itemClass(pathname.startsWith("/orders"))}
            >
              <span>Pesanan</span>
            </a>

            {user.role === "admin" ? (
              <a
                href="/admin"
                role="menuitem"
                onClick={() => setOpen(false)}
                className={itemClass(pathname.startsWith("/admin"))}
              >
                <span>Admin</span>
                <span className="rounded-full bg-brand-green-soft px-2 py-0.5 text-[11px] font-semibold text-brand-green">
                  Panel
                </span>
              </a>
            ) : null}
          </div>

          <div className="border-t border-neutral-100 pt-1">
            <form method="post" action="/api/auth/logout">
              <button
                type="submit"
                role="menuitem"
                className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
