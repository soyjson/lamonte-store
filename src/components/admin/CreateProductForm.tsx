import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useFieldArray, useForm } from "react-hook-form";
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
import { Checkbox } from "../ui/checkbox";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Separator } from "../ui/separator";
import { ApiError } from "../../lib/api";
import { adminKeys, createAdminProduct } from "../../lib/admin-query";
import {
  createProductSchema,
  slugifyProductName,
  type CreateProductFormValues,
} from "../../lib/admin-schemas";
import { productKeys } from "../../lib/products-query";
import { toast } from "../../stores/toast";

const CREATE_FIELDS = [
  "sku",
  "name",
  "slug",
  "category",
  "minOrderQty",
  "basePrice",
  "stock",
] as const;

export default function CreateProductForm() {
  const queryClient = useQueryClient();
  const [slugTouched, setSlugTouched] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateProductFormValues>({
    resolver: zodResolver(createProductSchema),
    defaultValues: {
      sku: "",
      name: "",
      slug: "",
      category: "",
      isPackage: false,
      minOrderQty: 1,
      basePrice: 50_000,
      stock: 10,
      tiers: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "tiers",
  });

  const mutation = useMutation({
    mutationFn: createAdminProduct,
    onSuccess: (res) => {
      toast.success(
        `Produk "${res.data.name}" (${res.data.sku}) berhasil ditambahkan.`,
        {
          title: "Produk ditambahkan",
          link: {
            href: `/products/${encodeURIComponent(res.data.slug)}`,
            label: "Lihat halaman produk",
          },
        },
      );
      setSlugTouched(false);
      reset();
      void queryClient.invalidateQueries({ queryKey: adminKeys.products() });
      void queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });

  async function onSubmit(values: CreateProductFormValues) {
    try {
      await mutation.mutateAsync(values);
    } catch (e) {
      if (!(e instanceof ApiError)) {
        toast.error("Terjadi kesalahan tak terduga saat menambah produk.");
        return;
      }
      if (e.status === 401) return;

      if (e.status === 400) {
        let mapped = false;
        for (const field of CREATE_FIELDS) {
          const msg = e.body.details?.fieldErrors[field]?.[0];
          if (msg) {
            setError(field, { type: "server", message: msg });
            mapped = true;
          }
        }
        toast.error(
          mapped
            ? "Periksa kembali kolom produk yang ditandai."
            : e.body.error || "Data produk tidak valid.",
        );
        return;
      }

      if (e.status === 409) {
        toast.error(
          e.body.error ||
            "SKU atau slug produk sudah digunakan. Gunakan yang lain.",
          { title: "SKU / Slug duplikat" },
        );
        return;
      }

      toast.error(e.body.error || `Gagal menambah produk (${e.status}).`);
    }
  }

  const nameReg = register("name");
  const slugReg = register("slug");

  const tiersRootError =
    errors.tiers?.message ?? errors.tiers?.root?.message ?? null;

  return (
    <Card className="max-w-2xl">
      <CardHeader className="pb-4">
        <CardTitle className="text-base">Tambah Produk Baru</CardTitle>
        <CardDescription className="text-xs">
          Produk yang ditambahkan langsung aktif dan muncul di katalog beserta
          daftar stok admin.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="create-sku">SKU</Label>
              <Input
                id="create-sku"
                type="text"
                placeholder="LMT-KAOS-010"
                aria-invalid={!!errors.sku}
                className="font-mono"
                {...register("sku")}
              />
              {errors.sku ? (
                <p className="text-xs font-medium text-red-600">
                  {errors.sku.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-category">Kategori</Label>
              <Input
                id="create-category"
                type="text"
                placeholder="Baju Anak"
                aria-invalid={!!errors.category}
                {...register("category")}
              />
              {errors.category ? (
                <p className="text-xs font-medium text-red-600">
                  {errors.category.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="create-name">Nama Produk</Label>
              <Input
                id="create-name"
                type="text"
                placeholder="Kaos Anak Katun Premium"
                aria-invalid={!!errors.name}
                {...nameReg}
                onChange={(e) => {
                  void nameReg.onChange(e);
                  if (!slugTouched) {
                    setValue("slug", slugifyProductName(e.target.value), {
                      shouldValidate: false,
                    });
                  }
                }}
              />
              {errors.name ? (
                <p className="text-xs font-medium text-red-600">
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-slug">Slug URL</Label>
              <Input
                id="create-slug"
                type="text"
                placeholder="kaos-anak-katun-premium"
                aria-invalid={!!errors.slug}
                className="font-mono"
                {...slugReg}
                onChange={(e) => {
                  setSlugTouched(true);
                  void slugReg.onChange(e);
                }}
              />
              {errors.slug ? (
                <p className="text-xs font-medium text-red-600">
                  {errors.slug.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="create-base-price">Harga Dasar (IDR)</Label>
              <Input
                id="create-base-price"
                type="number"
                min={1}
                step={1}
                aria-invalid={!!errors.basePrice}
                className="tabular-nums"
                {...register("basePrice", {
                  setValueAs: (v: string) =>
                    v === "" ? Number.NaN : Number(v),
                })}
              />
              {errors.basePrice ? (
                <p className="text-xs font-medium text-red-600">
                  {errors.basePrice.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-stock">Stok Awal</Label>
              <Input
                id="create-stock"
                type="number"
                min={0}
                step={1}
                aria-invalid={!!errors.stock}
                className="tabular-nums"
                {...register("stock", {
                  setValueAs: (v: string) =>
                    v === "" ? Number.NaN : Number(v),
                })}
              />
              {errors.stock ? (
                <p className="text-xs font-medium text-red-600">
                  {errors.stock.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="create-min-qty">Minimal Beli</Label>
              <Input
                id="create-min-qty"
                type="number"
                min={1}
                step={1}
                aria-invalid={!!errors.minOrderQty}
                className="tabular-nums"
                {...register("minOrderQty", {
                  setValueAs: (v: string) =>
                    v === "" ? Number.NaN : Number(v),
                })}
              />
              {errors.minOrderQty ? (
                <p className="text-xs font-medium text-red-600">
                  {errors.minOrderQty.message}
                </p>
              ) : null}
            </div>
          </div>

          <Controller
            control={control}
            name="isPackage"
            render={({ field }) => (
              <div className="flex items-center gap-2.5 pt-1">
                <Checkbox
                  id="create-is-package"
                  checked={field.value}
                  onCheckedChange={(checked) =>
                    field.onChange(checked === true)
                  }
                />
                <Label
                  htmlFor="create-is-package"
                  className="font-medium text-ink"
                >
                  Produk ini adalah Paket Usaha
                </Label>
              </div>
            )}
          />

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
                  append({ minQty: Math.max(5, lastMin + 5), unitPrice: 40_000 });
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

            {fields.length > 0 ? (
              <div className="space-y-2">
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="grid grid-cols-2 items-start gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3 sm:grid-cols-12"
                  >
                    <div className="col-span-1 space-y-1 sm:col-span-4">
                      <Label
                        htmlFor={`create-tier-min-${index}`}
                        className="text-xs text-ink-muted"
                      >
                        Min Qty
                      </Label>
                      <Input
                        id={`create-tier-min-${index}`}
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
                        htmlFor={`create-tier-unit-${index}`}
                        className="text-xs text-ink-muted"
                      >
                        Harga Satuan (IDR)
                      </Label>
                      <Input
                        id={`create-tier-unit-${index}`}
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
            ) : null}
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting || mutation.isPending}
            className="w-full"
          >
            {isSubmitting || mutation.isPending
              ? "Menyimpan Produk…"
              : "Tambah Produk"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
