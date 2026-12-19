import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import Alert from "../ui/Alert";
import { Badge } from "../ui/badge";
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
    <Alert variant={isExpired ? "info" : "warning"}>
      {isExpired ? (
        <div className="flex items-center gap-2">
          <Clock className="size-4 shrink-0" aria-hidden="true" />
          <p className="font-medium">
            Batas waktu pembayaran telah berakhir ({formatDateTime(expiresAt)}).
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Clock className="size-4 shrink-0" aria-hidden="true" />
            <span>
              Selesaikan pembayaran sebelum{" "}
              <strong>{formatDateTime(expiresAt)}</strong>
            </span>
          </span>
          {remainingMs !== null ? (
            <Badge variant="yellow" className="font-mono tabular-nums">
              Sisa {formatDuration(remainingMs)}
            </Badge>
          ) : null}
        </div>
      )}
    </Alert>
  );
}
