import type { ProductListQuery, SalesReportQuery } from "../types/api";

function buildQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    qs.set(key, String(value));
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

/**
 * Single Source of Truth untuk seluruh path REST & WebSocket backend Lamonte.
 * Sesuaikan di sini bila ada perubahan route di backend Hono.
 */
export const endpoints = {
  auth: {
    login: "/api/auth/login",
    register: "/api/auth/register",
    forgotPassword: "/api/auth/forgot-password",
    resetPassword: "/api/auth/reset-password",
    google: "/api/auth/google",
    logout: "/api/auth/logout",
    me: "/api/auth/me",
  },
  products: {
    list: (query: ProductListQuery = {}) =>
      `/api/products${buildQuery({
        page: query.page,
        limit: query.limit,
        category: query.category,
        isPackage: query.isPackage,
        search: query.search,
        sort: query.sort,
      })}`,
    detail: (slug: string) => `/api/products/${encodeURIComponent(slug)}`,
  },
  assistant: {
    chat: "/api/assistant/chat",
  },
  orders: {
    list: "/api/orders",
    checkout: "/api/orders/checkout",
    detail: (orderNumber: string | number) =>
      `/api/orders/${encodeURIComponent(String(orderNumber))}`,
    pay: (orderNumber: string | number) =>
      `/api/orders/${encodeURIComponent(String(orderNumber))}/pay`,
    cancel: (orderNumber: string | number) =>
      `/api/orders/${encodeURIComponent(String(orderNumber))}/cancel`,
  },
  admin: {
    createProduct: "/api/admin/products",
    stockAdjustment: (productId: number) =>
      `/api/admin/products/${productId}/stock`,
    updateProductPrice: (productId: number) =>
      `/api/admin/products/${productId}/price`,
    salesReport: (query: SalesReportQuery = {}) =>
      `/api/admin/reports/sales${buildQuery({
        from: query.from,
        to: query.to,
      })}`,
  },
} as const;
