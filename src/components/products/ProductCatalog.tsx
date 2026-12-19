import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Providers from "../Providers";
import Alert from "../ui/Alert";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import Pagination from "../ui/Pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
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
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-12">
          <div className="space-y-1.5 sm:col-span-5">
            <Label htmlFor="product-search" className="text-xs">
              Cari Nama / SKU
            </Label>
            <Input
              id="product-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Contoh: Kaos atau LMT-SET-001"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-4">
            <Label htmlFor="product-category" className="text-xs">
              Kategori (exact match)
            </Label>
            <Input
              id="product-category"
              type="text"
              value={categoryInput}
              onChange={(e) => setCategoryInput(e.target.value)}
              placeholder="Contoh: setelan-anak"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-3">
            <Label htmlFor="product-package" className="text-xs">
              Tipe Produk
            </Label>
            <Select
              value={query.isPackage ?? "all"}
              onValueChange={handlePackageChange}
            >
              <SelectTrigger id="product-package" aria-label="Tipe Produk">
                <SelectValue placeholder="Pilih tipe produk" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua</SelectItem>
                <SelectItem value="true">Paket Usaha</SelectItem>
                <SelectItem value="false">Satuan</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilter ? (
            <div className="flex items-center justify-between pt-1 text-xs text-ink-muted sm:col-span-12">
              <span>Filter aktif diterapkan.</span>
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={handleResetFilters}
                className="h-auto px-0 text-xs font-semibold"
              >
                Reset Filter
              </Button>
            </div>
          ) : null}
        </CardContent>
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
            className="shrink-0 border-red-300 text-red-700 hover:border-red-400 hover:bg-red-50 hover:text-red-800"
          >
            Coba Lagi
          </Button>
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
              className="h-56 animate-pulse rounded-xl border border-neutral-200 bg-neutral-100"
            />
          ))}
        </div>
      ) : data && data.data.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-ink">
            Tidak ada produk yang cocok dengan filter saat ini.
          </p>
          {hasActiveFilter ? (
            <Button
              type="button"
              onClick={handleResetFilters}
              className="mt-4"
            >
              Tampilkan Semua Produk
            </Button>
          ) : null}
        </Card>
      ) : data ? (
        <>
          <div className="flex items-center justify-between text-xs text-ink-muted">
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
