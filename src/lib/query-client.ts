import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "../lib/api";

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Jangan retry 4xx. Retry hanya error jaringan dan 5xx.
        retry: (count, err) =>
          count < 2 &&
          !(err instanceof ApiError && err.status >= 400 && err.status < 500),
      },
    },
  });
}

let browserClient: QueryClient | undefined;

export function getQueryClient(): QueryClient {
  if (typeof window === "undefined") return makeClient();
  return (browserClient ??= makeClient());
}
