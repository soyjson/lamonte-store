import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import Alert from "../ui/Alert";
import { ApiError } from "../../lib/api";
import { salesReportQueryOptions } from "../../lib/admin-query";
import {
  salesReportFilterSchema,
  toSalesReportQuery,
} from "../../lib/admin-schemas";
import { formatDate, formatIdr } from "../../lib/format";
import { toast } from "../../stores/toast";
import type { SalesReportQuery, SalesReportResponse } from "../../types/api";

function formatDateInputUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getPresetRange(days: number): { from: string; to: string } {
  const now = new Date();
  const start = new Date(now.getTime() - (days - 1) * 86_400_000);
  return { from: formatDateInputUtc(start), to: formatDateInputUtc(now) };
}

interface SalesReportSectionProps {
  initialReport: SalesReportResponse | null;
  initialError: string | null;
}

export default function SalesReportSection({
  initialReport,
  initialError,
}: SalesReportSectionProps) {
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState<SalesReportQuery>({});

  const isDefaultQuery = !appliedQuery.from && !appliedQuery.to;

  const { data, isPending, isFetching, error, refetch } = useQuery({
    ...salesReportQueryOptions(appliedQuery),
    initialData: isDefaultQuery && initialReport ? initialReport : undefined,
  });

  function applyDates(from: string, to: string) {
    const parsed = salesReportFilterSchema.safeParse({ from, to });
    if (!parsed.success) {
      const msg =
        parsed.error.issues[0]?.message ?? "Rentang tanggal tidak valid.";
      toast.error(msg);
      return;
    }
    setAppliedQuery(toSalesReportQuery(parsed.data));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    applyDates(fromInput, toInput);
  }

  function handlePreset(days: number | null) {
    if (days === null) {
      setFromInput("");
      setToInput("");
      setAppliedQuery({});
      return;
    }
    const range = getPresetRange(days);
    setFromInput(range.from);
    setToInput(range.to);
    applyDates(range.from, range.to);
  }

  const report = data?.data ?? null;
  const errorMessage =
    error instanceof ApiError
      ? error.message || `Gagal memuat laporan penjualan (${error.status}).`
      : error
        ? "Gagal memuat laporan penjualan."
        : isDefaultQuery && !report && initialError
          ? initialError
          : null;

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-xs"
      >
        <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-end">
          <div className="w-full sm:w-auto">
            <label
              htmlFor="report-from"
              className="mb-1 block text-xs font-medium text-neutral-700"
            >
              Dari Tanggal (UTC)
            </label>
            <input
              id="report-from"
              type="date"
              value={fromInput}
              onChange={(e) => setFromInput(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm sm:w-auto sm:py-1.5"
            />
          </div>

          <div className="w-full sm:w-auto">
            <label
              htmlFor="report-to"
              className="mb-1 block text-xs font-medium text-neutral-700"
            >
              Sampai Tanggal (UTC)
            </label>
            <input
              id="report-to"
              type="date"
              value={toInput}
              onChange={(e) => setToInput(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm sm:w-auto sm:py-1.5"
            />
          </div>

          <button
            type="submit"
            disabled={isFetching}
            className="w-full rounded-lg bg-brand-green px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-green-dark disabled:opacity-50 sm:w-auto sm:py-1.5"
          >
            {isFetching ? "Memuat…" : "Terapkan"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-neutral-500">Preset cepat:</span>
          <button
            type="button"
            onClick={() => handlePreset(7)}
            className="rounded border border-neutral-300 bg-white px-2.5 py-1 font-medium hover:bg-neutral-100"
          >
            7 Hari Terakhir
          </button>
          <button
            type="button"
            onClick={() => handlePreset(30)}
            className="rounded border border-neutral-300 bg-white px-2.5 py-1 font-medium hover:bg-neutral-100"
          >
            30 Hari Terakhir
          </button>
          <button
            type="button"
            onClick={() => handlePreset(null)}
            className="rounded border border-neutral-300 bg-white px-2.5 py-1 font-medium hover:bg-neutral-100"
          >
            Semua Waktu
          </button>
        </div>
      </form>

      {errorMessage ? (
        <Alert variant="error" className="flex items-center justify-between gap-4">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="shrink-0 rounded border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-700"
          >
            Coba Lagi
          </button>
        </Alert>
      ) : null}

      {isPending && !report ? (
        <div aria-busy="true" className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded border border-neutral-200 bg-neutral-100"
            />
          ))}
        </div>
      ) : report ? (
        <>
          <section
            aria-label="Ringkasan KPI Penjualan"
            className="grid gap-4 sm:grid-cols-3"
          >
            <div className="rounded-xl border border-brand-green-border bg-brand-green-soft/60 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-green">
                Total Pendapatan (Lunas)
              </p>
              <p className="mt-2 text-2xl font-extrabold text-ink tabular-nums">
                {formatIdr(report.totalRevenue)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Setelah diskon voucher, hanya pesanan berstatus lunas.
              </p>
            </div>

            <div className="rounded-xl border border-brand-yellow-border bg-brand-yellow-soft p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">
                Total Pesanan Lunas
              </p>
              <p className="mt-2 text-2xl font-extrabold text-ink tabular-nums">
                {report.totalPaidOrders.toLocaleString("id-ID")}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Difilter berdasarkan tanggal pembayaran.
              </p>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Periode Aktif
              </p>
              <p className="mt-2 text-sm font-bold text-ink">
                {report.period.from || report.period.to
                  ? `${report.period.from ? formatDate(report.period.from) : "Awal"} - ${report.period.to ? formatDate(report.period.to) : "Sekarang"}`
                  : "Semua Waktu"}
              </p>
            </div>
          </section>

          <section className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
            <div className="border-b border-brand-green-border/70 bg-brand-green-soft/50 px-4 py-3">
              <h2 className="text-sm font-bold text-ink">
                Top 5 Produk Terlaris
              </h2>
              <p className="text-xs text-ink-muted">
                Diurutkan berdasarkan kuantitas terjual; pendapatan produk
                dihitung sebelum diskon voucher.
              </p>
            </div>

            {report.topProducts.length === 0 ? (
              <p className="p-6 text-center text-sm text-neutral-500">
                Belum ada penjualan berstatus lunas pada periode ini.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-xs text-neutral-500">
                    <th className="px-4 py-2 font-medium">#</th>
                    <th className="px-4 py-2 font-medium">SKU</th>
                    <th className="px-4 py-2 font-medium">Nama Produk</th>
                    <th className="px-4 py-2 text-right font-medium">
                      Qty Terjual
                    </th>
                    <th className="px-4 py-2 text-right font-medium">
                      Pendapatan Produk
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {report.topProducts.map((item, idx) => (
                    <tr key={item.productId}>
                      <td className="px-4 py-2.5 text-neutral-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-neutral-600">
                        {item.sku}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-neutral-900">
                        {item.name}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {item.quantitySold.toLocaleString("id-ID")}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium tabular-nums">
                        {formatIdr(item.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
