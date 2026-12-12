# دليل إعداد MongoDB - مشروع Maxxstram

## 📋 المحتويات
1. [تثبيت MongoDB محلياً](#1-تثبيت-mongodb-محلياً)
2. [استخدام MongoDB Atlas (سحابي)](#2-mongodb-atlas-سحابي)
3. [ترحيل البيانات](#3-ترحيل-البيانات)
4. [التحديثات على الكود](#4-التحديثات-على-الكود)

---

## 1. تثبيت MongoDB محلياً

### Windows:

1. **تحميل MongoDB:**
   - اذهب إلى: https://www.mongodb.com/try/download/community
   - اختر Windows وحمّل الـ MSI installer
   - قم بتثبيت MongoDB

2. **تشغيل MongoDB:**
   ```powershell
   # في PowerShell كمسؤول
   net start MongoDB
   ```

3. **التحقق من التشغيل:**
   ```powershell
   mongosh
   ```

4. **إعداد ملف .env:**
   ```env
   MONGODB_URI=mongodb://localhost:27017/maxxstram
   ```

---

## 2. MongoDB Atlas (سحابي - مجاني)

### الخطوات:

1. **إنشاء حساب:**
   - اذهب إلى: https://www.mongodb.com/cloud/atlas/register
   - سجل حساب جديد (مجاني)

2. **إنشاء Cluster:**
   - اختر "Build a Database"
   - اختر الخطة المجانية (Free Tier - M0)
   - اختر منطقة قريبة منك
   - انقر "Create Cluster"

3. **إعداد Database Access:**
   - اذهب إلى "Database Access"
   - انقر "Add New Database User"
   - اختر username وpassword قويين
   - احفظهم جيداً!

4. **إعداد Network Access:**
   - اذهب إلى "Network Access"
   - انقر "Add IP Address"
   - اختر "Allow Access from Anywhere" (للتطوير)
   - أو أضف IP محدد للإنتاج

5. **الحصول على Connection String:**
   - اذهب إلى "Database" → "Connect"
   - اختر "Connect your application"
   - انسخ الـ connection string
   - سيكون شكله:
     ```
     mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/maxxstram
     ```

6. **إعداد ملف .env:**
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/maxxstram
   ```
   **ملاحظة:** استبدل `username` و `password` بالقيم الحقيقية

---

## 3. ترحيل البيانات

### الترحيل من JSON إلى MongoDB:

1. **تأكد من وجود ملف .env مع MONGODB_URI:**
   ```env
   MONGODB_URI=mongodb://localhost:27017/maxxstram
   # أو
   MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/maxxstram
   ```

2. **قم بتشغيل script الترحيل:**
   ```powershell
   npm run migrate
   ```

3. **ستظهر رسائل تأكيد:**
   ```
   🚀 بدء عملية الترحيل من JSON إلى MongoDB...
   ✅ تم الاتصال بـ MongoDB بنجاح
   📖 تم قراءة ملف store.json
   ⏳ ترحيل الإعدادات...
   ✅ تم ترحيل الإعدادات
   ...
   🎉 تمت عملية الترحيل بنجاح!
   ```

4. **احتفظ بملف store.json كنسخة احتياطية:**
   - لا تحذف `data/store.json` بعد الترحيل
   - يمكنك نقله إلى مجلد `backup/` للاحتفاظ به

---

## 4. التحديثات على الكود

### الملفات الجديدة:
- ✅ `src/lib/mongodb.ts` - اتصال MongoDB
- ✅ `src/lib/models.ts` - جميع الـ schemas
- ✅ `migrate-to-mongodb.ts` - أداة الترحيل
- ✅ تم تثبيت `mongodb` و `mongoose`

### التالي - تحديث server.ts:
سيتم تحديث `server.ts` ليستخدم MongoDB بدلاً من JSON.

---

## 🔧 استكشاف الأخطاء

### مشكلة: لا يتصل بـ MongoDB المحلي
```
الحل:
- تأكد من تشغيل MongoDB: net start MongoDB
- تحقق من أن المنفذ 27017 غير محجوز
```

### مشكلة: خطأ في الاتصال بـ Atlas
```
الحل:
- تحقق من صحة username وpassword
- تأكد من إضافة IP الخاص بك في Network Access
- تحقق من صحة connection string
```

### مشكلة: بطء في الترحيل
```
هذا طبيعي إذا كان لديك بيانات كثيرة
انتظر حتى ينتهي Script الترحيل
```

---

## 📊 التحقق من البيانات

### باستخدام MongoDB Compass (GUI):
1. حمّل MongoDB Compass: https://www.mongodb.com/products/compass
2. اتصل باستخدام نفس MONGODB_URI
3. ستشاهد قاعدة البيانات والجداول (Collections)

### باستخدام mongosh (سطر الأوامر):
```bash
mongosh "mongodb://localhost:27017/maxxstram"

# داخل mongosh:
show collections
db.users.countDocuments()
db.plans.find()
db.orders.countDocuments()
```

---

## 🚀 الخطوات التالية

1. ✅ تم تثبيت MongoDB packages
2. ✅ تم إنشاء ملفات الاتصال والـ models
3. ✅ تم إنشاء أداة الترحيل
4. ⏳ قم بتشغيل `npm run migrate` لترحيل البيانات
5. ⏳ سيتم تحديث server.ts ليستخدم MongoDB

---

## 💡 نصائح

- **للتطوير:** استخدم MongoDB محلي (أسرع)
- **للإنتاج:** استخدم MongoDB Atlas (أكثر استقراراً)
- **النسخ الاحتياطي:** احتفظ دائماً بنسخة من `data/store.json`
- **الأمان:** لا تشارك MONGODB_URI في GitHub (موجود في .gitignore)

---

## 📞 الدعم

إذا واجهت أي مشكلة:
1. تحقق من سجلات الأخطاء في الـ console
2. تأكد من صحة MONGODB_URI
3. تحقق من تشغيل MongoDB service

---

**تم إنشاء هذا الدليل لمشروع Maxxstram - منصة اشتراكات IPTV** 🎬
