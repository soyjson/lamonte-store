import { authApi } from "./auth-api";
import { endpoints } from "./endpoints";
import type {
  MarkReadResponse,
  MessagesPageResponse,
  MessagesQuery,
} from "../types/api";

export const DEFAULT_CHAT_LIMIT = 20;

export const chatKeys = {
  all: ["chat"] as const,
  order: (orderId: number) => [...chatKeys.all, "order", orderId] as const,
};

export async function fetchOrderMessages(
  orderId: number,
  query: MessagesQuery = {},
  signal?: AbortSignal,
): Promise<MessagesPageResponse> {
  return authApi<MessagesPageResponse>(
    endpoints.orders.messages(orderId, {
      beforeId: query.beforeId,
      limit: query.limit ?? DEFAULT_CHAT_LIMIT,
    }),
    { signal },
  );
}

export async function markOrderMessagesRead(
  orderId: number,
): Promise<MarkReadResponse> {
  return authApi<MarkReadResponse>(endpoints.orders.markRead(orderId), {
    method: "POST",
  });
}
