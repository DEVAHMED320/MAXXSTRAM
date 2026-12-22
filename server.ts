import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import { connectDB } from './src/lib/mongodb.ts';
import {
  convertFromUsd,
  DEFAULT_CURRENCY,
  DEFAULT_CURRENCY_RATES,
  normalizeCurrency,
  normalizeCurrencyRates,
} from './src/lib/currency.ts';
import {
  DEFAULT_HERO_YOUTUBE_URL,
  type HeroMediaKind,
  inferHeroMediaType,
  normalizeHeroMediaInput,
} from './src/lib/heroMedia.ts';
import type {
  AccountCredentials,
  AdminOverviewData,
  ChatMessage,
  ChatThread,
  ClientOrderView,
  PlanCategory,
  PlatformSettings,
  PromoCode,
  PublicPromoInfo,
  SubscriptionOrder,
  SubscriptionPlan,
  UserProfile,
} from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.basename(__dirname) === 'dist' ? path.resolve(__dirname, '..') : __dirname;
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const TRANSLATION_CACHE_FILE = path.join(DATA_DIR, 'translations_cache.json');

interface StoredUser extends UserProfile {
  passwordHash: string;
  passwordSalt: string;
}

// ==================== ENHANCED TYPE DEFINITIONS ====================
interface AuthRequest extends express.Request {
  user?: StoredUser;
  userId?: string;
  userRole?: 'admin' | 'customer';
  userPermissions?: string[];
}

type UserRole = 'admin' | 'customer';
type AdminPermission = 
  | 'all' 
  | 'manage_plans' 
  | 'manage_orders' 
  | 'approve_orders' 
  | 'reject_orders'
  | 'manage_promos' 
  | 'manage_settings' 
  | 'view_analytics'
  | 'manage_chats';

interface RevenueLedgerEntry {
  orderId: string;
  orderNumber: string;
  planTitle: string;
  userName: string;
  userEmail: string;
  amountUsdt: number;
  activatedAt: string;
}

interface StoreSchema {
  authSecret: string;
  settings: PlatformSettings;
  users: StoredUser[];
  plans: SubscriptionPlan[];
  orders: SubscriptionOrder[];
  chats: ChatThread[];
  promoCodes: PromoCode[];
  revenueLedger?: RevenueLedgerEntry[];
  revenueResetAt?: string;
  visitors: {
    daily: Record<string, number>;
    monthly: Record<string, number>;
    yearly: Record<string, number>;
    seenSessionsByDay: Record<string, string[]>;
  };
}

function roundUsdt(n: number): number {
  return Math.round(n * 100) / 100;
}

function sanitizeText(text: string, maxLength = 500): string {
  // Remove HTML tags and potentially malicious content
  return text
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+\s*=/gi, '') // Remove inline event handlers
    .trim()
    .slice(0, maxLength);
}

interface TranslationCacheEntry {
  signature: string;
  strings: Record<string, string>;
  plans: Record<string, { title: string; subtitle: string; quality: string; features: string[] }>;
  walletNote: string;
  rtl: boolean;
  updatedAt: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getDateKeys(now = new Date()): { day: string; month: string; year: string } {
  const year = String(now.getFullYear());
  const month = `${year}-${pad2(now.getMonth() + 1)}`;
  const day = `${month}-${pad2(now.getDate())}`;
  return { day, month, year };
}

function createDefaultEnglishPlans(createdAt: string): SubscriptionPlan[] {
  return [
    {
      id: 'plan-top-movietop',
      title: 'MovieTop IPTV',
      subtitle:
        'TV Live · Movies · Series · Sports · Channels Worldwide — Complete 12-Month renewable subscription, available now.',
      category: 'top',
      priceUsdt: 10,
      durationDays: 365,
      renewable: true,
      displayOrder: 1,
      channelsCount: 18500,
      vodCount: 68000,
      quality: '4K / Full HD',
      devicesCount: 1,
      imageUrl: '/assets/aistudio/image_5b4c73be.png',
      features: [
        'TV Live, Movies, Series, Sports & Worldwide Channels',
        '12-Month Formula (365 Days) — Available Instantly',
        'Direct renewal anytime from your client account',
        'Compatible with Smart TV, Android, iOS & Fire Stick',
      ],
      salesCount: 412,
      active: true,
      createdAt,
    },
    {
      id: 'plan-top-shark',
      title: 'Shark Ultra 4K',
      subtitle:
        'Ultra HD 4K · beIN, Sky, CANAL+ · 12 Months — +20,000 live TV channels, live sports, replay & VOD, renewable from your account.',
      category: 'top',
      priceUsdt: 20,
      durationDays: 365,
      renewable: true,
      displayOrder: 2,
      channelsCount: 20000,
      vodCount: 75000,
      quality: 'Ultra HD 4K',
      devicesCount: 2,
      imageUrl: '/assets/aistudio/image_0b5dd2d4.png',
      features: [
        'beIN SPORTS, Sky, CANAL+ & +20,000 live global channels',
        'Live Sports, Replay & huge Films and Series VOD catalog',
        'Multi-Screen support: Smart TV, Android, iOS, PC & MAG',
        '12-Month Formula (365 Days) — Renewable in your account',
      ],
      salesCount: 386,
      active: true,
      createdAt,
    },
    {
      id: 'plan-top-alpha',
      title: 'Alpha ACs',
      subtitle:
        'Pack 12 Months · Sport & Education — Shahid, Diwan Sport, Education, 4K live TV & VOD, renewable directly from your account.',
      category: 'top',
      priceUsdt: 22,
      durationDays: 365,
      renewable: true,
      displayOrder: 3,
      channelsCount: 19000,
      vodCount: 70000,
      quality: '4K Ultra HD',
      devicesCount: 2,
      imageUrl: '/assets/aistudio/image_7eb45868.png',
      features: [
        'Shahid, Diwan Sport & dedicated Education channels pack',
        '4K Ultra HD live TV, Arabic & international cinema VOD',
        '12-Month Formula (365 Days) — Best Choice reliability',
        'Direct renewal anytime from your client account',
      ],
      salesCount: 310,
      active: true,
      createdAt,
    },
    {
      id: 'plan-top-sonic',
      title: 'Sonic TV',
      subtitle:
        'IPTV 4K UHD & Anime — TV Live, Movies, Series, Sports & Worldwide Channels for 12 Months, renewable directly from your account.',
      category: 'top',
      priceUsdt: 11,
      durationDays: 365,
      renewable: true,
      displayOrder: 4,
      channelsCount: 18000,
      vodCount: 65000,
      quality: '4K UHD',
      devicesCount: 1,
      imageUrl: '/assets/aistudio/image_8287a89f.png',
      features: [
        'TV Live, Movies, Series, Anime & Worldwide Channels in 4K UHD',
        'Live sports coverage & ultra-fast stable servers',
        '12-Month Formula (365 Days) — Available Instantly',
        'Direct renewal anytime from your client account',
      ],
      salesCount: 274,
      active: true,
      createdAt,
    },
    {
      id: 'plan-top-smartx2',
      title: 'SmartX2',
      subtitle:
        '4K Ultra HD · Best Choice — Live TV, Video VOD, Live Events, Sports & Kids Channels for 12 Months, renewable from your account.',
      category: 'top',
      priceUsdt: 13,
      durationDays: 365,
      renewable: true,
      displayOrder: 5,
      channelsCount: 19500,
      vodCount: 72000,
      quality: '4K Ultra HD',
      devicesCount: 2,
      imageUrl: '/assets/aistudio/image_48e18de3.png',
      features: [
        'Worldwide Live Channels, Movies, Series & Live Sports Events',
        'Dedicated Kids Channels & smooth Smart TV interface',
        '12-Month Formula (365 Days) — Best Choice 4K Ultra HD',
        'Direct renewal anytime from your client account',
      ],
      salesCount: 295,
      active: true,
      createdAt,
    },
    {
      id: 'plan-popular-matador',
      title: 'Matador Pro',
      subtitle:
        'Live TV · Sports · Films & Series VOD · 12 Months — High-stability annual streaming with direct renewal from your account.',
      category: 'popular',
      priceUsdt: 15,
      durationDays: 365,
      renewable: true,
      displayOrder: 6,
      channelsCount: 16000,
      vodCount: 55000,
      quality: '4K & Full HD',
      devicesCount: 1,
      imageUrl: '/assets/aistudio/image_5ab99a15.png',
      features: [
        'Live TV, International Sports & massive Films & Series VOD',
        '12-Month Formula (365 Days) — Available Instantly',
        'Direct renewal anytime from your client account',
      ],
      salesCount: 528,
      active: true,
      createdAt,
    },
    {
      id: 'plan-popular-xstream',
      title: 'Xstream IPTV',
      subtitle:
        'Xtream Codes API · Live TV · Sports · VOD 4K — Smooth 12-Month annual streaming compatible with all players, renewable in your account.',
      category: 'popular',
      priceUsdt: 9,
      durationDays: 365,
      renewable: true,
      displayOrder: 7,
      channelsCount: 14000,
      vodCount: 48000,
      quality: '4K VOD & Live',
      devicesCount: 1,
      imageUrl: '/assets/aistudio/image_3680c287.png',
      features: [
        'Full Xtream Codes API & M3U playlist support',
        '4K VOD movies, series & high-speed live sports',
        '12-Month Formula (365 Days) — Renewable in your account',
      ],
      salesCount: 415,
      active: true,
      createdAt,
    },
    {
      id: 'plan-popular-myhd',
      title: 'MYHD VIP',
      subtitle:
        'Premium Subscription · 12 Months — beIN SPORTS, Sky, CANAL+, Sport+, Fox Sports & OSN channels, renewable from your account.',
      category: 'popular',
      priceUsdt: 6,
      durationDays: 365,
      renewable: true,
      displayOrder: 8,
      channelsCount: 13500,
      vodCount: 42000,
      quality: 'VIP HD / 4K',
      devicesCount: 1,
      imageUrl: '/assets/aistudio/image_7f6b8707.png',
      features: [
        'beIN SPORTS, Sky, CANAL+, Sport+, Fox Sports & OSN',
        'Stable VIP streaming for live sports & movies',
        '12-Month Formula (365 Days) — Renewable in your account',
      ],
      salesCount: 490,
      active: true,
      createdAt,
    },
    {
      id: 'plan-popular-mistar',
      title: 'Mi Star IPTV',
      subtitle:
        '4K UHD · Live Sports · VOD · Multi-Devices — Reliable 12-Month streaming for Smart TVs, phones & boxes, renewable in your account.',
      category: 'popular',
      priceUsdt: 7,
      durationDays: 365,
      renewable: true,
      displayOrder: 9,
      channelsCount: 15000,
      vodCount: 50000,
      quality: '4K UHD',
      devicesCount: 2,
      imageUrl: '/assets/aistudio/image_2fb063dc.png',
      features: [
        '4K UHD live sports, cinema & global TV channels',
        'Multi-device ready (Smart TV, Android, iOS & TV Box)',
        '12-Month Formula (365 Days) — Renewable in your account',
      ],
      salesCount: 365,
      active: true,
      createdAt,
    },
    {
      id: 'plan-popular-mmtv',
      title: 'MMTV',
      subtitle:
        'beIN · Diwan Sport · Shahid · Netflix VOD · 4K — Complete 12-Month sports, Arabic & cinema bundle, renewable from your account.',
      category: 'popular',
      priceUsdt: 8,
      durationDays: 365,
      renewable: true,
      displayOrder: 10,
      channelsCount: 15500,
      vodCount: 52000,
      quality: '4K Ultra HD',
      devicesCount: 1,
      imageUrl: '/assets/aistudio/image_8c3d1159.png',
      features: [
        'beIN SPORTS, Diwan Sport, Shahid & Netflix VOD in 4K',
        'Ultra-fast Arabic, Maghreb & international sports coverage',
        '12-Month Formula (365 Days) — Renewable in your account',
      ],
      salesCount: 341,
      active: true,
      createdAt,
    },
  ];
}

function createSeedStore(): StoreSchema {
  const now = new Date();
  const { day, month, year } = getDateKeys(now);
  const daily: Record<string, number> = {};
  const baselineCounts = [92, 118, 105, 134, 148, 162, 141, 175, 190, 168, 204, 219, 195, 232];

  let monthSum = 0;
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const k = getDateKeys(d);
    const count = baselineCounts[13 - i] ?? 120;
    daily[k.day] = count;
    if (k.month === month) {
      monthSum += count;
    }
  }

  const monthly: Record<string, number> = {};
  const prevMonths = [2840, 3190, 3520, 3890, 4120];
  for (let m = 5; m >= 1; m -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const k = getDateKeys(d);
    monthly[k.month] = prevMonths[5 - m] ?? 3000;
  }
  monthly[month] = Math.max(monthSum, daily[day] ?? 0);

  const yearTotal = Object.entries(monthly).reduce(
    (sum, [mKey, val]) => (mKey.startsWith(year) ? sum + val : sum),
    0,
  );

  return {
    authSecret: process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex'),
    settings: {
      brandName: 'Maxxstram',
      binancePayId: '492647840',
      binanceWalletNote:
        'Send the exact USDT amount via Binance Pay (Maxstram · ID: 492647840) or scan the QR code, then upload your payment screenshot for verification.',
      binanceQrImageUrl: '/assets/aistudio/1000010285_aef5f1b1.jpg',
      telegramUrl: 'https://t.me/Maxxstram',
      youtubeUrl: 'https://www.youtube.com/@maxxstram',
      facebookUrl: 'https://www.facebook.com/maxxstram',
      supportEmail: 'support@maxxstram.tv',
      promoBannerEnabled: true,
      promoBannerTitle: '',
      heroMediaUrl: DEFAULT_HERO_YOUTUBE_URL,
      heroMediaType: 'youtube',
      heroMediaUpdatedAt: 0,
      currency: DEFAULT_CURRENCY,
      currencyRates: { ...DEFAULT_CURRENCY_RATES },
      paypalEnabled: false,
      paypalMode: 'sandbox',
      paypalClientId: '',
      paypalClientSecret: '',
    },
    users: [],
    plans: createDefaultEnglishPlans(now.toISOString()),
    orders: [],
    chats: [],
    promoCodes: [],
    visitors: {
      daily,
      monthly,
      yearly: { [year]: yearTotal },
      seenSessionsByDay: {},
    },
  };
}

function loadStore(): StoreSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // Read-only filesystem (e.g. Vercel Serverless)
  }
  if (!fs.existsSync(STORE_FILE)) {
    const initial = createSeedStore();
    try {
      fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    } catch {
      // Read-only filesystem (e.g. Vercel Serverless)
    }
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoreSchema;
    let mutated = false;
    if (process.env.AUTH_SECRET && parsed.authSecret !== process.env.AUTH_SECRET) {
      parsed.authSecret = process.env.AUTH_SECRET;
      mutated = true;
    } else if (!parsed.authSecret) {
      parsed.authSecret = crypto.randomBytes(32).toString('hex');
      mutated = true;
    }

    // Migrate previous default brand strings to Maxxstram
    if (parsed.settings?.brandName === 'شاشة بلس' || parsed.settings?.brandName === 'ShashaPlus') {
      parsed.settings.brandName = 'Maxxstram';
      parsed.settings.binanceWalletNote =
        'Send the exact USDT amount via Binance Pay using the Pay ID or QR code, then upload your payment screenshot for verification.';
      mutated = true;
    }
    if (parsed.settings && !parsed.settings.youtubeUrl) {
      parsed.settings.youtubeUrl = 'https://www.youtube.com/@maxxstram';
      mutated = true;
    }
    if (parsed.settings && !parsed.settings.facebookUrl) {
      parsed.settings.facebookUrl = 'https://www.facebook.com/maxxstram';
      mutated = true;
    }
    if (parsed.settings && (!parsed.settings.binancePayId || parsed.settings.binancePayId === '482910475')) {
      parsed.settings.binancePayId = '492647840';
      parsed.settings.binanceWalletNote =
        'Send the exact USDT amount via Binance Pay (Maxstram · ID: 492647840) or scan the QR code, then upload your payment screenshot for verification.';
      mutated = true;
    }
    if (parsed.settings && !parsed.settings.binanceQrImageUrl) {
      parsed.settings.binanceQrImageUrl = '/assets/aistudio/1000010285_aef5f1b1.jpg';
      mutated = true;
    }
    if (parsed.settings && typeof parsed.settings.promoBannerEnabled !== 'boolean') {
      parsed.settings.promoBannerEnabled = true;
      mutated = true;
    }
    if (parsed.settings && typeof parsed.settings.promoBannerTitle !== 'string') {
      parsed.settings.promoBannerTitle = '';
      mutated = true;
    }
    if (parsed.settings && typeof parsed.settings.heroMediaUrl !== 'string') {
      parsed.settings.heroMediaUrl = DEFAULT_HERO_YOUTUBE_URL;
      parsed.settings.heroMediaType = 'youtube';
      parsed.settings.heroMediaUpdatedAt = 0;
      mutated = true;
    }
    if (parsed.settings) {
      const normalizedCurrency = normalizeCurrency(parsed.settings.currency);
      const normalizedRates = normalizeCurrencyRates(parsed.settings.currencyRates);
      if (
        parsed.settings.currency !== normalizedCurrency ||
        !parsed.settings.currencyRates ||
        parsed.settings.currencyRates.EUR !== normalizedRates.EUR ||
        parsed.settings.currencyRates.TND !== normalizedRates.TND
      ) {
        parsed.settings.currency = normalizedCurrency;
        parsed.settings.currencyRates = normalizedRates;
        mutated = true;
      }
      if (typeof parsed.settings.paypalEnabled !== 'boolean') {
        parsed.settings.paypalEnabled = false;
        mutated = true;
      }
      if (parsed.settings.paypalMode !== 'live' && parsed.settings.paypalMode !== 'sandbox') {
        parsed.settings.paypalMode = 'sandbox';
        mutated = true;
      }
      if (typeof parsed.settings.paypalClientId !== 'string') {
        parsed.settings.paypalClientId = '';
        mutated = true;
      }
      if (typeof parsed.settings.paypalClientSecret !== 'string') {
        parsed.settings.paypalClientSecret = '';
        mutated = true;
      }
    }
    if (!Array.isArray(parsed.promoCodes)) {
      parsed.promoCodes = [];
      mutated = true;
    }

    const englishDefaults = createDefaultEnglishPlans(new Date().toISOString());
    const englishById = new Map(englishDefaults.map((p) => [p.id, p]));
    if (Array.isArray(parsed.plans)) {
      parsed.plans = parsed.plans.map((p) => {
        const def = englishById.get(p.id);
        // Only overwrite if still containing initial Arabic seed text
        if (def && /[\u0600-\u06FF]/.test(p.title)) {
          mutated = true;
          return {
            ...p,
            title: def.title,
            subtitle: def.subtitle,
            quality: def.quality,
            features: def.features,
          };
        }
        return p;
      });
    }

    if (mutated) {
      try {
        fs.writeFileSync(STORE_FILE, JSON.stringify(parsed, null, 2), 'utf8');
      } catch {
        // Ignore on read-only filesystem
      }
    }
    return parsed;
  } catch {
    const initial = createSeedStore();
    try {
      fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    } catch {
      // Ignore on read-only filesystem
    }
    return initial;
  }
}

let store: StoreSchema = loadStore();
let mongoSyncTimer: NodeJS.Timeout | null = null;
let lastStoreUpdatedAt = '';

const PLAN_CATEGORY_ORDER: Record<string, number> = {
  top: 0,
  popular: 1,
  new: 2,
  standard: 3,
};

function sortPlans(plans: SubscriptionPlan[]): SubscriptionPlan[] {
  return [...plans].sort((a, b) => {
    const catDiff = (PLAN_CATEGORY_ORDER[a.category] ?? 9) - (PLAN_CATEGORY_ORDER[b.category] ?? 9);
    if (catDiff !== 0) return catDiff;
    const orderA =
      typeof a.displayOrder === 'number' && Number.isFinite(a.displayOrder) && a.displayOrder > 0
        ? a.displayOrder
        : 999;
    const orderB =
      typeof b.displayOrder === 'number' && Number.isFinite(b.displayOrder) && b.displayOrder > 0
        ? b.displayOrder
        : 999;
    if (orderA !== orderB) return orderA - orderB;
    return (a.createdAt || '').localeCompare(b.createdAt || '');
  });
}

async function syncPlanToMongo(plan: SubscriptionPlan): Promise<void> {
  try {
    await connectDB();
    const { Plan } = await import('./src/lib/models.ts');
    await Plan.findOneAndUpdate({ id: plan.id }, plan, { upsert: true, new: true });
  } catch {
    // Non-fatal if MongoDB unavailable
  }
}

async function syncPlansBulkToMongo(plans: SubscriptionPlan[]): Promise<void> {
  if (plans.length === 0) return;
  try {
    await connectDB();
    const { Plan } = await import('./src/lib/models.ts');
    await Plan.bulkWrite(
      plans.map((plan) => ({
        updateOne: {
          filter: { id: plan.id },
          update: { $set: plan },
          upsert: true,
        },
      })),
    );
  } catch {
    // Non-fatal if MongoDB unavailable
  }
}

/**
 * Normalizes displayOrder sequentially (1, 2, 3, ...) within a single category.
 * If pinnedPlanId & pinnedOrder are provided, places that plan at pinnedOrder.
 */
function normalizeCategoryDisplayOrders(
  category: PlanCategory,
  pinnedPlanId?: string,
  pinnedOrder?: number,
): SubscriptionPlan[] {
  const inCategory = sortPlans(store.plans.filter((p) => p.category === category));
  let ordered = inCategory;
  if (pinnedPlanId && typeof pinnedOrder === 'number' && Number.isFinite(pinnedOrder)) {
    const target = inCategory.find((p) => p.id === pinnedPlanId);
    if (target) {
      const without = inCategory.filter((p) => p.id !== pinnedPlanId);
      const insertIdx = Math.max(0, Math.min(without.length, Math.floor(pinnedOrder) - 1));
      without.splice(insertIdx, 0, target);
      ordered = without;
    }
  }
  const changed: SubscriptionPlan[] = [];
  ordered.forEach((plan, idx) => {
    const nextOrder = idx + 1;
    if (plan.displayOrder !== nextOrder) {
      plan.displayOrder = nextOrder;
    }
    changed.push(plan);
  });
  return changed;
}

async function persistStoreToMongoNow() {
  try {
    await connectDB();
    const { StoreSnapshot } = await import('./src/lib/models.ts');
    const updatedAt = new Date().toISOString();
    await StoreSnapshot.findOneAndUpdate(
      { key: 'main' },
      { key: 'main', data: store, updatedAt },
      { upsert: true, new: true },
    );
    lastStoreUpdatedAt = updatedAt;
  } catch (err) {
    console.warn('⚠️ Failed to sync store snapshot to MongoDB:', err instanceof Error ? err.message : err);
  }
}

async function hydrateStoreFromMongo() {
  try {
    await connectDB();
    const { StoreSnapshot } = await import('./src/lib/models.ts');
    const snapshot = await StoreSnapshot.findOne({ key: 'main' });
    if (snapshot?.data && typeof snapshot.data === 'object') {
      store = { ...store, ...(snapshot.data as Partial<StoreSchema>) };
      lastStoreUpdatedAt = snapshot.updatedAt || '';
      try {
        if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
      } catch {
        // Ignore read-only filesystem errors in cloud environments
      }
      console.log('✅ Hydrated store state from MongoDB StoreSnapshot');
    } else {
      await persistStoreToMongoNow();
      console.log('✅ Seeded initial StoreSnapshot into MongoDB');
    }
  } catch (err) {
    console.warn('⚠️ MongoDB StoreSnapshot unavailable, using local store.json:', err instanceof Error ? err.message : err);
  }
}

async function syncStoreFromMongoIfNeeded() {
  try {
    await connectDB();
    const { StoreSnapshot } = await import('./src/lib/models.ts');
    const meta = await StoreSnapshot.findOne({ key: 'main' }, { updatedAt: 1 }).lean();
    if (meta?.updatedAt && meta.updatedAt !== lastStoreUpdatedAt) {
      const snapshot = await StoreSnapshot.findOne({ key: 'main' }).lean();
      if (snapshot?.data && typeof snapshot.data === 'object') {
        store = { ...store, ...(snapshot.data as Partial<StoreSchema>) };
        lastStoreUpdatedAt = snapshot.updatedAt || '';
      }
    }
  } catch {
    // Non-fatal: fall back to current in-memory store
  }
}

async function recordPermanentRevenue(entry: RevenueLedgerEntry): Promise<void> {
  if (!Array.isArray(store.revenueLedger)) {
    store.revenueLedger = [];
  }
  if (!store.revenueLedger.some((r) => r.orderId === entry.orderId)) {
    store.revenueLedger.push(entry);
    saveStore();
  }
  try {
    await connectDB();
    const { RevenueLedger } = await import('./src/lib/models.ts');
    await RevenueLedger.findOneAndUpdate(
      { orderId: entry.orderId },
      { $setOnInsert: entry },
      { upsert: true },
    );
  } catch (err) {
    console.warn('⚠️ Failed to persist revenue ledger entry to MongoDB:', err instanceof Error ? err.message : err);
  }
}

function saveStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    console.warn('⚠️ Local store.json write skipped:', err instanceof Error ? err.message : err);
  }

  // On Vercel Serverless, sync immediately; locally debounce 500ms
  if (process.env.VERCEL) {
    persistStoreToMongoNow().catch(() => {});
  } else {
    if (mongoSyncTimer) clearTimeout(mongoSyncTimer);
    mongoSyncTimer = setTimeout(() => {
      persistStoreToMongoNow().catch(() => {});
    }, 500);
  }
}

async function flushStoreAndClearCache(clearTranslations = false): Promise<void> {
  if (mongoSyncTimer) {
    clearTimeout(mongoSyncTimer);
    mongoSyncTimer = null;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // Ignore local write error
  }
  await persistStoreToMongoNow();

  if (clearTranslations) {
    translationCache = {};
    try {
      saveTranslationCache({});
    } catch {
      // Ignore local write error
    }
    try {
      await connectDB();
      const { TranslationCache } = await import('./src/lib/models.ts');
      await TranslationCache.deleteMany({});
    } catch {
      // Non-fatal if MongoDB unavailable
    }
  }
}

function loadTranslationCache(): Record<string, TranslationCacheEntry> {
  if (!fs.existsSync(TRANSLATION_CACHE_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(TRANSLATION_CACHE_FILE, 'utf8')) as Record<
      string,
      TranslationCacheEntry
    >;
  } catch {
    return {};
  }
}

function saveTranslationCache(cache: Record<string, TranslationCacheEntry>) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(TRANSLATION_CACHE_FILE, JSON.stringify(cache, null, 2), 'utf8');
}

let translationCache = loadTranslationCache();

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const computed = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(computed, 'hex'), Buffer.from(hash, 'hex'));
}

interface TokenPayload {
  uid?: string;
  role?: 'customer' | 'admin';
  exp: number;
  // New admin/client auth
  type?: 'admin' | 'client';
  adminId?: string;
  clientId?: string;
}

function signToken(payload: TokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', store.authSecret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string | undefined): TokenPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', store.authSecret).update(encoded).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.exp || Date.now() > payload.exp) return null;
    
    // Support both legacy (uid) and new admin/client tokens
    if (!payload.uid && !payload.adminId && !payload.clientId) return null;
    
    return payload;
  } catch {
    return null;
  }
}

function sanitizeUser(u: StoredUser): UserProfile {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    createdAt: u.createdAt,
  };
}

function enrichClientOrder(order: SubscriptionOrder): ClientOrderView {
  const totalDays = order.durationDays || 365;
  if (order.status !== 'active' || !order.activatedAt || !order.expiresAt) {
    return {
      ...order,
      daysRemaining: totalDays,
      daysElapsed: 0,
      totalDays,
      progressPercent: 0,
    };
  }
  const start = new Date(order.activatedAt).getTime();
  const end = new Date(order.expiresAt).getTime();
  const now = Date.now();
  const totalSpanDays = Math.max(1, Math.round((end - start) / 86_400_000));
  const daysRemaining = Math.max(0, Math.ceil((end - now) / 86_400_000));
  const daysElapsed = Math.min(totalSpanDays, Math.max(0, totalSpanDays - daysRemaining));
  const progressPercent = Math.min(100, Math.max(0, Math.round((daysElapsed / totalSpanDays) * 100)));
  return {
    ...order,
    daysRemaining,
    daysElapsed,
    totalDays: totalSpanDays,
    progressPercent,
  };
}

function extractBearer(req: express.Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return undefined;
}

async function getAuthenticatedUser(req: express.Request): Promise<StoredUser | null> {
  const token = extractBearer(req);
  let payload: TokenPayload | null = verifyToken(token);
  if (!payload && token) {
    const { verifyToken: verifyClientAuthToken } = await import('./src/lib/client-auth.ts');
    payload = verifyClientAuthToken(token) as TokenPayload | null;
  }
  if (!payload) return null;
  
  // ✅ Support new admin authentication (payload.type === 'admin')
  if (payload.type === 'admin' && payload.adminId) {
    try {
      await connectDB();
      const { AdminAccount } = await import('./src/lib/models.ts');
      const admin = await AdminAccount.findOne({ id: payload.adminId });
      
      if (!admin) return null;
      
      // ✅ Return real admin data from MongoDB
      return {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        phone: '',
        role: 'admin',
        passwordHash: admin.passwordHash,
        passwordSalt: admin.passwordSalt,
        createdAt: admin.createdAt,
      } as StoredUser;
    } catch (error) {
      console.error('Error fetching admin from MongoDB:', error);
      return null;
    }
  }
  
  // ✅ Support new client authentication (payload.type === 'client')
  if (payload.type === 'client' && payload.clientId) {
    try {
      await connectDB();
      const { ClientAccount } = await import('./src/lib/models.ts');
      const client = await ClientAccount.findOne({ id: payload.clientId });
      
      if (!client) return null;
      
      // ✅ Return client data from MongoDB
      return {
        id: client.id,
        name: client.name,
        email: client.email,
        phone: client.phone || '',
        role: 'customer',
        passwordHash: client.passwordHash,
        passwordSalt: client.passwordSalt,
        createdAt: client.createdAt,
      } as StoredUser;
    } catch (error) {
      console.error('Error fetching client from MongoDB:', error);
      return null;
    }
  }
  
  // ✅ Legacy authentication (payload.uid) - for backward compatibility
  return store.users.find((u) => u.id === payload.uid) || null;
}

// ==================== UNIFIED AUTHENTICATION MIDDLEWARE ====================

/**
 * ✅ Unified Authentication Middleware
 * Authenticates user from MongoDB or legacy store.json
 * Attaches user data to request object
 */
async function ensureAdmin(
  req: express.Request,
  res: express.Response,
): Promise<{ adminId: string; adminName: string; adminEmail: string; createdAt: string } | null> {
  const user = await getAuthenticatedUser(req);
  if (!user || user.role !== 'admin') {
    res.status(401).json({ error: 'Admin authentication required.' });
    return null;
  }
  return {
    adminId: user.id,
    adminName: user.name,
    adminEmail: user.email,
    createdAt: user.createdAt,
  };
}

async function authenticate(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): Promise<void> {
  try {
    const user = await getAuthenticatedUser(req);
    
    if (!user) {
      res.status(401).json({ 
        error: 'Authentication required. Please log in to continue.' 
      });
      return;
    }

    // Check if account is suspended (for clients)
    if (user.role === 'customer') {
      // Check MongoDB for account status
      try {
        await connectDB();
        const { ClientAccount } = await import('./src/lib/models.ts');
        const token = extractBearer(req);
        const payload = verifyToken(token);
        
        if (payload?.type === 'client' && payload.clientId) {
          const client = await ClientAccount.findOne({ id: payload.clientId });
          if (client && client.accountStatus === 'suspended') {
            res.status(403).json({ 
              error: 'Your account has been suspended. Please contact support.' 
            });
            return;
          }
        }
      } catch (err) {
        console.error('Error checking client status:', err);
      }
    }

    // ✅ Attach user data to request
    const authReq = req as AuthRequest;
    authReq.user = user;
    authReq.userId = user.id;
    authReq.userRole = user.role === 'admin' ? 'admin' : 'customer';
    
    // Get admin permissions if admin
    if (user.role === 'admin') {
      try {
        await connectDB();
        const { AdminAccount } = await import('./src/lib/models.ts');
        const token = extractBearer(req);
        const payload = verifyToken(token);
        
        if (payload?.type === 'admin' && payload.adminId) {
          const admin = await AdminAccount.findOne({ id: payload.adminId });
          authReq.userPermissions = admin?.permissions || ['all'];
        } else {
          authReq.userPermissions = ['all']; // Legacy admin has all permissions
        }
      } catch (err) {
        console.error('Error getting admin permissions:', err);
        authReq.userPermissions = ['all'];
      }
    }

    next();
  } catch (error) {
    console.error('Authentication middleware error:', error);
    res.status(500).json({ error: 'Authentication failed.' });
  }
}

/**
 * ✅ Role-based Authorization Middleware
 * Requires specific user role (admin or customer)
 */
function requireRole(role: UserRole) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authReq = req as AuthRequest;
    
    if (!authReq.user || !authReq.userRole) {
      res.status(401).json({ 
        error: 'Please authenticate first.' 
      });
      return;
    }
    
    if (authReq.userRole !== role) {
      res.status(403).json({ 
        error: `This endpoint requires ${role} privileges.` 
      });
      return;
    }
    
    next();
  };
}

/**
 * ✅ Permission-based Authorization Middleware
 * Requires specific admin permission
 */
function requirePermission(permission: AdminPermission) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authReq = req as AuthRequest;
    
    if (!authReq.user || authReq.userRole !== 'admin') {
      res.status(403).json({ 
        error: 'Admin privileges required.' 
      });
      return;
    }
    
    const permissions = authReq.userPermissions || [];
    
    // 'all' permission grants access to everything
    if (permissions.includes('all') || permissions.includes(permission)) {
      next();
      return;
    }
    
    res.status(403).json({ 
      error: `You don't have permission to ${permission.replace(/_/g, ' ')}.`,
      requiredPermission: permission
    });
  };
}

// ==================== LEGACY MIDDLEWARE (for backward compatibility) ====================

async function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): Promise<void> {
  await authenticate(req, res, next);
}

async function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): Promise<void> {
  await authenticate(req, res, async () => {
    requireRole('admin')(req, res, next);
  });
}

const RTL_LANG_CODES = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'ku', 'sd', 'ug', 'dv', 'yi']);

// ── Server-Sent Events: Realtime Analytics Broadcast ──────────────────────────
const realtimeClients = new Set<express.Response>();

function broadcastRealtimeUpdate() {
  if (realtimeClients.size === 0) return;
  const payload = `data: ${JSON.stringify({ type: 'update', ts: Date.now() })}\n\n`;
  realtimeClients.forEach((client) => {
    try { client.write(payload); } catch { realtimeClients.delete(client); }
  });
}

function createRateLimiter(options: { windowMs: number; max: number; message: string }) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) hits.delete(key);
    }
  }, options.windowMs);
  cleanupInterval.unref?.();

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const existing = hits.get(ip);

    if (!existing || now >= existing.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    existing.count += 1;
    if (existing.count > options.max) {
      const retryAfterSec = Math.ceil((existing.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({ error: options.message });
      return;
    }
    next();
  };
}

async function cleanupOldChats() {
  try {
    await connectDB();
    const { ClientChat } = await import('./src/lib/models.ts');

    const retentionCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const chatThreads = await ClientChat.find({});

    let totalMessagesRemoved = 0;
    let threadsUpdated = 0;

    for (const thread of chatThreads) {
      const originalMessageCount = thread.messages.length;
      thread.messages = thread.messages.filter((msg: any) => {
        const messageDate = new Date(msg.createdAt);
        return messageDate >= retentionCutoff;
      });

      const messagesRemoved = originalMessageCount - thread.messages.length;
      if (messagesRemoved > 0) {
        thread.unreadByAdmin = 0;
        thread.unreadByClient = 0;
        thread.lastMessageAt =
          thread.messages.length > 0
            ? thread.messages[thread.messages.length - 1].createdAt
            : new Date().toISOString();
        await thread.save();
        totalMessagesRemoved += messagesRemoved;
        threadsUpdated++;
      }
    }

    const deletedThreads = await ClientChat.deleteMany({ messages: { $size: 0 } });
    console.log(
      `🧹 Chat Cleanup: ${totalMessagesRemoved} msgs removed, ${threadsUpdated} threads updated, ${deletedThreads.deletedCount || 0} empty threads deleted`,
    );
  } catch (error) {
    console.error('❌ Error during chat cleanup:', error);
  }
}

export async function createApp(): Promise<express.Express> {
  // Hydrate store from MongoDB before accepting traffic
  await hydrateStoreFromMongo();

  const app = express();
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (isProd) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // CORS for configured origins
  const allowedOrigins = new Set(
    [process.env.APP_URL, ...(process.env.CORS_ORIGIN || '').split(',')]
      .map((s) => (s || '').trim().replace(/\/$/, ''))
      .filter(Boolean),
  );
  app.use((req, res, next) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin.replace(/\/$/, '') : '';
    if (origin && (!isProd || allowedOrigins.has(origin))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '6mb' }));

  // Rate limiters for sensitive / costly endpoints
  const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 25,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  });
  const translateRateLimiter = createRateLimiter({
    windowMs: 5 * 60 * 1000,
    max: 40,
    message: 'Too many translation requests. Please try again shortly.',
  });

  app.use(['/api/client/login', '/api/client/register', '/api/admin/login', '/api/auth/login'], authRateLimiter);
  app.use('/api/translate', translateRateLimiter);

  // Health check endpoint for cloud orchestrators & uptime monitors
  app.get('/api/health', async (_req, res) => {
    try {
      await connectDB();
    } catch {
      // Handled below via readyState
    }
    const mongooseMod = await import('mongoose');
    const readyState = mongooseMod.default.connection.readyState;
    const dbConnected = readyState === 1;
    res.status(200).json({
      status: 'ok',
      platform: process.env.VERCEL ? 'vercel-serverless' : 'node-server',
      db: dbConnected ? 'connected' : 'disconnected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // Vercel Cron endpoint (runs daily at midnight via vercel.json)
  app.get('/api/cron/cleanup', async (req, res) => {
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && req.headers.authorization !== `Bearer ${cronSecret}`) {
      res.status(401).json({ error: 'Unauthorized cron request.' });
      return;
    }
    try {
      const { cleanupOldAnalyticsData } = await import('./src/lib/analytics-cleanup.ts');
      const { runAccountCleanup } = await import('./src/lib/account-cleanup.ts');
      await Promise.all([
        cleanupOldAnalyticsData(30),
        runAccountCleanup(),
        cleanupOldChats(),
      ]);
      res.json({ ok: true, timestamp: new Date().toISOString() });
    } catch (err) {
      console.error('Cron cleanup error:', err);
      res.status(500).json({ error: 'Cron cleanup failed.' });
    }
  });

  if (!process.env.VERCEL) {
    const { scheduleAnalyticsCleanup } = await import('./src/lib/analytics-cleanup.ts');
    scheduleAnalyticsCleanup('old', 30);

    const { scheduleAccountCleanup } = await import('./src/lib/account-cleanup.ts');
    scheduleAccountCleanup();
    console.log('✅ Account auto-deletion system activated');
  }
  // ═══════════════════════════════════════════════════════════════════════════

  // Universal Automatic World-Language Translation Route (Server-Side Gemini API + Cache)
  app.post('/api/translate', async (req, res) => {
    const targetLangRaw = typeof req.body?.targetLang === 'string' ? req.body.targetLang.trim() : '';
    const targetLangName =
      typeof req.body?.targetLangName === 'string' ? req.body.targetLangName.trim() : targetLangRaw;
    const strings =
      req.body?.strings && typeof req.body.strings === 'object'
        ? (req.body.strings as Record<string, string>)
        : {};
    const plansInput = Array.isArray(req.body?.plans) ? req.body.plans : [];
    const walletNote = typeof req.body?.walletNote === 'string' ? req.body.walletNote : '';

    if (!targetLangRaw) {
      res.status(400).json({ error: 'Target language is required.' });
      return;
    }

    const normalizedKey = targetLangRaw.toLowerCase();
    const signature = crypto
      .createHash('sha256')
      .update(JSON.stringify({ strings, plansInput, walletNote }))
      .digest('hex')
      .slice(0, 16);

    const cached = translationCache[normalizedKey];
    if (cached && cached.signature === signature) {
      res.json({
        targetLang: targetLangRaw,
        strings: cached.strings,
        plans: cached.plans,
        walletNote: cached.walletNote,
        rtl: cached.rtl,
        cached: true,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Automatic AI translation for this language requires GEMINI_API_KEY in the environment secrets panel.',
      });
      return;
    }

    try {
      const payloadForTranslation = {
        strings,
        plans: plansInput.map(
          (p: { id: string; title: string; subtitle: string; quality: string; features: string[] }) => ({
            id: p.id,
            title: p.title,
            subtitle: p.subtitle,
            quality: p.quality,
            features: p.features,
          }),
        ),
        walletNote,
      };

      const prompt = `Translate the following JSON payload from English into "${targetLangName}" (language code: "${targetLangRaw}").
Rules:
1. Return ONLY a valid JSON object matching the exact structure: { "rtl": boolean, "strings": { ...same keys... }, "plans": [ { "id": string, "title": string, "subtitle": string, "quality": string, "features": string[] } ], "walletNote": string }.
2. Preserve all JSON keys, plan IDs, numbers, currency symbols ($ / USDT), technical tokens (4K, 8K, HD, UHD, 60fps, IPTV, Binance Pay, QR, Xtream, M3U, VOD), and placeholder tokens like {count}, {days}, {total}, {order}, {name}, {year} completely intact!
3. Set "rtl" to true ONLY if "${targetLangName}" is a right-to-left script (such as Arabic, Hebrew, Persian, Urdu, Pashto, Sindhi, Uyghur).
4. Make the translation natural, fluent, and idiomatic for an e-commerce digital streaming subscription platform.

Input JSON:
${JSON.stringify(payloadForTranslation)}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        rtl?: boolean;
        strings?: Record<string, string>;
        plans?: Array<{
          id: string;
          title: string;
          subtitle: string;
          quality: string;
          features: string[];
        }>;
        walletNote?: string;
      };

      const plansMap: Record<
        string,
        { title: string; subtitle: string; quality: string; features: string[] }
      > = {};
      if (Array.isArray(parsed.plans)) {
        for (const item of parsed.plans) {
          if (item && item.id) {
            plansMap[item.id] = {
              title: item.title,
              subtitle: item.subtitle,
              quality: item.quality,
              features: Array.isArray(item.features) ? item.features : [],
            };
          }
        }
      }

      const baseLang = normalizedKey.split('-')[0];
      const isRtl = typeof parsed.rtl === 'boolean' ? parsed.rtl : RTL_LANG_CODES.has(baseLang);

      const entry: TranslationCacheEntry = {
        signature,
        strings: parsed.strings || strings,
        plans: plansMap,
        walletNote: parsed.walletNote || walletNote,
        rtl: isRtl,
        updatedAt: new Date().toISOString(),
      };

      translationCache[normalizedKey] = entry;
      saveTranslationCache(translationCache);

      res.json({
        targetLang: targetLangRaw,
        strings: entry.strings,
        plans: entry.plans,
        walletNote: entry.walletNote,
        rtl: entry.rtl,
        cached: false,
      });
    } catch (err) {
      console.error('Translation error:', err);
      res.status(502).json({
        error:
          err instanceof Error
            ? `Automatic translation failed: ${err.message}`
            : 'Automatic translation service temporarily unavailable.',
      });
    }
  });

  // Visitor Tracking
  app.post('/api/visitors/track', (req, res) => {
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.slice(0, 64) : '';
    const { day, month, year } = getDateKeys();

    if (!store.visitors.seenSessionsByDay[day]) {
      store.visitors.seenSessionsByDay[day] = [];
    }

    const allDayKeys = Object.keys(store.visitors.seenSessionsByDay).sort();
    if (allDayKeys.length > 7) {
      for (const oldKey of allDayKeys.slice(0, allDayKeys.length - 7)) {
        delete store.visitors.seenSessionsByDay[oldKey];
      }
    }

    const seenList = store.visitors.seenSessionsByDay[day];
    if (!sessionId || !seenList.includes(sessionId)) {
      if (sessionId) {
        seenList.push(sessionId);
      }
      store.visitors.daily[day] = (store.visitors.daily[day] ?? 0) + 1;
      store.visitors.monthly[month] = (store.visitors.monthly[month] ?? 0) + 1;
      store.visitors.yearly[year] = (store.visitors.yearly[year] ?? 0) + 1;
      saveStore();
    }

    res.json({
      today: store.visitors.daily[day] ?? 0,
      thisMonth: store.visitors.monthly[month] ?? 0,
      thisYear: store.visitors.yearly[year] ?? 0,
    });
  });

  // ==================== ANALYTICS API ENDPOINTS ====================
  
  // Analytics: Initialize Session
  app.post('/api/analytics/session', async (req, res) => {
    try {
      await connectDB();
      const { AnalyticsSession } = await import('./src/lib/models.ts');
      const { getGeolocation } = await import('./src/lib/geolocation.ts');

      const {
        sessionId,
        visitorId,
        device,
        browser,
        os,
        language,
        referrer,
        pageUrl,
        pageTitle,
        utmSource,
        utmMedium,
        utmCampaign,
      } = req.body;

      if (!sessionId) {
        res.json({ success: true, sessionId: 'anonymous' }); // Silent fail
        return;
      }

      // Get IP address (considering proxies)
      const ipAddress = 
        (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
        req.socket.remoteAddress ||
        'unknown';

      // Check if session already exists
      let session = await AnalyticsSession.findOne({ sessionId });
      
      if (!session) {
        // Get geolocation from IP (async, non-blocking)
        let country: string | undefined;
        let city: string | undefined;
        try {
          const geo = await getGeolocation(ipAddress);
          country = geo.country;
          city = geo.city;
        } catch {
          // Geolocation is non-critical, ignore errors
        }

        // Create new session
        session = new AnalyticsSession({
          sessionId,
          userId: undefined,
          ipAddress,
          userAgent: req.headers['user-agent'] || 'unknown',
          country,
          city,
          device,
          browser,
          os,
          language,
          referrer: referrer || undefined,
          utmSource,
          utmMedium,
          utmCampaign,
          startedAt: new Date().toISOString(),
          pageViews: 1,
          hasInteraction: false,
          hasConversion: false,
          bounced: false,
        });

        await session.save();

        // Notify SSE clients
        broadcastRealtimeUpdate();
      }

      res.json({ success: true, sessionId });
    } catch (error) {
      console.error('Analytics session init error:', error);
      // Don't fail the request, just log the error
      res.json({ success: false, error: 'Analytics temporarily unavailable', sessionId: req.body.sessionId || 'anonymous' });
    }
  });

  // Analytics: Track Page View
  app.post('/api/analytics/pageview', async (req, res) => {
    try {
      await connectDB();
      const { AnalyticsSession, AnalyticsPageView } = await import('./src/lib/models.ts');

      const { sessionId, pageUrl, pageTitle, timeOnPage } = req.body;

      if (!sessionId) {
        res.json({ success: true }); // Silent fail
        return;
      }

      // Update session page views count
      await AnalyticsSession.updateOne(
        { sessionId },
        { 
          $inc: { pageViews: 1 },
          $set: { endedAt: new Date().toISOString() }
        }
      );

      // Record page view
      const pageView = new AnalyticsPageView({
        sessionId,
        pageUrl,
        pageTitle,
        timestamp: new Date().toISOString(),
        timeOnPage: timeOnPage || undefined,
      });

      await pageView.save();

      res.json({ success: true });
    } catch (error) {
      console.error('Analytics pageview error:', error);
      // Don't fail the request, just log the error
      res.json({ success: false, error: 'Analytics temporarily unavailable' });
    }
  });

  // Analytics: Track Event
  app.post('/api/analytics/event', async (req, res) => {
    try {
      await connectDB();
      const { AnalyticsEvent } = await import('./src/lib/models.ts');

      const {
        sessionId,
        eventType,
        eventCategory,
        eventAction,
        eventLabel,
        eventValue,
        pageUrl,
        metadata,
      } = req.body;

      if (!sessionId) {
        res.json({ success: true }); // Silent fail
        return;
      }

      const event = new AnalyticsEvent({
        sessionId,
        eventType,
        eventCategory,
        eventAction,
        eventLabel,
        eventValue,
        pageUrl,
        timestamp: new Date().toISOString(),
        metadata,
      });

      await event.save();

      res.json({ success: true });
    } catch (error) {
      console.error('Analytics event error:', error);
      // Don't fail the request, just log the error
      res.json({ success: false, error: 'Analytics temporarily unavailable' });
    }
  });

  // Analytics: Track Interaction
  app.post('/api/analytics/interaction', async (req, res) => {
    try {
      await connectDB();
      const { AnalyticsSession } = await import('./src/lib/models.ts');

      const { sessionId } = req.body;

      if (!sessionId) {
        res.json({ success: true }); // Silent fail
        return;
      }

      await AnalyticsSession.updateOne(
        { sessionId },
        { 
          $set: { 
            hasInteraction: true,
            bounced: false,
            endedAt: new Date().toISOString()
          }
        }
      );

      broadcastRealtimeUpdate();
      res.json({ success: true });
    } catch (error) {
      console.error('Analytics interaction error:', error);
      // Don't fail the request, just log the error
      res.json({ success: false, error: 'Analytics temporarily unavailable' });
    }
  });

  // Analytics: Track Conversion
  app.post('/api/analytics/conversion', async (req, res) => {
    try {
      await connectDB();
      const { AnalyticsSession, AnalyticsEvent } = await import('./src/lib/models.ts');

      const { sessionId, conversionType, value, metadata } = req.body;

      // Update session
      await AnalyticsSession.updateOne(
        { sessionId },
        { 
          $set: { 
            hasConversion: true,
            hasInteraction: true,
            bounced: false,
            endedAt: new Date().toISOString()
          }
        }
      );

      // Record conversion event
      const event = new AnalyticsEvent({
        sessionId,
        eventType: 'purchase_complete',
        eventCategory: 'conversion',
        eventAction: conversionType,
        eventValue: value,
        pageUrl: req.headers.referer || 'unknown',
        timestamp: new Date().toISOString(),
        metadata,
      });

      await event.save();

      res.json({ success: true });
    } catch (error) {
      console.error('Analytics conversion error:', error);
      res.status(500).json({ error: 'Failed to track conversion' });
    }
  });

  // Analytics: End Session
  app.post('/api/analytics/session/end', async (req, res) => {
    try {
      await connectDB();
      const { AnalyticsSession } = await import('./src/lib/models.ts');

      const { sessionId } = req.body;

      const session = await AnalyticsSession.findOne({ sessionId });
      
      if (session && !session.endedAt) {
        const startTime = new Date(session.startedAt).getTime();
        const endTime = Date.now();
        const duration = Math.round((endTime - startTime) / 1000); // seconds

        // If no interaction and only 1 page view, mark as bounced
        const bounced = !session.hasInteraction && session.pageViews <= 1;

        await AnalyticsSession.updateOne(
          { sessionId },
          { 
            $set: { 
              endedAt: new Date().toISOString(),
              duration,
              bounced
            }
          }
        );
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Analytics session end error:', error);
      res.status(500).json({ error: 'Failed to end session' });
    }
  });

  // ==================== ANALYTICS DASHBOARD API ====================
  
  // Get Analytics Summary
  app.get('/api/admin/analytics/summary', requireAdmin, async (req, res) => {
    try {
      await connectDB();
      const { AnalyticsSession, AnalyticsEvent, AnalyticsDailySummary } = await import('./src/lib/models.ts');

      const date = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().split('T')[0];

      // Try to get cached daily summary first
      const cached = await AnalyticsDailySummary.findOne({ date });

      if (cached) {
        return res.json(cached.toObject());
      }

      {
        // Calculate on the fly
        const startOfDay = new Date(date + 'T00:00:00.000Z');
        const endOfDay = new Date(date + 'T23:59:59.999Z');

        const sessions = await AnalyticsSession.find({
          startedAt: { $gte: startOfDay.toISOString(), $lte: endOfDay.toISOString() }
        });

        const events = await AnalyticsEvent.find({
          timestamp: { $gte: startOfDay.toISOString(), $lte: endOfDay.toISOString() }
        });

        const totalSessions = sessions.length;
        const totalInteractions = sessions.filter(s => s.hasInteraction).length;
        const totalConversions = sessions.filter(s => s.hasConversion).length;
        const bouncedSessions = sessions.filter(s => s.bounced).length;
        const totalPageViews = sessions.reduce((sum, s) => sum + s.pageViews, 0);
        
        const deviceBreakdown = {
          desktop: sessions.filter(s => s.device === 'desktop').length,
          mobile: sessions.filter(s => s.device === 'mobile').length,
          tablet: sessions.filter(s => s.device === 'tablet').length,
        };

        const sessionsWithDuration = sessions.filter((s) => (s.duration ?? 0) > 0);
        const avgSessionDuration =
          sessionsWithDuration.length > 0
            ? Math.round(
                sessionsWithDuration.reduce((sum, s) => sum + (s.duration ?? 0), 0) /
                  sessionsWithDuration.length,
              )
            : 0;

        const summary = {
          date,
          totalVisitors: totalSessions,
          totalSessions,
          totalPageViews,
          totalInteractions,
          totalConversions,
          bounceRate: totalSessions > 0 ? Math.round((bouncedSessions / totalSessions) * 100) : 0,
          conversionRate: totalSessions > 0 ? Math.round((totalConversions / totalSessions) * 100) : 0,
          avgSessionDuration,
          deviceBreakdown,
        };

        return res.json(summary);
      }
    } catch (error) {
      console.error('Analytics summary error:', error);
      res.status(500).json({ error: 'Failed to get analytics summary' });
    }
  });

  // Get Analytics Sessions (with filters)
  app.get('/api/admin/analytics/sessions', requireAdmin, async (req, res) => {
    try {
      await connectDB();
      const { AnalyticsSession } = await import('./src/lib/models.ts');

      const date = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().split('T')[0];
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;

      const startOfDay = new Date(date + 'T00:00:00.000Z');
      const endOfDay = new Date(date + 'T23:59:59.999Z');

      const sessions = await AnalyticsSession.find({
        startedAt: { $gte: startOfDay.toISOString(), $lte: endOfDay.toISOString() }
      })
        .sort({ startedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);

      const total = await AnalyticsSession.countDocuments({
        startedAt: { $gte: startOfDay.toISOString(), $lte: endOfDay.toISOString() }
      });

      res.json({
        sessions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        }
      });
    } catch (error) {
      console.error('Analytics sessions error:', error);
      res.status(500).json({ error: 'Failed to get sessions' });
    }
  });

  // Get Real-time Active Visitors (REST)
  app.get('/api/admin/analytics/realtime', requireAdmin, async (req, res) => {
    try {
      await connectDB();
      const { AnalyticsSession } = await import('./src/lib/models.ts');

      // Get sessions active in the last 5 minutes
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

      const activeSessions = await AnalyticsSession.find({
        $or: [
          { endedAt: { $gte: fiveMinutesAgo } },
          { endedAt: { $exists: false } }
        ],
        startedAt: { $gte: fiveMinutesAgo }
      });

      res.json({
        activeVisitors: activeSessions.length,
        sessions: activeSessions.map(s => ({
          sessionId: s.sessionId,
          country: s.country,
          city: s.city,
          device: s.device,
          browser: s.browser,
          os: s.os,
          pageViews: s.pageViews,
          hasInteraction: s.hasInteraction,
          hasConversion: s.hasConversion,
          startedAt: s.startedAt,
        }))
      });
    } catch (error) {
      console.error('Analytics realtime error:', error);
      res.status(500).json({ error: 'Failed to get realtime data' });
    }
  });

  // ── Realtime Analytics: Server-Sent Events Stream ──
  app.get('/api/admin/analytics/realtime/stream', async (req, res) => {
    // For SSE, EventSource can't send headers — accept token via query param
    const token = typeof req.query.token === 'string' ? req.query.token : extractBearer(req);
    let isAdmin = false;
    const legacyPayload = verifyToken(token);
    if (legacyPayload?.uid) {
      const user = store.users.find((u) => u.id === legacyPayload.uid);
      isAdmin = !!user && user.role === 'admin';
    } else if (legacyPayload?.type === 'admin' && legacyPayload.adminId) {
      isAdmin = true;
    }
    if (!isAdmin && token) {
      const { verifyToken: verifyClientAuthToken } = await import('./src/lib/client-auth.ts');
      const clientAuthPayload = verifyClientAuthToken(token);
      if (clientAuthPayload?.type === 'admin' && clientAuthPayload.adminId) {
        isAdmin = true;
      }
    }
    if (!isAdmin) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }
    // SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    // Add this client to the set
    realtimeClients.add(res);

    // Send initial ping
    res.write(`data: ${JSON.stringify({ type: 'connected', ts: Date.now() })}\n\n`);

    // Send heartbeat every 25s to keep connection alive
    const heartbeat = setInterval(() => {
      try {
        res.write(`: heartbeat\n\n`);
      } catch {
        clearInterval(heartbeat);
        realtimeClients.delete(res);
      }
    }, 25_000);

    // Auto-push realtime data every 10s
    const pushData = setInterval(async () => {
      try {
        await connectDB();
        const { AnalyticsSession } = await import('./src/lib/models.ts');
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
        const sessions = await AnalyticsSession.find({
          $or: [
            { endedAt: { $gte: fiveMinutesAgo } },
            { endedAt: { $exists: false } }
          ],
          startedAt: { $gte: fiveMinutesAgo }
        });
        const payload = JSON.stringify({
          type: 'realtime',
          ts: Date.now(),
          activeVisitors: sessions.length,
          sessions: sessions.map(s => ({
            sessionId: s.sessionId,
            country: s.country,
            city: s.city,
            device: s.device,
            pageViews: s.pageViews,
            hasInteraction: s.hasInteraction,
            startedAt: s.startedAt,
          }))
        });
        res.write(`data: ${payload}\n\n`);
      } catch {
        // Ignore if client disconnected
      }
    }, 10_000);

    // Cleanup on client disconnect
    req.on('close', () => {
      clearInterval(heartbeat);
      clearInterval(pushData);
      realtimeClients.delete(res);
    });
  });

  // Get Analytics by Country
  app.get('/api/admin/analytics/countries', requireAdmin, async (req, res) => {
    try {
      await connectDB();
      const { AnalyticsSession } = await import('./src/lib/models.ts');

      const date = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().split('T')[0];
      
      const startOfDay = new Date(date + 'T00:00:00.000Z');
      const endOfDay = new Date(date + 'T23:59:59.999Z');

      const sessions = await AnalyticsSession.find({
        startedAt: { $gte: startOfDay.toISOString(), $lte: endOfDay.toISOString() }
      });

      const countryCounts: Record<string, number> = {};
      
      sessions.forEach(session => {
        const country = session.country || 'Unknown';
        countryCounts[country] = (countryCounts[country] || 0) + 1;
      });

      const countries = Object.entries(countryCounts)
        .map(([country, count]) => ({ country, visitors: count }))
        .sort((a, b) => b.visitors - a.visitors);

      res.json({ countries });
    } catch (error) {
      console.error('Analytics countries error:', error);
      res.status(500).json({ error: 'Failed to get country data' });
    }
  });

  // Get Analytics Events
  app.get('/api/admin/analytics/events', requireAdmin, async (req, res) => {
    try {
      await connectDB();
      const { AnalyticsEvent } = await import('./src/lib/models.ts');

      const date = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().split('T')[0];
      const eventType = req.query.eventType as string;
      
      const startOfDay = new Date(date + 'T00:00:00.000Z');
      const endOfDay = new Date(date + 'T23:59:59.999Z');

      const query: any = {
        timestamp: { $gte: startOfDay.toISOString(), $lte: endOfDay.toISOString() }
      };

      if (eventType) {
        query.eventType = eventType;
      }

      const events = await AnalyticsEvent.find(query)
        .sort({ timestamp: -1 })
        .limit(100);

      res.json({ events });
    } catch (error) {
      console.error('Analytics events error:', error);
      res.status(500).json({ error: 'Failed to get events' });
    }
  });

  // ==================== ANALYTICS CLEANUP API ====================

  // Get Cleanup Status (database size, records count)
  app.get('/api/admin/analytics/cleanup/status', requireAdmin, async (_req, res) => {
    try {
      const { getCleanupStatus } = await import('./src/lib/analytics-cleanup.ts');
      const status = await getCleanupStatus();
      res.json(status);
    } catch (error) {
      console.error('Get cleanup status error:', error);
      res.status(500).json({ error: 'Failed to get cleanup status' });
    }
  });

  // Manual Cleanup Trigger (Admin can clear all data manually)
  app.post('/api/admin/analytics/cleanup/trigger', requireAdmin, async (_req, res) => {
    try {
      const { triggerManualCleanup } = await import('./src/lib/analytics-cleanup.ts');
      const result = await triggerManualCleanup();
      
      if (result.success) {
        res.json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Manual cleanup error:', error);
      res.status(500).json({ 
        success: false, 
        message: error instanceof Error ? error.message : 'Unknown error',
        stats: { sessionsDeleted: 0, pageViewsDeleted: 0, eventsDeleted: 0, summariesDeleted: 0 }
      });
    }
  });

  // ==================== END ANALYTICS API ====================

  // Public bootstrap
  app.get('/api/public/bootstrap', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    await syncStoreFromMongoIfNeeded();
    const activePlans = sortPlans(store.plans.filter((p) => p.active));
    const activePromos: PublicPromoInfo[] =
      store.settings.promoBannerEnabled !== false
        ? store.promoCodes
            .filter((p) => p.active)
            .map((p) => ({
              id: p.id,
              code: p.code,
              discountPercent: p.discountPercent,
            }))
        : [];
    res.json({
      plans: activePlans,
      settings: {
        ...store.settings,
        paypalClientSecret: undefined,
        paypalHasSecret: Boolean(store.settings.paypalClientSecret),
      },
      activePromos,
    });
  });

  // Promo code validation for checkout
  app.post('/api/promos/validate', async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const planId = typeof req.body?.planId === 'string' ? req.body.planId : '';
    const rawQty = Number(req.body?.quantity);
    const quantity = Number.isFinite(rawQty) ? Math.min(50, Math.max(1, Math.floor(rawQty))) : 1;

    if (!rawCode) {
      res.status(400).json({ error: 'Please enter a promo code.' });
      return;
    }

    const promo = store.promoCodes.find((p) => p.code.toUpperCase() === rawCode && p.active);
    if (!promo) {
      res.status(404).json({ error: 'Invalid or expired promo code.' });
      return;
    }

    const plan = store.plans.find((p) => p.id === planId);
    const unitPriceUsdt = plan ? plan.priceUsdt : 0;
    const subtotalUsdt = roundUsdt(unitPriceUsdt * quantity);
    const discountAmountUsdt = roundUsdt((subtotalUsdt * promo.discountPercent) / 100);
    const finalAmountUsdt = plan ? Math.max(0.5, roundUsdt(subtotalUsdt - discountAmountUsdt)) : 0;

    res.json({
      valid: true,
      code: promo.code,
      discountPercent: promo.discountPercent,
      unitPriceUsdt,
      quantity,
      subtotalUsdt,
      discountAmountUsdt,
      finalAmountUsdt,
    });
  });

  // Auth routes
  app.get('/api/auth/admin-status', (_req, res) => {
    const hasAdmin = store.users.some((u) => u.role === 'admin');
    res.json({ initialized: hasAdmin });
  });

  app.post('/api/auth/setup-admin', (req, res) => {
    const hasAdmin = store.users.some((u) => u.role === 'admin');
    if (hasAdmin) {
      res.status(409).json({ error: 'Administrator account is already initialized.' });
      return;
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : 'Platform Admin';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Please enter a valid email and a password of at least 6 characters.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const adminUser: StoredUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name: name || 'Platform Admin',
      email,
      role: 'admin',
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: new Date().toISOString(),
    };
    store.users.push(adminUser);
    saveStore();

    const token = signToken({
      uid: adminUser.id,
      role: 'admin',
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ user: sanitizeUser(adminUser), token });
  });

  // ==================== CLIENT ACCOUNT SYSTEM ====================
  
  // Client Registration
  app.post('/api/client/register', async (req, res) => {
    try {
      await connectDB();
      const { ClientAccount } = await import('./src/lib/models.ts');
      const { hashPassword, signClientToken, isValidEmail, sanitizeClientAccount } = await import('./src/lib/client-auth.ts');

      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : undefined;
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      // Validation
      if (!name || name.length < 2) {
        res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
        return;
      }

      if (!email || !isValidEmail(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }

      if (!password || password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters long.' });
        return;
      }

      // Check if email already exists
      const existingAccount = await ClientAccount.findOne({ email });
      if (existingAccount) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      // Hash password
      const { hash, salt } = hashPassword(password);

      // Create new client account
      const clientAccount = new ClientAccount({
        id: `client-${crypto.randomUUID()}`,
        name,
        email,
        phone,
        passwordHash: hash,
        passwordSalt: salt,
        accountStatus: 'pending_activation',
        hasActiveSubscription: false,
        lastSubscriptionCheck: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      });

      await clientAccount.save();

      // Generate token
      const token = signClientToken(clientAccount.id);

      console.log(`✅ New client registered: ${email} (${clientAccount.id})`);

      res.json({
        account: sanitizeClientAccount(clientAccount),
        token,
        message: 'Account created successfully! You can now purchase a subscription plan.',
      });
    } catch (error) {
      console.error('Client registration error:', error);
      res.status(500).json({ error: 'Failed to create account. Please try again.' });
    }
  });

  // Client Login
  app.post('/api/client/login', async (req, res) => {
    try {
      await connectDB();
      const { ClientAccount } = await import('./src/lib/models.ts');
      const { verifyPassword, signClientToken, sanitizeClientAccount } = await import('./src/lib/client-auth.ts');

      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'Please enter your email and password.' });
        return;
      }

      // Find client account
      const clientAccount = await ClientAccount.findOne({ email });

      if (!clientAccount || !verifyPassword(password, clientAccount.passwordHash, clientAccount.passwordSalt)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      // Check if account is suspended
      if (clientAccount.accountStatus === 'suspended') {
        res.status(403).json({ error: 'Your account has been suspended. Please contact support.' });
        return;
      }

      // Generate token
      const token = signClientToken(clientAccount.id);

      console.log(`✅ Client logged in: ${email} (${clientAccount.id})`);

      res.json({
        account: sanitizeClientAccount(clientAccount),
        token,
      });
    } catch (error) {
      console.error('Client login error:', error);
      res.status(500).json({ error: 'Login failed. Please try again.' });
    }
  });

  // Get Client Profile
  app.get('/api/client/me', async (req, res) => {
    try {
      const { requireClientAuth, sanitizeClientAccount } = await import('./src/lib/client-auth.ts');
      
      // Manually check auth
      const { extractBearer, verifyToken } = await import('./src/lib/client-auth.ts');
      const token = extractBearer(req);
      const payload = verifyToken(token);
      
      if (!payload || payload.type !== 'client') {
        res.status(401).json({ error: 'Client authentication required.' });
        return;
      }

      await connectDB();
      const { ClientAccount } = await import('./src/lib/models.ts');

      const clientAccount = await ClientAccount.findOne({ id: payload.clientId });

      if (!clientAccount) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }

      res.json({ account: sanitizeClientAccount(clientAccount) });
    } catch (error) {
      console.error('Get client profile error:', error);
      res.status(500).json({ error: 'Failed to load account information.' });
    }
  });

  // Request Subscription (with payment proof)
  app.post('/api/client/subscription/request', async (req, res) => {
    try {
      const { extractBearer, verifyToken } = await import('./src/lib/client-auth.ts');
      const token = extractBearer(req);
      const payload = verifyToken(token);
      
      if (!payload || payload.type !== 'client') {
        res.status(401).json({ error: 'Client authentication required.' });
        return;
      }

      await connectDB();
      const { ClientAccount, PendingSubscription, Plan } = await import('./src/lib/models.ts');
      const { generateOrderNumber, isValidDataUrl } = await import('./src/lib/client-auth.ts');

      const clientAccount = await ClientAccount.findOne({ id: payload.clientId });

      if (!clientAccount) {
        res.status(404).json({ error: 'Account not found.' });
        return;
      }

      const planId = typeof req.body?.planId === 'string' ? req.body.planId : '';
      const paymentProofUrl = typeof req.body?.paymentProofUrl === 'string' ? req.body.paymentProofUrl : '';
      const binanceTxId = typeof req.body?.binanceTxId === 'string' ? req.body.binanceTxId.trim() : undefined;
      const customerNote = typeof req.body?.customerNote === 'string' ? req.body.customerNote.trim() : undefined;

      // Validation
      if (!planId) {
        res.status(400).json({ error: 'Please select a subscription plan.' });
        return;
      }

      if (!paymentProofUrl || !isValidDataUrl(paymentProofUrl)) {
        res.status(400).json({ error: 'Please upload a valid payment proof screenshot.' });
        return;
      }

      // Check if plan exists
      await syncStoreFromMongoIfNeeded();
      const plan = store.plans.find((p) => p.id === planId) || (await Plan.findOne({ id: planId }));

      if (!plan || !plan.active) {
        res.status(404).json({ error: 'Selected plan not found or is no longer available.' });
        return;
      }

      // Create pending subscription
      const pendingSubscription = new PendingSubscription({
        id: `pending-${crypto.randomUUID()}`,
        clientAccountId: clientAccount.id,
        orderNumber: generateOrderNumber(),
        planId: plan.id,
        planTitle: plan.title,
        priceUsdt: plan.priceUsdt,
        durationDays: plan.durationDays,
        paymentProofUrl,
        binanceTxId,
        customerNote,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });

      await pendingSubscription.save();

      console.log(`📝 New subscription request: ${pendingSubscription.orderNumber} by ${clientAccount.email}`);

      res.json({
        subscription: {
          id: pendingSubscription.id,
          orderNumber: pendingSubscription.orderNumber,
          planTitle: pendingSubscription.planTitle,
          priceUsdt: pendingSubscription.priceUsdt,
          status: pendingSubscription.status,
          createdAt: pendingSubscription.createdAt,
        },
        message: 'Subscription request submitted successfully! Please wait for admin approval.',
      });
    } catch (error) {
      console.error('Subscription request error:', error);
      res.status(500).json({ error: 'Failed to submit subscription request.' });
    }
  });

  // Get Client Subscriptions
  app.get('/api/client/subscriptions', async (req, res) => {
    try {
      const { extractBearer, verifyToken } = await import('./src/lib/client-auth.ts');
      const token = extractBearer(req);
      const payload = verifyToken(token);
      
      if (!payload || payload.type !== 'client') {
        res.status(401).json({ error: 'Client authentication required.' });
        return;
      }

      await connectDB();
      const { PendingSubscription, Order } = await import('./src/lib/models.ts');

      // Get pending subscriptions
      const pendingSubscriptions = await PendingSubscription.find({ 
        clientAccountId: payload.clientId 
      }).sort({ createdAt: -1 });

      // Get approved/active subscriptions from Order collection
      const activeOrders = await Order.find({
        userId: payload.clientId,
        status: { $in: ['active', 'pending'] }
      }).sort({ createdAt: -1 });

      res.json({
        pending: pendingSubscriptions.map(sub => ({
          id: sub.id,
          orderNumber: sub.orderNumber,
          planTitle: sub.planTitle,
          priceUsdt: sub.priceUsdt,
          durationDays: sub.durationDays,
          status: sub.status,
          adminNote: sub.adminNote,
          createdAt: sub.createdAt,
          reviewedAt: sub.reviewedAt,
        })),
        active: activeOrders.map(order => ({
          id: order.id,
          orderNumber: order.id,
          planTitle: order.planTitle,
          status: order.status,
          activatedAt: order.activatedAt,
          expiresAt: order.expiresAt,
          credentials: order.credentials,
        })),
      });
    } catch (error) {
      console.error('Get subscriptions error:', error);
      res.status(500).json({ error: 'Failed to load subscriptions.' });
    }
  });

  // ==================== CLIENT CHAT ENDPOINTS ====================

  // Get Client Chat Thread
  app.get('/api/client/chat', async (req, res) => {
    try {
      const { extractBearer, verifyToken } = await import('./src/lib/client-auth.ts');
      const token = extractBearer(req);
      const payload = verifyToken(token);
      
      if (!payload || payload.type !== 'client') {
        res.status(401).json({ error: 'Client authentication required.' });
        return;
      }

      await connectDB();
      const { ClientChat, ClientAccount } = await import('./src/lib/models.ts');

      // Get or create chat thread
      let chatThread = await ClientChat.findOne({ clientAccountId: payload.clientId });
      
      if (!chatThread) {
        // Create new chat thread
        const clientAccount = await ClientAccount.findOne({ id: payload.clientId });
        if (!clientAccount) {
          res.status(404).json({ error: 'Client account not found.' });
          return;
        }

        chatThread = new ClientChat({
          id: `clientchat-${crypto.randomUUID()}`,
          clientAccountId: payload.clientId,
          messages: [],
          unreadByAdmin: 0,
          unreadByClient: 0,
          lastMessageAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });

        await chatThread.save();
      }

      // Mark messages as read by client
      if (chatThread.unreadByClient > 0) {
        chatThread.unreadByClient = 0;
        await chatThread.save();
      }

      res.json({
        thread: {
          id: chatThread.id,
          messages: chatThread.messages,
          unreadByClient: chatThread.unreadByClient,
          lastMessageAt: chatThread.lastMessageAt,
        }
      });
    } catch (error) {
      console.error('Get client chat error:', error);
      res.status(500).json({ error: 'Failed to load chat.' });
    }
  });

  // Send Client Chat Message
  app.post('/api/client/chat/message', async (req, res) => {
    try {
      const { extractBearer, verifyToken } = await import('./src/lib/client-auth.ts');
      const token = extractBearer(req);
      const payload = verifyToken(token);
      
      if (!payload || payload.type !== 'client') {
        res.status(401).json({ error: 'Client authentication required.' });
        return;
      }

      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      
      if (!text || text.length === 0) {
        res.status(400).json({ error: 'Message text is required.' });
        return;
      }

      if (text.length > 2000) {
        res.status(400).json({ error: 'Message too long (max 2000 characters).' });
        return;
      }

      await connectDB();
      const { ClientChat, ClientAccount } = await import('./src/lib/models.ts');

      // Get client account
      const clientAccount = await ClientAccount.findOne({ id: payload.clientId });
      if (!clientAccount) {
        res.status(404).json({ error: 'Client account not found.' });
        return;
      }

      // Get or create chat thread
      let chatThread = await ClientChat.findOne({ clientAccountId: payload.clientId });
      
      if (!chatThread) {
        chatThread = new ClientChat({
          id: `clientchat-${crypto.randomUUID()}`,
          clientAccountId: payload.clientId,
          messages: [],
          unreadByAdmin: 0,
          unreadByClient: 0,
          lastMessageAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }

      // Create message
      const message = {
        id: `msg-${crypto.randomUUID()}`,
        senderId: payload.clientId,
        senderType: 'client' as const,
        senderName: clientAccount.name,
        text,
        createdAt: new Date().toISOString(),
      };

      chatThread.messages.push(message);
      chatThread.unreadByAdmin += 1;
      chatThread.unreadByClient = 0; // Reset client unread
      chatThread.lastMessageAt = message.createdAt;
      chatThread.updatedAt = message.createdAt;

      await chatThread.save();

      console.log(`💬 New client message from ${clientAccount.email}`);

      res.json({
        message: 'Message sent successfully.',
        thread: {
          id: chatThread.id,
          messages: chatThread.messages,
          unreadByClient: chatThread.unreadByClient,
          lastMessageAt: chatThread.lastMessageAt,
        }
      });
    } catch (error) {
      console.error('Send client chat message error:', error);
      res.status(500).json({ error: 'Failed to send message.' });
    }
  });

  // Legacy register endpoint (keep for backward compatibility)
  app.post('/api/auth/register', (_req, res) => {
    res.status(410).json({
      error: 'This endpoint is deprecated. Please use /api/client/register instead.',
      redirectTo: '/api/client/register'
    });
  });

  // ==================== ADMIN ACCOUNT SYSTEM ====================
  
  // Admin Setup (First-time only)
  app.post('/api/admin/setup', async (req, res) => {
    try {
      await connectDB();
      const { AdminAccount } = await import('./src/lib/models.ts');
      const { hashPassword, signAdminToken, isValidEmail, sanitizeAdminAccount } = await import('./src/lib/client-auth.ts');

      // Check if any admin already exists
      const existingAdmin = await AdminAccount.findOne({});
      if (existingAdmin) {
        res.status(409).json({ error: 'Admin account already exists. Please use login.' });
        return;
      }

      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : 'Platform Admin';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !isValidEmail(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }

      if (!password || password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters long.' });
        return;
      }

      // Hash password
      const { hash, salt } = hashPassword(password);

      // Create admin account
      const adminAccount = new AdminAccount({
        id: `admin-${crypto.randomUUID()}`,
        name,
        email,
        passwordHash: hash,
        passwordSalt: salt,
        permissions: ['all'], // Full permissions
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
      });

      await adminAccount.save();

      // Generate token
      const token = signAdminToken(adminAccount.id);

      console.log(`✅ Admin account created: ${email}`);

      res.json({
        admin: sanitizeAdminAccount(adminAccount),
        token,
        message: 'Admin account created successfully!',
      });
    } catch (error) {
      console.error('Admin setup error:', error);
      res.status(500).json({ error: 'Failed to create admin account.' });
    }
  });

  // Admin Login
  app.post('/api/admin/login', async (req, res) => {
    try {
      await connectDB();
      const { AdminAccount } = await import('./src/lib/models.ts');
      const { verifyPassword, signAdminToken, sanitizeAdminAccount } = await import('./src/lib/client-auth.ts');

      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'Please enter your email and password.' });
        return;
      }

      // Find admin account in MongoDB first, then fallback to legacy store.users
      const adminAccount = await AdminAccount.findOne({ email });

      if (adminAccount && verifyPassword(password, adminAccount.passwordHash, adminAccount.passwordSalt)) {
        adminAccount.lastLoginAt = new Date().toISOString();
        await adminAccount.save();

        const token = signAdminToken(adminAccount.id);
        console.log(`✅ Admin logged in: ${email}`);

        res.json({
          admin: sanitizeAdminAccount(adminAccount),
          token,
        });
        return;
      }

      const legacyAdmin = store.users.find((u) => u.role === 'admin' && u.email === email);
      if (legacyAdmin && verifyPassword(password, legacyAdmin.passwordHash, legacyAdmin.passwordSalt)) {
        const token = signToken({
          uid: legacyAdmin.id,
          exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
        });
        console.log(`✅ Legacy admin logged in: ${email}`);

        res.json({
          admin: sanitizeUser(legacyAdmin),
          token,
        });
        return;
      }

      res.status(401).json({ error: 'Invalid admin credentials.' });
    } catch (error) {
      console.error('Admin login error:', error);
      res.status(500).json({ error: 'Login failed. Please try again.' });
    }
  });

  // Get Admin Profile
  app.get('/api/admin/me', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      await connectDB();
      const { AdminAccount } = await import('./src/lib/models.ts');
      const { sanitizeAdminAccount } = await import('./src/lib/client-auth.ts');

      const adminAccount = await AdminAccount.findOne({ id: adminCtx.adminId });
      if (adminAccount) {
        res.json({ admin: sanitizeAdminAccount(adminAccount) });
        return;
      }

      res.json({
        admin: {
          id: adminCtx.adminId,
          name: adminCtx.adminName,
          email: adminCtx.adminEmail,
          role: 'admin',
          permissions: ['all'],
          createdAt: adminCtx.createdAt,
        },
      });
    } catch (error) {
      console.error('Get admin profile error:', error);
      res.status(500).json({ error: 'Failed to load admin information.' });
    }
  });

  // Admin: Get All Pending Subscription Requests
  app.get('/api/admin/subscriptions/pending', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      await connectDB();
      const { PendingSubscription, ClientAccount } = await import('./src/lib/models.ts');

      const pendingRequests = await PendingSubscription.find({ status: 'pending' })
        .sort({ createdAt: -1 });

      // Enrich with client account info
      const enrichedRequests = await Promise.all(
        pendingRequests.map(async (request) => {
          const client = await ClientAccount.findOne({ id: request.clientAccountId });
          return {
            id: request.id,
            orderNumber: request.orderNumber,
            clientName: client?.name || 'Unknown',
            clientEmail: client?.email || 'Unknown',
            planTitle: request.planTitle,
            priceUsdt: request.priceUsdt,
            durationDays: request.durationDays,
            paymentProofUrl: request.paymentProofUrl,
            binanceTxId: request.binanceTxId,
            customerNote: request.customerNote,
            createdAt: request.createdAt,
          };
        })
      );

      res.json({ requests: enrichedRequests });
    } catch (error) {
      console.error('Get pending subscriptions error:', error);
      res.status(500).json({ error: 'Failed to load pending requests.' });
    }
  });

  // Admin: Approve Subscription Request
  app.post('/api/admin/subscriptions/:id/approve', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      await connectDB();
      const { PendingSubscription, ClientAccount, Order } = await import('./src/lib/models.ts');

      const subscriptionId = req.params.id;
      const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim() : undefined;
      const credentials = req.body?.credentials; // { username, password, serverUrl, macAddress }

      // Find pending subscription
      const pendingSubscription = await PendingSubscription.findOne({ id: subscriptionId });

      if (!pendingSubscription) {
        res.status(404).json({ error: 'Subscription request not found.' });
        return;
      }

      if (pendingSubscription.status !== 'pending') {
        res.status(400).json({ error: 'This request has already been processed.' });
        return;
      }

      // Update pending subscription status
      pendingSubscription.status = 'approved';
      pendingSubscription.reviewedAt = new Date().toISOString();
      pendingSubscription.reviewedBy = adminCtx.adminId;
      pendingSubscription.adminNote = adminNote;
      await pendingSubscription.save();

      // Create active order
      const now = new Date();
      const expiresAt = new Date(now.getTime() + pendingSubscription.durationDays * 24 * 60 * 60 * 1000);

      const order = new Order({
        id: `order-${crypto.randomUUID()}`,
        userId: pendingSubscription.clientAccountId,
        planId: pendingSubscription.planId,
        planTitle: pendingSubscription.planTitle,
        quantity: 1,
        durationDays: pendingSubscription.durationDays,
        priceUsdt: pendingSubscription.priceUsdt,
        amountPaidUsdt: pendingSubscription.priceUsdt,
        paymentProofUrl: pendingSubscription.paymentProofUrl,
        status: 'active',
        createdAt: pendingSubscription.createdAt,
        activatedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
        credentials: credentials || {},
      });

      await order.save();

      // Update client account status
      const clientAccount = await ClientAccount.findOne({ id: pendingSubscription.clientAccountId });
      if (clientAccount) {
        clientAccount.accountStatus = 'active';
        clientAccount.hasActiveSubscription = true;
        clientAccount.activatedAt = now.toISOString();
        clientAccount.lastSubscriptionCheck = now.toISOString();
        clientAccount.markedForDeletionAt = undefined; // Clear deletion mark
        await clientAccount.save();
      }

      // Record permanently in RevenueLedger (never deleted)
      await recordPermanentRevenue({
        orderId: order.id,
        orderNumber: pendingSubscription.orderNumber,
        planTitle: pendingSubscription.planTitle,
        userName: clientAccount?.name || '',
        userEmail: clientAccount?.email || '',
        amountUsdt: roundUsdt(Number(pendingSubscription.priceUsdt) || 0),
        activatedAt: now.toISOString(),
      });

      console.log(`✅ Subscription approved: ${pendingSubscription.orderNumber}`);

      res.json({
        message: 'Subscription approved successfully!',
        order: {
          id: order.id,
          status: order.status,
          activatedAt: order.activatedAt,
          expiresAt: order.expiresAt,
        },
      });
    } catch (error) {
      console.error('Approve subscription error:', error);
      res.status(500).json({ error: 'Failed to approve subscription.' });
    }
  });

  // Admin: Reject Subscription Request
  app.post('/api/admin/subscriptions/:id/reject', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      await connectDB();
      const { PendingSubscription } = await import('./src/lib/models.ts');

      const subscriptionId = req.params.id;
      const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim() : 'Request rejected';

      // Find pending subscription
      const pendingSubscription = await PendingSubscription.findOne({ id: subscriptionId });

      if (!pendingSubscription) {
        res.status(404).json({ error: 'Subscription request not found.' });
        return;
      }

      if (pendingSubscription.status !== 'pending') {
        res.status(400).json({ error: 'This request has already been processed.' });
        return;
      }

      // Update status
      pendingSubscription.status = 'rejected';
      pendingSubscription.reviewedAt = new Date().toISOString();
      pendingSubscription.reviewedBy = adminCtx.adminId;
      pendingSubscription.adminNote = adminNote;
      await pendingSubscription.save();

      console.log(`❌ Subscription rejected: ${pendingSubscription.orderNumber}`);

      res.json({
        message: 'Subscription request rejected.',
      });
    } catch (error) {
      console.error('Reject subscription error:', error);
      res.status(500).json({ error: 'Failed to reject subscription.' });
    }
  });

  // Admin: Get All Client Accounts
  app.get('/api/admin/clients', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      await connectDB();
      const { ClientAccount, Order } = await import('./src/lib/models.ts');

      const clients = await ClientAccount.find({}).sort({ createdAt: -1 });

      // Get order counts for each client (merge MongoDB Order + store.orders)
      const clientsWithDetails = await Promise.all(
        clients.map(async (client) => {
          const mongoOrders = await Order.find({ userId: client.id });
          const legacyOrders = store.orders.filter((o) => o.userId === client.id);
          const activeMongo = mongoOrders.filter((o) => o.status === 'active').length;
          const activeLegacy = legacyOrders.filter((o) => o.status === 'active').length;
          const totalOrders = mongoOrders.length + legacyOrders.length;
          const activeOrdersCount = activeMongo + activeLegacy;

          return {
            id: client.id,
            name: client.name,
            email: client.email,
            phone: client.phone,
            accountStatus: client.accountStatus,
            hasActiveSubscription: client.hasActiveSubscription || activeOrdersCount > 0,
            createdAt: client.createdAt,
            activatedAt: client.activatedAt,
            markedForDeletionAt: client.markedForDeletionAt,
            totalOrders,
            activeOrders: activeOrdersCount,
          };
        })
      );

      res.json({
        clients: clientsWithDetails,
      });
    } catch (error) {
      console.error('Get clients error:', error);
      res.status(500).json({ error: 'Failed to load clients.' });
    }
  });

  // Admin: Suspend Client Account
  app.post('/api/admin/clients/:clientId/suspend', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      const { clientId } = req.params;
      const { reason } = req.body;

      await connectDB();
      const { ClientAccount } = await import('./src/lib/models.ts');

      const client = await ClientAccount.findOne({ id: clientId });
      
      if (!client) {
        res.status(404).json({ error: 'Client account not found.' });
        return;
      }

      if (client.accountStatus === 'suspended') {
        res.status(400).json({ error: 'Account is already suspended.' });
        return;
      }

      // Update account status to suspended
      client.accountStatus = 'suspended';
      await client.save();

      res.json({
        message: 'Account suspended successfully.',
        client: {
          id: client.id,
          name: client.name,
          email: client.email,
          accountStatus: client.accountStatus,
        },
      });
    } catch (error) {
      console.error('Suspend client error:', error);
      res.status(500).json({ error: 'Failed to suspend account.' });
    }
  });

  // Admin: Reactivate Client Account
  app.post('/api/admin/clients/:clientId/reactivate', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      const { clientId } = req.params;

      await connectDB();
      const { ClientAccount } = await import('./src/lib/models.ts');

      const client = await ClientAccount.findOne({ id: clientId });
      
      if (!client) {
        res.status(404).json({ error: 'Client account not found.' });
        return;
      }

      if (client.accountStatus === 'active') {
        res.status(400).json({ error: 'Account is already active.' });
        return;
      }

      // Update account status to active
      client.accountStatus = 'active';
      await client.save();

      res.json({
        message: 'Account reactivated successfully.',
        client: {
          id: client.id,
          name: client.name,
          email: client.email,
          accountStatus: client.accountStatus,
        },
      });
    } catch (error) {
      console.error('Reactivate client error:', error);
      res.status(500).json({ error: 'Failed to reactivate account.' });
    }
  });

  // Admin: Delete Client Account (Permanent)
  app.delete('/api/admin/clients/:clientId', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      const { clientId } = req.params;

      await connectDB();
      const { 
        ClientAccount, 
        Order, 
        ClientChat, 
        PendingSubscription 
      } = await import('./src/lib/models.ts');

      const client = await ClientAccount.findOne({ id: clientId });
      
      if (!client) {
        res.status(404).json({ error: 'Client account not found.' });
        return;
      }

      // Delete all related data
      await Promise.all([
        // Delete all orders
        Order.deleteMany({ userId: clientId }),
        // Delete chat threads
        ClientChat.deleteMany({ clientAccountId: clientId }),
        // Delete pending subscriptions
        PendingSubscription.deleteMany({ clientAccountId: clientId }),
        // Delete the client account itself
        ClientAccount.deleteOne({ id: clientId }),
      ]);

      // Also clean up store.orders and store.chats for this client (RevenueLedger stays intact)
      const beforeOrders = store.orders.length;
      const beforeChats = store.chats.length;
      store.orders = store.orders.filter((o) => o.userId !== clientId);
      store.chats = store.chats.filter((c) => c.userId !== clientId);
      if (store.orders.length !== beforeOrders || store.chats.length !== beforeChats) {
        await flushStoreAndClearCache(false);
      }

      res.json({
        message: 'Client account and all associated data deleted permanently.',
        deletedClient: {
          id: client.id,
          name: client.name,
          email: client.email,
        },
      });
    } catch (error) {
      console.error('Delete client error:', error);
      res.status(500).json({ error: 'Failed to delete account.' });
    }
  });

  // Admin: Get Account Cleanup Status
  app.get('/api/admin/cleanup/status', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      const { getCleanupStatus } = await import('./src/lib/account-cleanup.ts');
      const status = await getCleanupStatus();

      res.json(status);
    } catch (error) {
      console.error('Get cleanup status error:', error);
      res.status(500).json({ error: 'Failed to get cleanup status.' });
    }
  });

  // Admin: Trigger Manual Cleanup
  app.post('/api/admin/cleanup/run', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      const { triggerManualCleanup } = await import('./src/lib/account-cleanup.ts');
      const result = await triggerManualCleanup();

      res.json({
        message: 'Manual cleanup completed',
        result,
      });
    } catch (error) {
      console.error('Manual cleanup error:', error);
      res.status(500).json({ error: 'Failed to run cleanup.' });
    }
  });

  // ==================== ADMIN CHAT ENDPOINTS ====================

  // Admin: Get All Client Chats (Summary List)
  app.get('/api/admin/client-chats', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      await connectDB();
      const { ClientChat, ClientAccount } = await import('./src/lib/models.ts');

      // Get all chat threads
      const chatThreads = await ClientChat.find({}).sort({ lastMessageAt: -1 });

      // Get client accounts for additional info
      const clientIds = chatThreads.map(chat => chat.clientAccountId);
      const clientAccounts = await ClientAccount.find({ id: { $in: clientIds } });
      const clientMap = new Map(clientAccounts.map(c => [c.id, c]));

      const chatSummaries = chatThreads.map(chat => {
        const client = clientMap.get(chat.clientAccountId);
        const lastMessage = chat.messages.length > 0 
          ? chat.messages[chat.messages.length - 1] 
          : null;

        return {
          clientAccountId: chat.clientAccountId,
          clientName: client?.name || 'Unknown',
          clientEmail: client?.email || '',
          lastMessage: lastMessage?.text || '',
          lastMessageAt: chat.lastMessageAt,
          unreadByAdmin: chat.unreadByAdmin,
          hasActiveSubscription: client?.hasActiveSubscription || false,
          accountStatus: client?.accountStatus || 'pending_activation',
        };
      });

      res.json({ chats: chatSummaries });
    } catch (error) {
      console.error('Get admin chats error:', error);
      res.status(500).json({ error: 'Failed to load chats.' });
    }
  });

  // Admin: Get Specific Client Chat Thread
  app.get('/api/admin/client-chats/:clientAccountId', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      const clientAccountId = req.params.clientAccountId;

      await connectDB();
      const { ClientChat, ClientAccount } = await import('./src/lib/models.ts');

      // Get client account
      const clientAccount = await ClientAccount.findOne({ id: clientAccountId });
      if (!clientAccount) {
        res.status(404).json({ error: 'Client account not found.' });
        return;
      }

      // Get chat thread
      let chatThread = await ClientChat.findOne({ clientAccountId });
      
      if (!chatThread) {
        // Create new chat thread if it doesn't exist
        chatThread = new ClientChat({
          id: `clientchat-${crypto.randomUUID()}`,
          clientAccountId,
          messages: [],
          unreadByAdmin: 0,
          unreadByClient: 0,
          lastMessageAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        await chatThread.save();
      }

      // Mark messages as read by admin
      if (chatThread.unreadByAdmin > 0) {
        chatThread.unreadByAdmin = 0;
        await chatThread.save();
      }

      res.json({
        thread: {
          id: chatThread.id,
          clientAccountId: chatThread.clientAccountId,
          clientName: clientAccount.name,
          clientEmail: clientAccount.email,
          messages: chatThread.messages,
          unreadByAdmin: chatThread.unreadByAdmin,
          lastMessageAt: chatThread.lastMessageAt,
        }
      });
    } catch (error) {
      console.error('Get admin chat thread error:', error);
      res.status(500).json({ error: 'Failed to load chat thread.' });
    }
  });

  // Admin: Reply to Client Chat
  app.post('/api/admin/client-chats/:clientAccountId/reply', async (req, res) => {
    try {
      const adminCtx = await ensureAdmin(req, res);
      if (!adminCtx) return;

      const clientAccountId = req.params.clientAccountId;
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      
      if (!text || text.length === 0) {
        res.status(400).json({ error: 'Message text is required.' });
        return;
      }

      if (text.length > 2000) {
        res.status(400).json({ error: 'Message too long (max 2000 characters).' });
        return;
      }

      await connectDB();
      const { ClientChat, ClientAccount } = await import('./src/lib/models.ts');

      // Get client account
      const clientAccount = await ClientAccount.findOne({ id: clientAccountId });
      if (!clientAccount) {
        res.status(404).json({ error: 'Client account not found.' });
        return;
      }

      // Get or create chat thread
      let chatThread = await ClientChat.findOne({ clientAccountId });
      
      if (!chatThread) {
        chatThread = new ClientChat({
          id: `clientchat-${crypto.randomUUID()}`,
          clientAccountId,
          messages: [],
          unreadByAdmin: 0,
          unreadByClient: 0,
          lastMessageAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }

      // Create admin message
      const message = {
        id: `msg-${crypto.randomUUID()}`,
        senderId: adminCtx.adminId,
        senderType: 'admin' as const,
        senderName: adminCtx.adminName,
        text,
        createdAt: new Date().toISOString(),
      };

      chatThread.messages.push(message);
      chatThread.unreadByClient += 1;
      chatThread.unreadByAdmin = 0; // Reset admin unread
      chatThread.lastMessageAt = message.createdAt;
      chatThread.updatedAt = message.createdAt;

      await chatThread.save();

      console.log(`💬 Admin reply to ${clientAccount.email}`);

      res.json({
        message: 'Reply sent successfully.',
        thread: {
          id: chatThread.id,
          clientAccountId: chatThread.clientAccountId,
          clientName: clientAccount.name,
          clientEmail: clientAccount.email,
          messages: chatThread.messages,
          unreadByAdmin: chatThread.unreadByAdmin,
          lastMessageAt: chatThread.lastMessageAt,
        }
      });
    } catch (error) {
      console.error('Send admin reply error:', error);
      res.status(500).json({ error: 'Failed to send reply.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const requireAdminRole = Boolean(req.body?.requireAdminRole);

    const user = store.users.find((u) => u.email === email);
    
    console.log('[LOGIN] Attempt:', { 
      email, 
      requireAdminRole,
      totalUsers: store.users.length,
      customers: store.users.filter(u => u.role === 'customer').length,
      userFound: !!user
    });
    
    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      console.log('[LOGIN] Failed:', email);
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (requireAdminRole && user.role !== 'admin') {
      res.status(403).json({ error: 'This account does not have administrator privileges.' });
      return;
    }

    console.log('[LOGIN] Success:', { email, userId: user.id, role: user.role });

    const token = signToken({
      uid: user.id,
      role: user.role,
      exp: Date.now() + 14 * 24 * 60 * 60 * 1000,
    });
    res.json({ user: sanitizeUser(user), token });
  });

  app.get('/api/auth/me', async (req, res) => {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  app.put('/api/auth/update-account', async (req, res) => {
    const token = extractBearer(req);
    let payload: TokenPayload | null = verifyToken(token);
    if (!payload && token) {
      const { verifyToken: verifyClientAuthToken } = await import('./src/lib/client-auth.ts');
      payload = verifyClientAuthToken(token) as TokenPayload | null;
    }
    
    if (!payload) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' && req.body.newPassword.length > 0 
      ? req.body.newPassword 
      : undefined;

    try {
      // ✅ Handle Admin Account (MongoDB)
      if (payload.type === 'admin' && payload.adminId) {
        await connectDB();
        const { AdminAccount } = await import('./src/lib/models.ts');
        const { hashPassword: hashPasswordClient, verifyPassword: verifyPasswordClient, signAdminToken } = await import('./src/lib/client-auth.ts');

        const admin = await AdminAccount.findOne({ id: payload.adminId });
        if (!admin) {
          res.status(404).json({ error: 'Admin account not found.' });
          return;
        }

        // Verify current password
        if (!verifyPasswordClient(currentPassword, admin.passwordHash, admin.passwordSalt)) {
          res.status(401).json({ error: 'Current password is incorrect.' });
          return;
        }

        const prevEmail = admin.email;
        // Check if email is already taken
        if (email && email !== admin.email) {
          const emailTaken = await AdminAccount.findOne({ email, id: { $ne: admin.id } });
          if (emailTaken) {
            res.status(409).json({ error: 'Email address is already in use.' });
            return;
          }
          if (!email.includes('@')) {
            res.status(400).json({ error: 'Please enter a valid email address.' });
            return;
          }
          admin.email = email;
        }

        // Update name
        if (name) {
          admin.name = name;
        }

        // Update password if provided
        if (newPassword) {
          if (newPassword.length < 6) {
            res.status(400).json({ error: 'New password must be at least 6 characters.' });
            return;
          }
          const { hash, salt } = hashPasswordClient(newPassword);
          admin.passwordHash = hash;
          admin.passwordSalt = salt;
        }

        await admin.save();

        // Sync matching store.users entry if present
        const legacyIdx = store.users.findIndex((u) => u.id === admin.id || u.role === 'admin');
        if (legacyIdx !== -1) {
          store.users[legacyIdx] = {
            ...store.users[legacyIdx],
            name: admin.name,
            email: admin.email,
            passwordHash: admin.passwordHash,
            passwordSalt: admin.passwordSalt,
          };
          await flushStoreAndClearCache(false);
        }

        // Issue new token if email or password changed
        let newToken: string | undefined;
        if ((email && email !== prevEmail) || newPassword) {
          newToken = signAdminToken(admin.id);
        }

        res.json({ 
          user: {
            id: admin.id,
            name: admin.name,
            email: admin.email,
            role: 'admin',
            createdAt: admin.createdAt,
          },
          ...(newToken && { token: newToken })
        });
        return;
      }

      // ✅ Handle Legacy Users (store.json)
      if (payload.uid) {
        const authUser = store.users.find((u) => u.id === payload.uid);
        if (!authUser) {
          res.status(404).json({ error: 'User not found.' });
          return;
        }

        // Verify current password
        if (!verifyPassword(currentPassword, authUser.passwordHash, authUser.passwordSalt)) {
          res.status(401).json({ error: 'Current password is incorrect.' });
          return;
        }

        // Check if email is already taken by another user
        if (email && email !== authUser.email) {
          const emailTaken = store.users.some((u) => u.id !== authUser.id && u.email === email);
          if (emailTaken) {
            res.status(409).json({ error: 'Email address is already in use.' });
            return;
          }
          if (!email.includes('@')) {
            res.status(400).json({ error: 'Please enter a valid email address.' });
            return;
          }
          authUser.email = email;
        }

        // Update name
        if (name) {
          authUser.name = name;
        }

        // Update password if new one provided
        if (newPassword) {
          if (newPassword.length < 6) {
            res.status(400).json({ error: 'New password must be at least 6 characters.' });
            return;
          }
          const { hash, salt } = hashPassword(newPassword);
          authUser.passwordHash = hash;
          authUser.passwordSalt = salt;
        }

        saveStore();

        // Issue new token if email or password changed
        let newToken: string | undefined;
        if ((email && email !== authUser.email) || newPassword) {
          newToken = signToken({
            uid: authUser.id,
            role: authUser.role,
            exp: Date.now() + 14 * 24 * 60 * 60 * 1000,
          });
        }

        res.json({ 
          user: sanitizeUser(authUser),
          ...(newToken && { token: newToken })
        });
        return;
      }

      res.status(401).json({ error: 'Invalid authentication token.' });
    } catch (error) {
      console.error('Update account error:', error);
      res.status(500).json({ error: 'Failed to update account.' });
    }
  });

  // PayPal Smart Checkout API (requires authenticated customer)
  const getPaypalBase = (mode?: 'sandbox' | 'live') =>
    mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';

  const fetchPaypalAccessToken = async (
    clientId: string,
    clientSecret: string,
    mode?: 'sandbox' | 'live',
  ): Promise<string> => {
    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const tokenRes = await fetch(`${getPaypalBase(mode)}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    const tokenData = (await tokenRes.json()) as { access_token?: string; error_description?: string };
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || 'Unable to authenticate with PayPal.');
    }
    return tokenData.access_token;
  };

  app.post('/api/paypal/create-order', async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Please log in before paying with PayPal.' });
      return;
    }
    if (authUser.role !== 'customer') {
      res.status(403).json({ error: 'Only customer accounts can place orders.' });
      return;
    }

    const s = store.settings;
    if (!s.paypalEnabled || !s.paypalClientId?.trim() || !s.paypalClientSecret?.trim()) {
      res.status(400).json({ error: 'PayPal checkout is currently disabled or not configured.' });
      return;
    }

    const planId = typeof req.body?.planId === 'string' ? req.body.planId : '';
    const plan = store.plans.find((p) => p.id === planId);
    if (!plan) {
      res.status(404).json({ error: 'Selected plan not found.' });
      return;
    }

    const rawQty = Number(req.body?.quantity);
    const quantity = Number.isFinite(rawQty) ? Math.min(50, Math.max(1, Math.floor(rawQty))) : 1;
    const rawPromoCode =
      typeof req.body?.promoCode === 'string' ? req.body.promoCode.trim().toUpperCase() : '';

    let appliedPromo: PromoCode | undefined;
    if (rawPromoCode) {
      appliedPromo = store.promoCodes.find(
        (p) => p.code.toUpperCase() === rawPromoCode && p.active,
      );
      if (!appliedPromo) {
        res.status(400).json({ error: 'The promo code entered is invalid or no longer active.' });
        return;
      }
    }

    const subtotalUsdt = roundUsdt(plan.priceUsdt * quantity);
    const discountAmountUsdt = appliedPromo
      ? roundUsdt((subtotalUsdt * appliedPromo.discountPercent) / 100)
      : 0;
    const finalAmountUsdt = Math.max(0.5, roundUsdt(subtotalUsdt - discountAmountUsdt));

    // PayPal supports USD & EUR (TND is not supported by PayPal API, so charge in USD)
    const paypalCurrency = s.currency === 'EUR' ? 'EUR' : 'USD';
    const chargeAmount =
      paypalCurrency === 'EUR'
        ? convertFromUsd(finalAmountUsdt, s, 'EUR')
        : finalAmountUsdt;

    try {
      const accessToken = await fetchPaypalAccessToken(
        s.paypalClientId.trim(),
        s.paypalClientSecret.trim(),
        s.paypalMode,
      );
      const ppRes = await fetch(`${getPaypalBase(s.paypalMode)}/v2/checkout/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [
            {
              description: `${plan.title} x${quantity}`,
              amount: {
                currency_code: paypalCurrency,
                value: chargeAmount.toFixed(2),
              },
            },
          ],
        }),
      });
      const ppData = (await ppRes.json()) as { id?: string; message?: string };
      if (!ppRes.ok || !ppData.id) {
        res.status(502).json({ error: ppData.message || 'Failed to initialize PayPal order.' });
        return;
      }
      res.json({
        paypalOrderId: ppData.id,
        amount: chargeAmount,
        currency: paypalCurrency,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'PayPal order creation failed.',
      });
    }
  });

  app.post('/api/paypal/capture-order', async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Please log in before completing PayPal payment.' });
      return;
    }
    if (authUser.role !== 'customer') {
      res.status(403).json({ error: 'Only customer accounts can place orders.' });
      return;
    }

    const s = store.settings;
    if (!s.paypalEnabled || !s.paypalClientId?.trim() || !s.paypalClientSecret?.trim()) {
      res.status(400).json({ error: 'PayPal checkout is currently disabled or not configured.' });
      return;
    }

    const paypalOrderId =
      typeof req.body?.paypalOrderId === 'string' ? req.body.paypalOrderId.trim() : '';
    const planId = typeof req.body?.planId === 'string' ? req.body.planId : '';
    const customerNote =
      typeof req.body?.customerNote === 'string' ? req.body.customerNote.trim().slice(0, 300) : '';
    const isRenewal = Boolean(req.body?.isRenewal);
    const parentOrderId =
      typeof req.body?.parentOrderId === 'string' ? req.body.parentOrderId : undefined;

    if (!paypalOrderId) {
      res.status(400).json({ error: 'Missing PayPal order ID.' });
      return;
    }

    const existingOrder = store.orders.find((o) => o.paypalOrderId === paypalOrderId);
    if (existingOrder) {
      res.json({ order: enrichClientOrder(existingOrder) });
      return;
    }

    const plan = store.plans.find((p) => p.id === planId);
    if (!plan) {
      res.status(404).json({ error: 'Selected plan not found.' });
      return;
    }

    const rawQty = Number(req.body?.quantity);
    const quantity = Number.isFinite(rawQty) ? Math.min(50, Math.max(1, Math.floor(rawQty))) : 1;
    const rawPromoCode =
      typeof req.body?.promoCode === 'string' ? req.body.promoCode.trim().toUpperCase() : '';

    let appliedPromo: PromoCode | undefined;
    if (rawPromoCode) {
      appliedPromo = store.promoCodes.find(
        (p) => p.code.toUpperCase() === rawPromoCode && p.active,
      );
    }

    try {
      const accessToken = await fetchPaypalAccessToken(
        s.paypalClientId.trim(),
        s.paypalClientSecret.trim(),
        s.paypalMode,
      );
      const captureRes = await fetch(
        `${getPaypalBase(s.paypalMode)}/v2/checkout/orders/${encodeURIComponent(paypalOrderId)}/capture`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );
      const captureData = (await captureRes.json()) as {
        id?: string;
        status?: string;
        payer?: { email_address?: string };
        purchase_units?: Array<{
          payments?: {
            captures?: Array<{
              id?: string;
              status?: string;
              amount?: { currency_code?: string; value?: string };
            }>;
          };
        }>;
        message?: string;
      };

      const captureItem = captureData.purchase_units?.[0]?.payments?.captures?.[0];
      if (!captureRes.ok || captureData.status !== 'COMPLETED' || !captureItem?.id) {
        res.status(400).json({
          error: captureData.message || 'PayPal payment was not completed.',
        });
        return;
      }

      const unitPriceUsdt = plan.priceUsdt;
      const subtotalUsdt = roundUsdt(unitPriceUsdt * quantity);
      const discountPercent = appliedPromo ? appliedPromo.discountPercent : 0;
      const discountAmountUsdt = appliedPromo
        ? roundUsdt((subtotalUsdt * appliedPromo.discountPercent) / 100)
        : 0;
      const finalAmountUsdt = Math.max(0.5, roundUsdt(subtotalUsdt - discountAmountUsdt));

      const expectedPaypalCurrency = s.currency === 'EUR' ? 'EUR' : 'USD';
      const expectedChargeAmount =
        expectedPaypalCurrency === 'EUR'
          ? convertFromUsd(finalAmountUsdt, s, 'EUR')
          : finalAmountUsdt;
      const capturedCurrency = captureItem.amount?.currency_code || expectedPaypalCurrency;
      const capturedAmount = Number(captureItem.amount?.value);
      if (
        capturedCurrency !== expectedPaypalCurrency ||
        !Number.isFinite(capturedAmount) ||
        Math.abs(capturedAmount - expectedChargeAmount) > 0.05
      ) {
        res.status(400).json({
          error: 'Captured PayPal amount does not match the order total.',
        });
        return;
      }

      if (appliedPromo) {
        appliedPromo.usageCount += 1;
      }

      const orderNumber = `SH-${Math.floor(100000 + Math.random() * 900000)}`;
      const newOrder: SubscriptionOrder = {
        id: `ord-${crypto.randomUUID().slice(0, 8)}`,
        orderNumber,
        userId: authUser.id,
        userName: authUser.name,
        userEmail: authUser.email,
        planId: plan.id,
        planTitle: plan.title,
        quantity,
        unitPriceUsdt,
        subtotalUsdt,
        ...(appliedPromo
          ? {
              promoCode: appliedPromo.code,
              discountPercent,
              discountAmountUsdt,
            }
          : {}),
        amountUsdt: finalAmountUsdt,
        durationDays: plan.durationDays,
        isRenewal,
        parentOrderId,
        binanceTxId: `PAYPAL-${captureItem.id}`,
        paymentProofDataUrl: '',
        paymentMethod: 'paypal',
        paypalOrderId,
        paypalCaptureId: captureItem.id,
        paypalPayerEmail: captureData.payer?.email_address || '',
        paypalStatus: captureData.status,
        paypalCurrency: captureItem.amount?.currency_code || 'USD',
        paypalPaidAmount: Number(captureItem.amount?.value || finalAmountUsdt),
        customerNote,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      store.orders.unshift(newOrder);
      await flushStoreAndClearCache(false);

      res.status(201).json({
        order: enrichClientOrder(newOrder),
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to capture PayPal payment.',
      });
    }
  });

  // Client orders (requires authentication - NO account creation here!)
  app.post('/api/orders', async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const planId = typeof req.body?.planId === 'string' ? req.body.planId : '';
    const binanceTxId = typeof req.body?.binanceTxId === 'string' ? req.body.binanceTxId.trim() : '';
    const paymentProofDataUrl =
      typeof req.body?.paymentProofDataUrl === 'string' ? req.body.paymentProofDataUrl : '';
    const customerNote =
      typeof req.body?.customerNote === 'string' ? req.body.customerNote.trim().slice(0, 300) : '';
    const isRenewal = Boolean(req.body?.isRenewal);
    const parentOrderId =
      typeof req.body?.parentOrderId === 'string' ? req.body.parentOrderId : undefined;

    const plan = store.plans.find((p) => p.id === planId);
    if (!plan) {
      res.status(404).json({ error: 'Selected plan not found.' });
      return;
    }
    if (!paymentProofDataUrl.startsWith('data:image/')) {
      res.status(400).json({ error: 'Please upload a Binance Pay payment proof screenshot.' });
      return;
    }
    if (paymentProofDataUrl.length > 4_500_000) {
      res.status(400).json({ error: 'Image size is too large. Please upload an image under 3MB.' });
      return;
    }

    // ✅ FIX: Require authentication - NO account creation allowed here!
    const authUser = await getAuthenticatedUser(req);
    
    if (!authUser) {
      res.status(401).json({ 
        error: 'Please register and log in before placing an order.',
        action: 'redirect_to_register',
        hint: 'You need to create an account first using /api/client/register'
      });
      return;
    }

    // ✅ FIX: Only customers can place orders, not admins!
    if (authUser.role === 'admin') {
      res.status(403).json({ 
        error: 'Admin accounts cannot place orders. Please use a client account.' 
      });
      return;
    }

    // ✅ Ensure only customers can proceed
    if (authUser.role !== 'customer') {
      res.status(403).json({ 
        error: 'Only customer accounts can place orders.' 
      });
      return;
    }

    const rawQty = Number(req.body?.quantity);
    const quantity = Number.isFinite(rawQty) ? Math.min(50, Math.max(1, Math.floor(rawQty))) : 1;
    const rawPromoCode =
      typeof req.body?.promoCode === 'string' ? req.body.promoCode.trim().toUpperCase() : '';

    let appliedPromo: PromoCode | undefined;
    if (rawPromoCode) {
      appliedPromo = store.promoCodes.find(
        (p) => p.code.toUpperCase() === rawPromoCode && p.active,
      );
      if (!appliedPromo) {
        res.status(400).json({ error: 'The promo code entered is invalid or no longer active.' });
        return;
      }
    }

    const unitPriceUsdt = plan.priceUsdt;
    const subtotalUsdt = roundUsdt(unitPriceUsdt * quantity);
    const discountPercent = appliedPromo ? appliedPromo.discountPercent : 0;
    const discountAmountUsdt = appliedPromo
      ? roundUsdt((subtotalUsdt * appliedPromo.discountPercent) / 100)
      : 0;
    const finalAmountUsdt = Math.max(0.5, roundUsdt(subtotalUsdt - discountAmountUsdt));

    if (appliedPromo) {
      appliedPromo.usageCount += 1;
    }

    const orderNumber = `SH-${Math.floor(100000 + Math.random() * 900000)}`;
    const newOrder: SubscriptionOrder = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber,
      userId: authUser.id,
      userName: authUser.name,
      userEmail: authUser.email,
      planId: plan.id,
      planTitle: plan.title,
      quantity,
      unitPriceUsdt,
      subtotalUsdt,
      ...(appliedPromo
        ? {
            promoCode: appliedPromo.code,
            discountPercent,
            discountAmountUsdt,
          }
        : {}),
      amountUsdt: finalAmountUsdt,
      durationDays: plan.durationDays,
      isRenewal,
      parentOrderId,
      binanceTxId: binanceTxId || 'Submitted via screenshot',
      paymentProofDataUrl,
      customerNote,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    store.orders.unshift(newOrder);
    await flushStoreAndClearCache(false);

    console.log('✅ [ORDER] New order created:', { 
      orderId: newOrder.id,
      orderNumber: newOrder.orderNumber,
      userId: authUser.id,
      userEmail: authUser.email,
      planTitle: newOrder.planTitle,
      amount: newOrder.amountUsdt
    });

    res.status(201).json({
      order: enrichClientOrder(newOrder),
    });
  });

  app.get('/api/orders/my', requireAuth, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const authUser = (req as AuthRequest).user;
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    await syncStoreFromMongoIfNeeded();
    const myOrders = store.orders
      .filter((o) => o.userId === authUser.id)
      .map(enrichClientOrder);
    res.json({ orders: myOrders });
  });

  // Unlock credentials with password verification
  app.post('/api/orders/:id/unlock-credentials', requireAuth, async (req, res) => {
    const authUser = (req as AuthRequest).user;
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    await syncStoreFromMongoIfNeeded();
    const orderId = req.params.id;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const orderIdx = store.orders.findIndex((o) => o.id === orderId && o.userId === authUser.id);
    if (orderIdx === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    // Verify password
    if (!verifyPassword(password, authUser.passwordHash, authUser.passwordSalt)) {
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }

    const order = store.orders[orderIdx];
    order.credentialsUnlocked = true;
    order.lastCredentialsView = new Date().toISOString();
    store.orders[orderIdx] = order;
    await flushStoreAndClearCache(false);

    res.json({ order: enrichClientOrder(order), unlocked: true });
  });

  // Live On-Site Chat (Visitor / Client)
  app.get('/api/chat/my', async (req, res) => {
    const authUser = await getAuthenticatedUser(req);
    const threadId = typeof req.query.threadId === 'string' ? req.query.threadId : '';
    let thread: ChatThread | undefined;

    if (authUser) {
      thread = store.chats.find((c) => c.userId === authUser.id || (threadId && c.id === threadId));
    } else if (threadId) {
      thread = store.chats.find((c) => c.id === threadId);
    }

    res.json({ thread: thread || null });
  });

  app.post('/api/chat/my', async (req, res) => {
    const authUser = await getAuthenticatedUser(req);
    const rawThreadId = typeof req.body?.threadId === 'string' ? req.body.threadId : '';
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 800) : '';
    const visitorNameInput =
      typeof req.body?.visitorName === 'string' ? req.body.visitorName.trim().slice(0, 60) : '';

    if (!text) {
      res.status(400).json({ error: 'Cannot send an empty message.' });
      return;
    }

    let thread = authUser
      ? store.chats.find((c) => c.userId === authUser.id || (rawThreadId && c.id === rawThreadId))
      : rawThreadId
        ? store.chats.find((c) => c.id === rawThreadId)
        : undefined;

    const senderName = authUser?.name || visitorNameInput || 'Visitor';

    if (!thread) {
      thread = {
        id: rawThreadId || `chat-${crypto.randomUUID().slice(0, 8)}`,
        visitorName: senderName,
        visitorEmail: authUser?.email,
        userId: authUser?.id,
        unreadByAdmin: 0,
        updatedAt: new Date().toISOString(),
        messages: [],
      };
      store.chats.unshift(thread);
    } else if (authUser && !thread.userId) {
      thread.userId = authUser.id;
      thread.visitorName = authUser.name;
      thread.visitorEmail = authUser.email;
    }

    const msg: ChatMessage = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      senderRole: 'visitor',
      senderName,
      text,
      createdAt: new Date().toISOString(),
    };

    thread.messages.push(msg);
    thread.unreadByAdmin += 1;
    thread.updatedAt = msg.createdAt;

    store.chats = [thread, ...store.chats.filter((c) => c.id !== thread!.id)];
    saveStore();

    res.status(201).json({ thread });
  });

  // ADMIN ROUTES
  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    await syncStoreFromMongoIfNeeded();
    const { day, month, year } = getDateKeys();
    const dailySeries: { date: string; count: number }[] = [];
    const now = new Date();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const k = getDateKeys(d);
      dailySeries.push({ date: k.day, count: store.visitors.daily[k.day] ?? 0 });
    }

    const monthlySeries = Object.entries(store.visitors.monthly)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([mKey, count]) => ({ month: mKey, count }));

    const resetAtMs = store.revenueResetAt ? new Date(store.revenueResetAt).getTime() : 0;

    // Ensure all existing active orders in store.orders (after last reset) are recorded in permanent ledger
    const legacyActiveOrders = store.orders.filter((o) => o.status === 'active');
    for (const o of legacyActiveOrders) {
      const actMs = new Date(o.activatedAt || o.createdAt).getTime();
      if (resetAtMs > 0 && (!Number.isFinite(actMs) || actMs <= resetAtMs)) continue;
      await recordPermanentRevenue({
        orderId: o.id,
        orderNumber: o.orderNumber,
        planTitle: o.planTitle,
        userName: o.userName || '',
        userEmail: o.userEmail || '',
        amountUsdt: roundUsdt(Number(o.amountUsdt) || 0),
        activatedAt: o.activatedAt || o.createdAt,
      });
    }

    let ledgerEntries: RevenueLedgerEntry[] = Array.isArray(store.revenueLedger)
      ? [...store.revenueLedger]
      : [];
    let mongoActiveCount = 0;
    let mongoPendingCount = 0;
    let mongoRejectedCount = 0;

    try {
      await connectDB();
      const { RevenueLedger, Order, PendingSubscription, ClientAccount } = await import('./src/lib/models.ts');

      // Backfill any active MongoDB orders not yet in RevenueLedger
      const mongoActiveOrders = await Order.find({ status: 'active' });
      if (mongoActiveOrders.length > 0) {
        const clientIds = [...new Set(mongoActiveOrders.map((o) => o.userId))];
        const clients = await ClientAccount.find({ id: { $in: clientIds } });
        const clientMap = new Map(clients.map((c) => [c.id, c]));

        for (const mo of mongoActiveOrders) {
          const actMs = new Date(mo.activatedAt || mo.createdAt).getTime();
          if (resetAtMs > 0 && (!Number.isFinite(actMs) || actMs <= resetAtMs)) continue;
          const client = clientMap.get(mo.userId);
          await recordPermanentRevenue({
            orderId: mo.id,
            orderNumber: mo.id,
            planTitle: mo.planTitle,
            userName: client?.name || '',
            userEmail: client?.email || '',
            amountUsdt: roundUsdt(Number(mo.amountPaidUsdt ?? mo.priceUsdt) || 0),
            activatedAt: mo.activatedAt || mo.createdAt,
          });
        }
      }

      mongoActiveCount = mongoActiveOrders.length;
      mongoPendingCount = await PendingSubscription.countDocuments({ status: 'pending' });
      mongoRejectedCount = await PendingSubscription.countDocuments({ status: 'rejected' });

      const dbLedger = await RevenueLedger.find({}).sort({ activatedAt: -1 }).lean();
      const mergedMap = new Map<string, RevenueLedgerEntry>();
      for (const item of ledgerEntries) mergedMap.set(item.orderId, item);
      for (const item of dbLedger) {
        mergedMap.set(item.orderId, {
          orderId: item.orderId,
          orderNumber: item.orderNumber,
          planTitle: item.planTitle,
          userName: item.userName || '',
          userEmail: item.userEmail || '',
          amountUsdt: roundUsdt(Number(item.amountUsdt) || 0),
          activatedAt: item.activatedAt,
        });
      }
      ledgerEntries = Array.from(mergedMap.values());
    } catch {
      // Fallback to store.revenueLedger if MongoDB is unavailable
    }

    ledgerEntries.sort((a, b) => new Date(b.activatedAt).getTime() - new Date(a.activatedAt).getTime());

    const pendingOrders = store.orders.filter((o) => o.status === 'pending');
    const rejectedOrders = store.orders.filter((o) => o.status === 'rejected');
    const permanentRevenue = roundUsdt(ledgerEntries.reduce((sum, r) => sum + (Number(r.amountUsdt) || 0), 0));
    const totalAllTime = Object.values(store.visitors.yearly).reduce((sum, v) => sum + v, 0);

    const overview: AdminOverviewData = {
      visitors: {
        today: store.visitors.daily[day] ?? 0,
        thisMonth: store.visitors.monthly[month] ?? 0,
        thisYear: store.visitors.yearly[year] ?? 0,
        totalAllTime,
        dailySeries,
        monthlySeries,
      },
      subscriptions: {
        totalSold: ledgerEntries.length,
        pendingCount: pendingOrders.length + mongoPendingCount,
        activeCount: ledgerEntries.length,
        currentlyActiveCount: legacyActiveOrders.length + mongoActiveCount,
        rejectedCount: rejectedOrders.length + mongoRejectedCount,
        totalRevenueUsdt: permanentRevenue,
        recentActivatedSubscriptions: ledgerEntries.slice(0, 50),
      },
    };

    res.json({ overview });
  });

  app.post('/api/admin/overview/reset-revenue', requireAdmin, async (req, res) => {
    const securityCode =
      typeof req.body?.securityCode === 'string' ? req.body.securityCode.trim() : '';
    if (securityCode !== '20388542') {
      res.status(403).json({ error: 'Invalid security code. Reset denied.' });
      return;
    }

    await syncStoreFromMongoIfNeeded();
    const resetAt = new Date().toISOString();
    store.revenueResetAt = resetAt;
    store.revenueLedger = [];
    store.plans = store.plans.map((p) => ({ ...p, salesCount: 0 }));

    try {
      await connectDB();
      const { RevenueLedger, Plan } = await import('./src/lib/models.ts');
      await Promise.all([
        RevenueLedger.deleteMany({}),
        Plan.updateMany({}, { $set: { salesCount: 0 } }),
      ]);
    } catch {
      // Non-fatal if MongoDB collections are unavailable
    }

    await flushStoreAndClearCache(false);
    res.json({ success: true, resetAt });
  });

  app.get('/api/admin/plans', requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    await syncStoreFromMongoIfNeeded();
    res.json({ plans: sortPlans(store.plans) });
  });

  app.post('/api/admin/plans', requireAdmin, async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const subtitle = typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim() : '';
    const category = req.body?.category;
    const priceUsdt = Number(req.body?.priceUsdt);
    const rawDuration = Number(req.body?.durationDays);
    const durationDays = Number.isFinite(rawDuration) && rawDuration >= 1 ? Math.floor(rawDuration) : 365;
    const rawOrder = Number(req.body?.displayOrder);
    const displayOrder = Number.isFinite(rawOrder) && rawOrder >= 1 ? Math.floor(rawOrder) : 1;
    const rawChannels = Number(req.body?.channelsCount);
    const channelsCount = Number.isFinite(rawChannels) && rawChannels >= 0 ? Math.floor(rawChannels) : 10000;
    const rawVod = Number(req.body?.vodCount);
    const vodCount = Number.isFinite(rawVod) && rawVod >= 0 ? Math.floor(rawVod) : 30000;
    const quality = typeof req.body?.quality === 'string' && req.body.quality.trim() ? req.body.quality.trim() : '4K HDR';
    const rawDevices = Number(req.body?.devicesCount);
    const devicesCount = Number.isFinite(rawDevices) && rawDevices >= 1 ? Math.floor(rawDevices) : 1;
    const imageUrl =
      typeof req.body?.imageUrl === 'string' && req.body.imageUrl.trim()
        ? req.body.imageUrl.trim()
        : '/assets/hero/hero-cinema.jpg';
    const features = Array.isArray(req.body?.features)
      ? req.body.features.filter((f: unknown) => typeof f === 'string' && f.trim()).slice(0, 12)
      : [];

    if (
      !title ||
      !['top', 'popular', 'new', 'standard'].includes(category) ||
      !Number.isFinite(priceUsdt) ||
      priceUsdt <= 0
    ) {
      res.status(400).json({ error: 'Please check the plan title, category, and price.' });
      return;
    }

    const newPlan: SubscriptionPlan = {
      id: `plan-${crypto.randomUUID().slice(0, 8)}`,
      title,
      subtitle,
      category,
      priceUsdt,
      durationDays,
      renewable: true,
      displayOrder,
      channelsCount,
      vodCount,
      quality,
      devicesCount,
      imageUrl,
      features,
      salesCount: 0,
      active: req.body?.active !== false,
      createdAt: new Date().toISOString(),
    };

    store.plans.push(newPlan);
    const normalized = normalizeCategoryDisplayOrders(category, newPlan.id, displayOrder);
    await syncPlansBulkToMongo(normalized);
    await flushStoreAndClearCache(true);
    res.status(201).json({ plan: newPlan, plans: sortPlans(store.plans) });
  });

  app.put('/api/admin/plans/reorder', requireAdmin, async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const orderedIds: string[] = Array.isArray(req.body?.orderedIds)
      ? req.body.orderedIds.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];

    if (orderedIds.length === 0) {
      res.status(400).json({ error: 'orderedIds array is required.' });
      return;
    }

    const orderMap = new Map<string, number>();
    orderedIds.forEach((id: string, idx: number) => {
      if (!orderMap.has(id)) {
        orderMap.set(id, idx + 1);
      }
    });

    const affectedCategories = new Set<PlanCategory>();
    for (const plan of store.plans) {
      const nextOrder = orderMap.get(plan.id);
      if (nextOrder !== undefined) {
        plan.displayOrder = nextOrder;
        affectedCategories.add(plan.category);
      }
    }

    const changedPlans: SubscriptionPlan[] = [];
    for (const cat of affectedCategories) {
      changedPlans.push(...normalizeCategoryDisplayOrders(cat));
    }

    await syncPlansBulkToMongo(changedPlans);
    await flushStoreAndClearCache(true);
    res.json({ plans: sortPlans(store.plans) });
  });

  app.put('/api/admin/plans/:id', requireAdmin, async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const planIdx = store.plans.findIndex((p) => p.id === req.params.id);
    if (planIdx === -1) {
      res.status(404).json({ error: 'Plan not found.' });
      return;
    }
    const existing = store.plans[planIdx];
    const nextPrice =
      req.body?.priceUsdt !== undefined ? Number(req.body.priceUsdt) : existing.priceUsdt;
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      res.status(400).json({ error: 'Price must be a valid number greater than 0.' });
      return;
    }

    const nextTitle =
      typeof req.body?.title === 'string' ? req.body.title.trim() : existing.title;
    if (!nextTitle) {
      res.status(400).json({ error: 'Plan title is required.' });
      return;
    }

    const nextDuration =
      req.body?.durationDays !== undefined ? Number(req.body.durationDays) : existing.durationDays;
    const nextOrder =
      req.body?.displayOrder !== undefined ? Number(req.body.displayOrder) : existing.displayOrder;
    const nextChannels =
      req.body?.channelsCount !== undefined ? Number(req.body.channelsCount) : existing.channelsCount;
    const nextVod =
      req.body?.vodCount !== undefined ? Number(req.body.vodCount) : existing.vodCount;
    const nextDevices =
      req.body?.devicesCount !== undefined ? Number(req.body.devicesCount) : existing.devicesCount;

    const nextCategory: PlanCategory = ['top', 'popular', 'new', 'standard'].includes(req.body?.category)
      ? req.body.category
      : existing.category;
    const nextDisplayOrder =
      typeof nextOrder === 'number' && Number.isFinite(nextOrder) && nextOrder >= 1
        ? Math.floor(nextOrder)
        : existing.displayOrder || 1;

    const updated: SubscriptionPlan = {
      ...existing,
      title: nextTitle,
      subtitle: typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim() : existing.subtitle,
      category: nextCategory,
      priceUsdt: nextPrice,
      durationDays:
        Number.isFinite(nextDuration) && nextDuration >= 1
          ? Math.floor(nextDuration)
          : existing.durationDays,
      displayOrder: nextDisplayOrder,
      channelsCount:
        Number.isFinite(nextChannels) && nextChannels >= 0
          ? Math.floor(nextChannels)
          : existing.channelsCount,
      vodCount:
        Number.isFinite(nextVod) && nextVod >= 0 ? Math.floor(nextVod) : existing.vodCount,
      quality:
        typeof req.body?.quality === 'string' && req.body.quality.trim()
          ? req.body.quality.trim()
          : existing.quality,
      devicesCount:
        Number.isFinite(nextDevices) && nextDevices >= 1
          ? Math.floor(nextDevices)
          : existing.devicesCount,
      imageUrl:
        typeof req.body?.imageUrl === 'string'
          ? req.body.imageUrl.trim() || '/assets/hero/hero-cinema.jpg'
          : existing.imageUrl,
      features: Array.isArray(req.body?.features)
        ? req.body.features.filter((f: unknown) => typeof f === 'string' && f.trim()).slice(0, 12)
        : existing.features,
      active: typeof req.body?.active === 'boolean' ? req.body.active : existing.active,
    };

    store.plans[planIdx] = updated;
    const changed = normalizeCategoryDisplayOrders(nextCategory, updated.id, nextDisplayOrder);
    if (existing.category !== nextCategory) {
      changed.push(...normalizeCategoryDisplayOrders(existing.category));
    }
    await syncPlansBulkToMongo(changed);
    await flushStoreAndClearCache(true);
    res.json({ plan: updated, plans: sortPlans(store.plans) });
  });

  app.delete('/api/admin/plans/:id', requireAdmin, async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const targetPlan = store.plans.find((p) => p.id === req.params.id);
    if (!targetPlan) {
      res.status(404).json({ error: 'Plan not found.' });
      return;
    }
    store.plans = store.plans.filter((p) => p.id !== req.params.id);
    const normalized = normalizeCategoryDisplayOrders(targetPlan.category);
    await syncPlansBulkToMongo(normalized);
    try {
      await connectDB();
      const { Plan } = await import('./src/lib/models.ts');
      await Plan.deleteOne({ id: req.params.id });
    } catch {
      // Non-fatal
    }
    await flushStoreAndClearCache(true);
    res.json({ success: true, plans: sortPlans(store.plans) });
  });

  app.get('/api/admin/orders', requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    await syncStoreFromMongoIfNeeded();
    res.json({ orders: store.orders.map(enrichClientOrder) });
  });

  app.patch('/api/admin/orders/:id/verify', requireAdmin, async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const orderIdx = store.orders.findIndex((o) => o.id === req.params.id);
    if (orderIdx === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const order = store.orders[orderIdx];
    const action = req.body?.action;
    if (action !== 'approve' && action !== 'reject') {
      res.status(400).json({ error: 'Invalid verification action.' });
      return;
    }

    const now = new Date();

    if (action === 'reject') {
      order.status = 'rejected';
      order.adminNote =
        typeof req.body?.adminNote === 'string' && req.body.adminNote.trim()
          ? sanitizeText(req.body.adminNote, 500)
          : 'Could not verify payment screenshot. Please review your TxID or contact support.';
      order.verifiedAt = now.toISOString();
      store.orders[orderIdx] = order;
      await flushStoreAndClearCache(false);
      res.json({ order: enrichClientOrder(order) });
      return;
    }

    const qty = Math.max(1, order.quantity || 1);
    const defaultHost =
      typeof req.body?.xtreamHost === 'string' && req.body.xtreamHost.trim()
        ? req.body.xtreamHost.trim()
        : 'http://cdn.maxxstram-tv.com:8080';

    const incomingAccounts = Array.isArray(req.body?.accounts) ? req.body.accounts : [];
    const normalizedAccounts: AccountCredentials[] = [];

    for (let i = 0; i < qty; i += 1) {
      const slot = incomingAccounts[i] as Partial<AccountCredentials> | undefined;
      const suffix = qty > 1 ? `_${i + 1}` : '';
      const activationCode =
        typeof slot?.activationCode === 'string' && slot.activationCode.trim()
          ? slot.activationCode.trim()
          : i === 0 && typeof req.body?.activationCode === 'string' && req.body.activationCode.trim()
            ? req.body.activationCode.trim()
            : `SH-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
      const xtreamHost =
        typeof slot?.xtreamHost === 'string' && slot.xtreamHost.trim()
          ? slot.xtreamHost.trim()
          : defaultHost;
      const xtreamUser =
        typeof slot?.xtreamUser === 'string' && slot.xtreamUser.trim()
          ? slot.xtreamUser.trim()
          : i === 0 && typeof req.body?.xtreamUser === 'string' && req.body.xtreamUser.trim()
            ? req.body.xtreamUser.trim()
            : `sp_${order.orderNumber.toLowerCase().replace('-', '')}${suffix}`;
      const xtreamPass =
        typeof slot?.xtreamPass === 'string' && slot.xtreamPass.trim()
          ? slot.xtreamPass.trim()
          : i === 0 && typeof req.body?.xtreamPass === 'string' && req.body.xtreamPass.trim()
            ? req.body.xtreamPass.trim()
            : crypto.randomBytes(5).toString('hex');
      const m3uUrl =
        typeof slot?.m3uUrl === 'string' && slot.m3uUrl.trim()
          ? slot.m3uUrl.trim()
          : i === 0 && typeof req.body?.m3uUrl === 'string' && req.body.m3uUrl.trim()
            ? req.body.m3uUrl.trim()
            : `${xtreamHost}/get.php?username=${xtreamUser}&password=${xtreamPass}&type=m3u_plus&output=ts`;

      normalizedAccounts.push({
        slotIndex: i + 1,
        activationCode,
        xtreamHost,
        xtreamUser,
        xtreamPass,
        m3uUrl,
      });
    }

    const primaryAccount = normalizedAccounts[0];
    const wasAlreadyActive = order.status === 'active';

    let baseStart = now;
    if (order.isRenewal && order.parentOrderId) {
      const parent = store.orders.find((o) => o.id === order.parentOrderId);
      if (parent && parent.expiresAt && new Date(parent.expiresAt).getTime() > now.getTime()) {
        baseStart = new Date(parent.expiresAt);
      }
    }

    const validDurationDays = Math.max(1, Math.min(3650, order.durationDays || 365)); // 1 day to 10 years max
    const expiresDate = new Date(baseStart.getTime() + validDurationDays * 86_400_000);

    order.status = 'active';
    order.accounts = normalizedAccounts;
    order.activationCode = primaryAccount.activationCode;
    order.xtreamHost = primaryAccount.xtreamHost;
    order.xtreamUser = primaryAccount.xtreamUser;
    order.xtreamPass = primaryAccount.xtreamPass;
    order.m3uUrl = primaryAccount.m3uUrl;
    order.adminNote =
      typeof req.body?.adminNote === 'string' && req.body.adminNote.trim()
        ? sanitizeText(req.body.adminNote, 500)
        : 'Activated successfully';
    order.activationGuide =
      typeof req.body?.activationGuide === 'string' && req.body.activationGuide.trim()
        ? sanitizeText(req.body.activationGuide, 2000)
        : '';
    order.welcomeMessage =
      typeof req.body?.welcomeMessage === 'string' && req.body.welcomeMessage.trim()
        ? sanitizeText(req.body.welcomeMessage, 1000)
        : '';
    order.credentialsUnlocked = false;
    order.verifiedAt = now.toISOString();
    order.activatedAt = now.toISOString();
    order.expiresAt = expiresDate.toISOString();

    if (!wasAlreadyActive) {
      const plan = store.plans.find((p) => p.id === order.planId);
      if (plan) {
        plan.salesCount += qty;
      }
    }

    store.orders[orderIdx] = order;
    await flushStoreAndClearCache(false);

    // Record permanently in RevenueLedger (never deleted)
    await recordPermanentRevenue({
      orderId: order.id,
      orderNumber: order.orderNumber,
      planTitle: order.planTitle,
      userName: order.userName || '',
      userEmail: order.userEmail || '',
      amountUsdt: roundUsdt(Number(order.amountUsdt) || 0),
      activatedAt: order.activatedAt || now.toISOString(),
    });

    // Sync ClientAccount status in MongoDB if customer is registered there
    try {
      await connectDB();
      const { ClientAccount } = await import('./src/lib/models.ts');
      await ClientAccount.updateOne(
        { id: order.userId },
        {
          $set: {
            accountStatus: 'active',
            hasActiveSubscription: true,
            activatedAt: order.activatedAt,
            lastSubscriptionCheck: now.toISOString(),
          },
          $unset: { markedForDeletionAt: 1 },
        },
      );
    } catch {
      // Non-fatal if MongoDB is offline
    }

    res.json({ order: enrichClientOrder(order) });
  });

  app.delete('/api/admin/orders/:id', requireAdmin, async (req, res) => {
    const securityCode =
      typeof req.body?.securityCode === 'string' ? req.body.securityCode.trim() : '';
    if (securityCode !== '20388542') {
      res.status(403).json({ error: 'Invalid security code. Deletion denied.' });
      return;
    }

    await syncStoreFromMongoIfNeeded();
    const orderId = req.params.id;
    const before = store.orders.length;
    store.orders = store.orders.filter((o) => o.id !== orderId);
    if (store.orders.length === before) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    if (Array.isArray(store.revenueLedger)) {
      store.revenueLedger = store.revenueLedger.filter((r) => r.orderId !== orderId);
    }

    try {
      await connectDB();
      const { Order, PendingSubscription, RevenueLedger } = await import('./src/lib/models.ts');
      await Promise.all([
        Order.deleteOne({ id: orderId }),
        PendingSubscription.deleteOne({ id: orderId }),
        RevenueLedger.deleteOne({ orderId }),
      ]);
    } catch {
      // Non-fatal if MongoDB collections are unavailable
    }

    await flushStoreAndClearCache(true);
    res.json({ success: true });
  });

  // Admin Promo Codes CRUD
  app.get('/api/admin/promos', requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    await syncStoreFromMongoIfNeeded();
    res.json({ promos: store.promoCodes });
  });

  app.post('/api/admin/promos', requireAdmin, async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const cleanedCode = rawCode.replace(/[^A-Z0-9_-]/g, '');
    const discountPercent = Math.round(Number(req.body?.discountPercent));
    const active = req.body?.active !== false;

    if (cleanedCode.length < 2 || cleanedCode.length > 24) {
      res
        .status(400)
        .json({ error: 'Promo code must be 2-24 letters or numbers (e.g. MAXX20).' });
      return;
    }
    if (Number.isNaN(discountPercent) || discountPercent < 1 || discountPercent > 90) {
      res.status(400).json({ error: 'Discount percentage must be between 1% and 90%.' });
      return;
    }
    if (store.promoCodes.some((p) => p.code.toUpperCase() === cleanedCode)) {
      res.status(409).json({ error: 'This promo code already exists.' });
      return;
    }

    const promo: PromoCode = {
      id: `promo-${crypto.randomUUID().slice(0, 8)}`,
      code: cleanedCode,
      discountPercent,
      active,
      usageCount: 0,
      createdAt: new Date().toISOString(),
    };
    store.promoCodes.unshift(promo);
    try {
      await connectDB();
      const { PromoCode: PromoModel } = await import('./src/lib/models.ts');
      await PromoModel.findOneAndUpdate({ id: promo.id }, promo, { upsert: true, new: true });
    } catch {
      // Non-fatal
    }
    await flushStoreAndClearCache(false);
    res.status(201).json({ promo });
  });

  app.patch('/api/admin/promos/:id', requireAdmin, async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const idx = store.promoCodes.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Promo code not found.' });
      return;
    }
    const existing = store.promoCodes[idx];
    const nextPercent =
      req.body?.discountPercent !== undefined
        ? Math.round(Number(req.body.discountPercent))
        : existing.discountPercent;
    if (Number.isNaN(nextPercent) || nextPercent < 1 || nextPercent > 90) {
      res.status(400).json({ error: 'Discount percentage must be between 1% and 90%.' });
      return;
    }
    const updated: PromoCode = {
      ...existing,
      active: typeof req.body?.active === 'boolean' ? req.body.active : existing.active,
      discountPercent: nextPercent,
    };
    store.promoCodes[idx] = updated;
    try {
      await connectDB();
      const { PromoCode: PromoModel } = await import('./src/lib/models.ts');
      await PromoModel.findOneAndUpdate({ id: updated.id }, updated, { upsert: true, new: true });
    } catch {
      // Non-fatal
    }
    await flushStoreAndClearCache(false);
    res.json({ promo: updated });
  });

  app.delete('/api/admin/promos/:id', requireAdmin, async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const before = store.promoCodes.length;
    store.promoCodes = store.promoCodes.filter((p) => p.id !== req.params.id);
    if (store.promoCodes.length === before) {
      res.status(404).json({ error: 'Promo code not found.' });
      return;
    }
    try {
      await connectDB();
      const { PromoCode: PromoModel } = await import('./src/lib/models.ts');
      await PromoModel.deleteOne({ id: req.params.id });
    } catch {
      // Non-fatal
    }
    await flushStoreAndClearCache(false);
    res.json({ success: true });
  });

  app.get('/api/admin/chats', requireAdmin, (_req, res) => {
    res.json({ chats: store.chats });
  });

  app.post('/api/admin/chats/:threadId/reply', requireAdmin, (req, res) => {
    const thread = store.chats.find((c) => c.id === req.params.threadId);
    if (!thread) {
      res.status(404).json({ error: 'Chat thread not found.' });
      return;
    }
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 1000) : '';
    if (!text) {
      res.status(400).json({ error: 'Please enter a reply.' });
      return;
    }

    const msg: ChatMessage = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      senderRole: 'admin',
      senderName: 'Maxxstram Support',
      text,
      createdAt: new Date().toISOString(),
    };
    thread.messages.push(msg);
    thread.unreadByAdmin = 0;
    thread.updatedAt = msg.createdAt;
    saveStore();

    res.status(201).json({ thread });
  });

  app.patch('/api/admin/chats/:threadId/read', requireAdmin, (req, res) => {
    const thread = store.chats.find((c) => c.id === req.params.threadId);
    if (thread) {
      thread.unreadByAdmin = 0;
      saveStore();
    }
    res.json({ success: true });
  });

  app.get('/api/admin/settings', requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    await syncStoreFromMongoIfNeeded();
    res.json({
      settings: {
        ...store.settings,
        paypalClientSecret: '',
        paypalHasSecret: Boolean(store.settings.paypalClientSecret),
      },
    });
  });

  app.get('/api/admin/currency/live-rates', requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const response = await fetch('https://open.er-api.com/v6/latest/USD', {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (response.ok) {
        const data = (await response.json()) as {
          result?: string;
          rates?: { EUR?: number; TND?: number };
          time_last_update_utc?: string;
        };
        if (data?.result === 'success' && data.rates) {
          const rates = normalizeCurrencyRates({
            USD: 1,
            EUR: data.rates.EUR,
            TND: data.rates.TND,
          });
          res.json({
            rates,
            source: 'open.er-api.com',
            updatedAt: data.time_last_update_utc || new Date().toISOString(),
          });
          return;
        }
      }
    } catch {
      // Fall back to realistic baseline rates if external API is unreachable
    }
    res.json({
      rates: { ...DEFAULT_CURRENCY_RATES },
      source: 'realistic-fallback',
      updatedAt: new Date().toISOString(),
    });
  });

  app.put('/api/admin/settings', requireAdmin, async (req, res) => {
    await syncStoreFromMongoIfNeeded();
    const s = store.settings;
    const incomingHeroMediaUrl =
      typeof req.body?.heroMediaUrl === 'string'
        ? normalizeHeroMediaInput(req.body.heroMediaUrl)
        : undefined;
    const nextHeroMediaUrl =
      incomingHeroMediaUrl !== undefined
        ? incomingHeroMediaUrl || DEFAULT_HERO_YOUTUBE_URL
        : s.heroMediaUrl || DEFAULT_HERO_YOUTUBE_URL;
    const heroMediaChanged = nextHeroMediaUrl !== (s.heroMediaUrl || DEFAULT_HERO_YOUTUBE_URL);

    const inferredType = inferHeroMediaType(nextHeroMediaUrl);
    const nextHeroMediaType: HeroMediaKind =
      inferredType === 'youtube'
        ? 'youtube'
        : req.body?.heroMediaType === 'video' ||
            req.body?.heroMediaType === 'gif' ||
            req.body?.heroMediaType === 'image' ||
            req.body?.heroMediaType === 'youtube'
          ? req.body.heroMediaType
          : heroMediaChanged
            ? inferredType
            : s.heroMediaType || inferredType;

    store.settings = {
      brandName:
        typeof req.body?.brandName === 'string' && req.body.brandName.trim()
          ? req.body.brandName.trim()
          : s.brandName,
      binancePayId:
        typeof req.body?.binancePayId === 'string' && req.body.binancePayId.trim()
          ? req.body.binancePayId.trim()
          : s.binancePayId,
      binanceWalletNote:
        typeof req.body?.binanceWalletNote === 'string'
          ? req.body.binanceWalletNote.trim()
          : s.binanceWalletNote,
      binanceQrImageUrl:
        typeof req.body?.binanceQrImageUrl === 'string'
          ? req.body.binanceQrImageUrl
          : s.binanceQrImageUrl,
      telegramUrl:
        typeof req.body?.telegramUrl === 'string' && req.body.telegramUrl.trim()
          ? req.body.telegramUrl.trim()
          : s.telegramUrl,
      youtubeUrl:
        typeof req.body?.youtubeUrl === 'string'
          ? req.body.youtubeUrl.trim()
          : s.youtubeUrl || 'https://www.youtube.com/@maxxstram',
      facebookUrl:
        typeof req.body?.facebookUrl === 'string'
          ? req.body.facebookUrl.trim()
          : s.facebookUrl || 'https://www.facebook.com/maxxstram',
      supportEmail:
        typeof req.body?.supportEmail === 'string' && req.body.supportEmail.trim()
          ? req.body.supportEmail.trim()
          : s.supportEmail,
      promoBannerEnabled:
        typeof req.body?.promoBannerEnabled === 'boolean'
          ? req.body.promoBannerEnabled
          : s.promoBannerEnabled !== false,
      promoBannerTitle:
        typeof req.body?.promoBannerTitle === 'string'
          ? req.body.promoBannerTitle.trim().slice(0, 120)
          : s.promoBannerTitle || '',
      heroMediaUrl: nextHeroMediaUrl,
      heroMediaType: nextHeroMediaType,
      heroMediaUpdatedAt: heroMediaChanged ? Date.now() : (s.heroMediaUpdatedAt || 0),
      currency:
        req.body?.currency !== undefined
          ? normalizeCurrency(req.body.currency)
          : normalizeCurrency(s.currency),
      currencyRates:
        req.body?.currencyRates && typeof req.body.currencyRates === 'object'
          ? normalizeCurrencyRates({
              ...normalizeCurrencyRates(s.currencyRates),
              ...req.body.currencyRates,
            })
          : normalizeCurrencyRates(s.currencyRates),
      paypalEnabled:
        typeof req.body?.paypalEnabled === 'boolean'
          ? req.body.paypalEnabled
          : Boolean(s.paypalEnabled),
      paypalMode:
        req.body?.paypalMode === 'live' || req.body?.paypalMode === 'sandbox'
          ? req.body.paypalMode
          : s.paypalMode === 'live'
            ? 'live'
            : 'sandbox',
      paypalClientId:
        typeof req.body?.paypalClientId === 'string'
          ? req.body.paypalClientId.trim()
          : s.paypalClientId || '',
      paypalClientSecret:
        typeof req.body?.paypalClientSecret === 'string' && req.body.paypalClientSecret.trim()
          ? req.body.paypalClientSecret.trim()
          : s.paypalClientSecret || '',
    };
    await flushStoreAndClearCache(true);
    res.json({
      settings: {
        ...store.settings,
        paypalClientSecret: '',
        paypalHasSecret: Boolean(store.settings.paypalClientSecret),
      },
    });
  });

  // Vite integration / static serving (skipped on Vercel because Vercel CDN serves dist/)
  if (!process.env.VERCEL) {
    if (!isProd) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.resolve(ROOT_DIR, 'dist');
      app.use(express.static(distPath, { maxAge: '7d' }));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  return app;
}

async function startServer() {
  const app = await createApp();

  // Run cleanup immediately on server start
  setTimeout(() => {
    console.log('\n🚀 Running initial chat cleanup...');
    cleanupOldChats();
  }, 5000);

  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
  setInterval(() => {
    console.log('\n⏰ Scheduled chat cleanup starting...');
    cleanupOldChats();
  }, TWENTY_FOUR_HOURS);

  const PORT = Number(process.env.PORT) || 3000;
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`✓ Maxxstram server is ready!`);
    console.log(`${'='.repeat(60)}`);
    console.log(`\n📱 Access your application at:\n`);
    console.log(`   → http://localhost:${PORT}`);
    console.log(`   → http://127.0.0.1:${PORT}`);
    console.log(`\n💡 Note: Use localhost or 127.0.0.1 in your browser`);
    console.log(`   (0.0.0.0 is for server binding only)\n`);
    console.log(`🧹 Auto-cleanup: Chat messages older than 30 days & analytics older than 30 days are cleaned automatically`);
    console.log(`${'='.repeat(60)}\n`);
  });

  const gracefulShutdown = async (signal: string) => {
    console.log(`\n🛑 Received ${signal}. Shutting down gracefully...`);
    if (mongoSyncTimer) clearTimeout(mongoSyncTimer);
    await persistStoreToMongoNow();
    server.close(async () => {
      try {
        const mongooseMod = await import('mongoose');
        if (mongooseMod.default.connection.readyState !== 0) {
          await mongooseMod.default.connection.close();
        }
      } catch {
        // Ignore close errors
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => { void gracefulShutdown('SIGTERM'); });
  process.on('SIGINT', () => { void gracefulShutdown('SIGINT'); });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
