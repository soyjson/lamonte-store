/// <reference path="../.astro/types.d.ts" />

declare namespace App {
  interface Locals {
    user: import("./types/api").AuthUser | null;
    /** Token mentah dari cookie. Hanya ada di server, jangan pernah dikirim ke klien. */
    token: string | null;
  }
}
