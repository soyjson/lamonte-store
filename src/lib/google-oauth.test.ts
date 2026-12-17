import { describe, expect, it } from "vitest";
import {
  buildGoogleAuthUrl,
  buildLoginErrorRedirect,
  computeCodeChallenge,
  generateOAuthState,
  getGoogleOAuthErrorMessage,
  verifyOAuthStateMatch,
} from "./google-oauth";

describe("google-oauth helpers", () => {
  it("membentuk URL otorisasi Google dengan PKCE S256 dan state", () => {
    const oauthState = generateOAuthState("/orders?page=2");
    expect(oauthState.redirectTo).toBe("/orders?page=2");

    const url = new URL(
      buildGoogleAuthUrl(
        {
          clientId: "test-client-id",
          clientSecret: "test-secret",
          redirectUri: "http://localhost:4321/api/auth/google/callback",
        },
        oauthState,
      ),
    );

    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("client_id")).toBe("test-client-id");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "http://localhost:4321/api/auth/google/callback",
    );
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("code_challenge")).toBe(
      computeCodeChallenge(oauthState.codeVerifier),
    );
    expect(url.searchParams.get("state")).toBe(oauthState.state);
  });

  it("memverifikasi state timing-safe dan sanitasi redirect error", () => {
    expect(verifyOAuthStateMatch("abc123", "abc123")).toBe(true);
    expect(verifyOAuthStateMatch("abc123", "abc124")).toBe(false);
    expect(verifyOAuthStateMatch("abc123", null)).toBe(false);

    expect(buildLoginErrorRedirect("cancelled", "//evil.com")).toBe(
      "/login?oauth_error=cancelled",
    );
    expect(buildLoginErrorRedirect("invalid_state", "/cart")).toBe(
      "/login?redirect=%2Fcart&oauth_error=invalid_state",
    );
    expect(getGoogleOAuthErrorMessage("not_configured")).toContain(
      "GOOGLE_CLIENT_ID",
    );
    expect(getGoogleOAuthErrorMessage("unknown")).toBeNull();
  });
});
