import type { APIRoute } from "astro";
import {
  buildGoogleAuthUrl,
  buildLoginErrorRedirect,
  generateOAuthState,
  getGoogleOAuthConfig,
  setGoogleOAuthCookie,
} from "../../../../lib/google-oauth";
import { safeRedirect } from "../../../../lib/redirect";

export const GET: APIRoute = async (ctx) => {
  const redirectTo = safeRedirect(ctx.url.searchParams.get("redirect"));
  const config = getGoogleOAuthConfig(ctx.url.origin);

  if (!config) {
    return ctx.redirect(
      buildLoginErrorRedirect("not_configured", redirectTo),
      302,
    );
  }

  const oauthState = generateOAuthState(redirectTo);
  setGoogleOAuthCookie(ctx.cookies, oauthState);

  return ctx.redirect(buildGoogleAuthUrl(config, oauthState), 302);
};
