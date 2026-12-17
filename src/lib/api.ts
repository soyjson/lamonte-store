import type { ApiErrorBody } from "../types/api";

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: ApiErrorBody,
    /** Detik, dari header Retry-After (dipakai pada 429). */
    public retryAfter: number | null = null,
  ) {
    super(body.error);
    this.name = "ApiError";
  }
}

export function serverBaseUrl(): string {
  return (
    process.env.API_URL ?? import.meta.env.API_URL ?? "http://localhost:3001"
  );
}

function baseUrl(): string {
  // Browser → server Astro (cookie ikut otomatis). Server → backend langsung.
  return import.meta.env.SSR ? serverBaseUrl() : "";
}

export async function api<T>(
  path: string,
  init: RequestInit = {},
  token?: string | null,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl()}${path}`, {
      ...init,
      headers: {
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(0, { error: "Network error" });
  }

  const json = await res.json().catch(() => ({ error: res.statusText }));
  if (!res.ok) {
    const ra = Number(res.headers.get("retry-after"));
    throw new ApiError(res.status, json as ApiErrorBody, ra > 0 ? ra : null);
  }
  return json as T;
}
