import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api, ApiError } from "../lib/api";
import { endpoints } from "../lib/endpoints";
import { toast } from "../stores/toast";
import type { AuthMessageResponse } from "../types/api";
import Alert from "./ui/Alert";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

const forgotSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi")
    .email("Format email tidak valid")
    .max(254, "Email terlalu panjang"),
});

type ForgotValues = z.infer<typeof forgotSchema>;

const confirmResetSchema = z
  .object({
    password: z
      .string()
      .min(8, "Kata sandi baru minimal 8 karakter")
      .max(128, "Kata sandi maksimal 128 karakter"),
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok",
    path: ["confirmPassword"],
  });

type ConfirmResetValues = z.infer<typeof confirmResetSchema>;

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

function RequestResetStep() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  const [sentEmail, setSentEmail] = useState<string | null>(null);
  const { remaining, start } = useCountdown();

  const locked = isSubmitting || remaining > 0;

  async function onSubmit(values: ForgotValues) {
    try {
      const res = await api<AuthMessageResponse>(
        endpoints.auth.forgotPassword,
        {
          method: "POST",
          body: JSON.stringify({ email: values.email }),
        },
      );
      setSentEmail(values.email);
      toast.success(
        res.data.message ||
          "Tautan atur ulang kata sandi telah dikirim ke email kamu.",
        { title: "Permintaan dikirim" },
      );
    } catch (e) {
      if (!(e instanceof ApiError)) {
        toast.error("Terjadi kesalahan tak terduga.");
        return;
      }

      if (e.status === 400) {
        const emailErr = e.body.details?.fieldErrors.email?.[0];
        if (emailErr) {
          setError("email", { type: "server", message: emailErr });
        }
        toast.error(emailErr || e.body.error || "Email tidak valid.");
        return;
      }

      if (e.status === 429) {
        const wait = e.retryAfter ?? DEFAULT_RETRY_SEC;
        toast.warning(
          `Terlalu banyak permintaan. Coba lagi dalam ${wait} detik.`,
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
    <div className="space-y-4">
      {sentEmail ? (
        <Alert variant="success">
          Jika <strong>{sentEmail}</strong> terdaftar di Lamonte, tautan atur
          ulang kata sandi telah dikirim. Periksa kotak masuk atau folder spam
          kamu.
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="reset-email">Email terdaftar</Label>
          <Input
            id="reset-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "reset-email-error" : undefined}
            {...register("email")}
          />
          {errors.email ? (
            <p
              id="reset-email-error"
              className="text-xs font-medium text-red-600"
            >
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <Button type="submit" size="lg" disabled={locked} className="w-full">
          {remaining > 0
            ? `Tunggu ${remaining} dtk`
            : isSubmitting
              ? "Mengirim…"
              : sentEmail
                ? "Kirim Ulang Tautan"
                : "Lanjut"}
        </Button>
      </form>
    </div>
  );
}

function ConfirmResetStep({ token }: { token: string }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ConfirmResetValues>({
    resolver: zodResolver(confirmResetSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const [showPassword, setShowPassword] = useState(false);
  const [completed, setCompleted] = useState(false);

  async function onSubmit(values: ConfirmResetValues) {
    try {
      const res = await api<AuthMessageResponse>(endpoints.auth.resetPassword, {
        method: "POST",
        body: JSON.stringify({
          token,
          password: values.password,
        }),
      });
      setCompleted(true);
      toast.success(
        res.data.message ||
          "Kata sandi berhasil diperbarui. Silakan masuk kembali.",
        { title: "Kata sandi diperbarui" },
      );
      window.setTimeout(() => {
        location.assign("/login");
      }, 1200);
    } catch (e) {
      if (!(e instanceof ApiError)) {
        toast.error("Terjadi kesalahan tak terduga saat menyimpan kata sandi.");
        return;
      }

      if (e.status === 400) {
        const pwdErr = e.body.details?.fieldErrors.password?.[0];
        if (pwdErr) {
          setError("password", { type: "server", message: pwdErr });
        }
        toast.error(
          pwdErr ||
            e.body.error ||
            "Tautan atur ulang kata sandi tidak valid atau sudah kedaluwarsa.",
          { title: "Gagal mengatur ulang" },
        );
        return;
      }

      toast.error(
        e.body.error ||
          "Server tidak dapat dihubungi. Coba lagi beberapa saat lagi.",
      );
    }
  }

  if (completed) {
    return (
      <div className="space-y-4">
        <Alert variant="success">
          Kata sandi berhasil diperbarui. Mengalihkan ke halaman Masuk…
        </Alert>
        <Button asChild size="lg" className="w-full">
          <a href="/login">Masuk Sekarang</a>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="new-password">Kata sandi baru</Label>
        <Input
          id="new-password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? "new-password-error" : undefined}
          {...register("password")}
        />
        {errors.password ? (
          <p
            id="new-password-error"
            className="text-xs font-medium text-red-600"
          >
            {errors.password.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirm-new-password">Konfirmasi kata sandi baru</Label>
        <Input
          id="confirm-new-password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          aria-invalid={!!errors.confirmPassword}
          aria-describedby={
            errors.confirmPassword ? "confirm-new-password-error" : undefined
          }
          {...register("confirmPassword")}
        />
        {errors.confirmPassword ? (
          <p
            id="confirm-new-password-error"
            className="text-xs font-medium text-red-600"
          >
            {errors.confirmPassword.message}
          </p>
        ) : null}

        <div className="flex items-center gap-2 pt-1">
          <Checkbox
            id="reset-show-password"
            checked={showPassword}
            onCheckedChange={(checked) => setShowPassword(checked === true)}
          />
          <Label
            htmlFor="reset-show-password"
            className="text-xs font-medium text-ink-muted hover:text-ink"
          >
            Lihat kata sandi
          </Label>
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={isSubmitting}
        className="w-full"
      >
        {isSubmitting ? "Menyimpan…" : "Simpan Kata Sandi Baru"}
      </Button>

      <p className="pt-1 text-center text-xs text-ink-muted">
        Tautan sudah kedaluwarsa?{" "}
        <a
          href="/reset-password"
          className="font-semibold text-brand-green hover:underline"
        >
          Minta tautan baru
        </a>
      </p>
    </form>
  );
}

export default function ResetPasswordForm({
  token = null,
}: {
  token?: string | null;
}) {
  if (token) {
    return <ConfirmResetStep token={token} />;
  }
  return <RequestResetStep />;
}
