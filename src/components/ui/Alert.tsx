import type { ReactNode } from "react";

export type AlertVariant = "error" | "warning" | "success" | "info";

const VARIANT_STYLES: Record<AlertVariant, string> = {
  error: "border-red-200 bg-red-50 text-red-700",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  info: "border-neutral-200 bg-neutral-50 text-neutral-700",
};

interface AlertProps {
  variant?: AlertVariant;
  children: ReactNode;
  className?: string;
}

export default function Alert({
  variant = "info",
  children,
  className = "",
}: AlertProps) {
  const role = variant === "error" || variant === "warning" ? "alert" : "status";
  return (
    <div
      role={role}
      className={`rounded border p-3 text-sm ${VARIANT_STYLES[variant]} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
