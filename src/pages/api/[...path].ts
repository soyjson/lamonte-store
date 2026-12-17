import type { APIRoute } from "astro";
import { serverBaseUrl } from "../../lib/api";
import { isCrossSite } from "../../lib/csrf";
import { json } from "../../lib/http";
import { SESSION_COOKIE, clearSessionCookie } from "../../lib/session";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
// Server-to-server: tidak boleh dijangkau dari browser.
const BLOCKED = [/^\/api\/webhooks(\/|$)/, /^\/api\/cron(\/|$)/];

export const ALL: APIRoute = async (ctx) => {
  const { request, cookies, url } = ctx;
  const method = request.method.toUpperCase();
  const safe = SAFE_METHODS.has(method);

  if (!safe && isCrossSite(request)) return json({ error: "Forbidden" }, 403);

  // URL.pathname menormalkan "..", jadi validasi setelah dibentuk.
  const target = new URL(url.pathname + url.search, serverBaseUrl());
  if (
    !target.pathname.startsWith("/api/") ||
    BLOCKED.some((r) => r.test(target.pathname))
  ) {
    return json({ error: "Route not found" }, 404);
  }

  const token = cookies.get(SESSION_COOKIE)?.value;
  const headers = new Headers({ accept: "application/json" });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  if (token) headers.set("authorization", `Bearer ${token}`);
  try {
    headers.set("x-forwarded-for", ctx.clientAddress);
  } catch {
    /* clientAddress tidak tersedia */
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method,
      headers,
      body: safe ? undefined : await request.text(),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return json({ error: "Backend unreachable" }, 502);
  }

  // Sesi habis atau token dicabut: buang cookie, klien akan diarahkan ke login.
  if (upstream.status === 401 && token) clearSessionCookie(cookies);

  const out = new Headers({ "cache-control": "no-store" });
  for (const h of ["content-type", "retry-after"]) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
};
