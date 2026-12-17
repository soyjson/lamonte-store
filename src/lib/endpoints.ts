import type {
  MessagesQuery,
  ProductListQuery,
  SalesReportQuery,
} from "../types/api";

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
  orders: {
    list: "/api/orders",
    checkout: "/api/orders/checkout",
    detail: (orderId: number) => `/api/orders/${orderId}`,
    cancel: (orderId: number) => `/api/orders/${orderId}/cancel`,
    messages: (orderId: number, query: MessagesQuery = {}) =>
      `/api/orders/${orderId}/messages${buildQuery({
        beforeId: query.beforeId,
        limit: query.limit,
      })}`,
    markRead: (orderId: number) => `/api/orders/${orderId}/messages/read`,
    chatWsPath: (orderId: number) => `/ws/orders/${orderId}`,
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
