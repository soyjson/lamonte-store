import { describe, expect, it } from "vitest";
import { safeRedirect } from "./redirect";

describe("safeRedirect", () => {
  it("menerima path internal beserta query", () => {
    expect(safeRedirect("/orders?page=2")).toBe("/orders?page=2");
  });
  it("menolak open redirect", () => {
    for (const v of [
      "//evil.com",
      "/\\evil.com",
      "/\t/evil.com",
      "https://evil.com",
      "javascript:alert(1)",
    ]) {
      expect(safeRedirect(v)).toBe("/");
    }
  });
  it("menolak kosong dan halaman login", () => {
    expect(safeRedirect(null)).toBe("/");
    expect(safeRedirect("/login?redirect=/x")).toBe("/");
  });
});
