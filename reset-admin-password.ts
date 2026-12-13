import crypto from 'node:crypto';
import dotenv from 'dotenv';
import connectDB from './src/lib/mongodb';
import { User } from './src/lib/models';

dotenv.config();

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

async function resetAdminPassword() {
  try {
    console.log('🔧 بدء عملية إعادة تعيين كلمة مرور الأدمن...\n');

    // الاتصال بـ MongoDB
    await connectDB();
    console.log('✅ تم الاتصال بـ MongoDB\n');

    // البحث عن حساب الأدمن
    const admin = await User.findOne({ role: 'admin' });

    if (!admin) {
      console.log('❌ لم يتم العثور على حساب أدمن!');
      process.exit(1);
    }

    console.log('📧 Admin Email:', admin.email);
    console.log('👤 Admin Name:', admin.name);
    console.log('');

    // كلمة المرور الجديدة
    const newPassword = 'admin123'; // يمكنك تغييرها هنا

    // تشفير كلمة المرور الجديدة
    const { hash, salt } = hashPassword(newPassword);

    // تحديث كلمة المرور
    admin.passwordHash = hash;
    admin.passwordSalt = salt;
    await admin.save();

    console.log('✅ تم تغيير كلمة المرور بنجاح!');
    console.log('');
    console.log('📋 معلومات تسجيل الدخول الجديدة:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📧 Email:', admin.email);
    console.log('🔑 Password:', newPassword);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');
    console.log('⚠️  ملاحظة: غيّر كلمة المرور بعد تسجيل الدخول!');

    process.exit(0);
  } catch (error) {
    console.error('❌ حدث خطأ:', error);
    process.exit(1);
  }
}

resetAdminPassword();
