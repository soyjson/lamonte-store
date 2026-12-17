import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Providers from "../Providers";
import Alert from "../ui/Alert";
import Pagination from "../ui/Pagination";
import ProductCard from "./ProductCard";
import {
  normalizeProductListQuery,
  productsListQueryOptions,
  serializeProductSearchParams,
  type NormalizedProductListQuery,
} from "../../lib/products-query";
import { ApiError } from "../../lib/api";
import type { ProductListResponse } from "../../types/api";

interface ProductCatalogProps {
  initialQuery: NormalizedProductListQuery;
  initialData: ProductListResponse | null;
  initialError: string | null;
}

function queriesEqual(
  a: NormalizedProductListQuery,
  b: NormalizedProductListQuery,
): boolean {
  return (
    a.page === b.page &&
    a.limit === b.limit &&
    a.category === b.category &&
    a.isPackage === b.isPackage &&
    a.search === b.search
  );
}

function ProductCatalogInner({
  initialQuery,
  initialData,
  initialError,
}: ProductCatalogProps) {
  const [query, setQuery] = useState<NormalizedProductListQuery>(initialQuery);
  const [searchInput, setSearchInput] = useState(initialQuery.search ?? "");
  const [categoryInput, setCategoryInput] = useState(initialQuery.category ?? "");

  // Debounce input pencarian & kategori agar tidak memicu request di setiap ketikan.
  useEffect(() => {
    const timer = setTimeout(() => {
      const nextSearch = searchInput.trim() || undefined;
      const nextCategory = categoryInput.trim() || undefined;
      setQuery((prev) => {
        if (prev.search === nextSearch && prev.category === nextCategory) {
          return prev;
        }
        return normalizeProductListQuery({
          ...prev,
          page: 1,
          search: nextSearch,
          category: nextCategory,
        });
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, categoryInput]);

  // Sinkronkan filter & halaman ke URL browser tanpa reload penuh.
  useEffect(() => {
    const qs = serializeProductSearchParams(query);
    const nextUrl = `${window.location.pathname}${qs}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [query]);

  const isInitialMatch = queriesEqual(query, initialQuery);

  const { data, isPending, isFetching, error, refetch } = useQuery({
    ...productsListQueryOptions(query),
    initialData: isInitialMatch && initialData ? initialData : undefined,
  });

  const hasActiveFilter = Boolean(
    query.search || query.category || query.isPackage,
  );

  function handlePackageChange(value: string) {
    const nextIsPackage =
      value === "true" || value === "false" ? value : undefined;
    setQuery((prev) =>
      normalizeProductListQuery({
        ...prev,
        page: 1,
        isPackage: nextIsPackage,
      }),
    );
  }

  function handleResetFilters() {
    setSearchInput("");
    setCategoryInput("");
    setQuery(normalizeProductListQuery({ page: 1, limit: query.limit }));
  }

  function handlePageChange(nextPage: number) {
    setQuery((prev) => normalizeProductListQuery({ ...prev, page: nextPage }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const errorMessage =
    error instanceof ApiError
      ? error.message || `Gagal memuat produk (${error.status}).`
      : error
        ? "Gagal memuat daftar produk."
        : isInitialMatch && !data && initialError
          ? initialError
          : null;

  return (
    <div className="space-y-6">
      <section
        aria-label="Filter produk"
        className="grid gap-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-xs sm:grid-cols-12"
      >
        <div className="sm:col-span-5">
          <label
            htmlFor="product-search"
            className="mb-1 block text-xs font-semibold text-ink"
          >
            Cari Nama / SKU
          </label>
          <input
            id="product-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Contoh: Kaos atau LMT-SET-001"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
          />
        </div>

        <div className="sm:col-span-4">
          <label
            htmlFor="product-category"
            className="mb-1 block text-xs font-semibold text-ink"
          >
            Kategori (exact match)
          </label>
          <input
            id="product-category"
            type="text"
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value)}
            placeholder="Contoh: setelan-anak"
            className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
          />
        </div>

        <div className="sm:col-span-3">
          <label
            htmlFor="product-package"
            className="mb-1 block text-xs font-semibold text-ink"
          >
            Tipe Produk
          </label>
          <select
            id="product-package"
            value={query.isPackage ?? ""}
            onChange={(e) => handlePackageChange(e.target.value)}
            className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Semua</option>
            <option value="true">Paket Usaha</option>
            <option value="false">Satuan</option>
          </select>
        </div>

        {hasActiveFilter ? (
          <div className="flex items-center justify-between pt-1 text-xs text-ink-muted sm:col-span-12">
            <span>Filter aktif diterapkan.</span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="font-semibold text-brand-green hover:underline"
            >
              Reset Filter
            </button>
          </div>
        ) : null}
      </section>

      {errorMessage ? (
        <Alert variant="error" className="flex items-center justify-between gap-4">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="shrink-0 rounded border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            Coba Lagi
          </button>
        </Alert>
      ) : null}

      {isPending && !data ? (
        <div
          aria-busy="true"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-52 animate-pulse rounded border border-neutral-200 bg-neutral-100"
            />
          ))}
        </div>
      ) : data && data.data.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-ink">
            Tidak ada produk yang cocok dengan filter saat ini.
          </p>
          {hasActiveFilter ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-3 rounded-lg bg-brand-green px-4 py-2 text-sm font-semibold text-white hover:bg-brand-green-dark"
            >
              Tampilkan Semua Produk
            </button>
          ) : null}
        </div>
      ) : data ? (
        <>
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span className="tabular-nums">
              Menampilkan {data.data.length} dari {data.meta.total} produk
            </span>
            {isFetching ? <span>Memperbarui…</span> : null}
          </div>

          <div
            className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${isFetching ? "opacity-75 transition-opacity" : ""}`}
          >
            {data.data.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            disabled={isFetching}
            onPageChange={handlePageChange}
          />
        </>
      ) : null}
    </div>
  );
}

export default function ProductCatalog(props: ProductCatalogProps) {
  return (
    <Providers>
      <ProductCatalogInner {...props} />
    </Providers>
  );
}
