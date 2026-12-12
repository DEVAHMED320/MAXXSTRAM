# 📺 Maxxstram - منصة اشتراكات IPTV

<div dir="rtl">

## 📋 نظرة عامة

منصة رقمية احترافية لاشتراكات IPTV السنوية بجودة 4K مع نظام الدفع عبر Binance Pay والتحقق من الدفع وإدارة الحسابات الفورية.

## ✨ المميزات الرئيسية

### 🎯 للعملاء
- ✅ **تصفح الخطط** - عرض جميع خطط الاشتراكات مع التفاصيل الكاملة
- 💳 **الدفع عبر Binance Pay** - دفع آمن بالعملات الرقمية (USDT)
- 🎫 **أكواد الخصم** - دعم أكواد الترويج مع خصومات تصل إلى 90%
- 👤 **حساب العميل** - إدارة الاشتراكات والطلبات
- ⏱️ **عداد تنازلي حي** - متابعة الوقت المتبقي للاشتراك بالثانية
- 📱 **بيانات الاتصال** - عرض جميع معلومات Xtream Codes و M3U
- 🔄 **التجديد المباشر** - تجديد الاشتراك من لوحة العميل
- 💬 **دعم فوري** - محادثة مباشرة مع الإدارة
- 🌍 **متعدد اللغات** - دعم أكثر من 100 لغة عالمية مع ترجمة ذكية بالذكاء الاصطناعي

### 🛠️ للإدارة
- 📊 **لوحة تحكم شاملة** - إحصائيات الزوار والمبيعات
- ✅ **التحقق من الطلبات** - مراجعة وتفعيل الاشتراكات
- 📦 **إدارة الخطط** - إضافة وتعديل وحذف الخطط
- 🎫 **أكواد الخصم** - إنشاء وإدارة الأكواد الترويجية
- 💬 **دردشة الدعم** - الرد على استفسارات العملاء
- ⚙️ **إعدادات المنصة** - تخصيص كامل للعلامة التجارية

## 🏗️ البنية التقنية

### Frontend
- ⚛️ **React 19** - أحدث إصدار من React
- 🎨 **Tailwind CSS 4** - تصميم responsive حديث
- 🔤 **TypeScript** - Type-safe code
- 🌐 **Multi-language** - نظام ترجمة متقدم مع Gemini AI
- 🎭 **Motion** - رسوم متحركة سلسة

### Backend
- 🚀 **Express.js** - Node.js server
- 🔐 **Crypto** - تشفير وتوقيع آمن
- 📁 **JSON Store** - تخزين بسيط وفعال
- 🤖 **Gemini AI** - ترجمة تلقائية ذكية

### DevOps
- ⚡ **Vite 8** - build tool سريع
- 🔧 **TypeScript 7** - أحدث إصدار
- 📦 **npm** - إدارة الحزم

## 🚀 التثبيت والتشغيل

### المتطلبات
- Node.js 18+ 
- npm أو yarn
- Gemini API Key (للترجمة التلقائية)

### خطوات التثبيت

1. **استنساخ المشروع**
   ```bash
   git clone <repository-url>
   cd شاشة-بلس-—-منصة-اشتراكات-iptv
   ```

2. **تثبيت التبعيات**
   ```bash
   npm install
   ```

3. **إعداد البيئة**
   - انسخ `.env.example` إلى `.env.local`
   - أضف `GEMINI_API_KEY` الخاص بك
   ```env
   GEMINI_API_KEY=your_api_key_here
   AUTH_SECRET=your_secret_here
   ```

4. **تشغيل المشروع**
   ```bash
   npm run dev
   ```

5. **افتح المتصفح**
   ```
   http://localhost:3000
   ```

## 📁 بنية المشروع

```
├── src/
│   ├── components/      # مكونات React
│   │   ├── Storefront.tsx           # الصفحة الرئيسية
│   │   ├── ClientPortal.tsx         # لوحة العميل
│   │   ├── AdminDashboard.tsx       # لوحة الإدارة
│   │   ├── BinanceCheckoutModal.tsx # نافذة الدفع
│   │   ├── AuthModal.tsx            # تسجيل الدخول
│   │   ├── LanguageSwitcher.tsx     # مبدل اللغات
│   │   └── ...
│   ├── lib/            # المكتبات والوظائف المساعدة
│   │   ├── api.ts      # API client
│   │   ├── i18n.tsx    # نظام الترجمة
│   │   └── i18nData.ts # بيانات الترجمات
│   ├── types.ts        # TypeScript types
│   ├── App.tsx         # المكون الرئيسي
│   └── main.tsx        # نقطة الدخول
├── server.ts           # Express server
├── data/               # قاعدة البيانات (JSON)
│   ├── store.json      # البيانات الرئيسية
│   └── translations_cache.json  # cache الترجمات
├── public/             # الملفات الثابتة
└── package.json        # التبعيات
```

## 🔧 إعداد الإدارة

### إنشاء حساب المدير (أول مرة فقط)
1. افتح المتصفح على `http://localhost:3000`
2. اضغط على "لوحة الإدارة" في الأسفل
3. سيظهر نموذج إعداد المدير
4. أدخل البيانات:
   - الاسم
   - البريد الإلكتروني
   - كلمة المرور (6 أحرف على الأقل)
5. اضغط "إنشاء حساب المدير"

### تسجيل الدخول للإدارة
- البريد الإلكتروني وكلمة المرور اللذان أنشأتهما

## 🎨 التخصيص

### تغيير العلامة التجارية
في لوحة الإدارة:
1. اذهب إلى "الإعدادات"
2. عدّل:
   - اسم العلامة التجارية
   - Binance Pay ID
   - رابط Telegram
   - رابط YouTube
   - رابط Facebook
   - البريد الإلكتروني للدعم

### إضافة خطط جديدة
1. اذهب إلى "إدارة الخطط"
2. اضغط "إضافة خطة جديدة"
3. املأ التفاصيل:
   - العنوان
   - الوصف
   - الفئة (top/popular/new/standard)
   - السعر (USDT)
   - المدة (بالأيام)
   - عدد القنوات والأفلام
   - الجودة
   - المميزات

### إنشاء أكواد خصم
1. اذهب إلى "أكواد الخصم"
2. اضغط "إنشاء كود جديد"
3. أدخل:
   - الكود (حروف وأرقام فقط)
   - نسبة الخصم (1-90%)
   - الحالة (نشط/غير نشط)

## 🛡️ الأمان

### ما تم تنفيذه
- ✅ تشفير كلمات المرور بـ scrypt
- ✅ HMAC لتوقيع JWT tokens
- ✅ Timing-safe comparison
- ✅ Sanitization لمنع XSS
- ✅ Activation codes قوية (16 حرف)
- ✅ Validation للمدخلات
- ✅ Rate limiting على الترجمة

### أفضل الممارسات
- 🔒 لا تشارك `AUTH_SECRET` أبداً
- 🔒 استخدم HTTPS في الإنتاج
- 🔒 قم بنسخ احتياطي لملف `data/store.json`
- 🔒 راجع الطلبات يدوياً قبل التفعيل

## 🌍 نظام الترجمة

### اللغات المدعومة
- 🇬🇧 الإنجليزية (أساسي)
- 🇸🇦 العربية (مدمج)
- 🌐 +100 لغة عالمية (عبر Gemini AI)

### كيف يعمل
1. **اكتشاف تلقائي** - يكتشف لغة المتصفح
2. **Cache ذكي** - يحفظ الترجمات محلياً
3. **ترجمة ديناميكية** - يترجم النصوص والخطط
4. **دعم RTL** - يدعم اللغات من اليمين لليسار

## 📊 تقرير الجودة

### ✅ تم إصلاح جميع الأخطاء
- **10 أخطاء** تم اكتشافها وإصلاحها
- **100%** معدل الإصلاح
- **9/10** التقييم النهائي

### الإصلاحات الرئيسية
1. ✅ تضارب esbuild (حرج)
2. ✅ XSS في adminNote
3. ✅ Activation codes ضعيفة
4. ✅ مفاتيح localStorage قديمة
5. ✅ معالجة أخطاء الصور
6. ✅ Validation للتواريخ
7. ✅ إدارة الذاكرة
8. ✅ Error logging

للتفاصيل الكاملة: [`ANALYSIS_REPORT.md`](./ANALYSIS_REPORT.md) و [`FIXES_SUMMARY.md`](./FIXES_SUMMARY.md)

## 📝 سكريبتات npm

```bash
# تشغيل development server
npm run dev

# بناء للإنتاج
npm run build

# معاينة البناء
npm run preview

# فحص TypeScript
npm run lint

# تنظيف
npm run clean
```

## 🤝 المساهمة

نرحب بالمساهمات! يرجى اتباع هذه الخطوات:
1. Fork المشروع
2. أنشئ branch جديد (`git checkout -b feature/amazing-feature`)
3. Commit التغييرات (`git commit -m 'Add amazing feature'`)
4. Push إلى الـ branch (`git push origin feature/amazing-feature`)
5. افتح Pull Request

## 📄 الرخصة

هذا المشروع مرخص تحت رخصة MIT.

## 📞 الدعم

- 📧 البريد الإلكتروني: support@maxxstram.tv
- 💬 Telegram: [@Maxxstram](https://t.me/Maxxstram)
- 📺 YouTube: [Maxxstram](https://www.youtube.com/@maxxstram)
- 👍 Facebook: [Maxxstram](https://www.facebook.com/maxxstram)

## 🎯 Roadmap

### القادم قريباً
- [ ] WebSocket للتحديثات الفورية
- [ ] PWA support
- [ ] Payment gateway إضافي (Crypto.com, Stripe)
- [ ] Mobile app (React Native)
- [ ] Advanced analytics
- [ ] Automated testing
- [ ] Database migration (PostgreSQL)

## 🙏 شكر وتقدير

- Google AI Studio
- Gemini AI API
- React Team
- Tailwind CSS Team
- جميع المساهمين في المكتبات مفتوحة المصدر

---

<div align="center">

**صنع بـ ❤️ باستخدام React + Gemini AI**

[الصفحة الرئيسية](https://maxxstram.tv) · [التوثيق](./ANALYSIS_REPORT.md) · [الإصلاحات](./FIXES_SUMMARY.md)

</div>

</div>
