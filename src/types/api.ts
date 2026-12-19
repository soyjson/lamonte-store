// api.ts — kontrak API Lamonte Backend (Hono). Salin apa adanya ke repo Astro.
// Semua uang = integer IDR. Semua tanggal = string ISO 8601.

export type ISODateString = string;

export type UserRole = "customer" | "reseller" | "admin";
export type OrderStatus = "pending_payment" | "paid" | "expired" | "cancelled";

/* ---------- Umum ---------- */

export interface ApiErrorBody {
  error: string;
  /** Ada pada 400 validasi Zod. */
  details?: {
    formErrors: string[];
    fieldErrors: Record<string, string[] | undefined>;
  };
}

/* ---------- Auth ---------- */

export interface LoginRequest {
  email: string; // server men-trim dan lowercase
  password: string; // 1–128 karakter
}

export interface RegisterRequest {
  name: string; // 2–100 karakter
  email: string;
  password: string; // 8–128 karakter
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string; // 8–128 karakter
}

export interface AuthMessageResponse {
  data: {
    message: string;
  };
}

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface LoginResponse {
  data: {
    token: string;
    expiresAt: ISODateString; // sekitar 1 jam dari sekarang
    user: AuthUser;
  };
}

export interface MeResponse {
  data: AuthUser;
}

/* ---------- Products ---------- */

export interface PriceTier {
  minQty: number;
  unitPrice: number;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  slug: string;
  category: string;
  isPackage: boolean;
  minOrderQty: number;
  basePrice: number;
  stock: number;
  isActive: boolean;
  createdAt: ISODateString;
  /** Urut minQty naik. */
  tiers: PriceTier[];
  /** Opsional: total unit terjual pada order paid (saat query sort=bestseller). */
  soldCount?: number;
}

export interface ProductListQuery {
  page?: number; // default 1
  limit?: number; // default 10, maks 50
  category?: string; // exact match
  isPackage?: "true" | "false";
  search?: string; // nama atau sku, case-insensitive
  sort?: "bestseller";
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProductListResponse {
  data: Product[];
  meta: PaginationMeta;
}

export interface ProductResponse {
  data: Product;
}

/* ---------- Orders ---------- */

export interface CheckoutItem {
  productId: number;
  quantity: number;
  /** Diabaikan server. Jangan dikirim. */
  unitPrice?: never;
}

export interface CheckoutRequest {
  /** 5–500 karakter */
  shippingAddress: string;
  /** Minimal 1 item. productId duplikat digabung server. */
  items: CheckoutItem[];
  /** Regex ^[A-Za-z0-9_-]{3,32}$ ; dinormalisasi ke UPPERCASE */
  voucherCode?: string;
  affiliateCode?: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number;
  status: OrderStatus;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  voucherId: number | null;
  affiliateCode: string | null;
  shippingAddress: string;
  createdAt: ISODateString;
  expiresAt: ISODateString;
  paidAt: ISODateString | null;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  unitPriceSnapshot: number;
  lineTotal: number;
}

export interface OrderWithItems extends Order {
  items: OrderItem[];
}

export interface CheckoutResponse {
  data: Order;
}

export interface OrderListResponse {
  data: Order[];
}

export interface OrderDetailResponse {
  data: OrderWithItems;
}

/* ---------- Chat (REST) ---------- */

export interface ChatMessage {
  id: number;
  orderId: number;
  senderId: number;
  content: string;
  readAt: ISODateString | null;
  createdAt: ISODateString;
}

export interface MessagesQuery {
  /** Ambil pesan dengan id < beforeId. Gunakan meta.nextCursor. */
  beforeId?: number;
  limit?: number; // default 20, maks 50
}

export interface MessagesPageResponse {
  /** Terbaru dulu (id menurun). */
  data: ChatMessage[];
  meta: { nextCursor: number | null; hasMore: boolean };
}

export interface MarkReadResponse {
  updatedCount: number;
}

/* ---------- Chat (WebSocket) ---------- */

/** Klien → server */
export interface WsClientMessage {
  type: "message";
  /** 1–1000 karakter (setelah trim) */
  content: string;
}

/** Server → klien */
export type WsServerFrame =
  | {
      type: "connected";
      data: { orderId: number; userId: number; role: UserRole };
    }
  | { type: "message"; data: ChatMessage }
  | { type: "read"; data: { readerId: number; messageIds: number[] } }
  | { type: "error"; message: string };

/** Kode close: 1008 = handshake ditolak / token expired. */
export const WS_CLOSE_POLICY_VIOLATION = 1008;

/* ---------- Lamona RAG Assistant ---------- */

export type LamonaDocKind = "product" | "voucher" | "kb";

export interface LamonaSource {
  kind: LamonaDocKind;
  title: string;
  url?: string;
  snippet: string;
}

export interface LamonaHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

export interface LamonaChatRequest {
  message: string;
  history?: LamonaHistoryTurn[];
}

export interface LamonaChatResponse {
  data: {
    reply: string;
    sources: LamonaSource[];
    mode: "gemini" | "fallback";
  };
}

/* ---------- Admin ---------- */

export interface StockAdjustmentRequest {
  /** Integer, bukan 0, |delta| ≤ 1_000_000. Negatif = kurangi stok. */
  delta: number;
  /** 3–200 karakter */
  reason: string;
}

export interface StockAdjustmentResponse {
  data: {
    id: number;
    sku: string;
    previousStock: number;
    stock: number;
    delta: number;
    reason: string;
  };
}

export interface CreateProductRequest {
  sku: string;
  name: string;
  slug: string;
  category: string;
  isPackage: boolean;
  minOrderQty: number;
  basePrice: number;
  stock: number;
  isActive?: boolean;
  tiers?: PriceTier[];
}

export interface UpdateProductPriceRequest {
  basePrice: number;
  tiers?: PriceTier[];
}

export interface SalesReportQuery {
  /** YYYY-MM-DD (awal hari UTC) atau ISO lengkap. Difilter berdasarkan paidAt. */
  from?: string;
  /** YYYY-MM-DD (akhir hari UTC) atau ISO lengkap. */
  to?: string;
}

export interface TopProduct {
  productId: number;
  sku: string;
  name: string;
  quantitySold: number;
  /** Dari lineTotal (sebelum diskon voucher). */
  revenue: number;
}

export interface SalesReportResponse {
  data: {
    /** Dari totalAmount (setelah diskon), hanya order paid. */
    totalRevenue: number;
    totalPaidOrders: number;
    /** Maksimal 5, urut quantitySold menurun. */
    topProducts: TopProduct[];
    period: { from: ISODateString | null; to: ISODateString | null };
  };
}

/* ---------- Server-to-server (referensi, bukan untuk browser) ---------- */

export interface PaymentWebhookRequest {
  eventId: string;
  orderNumber: string;
  status: "paid" | "expired" | "cancelled";
  /** Wajib sama dengan order.totalAmount jika status "paid". */
  paidAmount?: number;
}

export interface PaymentWebhookResponse {
  ok: true;
  idempotent: boolean;
}
