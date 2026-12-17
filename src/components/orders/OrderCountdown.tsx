import { useEffect, useState } from "react";
import type { ISODateString } from "../../types/api";
import { formatDateTime } from "../../lib/format";

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

interface OrderCountdownProps {
  expiresAt: ISODateString;
}

/** Hitung mundur batas pembayaran berbasis deadline (aman terhadap throttle tab & SSR). */
export default function OrderCountdown({ expiresAt }: OrderCountdownProps) {
  const deadline = new Date(expiresAt).getTime();
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  useEffect(() => {
    if (Number.isNaN(deadline)) return;
    const update = () => {
      setRemainingMs(Math.max(0, deadline - Date.now()));
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  if (Number.isNaN(deadline)) return null;

  const isExpired = remainingMs !== null && remainingMs <= 0;

  return (
    <div
      className={`rounded border p-3 text-sm ${
        isExpired
          ? "border-neutral-200 bg-neutral-50 text-neutral-700"
          : "border-amber-200 bg-amber-50 text-amber-800"
      }`}
    >
      {isExpired ? (
        <p className="font-medium">
          Batas waktu pembayaran telah berakhir ({formatDateTime(expiresAt)}).
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            Selesaikan pembayaran sebelum{" "}
            <strong>{formatDateTime(expiresAt)}</strong>
          </span>
          {remainingMs !== null ? (
            <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums">
              Sisa {formatDuration(remainingMs)}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}
