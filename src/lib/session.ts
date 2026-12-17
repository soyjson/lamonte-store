import type { AstroCookies } from "astro";

export const SESSION_COOKIE = "lamonte_session";

export function setSessionCookie(
  cookies: AstroCookies,
  token: string,
  expiresAt: string,
) {
  const expires = new Date(expiresAt);
  cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: "lax",
    path: "/",
    // Cookie hilang tepat saat token kedaluwarsa. Tanpa refresh token, tidak ada perpanjangan.
    ...(Number.isNaN(expires.getTime()) ? { maxAge: 3600 } : { expires }),
  });
}

export function clearSessionCookie(cookies: AstroCookies) {
  cookies.delete(SESSION_COOKIE, { path: "/" });
}
