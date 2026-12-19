import { useState } from "react";
import Providers from "../Providers";
import { Button } from "../ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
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
    <Tabs
      value={activeTab}
      onValueChange={(value) => setActiveTab(value as AdminTab)}
      className="space-y-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <TabsList aria-label="Menu Admin" className="w-full sm:w-auto">
          <TabsTrigger value="stock" className="flex-1 sm:flex-initial">
            Stok &amp; Harga
          </TabsTrigger>
          <TabsTrigger value="create" className="flex-1 sm:flex-initial">
            Tambah Produk
          </TabsTrigger>
          <TabsTrigger value="sales" className="flex-1 sm:flex-initial">
            Laporan Penjualan
          </TabsTrigger>
        </TabsList>

        <Button asChild variant="outline" size="sm">
          <a href="/orders">Kelola Semua Pesanan</a>
        </Button>
      </div>

      <TabsContent value="stock">
        <StockAdjustmentForm
          initialProducts={initialProducts}
          initialError={initialProductsError}
        />
      </TabsContent>

      <TabsContent value="create">
        <CreateProductForm />
      </TabsContent>

      <TabsContent value="sales">
        <SalesReportSection
          initialReport={initialReport}
          initialError={initialReportError}
        />
      </TabsContent>
    </Tabs>
  );
}

export default function AdminDashboard(props: AdminDashboardProps) {
  return (
    <Providers>
      <AdminDashboardInner {...props} />
    </Providers>
  );
}
