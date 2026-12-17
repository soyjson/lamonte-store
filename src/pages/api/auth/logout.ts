import type { APIRoute } from "astro";
import { isCrossSite } from "../../../lib/csrf";
import { clearSessionCookie } from "../../../lib/session";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  if (isCrossSite(request)) return new Response("Forbidden", { status: 403 });
  clearSessionCookie(cookies);
  return redirect("/", 303);
};
