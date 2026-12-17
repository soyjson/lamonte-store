import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "../ui/Alert";
import { StatusBadge } from "../ui/StatusBadge";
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
        `Stok ${res.data.sku}: ${res.data.previousStock} → ${res.data.stock} (${deltaLabel})`,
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

  const inputClass =
    "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm aria-[invalid=true]:border-red-500";

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="space-y-3 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex-1">
            <label htmlFor="admin-product-filter" className="sr-only">
              Filter produk stok
            </label>
            <input
              id="admin-product-filter"
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Cari produk berdasarkan nama, SKU, atau kategori…"
              className="w-full rounded border border-neutral-300 px-3 py-1.5 text-sm"
            />
          </div>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => void refetch()}
            className="rounded border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50 disabled:opacity-50"
          >
            {isFetching ? "Memperbarui…" : "Segarkan"}
          </button>
        </div>

        {listError ? (
          <Alert variant="error" className="flex items-center justify-between gap-3">
            <span>{listError}</span>
            <button
              type="button"
              onClick={() => void refetch()}
              className="shrink-0 rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700"
            >
              Coba Lagi
            </button>
          </Alert>
        ) : null}

        {isPending && !data ? (
          <div
            aria-busy="true"
            className="h-64 animate-pulse rounded border border-neutral-200 bg-neutral-100"
          />
        ) : filteredProducts.length === 0 ? (
          <div className="rounded border border-neutral-200 p-6 text-center text-sm text-neutral-600">
            Tidak ada produk yang cocok.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-brand-green-soft/50 text-xs text-ink-muted">
                  <th className="px-3 py-2.5 font-semibold">Produk</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Harga</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Stok</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredProducts.map((product) => {
                  const isSelected = selectedProduct?.id === product.id;
                  return (
                    <tr
                      key={product.id}
                      className={
                        isSelected
                          ? "bg-brand-yellow-soft"
                          : "hover:bg-neutral-50"
                      }
                    >
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-ink">
                          {product.name}
                        </p>
                        <p className="font-mono text-xs text-ink-muted">
                          {product.sku} · {product.category}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 text-right text-xs font-medium tabular-nums">
                        {formatIdr(product.basePrice)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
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
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedProductId(product.id)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                            isSelected
                              ? "border-brand-green bg-brand-green text-white"
                              : "border-neutral-300 bg-white text-ink hover:border-brand-green hover:text-brand-green"
                          }`}
                        >
                          {isSelected ? "Dipilih" : "Pilih"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <aside className="space-y-6 lg:col-span-5">
        <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5 shadow-xs">
          <div>
            <h2 className="text-base font-semibold text-neutral-900">
              Form Penyesuaian Stok
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              Gunakan angka positif (+) untuk restock atau negatif (-) untuk
              pengurangan stok.
            </p>
          </div>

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
            <div>
              <label htmlFor="stock-delta" className="mb-1 block text-sm font-medium">
                Perubahan Stok (Delta)
              </label>
              <input
                id="stock-delta"
                type="number"
                step={1}
                placeholder="Contoh: 25 atau -5"
                aria-invalid={!!errors.delta}
                aria-describedby={errors.delta ? "stock-delta-error" : undefined}
                className={`${inputClass} tabular-nums`}
                {...register("delta", {
                  setValueAs: (v: string) =>
                    v === "" ? Number.NaN : Number(v),
                })}
              />
              {errors.delta ? (
                <p id="stock-delta-error" className="mt-1 text-xs text-red-600">
                  {errors.delta.message}
                </p>
              ) : projectedStock !== null ? (
                <p
                  className={`mt-1 text-xs tabular-nums ${
                    projectedStock < 0 ? "text-red-600" : "text-neutral-500"
                  }`}
                >
                  Proyeksi stok akhir: <strong>{projectedStock}</strong>
                  {projectedStock < 0
                    ? " (akan ditolak backend karena < 0)"
                    : ""}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="stock-reason" className="mb-1 block text-sm font-medium">
                Alasan Penyesuaian
              </label>
              <textarea
                id="stock-reason"
                rows={3}
                placeholder="Contoh: Restock dari supplier batch Desember"
                aria-invalid={!!errors.reason}
                aria-describedby={
                  errors.reason ? "stock-reason-error" : undefined
                }
                className={inputClass}
                {...register("reason")}
              />
              {errors.reason ? (
                <p id="stock-reason-error" className="mt-1 text-xs text-red-600">
                  {errors.reason.message}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={!selectedProduct || isSubmitting || mutation.isPending}
              className="w-full rounded-xl bg-brand-green px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-green-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting || mutation.isPending
                ? "Menyimpan Perubahan…"
                : "Simpan Penyesuaian Stok"}
            </button>
          </form>
        </div>

        {selectedProduct ? (
          <ProductPriceForm key={selectedProduct.id} product={selectedProduct} />
        ) : null}
      </aside>
    </div>
  );
}
