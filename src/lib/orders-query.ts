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
  detail: (orderNumber: string) =>
    [...orderKeys.all, "detail", orderNumber] as const,
};

export function ordersListQueryOptions() {
  return queryOptions({
    queryKey: orderKeys.list(),
    queryFn: ({ signal }) =>
      authApi<OrderListResponse>(endpoints.orders.list, { signal }),
  });
}

export function orderDetailQueryOptions(orderNumber: string) {
  return queryOptions({
    queryKey: orderKeys.detail(orderNumber),
    queryFn: ({ signal }) =>
      authApi<OrderDetailResponse>(endpoints.orders.detail(orderNumber), {
        signal,
      }),
    enabled: orderNumber.trim().length > 0,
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

export async function payOrder(
  orderNumber: string,
): Promise<OrderDetailResponse> {
  return authApi<OrderDetailResponse>(endpoints.orders.pay(orderNumber), {
    method: "POST",
  });
}

export async function cancelOrder(
  orderNumber: string,
): Promise<OrderDetailResponse> {
  return authApi<OrderDetailResponse>(endpoints.orders.cancel(orderNumber), {
    method: "POST",
  });
}
