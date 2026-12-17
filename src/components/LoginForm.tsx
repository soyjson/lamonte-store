import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api, ApiError } from "../lib/api";
import { getGoogleOAuthErrorMessage } from "../lib/google-oauth-errors";
import { toast } from "../stores/toast";
import type { LoginRequest } from "../types/api";
import type { BffLoginResponse } from "../types/bff";

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi")
    .email("Format email tidak valid"),
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi")
    .max(128, "Kata sandi maksimal 128 karakter"),
}) satisfies z.ZodType<LoginRequest>;

const FIELDS = ["email", "password"] as const;
const DEFAULT_RETRY_SEC = 60;

/** Hitung mundur berbasis deadline (tidak melenceng walau tab di-throttle). */
function useCountdown() {
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (until === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= until) setUntil(null);
    }, 250);
    return () => clearInterval(id);
  }, [until]);

  const remaining =
    until === null ? 0 : Math.max(0, Math.ceil((until - now) / 1000));
  const start = (seconds: number) => {
    const t = Date.now();
    setNow(t);
    setUntil(t + seconds * 1000);
  };
  return { remaining, start };
}

export default function LoginForm({
  redirectTo,
  oauthError = null,
}: {
  redirectTo: string;
  oauthError?: string | null;
}) {
  const {
    register,
    handleSubmit,
    setError,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<LoginRequest>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });
  const [showPassword, setShowPassword] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const { remaining, start } = useCountdown();

  useEffect(() => {
    const msg = getGoogleOAuthErrorMessage(oauthError);
    if (!msg) return;
    if (oauthError === "cancelled") {
      toast.info(msg, { title: "Login Google" });
    } else {
      toast.error(msg, { title: "Login Google gagal" });
    }
    const url = new URL(window.location.href);
    if (url.searchParams.has("oauth_error")) {
      url.searchParams.delete("oauth_error");
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  }, [oauthError]);

  const locked = isSubmitting || redirecting || remaining > 0;
  const googleAuthHref = `/api/auth/google?redirect=${encodeURIComponent(redirectTo)}`;

  async function onSubmit(values: LoginRequest) {
    try {
      await api<BffLoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(values),
      });
      setRedirecting(true);
      toast.success("Berhasil masuk. Mengalihkan…");
      // Navigasi penuh agar SSR membaca cookie baru dan header ter-render ulang.
      location.assign(redirectTo);
    } catch (e) {
      if (!(e instanceof ApiError)) {
        toast.error("Terjadi kesalahan tak terduga.");
        return;
      }

      switch (true) {
        case e.status === 400: {
          let mapped = false;
          for (const f of FIELDS) {
            const msg = e.body.details?.fieldErrors[f]?.[0];
            if (msg) {
              setError(f, { type: "server", message: msg });
              mapped = true;
            }
          }
          toast.error(
            mapped
              ? "Periksa kembali kolom yang ditandai."
              : "Data yang dikirim tidak valid.",
          );
          return;
        }
        case e.status === 401: {
          // Satu pesan generik: jangan bedakan email dan password.
          resetField("password");
          toast.error("Email atau kata sandi salah.");
          return;
        }
        case e.status === 429: {
          const wait = e.retryAfter ?? DEFAULT_RETRY_SEC;
          toast.warning(
            `Terlalu banyak percobaan gagal. Coba lagi dalam ${wait} detik.`,
          );
          return start(wait);
        }
        default: {
          toast.error(
            "Server tidak dapat dihubungi. Coba lagi beberapa saat lagi.",
          );
          return;
        }
      }
    }
  }

  const inputClass =
    "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm aria-[invalid=true]:border-red-500";

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-semibold text-ink">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          className={inputClass}
          {...register("email")}
        />
        {errors.email && (
          <p id="email-error" className="mt-1 text-sm text-red-600">
            {errors.email.message}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-semibold text-ink">
          Kata sandi
        </label>
        <input
          id="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? "password-error" : undefined}
          className={inputClass}
          {...register("password")}
        />
        {errors.password && (
          <p id="password-error" className="mt-1 text-sm text-red-600">
            {errors.password.message}
          </p>
        )}
        <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-muted select-none hover:text-ink">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
            className="h-4 w-4 rounded border-neutral-300 accent-brand-green"
          />
          <span>Lihat kata sandi</span>
        </label>
      </div>

      <button
        type="submit"
        disabled={locked}
        className="w-full rounded-xl bg-brand-green px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-green-dark disabled:cursor-not-allowed disabled:opacity-50"
      >
        {remaining > 0
          ? `Tunggu ${remaining} dtk`
          : isSubmitting || redirecting
            ? "Memproses…"
            : "Masuk"}
      </button>

      <div className="relative py-1">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-neutral-200" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-white px-3 text-ink-muted">atau</span>
        </div>
      </div>

      <a
        href={googleAuthHref}
        aria-disabled={locked}
        onClick={(e) => {
          if (locked) {
            e.preventDefault();
            return;
          }
          setRedirecting(true);
        }}
        className={`flex w-full items-center justify-center gap-2.5 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-neutral-50 ${
          locked ? "pointer-events-none opacity-50" : ""
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0"
        >
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.27v3.11A12 12 0 0 0 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.11Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.11C6.23 6.88 8.88 4.77 12 4.77Z"
          />
        </svg>
        <span>Lanjutkan dengan Google</span>
      </a>
    </form>
  );
}
