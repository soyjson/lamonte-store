const BASE = "http://redirect.invalid";

export function safeRedirect(
  value: string | null | undefined,
  fallback = "/",
): string {
  if (!value || !value.startsWith("/")) return fallback;
  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return fallback;
  }
  // "//evil.com", "/\evil.com", "/\t/evil.com" semuanya berubah origin saat di-parse.
  if (url.origin !== BASE) return fallback;
  // Jangan kembali ke halaman login.
  if (url.pathname === "/login" || url.pathname.startsWith("/login/"))
    return fallback;
  return url.pathname + url.search + url.hash;
}
