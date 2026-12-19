import type { PriceTier } from "../../types/api";
import { formatIdr } from "../../lib/format";
import { getActiveTier } from "../../lib/pricing";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";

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
    <Card className="overflow-hidden">
      <div className="border-b border-brand-yellow-border bg-brand-yellow-soft px-4 py-3">
        <h2 className="text-sm font-bold text-ink">Daftar Harga Grosir</h2>
        <p className="text-xs text-ink-muted">
          Harga satuan otomatis menyesuaikan jumlah pembelian.
        </p>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="px-4">Minimal Qty</TableHead>
            <TableHead className="px-4 text-right">Harga Satuan</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow
            data-active={activeTier === null ? "true" : "false"}
            className={
              activeTier === null
                ? "bg-brand-green-soft/60 font-semibold hover:bg-brand-green-soft/60"
                : undefined
            }
          >
            <TableCell className="px-4 tabular-nums">
              <div className="flex flex-wrap items-center gap-2">
                <span>{minOrderQty}+ (Harga Dasar)</span>
                {activeTier === null ? (
                  <Badge variant="default">Diterapkan</Badge>
                ) : null}
              </div>
            </TableCell>
            <TableCell className="px-4 text-right tabular-nums">
              {formatIdr(basePrice)}
            </TableCell>
          </TableRow>
          {sortedTiers.map((tier) => {
            const isActive =
              activeTier !== null && activeTier.minQty === tier.minQty;
            return (
              <TableRow
                key={tier.minQty}
                data-active={isActive ? "true" : "false"}
                data-state={isActive ? "selected" : undefined}
                className={isActive ? "font-semibold" : undefined}
              >
                <TableCell className="px-4 tabular-nums">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{tier.minQty}+</span>
                    {isActive ? (
                      <Badge variant="yellow">Diterapkan</Badge>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="px-4 text-right text-brand-green tabular-nums">
                  {formatIdr(tier.unitPrice)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
