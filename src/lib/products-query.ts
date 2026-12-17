import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { api } from "./api";
import { endpoints } from "./endpoints";
import type {
  ProductListQuery,
  ProductListResponse,
  ProductResponse,
} from "../types/api";

export const DEFAULT_PRODUCT_LIMIT = 12;

export interface NormalizedProductListQuery {
  page: number;
  limit: number;
  category?: string;
  isPackage?: "true" | "false";
  search?: string;
}

export function normalizeProductListQuery(
  query: ProductListQuery = {},
): NormalizedProductListQuery {
  const page =
    typeof query.page === "number" && Number.isInteger(query.page) && query.page > 0
      ? query.page
      : 1;
  const limit =
    typeof query.limit === "number" &&
    Number.isInteger(query.limit) &&
    query.limit > 0
      ? Math.min(50, query.limit)
      : DEFAULT_PRODUCT_LIMIT;
  const category = query.category?.trim() || undefined;
  const search = query.search?.trim() || undefined;
  const isPackage =
    query.isPackage === "true" || query.isPackage === "false"
      ? query.isPackage
      : undefined;

  return { page, limit, category, isPackage, search };
}

export function parseProductSearchParams(
  params: URLSearchParams,
): NormalizedProductListQuery {
  const rawPage = Number(params.get("page"));
  const rawLimit = Number(params.get("limit"));
  const rawIsPackage = params.get("isPackage");

  return normalizeProductListQuery({
    page: Number.isInteger(rawPage) && rawPage > 0 ? rawPage : undefined,
    limit: Number.isInteger(rawLimit) && rawLimit > 0 ? rawLimit : undefined,
    category: params.get("category") ?? undefined,
    isPackage:
      rawIsPackage === "true" || rawIsPackage === "false"
        ? rawIsPackage
        : undefined,
    search: params.get("search") ?? undefined,
  });
}

export function serializeProductSearchParams(
  query: NormalizedProductListQuery,
): string {
  const qs = new URLSearchParams();
  if (query.page > 1) qs.set("page", String(query.page));
  if (query.limit !== DEFAULT_PRODUCT_LIMIT) qs.set("limit", String(query.limit));
  if (query.category) qs.set("category", query.category);
  if (query.isPackage) qs.set("isPackage", query.isPackage);
  if (query.search) qs.set("search", query.search);
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export const productKeys = {
  all: ["products"] as const,
  lists: () => [...productKeys.all, "list"] as const,
  list: (query: NormalizedProductListQuery) =>
    [...productKeys.lists(), query] as const,
  lookup: () => [...productKeys.all, "lookup"] as const,
  details: () => [...productKeys.all, "detail"] as const,
  detail: (slug: string) => [...productKeys.details(), slug] as const,
};

export interface ProductSummary {
  name: string;
  sku: string;
  slug: string;
}

export type ProductLookupMap = Record<number, ProductSummary>;

/** Ambil peta id -> { name, sku, slug } dari endpoint produk aktif (termasuk halaman > 1 bila ada). */
export async function fetchProductLookupMap(
  signal?: AbortSignal,
): Promise<ProductLookupMap> {
  const firstPage = await api<ProductListResponse>(
    endpoints.products.list({ page: 1, limit: 50 }),
    { signal },
  );

  const pages: ProductListResponse[] = [firstPage];
  if (firstPage.meta.totalPages > 1) {
    const restPromises: Array<Promise<ProductListResponse>> = [];
    for (let page = 2; page <= firstPage.meta.totalPages; page += 1) {
      restPromises.push(
        api<ProductListResponse>(endpoints.products.list({ page, limit: 50 }), {
          signal,
        }),
      );
    }
    pages.push(...(await Promise.all(restPromises)));
  }

  const map: ProductLookupMap = {};
  for (const res of pages) {
    for (const product of res.data) {
      map[product.id] = {
        name: product.name,
        sku: product.sku,
        slug: product.slug,
      };
    }
  }
  return map;
}

export function productLookupQueryOptions() {
  return queryOptions({
    queryKey: productKeys.lookup(),
    queryFn: ({ signal }) => fetchProductLookupMap(signal),
    staleTime: 60_000,
  });
}

export function productsListQueryOptions(query: ProductListQuery = {}) {
  const normalized = normalizeProductListQuery(query);
  return queryOptions({
    queryKey: productKeys.list(normalized),
    queryFn: ({ signal }) =>
      api<ProductListResponse>(endpoints.products.list(normalized), { signal }),
    placeholderData: keepPreviousData,
  });
}

export function productDetailQueryOptions(slug: string) {
  return queryOptions({
    queryKey: productKeys.detail(slug),
    queryFn: ({ signal }) =>
      api<ProductResponse>(endpoints.products.detail(slug), { signal }),
    enabled: slug.trim().length > 0,
  });
}
