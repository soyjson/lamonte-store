import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "../stores/toast";
import { Button } from "./ui/button";

interface PromoCodeButtonProps {
  code: string;
}

export default function PromoCodeButton({ code }: PromoCodeButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success(`Kode voucher ${code} disalin. Gunakan saat checkout.`, {
        title: "Kode disalin",
      });
    } catch {
      toast.info(`Gunakan kode ${code} pada kolom voucher saat checkout.`);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => void handleCopy()}
      className="gap-2 border-dashed border-brand-green/50 bg-white font-mono text-xs font-bold text-brand-green hover:border-brand-green hover:bg-brand-green-soft hover:text-brand-green"
    >
      <span>{code}</span>
      <span className="inline-flex items-center gap-1 font-sans text-[11px] font-semibold text-ink-muted">
        {copied ? (
          <>
            <Check className="size-3.5 text-brand-green" aria-hidden="true" />
            <span>Disalin</span>
          </>
        ) : (
          <>
            <Copy className="size-3.5" aria-hidden="true" />
            <span>Salin</span>
          </>
        )}
      </span>
    </Button>
  );
}
