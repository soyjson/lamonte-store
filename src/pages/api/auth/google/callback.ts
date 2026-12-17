import type { APIRoute } from "astro";
import { api } from "../../../../lib/api";
import {
  buildLoginErrorRedirect,
  consumeGoogleOAuthCookie,
  getGoogleOAuthConfig,
  verifyOAuthStateMatch,
} from "../../../../lib/google-oauth";
import { setSessionCookie } from "../../../../lib/session";
import type { LoginResponse } from "../../../../types/api";

interface GoogleTokenResponse {
  id_token?: string;
  access_token?: string;
}

export const GET: APIRoute = async (ctx) => {
  const saved = consumeGoogleOAuthCookie(ctx.cookies);
  const redirectTo = saved?.redirectTo ?? "/";

  const googleError = ctx.url.searchParams.get("error");
  if (googleError) {
    return ctx.redirect(buildLoginErrorRedirect("cancelled", redirectTo), 302);
  }

  const code = ctx.url.searchParams.get("code");
  const state = ctx.url.searchParams.get("state");

  if (!saved || !code || !verifyOAuthStateMatch(saved.state, state)) {
    return ctx.redirect(
      buildLoginErrorRedirect("invalid_state", redirectTo),
      302,
    );
  }

  const config = getGoogleOAuthConfig(ctx.url.origin);
  if (!config) {
    return ctx.redirect(
      buildLoginErrorRedirect("not_configured", redirectTo),
      302,
    );
  }

  let tokenData: GoogleTokenResponse | null = null;
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        grant_type: "authorization_code",
        code_verifier: saved.codeVerifier,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (tokenRes.ok) {
      tokenData = (await tokenRes.json().catch(() => null)) as GoogleTokenResponse | null;
    }
  } catch {
    tokenData = null;
  }

  if (!tokenData?.id_token) {
    return ctx.redirect(
      buildLoginErrorRedirect("exchange_failed", redirectTo),
      302,
    );
  }

  try {
    const { data } = await api<LoginResponse>("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ idToken: tokenData.id_token }),
    });
    setSessionCookie(ctx.cookies, data.token, data.expiresAt);
    return ctx.redirect(redirectTo, 303);
  } catch {
    return ctx.redirect(
      buildLoginErrorRedirect("backend_failed", redirectTo),
      302,
    );
  }
};
