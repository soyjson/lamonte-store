// backend-for-frontend (BFF) types
import type { LoginResponse } from "../types/api";

/** Respons POST /api/auth/login dari server Astro: token tidak pernah sampai ke browser. */
export type BffLoginResponse = { data: Omit<LoginResponse["data"], "token"> };
