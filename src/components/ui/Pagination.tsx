import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (nextPage: number) => void;
  disabled?: boolean;
}

export default function Pagination({
  page,
  totalPages,
  total,
  onPageChange,
  disabled = false,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const canPrev = page > 1 && !disabled;
  const canNext = page < totalPages && !disabled;

  return (
    <nav
      aria-label="Navigasi halaman"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4 text-sm"
    >
      <p className="text-ink-muted tabular-nums">
        Halaman <span className="font-semibold text-ink">{page}</span> dari{" "}
        <span className="font-semibold text-ink">{totalPages}</span> ({total}{" "}
        item)
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canPrev}
          onClick={() => onPageChange(page - 1)}
          className="min-h-10 sm:min-h-9"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span>Sebelumnya</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canNext}
          onClick={() => onPageChange(page + 1)}
          className="min-h-10 sm:min-h-9"
        >
          <span>Berikutnya</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
