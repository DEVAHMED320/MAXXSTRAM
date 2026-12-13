import dotenv from 'dotenv';
import connectDB from './src/lib/mongodb';
import { User, AdminAccount } from './src/lib/models';

dotenv.config();

async function migrateAdminToNewModel() {
  try {
    console.log('🔧 بدء عملية نقل حساب الأدمن للمودل الجديد...\n');

    // الاتصال بـ MongoDB
    await connectDB();
    console.log('✅ تم الاتصال بـ MongoDB\n');

    // البحث عن حساب الأدمن في المودل القديم
    const oldAdmin = await User.findOne({ role: 'admin' });

    if (!oldAdmin) {
      console.log('❌ لم يتم العثور على حساب أدمن في المودل القديم!');
      process.exit(1);
    }

    console.log('📧 Admin Email:', oldAdmin.email);
    console.log('👤 Admin Name:', oldAdmin.name);
    console.log('');

    // التحقق إذا كان موجود في المودل الجديد
    const existingAdmin = await AdminAccount.findOne({ email: oldAdmin.email });

    if (existingAdmin) {
      console.log('⚠️  حساب الأدمن موجود بالفعل في المودل الجديد!');
      console.log('📧 Email:', existingAdmin.email);
      console.log('🆔 ID:', existingAdmin.id);
      process.exit(0);
    }

    // إنشاء حساب الأدمن في المودل الجديد
    const newAdmin = new AdminAccount({
      id: oldAdmin.id,
      name: oldAdmin.name,
      email: oldAdmin.email.toLowerCase(),
      passwordHash: oldAdmin.passwordHash,
      passwordSalt: oldAdmin.passwordSalt,
      permissions: ['all'],
      createdAt: oldAdmin.createdAt,
      lastLoginAt: undefined,
    });

    await newAdmin.save();

    console.log('✅ تم نقل حساب الأدمن بنجاح!');
    console.log('');
    console.log('📋 بيانات تسجيل الدخول:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📧 Email:', newAdmin.email);
    console.log('🔑 Password: admin123 (إذا استخدمت السكريبت السابق)');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');
    console.log('🎉 الآن يمكنك تسجيل الدخول!');

    process.exit(0);
  } catch (error) {
    console.error('❌ حدث خطأ:', error);
    process.exit(1);
  }
}

migrateAdminToNewModel();
