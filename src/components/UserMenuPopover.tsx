import { useEffect, useState } from "react";
import { LogOut, Menu, ReceiptText, ShieldCheck } from "lucide-react";
import type { AuthUser } from "../types/api";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Separator } from "./ui/separator";
import { cn } from "../lib/utils";

interface UserMenuPopoverProps {
  user: AuthUser;
  pathname: string;
}

export default function UserMenuPopover({
  user,
  pathname,
}: UserMenuPopoverProps) {
  const [open, setOpen] = useState(false);

  // Kunci auto-hide header selama popover akun terbuka agar tidak menghilang saat digunakan.
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (open) {
      document.documentElement.dataset.headerLocked = "true";
    } else {
      delete document.documentElement.dataset.headerLocked;
    }
    return () => {
      delete document.documentElement.dataset.headerLocked;
    };
  }, [open]);

  const itemClass = (active: boolean) =>
    cn(
      "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
      active
        ? "bg-brand-green-soft font-semibold text-brand-green"
        : "text-ink hover:bg-neutral-100",
    );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-haspopup="menu"
          className="h-10 gap-1.5 rounded-xl border-neutral-200 px-2.5 text-sm font-semibold text-ink hover:border-brand-green hover:bg-brand-green-soft/40 hover:text-ink sm:gap-2.5 sm:px-3.5"
        >
          <span className="max-w-16 truncate sm:max-w-36">{user.name}</span>
          <Menu className="size-4 text-neutral-700" aria-hidden="true" />
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" sideOffset={8} className="w-64 p-1.5">
        <div role="menu" aria-label="Menu akun" className="space-y-1">
          <div className="px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-bold text-ink">{user.name}</p>
              <Badge variant="secondary" className="capitalize">
                {user.role}
              </Badge>
            </div>
            <p className="mt-0.5 truncate text-xs text-ink-muted">
              {user.email}
            </p>
          </div>

          <Separator />

          <div className="space-y-0.5 py-0.5">
            <a
              href="/orders"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={itemClass(pathname.startsWith("/orders"))}
            >
              <span className="inline-flex items-center gap-2">
                <ReceiptText className="size-4" aria-hidden="true" />
                <span>Pesanan</span>
              </span>
            </a>

            {user.role === "admin" ? (
              <a
                href="/admin"
                role="menuitem"
                onClick={() => setOpen(false)}
                className={itemClass(pathname.startsWith("/admin"))}
              >
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  <span>Admin</span>
                </span>
                <Badge variant="greenSoft" className="px-2 text-[11px]">
                  Panel
                </Badge>
              </a>
            ) : null}
          </div>

          <Separator />

          <form method="post" action="/api/auth/logout">
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </form>
        </div>
      </PopoverContent>
    </Popover>
  );
}
