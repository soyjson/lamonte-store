import { queryOptions } from "@tanstack/react-query";
import { authApi } from "./auth-api";
import { endpoints } from "./endpoints";
import type {
  CreateProductRequest,
  ProductListResponse,
  ProductResponse,
  SalesReportQuery,
  SalesReportResponse,
  StockAdjustmentRequest,
  StockAdjustmentResponse,
  UpdateProductPriceRequest,
} from "../types/api";

export const adminKeys = {
  all: ["admin"] as const,
  products: () => [...adminKeys.all, "products"] as const,
  salesReport: (query: SalesReportQuery) =>
    [...adminKeys.all, "sales-report", query] as const,
};

export function adminProductsQueryOptions() {
  return queryOptions({
    queryKey: adminKeys.products(),
    queryFn: ({ signal }) =>
      authApi<ProductListResponse>(
        endpoints.products.list({ page: 1, limit: 50 }),
        { signal },
      ),
  });
}

export function salesReportQueryOptions(query: SalesReportQuery = {}) {
  return queryOptions({
    queryKey: adminKeys.salesReport(query),
    queryFn: ({ signal }) =>
      authApi<SalesReportResponse>(endpoints.admin.salesReport(query), {
        signal,
      }),
  });
}

export async function createAdminProduct(
  payload: CreateProductRequest,
): Promise<ProductResponse> {
  return authApi<ProductResponse>(endpoints.admin.createProduct, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adjustProductStock(
  productId: number,
  payload: StockAdjustmentRequest,
): Promise<StockAdjustmentResponse> {
  return authApi<StockAdjustmentResponse>(
    endpoints.admin.stockAdjustment(productId),
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export async function updateAdminProductPrice(
  productId: number,
  payload: UpdateProductPriceRequest,
): Promise<ProductResponse> {
  return authApi<ProductResponse>(
    endpoints.admin.updateProductPrice(productId),
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}
