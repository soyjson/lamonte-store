import { queryOptions } from "@tanstack/react-query";
import { authApi } from "./auth-api";
import { endpoints } from "./endpoints";
import type {
  CheckoutRequest,
  CheckoutResponse,
  OrderDetailResponse,
  OrderListResponse,
} from "../types/api";

export const orderKeys = {
  all: ["orders"] as const,
  list: () => [...orderKeys.all, "list"] as const,
  detail: (orderId: number) => [...orderKeys.all, "detail", orderId] as const,
};

export function ordersListQueryOptions() {
  return queryOptions({
    queryKey: orderKeys.list(),
    queryFn: ({ signal }) =>
      authApi<OrderListResponse>(endpoints.orders.list, { signal }),
  });
}

export function orderDetailQueryOptions(orderId: number) {
  return queryOptions({
    queryKey: orderKeys.detail(orderId),
    queryFn: ({ signal }) =>
      authApi<OrderDetailResponse>(endpoints.orders.detail(orderId), { signal }),
    enabled: Number.isInteger(orderId) && orderId > 0,
  });
}

export async function submitCheckout(
  payload: CheckoutRequest,
): Promise<CheckoutResponse> {
  return authApi<CheckoutResponse>(endpoints.orders.checkout, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function cancelOrder(
  orderId: number,
): Promise<OrderDetailResponse> {
  return authApi<OrderDetailResponse>(endpoints.orders.cancel(orderId), {
    method: "POST",
  });
}
