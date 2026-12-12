# نظام الترجمة المحلي - Local Translation System

## نظرة عامة | Overview

تم تحويل المشروع من نظام ترجمة يعتمد على API خارجي (Gemini) إلى نظام ترجمة محلي بالكامل يستخدم **i18next** و **react-i18next**.

The project has been converted from an external API-based translation system (Gemini) to a fully local translation system using **i18next** and **react-i18next**.

---

## المكتبات المستخدمة | Libraries Used

```json
{
  "i18next": "^23.x",
  "react-i18next": "^15.x",
  "i18next-browser-languagedetector": "^8.x"
}
```

---

## اللغات المدعومة حالياً | Currently Supported Languages

1. **English (en)** - الإنجليزية
2. **العربية (ar)** - Arabic
3. **Français (fr)** - French
4. **Español (es)** - Spanish
5. **Italiano (it)** - Italian
6. **Русский (ru)** - Russian

---

## بنية الملفات | File Structure

```
src/
├── i18n.ts                      # إعداد i18next - i18next configuration
├── locales/                     # ملفات الترجمة - Translation files
│   ├── en.json                  # الإنجليزية - English
│   ├── ar.json                  # العربية - Arabic
│   ├── fr.json                  # الفرنسية - French
│   ├── es.json                  # الإسبانية - Spanish
│   ├── it.json                  # الإيطالية - Italian
│   └── ru.json                  # الروسية - Russian
├── lib/
│   └── i18nWrapper.tsx          # Hook للترجمة - Translation hook
└── components/
    └── LanguageSwitcher.tsx     # قائمة اختيار اللغة - Language selector
```

---

## كيفية إضافة لغة جديدة | How to Add a New Language

### الخطوة 1: إنشاء ملف JSON للترجمة
### Step 1: Create Translation JSON File

أنشئ ملف جديد في `src/locales/` باسم كود اللغة (مثل `es.json` للإسبانية):

Create a new file in `src/locales/` with the language code (e.g., `es.json` for Spanish):

```json
{
  "nav": {
    "home": "Inicio",
    "subscriptions": "Planes",
    "payment": "Pago",
    "account": "Iniciar sesión",
    "accountUser": "{{name}}"
  },
  "hero": {
    "title": "Streaming Premium 4K · Planes Anuales de 365 Días",
    "subtitle": "Suscripciones IPTV Ultra-HD...",
    ...
  },
  ...
}
```

**نصيحة:** انسخ محتوى `en.json` وترجم كل القيم (احتفظ بالمفاتيح كما هي).

**Tip:** Copy `en.json` content and translate all values (keep keys unchanged).

---

### الخطوة 2: تسجيل اللغة في i18next
### Step 2: Register Language in i18next

عدّل ملف `src/i18n.ts`:

Edit `src/i18n.ts`:

```typescript
import es from './locales/es.json'; // أضف هذا السطر

i18n.init({
  resources: {
    en: { translation: en },
    ar: { translation: ar },
    fr: { translation: fr },
    es: { translation: es }, // أضف اللغة الجديدة
    it: { translation: it },
    ru: { translation: ru },
  },
  ...
});
```

---

### الخطوة 3: إضافة اللغة لقائمة الاختيار
### Step 3: Add Language to Selector

عدّل ملف `src/lib/i18nWrapper.tsx`:

Edit `src/lib/i18nWrapper.tsx`:

```typescript
const AVAILABLE_LANGUAGES: WorldLanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', rtl: false },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true },
  { code: 'fr', name: 'French', nativeName: 'Français', rtl: false },
  { code: 'es', name: 'Spanish', nativeName: 'Español', rtl: false },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', rtl: false },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', rtl: false },
  { code: 'de', name: 'German', nativeName: 'Deutsch', rtl: false }, // أضف هنا
];
```

وعدّل دالة `changeLanguage`:

And update the `changeLanguage` function:

```typescript
changeLanguage: async (code: string) => {
  let targetLang = 'en';
  if (code.startsWith('ar')) targetLang = 'ar';
  else if (code.startsWith('fr')) targetLang = 'fr';
  else if (code.startsWith('es')) targetLang = 'es';
  else if (code.startsWith('it')) targetLang = 'it';
  else if (code.startsWith('ru')) targetLang = 'ru';
  else if (code.startsWith('de')) targetLang = 'de'; // أضف هنا
  
  await i18n.changeLanguage(targetLang);
  document.documentElement.lang = targetLang;
  document.documentElement.dir = targetLang === 'ar' ? 'rtl' : 'ltr';
},
```

---

## الاستخدام في Components | Usage in Components

```typescript
import { useI18n } from '../lib/i18nWrapper';

function MyComponent() {
  const { t, lang, changeLanguage } = useI18n();
  
  return (
    <div>
      <h1>{t('hero.title')}</h1>
      <p>{t('plan.channels', { count: 18500 })}</p>
      <button onClick={() => changeLanguage('ar')}>العربية</button>
    </div>
  );
}
```

---

## متغيرات الترجمة | Translation Variables

استخدم `{{variableName}}` في ملفات JSON:

Use `{{variableName}}` in JSON files:

```json
{
  "greeting": "Welcome, {{name}}",
  "total": "Total: ${{price}} USDT"
}
```

وفي الكود:

And in code:

```typescript
t('greeting', { name: 'Ahmed' })  // "Welcome, Ahmed"
t('total', { price: 50 })         // "Total: $50 USDT"
```

---

## اللغات من اليمين لليسار (RTL) | Right-to-Left Languages

للغات مثل العربية، العبرية، الفارسية:

For languages like Arabic, Hebrew, Persian:

```typescript
{ code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true }
{ code: 'he', name: 'Hebrew', nativeName: 'עברית', rtl: true }
{ code: 'fa', name: 'Persian', nativeName: 'فارسی', rtl: true }
```

النظام يغير اتجاه الصفحة تلقائياً:

The system automatically changes page direction:

```typescript
document.documentElement.dir = targetLang === 'ar' ? 'rtl' : 'ltr';
```

---

## الكشف التلقائي عن اللغة | Auto Language Detection

النظام يكتشف لغة المتصفح تلقائياً عند الزيارة الأولى:

The system auto-detects browser language on first visit:

```typescript
detection: {
  order: ['localStorage', 'navigator'],
  caches: ['localStorage'],
  lookupLocalStorage: 'maxxstram_lang',
}
```

---

## إزالة API القديم | Removing Old API

تم إزالة:
- ❌ `/api/translate` endpoint
- ❌ Gemini API calls
- ❌ `GEMINI_API_KEY` environment variable
- ❌ `src/lib/i18n.tsx` (النظام القديم)

تم الاستبدال بـ:
- ✅ ملفات JSON محلية في `src/locales/`
- ✅ `i18next` للترجمة المحلية
- ✅ `src/lib/i18nWrapper.tsx` (النظام الجديد)

---

## المزايا | Advantages

✅ **لا يحتاج إنترنت** - No internet required  
✅ **سرعة فورية** - Instant performance  
✅ **لا تكلفة API** - No API costs  
✅ **سهولة الصيانة** - Easy maintenance  
✅ **تحكم كامل** - Full control  
✅ **خصوصية أفضل** - Better privacy  

---

## أدوات مساعدة | Helpful Tools

### مواقع للترجمة:
### Translation websites:

- [Google Translate](https://translate.google.com/)
- [DeepL](https://www.deepl.com/)
- [Microsoft Translator](https://www.bing.com/translator)

### مكتبات للترجمة الجماعية:
### Bulk translation libraries:

```bash
npm install -g i18next-parser  # استخراج المفاتيح - Extract keys
```

---

## الدعم الفني | Support

للمشاكل أو الأسئلة:
For issues or questions:

- [i18next Documentation](https://www.i18next.com/)
- [react-i18next Documentation](https://react.i18next.com/)

---

**تم التحويل بنجاح من API إلى نظام محلي 100% 🎉**

**Successfully converted from API to 100% local system 🎉**
