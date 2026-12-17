import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "../../lib/api";
import { adminKeys, updateAdminProductPrice } from "../../lib/admin-query";
import {
  updateProductPriceSchema,
  type UpdateProductPriceFormValues,
} from "../../lib/admin-schemas";
import { formatIdr } from "../../lib/format";
import { productKeys } from "../../lib/products-query";
import { toast } from "../../stores/toast";
import type { Product } from "../../types/api";

interface ProductPriceFormProps {
  product: Product;
}

export default function ProductPriceForm({ product }: ProductPriceFormProps) {
  const queryClient = useQueryClient();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProductPriceFormValues>({
    resolver: zodResolver(updateProductPriceSchema),
    defaultValues: {
      basePrice: product.basePrice,
      tiers: product.tiers.map((t) => ({
        minQty: t.minQty,
        unitPrice: t.unitPrice,
      })),
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "tiers",
  });

  const mutation = useMutation({
    mutationFn: (payload: UpdateProductPriceFormValues) =>
      updateAdminProductPrice(product.id, payload),
    onSuccess: (res) => {
      toast.success(
        `Harga ${res.data.sku} diperbarui menjadi ${formatIdr(res.data.basePrice)} (${res.data.tiers.length} tier grosir).`,
        { title: "Harga diperbarui" },
      );
      void queryClient.invalidateQueries({ queryKey: adminKeys.products() });
      void queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });

  async function onSubmit(values: UpdateProductPriceFormValues) {
    try {
      await mutation.mutateAsync(values);
    } catch (e) {
      if (!(e instanceof ApiError)) {
        toast.error("Terjadi kesalahan tak terduga saat memperbarui harga.");
        return;
      }
      if (e.status === 401) return;
      if (e.status === 400) {
        const basePriceMsg = e.body.details?.fieldErrors.basePrice?.[0];
        if (basePriceMsg) {
          setError("basePrice", { type: "server", message: basePriceMsg });
          toast.error("Periksa kembali harga dasar yang diisi.");
          return;
        }
        const tiersMsg = e.body.details?.fieldErrors.tiers?.[0];
        toast.error(tiersMsg || e.body.error || "Data harga tidak valid.");
        return;
      }
      toast.error(e.body.error || `Gagal memperbarui harga (${e.status}).`);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm tabular-nums aria-[invalid=true]:border-red-500";
  const tiersRootError =
    errors.tiers?.message ?? errors.tiers?.root?.message ?? null;

  return (
    <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5 shadow-xs">
      <div>
        <h2 className="text-base font-semibold text-neutral-900">
          Perubahan Harga & Tier Grosir
        </h2>
        <p className="mt-0.5 text-xs text-neutral-500">
          Ubah harga dasar (IDR) dan daftar harga grosir untuk{" "}
          <strong>{product.sku}</strong>.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="edit-base-price"
            className="mb-1 block text-sm font-medium"
          >
            Harga Dasar (IDR)
          </label>
          <input
            id="edit-base-price"
            type="number"
            min={1}
            step={1}
            aria-invalid={!!errors.basePrice}
            aria-describedby={
              errors.basePrice ? "edit-base-price-error" : undefined
            }
            className={inputClass}
            {...register("basePrice", {
              setValueAs: (v: string) => (v === "" ? Number.NaN : Number(v)),
            })}
          />
          {errors.basePrice ? (
            <p id="edit-base-price-error" className="mt-1 text-xs text-red-600">
              {errors.basePrice.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">
              Tier Harga Grosir{" "}
              <span className="font-normal text-neutral-500">(opsional)</span>
            </span>
            <button
              type="button"
              onClick={() => {
                const lastMin =
                  fields.length > 0 ? (fields[fields.length - 1]?.minQty ?? 5) : 0;
                append({
                  minQty: Math.max(2, lastMin + 5),
                  unitPrice: Math.max(1, product.basePrice - 5000),
                });
              }}
              className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium hover:bg-neutral-50"
            >
              + Tambah Tier
            </button>
          </div>

          {tiersRootError ? (
            <p role="alert" className="text-xs text-red-600">
              {tiersRootError}
            </p>
          ) : null}

          {fields.length === 0 ? (
            <p className="text-xs text-neutral-500">
              Belum ada tier grosir. Klik "+ Tambah Tier" jika ingin memberi
              harga bertingkat.
            </p>
          ) : (
            <div className="space-y-2">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid grid-cols-2 items-start gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3 sm:grid-cols-12"
                >
                  <div className="col-span-1 sm:col-span-4">
                    <label
                      htmlFor={`price-tier-min-${index}`}
                      className="mb-1 block text-xs text-neutral-600"
                    >
                      Min Qty
                    </label>
                    <input
                      id={`price-tier-min-${index}`}
                      type="number"
                      min={2}
                      step={1}
                      aria-invalid={!!errors.tiers?.[index]?.minQty}
                      className={inputClass}
                      {...register(`tiers.${index}.minQty`, {
                        setValueAs: (v: string) =>
                          v === "" ? Number.NaN : Number(v),
                      })}
                    />
                    {errors.tiers?.[index]?.minQty ? (
                      <p className="mt-1 text-[11px] text-red-600">
                        {errors.tiers[index].minQty?.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="col-span-1 sm:col-span-6">
                    <label
                      htmlFor={`price-tier-unit-${index}`}
                      className="mb-1 block text-xs text-neutral-600"
                    >
                      Harga Satuan (IDR)
                    </label>
                    <input
                      id={`price-tier-unit-${index}`}
                      type="number"
                      min={1}
                      step={1}
                      aria-invalid={!!errors.tiers?.[index]?.unitPrice}
                      className={inputClass}
                      {...register(`tiers.${index}.unitPrice`, {
                        setValueAs: (v: string) =>
                          v === "" ? Number.NaN : Number(v),
                      })}
                    />
                    {errors.tiers?.[index]?.unitPrice ? (
                      <p className="mt-1 text-[11px] text-red-600">
                        {errors.tiers[index].unitPrice?.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="col-span-2 flex justify-end pt-1 sm:col-span-2 sm:pt-6">
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting || mutation.isPending}
          className="w-full rounded-xl border border-brand-green bg-white px-4 py-2.5 text-sm font-semibold text-brand-green transition-colors hover:bg-brand-green hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting || mutation.isPending
            ? "Menyimpan Harga…"
            : "Simpan Perubahan Harga"}
        </button>
      </form>
    </div>
  );
}
