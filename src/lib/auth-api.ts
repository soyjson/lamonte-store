import { api, ApiError } from "../lib/api";

export function redirectToLogin() {
  if (location.pathname === "/login") return;
  const redirect = location.pathname + location.search;
  location.assign(`/login?redirect=${encodeURIComponent(redirect)}`);
}

export async function authApi<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  try {
    return await api<T>(path, init);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirectToLogin();
    throw e;
  }
}
