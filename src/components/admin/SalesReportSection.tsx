import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import Alert from "../ui/Alert";
import { Button } from "../ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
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
      <Card className="p-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-end">
            <div className="w-full space-y-1 sm:w-auto">
              <Label htmlFor="report-from" className="text-xs text-ink-muted">
                Dari Tanggal (UTC)
              </Label>
              <Input
                id="report-from"
                type="date"
                value={fromInput}
                onChange={(e) => setFromInput(e.target.value)}
                className="w-full sm:w-auto"
              />
            </div>

            <div className="w-full space-y-1 sm:w-auto">
              <Label htmlFor="report-to" className="text-xs text-ink-muted">
                Sampai Tanggal (UTC)
              </Label>
              <Input
                id="report-to"
                type="date"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                className="w-full sm:w-auto"
              />
            </div>

            <Button
              type="submit"
              disabled={isFetching}
              className="w-full sm:w-auto"
            >
              {isFetching ? "Memuat…" : "Terapkan"}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-ink-muted">Preset cepat:</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handlePreset(7)}
            >
              7 Hari Terakhir
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handlePreset(30)}
            >
              30 Hari Terakhir
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handlePreset(null)}
            >
              Semua Waktu
            </Button>
          </div>
        </form>
      </Card>

      {errorMessage ? (
        <Alert
          variant="error"
          className="flex flex-wrap items-center justify-between gap-4"
        >
          <span>{errorMessage}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            className="shrink-0 border-red-300 bg-white text-red-700 hover:bg-red-50 hover:text-red-800"
          >
            Coba Lagi
          </Button>
        </Alert>
      ) : null}

      {isPending && !report ? (
        <div aria-busy="true" className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-xl border border-neutral-200 bg-neutral-100"
            />
          ))}
        </div>
      ) : report ? (
        <>
          <section
            aria-label="Ringkasan KPI Penjualan"
            className="grid gap-4 sm:grid-cols-3"
          >
            <Card className="border-brand-green-border bg-brand-green-soft/60 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-green">
                Total Pendapatan (Lunas)
              </p>
              <p className="mt-2 text-2xl font-extrabold text-ink tabular-nums">
                {formatIdr(report.totalRevenue)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Setelah diskon voucher, hanya pesanan berstatus lunas.
              </p>
            </Card>

            <Card className="border-brand-yellow-border bg-brand-yellow-soft p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">
                Total Pesanan Lunas
              </p>
              <p className="mt-2 text-2xl font-extrabold text-ink tabular-nums">
                {report.totalPaidOrders.toLocaleString("id-ID")}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Difilter berdasarkan tanggal pembayaran.
              </p>
            </Card>

            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Periode Aktif
              </p>
              <p className="mt-2 text-sm font-bold text-ink">
                {report.period.from || report.period.to
                  ? `${report.period.from ? formatDate(report.period.from) : "Awal"} - ${report.period.to ? formatDate(report.period.to) : "Sekarang"}`
                  : "Semua Waktu"}
              </p>
            </Card>
          </section>

          <Card className="overflow-hidden">
            <CardHeader className="border-b border-brand-green-border/70 bg-brand-green-soft/50 px-4 py-3">
              <CardTitle className="text-sm font-bold text-ink">
                Top 5 Produk Terlaris
              </CardTitle>
              <CardDescription className="text-xs">
                Diurutkan berdasarkan kuantitas terjual; pendapatan produk
                dihitung sebelum diskon voucher.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-0">
              {report.topProducts.length === 0 ? (
                <p className="p-6 text-center text-sm text-ink-muted">
                  Belum ada penjualan berstatus lunas pada periode ini.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="px-4">#</TableHead>
                      <TableHead className="px-4">SKU</TableHead>
                      <TableHead className="px-4">Nama Produk</TableHead>
                      <TableHead className="px-4 text-right">
                        Qty Terjual
                      </TableHead>
                      <TableHead className="px-4 text-right">
                        Pendapatan Produk
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report.topProducts.map((item, idx) => (
                      <TableRow key={item.productId}>
                        <TableCell className="px-4 py-2.5 text-ink-muted tabular-nums">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="px-4 py-2.5 font-mono text-xs text-ink-muted">
                          {item.sku}
                        </TableCell>
                        <TableCell className="px-4 py-2.5 font-semibold text-ink">
                          {item.name}
                        </TableCell>
                        <TableCell className="px-4 py-2.5 text-right tabular-nums">
                          {item.quantitySold.toLocaleString("id-ID")}
                        </TableCell>
                        <TableCell className="px-4 py-2.5 text-right font-semibold text-ink tabular-nums">
                          {formatIdr(item.revenue)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
