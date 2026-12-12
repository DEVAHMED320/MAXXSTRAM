# وصول العملاء لحساباتهم
# Client Account Access

## 📋 نظرة عامة | Overview

تم إعادة تصميم طريقة وصول العملاء لحساباتهم لتكون أكثر وضوحاً وسهولة:

The client account access has been redesigned for better clarity and ease of use:

---

## 🎯 التغييرات | Changes

### ❌ تم الإزالة | Removed:
- **زر "الحساب" من الفوتر** - لم يعد موجوداً في أسفل الصفحة
  - **"Account" button from footer** - No longer in the bottom of the page
  
- **زر "الحساب" من الهيدر** - لم يعد في أعلى الصفحة
  - **"Account" button from header** - No longer at the top

### ✅ تم الإضافة | Added:
- **زر "حسابي" في البار الجانبي** - يظهر فقط للعملاء المسجلين
  - **"My Account" button in sidebar** - Shows only for registered customers
  
- **زر يظهر تلقائياً** - عندما يقوم العميل بالشراء وإنشاء حساب
  - **Auto-appears** - When customer makes a purchase and account is created

---

## 👤 لمن يظهر الزر؟ | Who Sees the Button?

### ✅ العملاء (Customers):
- ✅ يظهر زر "حسابي" في البار الجانبي الأيمن/الأيسر
- ✅ يمكنهم الوصول لطلباتهم واشتراكاتهم
- ✅ Shows "My Account" button in right/left sidebar
- ✅ Can access their orders and subscriptions

### ❌ الزوار (Visitors):
- ❌ لا يظهر الزر للزوار غير المسجلين
- ❌ يجب الشراء أولاً لإنشاء حساب
- ❌ Button hidden for non-registered visitors
- ❌ Must make a purchase first to create account

### 🔒 الأدمن (Admins):
- ❌ لا يظهر زر "حسابي" للأدمن
- ✅ يستخدم زر "الإدارة" من الفوتر بدلاً منه
- ❌ "My Account" button doesn't show for admins
- ✅ Uses "Admin" button from footer instead

---

## 📍 موقع الزر | Button Location

```
┌─────────────────────────────┐
│         الصفحة              │
│         Page                │
│                             │
│                             │
│                             │
│                             │
│                      ┌────┐ │
│                      │حسابي│ │ ← البار الجانبي
│                      │My  │ │   Sidebar
│                      │Acc │ │
│                      └────┘ │
│                      ┌────┐ │
│                      │📱  │ │ ← تيليجرام
│                      │Tele│ │   Telegram
│                      └────┘ │
└─────────────────────────────┘
```

---

## 🎨 التصميم | Design

### الألوان | Colors:
- **زر الحساب**: أزرق (`bg-blue-600`)
  - **Account button**: Blue
  
- **زر تيليجرام**: سماوي (`bg-sky-600`)
  - **Telegram button**: Sky blue

### الأيقونات | Icons:
- **حسابي**: 👤 أيقونة مستخدم (`User`)
- **تيليجرام**: 📨 أيقونة إرسال (`Send`)

### الموقع | Position:
- **RTL (العربية)**: يسار الشاشة
  - **RTL (Arabic)**: Left side
  
- **LTR (إنجليزي)**: يمين الشاشة
  - **LTR (English)**: Right side

---

## 🔄 كيفية الوصول | How to Access

### للعميل الجديد | For New Customer:

1. **شراء باقة** من الصفحة الرئيسية
   - Purchase a plan from homepage

2. **إنشاء حساب** أثناء عملية الدفع
   - Create account during checkout

3. **تأكيد الطلب** من الأدمن
   - Admin confirms the order

4. **تسجيل الدخول** بالبريد وكلمة المرور
   - Login with email and password

5. **يظهر زر "حسابي"** تلقائياً في البار الجانبي
   - "My Account" button appears in sidebar

### للعميل الحالي | For Existing Customer:

1. **تسجيل الدخول** من صفحة الموقع
   - Login from website

2. **يظهر زر "حسابي"** في البار الجانبي
   - "My Account" button shows in sidebar

3. **انقر على الزر** للوصول إلى لوحة التحكم
   - Click button to access dashboard

---

## 📱 ما يمكن للعميل فعله؟ | What Can Customers Do?

من لوحة تحكم العميل (Client Portal):

✅ **عرض الاشتراكات النشطة**
- رؤية جميع الاشتراكات الفعالة
- معلومات الحسابات (يوزر، باسورد، رابط)

✅ **تجديد الاشتراكات**
- تجديد الباقات المنتهية
- الدفع مباشرة من الحساب

✅ **إدارة الطلبات**
- عرض سجل الطلبات
- تتبع حالة الطلبات (قيد الانتظار/مؤكد)

✅ **الدردشة مع الدعم**
- فتح محادثة مع فريق الدعم
- استقبال الردود

---

## 🛠️ التفاصيل التقنية | Technical Details

### الملفات المعدلة | Modified Files:

1. **`FloatingSupportBar.tsx`**
   - إضافة زر "حسابي" للعملاء
   - إضافة props: `user`, `onOpenAccount`
   - شرط العرض: `user.role === 'customer'`

2. **`App.tsx`**
   - تمرير `user` و `onOpenAccount` للبار
   - فتح `ClientPortal` عند النقر

3. **`Storefront.tsx`**
   - إزالة زر "الحساب" من الهيدر
   - إزالة زر "الحساب" من الفوتر
   - إبقاء زر "الإدارة" فقط

---

## 🎯 الفوائد | Benefits

### للمستخدم | For User:
✅ **أكثر وضوحاً** - الزر يظهر فقط عند الحاجة
✅ **سهل الوصول** - متاح من أي مكان في الصفحة
✅ **تصميم نظيف** - لا ازدحام في الهيدر والفوتر

### للأدمن | For Admin:
✅ **فصل واضح** - الأدمن له زر مخصص
✅ **لا تشويش** - العملاء لا يرون زر الإدارة بالخطأ

### للموقع | For Website:
✅ **تجربة أفضل** - UX محسّن
✅ **تقليل الارتباك** - كل مستخدم يرى ما يخصه فقط

---

## 📊 المقارنة | Comparison

| الميزة | قبل | بعد |
|--------|-----|-----|
| **موقع زر الحساب** | هيدر + فوتر | بار جانبي فقط |
| **العرض** | للجميع | للعملاء فقط |
| **زر الأدمن** | مخفي | واضح في الفوتر |
| **التصميم** | مزدحم | نظيف ومرتب |

---

## 🔍 الاختبار | Testing

### اختبار كعميل | Test as Customer:
1. ✅ شراء باقة وإنشاء حساب
2. ✅ تسجيل الدخول
3. ✅ تحقق من ظهور زر "حسابي" في البار
4. ✅ انقر وتأكد من فتح لوحة العميل

### اختبار كزائر | Test as Visitor:
1. ✅ افتح الموقع دون تسجيل دخول
2. ✅ تحقق من عدم ظهور زر "حسابي"
3. ✅ فقط زر تيليجرام يجب أن يظهر

### اختبار كأدمن | Test as Admin:
1. ✅ سجل دخول كأدمن
2. ✅ تحقق من عدم ظهور زر "حسابي"
3. ✅ استخدم زر "الإدارة" من الفوتر

---

## 💡 ملاحظات | Notes

- الزر يظهر **تلقائياً** عند تسجيل الدخول كعميل
- الزر يختفي **تلقائياً** عند تسجيل الخروج
- الزر **لا يظهر أبداً** للأدمن أو الزوار
- التصميم **متجاوب** - يعمل على جميع الأجهزة
- الموقع **يتغير تلقائياً** حسب اللغة (RTL/LTR)

---

## 📞 الدعم | Support

للمساعدة أو الإبلاغ عن مشاكل:
- 📧 البريد: support@maxxstram.tv
- 📱 تيليجرام: https://t.me/Maxxstram

For help or to report issues:
- 📧 Email: support@maxxstram.tv
- 📱 Telegram: https://t.me/Maxxstram
