import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import connectDB from './src/lib/mongodb';
import {
  User,
  Plan,
  Order,
  Chat,
  PromoCode,
  Settings,
  Visitor,
  TranslationCache,
} from './src/lib/models';

// Load environment variables
dotenv.config();

// Debug: Print MongoDB URI (hide password)
const uri = process.env.MONGODB_URI || 'NOT_SET';
const maskedUri = uri.includes('@') 
  ? uri.replace(/:([^:@]+)@/, ':****@') 
  : uri;
console.log('📍 MongoDB URI:', maskedUri);
console.log('');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const TRANSLATION_CACHE_FILE = path.join(DATA_DIR, 'translations_cache.json');

interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'customer';
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

interface StoreSchema {
  authSecret: string;
  settings: any;
  users: StoredUser[];
  plans: any[];
  orders: any[];
  chats: any[];
  promoCodes: any[];
  visitors: {
    daily: Record<string, number>;
    monthly: Record<string, number>;
    yearly: Record<string, number>;
    seenSessionsByDay: Record<string, string[]>;
  };
}

async function migrateData() {
  console.log('🚀 بدء عملية الترحيل من JSON إلى MongoDB...\n');

  try {
    // الاتصال بـ MongoDB
    await connectDB();
    console.log('✅ تم الاتصال بـ MongoDB بنجاح\n');

    // قراءة ملف store.json
    if (!fs.existsSync(STORE_FILE)) {
      console.log('⚠️  ملف store.json غير موجود. لا توجد بيانات للترحيل.');
      process.exit(0);
    }

    const storeData: StoreSchema = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
    console.log('📖 تم قراءة ملف store.json\n');

    // 1. ترحيل الإعدادات
    console.log('⏳ ترحيل الإعدادات...');
    const existingSettings = await Settings.findOne();
    if (!existingSettings) {
      await Settings.create({
        authSecret: storeData.authSecret,
        brandName: storeData.settings.brandName,
        binancePayId: storeData.settings.binancePayId,
        binanceWalletNote: storeData.settings.binanceWalletNote,
        binanceQrImageUrl: storeData.settings.binanceQrImageUrl,
        telegramUrl: storeData.settings.telegramUrl,
        youtubeUrl: storeData.settings.youtubeUrl,
        facebookUrl: storeData.settings.facebookUrl,
        supportEmail: storeData.settings.supportEmail,
        promoBannerEnabled: storeData.settings.promoBannerEnabled,
        promoBannerTitle: storeData.settings.promoBannerTitle,
      });
      console.log('✅ تم ترحيل الإعدادات');
    } else {
      console.log('ℹ️  الإعدادات موجودة بالفعل');
    }

    // 2. ترحيل المستخدمين
    console.log('\n⏳ ترحيل المستخدمين...');
    for (const user of storeData.users) {
      const exists = await User.findOne({ id: user.id });
      if (!exists) {
        await User.create(user);
      }
    }
    console.log(`✅ تم ترحيل ${storeData.users.length} مستخدم`);

    // 3. ترحيل الخطط
    console.log('\n⏳ ترحيل خطط الاشتراك...');
    for (const plan of storeData.plans) {
      const exists = await Plan.findOne({ id: plan.id });
      if (!exists) {
        await Plan.create(plan);
      }
    }
    console.log(`✅ تم ترحيل ${storeData.plans.length} خطة`);

    // 4. ترحيل الطلبات
    console.log('\n⏳ ترحيل الطلبات...');
    for (const order of storeData.orders) {
      const exists = await Order.findOne({ id: order.id });
      if (!exists) {
        await Order.create(order);
      }
    }
    console.log(`✅ تم ترحيل ${storeData.orders.length} طلب`);

    // 5. ترحيل المحادثات
    console.log('\n⏳ ترحيل المحادثات...');
    for (const chat of storeData.chats) {
      const exists = await Chat.findOne({ id: chat.id });
      if (!exists) {
        await Chat.create(chat);
      }
    }
    console.log(`✅ تم ترحيل ${storeData.chats.length} محادثة`);

    // 6. ترحيل أكواد الخصم
    console.log('\n⏳ ترحيل أكواد الخصم...');
    for (const promo of storeData.promoCodes) {
      const exists = await PromoCode.findOne({ id: promo.id });
      if (!exists) {
        await PromoCode.create(promo);
      }
    }
    console.log(`✅ تم ترحيل ${storeData.promoCodes.length} كود خصم`);

    // 7. ترحيل إحصائيات الزوار
    console.log('\n⏳ ترحيل إحصائيات الزوار...');
    let visitorCount = 0;

    // Daily visitors
    for (const [date, count] of Object.entries(storeData.visitors.daily)) {
      const exists = await Visitor.findOne({ date });
      if (!exists) {
        await Visitor.create({
          date,
          count,
          sessions: storeData.visitors.seenSessionsByDay[date] || [],
          type: 'daily',
        });
        visitorCount++;
      }
    }

    // Monthly visitors
    for (const [date, count] of Object.entries(storeData.visitors.monthly)) {
      const exists = await Visitor.findOne({ date });
      if (!exists) {
        await Visitor.create({
          date,
          count,
          sessions: [],
          type: 'monthly',
        });
        visitorCount++;
      }
    }

    // Yearly visitors
    for (const [date, count] of Object.entries(storeData.visitors.yearly)) {
      const exists = await Visitor.findOne({ date });
      if (!exists) {
        await Visitor.create({
          date,
          count,
          sessions: [],
          type: 'yearly',
        });
        visitorCount++;
      }
    }
    console.log(`✅ تم ترحيل ${visitorCount} سجل زوار`);

    // 8. ترحيل cache الترجمة
    if (fs.existsSync(TRANSLATION_CACHE_FILE)) {
      console.log('\n⏳ ترحيل cache الترجمة...');
      const translationData = JSON.parse(fs.readFileSync(TRANSLATION_CACHE_FILE, 'utf8'));
      let cacheCount = 0;

      for (const [langCode, data] of Object.entries<any>(translationData)) {
        const exists = await TranslationCache.findOne({ langCode });
        if (!exists && data) {
          await TranslationCache.create({
            langCode,
            signature: data.signature,
            strings: data.strings,
            plans: data.plans,
            walletNote: data.walletNote,
            rtl: data.rtl,
            updatedAt: data.updatedAt,
          });
          cacheCount++;
        }
      }
      console.log(`✅ تم ترحيل ${cacheCount} ترجمة`);
    }

    console.log('\n🎉 تمت عملية الترحيل بنجاح!');
    console.log('\n📋 ملخص:');
    console.log(`   - المستخدمين: ${storeData.users.length}`);
    console.log(`   - الخطط: ${storeData.plans.length}`);
    console.log(`   - الطلبات: ${storeData.orders.length}`);
    console.log(`   - المحادثات: ${storeData.chats.length}`);
    console.log(`   - أكواد الخصم: ${storeData.promoCodes.length}`);
    console.log(`   - سجلات الزوار: ${visitorCount}`);
    
    console.log('\n💡 نصيحة: يمكنك الآن الاحتفاظ بملف store.json كنسخة احتياطية');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ حدث خطأ أثناء الترحيل:', error);
    process.exit(1);
  }
}

// تشغيل الترحيل
migrateData();
