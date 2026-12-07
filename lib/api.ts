const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("datacrux_token");
}

export function setToken(token: string) {
  localStorage.setItem("datacrux_token", token);
}

export function setRole(role: string) {
  localStorage.setItem("datacrux_role", role);
}

export function getRole(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("datacrux_role");
}

export function clearToken() {
  localStorage.removeItem("datacrux_token");
  localStorage.removeItem("datacrux_role");
}

export function isLoggedIn(): boolean {
  return !!getToken();
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      message = Array.isArray(body.message) ? body.message.join(", ") : body.message || message;
    } catch {
      // response wasn't JSON - keep the generic message
    }
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

// --- Auth ---
export function login(email: string, password: string) {
  return request<{ accessToken: string; admin: { clientId: string; email: string; role: string } }>(
    "/auth/login",
    { method: "POST", body: JSON.stringify({ email, password }) },
  );
}

// --- Products ---
export interface Product {
  id: string;
  name: string;
  description: string | null;
  specifications: string | null;
  category: string | null;
  price: string;
  minPrice: string;
  available: boolean;
  imageUrl: string | null;
  imageUrls: string[];
  isService: boolean;
  createdAt: string;
}

export interface ProductUsage {
  count: number;
  limit: number | null;
}

export function getProducts() {
  return request<Product[]>("/products");
}

export function getProductUsage() {
  return request<ProductUsage>("/products/usage");
}

export function createProduct(data: {
  name: string;
  description?: string;
  specifications?: string;
  category?: string;
  price: number;
  minPrice: number;
  imageUrl?: string;
  imageUrls?: string[];
  isService?: boolean;
}) {
  return request<Product>("/products", { method: "POST", body: JSON.stringify(data) });
}

export function updateProduct(id: string, data: Partial<{
  name: string;
  description: string;
  specifications: string;
  category: string;
  price: number;
  minPrice: number;
  available: boolean;
  imageUrl: string;
  imageUrls: string[];
  isService: boolean;
}>) {
  return request<Product>(`/products/${id}`, { method: "PATCH", body: JSON.stringify(data) });
}

export function deleteProduct(id: string) {
  return request<Product>(`/products/${id}`, { method: "DELETE" });
}

// --- Orders ---
export interface OrderItem {
  id: string;
  quantity: number;
  listPrice: string;
  negotiatedPrice: string;
  product: {
    id: string;
    name: string;
    isService: boolean;
  };
}

export interface Order {
  id: string;
  customerName: string | null;
  customerPhone: string | null;
  deliveryAddress: string | null;
  scheduledAt: string | null;
  promoCodeUsed: string | null;
  subtotal: string;
  discountTotal: string;
  finalAmount: string;
  status: string;
  createdAt: string;
  items: OrderItem[];
}

export interface OrderDateFilter {
  startDate?: string;
  endDate?: string;
}

export function getOrders(filter: OrderDateFilter = {}) {
  const params = new URLSearchParams();
  if (filter.startDate) params.set("startDate", filter.startDate);
  if (filter.endDate) params.set("endDate", filter.endDate);
  const query = params.toString();
  return request<Order[]>(`/orders${query ? `?${query}` : ""}`);
}

// --- Handovers ---
export interface HandoverRequest {
  id: string;
  conversationId: string | null;
  summary: string;
  customerName: string | null;
  customerPhone: string | null;
  status: string;
  createdAt: string;
}

export function getHandovers() {
  return request<HandoverRequest[]>("/handovers");
}

// --- Analytics ---
export interface AnalyticsSummary {
  periodDays: number;
  revenue: { total: number; byDay: { date: string; revenue: number; orderCount: number }[] };
  orders: { total: number };
  conversations: { total: number };
  conversionRate: number;
  negotiation: { totalAttempts: number; approvedCount: number; approvalRate: number; avgDiscountPercent: number };
  handovers: { total: number; handoverRate: number };
}

export function getAnalyticsSummary(days: number = 30) {
  return request<AnalyticsSummary>(`/analytics/summary?days=${days}`);
}

export async function uploadImage(file: File): Promise<string> {
  const token = getToken();
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/upload-product-image", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });

  if (!res.ok) {
    let message = `Upload failed (${res.status})`;
    try {
      const body = await res.json();
      message = body.error || message;
    } catch {
      // keep generic message
    }
    throw new ApiError(message, res.status);
  }

  const data = await res.json();
  return data.url as string;
}

// --- AI Settings ---
export interface AiSettings {
  tone?: string;
  greeting?: string;
  businessDescription?: string;
  customInstructions?: string;
  deliveryFeeRange?: string;
}

export function getAiSettings() {
  return request<AiSettings>("/clients/ai-settings");
}

export function updateAiSettings(data: AiSettings) {
  return request<AiSettings>("/clients/ai-settings", { method: "PATCH", body: JSON.stringify(data) });
}

export function getApiKey() {
  return request<{ apiKey: string }>("/clients/api-key");
}

export function regenerateApiKey() {
  return request<{ apiKey: string }>("/clients/api-key/regenerate", { method: "POST" });
}

export function getWhatsappNumber() {
  return request<{ whatsappNumber: string | null }>("/clients/whatsapp-number");
}

export function updateWhatsappNumber(whatsappNumber: string) {
  return request<{ whatsappNumber: string | null }>("/clients/whatsapp-number", {
    method: "PATCH",
    body: JSON.stringify({ whatsappNumber }),
  });
}

// --- Team (a business's own owner/admin managing their own admin/staff) ---
export interface TeamMember {
  id: string;
  email: string;
  role: string;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export function getTeam() {
  return request<TeamMember[]>("/team");
}

export function addTeamMember(data: { email: string; password: string; role: "admin" | "staff" }) {
  return request<TeamMember>("/team", { method: "POST", body: JSON.stringify(data) });
}

export function setTeamMemberActive(id: string, active: boolean) {
  return request<{ id: string; active: boolean }>(`/team/${id}/active`, {
    method: "PATCH",
    body: JSON.stringify({ active }),
  });
}

export function removeTeamMember(id: string) {
  return request<{ removed: boolean }>(`/team/${id}`, { method: "DELETE" });
}

// --- Platform (Datacrux team / superadmin + platform_staff) ---
export interface PlatformClientSummary {
  id: string;
  name: string;
  plan: string | null;
  status: "active" | "trial" | "trial_expired" | "suspended";
  subscription: string;
  needsApproval: boolean;
  conversationLimit: number | null;
  conversationsThisMonth: number;
  conversationsAllTime: number;
  tokensAllTime: number;
  productLimit: number | null;
  productsUsed: number;
  trialEndsAt: string | null;
  setupFeePaid: boolean;
  ownerEmails: string[];
  createdAt: string;
}

export interface PlatformClientDetail extends PlatformClientSummary {
  whatsappNumber: string | null;
  admins: { id: string; email: string; role: string; lastLoginAt: string | null }[];
}

export function onboardClient(data: {
  businessName: string;
  ownerEmail: string;
  ownerPassword: string;
  whatsappNumber?: string;
  plan: string;
  conversationLimit?: number;
  productLimit?: number;
  subscription: "trial" | "active";
  trialDays?: number;
  setupFeePaid?: boolean;
}) {
  return request<{
    clientId: string;
    businessName: string;
    apiKey: string;
    ownerEmail: string;
    plan: string;
    subscription: string;
    trialEndsAt: string | null;
    productLimit: number | null;
    needsApproval: boolean;
  }>("/platform/clients", { method: "POST", body: JSON.stringify(data) });
}

export function listPlatformClients() {
  return request<PlatformClientSummary[]>("/platform/clients");
}

export function getPlatformClientDetail(id: string) {
  return request<PlatformClientDetail>(`/platform/clients/${id}`);
}

export function updatePlatformClient(
  id: string,
  data: Partial<{
    plan: string;
    conversationLimit: number;
    unlimited: boolean;
    productLimit: number;
    productsUnlimited: boolean;
    subscription: "trial" | "active" | "suspended";
    extendTrialDays: number;
    setupFeePaid: boolean;
  }>,
) {
  return request(`/platform/clients/${id}`, { method: "PATCH", body: JSON.stringify(data) });
}

export function approvePlatformClient(id: string) {
  return request<{ id: string; needsApproval: boolean }>(`/platform/clients/${id}/approve`, { method: "POST" });
}

export function resetAdminPassword(adminUserId: string, newPassword: string) {
  return request<{ adminUserId: string; email: string }>("/platform/reset-password", {
    method: "POST",
    body: JSON.stringify({ adminUserId, newPassword }),
  });
}

export interface PlatformOverview {
  periodDays: number;
  businesses: { active: number; trial: number; trialExpired: number; suspended: number; total: number };
  revenue: { total: number; previousPeriodTotal: number; percentChange: number | null };
  orders: { total: number };
  conversations: { total: number };
  uniqueCustomers: number;
  tokensUsed: number;
  conversionRate: number;
  negotiation: { totalAttempts: number; approvedCount: number; approvalRate: number; avgDiscountPercent: number };
  handovers: { total: number; handoverRate: number };
  highlights: {
    businessesNearLimit: { id: string; name: string; usedThisMonth: number; limit: number }[];
    trialsEndingSoon: { id: string; name: string; trialEndsAt: string; daysLeft: number }[];
  };
}

export function getPlatformOverview(days: number = 30) {
  return request<PlatformOverview>(`/platform/overview?days=${days}`);
}

// --- Platform Staff (Datacrux's own internal team) ---
export interface PlatformStaffMember {
  id: string;
  email: string;
  active: boolean;
  permissions: { suspendBusiness?: boolean; changePlan?: boolean; resetPassword?: boolean; extendTrial?: boolean };
  lastLoginAt: string | null;
  createdAt: string;
}

export function getPlatformStaff() {
  return request<PlatformStaffMember[]>("/platform-staff");
}

export function createPlatformStaff(data: {
  email: string;
  password: string;
  suspendBusiness?: boolean;
  changePlan?: boolean;
  resetPassword?: boolean;
  extendTrial?: boolean;
}) {
  return request<PlatformStaffMember>("/platform-staff", { method: "POST", body: JSON.stringify(data) });
}

export function updatePlatformStaff(
  id: string,
  data: Partial<{
    active: boolean;
    suspendBusiness: boolean;
    changePlan: boolean;
    resetPassword: boolean;
    extendTrial: boolean;
  }>,
) {
  return request<PlatformStaffMember>(`/platform-staff/${id}`, { method: "PATCH", body: JSON.stringify(data) });
}

// --- Storefront ---
export interface StorefrontSettings {
  eligible: boolean;
  enabled: boolean;
  slug: string | null;
  tagline: string | null;
  logoUrl: string | null;
  accentColor: string | null;
}

export function getMyStorefront() {
  return request<StorefrontSettings>("/storefront/me");
}

export function upsertStorefront(data: { slug: string; tagline?: string; logoUrl?: string; accentColor?: string }) {
  return request<StorefrontSettings>("/storefront", { method: "POST", body: JSON.stringify(data) });
}

export function disableStorefront() {
  return request<{ enabled: boolean }>("/storefront", { method: "DELETE" });
}

export interface TrackingPlatform {
  key: string;
  label: string;
  placeholder: string;
  trackingId: string;
}

export function getTrackingPlatforms() {
  return request<TrackingPlatform[]>("/storefront/tracking");
}

export function saveTrackingPlatform(platform: string, trackingId: string) {
  return request<TrackingPlatform[]>("/storefront/tracking", {
    method: "PATCH",
    body: JSON.stringify({ platform, trackingId }),
  });
}

// --- Applications (AMARA's application-form collection) ---
export interface ApplicationFormField {
  id?: string;
  label: string;
}

export interface ApplicationForm {
  title: string | null;
  description: string | null;
  fields: ApplicationFormField[];
}

export interface ApplicationSubmission {
  id: string;
  createdAt: string;
  answers: { label: string; value: string }[];
}

export function getApplicationForm() {
  return request<ApplicationForm>("/applications/form");
}

export function updateApplicationForm(data: ApplicationForm) {
  return request<ApplicationForm>("/applications/form", { method: "PATCH", body: JSON.stringify(data) });
}

export function getApplicationSubmissions() {
  return request<ApplicationSubmission[]>("/applications/submissions");
}

export async function exportApplicationSubmissionsCsv(): Promise<void> {
  const token = getToken();
  const res = await fetch(`${API_URL}/applications/submissions/export`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) {
    throw new ApiError("Couldn't export submissions.", res.status);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "applications.csv";
  a.click();
  URL.revokeObjectURL(url);
}

// --- Promo Codes ---
export interface PromoCode {
  id: string;
  code: string;
  discountPercent: string | null;
  discountAmount: string | null;
  active: boolean;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  createdAt: string;
}

export function getPromoCodes() {
  return request<PromoCode[]>("/promo-codes");
}

export function createPromoCode(data: {
  code: string;
  discountPercent?: number;
  discountAmount?: number;
  maxUses?: number;
  expiresAt?: string;
}) {
  return request<PromoCode>("/promo-codes", { method: "POST", body: JSON.stringify(data) });
}

export function updatePromoCode(id: string, data: Partial<{ active: boolean; maxUses: number; expiresAt: string }>) {
  return request<PromoCode>(`/promo-codes/${id}`, { method: "PATCH", body: JSON.stringify(data) });
}

export function deletePromoCode(id: string) {
  return request<{ removed: boolean }>(`/promo-codes/${id}`, { method: "DELETE" });
}

// --- Ad Copy generation ---
export interface AdCopyUsage {
  usedToday: number;
  limit: number | null;
}

export function getAdCopyUsage() {
  return request<AdCopyUsage>("/ad-copy/usage");
}

export function generateAdCopy(productId: string, platform?: string) {
  return request<{ caption: string; usedToday: number; limit: number | null }>("/ad-copy/generate", {
    method: "POST",
    body: JSON.stringify({ productId, platform }),
  });
}
