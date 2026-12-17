import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { AstroCookies } from "astro";
import {
  getGoogleOAuthErrorMessage,
  type GoogleOAuthErrorCode,
} from "./google-oauth-errors";
import { safeRedirect } from "./redirect";

export { getGoogleOAuthErrorMessage, type GoogleOAuthErrorCode };

export const GOOGLE_OAUTH_COOKIE = "lamonte_google_oauth";

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface GoogleOAuthState {
  state: string;
  codeVerifier: string;
  redirectTo: string;
}

export function getGoogleOAuthConfig(origin: string): GoogleOAuthConfig | null {
  const clientId = (
    process.env.GOOGLE_CLIENT_ID ??
    import.meta.env.GOOGLE_CLIENT_ID ??
    ""
  ).trim();
  const clientSecret = (
    process.env.GOOGLE_CLIENT_SECRET ??
    import.meta.env.GOOGLE_CLIENT_SECRET ??
    ""
  ).trim();
  const configuredRedirect = (
    process.env.GOOGLE_REDIRECT_URI ??
    import.meta.env.GOOGLE_REDIRECT_URI ??
    ""
  ).trim();

  if (!clientId || !clientSecret) return null;

  return {
    clientId,
    clientSecret,
    redirectUri:
      configuredRedirect ||
      new URL("/api/auth/google/callback", origin).toString(),
  };
}

export function generateOAuthState(redirectTo: string): GoogleOAuthState {
  return {
    state: randomBytes(24).toString("base64url"),
    codeVerifier: randomBytes(32).toString("base64url"),
    redirectTo: safeRedirect(redirectTo),
  };
}

export function computeCodeChallenge(codeVerifier: string): string {
  return createHash("sha256").update(codeVerifier).digest("base64url");
}

export function buildGoogleAuthUrl(
  config: GoogleOAuthConfig,
  oauthState: GoogleOAuthState,
): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", oauthState.state);
  url.searchParams.set(
    "code_challenge",
    computeCodeChallenge(oauthState.codeVerifier),
  );
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export function setGoogleOAuthCookie(
  cookies: AstroCookies,
  oauthState: GoogleOAuthState,
): void {
  cookies.set(GOOGLE_OAUTH_COOKIE, JSON.stringify(oauthState), {
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: "lax",
    path: "/api/auth/google",
    maxAge: 600,
  });
}

export function consumeGoogleOAuthCookie(
  cookies: AstroCookies,
): GoogleOAuthState | null {
  const raw = cookies.get(GOOGLE_OAUTH_COOKIE)?.value;
  cookies.delete(GOOGLE_OAUTH_COOKIE, { path: "/api/auth/google" });
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GoogleOAuthState>;
    if (
      typeof parsed.state !== "string" ||
      typeof parsed.codeVerifier !== "string" ||
      typeof parsed.redirectTo !== "string"
    ) {
      return null;
    }
    return {
      state: parsed.state,
      codeVerifier: parsed.codeVerifier,
      redirectTo: safeRedirect(parsed.redirectTo),
    };
  } catch {
    return null;
  }
}

export function verifyOAuthStateMatch(
  expected: string,
  actual: string | null,
): boolean {
  if (!expected || !actual) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(actual);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function buildLoginErrorRedirect(
  errorCode: GoogleOAuthErrorCode,
  redirectTo?: string,
): string {
  const qs = new URLSearchParams();
  const safe = safeRedirect(redirectTo);
  if (safe !== "/") qs.set("redirect", safe);
  qs.set("oauth_error", errorCode);
  return `/login?${qs.toString()}`;
}
