import { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { CheckCircle2, ShoppingCart } from "lucide-react";
import type { Product } from "../../types/api";
import { formatIdr } from "../../lib/format";
import {
  calculateLineTotal,
  canPurchaseProduct,
  clampOrderQuantity,
  resolveUnitPrice,
} from "../../lib/pricing";
import {
  $cartHydrated,
  $cartItems,
  addToCart,
  hydrateCart,
} from "../../stores/cart";
import { toast } from "../../stores/toast";
import Alert from "../ui/Alert";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "../ui/drawer";
import { Label } from "../ui/label";
import { QuantityStepper } from "../ui/QuantityStepper";
import { Separator } from "../ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "../ui/sheet";
import { StatusBadge } from "../ui/StatusBadge";
import PriceTierTable from "./PriceTierTable";

interface ProductDetailPanelProps {
  product: Product;
  /** Opsional untuk pengujian navigasi langsung tombol Beli Sekarang. */
  onNavigateToCart?: () => void;
}

interface AddedSummary {
  quantityAdded: number;
  totalInCart: number;
  unitPrice: number;
  subtotal: number;
}

export default function ProductDetailPanel({
  product,
  onNavigateToCart,
}: ProductDetailPanelProps) {
  const purchasable = canPurchaseProduct(product);
  const initialQty = purchasable ? Math.max(1, product.minOrderQty) : 0;

  const [quantity, setQuantity] = useState<number>(initialQty);
  const [panelOpen, setPanelOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [addedSummary, setAddedSummary] = useState<AddedSummary | null>(null);

  const cartHydrated = useStore($cartHydrated);
  const cartItems = useStore($cartItems);

  useEffect(() => {
    hydrateCart();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const existingInCart = cartHydrated
    ? (cartItems.find((item) => item.productId === product.id)?.quantity ?? 0)
    : 0;

  const effectiveUnitPrice = resolveUnitPrice(
    product,
    quantity > 0 ? quantity : product.minOrderQty,
  );
  const estimatedSubtotal = calculateLineTotal(effectiveUnitPrice, quantity);

  function setClampedQty(next: number): number {
    const clamped = clampOrderQuantity(next, product.minOrderQty, product.stock);
    setQuantity(clamped);
    return clamped;
  }

  function handleAddToCart() {
    const validQty = setClampedQty(quantity);
    const result = addToCart(product, validQty);
    if (!result.ok) {
      toast.error(result.error, { title: "Gagal menambah ke keranjang" });
      return;
    }

    const unitPrice = resolveUnitPrice(product, validQty);
    setAddedSummary({
      quantityAdded: validQty,
      totalInCart: result.item.quantity,
      unitPrice,
      subtotal: calculateLineTotal(unitPrice, validQty),
    });
    setPanelOpen(true);
  }

  function handleBuyNow() {
    const validQty = setClampedQty(quantity);
    const result = addToCart(product, validQty);
    if (!result.ok) {
      toast.error(result.error, { title: "Gagal memproses pembelian" });
      return;
    }

    if (onNavigateToCart) {
      onNavigateToCart();
      return;
    }
    window.location.assign("/cart");
  }

  const addedProductList = addedSummary ? (
    <ul className="space-y-2.5">
      <li className="rounded-xl border border-brand-green-border bg-brand-green-soft/50 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[11px] text-ink-muted">
                {product.sku}
              </span>
              {product.isPackage ? (
                <Badge variant="secondary" className="text-[11px]">
                  Paket Usaha
                </Badge>
              ) : null}
            </div>
            <p className="font-bold text-ink">{product.name}</p>
            <p className="text-xs text-ink-muted tabular-nums">
              +{addedSummary.quantityAdded} unit ×{" "}
              {formatIdr(addedSummary.unitPrice)}
            </p>
          </div>
          <div className="shrink-0 text-right tabular-nums">
            <p className="text-sm font-extrabold text-brand-green">
              {formatIdr(addedSummary.subtotal)}
            </p>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              Total di keranjang: {addedSummary.totalInCart}
            </p>
          </div>
        </div>
      </li>
    </ul>
  ) : null;

  const panelActions = (
    <>
      <Button asChild size="lg" className="w-full">
        <a href="/cart">Lihat Keranjang</a>
      </Button>
      <Button asChild variant="outline" size="lg" className="w-full">
        <a href="/products">Belanja Lagi</a>
      </Button>
    </>
  );

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="space-y-6 lg:col-span-7">
          <Card className="p-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-ink-muted">
                  SKU: {product.sku}
                </span>
                <span className="text-neutral-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-medium capitalize text-ink-muted">
                  {product.category.replace(/-/g, " ")}
                </span>
                {product.isPackage ? (
                  <StatusBadge label="Paket Usaha" tone="amber" />
                ) : null}
                {!product.isActive ? (
                  <StatusBadge label="Nonaktif" tone="neutral" />
                ) : purchasable ? (
                  <StatusBadge
                    label={`Stok tersedia: ${product.stock}`}
                    tone="green"
                  />
                ) : (
                  <StatusBadge label="Stok tidak mencukupi" tone="red" />
                )}
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-ink">
                {product.name}
              </h1>
              <p className="text-sm text-ink-muted tabular-nums">
                Minimal pembelian:{" "}
                <strong className="text-ink">{product.minOrderQty}</strong> unit
              </p>
            </div>
          </Card>

          <PriceTierTable
            basePrice={product.basePrice}
            minOrderQty={product.minOrderQty}
            tiers={product.tiers}
            selectedQuantity={quantity > 0 ? quantity : product.minOrderQty}
          />
        </section>

        <aside className="lg:col-span-5">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Atur Pembelian</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!purchasable ? (
                <Alert variant="warning">
                  {!product.isActive
                    ? "Produk ini sedang tidak aktif dan tidak dapat dipesan."
                    : `Stok tersisa (${product.stock}) kurang dari minimal pembelian (${product.minOrderQty}).`}
                </Alert>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="product-qty">
                  Jumlah (min {product.minOrderQty}, maks {product.stock})
                </Label>
                <QuantityStepper
                  inputId="product-qty"
                  value={quantity}
                  min={product.minOrderQty}
                  max={product.stock}
                  disabled={!purchasable}
                  onChange={setClampedQty}
                />
              </div>

              <Separator />

              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Harga satuan aktif</dt>
                  <dd className="font-semibold text-ink tabular-nums">
                    {formatIdr(effectiveUnitPrice)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Estimasi subtotal</dt>
                  <dd className="text-base font-extrabold text-brand-green tabular-nums">
                    {formatIdr(estimatedSubtotal)}
                  </dd>
                </div>
              </dl>

              {existingInCart > 0 ? (
                <p className="text-xs text-ink-muted tabular-nums">
                  Sudah ada <strong className="text-ink">{existingInCart}</strong>{" "}
                  unit produk ini di keranjang.
                </p>
              ) : null}

              <div className="space-y-2.5">
                <Button
                  type="button"
                  size="lg"
                  disabled={!purchasable}
                  onClick={handleAddToCart}
                  className="w-full"
                >
                  <ShoppingCart className="size-4" aria-hidden="true" />
                  <span>Tambah ke Keranjang</span>
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  disabled={!purchasable}
                  onClick={handleBuyNow}
                  className="w-full font-bold"
                >
                  Pesan Sekarang
                </Button>
              </div>

              <p className="text-xs text-ink-muted">
                Harga final dan potongan voucher dihitung oleh server saat
                checkout.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>

      {isDesktop ? (
        <Sheet open={panelOpen} onOpenChange={setPanelOpen}>
          <SheetContent side="right">
            <SheetHeader>
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className="size-5 shrink-0 text-brand-green"
                  aria-hidden="true"
                />
                <SheetTitle>Berhasil ditambahkan</SheetTitle>
              </div>
              <SheetDescription>
                Produk berikut telah ditambahkan ke keranjang belanjamu.
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto px-6 py-2">
              {addedProductList}
            </div>

            <SheetFooter>{panelActions}</SheetFooter>
          </SheetContent>
        </Sheet>
      ) : (
        <Drawer open={panelOpen} onOpenChange={setPanelOpen}>
          <DrawerContent>
            <div className="mx-auto flex w-full max-w-lg flex-col">
              <DrawerHeader>
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    className="size-5 shrink-0 text-brand-green"
                    aria-hidden="true"
                  />
                  <DrawerTitle>Berhasil ditambahkan</DrawerTitle>
                </div>
                <DrawerDescription>
                  Produk berikut telah ditambahkan ke keranjang belanjamu.
                </DrawerDescription>
              </DrawerHeader>

              <div className="max-h-[45dvh] overflow-y-auto px-4 py-2 sm:px-6">
                {addedProductList}
              </div>

              <DrawerFooter>{panelActions}</DrawerFooter>
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
}
