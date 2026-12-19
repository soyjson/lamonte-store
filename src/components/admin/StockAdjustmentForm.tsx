import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RefreshCw } from "lucide-react";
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
import { StatusBadge } from "../ui/StatusBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Textarea } from "../ui/textarea";
import ProductPriceForm from "./ProductPriceForm";
import { ApiError } from "../../lib/api";
import {
  adjustProductStock,
  adminKeys,
  adminProductsQueryOptions,
} from "../../lib/admin-query";
import {
  stockAdjustmentSchema,
  type StockAdjustmentFormValues,
} from "../../lib/admin-schemas";
import { formatIdr } from "../../lib/format";
import { productKeys } from "../../lib/products-query";
import { toast } from "../../stores/toast";
import type { ProductListResponse } from "../../types/api";

const STOCK_FIELDS = ["delta", "reason"] as const;

interface StockAdjustmentFormProps {
  initialProducts: ProductListResponse | null;
  initialError: string | null;
}

export default function StockAdjustmentForm({
  initialProducts,
  initialError,
}: StockAdjustmentFormProps) {
  const queryClient = useQueryClient();
  const [filterText, setFilterText] = useState("");
  const [selectedProductId, setSelectedProductId] = useState<number | null>(
    () => initialProducts?.data[0]?.id ?? null,
  );

  const { data, isPending, isFetching, error, refetch } = useQuery({
    ...adminProductsQueryOptions(),
    initialData: initialProducts ?? undefined,
  });

  const products = data?.data ?? [];
  const activeProductId =
    selectedProductId !== null &&
    products.some((p) => p.id === selectedProductId)
      ? selectedProductId
      : (products[0]?.id ?? null);
  const selectedProduct =
    products.find((p) => p.id === activeProductId) ?? null;

  const filteredProducts = filterText.trim()
    ? products.filter((p) => {
        const q = filterText.trim().toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      })
    : products;

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StockAdjustmentFormValues>({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: {
      delta: 1,
      reason: "",
    },
  });

  const watchedDelta = useWatch({ control, name: "delta" });
  const projectedStock =
    selectedProduct && Number.isFinite(watchedDelta)
      ? selectedProduct.stock + Math.trunc(watchedDelta)
      : null;

  const mutation = useMutation({
    mutationFn: ({
      productId,
      payload,
    }: {
      productId: number;
      payload: StockAdjustmentFormValues;
    }) => adjustProductStock(productId, payload),
    onSuccess: (res) => {
      const deltaLabel =
        res.data.delta > 0 ? `+${res.data.delta}` : String(res.data.delta);
      toast.success(
        `Stok ${res.data.sku} berubah dari ${res.data.previousStock} menjadi ${res.data.stock} (${deltaLabel})`,
        { title: "Stok berhasil diperbarui" },
      );
      reset({ delta: 1, reason: "" });
      void queryClient.invalidateQueries({ queryKey: adminKeys.products() });
      void queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });

  async function onSubmit(values: StockAdjustmentFormValues) {
    if (!selectedProduct) {
      toast.error("Pilih produk terlebih dahulu.");
      return;
    }

    try {
      await mutation.mutateAsync({
        productId: selectedProduct.id,
        payload: values,
      });
    } catch (e) {
      if (!(e instanceof ApiError)) {
        toast.error("Terjadi kesalahan tak terduga saat memperbarui stok.");
        return;
      }
      if (e.status === 401) return;

      if (e.status === 400) {
        let mapped = false;
        for (const field of STOCK_FIELDS) {
          const msg = e.body.details?.fieldErrors[field]?.[0];
          if (msg) {
            setError(field, { type: "server", message: msg });
            mapped = true;
          }
        }
        toast.error(
          mapped
            ? "Periksa kembali kolom penyesuaian stok."
            : e.body.error || "Payload penyesuaian stok tidak valid.",
        );
        return;
      }

      if (e.status === 409) {
        toast.error(
          e.body.error ||
            "Stok tidak mencukupi untuk pengurangan ini (stok akhir tidak boleh negatif).",
          { title: "Penyesuaian stok ditolak" },
        );
        return;
      }

      toast.error(e.body.error || `Gagal memperbarui stok (${e.status}).`);
    }
  }

  const listError =
    error instanceof ApiError
      ? error.message || `Gagal memuat daftar produk (${error.status}).`
      : error
        ? "Gagal memuat daftar produk."
        : !data && initialError
          ? initialError
          : null;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="space-y-3 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <Label htmlFor="admin-product-filter" className="sr-only">
              Filter produk stok
            </Label>
            <Input
              id="admin-product-filter"
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Cari produk berdasarkan nama, SKU, atau kategori…"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="default"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            <RefreshCw
              className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{isFetching ? "Memperbarui…" : "Segarkan"}</span>
          </Button>
        </div>

        {listError ? (
          <Alert
            variant="error"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <span>{listError}</span>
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

        {isPending && !data ? (
          <div
            aria-busy="true"
            className="h-64 animate-pulse rounded-xl border border-neutral-200 bg-neutral-100"
          />
        ) : filteredProducts.length === 0 ? (
          <Card className="p-6 text-center text-sm text-ink-muted">
            Tidak ada produk yang cocok.
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-brand-green-soft/50 hover:bg-brand-green-soft/50">
                  <TableHead>Produk</TableHead>
                  <TableHead className="text-right">Harga</TableHead>
                  <TableHead className="text-right">Stok</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => {
                  const isSelected = selectedProduct?.id === product.id;
                  return (
                    <TableRow
                      key={product.id}
                      data-state={isSelected ? "selected" : undefined}
                    >
                      <TableCell>
                        <p className="font-semibold text-ink">{product.name}</p>
                        <p className="font-mono text-xs text-ink-muted">
                          {product.sku} · {product.category}
                        </p>
                      </TableCell>
                      <TableCell className="text-right text-xs font-medium tabular-nums">
                        {formatIdr(product.basePrice)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <StatusBadge
                          label={String(product.stock)}
                          tone={
                            product.stock === 0
                              ? "red"
                              : product.stock < product.minOrderQty
                                ? "amber"
                                : "green"
                          }
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant={isSelected ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedProductId(product.id)}
                        >
                          {isSelected ? "Dipilih" : "Pilih"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        )}
      </section>

      <aside className="space-y-6 lg:col-span-5">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Form Penyesuaian Stok</CardTitle>
            <CardDescription className="text-xs">
              Gunakan angka positif (+) untuk restock atau negatif (-) untuk
              pengurangan stok.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {selectedProduct ? (
              <div className="rounded-lg border border-brand-yellow-border bg-brand-yellow-soft p-3 text-sm">
                <p className="font-semibold text-ink">{selectedProduct.name}</p>
                <p className="font-mono text-xs text-ink-muted">
                  {selectedProduct.sku} · Stok saat ini:{" "}
                  <strong className="text-brand-green tabular-nums">
                    {selectedProduct.stock}
                  </strong>
                </p>
              </div>
            ) : (
              <Alert variant="info">
                Belum ada produk tersedia untuk disesuaikan stoknya.
              </Alert>
            )}

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="stock-delta">Perubahan Stok (Delta)</Label>
                <Input
                  id="stock-delta"
                  type="number"
                  step={1}
                  placeholder="Contoh: 25 atau -5"
                  aria-invalid={!!errors.delta}
                  aria-describedby={
                    errors.delta ? "stock-delta-error" : undefined
                  }
                  className="tabular-nums"
                  {...register("delta", {
                    setValueAs: (v: string) =>
                      v === "" ? Number.NaN : Number(v),
                  })}
                />
                {errors.delta ? (
                  <p
                    id="stock-delta-error"
                    className="text-xs font-medium text-red-600"
                  >
                    {errors.delta.message}
                  </p>
                ) : projectedStock !== null ? (
                  <p
                    className={`text-xs tabular-nums ${
                      projectedStock < 0
                        ? "font-medium text-red-600"
                        : "text-ink-muted"
                    }`}
                  >
                    Proyeksi stok akhir: <strong>{projectedStock}</strong>
                    {projectedStock < 0
                      ? " (akan ditolak backend karena < 0)"
                      : ""}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="stock-reason">Alasan Penyesuaian</Label>
                <Textarea
                  id="stock-reason"
                  rows={3}
                  placeholder="Contoh: Restock dari supplier batch Desember"
                  aria-invalid={!!errors.reason}
                  aria-describedby={
                    errors.reason ? "stock-reason-error" : undefined
                  }
                  {...register("reason")}
                />
                {errors.reason ? (
                  <p
                    id="stock-reason-error"
                    className="text-xs font-medium text-red-600"
                  >
                    {errors.reason.message}
                  </p>
                ) : null}
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={
                  !selectedProduct || isSubmitting || mutation.isPending
                }
                className="w-full"
              >
                {isSubmitting || mutation.isPending
                  ? "Menyimpan Perubahan…"
                  : "Simpan Penyesuaian Stok"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {selectedProduct ? (
          <ProductPriceForm
            key={selectedProduct.id}
            product={selectedProduct}
          />
        ) : null}
      </aside>
    </div>
  );
}
