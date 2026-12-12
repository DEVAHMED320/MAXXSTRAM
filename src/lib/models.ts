import mongoose, { Schema, Document, Model } from 'mongoose';
import type {
  UserProfile,
  SubscriptionPlan,
  SubscriptionOrder,
  ChatThread,
  PromoCode,
  PlatformSettings,
} from '../types';

// User Schema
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

// Export models
export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
export const Plan: Model<IPlan> = mongoose.models.Plan || mongoose.model<IPlan>('Plan', PlanSchema);
export const Order: Model<IOrder> = mongoose.models.Order || mongoose.model<IOrder>('Order', OrderSchema);
export const Chat: Model<IChat> = mongoose.models.Chat || mongoose.model<IChat>('Chat', ChatSchema);
export const PromoCode: Model<IPromoCode> = mongoose.models.PromoCode || mongoose.model<IPromoCode>('PromoCode', PromoCodeSchema);
export const Settings: Model<ISettings> = mongoose.models.Settings || mongoose.model<ISettings>('Settings', SettingsSchema);
export const Visitor: Model<IVisitor> = mongoose.models.Visitor || mongoose.model<IVisitor>('Visitor', VisitorSchema);
export const TranslationCache: Model<ITranslationCache> = mongoose.models.TranslationCache || mongoose.model<ITranslationCache>('TranslationCache', TranslationCacheSchema);
