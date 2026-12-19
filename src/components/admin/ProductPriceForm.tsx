import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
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
import { Separator } from "../ui/separator";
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

  const tiersRootError =
    errors.tiers?.message ?? errors.tiers?.root?.message ?? null;

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-base">
          Perubahan Harga &amp; Tier Grosir
        </CardTitle>
        <CardDescription className="text-xs">
          Ubah harga dasar (IDR) dan daftar harga grosir untuk{" "}
          <strong className="font-mono text-ink">{product.sku}</strong>.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="edit-base-price">Harga Dasar (IDR)</Label>
            <Input
              id="edit-base-price"
              type="number"
              min={1}
              step={1}
              aria-invalid={!!errors.basePrice}
              aria-describedby={
                errors.basePrice ? "edit-base-price-error" : undefined
              }
              className="tabular-nums"
              {...register("basePrice", {
                setValueAs: (v: string) => (v === "" ? Number.NaN : Number(v)),
              })}
            />
            {errors.basePrice ? (
              <p
                id="edit-base-price-error"
                className="text-xs font-medium text-red-600"
              >
                {errors.basePrice.message}
              </p>
            ) : null}
          </div>

          <Separator />

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink">
                Tier Harga Grosir{" "}
                <span className="font-normal text-ink-muted">(opsional)</span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const lastMin =
                    fields.length > 0
                      ? (fields[fields.length - 1]?.minQty ?? 5)
                      : 0;
                  append({
                    minQty: Math.max(2, lastMin + 5),
                    unitPrice: Math.max(1, product.basePrice - 5000),
                  });
                }}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>Tambah Tier</span>
              </Button>
            </div>

            {tiersRootError ? (
              <p role="alert" className="text-xs font-medium text-red-600">
                {tiersRootError}
              </p>
            ) : null}

            {fields.length === 0 ? (
              <p className="text-xs text-ink-muted">
                Belum ada tier grosir. Klik Tambah Tier jika ingin memberi harga
                bertingkat.
              </p>
            ) : (
              <div className="space-y-2">
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="grid grid-cols-2 items-start gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3 sm:grid-cols-12"
                  >
                    <div className="col-span-1 space-y-1 sm:col-span-4">
                      <Label
                        htmlFor={`price-tier-min-${index}`}
                        className="text-xs text-ink-muted"
                      >
                        Min Qty
                      </Label>
                      <Input
                        id={`price-tier-min-${index}`}
                        type="number"
                        min={2}
                        step={1}
                        aria-invalid={!!errors.tiers?.[index]?.minQty}
                        className="tabular-nums"
                        {...register(`tiers.${index}.minQty`, {
                          setValueAs: (v: string) =>
                            v === "" ? Number.NaN : Number(v),
                        })}
                      />
                      {errors.tiers?.[index]?.minQty ? (
                        <p className="text-[11px] font-medium text-red-600">
                          {errors.tiers[index].minQty?.message}
                        </p>
                      ) : null}
                    </div>

                    <div className="col-span-1 space-y-1 sm:col-span-6">
                      <Label
                        htmlFor={`price-tier-unit-${index}`}
                        className="text-xs text-ink-muted"
                      >
                        Harga Satuan (IDR)
                      </Label>
                      <Input
                        id={`price-tier-unit-${index}`}
                        type="number"
                        min={1}
                        step={1}
                        aria-invalid={!!errors.tiers?.[index]?.unitPrice}
                        className="tabular-nums"
                        {...register(`tiers.${index}.unitPrice`, {
                          setValueAs: (v: string) =>
                            v === "" ? Number.NaN : Number(v),
                        })}
                      />
                      {errors.tiers?.[index]?.unitPrice ? (
                        <p className="text-[11px] font-medium text-red-600">
                          {errors.tiers[index].unitPrice?.message}
                        </p>
                      ) : null}
                    </div>

                    <div className="col-span-2 flex justify-end pt-1 sm:col-span-2 sm:pt-5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus tier ${index + 1}`}
                        onClick={() => remove(index)}
                        className="h-9 w-9 text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button
            type="submit"
            variant="outline"
            size="lg"
            disabled={isSubmitting || mutation.isPending}
            className="w-full border-brand-green text-brand-green hover:bg-brand-green hover:text-white"
          >
            {isSubmitting || mutation.isPending
              ? "Menyimpan Harga…"
              : "Simpan Perubahan Harga"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
