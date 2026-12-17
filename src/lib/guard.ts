import type { APIContext } from "astro";
import type { AuthUser, UserRole } from "../types/api";

export function loginUrl(url: URL): string {
  return `/login?redirect=${encodeURIComponent(url.pathname + url.search)}`;
}

/**
 * Di frontmatter halaman terproteksi:
 *   const user = requireUser(Astro, ["admin"]);
 *   if (user instanceof Response) return user;
 * Ini guard UX. Penegakan akses yang sebenarnya tetap di backend (401/403).
 */
export function requireUser(
  ctx: Pick<APIContext, "locals" | "url" | "redirect">,
  roles?: UserRole[],
): AuthUser | Response {
  const { user } = ctx.locals;
  if (!user) return ctx.redirect(loginUrl(ctx.url));
  if (roles && !roles.includes(user.role))
    return new Response("Forbidden", { status: 403 });
  return user;
}
