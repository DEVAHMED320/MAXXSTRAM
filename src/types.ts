export type PlanCategory = 'top' | 'popular' | 'new' | 'standard';

export interface SubscriptionPlan {
  id: string;
  title: string;
  subtitle: string;
  category: PlanCategory;
  priceUsdt: number;
  durationDays: number;
  renewable: boolean;
  channelsCount: number;
  vodCount: number;
  quality: string;
  devicesCount: number;
  imageUrl: string;
  features: string[];
  salesCount: number;
  active: boolean;
  createdAt: string;
  displayOrder?: number; // Ordre d'affichage
}

export type OrderStatus = 'pending' | 'active' | 'rejected';

export interface AccountCredentials {
  slotIndex: number;
  activationCode: string;
  xtreamHost: string;
  xtreamUser: string;
  xtreamPass: string;
  m3uUrl: string;
}

export interface PromoCode {
  id: string;
  code: string;
  discountPercent: number;
  active: boolean;
  usageCount: number;
  createdAt: string;
}

export interface PublicPromoInfo {
  id: string;
  code: string;
  discountPercent: number;
}

export interface SubscriptionOrder {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userEmail: string;
  planId: string;
  planTitle: string;
  quantity?: number;
  unitPriceUsdt?: number;
  subtotalUsdt?: number;
  promoCode?: string;
  discountPercent?: number;
  discountAmountUsdt?: number;
  amountUsdt: number;
  durationDays: number;
  isRenewal: boolean;
  parentOrderId?: string;
  binanceTxId: string;
  paymentProofDataUrl: string;
  paymentMethod?: 'binance' | 'paypal';
  paypalOrderId?: string;
  paypalCaptureId?: string;
  paypalPayerEmail?: string;
  paypalStatus?: string;
  paypalCurrency?: string;
  paypalPaidAmount?: number;
  customerNote: string;
  status: OrderStatus;
  activationCode?: string;
  xtreamHost?: string;
  xtreamUser?: string;
  xtreamPass?: string;
  m3uUrl?: string;
  accounts?: AccountCredentials[];
  adminNote?: string;
  activationGuide?: string; // دليل الاستخدام من الأدمن
  welcomeMessage?: string; // رسالة ترحيب من الأدمن
  credentialsUnlocked?: boolean; // هل تم فتح الأكواد من قبل العميل
  lastCredentialsView?: string; // آخر مرة شاهد فيها العميل الأكواد
  createdAt: string;
  verifiedAt?: string;
  activatedAt?: string;
  expiresAt?: string;
}

export interface ClientOrderView extends SubscriptionOrder {
  daysRemaining: number;
  daysElapsed: number;
  totalDays: number;
  progressPercent: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  createdAt: string;
}

export type SupportedCurrency = 'USD' | 'EUR' | 'TND';

export type CurrencyRates = Record<SupportedCurrency, number>;

export interface PlatformSettings {
  brandName: string;
  binancePayId: string;
  binanceWalletNote: string;
  binanceQrImageUrl: string;
  telegramUrl: string;
  youtubeUrl?: string;
  facebookUrl?: string;
  supportEmail: string;
  promoBannerEnabled?: boolean;
  promoBannerTitle?: string;
  heroMediaUrl?: string;
  heroMediaType?: 'video' | 'gif' | 'image' | 'youtube';
  heroMediaUpdatedAt?: number;
  currency?: SupportedCurrency;
  currencyRates?: CurrencyRates;
  paypalEnabled?: boolean;
  paypalMode?: 'sandbox' | 'live';
  paypalClientId?: string;
  paypalClientSecret?: string;
  paypalHasSecret?: boolean;
}

export interface ChatMessage {
  id: string;
  senderRole: 'visitor' | 'admin';
  senderName: string;
  text: string;
  createdAt: string;
}

export interface ChatThread {
  id: string;
  visitorName: string;
  visitorEmail?: string;
  userId?: string;
  unreadByAdmin: number;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface VisitorAnalytics {
  today: number;
  thisMonth: number;
  thisYear: number;
  totalAllTime: number;
  dailySeries: { date: string; count: number }[];
  monthlySeries: { month: string; count: number }[];
}

export interface AdminOverviewData {
  visitors: VisitorAnalytics;
  subscriptions: {
    totalSold: number;
    pendingCount: number;
    activeCount: number;
    currentlyActiveCount?: number;
    rejectedCount: number;
    totalRevenueUsdt: number;
    recentActivatedSubscriptions?: Array<{
      orderId: string;
      orderNumber: string;
      planTitle: string;
      userName: string;
      userEmail: string;
      amountUsdt: number;
      activatedAt: string;
    }>;
  };
}

// ==================== CLIENT ACCOUNT SYSTEM TYPES ====================

export interface ClientAccount {
  id: string;
  name: string;
  email: string;
  phone?: string;
  accountStatus: 'pending_activation' | 'active' | 'suspended';
  hasActiveSubscription: boolean;
  lastSubscriptionCheck?: string;
  createdAt: string;
  activatedAt?: string;
  markedForDeletionAt?: string;
  totalOrders?: number;
  activeOrders?: number;
}

export interface ClientAccountDetails extends ClientAccount {
  orders: ClientOrderView[];
  chatThreadId?: string;
  unreadMessages?: number;
}

export interface PendingSubscription {
  id: string;
  clientAccountId: string;
  orderNumber: string;
  planId: string;
  planTitle: string;
  priceUsdt: number;
  durationDays: number;
  paymentProofUrl: string;
  binanceTxId?: string;
  customerNote?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  permissions: string[];
  createdAt: string;
  lastLoginAt?: string;
}

export interface ClientAuthResponse {
  account: ClientAccount;
  token: string;
}

export interface AdminAuthResponse {
  admin: AdminAccount;
  token: string;
}

export interface AccountDeletionStatus {
  totalAccounts: number;
  markedForDeletion: number;
  deletedToday: number;
  nextCleanupAt: string;
}

// ==================== CLIENT-ADMIN CHAT SYSTEM ====================

export interface ClientChatMessage {
  id: string;
  senderId: string;
  senderType: 'client' | 'admin';
  senderName: string;
  text: string;
  createdAt: string;
}

export interface ClientChatThread {
  id: string;
  clientAccountId: string;
  clientName: string;
  clientEmail: string;
  messages: ClientChatMessage[];
  unreadByAdmin: number;
  unreadByClient: number;
  lastMessageAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientChatSummary {
  clientAccountId: string;
  clientName: string;
  clientEmail: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadByAdmin: number;
  hasActiveSubscription: boolean;
  accountStatus: 'pending_activation' | 'active' | 'suspended';
}
