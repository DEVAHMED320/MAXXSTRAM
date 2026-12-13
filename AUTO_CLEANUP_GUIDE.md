# 🗑️ دليل التنظيف التلقائي لبيانات Analytics

## 📋 نظرة عامة

تم إضافة نظام **تنظيف تلقائي** يحذف جميع بيانات Analytics من قاعدة البيانات كل **24 ساعة عند منتصف الليل** (00:00).

---

## ⚙️ كيف يعمل النظام؟

### 1️⃣ **جدولة تلقائية عند بدء الخادم**

عند تشغيل السيرفر (`npm run dev` أو `npm start`):
- ✅ يحسب الوقت المتبقي حتى منتصف الليل القادم
- ✅ يجدول تنظيف أوتوماتيكي عند 00:00
- ✅ بعد أول تنظيف، يكرر العملية كل 24 ساعة

### 2️⃣ **ما الذي يتم حذفه؟**

يتم حذف **جميع البيانات** من هذه الجداول:
- 🗂️ **AnalyticsSession** - جميع الجلسات
- 📄 **AnalyticsPageView** - جميع مشاهدات الصفحات
- 🎯 **AnalyticsEvent** - جميع الأحداث (clicks, scrolls, etc.)
- 📊 **AnalyticsDailySummary** - الملخصات اليومية المخزنة

**النتيجة**: قاعدة بيانات فارغة كل يوم عند منتصف الليل، تبدأ من جديد.

---

## 🎛️ أنماط التنظيف (Cleanup Modes)

في ملف `server.ts`، يمكنك اختيار النمط:

### النمط 1: **Full Cleanup** (الافتراضي)
```typescript
const CLEANUP_MODE: 'full' | 'old' = 'full';
```
- ❌ يحذف **كل البيانات** بدون استثناء
- 🔄 كل يوم يبدأ من صفر
- 💾 مناسب إذا كنت تريد فقط إحصائيات اليوم الحالي

### النمط 2: **Keep Last N Days**
```typescript
const CLEANUP_MODE: 'full' | 'old' = 'old';
const DAYS_TO_KEEP = 7; // مثال: الاحتفاظ بآخر 7 أيام
```
- ✅ يحذف فقط البيانات **الأقدم من X أيام**
- 📈 يحتفظ بآخر X يوم للتحليل
- 💾 مناسب إذا كنت تريد رسوم بيانية أسبوعية

**مثال:**
```typescript
const DAYS_TO_KEEP = 1;  // يحذف البيانات الأقدم من يوم واحد (يبقي اليوم + الأمس)
const DAYS_TO_KEEP = 7;  // يحذف البيانات الأقدم من 7 أيام (يبقي آخر أسبوع)
const DAYS_TO_KEEP = 30; // يحذف البيانات الأقدم من 30 يوم (يبقي آخر شهر)
```

---

## 🖥️ التحكم اليدوي (Manual Control)

### من لوحة التحكم (Admin Dashboard)

1. اذهب إلى **Analytics** في القائمة
2. في أعلى الصفحة، ستجد:
   - **Banner أصفر**: يعرض حجم قاعدة البيانات الحالي
   - **زر "Clear All"** (أحمر): لحذف البيانات يدوياً

#### زر Clear All
```
🗑️ Clear All
```
- ⚠️ يطلب تأكيد قبل الحذف
- 🔒 متاح للـ Admin فقط
- 📊 يعرض عدد السجلات المحذوفة بعد الانتهاء

**مثال على الرسالة:**
```
✅ تم حذف البيانات بنجاح!

- Sessions: 1,245
- Page Views: 3,890
- Events: 2,567
- Summaries: 14
```

### من API مباشرة

#### 1. الحصول على حالة قاعدة البيانات
```bash
GET /api/admin/analytics/cleanup/status
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "totalSessions": 1245,
  "totalPageViews": 3890,
  "totalEvents": 2567,
  "totalSummaries": 14,
  "oldestSession": "2024-01-15T10:30:00.000Z",
  "newestSession": "2024-01-15T23:45:00.000Z",
  "databaseSize": "2.45 MB (estimated)"
}
```

#### 2. تشغيل التنظيف يدوياً
```bash
POST /api/admin/analytics/cleanup/trigger
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "success": true,
  "message": "Analytics data cleaned successfully",
  "stats": {
    "sessionsDeleted": 1245,
    "pageViewsDeleted": 3890,
    "eventsDeleted": 2567,
    "summariesDeleted": 14
  }
}
```

---

## 📅 جدولة التنظيف

### متى يحدث التنظيف التلقائي؟

#### في Tunisia (GMT+1)
- 🕐 **00:00** (منتصف الليل بالتوقيت التونسي)

#### في السعودية (GMT+3)
- 🕐 **00:00** (منتصف الليل بالتوقيت السعودي)

**ملاحظة:** التنظيف يحدث حسب توقيت السيرفر. إذا كان السيرفر في دولة أخرى، سيكون منتصف ليل تلك الدولة.

### كيف تعرف موعد التنظيف القادم؟

عند بدء السيرفر، سترى في الـ console:
```
⏰ Analytics cleanup scheduled:
   - Mode: Full cleanup (delete all)
   - Next run: Sunday, January 15, 2024 at 12:00 AM
   - Time until cleanup: 143 minutes
```

---

## 🔧 ملفات النظام

### 1. `src/lib/analytics-cleanup.ts`
الملف الرئيسي الذي يحتوي على:
- ✅ `cleanupAnalyticsData()` - حذف كل البيانات
- ✅ `cleanupOldAnalyticsData(daysToKeep)` - حذف القديم فقط
- ✅ `scheduleAnalyticsCleanup()` - جدولة التنظيف التلقائي
- ✅ `triggerManualCleanup()` - تشغيل يدوي
- ✅ `getCleanupStatus()` - الحصول على معلومات قاعدة البيانات

### 2. `server.ts`
إضافة عند بدء الخادم:
```typescript
const { scheduleAnalyticsCleanup } = await import('./src/lib/analytics-cleanup.ts');
scheduleAnalyticsCleanup('full', 1);
```

### 3. Backend APIs
- `GET /api/admin/analytics/cleanup/status` - حالة قاعدة البيانات
- `POST /api/admin/analytics/cleanup/trigger` - تشغيل التنظيف يدوياً

### 4. `src/components/AnalyticsDashboard.tsx`
UI للتحكم اليدوي:
- Banner يعرض حجم قاعدة البيانات
- زر Clear All للحذف اليدوي

---

## 📊 ماذا يحدث عند التنظيف؟

### قبل التنظيف
```
📊 Database Status:
   - Sessions: 1,245
   - Page Views: 3,890
   - Events: 2,567
   - Summaries: 14
   - Size: 2.45 MB
```

### أثناء التنظيف (00:00)
```
🧹 Starting analytics cleanup...
✅ Analytics cleanup completed:
   - Sessions deleted: 1,245
   - Page views deleted: 3,890
   - Events deleted: 2,567
   - Summaries deleted: 14
   - Next cleanup: Monday, January 16, 2024 at 12:00 AM
```

### بعد التنظيف
```
📊 Database Status:
   - Sessions: 0
   - Page Views: 0
   - Events: 0
   - Summaries: 0
   - Size: 0 KB
```

🎉 **قاعدة بيانات نظيفة وجاهزة ليوم جديد!**

---

## ⚠️ تحذيرات مهمة

### 1. الحذف نهائي!
- ❌ **لا يمكن التراجع** عن الحذف
- ❌ البيانات المحذوفة **لن تعود**
- ⚠️ تأكد من أنك لا تحتاج البيانات القديمة

### 2. التأثير على Reports
إذا كنت تريد:
- 📊 تقارير أسبوعية → استخدم `DAYS_TO_KEEP = 7`
- 📊 تقارير شهرية → استخدم `DAYS_TO_KEEP = 30`
- 📊 يوم واحد فقط → استخدم `CLEANUP_MODE = 'full'`

### 3. الأداء
- ✅ التنظيف يحدث عند منتصف الليل (وقت أقل زيارات)
- ✅ سريع جداً (أقل من ثانية عادةً)
- ✅ لا يؤثر على الموقع أو الزوار

---

## 🔄 تعطيل التنظيف التلقائي

إذا أردت تعطيل التنظيف التلقائي **مؤقتاً**:

### الطريقة 1: تعليق الكود
في `server.ts`:
```typescript
// const { scheduleAnalyticsCleanup } = await import('./src/lib/analytics-cleanup.ts');
// scheduleAnalyticsCleanup('full', 1);
```

### الطريقة 2: زيادة المدة
```typescript
const DAYS_TO_KEEP = 365; // سنة كاملة
scheduleAnalyticsCleanup('old', 365);
```

---

## 🎯 حالات الاستخدام

### Case 1: موقع صغير - إحصائيات يومية فقط
```typescript
const CLEANUP_MODE = 'full';
// كل يوم يبدأ من صفر
```
✅ **مناسب إذا:** تريد فقط معرفة إحصائيات اليوم الحالي

### Case 2: موقع متوسط - تحليل أسبوعي
```typescript
const CLEANUP_MODE = 'old';
const DAYS_TO_KEEP = 7;
// يحتفظ بآخر 7 أيام
```
✅ **مناسب إذا:** تريد مقارنة الأداء الأسبوعي

### Case 3: موقع كبير - تحليل شهري
```typescript
const CLEANUP_MODE = 'old';
const DAYS_TO_KEEP = 30;
// يحتفظ بآخر 30 يوم
```
✅ **مناسب إذا:** تريد تقارير شهرية وتحليل الاتجاهات

---

## 📈 المزايا

### ✅ توفير المساحة
- قاعدة بيانات خفيفة وسريعة
- لا تتضخم مع الوقت
- أداء ممتاز حتى مع آلاف الزوار يومياً

### ✅ خصوصية البيانات
- البيانات لا تُخزّن لفترة طويلة
- متوافق مع سياسات الخصوصية
- أقل مخاطر في حال اختراق

### ✅ أداء أفضل
- استعلامات أسرع (بيانات أقل)
- Indexes أصغر
- Backups أسرع

---

## 🛠️ استكشاف الأخطاء

### المشكلة: التنظيف لا يعمل
**الحلول:**
1. تحقق من console logs عند بدء السيرفر
2. تأكد أن MongoDB متصل
3. جرب التنظيف اليدوي من Dashboard

### المشكلة: البيانات تُحذف بسرعة كبيرة
**الحل:**
```typescript
const CLEANUP_MODE = 'old';
const DAYS_TO_KEEP = 7; // أو أكثر
```

### المشكلة: قاعدة البيانات كبيرة جداً
**الحل:**
```typescript
const CLEANUP_MODE = 'full';
// أو قم بتشغيل manual cleanup
```

---

## 📝 ملخص

✨ **تم إضافة:**
- ✅ تنظيف تلقائي كل 24 ساعة عند منتصف الليل
- ✅ نمطان: حذف كل شيء OR حذف القديم فقط
- ✅ تحكم يدوي من Admin Dashboard
- ✅ APIs للإدارة البرمجية
- ✅ Logs واضحة في Console

🎯 **النتيجة:**
قاعدة بيانات نظيفة وخفيفة، أداء ممتاز، خصوصية أفضل! 🚀
