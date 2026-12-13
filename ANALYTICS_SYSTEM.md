# 📊 نظام Analytics المتكامل - توثيق كامل

تم إنشاء نظام تحليلات (Analytics) احترافي وكامل لتتبع الزوار والتفاعلات والتحويلات في الوقت الفعلي.

## ✨ المميزات الرئيسية

### 1. **تتبع تلقائي شامل**
- ✅ تتبع كل زائر تلقائياً عند دخول الموقع
- ✅ تسجيل الجلسات (Sessions) بمعرّف فريد
- ✅ تتبع الصفحات المعروضة (Page Views)
- ✅ تتبع التفاعلات (Clicks, Scroll, Forms)
- ✅ تتبع التحويلات (Purchases, Signups)
- ✅ تحديد معدل الارتداد (Bounce Rate) التلقائي

### 2. **معلومات جغرافية (Geolocation)**
- 🌍 تحديد البلد والمدينة لكل زائر باستخدام IP
- 🗺️ إحصائيات مفصلة حسب البلد
- 🚀 نظام Cache ذكي لتقليل API calls

### 3. **معلومات الجهاز والمتصفح**
- 💻 Desktop / 📱 Mobile / 📲 Tablet
- 🌐 نوع المتصفح (Chrome, Firefox, Safari, Edge, etc.)
- 🖥️ نظام التشغيل (Windows, Mac, Linux, Android, iOS)

### 4. **تحليلات الوقت الفعلي (Real-time)**
- ⚡ عرض الزوار النشطين الآن (Active Visitors)
- 🔄 تحديث تلقائي كل 10 ثواني عبر Server-Sent Events
- 📡 Fallback إلى Polling في حالة عدم دعم SSE

### 5. **لوحة تحكم احترافية**
- 📈 رسوم بيانية تفاعلية لآخر 14 يوم
- 🎯 KPI Cards: الزوار، التفاعلات، التحويلات، معدل الارتداد
- 🌐 جدول الدول مع نسب مئوية
- 📊 Funnel تحويل الزوار
- 🕐 إحصائيات الجلسات (متوسط المدة، الصفحات لكل جلسة)

---

## 🏗️ البنية التقنية

### Database Schema (MongoDB)

#### 1. **AnalyticsSession**
تخزين معلومات كل جلسة زائر:
```typescript
{
  sessionId: string;        // معرّف فريد للجلسة
  userId?: string;          // إذا كان مسجل دخول
  ipAddress: string;
  userAgent: string;
  country?: string;         // من geolocation
  city?: string;
  device: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  os: string;
  language: string;
  referrer?: string;        // من أين جاء الزائر
  utmSource?: string;       // UTM parameters
  utmMedium?: string;
  utmCampaign?: string;
  startedAt: string;
  endedAt?: string;
  duration?: number;        // بالثواني
  pageViews: number;
  hasInteraction: boolean;
  hasConversion: boolean;
  bounced: boolean;         // هل غادر بدون تفاعل
}
```

#### 2. **AnalyticsPageView**
تتبع كل صفحة تم عرضها:
```typescript
{
  sessionId: string;
  pageUrl: string;
  pageTitle: string;
  timestamp: string;
  timeOnPage?: number;      // الوقت المقضي (بالثواني)
}
```

#### 3. **AnalyticsEvent**
تسجيل كل حدث (Event):
```typescript
{
  sessionId: string;
  eventType: 'click' | 'scroll' | 'form_submit' | 'plan_view' | 
             'plan_select' | 'purchase_start' | 'purchase_complete' | 
             'chat_open' | 'custom';
  eventCategory: string;
  eventAction: string;
  eventLabel?: string;
  eventValue?: number;
  pageUrl: string;
  timestamp: string;
  metadata?: any;
}
```

#### 4. **AnalyticsDailySummary**
ملخص يومي (للـ caching):
```typescript
{
  date: string;             // YYYY-MM-DD
  totalVisitors: number;
  totalSessions: number;
  totalPageViews: number;
  uniqueVisitors: number;
  newVisitors: number;
  returningVisitors: number;
  totalInteractions: number;
  totalConversions: number;
  bounceRate: number;       // نسبة مئوية
  avgSessionDuration: number;
  avgPageViewsPerSession: number;
  topPages: Array<{url: string, views: number}>;
  topCountries: Array<{country: string, visitors: number}>;
  deviceBreakdown: {desktop: number, mobile: number, tablet: number};
  browserBreakdown: Array<{browser: string, count: number}>;
  topReferrers: Array<{referrer: string, count: number}>;
  conversionRate: number;
}
```

---

## 🔌 Backend APIs

### Session Management
```
POST /api/analytics/session
```
تسجيل جلسة جديدة. يتم استدعاؤها تلقائياً عند تحميل الموقع.

### Page View Tracking
```
POST /api/analytics/pageview
```
تسجيل عرض صفحة جديدة.

### Event Tracking
```
POST /api/analytics/event
```
تسجيل حدث (نقرة، scroll، إلخ).

### Interaction Tracking
```
POST /api/analytics/interaction
```
تحديد أن الزائر تفاعل مع الموقع.

### Conversion Tracking
```
POST /api/analytics/conversion
```
تسجيل تحويل (شراء، تسجيل، إلخ).

### Session End
```
POST /api/analytics/session/end
```
إنهاء الجلسة (عند إغلاق الصفحة).

---

## 📊 Admin Dashboard APIs

### Daily Summary
```
GET /api/admin/analytics/summary?date=YYYY-MM-DD
```
الحصول على ملخص اليوم المحدد.

### Sessions List
```
GET /api/admin/analytics/sessions?date=YYYY-MM-DD&page=1&limit=50
```
قائمة الجلسات بالتفصيل.

### Real-time Visitors (REST)
```
GET /api/admin/analytics/realtime
```
الحصول على الزوار النشطين الآن.

### Real-time Stream (SSE)
```
GET /api/admin/analytics/realtime/stream?token=xxx
```
Server-Sent Events للتحديثات الحية (كل 10 ثواني).

### Countries Analytics
```
GET /api/admin/analytics/countries?date=YYYY-MM-DD
```
إحصائيات حسب الدول.

### Events List
```
GET /api/admin/analytics/events?date=YYYY-MM-DD&eventType=click
```
قائمة الأحداث المسجلة.

---

## 💻 Frontend Integration

### التهيئة التلقائية

في `App.tsx`:
```typescript
import { Analytics } from './lib/analytics-api';

useEffect(() => {
  Analytics.init();  // تهيئة التتبع التلقائي
}, []);
```

### تتبع الأحداث اليدوي

```typescript
// تتبع نقرة
Analytics.click('button_name', value);

// تتبع مشاهدة خطة
Analytics.planView(planId, planTitle);

// تتبع اختيار خطة
Analytics.planSelect(planId, planTitle, price);

// تتبع بداية عملية الشراء
Analytics.purchaseStart(planId, planTitle, amount);

// تتبع إكمال الشراء
Analytics.purchaseComplete(orderId, amount, planTitle);

// تتبع فتح الدردشة
Analytics.chatOpen();

// تتبع إرسال نموذج
Analytics.formSubmit('formName');

// حدث مخصص
Analytics.custom(category, action, label, value, metadata);
```

### تتبع تغيير الصفحة

```typescript
useEffect(() => {
  Analytics.pageView();
}, [currentPage]);
```

---

## 📱 استخدام لوحة التحكم

### الوصول إلى Analytics Dashboard

1. تسجيل الدخول كـ Admin
2. في لوحة التحكم، اضغط على **"Analytics"** في القائمة الجانبية
3. سترى:
   - **Realtime Badge**: الزوار النشطين الآن (تحديث تلقائي)
   - **KPI Cards**: إحصائيات رئيسية (الزوار، التفاعلات، التحويلات، الارتداد)
   - **14-Day Charts**: رسوم بيانية للأسبوعين الماضيين
   - **Countries List**: الدول مع عدد الزوار
   - **Device Breakdown**: توزيع الأجهزة (Desktop/Mobile/Tablet)
   - **Session Stats**: متوسط المدة، الصفحات لكل جلسة
   - **Visitor Funnel**: مسار تحويل الزوار

### المميزات التفاعلية

- **Date Picker**: اختر أي يوم لرؤية إحصائياته
- **Live Toggle**: تفعيل/إيقاف التحديث التلقائي
- **Refresh Button**: تحديث البيانات يدوياً
- **Tooltips**: مرر الفأرة على الرسوم لرؤية التفاصيل

---

## 🌍 IP Geolocation

### الخدمات المستخدمة

#### 1. **ip-api.com** (الافتراضي - مجاني)
- ✅ مجاني بالكامل للاستخدام غير التجاري
- ⚡ 45 طلب/دقيقة
- 🌐 دقة جيدة
- ❌ HTTP فقط (لكن يعمل من server-side)

#### 2. **ipapi.co** (بديل)
- ✅ 1,000 طلب/يوم مجاناً
- 💎 خيار مدفوع لطلبات أكثر
- 🔒 HTTPS

### Cache System
- ⚡ كل IP يُخزّن لمدة 24 ساعة
- 📉 تقليل API calls بشكل كبير
- 🔄 تنظيف تلقائي للـ cache

---

## 🚀 الأداء والتحسينات

### Client-Side
- ✅ **Lazy Loading**: الـ Analytics لا يؤثر على تحميل الصفحة
- ✅ **Non-blocking**: كل الطلبات asynchronous
- ✅ **Minimal Payload**: بيانات مضغوطة
- ✅ **sendBeacon**: استخدام Beacon API لإرسال البيانات عند إغلاق الصفحة

### Server-Side
- ✅ **MongoDB Indexes**: على sessionId, date, startedAt
- ✅ **Geolocation Cache**: تقليل API calls
- ✅ **SSE Optimization**: تحديثات realtime بدون polling مكثف
- ✅ **Daily Summary Cache**: حساب مرة واحدة، قراءة عدة مرات

---

## 📈 إحصائيات متقدمة

### معدل الارتداد (Bounce Rate)
- يُحسب تلقائياً لكل جلسة
- يُعتبر "ارتداد" إذا:
  - عدد الصفحات المعروضة = 1
  - لا يوجد أي تفاعل (clicks, scrolls, etc.)

### معدل التحويل (Conversion Rate)
- يُحسب كـ: (التحويلات ÷ إجمالي الزوار) × 100
- يتتبع:
  - بداية عملية الشراء
  - إكمال الشراء
  - أي conversion مخصص

### مدة الجلسة
- تُحسب من: `startedAt` إلى `endedAt`
- متوسط المدة يُعرض في Dashboard

---

## 🔐 الأمان والخصوصية

### البيانات المجموعة
- ✅ IP Address (للـ geolocation فقط)
- ✅ User Agent
- ✅ Device Type, Browser, OS
- ✅ URLs و Page Titles
- ❌ لا يتم تخزين معلومات شخصية (PII)

### التوافق مع GDPR
- 🔒 لا cookies tracking
- 🔒 لا third-party scripts
- 🔒 self-hosted analytics
- ⚠️ **ملاحظة**: قد تحتاج لإضافة Privacy Policy حسب بلدك

### Authentication
- 🔐 جميع Admin APIs محمية بـ JWT
- 🔐 SSE endpoint يقبل token في query param

---

## 🛠️ الملفات الرئيسية

### Backend
- `server.ts` - Analytics API endpoints
- `src/lib/models.ts` - Database schemas
- `src/lib/geolocation.ts` - IP geolocation service

### Frontend
- `src/lib/analytics-api.ts` - Client tracking library
- `src/components/AnalyticsDashboard.tsx` - Admin dashboard
- `src/App.tsx` - Integration & initialization

---

## 📝 مثال كامل للاستخدام

### تتبع عملية شراء كاملة

```typescript
// 1. المستخدم يشاهد الخطة
Analytics.planView(plan.id, plan.title);

// 2. المستخدم ينقر على "Subscribe"
Analytics.planSelect(plan.id, plan.title, plan.priceUsdt);

// 3. المستخدم يبدأ عملية الدفع
Analytics.purchaseStart(plan.id, plan.title, plan.priceUsdt);

// 4. المستخدم يكمل الدفع
Analytics.purchaseComplete(orderId, amountPaid, plan.title);
```

كل هذه الخطوات ستظهر في:
- **Events List** في الـ Dashboard
- **Funnel Chart** لرؤية معدل التحويل
- **Session Details** لمعرفة رحلة المستخدم

---

## 🎯 النتائج المتوقعة

بعد تشغيل النظام، ستحصل على:

### بيانات يومية
- ✅ عدد الزوار الفريدين
- ✅ إجمالي الجلسات
- ✅ عدد الصفحات المعروضة
- ✅ معدل الارتداد
- ✅ معدل التحويل

### بيانات جغرافية
- ✅ الدول الأكثر زيارة
- ✅ توزيع المدن
- ✅ خريطة حرارية (يمكن إضافتها لاحقاً)

### بيانات تقنية
- ✅ توزيع الأجهزة (Desktop 60%, Mobile 35%, Tablet 5%)
- ✅ أشهر المتصفحات
- ✅ أنظمة التشغيل

### تحليل السلوك
- ✅ الصفحات الأكثر زيارة
- ✅ مصادر الزيارات (Referrers)
- ✅ Funnel التحويل الكامل

---

## 🔮 تطويرات مستقبلية محتملة

### قصيرة المدى
- [x] ✅ **تنظيف تلقائي كل 24 ساعة** (مكتمل!)
- [ ] تصدير التقارير PDF/Excel
- [ ] Email reports يومية/أسبوعية
- [ ] Custom date ranges (من تاريخ إلى تاريخ)
- [ ] User journey visualization

### متوسطة المدى
- [ ] A/B Testing framework
- [ ] Heatmaps للصفحات
- [ ] Session replay (تسجيل الجلسات)
- [ ] Goal tracking متقدم

### طويلة المدى
- [ ] Machine learning للتنبؤ بالتحويلات
- [ ] Cohort analysis
- [ ] Advanced segmentation
- [ ] Integration مع Google Analytics (للمقارنة)

---

## ✅ الخلاصة

تم إنشاء نظام Analytics **احترافي وكامل ومجاني 100%** يوفر:

✨ **تتبع تلقائي شامل** لكل زائر
📊 **لوحة تحكم تفاعلية** مع رسوم بيانية حية
🌍 **معلومات جغرافية** دقيقة
⚡ **تحديثات فورية** (Real-time)
🔒 **آمن ومتوافق** مع معايير الخصوصية
🚀 **أداء عالي** بدون تأثير على سرعة الموقع
🗑️ **تنظيف تلقائي** كل 24 ساعة عند منتصف الليل

**كل شيء جاهز للاستخدام الآن!** 🎉

---

## 🗑️ التنظيف التلقائي (Auto-Cleanup)

### النظام الجديد المضاف:
✅ **تنظيف أوتوماتيكي كل 24 ساعة عند منتصف الليل (00:00)**
- يحذف جميع بيانات Analytics من قاعدة البيانات
- يبدأ من جديد كل يوم
- خيار بديل: حذف القديم فقط والاحتفاظ بآخر X أيام

### الميزات:
- ⏰ جدولة تلقائية عند بدء السيرفر
- 🎛️ نمطان: Full cleanup أو Keep last N days
- 🖥️ تحكم يدوي من Admin Dashboard
- 📊 عرض حالة قاعدة البيانات (حجم + عدد السجلات)
- 🔔 Logs واضحة في Console

### للمزيد من التفاصيل:
📖 اقرأ [AUTO_CLEANUP_GUIDE.md](./AUTO_CLEANUP_GUIDE.md) للتوثيق الكامل.
