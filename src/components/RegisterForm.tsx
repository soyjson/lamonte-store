import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api, ApiError } from "../lib/api";
import { endpoints } from "../lib/endpoints";
import { toast } from "../stores/toast";
import type { BffLoginResponse } from "../types/bff";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Separator } from "./ui/separator";

const registerFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter")
      .max(100, "Nama lengkap maksimal 100 karakter"),
    email: z
      .string()
      .trim()
      .min(1, "Email wajib diisi")
      .email("Format email tidak valid")
      .max(254, "Email terlalu panjang"),
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter")
      .max(128, "Kata sandi maksimal 128 karakter"),
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerFormSchema>;

const SERVER_FIELDS = ["name", "email", "password"] as const;
const DEFAULT_RETRY_SEC = 60;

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

export default function RegisterForm({
  redirectTo,
}: {
  redirectTo: string;
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const [showPassword, setShowPassword] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const { remaining, start } = useCountdown();

  const locked = isSubmitting || redirecting || remaining > 0;
  const googleAuthHref = `/api/auth/google?redirect=${encodeURIComponent(redirectTo)}`;
  const loginHref =
    redirectTo && redirectTo !== "/"
      ? `/login?redirect=${encodeURIComponent(redirectTo)}`
      : "/login";

  async function onSubmit(values: RegisterFormValues) {
    try {
      await api<BffLoginResponse>(endpoints.auth.register, {
        method: "POST",
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          password: values.password,
        }),
      });
      setRedirecting(true);
      toast.success("Pendaftaran berhasil. Mengalihkan…", {
        title: "Akun dibuat",
      });
      location.assign(redirectTo);
    } catch (e) {
      if (!(e instanceof ApiError)) {
        toast.error("Terjadi kesalahan tak terduga saat mendaftar.");
        return;
      }

      if (e.status === 400) {
        let mapped = false;
        for (const f of SERVER_FIELDS) {
          const msg = e.body.details?.fieldErrors[f]?.[0];
          if (msg) {
            setError(f, { type: "server", message: msg });
            mapped = true;
          }
        }
        toast.error(
          mapped
            ? "Periksa kembali kolom yang ditandai."
            : e.body.error || "Data pendaftaran tidak valid.",
        );
        return;
      }

      if (e.status === 409) {
        const msg =
          e.body.error ||
          "Email sudah terdaftar. Silakan masuk atau gunakan email lain.";
        setError("email", { type: "server", message: msg });
        toast.error(msg, { title: "Email sudah terdaftar" });
        return;
      }

      if (e.status === 429) {
        const wait = e.retryAfter ?? DEFAULT_RETRY_SEC;
        toast.warning(
          `Terlalu banyak percobaan pendaftaran. Coba lagi dalam ${wait} detik.`,
        );
        start(wait);
        return;
      }

      toast.error(
        e.body.error ||
          "Server tidak dapat dihubungi. Coba lagi beberapa saat lagi.",
      );
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="register-name">Nama lengkap</Label>
        <Input
          id="register-name"
          type="text"
          autoComplete="name"
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "register-name-error" : undefined}
          {...register("name")}
        />
        {errors.name ? (
          <p
            id="register-name-error"
            className="text-xs font-medium text-red-600"
          >
            {errors.name.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-email">Email</Label>
        <Input
          id="register-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "register-email-error" : undefined}
          {...register("email")}
        />
        {errors.email ? (
          <p
            id="register-email-error"
            className="text-xs font-medium text-red-600"
          >
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-password">Kata sandi</Label>
        <Input
          id="register-password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          aria-describedby={
            errors.password ? "register-password-error" : undefined
          }
          {...register("password")}
        />
        {errors.password ? (
          <p
            id="register-password-error"
            className="text-xs font-medium text-red-600"
          >
            {errors.password.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-confirm-password">Konfirmasi kata sandi</Label>
        <Input
          id="register-confirm-password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          aria-invalid={!!errors.confirmPassword}
          aria-describedby={
            errors.confirmPassword ? "register-confirm-error" : undefined
          }
          {...register("confirmPassword")}
        />
        {errors.confirmPassword ? (
          <p
            id="register-confirm-error"
            className="text-xs font-medium text-red-600"
          >
            {errors.confirmPassword.message}
          </p>
        ) : null}

        <div className="flex items-center gap-2 pt-1">
          <Checkbox
            id="register-show-password"
            checked={showPassword}
            onCheckedChange={(checked) => setShowPassword(checked === true)}
          />
          <Label
            htmlFor="register-show-password"
            className="text-xs font-medium text-ink-muted hover:text-ink"
          >
            Lihat kata sandi
          </Label>
        </div>
      </div>

      <Button type="submit" size="lg" disabled={locked} className="w-full">
        {remaining > 0
          ? `Tunggu ${remaining} dtk`
          : isSubmitting || redirecting
            ? "Memproses…"
            : "Daftar"}
      </Button>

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
        Sudah terdaftar?{" "}
        <a
          href={loginHref}
          className="font-semibold text-brand-green hover:underline"
        >
          Masuk
        </a>
      </p>
    </form>
  );
}
