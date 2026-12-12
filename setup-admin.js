/**
 * سكريبت لإضافة حساب الأدمن يدوياً
 * Admin Setup Script
 */

import crypto from 'crypto';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// بيانات الأدمن - يمكن تعديلها حسب الحاجة
const ADMIN_CONFIG = {
  name: 'Amin',
  email: 'Amin51500@maxxstram.tv', // يمكن تغيير النطاق حسب الرغبة
  password: '51500'
};

// دالة تشفير كلمة المرور (نفس الدالة المستخدمة في server.ts)
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

// قراءة ملف store.json
const storePath = join(__dirname, 'data', 'store.json');
let store;

try {
  const storeData = fs.readFileSync(storePath, 'utf-8');
  store = JSON.parse(storeData);
} catch (error) {
  console.error('❌ خطأ في قراءة ملف store.json:', error.message);
  process.exit(1);
}

// التحقق من وجود أدمن مسبقاً
const hasAdmin = store.users && store.users.some(u => u.role === 'admin');

if (hasAdmin) {
  console.log('⚠️  يوجد بالفعل حساب أدمن في النظام!');
  console.log('📧 لعرض حسابات الأدمن الحالية:');
  const admins = store.users.filter(u => u.role === 'admin');
  admins.forEach(admin => {
    console.log(`   - ${admin.name} (${admin.email})`);
  });
  console.log('\n⚠️  لإضافة أدمن آخر، يمكنك تعديل السكريبت وتشغيله مرة أخرى');
  console.log('   أو حذف الأدمن الحالي من data/store.json');
  process.exit(0);
} else {
  createAdmin();
}

function createAdmin() {
  // تشفير كلمة المرور
  const { hash, salt } = hashPassword(ADMIN_CONFIG.password);

  // إنشاء حساب الأدمن
  const adminUser = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    name: ADMIN_CONFIG.name,
    email: ADMIN_CONFIG.email.toLowerCase(),
    role: 'admin',
    passwordHash: hash,
    passwordSalt: salt,
    createdAt: new Date().toISOString()
  };

  // إضافة الأدمن إلى قائمة المستخدمين
  if (!store.users) {
    store.users = [];
  }
  store.users.push(adminUser);

  // حفظ التغييرات
  try {
    fs.writeFileSync(storePath, JSON.stringify(store, null, 2), 'utf-8');
    console.log('\n✅ تم إنشاء حساب الأدمن بنجاح!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📋 بيانات تسجيل الدخول:');
    console.log(`   👤 الاسم: ${ADMIN_CONFIG.name}`);
    console.log(`   📧 البريد: ${ADMIN_CONFIG.email}`);
    console.log(`   🔐 كلمة المرور: ${ADMIN_CONFIG.password}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🚀 يمكنك الآن تشغيل السيرفر والدخول بهذه البيانات');
    console.log('   npm start');
  } catch (error) {
    console.error('❌ خطأ في حفظ البيانات:', error.message);
    process.exit(1);
  }
}
