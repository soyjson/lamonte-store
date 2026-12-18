import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

export type AlertVariant = "error" | "warning" | "success" | "info";

const alertVariants = cva("relative w-full rounded-xl border p-3.5 text-sm", {
  variants: {
    variant: {
      error: "border-red-200 bg-red-50 text-red-700",
      warning: "border-amber-200 bg-amber-50 text-amber-900",
      success: "border-brand-green-border bg-brand-green-soft text-brand-green-dark",
      info: "border-neutral-200 bg-white text-neutral-700",
    },
  },
  defaultVariants: {
    variant: "info",
  },
});

export interface AlertProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof alertVariants> {
  variant?: AlertVariant;
}

function Alert({
  variant = "info",
  children,
  className,
  role,
  ...props
}: AlertProps) {
  const computedRole =
    role ?? (variant === "error" || variant === "warning" ? "alert" : "status");
  return (
    <div
      data-slot="alert"
      role={computedRole}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      {children}
    </div>
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"h5">) {
  return (
    <h5
      data-slot="alert-title"
      className={cn("mb-1 font-semibold leading-snug tracking-tight", className)}
      {...props}
    />
  );
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn("text-sm leading-relaxed", className)}
      {...props}
    />
  );
}

export { Alert, AlertTitle, AlertDescription, alertVariants };
export default Alert;
