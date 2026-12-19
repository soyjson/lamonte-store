import { useEffect, useState, type KeyboardEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { clampOrderQuantity } from "../../lib/pricing";
import { cn } from "../../lib/utils";
import { Button } from "./button";
import { Input } from "./input";

export interface QuantityStepperProps {
  value: number;
  min: number;
  max: number;
  onChange: (nextValue: number) => void;
  disabled?: boolean;
  size?: "sm" | "md";
  inputId?: string;
  inputAriaLabel?: string;
  decreaseAriaLabel?: string;
  increaseAriaLabel?: string;
  className?: string;
}

export function QuantityStepper({
  value,
  min,
  max,
  onChange,
  disabled = false,
  size = "md",
  inputId,
  inputAriaLabel,
  decreaseAriaLabel = "Kurangi jumlah",
  increaseAriaLabel = "Tambah jumlah",
  className,
}: QuantityStepperProps) {
  const [draft, setDraft] = useState<string>(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const effectiveMin = Math.max(1, Math.floor(min));
  const effectiveMax = Math.max(0, Math.floor(max));

  function commitClamped(next: number) {
    const clamped = clampOrderQuantity(next, effectiveMin, effectiveMax);
    setDraft(String(clamped));
    if (clamped !== value) {
      onChange(clamped);
    }
  }

  function handleInputChange(raw: string) {
    const digitsOnly = raw.replace(/\D/g, "");
    if (digitsOnly === "") {
      setDraft("");
      return;
    }

    const parsed = Number.parseInt(digitsOnly, 10);
    if (!Number.isFinite(parsed)) {
      return;
    }

    if (effectiveMax >= effectiveMin && parsed > effectiveMax) {
      commitClamped(effectiveMax);
      return;
    }

    setDraft(digitsOnly);
    if (parsed >= effectiveMin && parsed <= effectiveMax && parsed !== value) {
      onChange(parsed);
    }
  }

  function handleBlur() {
    if (disabled) return;
    if (draft.trim() === "") {
      commitClamped(effectiveMin);
      return;
    }
    const parsed = Number.parseInt(draft, 10);
    commitClamped(Number.isFinite(parsed) ? parsed : effectiveMin);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      handleBlur();
    }
  }

  function stepBy(delta: number) {
    if (disabled) return;
    const parsedDraft = Number.parseInt(draft, 10);
    const base = Number.isFinite(parsedDraft) ? parsedDraft : value;
    commitClamped(base + delta);
  }

  const isSmall = size === "sm";

  return (
    <div
      data-slot="quantity-stepper"
      className={cn(
        "flex items-center",
        isSmall ? "gap-1.5" : "gap-2",
        className,
      )}
    >
      <Button
        type="button"
        variant="outline"
        size={isSmall ? "icon" : "icon-lg"}
        aria-label={decreaseAriaLabel}
        disabled={disabled || value <= effectiveMin}
        onClick={() => stepBy(-1)}
        className={isSmall ? "h-9 w-9" : "sm:h-10 sm:w-10"}
      >
        <Minus
          className={isSmall ? "size-3.5" : "size-4"}
          aria-hidden="true"
        />
      </Button>

      <Input
        id={inputId}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        aria-label={inputAriaLabel}
        disabled={disabled}
        value={draft}
        onChange={(e) => handleInputChange(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={cn(
          "text-center tabular-nums",
          isSmall ? "h-9 w-14 px-2" : "h-11 w-24 sm:h-10",
        )}
      />

      <Button
        type="button"
        variant="outline"
        size={isSmall ? "icon" : "icon-lg"}
        aria-label={increaseAriaLabel}
        disabled={disabled || value >= effectiveMax}
        onClick={() => stepBy(1)}
        className={isSmall ? "h-9 w-9" : "sm:h-10 sm:w-10"}
      >
        <Plus className={isSmall ? "size-3.5" : "size-4"} aria-hidden="true" />
      </Button>
    </div>
  );
}

export default QuantityStepper;
