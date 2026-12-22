import mongoose, { Schema, Document, Model } from 'mongoose';
import type {
  UserProfile,
  SubscriptionPlan,
  SubscriptionOrder,
  ChatThread,
  PlatformSettings,
} from '../types';

// ==================== CLIENT ACCOUNT SYSTEM ====================

// Client Account Schema - For customer registration and authentication
export interface IClientAccount extends Document {
  id: string;
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  passwordSalt: string;
  accountStatus: 'pending_activation' | 'active' | 'suspended';
  hasActiveSubscription: boolean;
  lastSubscriptionCheck: string;
  createdAt: string;
  activatedAt?: string;
  markedForDeletionAt?: string; // When account was marked for auto-deletion
}

const ClientAccountSchema = new Schema<IClientAccount>({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  phone: { type: String },
  passwordHash: { type: String, required: true },
  passwordSalt: { type: String, required: true },
  accountStatus: { 
    type: String, 
    enum: ['pending_activation', 'active', 'suspended'], 
    default: 'pending_activation',
    index: true
  },
  hasActiveSubscription: { type: Boolean, default: false, index: true },
  lastSubscriptionCheck: { type: String, required: true },
  createdAt: { type: String, required: true, index: true },
  activatedAt: { type: String },
  markedForDeletionAt: { type: String, index: true },
});

// Pending Subscription Schema - For initial subscription requests before activation
export interface IPendingSubscription extends Document {
  id: string;
  clientAccountId: string;
  orderNumber: string;
  planId: string;
  planTitle: string;
  priceUsdt: number;
  durationDays: number;
  paymentProofUrl: string; // Data URL or cloud URL of payment screenshot
  binanceTxId?: string;
  customerNote?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string; // Admin ID who reviewed
}

const PendingSubscriptionSchema = new Schema<IPendingSubscription>({
  id: { type: String, required: true, unique: true, index: true },
  clientAccountId: { type: String, required: true, index: true },
  orderNumber: { type: String, required: true, unique: true },
  planId: { type: String, required: true },
  planTitle: { type: String, required: true },
  priceUsdt: { type: Number, required: true },
  durationDays: { type: Number, required: true },
  paymentProofUrl: { type: String, required: true },
  binanceTxId: { type: String },
  customerNote: { type: String },
  status: { 
    type: String, 
    enum: ['pending', 'approved', 'rejected'], 
    default: 'pending',
    index: true
  },
  adminNote: { type: String },
  createdAt: { type: String, required: true, index: true },
  reviewedAt: { type: String },
  reviewedBy: { type: String },
});

// Admin Account Schema - Separate from client accounts
export interface IAdminAccount extends Document {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  permissions: string[]; // e.g., ['manage_orders', 'manage_users', 'view_analytics']
  createdAt: string;
  lastLoginAt?: string;
}

const AdminAccountSchema = new Schema<IAdminAccount>({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  passwordHash: { type: String, required: true },
  passwordSalt: { type: String, required: true },
  permissions: [{ type: String }],
  createdAt: { type: String, required: true },
  lastLoginAt: { type: String },
});

// ==================== LEGACY USER SCHEMA (KEEP FOR COMPATIBILITY) ====================

// User Schema - Legacy, kept for backward compatibility
export interface IUser extends Document {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'customer';
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

const UserSchema = new Schema<IUser>({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, default: '' },
  role: { type: String, enum: ['admin', 'customer'], required: true },
  passwordHash: { type: String, required: true },
  passwordSalt: { type: String, required: true },
  createdAt: { type: String, required: true },
});

// Plan Schema
export interface IPlan extends Document {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  priceUsdt: number;
  durationDays: number;
  renewable: boolean;
  displayOrder?: number;
  channelsCount: number;
  vodCount: number;
  quality: string;
  devicesCount: number;
  imageUrl: string;
  features: string[];
  salesCount: number;
  active: boolean;
  createdAt: string;
}

const PlanSchema = new Schema<IPlan>({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  subtitle: { type: String, required: true },
  category: { type: String, required: true },
  priceUsdt: { type: Number, required: true },
  durationDays: { type: Number, required: true },
  renewable: { type: Boolean, required: true },
  displayOrder: { type: Number, default: 1 },
  channelsCount: { type: Number, required: true },
  vodCount: { type: Number, required: true },
  quality: { type: String, required: true },
  devicesCount: { type: Number, required: true },
  imageUrl: { type: String, required: true },
  features: [{ type: String }],
  salesCount: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
  createdAt: { type: String, required: true },
});

// Order Schema
export interface IOrder extends Document {
  id: string;
  userId: string;
  planId: string;
  planTitle: string;
  quantity: number;
  durationDays: number;
  priceUsdt: number;
  promoCode?: string;
  discountPercent?: number;
  amountPaidUsdt: number;
  paymentProofUrl?: string;
  status: 'pending' | 'active' | 'cancelled' | 'expired' | 'rejected';
  createdAt: string;
  activatedAt?: string;
  expiresAt?: string;
  rejectionReason?: string;
  credentials?: {
    username?: string;
    password?: string;
    serverUrl?: string;
    macAddress?: string;
  };
}

const OrderSchema = new Schema<IOrder>({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  planId: { type: String, required: true },
  planTitle: { type: String, required: true },
  quantity: { type: Number, required: true },
  durationDays: { type: Number, required: true },
  priceUsdt: { type: Number, required: true },
  promoCode: { type: String },
  discountPercent: { type: Number },
  amountPaidUsdt: { type: Number, required: true },
  paymentProofUrl: { type: String },
  status: { 
    type: String, 
    enum: ['pending', 'active', 'cancelled', 'expired', 'rejected'], 
    required: true 
  },
  createdAt: { type: String, required: true },
  activatedAt: { type: String },
  expiresAt: { type: String },
  rejectionReason: { type: String },
  credentials: {
    username: { type: String },
    password: { type: String },
    serverUrl: { type: String },
    macAddress: { type: String },
  },
});

// Chat Schema
export interface IChat extends Document {
  id: string;
  userId: string;
  orderId?: string;
  messages: Array<{
    id: string;
    sender: 'customer' | 'admin';
    text: string;
    timestamp: string;
  }>;
  status: 'open' | 'closed';
  createdAt: string;
  updatedAt: string;
}

const ChatSchema = new Schema<IChat>({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  orderId: { type: String },
  messages: [{
    id: { type: String, required: true },
    sender: { type: String, enum: ['customer', 'admin'], required: true },
    text: { type: String, required: true },
    timestamp: { type: String, required: true },
  }],
  status: { type: String, enum: ['open', 'closed'], required: true },
  createdAt: { type: String, required: true },
  updatedAt: { type: String, required: true },
});

// ==================== CLIENT-ADMIN CHAT SCHEMA ====================

export interface IClientChat extends Document {
  id: string;
  clientAccountId: string;
  messages: Array<{
    id: string;
    senderId: string;
    senderType: 'client' | 'admin';
    senderName: string;
    text: string;
    createdAt: string;
  }>;
  unreadByAdmin: number;
  unreadByClient: number;
  lastMessageAt: string;
  createdAt: string;
  updatedAt: string;
}

const ClientChatSchema = new Schema<IClientChat>({
  id: { type: String, required: true, unique: true },
  clientAccountId: { type: String, required: true, unique: true, index: true },
  messages: [{
    id: { type: String, required: true },
    senderId: { type: String, required: true },
    senderType: { type: String, enum: ['client', 'admin'], required: true },
    senderName: { type: String, required: true },
    text: { type: String, required: true },
    createdAt: { type: String, required: true },
  }],
  unreadByAdmin: { type: Number, default: 0 },
  unreadByClient: { type: Number, default: 0 },
  lastMessageAt: { type: String, required: true },
  createdAt: { type: String, required: true },
  updatedAt: { type: String, required: true },
});

// PromoCode Schema
export interface IPromoCode extends Document {
  id: string;
  code: string;
  discountPercent: number;
  active: boolean;
  createdAt: string;
}

const PromoCodeSchema = new Schema<IPromoCode>({
  id: { type: String, required: true, unique: true },
  code: { type: String, required: true, unique: true },
  discountPercent: { type: Number, required: true },
  active: { type: Boolean, default: true },
  createdAt: { type: String, required: true },
});

// Settings Schema (single document)
export interface ISettings extends Document {
  authSecret: string;
  brandName: string;
  binancePayId: string;
  binanceWalletNote: string;
  binanceQrImageUrl: string;
  telegramUrl: string;
  youtubeUrl: string;
  facebookUrl: string;
  supportEmail: string;
  promoBannerEnabled: boolean;
  promoBannerTitle: string;
  heroMediaUrl?: string;
  heroMediaType?: 'video' | 'gif' | 'image' | 'youtube';
  heroMediaUpdatedAt?: number;
  currency?: 'USD' | 'EUR' | 'TND';
  currencyRates?: {
    USD: number;
    EUR: number;
    TND: number;
  };
  paypalEnabled?: boolean;
  paypalMode?: 'sandbox' | 'live';
  paypalClientId?: string;
  paypalClientSecret?: string;
}

const SettingsSchema = new Schema<ISettings>({
  authSecret: { type: String, required: true },
  brandName: { type: String, required: true },
  binancePayId: { type: String, required: true },
  binanceWalletNote: { type: String, required: true },
  binanceQrImageUrl: { type: String, required: true },
  telegramUrl: { type: String, required: true },
  youtubeUrl: { type: String, required: true },
  facebookUrl: { type: String, required: true },
  supportEmail: { type: String, required: true },
  promoBannerEnabled: { type: Boolean, default: true },
  promoBannerTitle: { type: String, default: '' },
  heroMediaUrl: { type: String, default: 'https://www.youtube.com/embed/aiEFR0g2UPo' },
  heroMediaType: { type: String, enum: ['video', 'gif', 'image', 'youtube'], default: 'youtube' },
  heroMediaUpdatedAt: { type: Number, default: 0 },
  currency: { type: String, enum: ['USD', 'EUR', 'TND'], default: 'USD' },
  currencyRates: {
    USD: { type: Number, default: 1 },
    EUR: { type: Number, default: 0.94 },
    TND: { type: Number, default: 3.12 },
  },
  paypalEnabled: { type: Boolean, default: false },
  paypalMode: { type: String, enum: ['sandbox', 'live'], default: 'sandbox' },
  paypalClientId: { type: String, default: '' },
  paypalClientSecret: { type: String, default: '' },
});

// Visitors Schema (for tracking)
export interface IVisitor extends Document {
  date: string; // 'YYYY-MM-DD' format
  count: number;
  sessions: string[]; // array of session IDs
  type: 'daily' | 'monthly' | 'yearly';
}

const VisitorSchema = new Schema<IVisitor>({
  date: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  sessions: [{ type: String }],
  type: { type: String, enum: ['daily', 'monthly', 'yearly'], required: true },
});

// Translation Cache Schema
export interface ITranslationCache extends Document {
  langCode: string;
  signature: string;
  strings: any; // Changed from Map to any (will store as object)
  plans: any; // Changed from Map to any
  walletNote: string;
  rtl: boolean;
  updatedAt: string;
}

const TranslationCacheSchema = new Schema<ITranslationCache>({
  langCode: { type: String, required: true, unique: true },
  signature: { type: String, required: true },
  strings: { type: Schema.Types.Mixed, default: {} }, // Store as plain object
  plans: { type: Schema.Types.Mixed, default: {} }, // Store as plain object
  walletNote: { type: String, default: '' },
  rtl: { type: Boolean, default: false },
  updatedAt: { type: String, required: true },
});

// Analytics Session Schema - Track individual visitor sessions
export interface IAnalyticsSession extends Document {
  sessionId: string; // Unique session identifier
  userId?: string; // If logged in
  ipAddress: string;
  userAgent: string;
  country?: string;
  city?: string;
  device: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  os: string;
  language: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  startedAt: string;
  endedAt?: string;
  duration?: number; // in seconds
  pageViews: number;
  hasInteraction: boolean; // Did user interact (click, scroll, etc.)
  hasConversion: boolean; // Did user complete action (purchase, signup, etc.)
  bounced: boolean; // Left without interaction
}

const AnalyticsSessionSchema = new Schema<IAnalyticsSession>({
  sessionId: { type: String, required: true, unique: true, index: true },
  userId: { type: String, index: true },
  ipAddress: { type: String, required: true },
  userAgent: { type: String, required: true },
  country: { type: String, index: true },
  city: { type: String },
  device: { type: String, enum: ['desktop', 'mobile', 'tablet'], required: true },
  browser: { type: String, required: true },
  os: { type: String, required: true },
  language: { type: String, required: true },
  referrer: { type: String },
  utmSource: { type: String, index: true },
  utmMedium: { type: String },
  utmCampaign: { type: String },
  startedAt: { type: String, required: true, index: true },
  endedAt: { type: String },
  duration: { type: Number },
  pageViews: { type: Number, default: 0 },
  hasInteraction: { type: Boolean, default: false },
  hasConversion: { type: Boolean, default: false },
  bounced: { type: Boolean, default: false },
});

// Analytics Page View Schema - Track page visits
export interface IAnalyticsPageView extends Document {
  sessionId: string;
  pageUrl: string;
  pageTitle: string;
  timestamp: string;
  timeOnPage?: number; // in seconds
}

const AnalyticsPageViewSchema = new Schema<IAnalyticsPageView>({
  sessionId: { type: String, required: true, index: true },
  pageUrl: { type: String, required: true, index: true },
  pageTitle: { type: String, required: true },
  timestamp: { type: String, required: true, index: true },
  timeOnPage: { type: Number },
});

// Analytics Event Schema - Track user interactions
export interface IAnalyticsEvent extends Document {
  sessionId: string;
  eventType: 'click' | 'scroll' | 'form_submit' | 'plan_view' | 'plan_select' | 'purchase_start' | 'purchase_complete' | 'chat_open' | 'custom';
  eventCategory: string;
  eventAction: string;
  eventLabel?: string;
  eventValue?: number;
  pageUrl: string;
  timestamp: string;
  metadata?: any;
}

const AnalyticsEventSchema = new Schema<IAnalyticsEvent>({
  sessionId: { type: String, required: true, index: true },
  eventType: { 
    type: String, 
    enum: ['click', 'scroll', 'form_submit', 'plan_view', 'plan_select', 'purchase_start', 'purchase_complete', 'chat_open', 'custom'],
    required: true,
    index: true
  },
  eventCategory: { type: String, required: true, index: true },
  eventAction: { type: String, required: true },
  eventLabel: { type: String },
  eventValue: { type: Number },
  pageUrl: { type: String, required: true },
  timestamp: { type: String, required: true, index: true },
  metadata: { type: Schema.Types.Mixed },
});

// Analytics Daily Summary Schema - Aggregated daily statistics
export interface IAnalyticsDailySummary extends Document {
  date: string; // YYYY-MM-DD format
  totalVisitors: number;
  totalSessions: number;
  totalPageViews: number;
  uniqueVisitors: number;
  newVisitors: number;
  returningVisitors: number;
  totalInteractions: number;
  totalConversions: number;
  bounceRate: number; // percentage
  avgSessionDuration: number; // seconds
  avgPageViewsPerSession: number;
  topPages: Array<{
    url: string;
    views: number;
  }>;
  topCountries: Array<{
    country: string;
    visitors: number;
  }>;
  deviceBreakdown: {
    desktop: number;
    mobile: number;
    tablet: number;
  };
  browserBreakdown: Array<{
    browser: string;
    count: number;
  }>;
  topReferrers: Array<{
    referrer: string;
    count: number;
  }>;
  conversionRate: number; // percentage
}

const AnalyticsDailySummarySchema = new Schema<IAnalyticsDailySummary>({
  date: { type: String, required: true, unique: true, index: true },
  totalVisitors: { type: Number, default: 0 },
  totalSessions: { type: Number, default: 0 },
  totalPageViews: { type: Number, default: 0 },
  uniqueVisitors: { type: Number, default: 0 },
  newVisitors: { type: Number, default: 0 },
  returningVisitors: { type: Number, default: 0 },
  totalInteractions: { type: Number, default: 0 },
  totalConversions: { type: Number, default: 0 },
  bounceRate: { type: Number, default: 0 },
  avgSessionDuration: { type: Number, default: 0 },
  avgPageViewsPerSession: { type: Number, default: 0 },
  topPages: [{
    url: { type: String },
    views: { type: Number },
  }],
  topCountries: [{
    country: { type: String },
    visitors: { type: Number },
  }],
  deviceBreakdown: {
    desktop: { type: Number, default: 0 },
    mobile: { type: Number, default: 0 },
    tablet: { type: Number, default: 0 },
  },
  browserBreakdown: [{
    browser: { type: String },
    count: { type: Number },
  }],
  topReferrers: [{
    referrer: { type: String },
    count: { type: Number },
  }],
  conversionRate: { type: Number, default: 0 },
});

// Permanent Revenue Ledger - Never deleted by account/chat/analytics cleanup
export interface IRevenueLedger extends Document {
  orderId: string;
  orderNumber: string;
  planTitle: string;
  userName: string;
  userEmail: string;
  amountUsdt: number;
  activatedAt: string;
}

const RevenueLedgerSchema = new Schema<IRevenueLedger>({
  orderId: { type: String, required: true, unique: true, index: true },
  orderNumber: { type: String, required: true },
  planTitle: { type: String, required: true },
  userName: { type: String, default: '' },
  userEmail: { type: String, default: '' },
  amountUsdt: { type: Number, required: true },
  activatedAt: { type: String, required: true, index: true },
});

// Store Snapshot Schema - Persists legacy store data in MongoDB for cloud deployments
export interface IStoreSnapshot extends Document {
  key: string;
  data: Record<string, any>;
  updatedAt: string;
}

const StoreSnapshotSchema = new Schema<IStoreSnapshot>({
  key: { type: String, required: true, unique: true, index: true },
  data: { type: Schema.Types.Mixed, required: true },
  updatedAt: { type: String, required: true },
});

// Export models
export const StoreSnapshot: Model<IStoreSnapshot> =
  mongoose.models.StoreSnapshot || mongoose.model<IStoreSnapshot>('StoreSnapshot', StoreSnapshotSchema);
export const RevenueLedger: Model<IRevenueLedger> =
  mongoose.models.RevenueLedger || mongoose.model<IRevenueLedger>('RevenueLedger', RevenueLedgerSchema);
export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
export const Plan: Model<IPlan> = mongoose.models.Plan || mongoose.model<IPlan>('Plan', PlanSchema);
export const Order: Model<IOrder> = mongoose.models.Order || mongoose.model<IOrder>('Order', OrderSchema);
export const Chat: Model<IChat> = mongoose.models.Chat || mongoose.model<IChat>('Chat', ChatSchema);
export const ClientChat: Model<IClientChat> = mongoose.models.ClientChat || mongoose.model<IClientChat>('ClientChat', ClientChatSchema);
export const PromoCode: Model<IPromoCode> = mongoose.models.PromoCode || mongoose.model<IPromoCode>('PromoCode', PromoCodeSchema);
export const Settings: Model<ISettings> = mongoose.models.Settings || mongoose.model<ISettings>('Settings', SettingsSchema);
export const Visitor: Model<IVisitor> = mongoose.models.Visitor || mongoose.model<IVisitor>('Visitor', VisitorSchema);
export const TranslationCache: Model<ITranslationCache> = mongoose.models.TranslationCache || mongoose.model<ITranslationCache>('TranslationCache', TranslationCacheSchema);
export const AnalyticsSession: Model<IAnalyticsSession> = mongoose.models.AnalyticsSession || mongoose.model<IAnalyticsSession>('AnalyticsSession', AnalyticsSessionSchema);
export const AnalyticsPageView: Model<IAnalyticsPageView> = mongoose.models.AnalyticsPageView || mongoose.model<IAnalyticsPageView>('AnalyticsPageView', AnalyticsPageViewSchema);
export const AnalyticsEvent: Model<IAnalyticsEvent> = mongoose.models.AnalyticsEvent || mongoose.model<IAnalyticsEvent>('AnalyticsEvent', AnalyticsEventSchema);
export const AnalyticsDailySummary: Model<IAnalyticsDailySummary> = mongoose.models.AnalyticsDailySummary || mongoose.model<IAnalyticsDailySummary>('AnalyticsDailySummary', AnalyticsDailySummarySchema);

// New Client Account System Models
export const ClientAccount: Model<IClientAccount> = mongoose.models.ClientAccount || mongoose.model<IClientAccount>('ClientAccount', ClientAccountSchema);
export const PendingSubscription: Model<IPendingSubscription> = mongoose.models.PendingSubscription || mongoose.model<IPendingSubscription>('PendingSubscription', PendingSubscriptionSchema);
export const AdminAccount: Model<IAdminAccount> = mongoose.models.AdminAccount || mongoose.model<IAdminAccount>('AdminAccount', AdminAccountSchema);
