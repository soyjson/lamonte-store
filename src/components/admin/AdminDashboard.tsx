import { useState } from "react";
import Providers from "../Providers";
import CreateProductForm from "./CreateProductForm";
import SalesReportSection from "./SalesReportSection";
import StockAdjustmentForm from "./StockAdjustmentForm";
import type { ProductListResponse, SalesReportResponse } from "../../types/api";

type AdminTab = "stock" | "create" | "sales";

interface AdminDashboardProps {
  initialProducts: ProductListResponse | null;
  initialProductsError: string | null;
  initialReport: SalesReportResponse | null;
  initialReportError: string | null;
}

function AdminDashboardInner({
  initialProducts,
  initialProductsError,
  initialReport,
  initialReportError,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("stock");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
        <div role="tablist" aria-label="Menu Admin" className="flex flex-wrap gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "stock"}
            onClick={() => setActiveTab("stock")}
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === "stock"
                ? "border-brand-green bg-brand-green text-white"
                : "border-neutral-300 bg-white text-neutral-700 hover:border-brand-green/50 hover:bg-brand-green-soft/40"
            }`}
          >
            Stok &amp; Harga
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "create"}
            onClick={() => setActiveTab("create")}
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === "create"
                ? "border-brand-green bg-brand-green text-white"
                : "border-neutral-300 bg-white text-neutral-700 hover:border-brand-green/50 hover:bg-brand-green-soft/40"
            }`}
          >
            Tambah Produk
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "sales"}
            onClick={() => setActiveTab("sales")}
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === "sales"
                ? "border-brand-green bg-brand-green text-white"
                : "border-neutral-300 bg-white text-neutral-700 hover:border-brand-green/50 hover:bg-brand-green-soft/40"
            }`}
          >
            Laporan Penjualan
          </button>
        </div>

        <a
          href="/orders"
          className="text-sm font-semibold text-brand-green hover:underline"
        >
          Kelola Semua Pesanan →
        </a>
      </div>

      {activeTab === "stock" ? (
        <StockAdjustmentForm
          initialProducts={initialProducts}
          initialError={initialProductsError}
        />
      ) : activeTab === "create" ? (
        <CreateProductForm />
      ) : (
        <SalesReportSection
          initialReport={initialReport}
          initialError={initialReportError}
        />
      )}
    </div>
  );
}

export default function AdminDashboard(props: AdminDashboardProps) {
  return (
    <Providers>
      <AdminDashboardInner {...props} />
    </Providers>
  );
}
