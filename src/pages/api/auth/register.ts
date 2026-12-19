import type { APIRoute } from "astro";
import { api, ApiError } from "../../../lib/api";
import { isCrossSite } from "../../../lib/csrf";
import { json } from "../../../lib/http";
import { setSessionCookie } from "../../../lib/session";
import type { LoginResponse, RegisterRequest } from "../../../types/api";
import type { BffLoginResponse } from "../../../types/bff";

export const POST: APIRoute = async (ctx) => {
  if (isCrossSite(ctx.request)) return json({ error: "Forbidden" }, 403);

  const raw = await ctx.request.json().catch(() => null);
  if (!raw || typeof raw !== "object") {
    return json({ error: "Invalid request payload" }, 400);
  }
  const { name, email, password } = raw as Partial<RegisterRequest>;

  const headers: Record<string, string> = {};
  try {
    headers["x-forwarded-for"] = ctx.clientAddress;
  } catch {
    /* clientAddress tidak tersedia */
  }

  try {
    const { data } = await api<LoginResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
      headers,
    });
    setSessionCookie(ctx.cookies, data.token, data.expiresAt);
    const body: BffLoginResponse = {
      data: { user: data.user, expiresAt: data.expiresAt },
    };
    return json(body, 201);
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 0) return json({ error: "Backend unreachable" }, 502);
      return json(
        e.body,
        e.status,
        e.retryAfter ? { "retry-after": String(e.retryAfter) } : {},
      );
    }
    return json({ error: "Internal server error" }, 500);
  }
};
