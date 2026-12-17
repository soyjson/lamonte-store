import type { PriceTier } from "../../types/api";
import { formatIdr } from "../../lib/format";
import { getActiveTier } from "../../lib/pricing";

interface PriceTierTableProps {
  basePrice: number;
  minOrderQty: number;
  tiers: readonly PriceTier[];
  selectedQuantity: number;
}

export default function PriceTierTable({
  basePrice,
  minOrderQty,
  tiers,
  selectedQuantity,
}: PriceTierTableProps) {
  const sortedTiers = [...tiers].sort((a, b) => a.minQty - b.minQty);
  const activeTier = getActiveTier(sortedTiers, selectedQuantity);

  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
      <div className="border-b border-brand-yellow-border bg-brand-yellow-soft px-4 py-3">
        <h2 className="text-sm font-bold text-ink">Daftar Harga Grosir</h2>
        <p className="text-xs text-ink-muted">
          Harga satuan otomatis menyesuaikan jumlah pembelian.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-xs text-ink-muted">
            <th className="px-4 py-2.5 font-semibold">Minimal Qty</th>
            <th className="px-4 py-2.5 text-right font-semibold">
              Harga Satuan
            </th>
            <th className="px-4 py-2.5 text-right font-semibold">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200">
          <tr
            className={
              activeTier === null ? "bg-brand-green-soft/60 font-semibold" : ""
            }
          >
            <td className="px-4 py-3 tabular-nums">
              {minOrderQty}+ (Harga Dasar)
            </td>
            <td className="px-4 py-3 text-right tabular-nums">
              {formatIdr(basePrice)}
            </td>
            <td className="px-4 py-3 text-right text-xs">
              {activeTier === null ? (
                <span className="rounded-full bg-brand-green px-2.5 py-0.5 font-semibold text-white">
                  Aktif
                </span>
              ) : (
                <span className="text-neutral-400">-</span>
              )}
            </td>
          </tr>
          {sortedTiers.map((tier) => {
            const isActive =
              activeTier !== null && activeTier.minQty === tier.minQty;
            return (
              <tr
                key={tier.minQty}
                data-active={isActive ? "true" : "false"}
                className={
                  isActive ? "bg-brand-yellow-soft font-semibold" : ""
                }
              >
                <td className="px-4 py-3 tabular-nums">{tier.minQty}+</td>
                <td className="px-4 py-3 text-right text-brand-green tabular-nums">
                  {formatIdr(tier.unitPrice)}
                </td>
                <td className="px-4 py-3 text-right text-xs">
                  {isActive ? (
                    <span className="rounded-full bg-brand-yellow px-2.5 py-0.5 font-bold text-ink">
                      Aktif
                    </span>
                  ) : (
                    <span className="text-neutral-400">-</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
        </table>
      </div>
    </div>
  );
}
