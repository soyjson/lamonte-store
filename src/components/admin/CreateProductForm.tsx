import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
            label: "Lihat halaman produk →",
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

  const inputClass =
    "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm aria-[invalid=true]:border-red-500";
  const tiersRootError =
    errors.tiers?.message ?? errors.tiers?.root?.message ?? null;

  return (
    <section className="max-w-2xl space-y-5 rounded-xl border border-neutral-200 bg-white p-6 shadow-xs">
      <div>
        <h2 className="text-base font-semibold text-neutral-900">
          Tambah Produk Baru
        </h2>
        <p className="mt-0.5 text-xs text-neutral-500">
          Produk yang ditambahkan langsung aktif dan muncul di katalog beserta
          daftar stok admin.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="create-sku" className="mb-1 block text-sm font-medium">
              SKU
            </label>
            <input
              id="create-sku"
              type="text"
              placeholder="LMT-KAOS-010"
              aria-invalid={!!errors.sku}
              className={`${inputClass} font-mono`}
              {...register("sku")}
            />
            {errors.sku ? (
              <p className="mt-1 text-xs text-red-600">{errors.sku.message}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="create-category"
              className="mb-1 block text-sm font-medium"
            >
              Kategori
            </label>
            <input
              id="create-category"
              type="text"
              placeholder="Baju Anak"
              aria-invalid={!!errors.category}
              className={inputClass}
              {...register("category")}
            />
            {errors.category ? (
              <p className="mt-1 text-xs text-red-600">
                {errors.category.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="create-name"
              className="mb-1 block text-sm font-medium"
            >
              Nama Produk
            </label>
            <input
              id="create-name"
              type="text"
              placeholder="Kaos Anak Katun Premium"
              aria-invalid={!!errors.name}
              className={inputClass}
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
              <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="create-slug"
              className="mb-1 block text-sm font-medium"
            >
              Slug URL
            </label>
            <input
              id="create-slug"
              type="text"
              placeholder="kaos-anak-katun-premium"
              aria-invalid={!!errors.slug}
              className={`${inputClass} font-mono`}
              {...slugReg}
              onChange={(e) => {
                setSlugTouched(true);
                void slugReg.onChange(e);
              }}
            />
            {errors.slug ? (
              <p className="mt-1 text-xs text-red-600">{errors.slug.message}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="create-base-price"
              className="mb-1 block text-sm font-medium"
            >
              Harga Dasar (IDR)
            </label>
            <input
              id="create-base-price"
              type="number"
              min={1}
              step={1}
              aria-invalid={!!errors.basePrice}
              className={`${inputClass} tabular-nums`}
              {...register("basePrice", {
                setValueAs: (v: string) => (v === "" ? Number.NaN : Number(v)),
              })}
            />
            {errors.basePrice ? (
              <p className="mt-1 text-xs text-red-600">
                {errors.basePrice.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="create-stock"
              className="mb-1 block text-sm font-medium"
            >
              Stok Awal
            </label>
            <input
              id="create-stock"
              type="number"
              min={0}
              step={1}
              aria-invalid={!!errors.stock}
              className={`${inputClass} tabular-nums`}
              {...register("stock", {
                setValueAs: (v: string) => (v === "" ? Number.NaN : Number(v)),
              })}
            />
            {errors.stock ? (
              <p className="mt-1 text-xs text-red-600">
                {errors.stock.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="create-min-qty"
              className="mb-1 block text-sm font-medium"
            >
              Minimal Beli
            </label>
            <input
              id="create-min-qty"
              type="number"
              min={1}
              step={1}
              aria-invalid={!!errors.minOrderQty}
              className={`${inputClass} tabular-nums`}
              {...register("minOrderQty", {
                setValueAs: (v: string) => (v === "" ? Number.NaN : Number(v)),
              })}
            />
            {errors.minOrderQty ? (
              <p className="mt-1 text-xs text-red-600">
                {errors.minOrderQty.message}
              </p>
            ) : null}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-neutral-800">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-neutral-300"
            {...register("isPackage")}
          />
          <span>Produk ini adalah Paket Usaha</span>
        </label>

        <div className="space-y-2 border-t border-neutral-200 pt-4">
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
                append({ minQty: Math.max(5, lastMin + 5), unitPrice: 40_000 });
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

          {fields.length > 0 ? (
            <div className="space-y-2">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid grid-cols-2 items-start gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3 sm:grid-cols-12"
                >
                  <div className="col-span-1 sm:col-span-4">
                    <label
                      htmlFor={`create-tier-min-${index}`}
                      className="mb-1 block text-xs text-neutral-600"
                    >
                      Min Qty
                    </label>
                    <input
                      id={`create-tier-min-${index}`}
                      type="number"
                      min={2}
                      step={1}
                      aria-invalid={!!errors.tiers?.[index]?.minQty}
                      className={`${inputClass} tabular-nums`}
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
                      htmlFor={`create-tier-unit-${index}`}
                      className="mb-1 block text-xs text-neutral-600"
                    >
                      Harga Satuan (IDR)
                    </label>
                    <input
                      id={`create-tier-unit-${index}`}
                      type="number"
                      min={1}
                      step={1}
                      aria-invalid={!!errors.tiers?.[index]?.unitPrice}
                      className={`${inputClass} tabular-nums`}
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
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isSubmitting || mutation.isPending}
          className="w-full rounded-xl bg-brand-green px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-green-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting || mutation.isPending
            ? "Menyimpan Produk…"
            : "Tambah Produk"}
        </button>
      </form>
    </section>
  );
}
