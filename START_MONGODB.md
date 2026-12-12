# 🚀 دليل البداية السريع - MongoDB

## الخطوات المطلوبة:

### 1️⃣ تثبيت وتشغيل MongoDB

**الطريقة الأولى - MongoDB محلي (Local):**
```powershell
# تحميل MongoDB من:
# https://www.mongodb.com/try/download/community

# بعد التثبيت، شغّل الخدمة:
net start MongoDB
```

**الطريقة الثانية - MongoDB Atlas (سحابي مجاني):**
- اتبع التعليمات في ملف `MONGODB_SETUP.md` القسم 2

---

### 2️⃣ تحديث ملف .env

ملف `.env` يحتوي الآن على:
```env
MONGODB_URI=mongodb://localhost:27017/maxxstram
```

إذا استخدمت Atlas، غيّره إلى:
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/maxxstram
```

---

### 3️⃣ ترحيل البيانات من JSON إلى MongoDB

```powershell
npm run migrate
```

ستظهر رسائل مثل:
```
🚀 بدء عملية الترحيل...
✅ تم الاتصال بـ MongoDB
✅ تم ترحيل X مستخدم
✅ تم ترحيل X خطة
🎉 تمت العملية بنجاح!
```

---

### 4️⃣ تشغيل المشروع

```powershell
npm run dev
```

---

## ✅ تم إعداد:

- ✅ تثبيت mongodb و mongoose
- ✅ إنشاء ملف الاتصال `src/lib/mongodb.ts`
- ✅ إنشاء ملف الـ Models `src/lib/models.ts`
- ✅ إنشاء أداة الترحيل `migrate-to-mongodb.ts`
- ✅ إضافة MONGODB_URI في ملف .env
- ✅ إضافة script للترحيل في package.json

---

## 🔄 الخطوة التالية

الآن يجب تحديث ملف `server.ts` ليستخدم MongoDB بدلاً من ملف JSON.

**هل تريد أن أقوم بتحديث server.ts الآن؟**

---

## 📚 مراجع إضافية

- دليل تفصيلي: `MONGODB_SETUP.md`
- استكشاف الأخطاء: راجع القسم الأخير في `MONGODB_SETUP.md`

---

**ملاحظة:** البيانات الحالية في `data/store.json` محفوظة ولن تُحذف.
