import { toast } from "../stores/toast";

interface PromoCodeButtonProps {
  code: string;
}

export default function PromoCodeButton({ code }: PromoCodeButtonProps) {
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Kode voucher ${code} disalin. Gunakan saat checkout.`, {
        title: "Kode disalin",
      });
    } catch {
      toast.info(`Gunakan kode ${code} pada kolom voucher saat checkout.`);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="inline-flex items-center gap-2 rounded-lg border border-dashed border-brand-green/50 bg-white px-3 py-1.5 font-mono text-xs font-bold text-brand-green transition-colors hover:border-brand-green hover:bg-brand-green-soft"
    >
      <span>{code}</span>
      <span className="font-sans text-[11px] font-semibold text-ink-muted">
        Salin
      </span>
    </button>
  );
}
