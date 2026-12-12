# ميزة تحديث بيانات حساب الأدمن
# Admin Account Update Feature

## 📋 نظرة عامة | Overview

تم إضافة ميزة جديدة تسمح للأدمن بتحديث بيانات حسابه الشخصي من لوحة الإدارة، بما في ذلك:
- تغيير الاسم
- تحديث البريد الإلكتروني
- تغيير كلمة المرور

A new feature has been added allowing admins to update their account information from the admin panel, including:
- Change name
- Update email address
- Change password

---

## 🎯 الوصول للميزة | Accessing the Feature

### من لوحة الإدارة | From Admin Panel:

1. **تسجيل الدخول** إلى لوحة الإدارة
   - Login to the admin panel
   
2. اذهب إلى تبويب **"الإعدادات"** (Settings)
   - Navigate to the **Settings** tab
   
3. ستجد قسم **"إعدادات الحساب"** في أعلى الصفحة
   - You'll find **Account Settings** section at the top of the page

---

## 🔧 كيفية الاستخدام | How to Use

### تحديث الاسم | Update Name:
1. أدخل الاسم الجديد في حقل "اسم الأدمن"
2. أدخل كلمة المرور الحالية (إلزامي)
3. اضغط "تحديث البيانات"

### تحديث البريد الإلكتروني | Update Email:
1. أدخل البريد الإلكتروني الجديد
2. أدخل كلمة المرور الحالية (إلزامي)
3. اضغط "تحديث البيانات"

⚠️ **ملاحظة**: سيتم تسجيل خروجك تلقائياً بعد تغيير البريد الإلكتروني

### تغيير كلمة المرور | Change Password:
1. أدخل كلمة المرور الحالية
2. أدخل كلمة المرور الجديدة (6 أحرف على الأقل)
3. اضغط "تحديث البيانات"

⚠️ **ملاحظة**: سيتم تسجيل خروجك تلقائياً وستحتاج لتسجيل الدخول مجدداً

---

## 🔒 الأمان | Security

- **التحقق من كلمة المرور**: يجب إدخال كلمة المرور الحالية لأي تعديل
  - **Password Verification**: Current password required for any changes

- **التشفير**: كلمات المرور مشفرة باستخدام scrypt
  - **Encryption**: Passwords encrypted using scrypt

- **التحقق من البريد**: يتم التحقق من عدم وجود تكرار للبريد الإلكتروني
  - **Email Validation**: Checks for duplicate email addresses

- **Token جديد**: يتم إصدار token جديد عند تغيير البريد أو كلمة المرور
  - **New Token**: New authentication token issued on email/password change

---

## 🛠️ التفاصيل التقنية | Technical Details

### API Endpoint:
```
PUT /api/auth/update-account
```

### Request Body:
```json
{
  "name": "اسم جديد",
  "email": "new@example.com",
  "currentPassword": "كلمة_المرور_الحالية",
  "newPassword": "كلمة_المرور_الجديدة" // اختياري
}
```

### Response:
```json
{
  "user": {
    "id": "usr-xxx",
    "name": "اسم جديد",
    "email": "new@example.com",
    "role": "admin"
  },
  "token": "new_jwt_token" // فقط عند تغيير البريد أو كلمة المرور
}
```

---

## 📁 الملفات المعدلة | Modified Files

### Backend:
- `server.ts` - إضافة endpoint جديد `/api/auth/update-account`

### Frontend:
- `src/lib/api.ts` - إضافة دالة `updateAccount()`
- `src/components/AdminDashboard.tsx` - إضافة واجهة تحديث الحساب
- `src/locales/ar.json` - ترجمات عربية
- `src/locales/en.json` - ترجمات إنجليزية
- `src/lib/i18nData.ts` - بيانات الترجمة الافتراضية

---

## ✅ الاختبار | Testing

### اختبار تحديث الاسم | Test Name Update:
1. افتح لوحة الإدارة
2. اذهب إلى الإعدادات
3. غير الاسم وأدخل كلمة المرور
4. تأكد من التحديث

### اختبار تحديث البريد | Test Email Update:
1. أدخل بريد إلكتروني جديد
2. أدخل كلمة المرور الحالية
3. تأكد من التحديث وإعادة تسجيل الدخول

### اختبار تغيير كلمة المرور | Test Password Change:
1. أدخل كلمة المرور الحالية
2. أدخل كلمة المرور الجديدة
3. تأكد من تسجيل الخروج
4. سجل الدخول بكلمة المرور الجديدة

---

## 🚨 رسائل الخطأ | Error Messages

| الخطأ | السبب | الحل |
|-------|-------|------|
| "Current password is incorrect" | كلمة المرور الحالية خاطئة | أدخل كلمة المرور الصحيحة |
| "Email address is already in use" | البريد مستخدم من قبل | استخدم بريد إلكتروني آخر |
| "New password must be at least 6 characters" | كلمة المرور قصيرة | أدخل 6 أحرف على الأقل |
| "Please enter a valid email address" | صيغة البريد غير صحيحة | استخدم صيغة بريد صحيحة |

---

## 💡 ملاحظات إضافية | Additional Notes

- يمكن تحديث الاسم فقط دون تغيير البريد أو كلمة المرور
  - You can update just the name without changing email or password

- لتحديث كلمة المرور، اترك حقل "كلمة المرور الجديدة" فارغاً
  - To keep the same password, leave "New Password" field empty

- كلمة المرور الحالية مطلوبة دائماً للأمان
  - Current password always required for security

---

## 📞 الدعم | Support

للمساعدة أو الإبلاغ عن مشاكل، يرجى الاتصال بـ:
- البريد الإلكتروني: support@maxxstram.tv
- تيليغرام: https://t.me/Maxxstram

For help or to report issues, contact:
- Email: support@maxxstram.tv
- Telegram: https://t.me/Maxxstram
