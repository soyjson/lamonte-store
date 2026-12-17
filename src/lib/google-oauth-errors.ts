export type GoogleOAuthErrorCode =
  | "not_configured"
  | "cancelled"
  | "invalid_state"
  | "exchange_failed"
  | "backend_failed";

export function getGoogleOAuthErrorMessage(
  code: string | null | undefined,
): string | null {
  switch (code) {
    case "not_configured":
      return "Login Google belum dikonfigurasi. Isi GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET di file .env.";
    case "cancelled":
      return "Login dengan Google dibatalkan.";
    case "invalid_state":
      return "Sesi verifikasi Google tidak valid atau kedaluwarsa. Silakan coba lagi.";
    case "exchange_failed":
      return "Gagal menukar kode otorisasi dengan Google. Periksa konfigurasi redirect URI.";
    case "backend_failed":
      return "Gagal memverifikasi akun Google ke server Lamonte. Coba lagi beberapa saat lagi.";
    default:
      return null;
  }
}
