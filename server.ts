import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  AccountCredentials,
  AdminOverviewData,
  ChatMessage,
  ChatThread,
  ClientOrderView,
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
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const TRANSLATION_CACHE_FILE = path.join(DATA_DIR, 'translations_cache.json');

interface StoredUser extends UserProfile {
  passwordHash: string;
  passwordSalt: string;
}

interface StoreSchema {
  authSecret: string;
  settings: PlatformSettings;
  users: StoredUser[];
  plans: SubscriptionPlan[];
  orders: SubscriptionOrder[];
  chats: ChatThread[];
  promoCodes: PromoCode[];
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
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const initial = createSeedStore();
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoreSchema;
    let mutated = false;
    if (!parsed.authSecret) {
      parsed.authSecret = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');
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
      fs.writeFileSync(STORE_FILE, JSON.stringify(parsed, null, 2), 'utf8');
    }
    return parsed;
  } catch {
    const initial = createSeedStore();
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

let store: StoreSchema = loadStore();

function saveStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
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
  uid: string;
  role: 'customer' | 'admin';
  exp: number;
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
    if (!payload.uid || !payload.exp || Date.now() > payload.exp) return null;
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

function getAuthenticatedUser(req: express.Request): StoredUser | null {
  const token = extractBearer(req);
  const payload = verifyToken(token);
  if (!payload) return null;
  return store.users.find((u) => u.id === payload.uid) || null;
}

function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  (req as express.Request & { authUser: StoredUser }).authUser = user;
  next();
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  const user = getAuthenticatedUser(req);
  if (!user || user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges are required for this section.' });
    return;
  }
  (req as express.Request & { authUser: StoredUser }).authUser = user;
  next();
}

const RTL_LANG_CODES = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'ku', 'sd', 'ug', 'dv', 'yi']);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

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

  // Public bootstrap
  app.get('/api/public/bootstrap', (_req, res) => {
    const activePlans = store.plans.filter((p) => p.active);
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
      settings: store.settings,
      activePromos,
    });
  });

  // Promo code validation for checkout
  app.post('/api/promos/validate', (req, res) => {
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

  app.post('/api/auth/register', (_req, res) => {
    res.status(403).json({
      error: 'Client accounts are opened exclusively when purchasing a subscription plan.',
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const requireAdminRole = Boolean(req.body?.requireAdminRole);

    const user = store.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (requireAdminRole && user.role !== 'admin') {
      res.status(403).json({ error: 'This account does not have administrator privileges.' });
      return;
    }

    const token = signToken({
      uid: user.id,
      role: user.role,
      exp: Date.now() + 14 * 24 * 60 * 60 * 1000,
    });
    res.json({ user: sanitizeUser(user), token });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  app.put('/api/auth/update-account', (req, res) => {
    const authUser = getAuthenticatedUser(req);
    if (!authUser) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : authUser.name;
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : authUser.email;
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' && req.body.newPassword.length > 0 
      ? req.body.newPassword 
      : undefined;

    // Verify current password
    if (!verifyPassword(currentPassword, authUser.passwordHash, authUser.passwordSalt)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    // Check if email is already taken by another user
    if (email !== authUser.email) {
      const emailTaken = store.users.some((u) => u.id !== authUser.id && u.email === email);
      if (emailTaken) {
        res.status(409).json({ error: 'Email address is already in use.' });
        return;
      }
      if (!email.includes('@')) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
    }

    // Validate new password if provided
    if (newPassword && newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }

    // Update user data
    authUser.name = name;
    authUser.email = email;

    // Update password if new one provided
    if (newPassword) {
      const { hash, salt } = hashPassword(newPassword);
      authUser.passwordHash = hash;
      authUser.passwordSalt = salt;
    }

    saveStore();

    // Issue new token if email or password changed
    let newToken: string | undefined;
    if (email !== authUser.email || newPassword) {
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
  });

  // Client orders (creates or authenticates subscriber account atomically only upon valid order submission)
  app.post('/api/orders', (req, res) => {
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

    let authUser = getAuthenticatedUser(req);
    let issuedToken: string | undefined;
    let createdNewUser = false;

    if (!authUser) {
      const accountMode = req.body?.account?.mode === 'login' ? 'login' : 'register';
      const email =
        typeof req.body?.account?.email === 'string'
          ? req.body.account.email.trim().toLowerCase()
          : '';
      const password =
        typeof req.body?.account?.password === 'string' ? req.body.account.password : '';

      if (accountMode === 'login') {
        const existing = store.users.find((u) => u.email === email);
        if (!existing || !verifyPassword(password, existing.passwordHash, existing.passwordSalt)) {
          res.status(401).json({ error: 'Invalid email or password.' });
          return;
        }
        authUser = existing;
      } else {
        const name =
          typeof req.body?.account?.name === 'string' ? req.body.account.name.trim() : '';
        const phone =
          typeof req.body?.account?.phone === 'string' ? req.body.account.phone.trim() : '';

        if (name.length < 2 || !email.includes('@') || password.length < 6) {
          res.status(400).json({
            error:
              'Please enter your full name, a valid email, and a password of at least 6 characters.',
          });
          return;
        }
        if (store.users.some((u) => u.email === email)) {
          res
            .status(409)
            .json({ error: 'This email is already registered. Please sign in instead.' });
          return;
        }

        const { hash, salt } = hashPassword(password);
        authUser = {
          id: `usr-${crypto.randomUUID().slice(0, 8)}`,
          name,
          email,
          phone,
          role: 'customer',
          passwordHash: hash,
          passwordSalt: salt,
          createdAt: new Date().toISOString(),
        };
        createdNewUser = true;
      }

      issuedToken = signToken({
        uid: authUser.id,
        role: authUser.role,
        exp: Date.now() + 14 * 24 * 60 * 60 * 1000,
      });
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

    if (createdNewUser) {
      store.users.push(authUser);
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
    saveStore();

    res.status(201).json({
      order: enrichClientOrder(newOrder),
      ...(issuedToken ? { user: sanitizeUser(authUser), token: issuedToken } : {}),
    });
  });

  app.get('/api/orders/my', requireAuth, (req, res) => {
    const authUser = (req as express.Request & { authUser: StoredUser }).authUser;
    const myOrders = store.orders
      .filter((o) => o.userId === authUser.id)
      .map(enrichClientOrder);
    res.json({ orders: myOrders });
  });

  // Live On-Site Chat (Visitor / Client)
  app.get('/api/chat/my', (req, res) => {
    const authUser = getAuthenticatedUser(req);
    const threadId = typeof req.query.threadId === 'string' ? req.query.threadId : '';
    let thread: ChatThread | undefined;

    if (authUser) {
      thread = store.chats.find((c) => c.userId === authUser.id || (threadId && c.id === threadId));
    } else if (threadId) {
      thread = store.chats.find((c) => c.id === threadId);
    }

    res.json({ thread: thread || null });
  });

  app.post('/api/chat/my', (req, res) => {
    const authUser = getAuthenticatedUser(req);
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
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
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

    const activeOrders = store.orders.filter((o) => o.status === 'active');
    const pendingOrders = store.orders.filter((o) => o.status === 'pending');
    const rejectedOrders = store.orders.filter((o) => o.status === 'rejected');
    const orderRevenue = activeOrders.reduce((sum, o) => sum + o.amountUsdt, 0);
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
        totalSold: activeOrders.length,
        pendingCount: pendingOrders.length,
        activeCount: activeOrders.length,
        rejectedCount: rejectedOrders.length,
        totalRevenueUsdt: orderRevenue,
      },
    };

    res.json({ overview });
  });

  app.get('/api/admin/plans', requireAdmin, (_req, res) => {
    res.json({ plans: store.plans });
  });

  app.post('/api/admin/plans', requireAdmin, (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const subtitle = typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim() : '';
    const category = req.body?.category;
    const priceUsdt = Number(req.body?.priceUsdt);
    const durationDays = Number(req.body?.durationDays) || 365;
    const channelsCount = Number(req.body?.channelsCount) || 10000;
    const vodCount = Number(req.body?.vodCount) || 30000;
    const quality = typeof req.body?.quality === 'string' ? req.body.quality.trim() : '4K HDR';
    const devicesCount = Number(req.body?.devicesCount) || 1;
    const imageUrl =
      typeof req.body?.imageUrl === 'string' && req.body.imageUrl.trim()
        ? req.body.imageUrl.trim()
        : '/src/assets/images/plan_new_vod_1797020912551.jpg';
    const features = Array.isArray(req.body?.features)
      ? req.body.features.filter((f: unknown) => typeof f === 'string' && f.trim()).slice(0, 8)
      : [];

    if (
      !title ||
      !['top', 'popular', 'new', 'standard'].includes(category) ||
      Number.isNaN(priceUsdt) ||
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

    store.plans.unshift(newPlan);
    saveStore();
    res.status(201).json({ plan: newPlan });
  });

  app.put('/api/admin/plans/:id', requireAdmin, (req, res) => {
    const planIdx = store.plans.findIndex((p) => p.id === req.params.id);
    if (planIdx === -1) {
      res.status(404).json({ error: 'Plan not found.' });
      return;
    }
    const existing = store.plans[planIdx];
    const updated: SubscriptionPlan = {
      ...existing,
      title: typeof req.body?.title === 'string' ? req.body.title.trim() || existing.title : existing.title,
      subtitle: typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim() : existing.subtitle,
      category: ['top', 'popular', 'new', 'standard'].includes(req.body?.category)
        ? req.body.category
        : existing.category,
      priceUsdt: req.body?.priceUsdt !== undefined ? Number(req.body.priceUsdt) : existing.priceUsdt,
      durationDays:
        req.body?.durationDays !== undefined ? Number(req.body.durationDays) : existing.durationDays,
      channelsCount:
        req.body?.channelsCount !== undefined ? Number(req.body.channelsCount) : existing.channelsCount,
      vodCount: req.body?.vodCount !== undefined ? Number(req.body.vodCount) : existing.vodCount,
      quality: typeof req.body?.quality === 'string' ? req.body.quality.trim() : existing.quality,
      devicesCount:
        req.body?.devicesCount !== undefined ? Number(req.body.devicesCount) : existing.devicesCount,
      imageUrl:
        typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() || existing.imageUrl : existing.imageUrl,
      features: Array.isArray(req.body?.features)
        ? req.body.features.filter((f: unknown) => typeof f === 'string' && f.trim()).slice(0, 8)
        : existing.features,
      active: typeof req.body?.active === 'boolean' ? req.body.active : existing.active,
    };

    store.plans[planIdx] = updated;
    saveStore();
    res.json({ plan: updated });
  });

  app.delete('/api/admin/plans/:id', requireAdmin, (req, res) => {
    const before = store.plans.length;
    store.plans = store.plans.filter((p) => p.id !== req.params.id);
    if (store.plans.length === before) {
      res.status(404).json({ error: 'Plan not found.' });
      return;
    }
    saveStore();
    res.json({ success: true });
  });

  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    res.json({ orders: store.orders.map(enrichClientOrder) });
  });

  app.patch('/api/admin/orders/:id/verify', requireAdmin, (req, res) => {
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
      saveStore();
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
    saveStore();

    res.json({ order: enrichClientOrder(order) });
  });

  // Admin Promo Codes CRUD
  app.get('/api/admin/promos', requireAdmin, (_req, res) => {
    res.json({ promos: store.promoCodes });
  });

  app.post('/api/admin/promos', requireAdmin, (req, res) => {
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
    saveStore();
    res.status(201).json({ promo });
  });

  app.patch('/api/admin/promos/:id', requireAdmin, (req, res) => {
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
    saveStore();
    res.json({ promo: updated });
  });

  app.delete('/api/admin/promos/:id', requireAdmin, (req, res) => {
    const before = store.promoCodes.length;
    store.promoCodes = store.promoCodes.filter((p) => p.id !== req.params.id);
    if (store.promoCodes.length === before) {
      res.status(404).json({ error: 'Promo code not found.' });
      return;
    }
    saveStore();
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

  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    res.json({ settings: store.settings });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const s = store.settings;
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
    };
    saveStore();
    res.json({ settings: store.settings });
  });

  // Vite integration / static serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`✓ Maxxstram server is ready!`);
    console.log(`${'='.repeat(60)}`);
    console.log(`\n📱 Access your application at:\n`);
    console.log(`   → http://localhost:${PORT}`);
    console.log(`   → http://127.0.0.1:${PORT}`);
    console.log(`\n💡 Note: Use localhost or 127.0.0.1 in your browser`);
    console.log(`   (0.0.0.0 is for server binding only)\n`);
    console.log(`${'='.repeat(60)}\n`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
