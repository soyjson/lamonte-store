import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-brand-green-dark active:bg-brand-green-dark",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-red-700 active:bg-red-800",
        outline:
          "border border-neutral-300 bg-white text-ink shadow-xs hover:border-brand-green hover:bg-brand-green-soft/40 hover:text-brand-green",
        secondary:
          "border border-brand-yellow-border bg-brand-yellow-soft text-ink shadow-xs hover:bg-brand-yellow-tint",
        ghost: "text-neutral-700 hover:bg-neutral-100 hover:text-ink",
        link: "text-brand-green underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-lg px-3 text-xs",
        lg: "min-h-11 rounded-xl px-6 py-3",
        icon: "h-10 w-10 rounded-xl",
        "icon-lg": "h-11 w-11 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
