const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

const STORE_FILE = path.join(__dirname, 'data', 'store.json');

try {
  console.log('🔧 تحديث كلمة مرور الأدمن في JSON...\n');
  
  // قراءة الملف
  const store = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
  
  // البحث عن الأدمن
  const admin = store.users.find(u => u.role === 'admin');
  
  if (!admin) {
    console.log('❌ لم يتم العثور على حساب أدمن!');
    process.exit(1);
  }
  
  console.log('📧 Admin Email:', admin.email);
  console.log('👤 Admin Name:', admin.name);
  console.log('');
  
  // كلمة المرور الجديدة
  const newPassword = 'admin123';
  
  // تشفير كلمة المرور
  const { hash, salt } = hashPassword(newPassword);
  
  // تحديث
  admin.passwordHash = hash;
  admin.passwordSalt = salt;
  
  // حفظ الملف
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
  
  console.log('✅ تم تحديث كلمة المرور بنجاح!');
  console.log('');
  console.log('📋 معلومات تسجيل الدخول:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📧 Email:', admin.email);
  console.log('🔑 Password:', newPassword);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
} catch (error) {
  console.error('❌ خطأ:', error.message);
  process.exit(1);
}
