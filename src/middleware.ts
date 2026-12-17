import { defineMiddleware } from "astro:middleware";
import { api, ApiError } from "./lib/api";
import { SESSION_COOKIE, clearSessionCookie } from "./lib/session";
import type { MeResponse } from "./types/api";

export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.user = null;
  context.locals.token = null;

  // Endpoint /api/* mengurus token dan 401-nya sendiri.
  const { pathname } = context.url;
  if (pathname.startsWith("/api/") || pathname.startsWith("/_")) return next();

  const token = context.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      const { data } = await api<MeResponse>("/api/auth/me", {}, token);
      context.locals.user = data;
      context.locals.token = token;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401)
        clearSessionCookie(context.cookies);
    }
  }
  return next();
});
