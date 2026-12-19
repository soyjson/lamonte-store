import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api, ApiError } from "../lib/api";
import { getGoogleOAuthErrorMessage } from "../lib/google-oauth-errors";
import { toast } from "../stores/toast";
import type { LoginRequest } from "../types/api";
import type { BffLoginResponse } from "../types/bff";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Separator } from "./ui/separator";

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
  const registerHref =
    redirectTo && redirectTo !== "/"
      ? `/register?redirect=${encodeURIComponent(redirectTo)}`
      : "/register";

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

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
        {errors.email ? (
          <p id="email-error" className="text-xs font-medium text-red-600">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password">Kata sandi</Label>
        <Input
          id="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? "password-error" : undefined}
          {...register("password")}
        />
        {errors.password ? (
          <p id="password-error" className="text-xs font-medium text-red-600">
            {errors.password.message}
          </p>
        ) : null}

        <div className="flex items-center gap-2 pt-1">
          <Checkbox
            id="show-password"
            checked={showPassword}
            onCheckedChange={(checked) => setShowPassword(checked === true)}
          />
          <Label
            htmlFor="show-password"
            className="text-xs font-medium text-ink-muted hover:text-ink"
          >
            Lihat kata sandi
          </Label>
        </div>
      </div>

      <div className="space-y-2.5">
        <Button type="submit" size="lg" disabled={locked} className="w-full">
          {remaining > 0
            ? `Tunggu ${remaining} dtk`
            : isSubmitting || redirecting
              ? "Memproses…"
              : "Masuk"}
        </Button>

        <div className="text-center">
          <a
            href="/reset-password"
            className="text-xs font-semibold text-brand-green hover:underline"
          >
            Lupa kata sandi
          </a>
        </div>
      </div>

      <div className="relative flex items-center py-1">
        <Separator className="flex-1" />
        <span className="px-3 text-xs text-ink-muted">atau</span>
        <Separator className="flex-1" />
      </div>

      <Button
        asChild
        variant="outline"
        size="lg"
        className={`w-full gap-2.5 text-ink hover:bg-neutral-50 hover:text-ink ${
          locked ? "pointer-events-none opacity-50" : ""
        }`}
      >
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
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4 shrink-0"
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
      </Button>

      <p className="pt-1 text-center text-xs text-ink-muted">
        Belum memiliki akun?{" "}
        <a
          href={registerHref}
          className="font-semibold text-brand-green hover:underline"
        >
          Daftar
        </a>
      </p>
    </form>
  );
}
