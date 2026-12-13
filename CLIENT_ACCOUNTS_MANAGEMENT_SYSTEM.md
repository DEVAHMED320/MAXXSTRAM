# 🔐 نظام إدارة حسابات العملاء - Client Accounts Management System

## 📋 نظرة عامة | Overview

نظام كامل ومتكامل لإدارة حسابات العملاء من لوحة تحكم الأدمن، يتيح عرض جميع الحسابات، تعليقها، إرجاعها، أو فسخها نهائياً.

**A complete and integrated system for managing client accounts from the admin dashboard, allowing viewing all accounts, suspending, reactivating, or permanently deleting them.**

---

## ✨ الميزات الرئيسية | Key Features

### 1. 📊 عرض شامل للحسابات | Comprehensive Account View
- **جدول تفاعلي** لعرض جميع حسابات العملاء
- **Interactive table** displaying all client accounts
- معلومات كاملة: الاسم، البريد، الهاتف، الحالة، عدد الطلبات، تاريخ التسجيل
- Complete information: name, email, phone, status, order count, registration date

### 2. 📈 إحصائيات فورية | Real-time Statistics
- **إجمالي الحسابات** - Total accounts
- **حسابات نشطة** - Active accounts  
- **حسابات معلقة** - Suspended accounts
- **بانتظار التفعيل** - Pending activation

### 3. 🔍 بحث وفلترة متقدمة | Advanced Search & Filtering
- بحث بالاسم، البريد الإلكتروني، أو رقم الهاتف
- Search by name, email, or phone number
- فلترة حسب الحالة (الكل / نشط / معلق / بانتظار التفعيل)
- Filter by status (All / Active / Suspended / Pending)

### 4. 🛠️ ثلاث عمليات أساسية | Three Core Operations

#### أ) 🔒 تعليق الحساب | Suspend Account
- **الوظيفة**: تعطيل الحساب مؤقتاً مع الاحتفاظ بجميع البيانات
- **Function**: Temporarily disable account while keeping all data
- **التأثير**: 
  - العميل لا يستطيع تسجيل الدخول
  - تظهر له رسالة تطلب منه التواصل مع الدعم عبر تيليغرام
  - جميع الطلبات والبيانات محفوظة

**Effect**:
  - Client cannot log in
  - Suspension notice displayed with Telegram contact link
  - All orders and data preserved

#### ب) ✅ إرجاع الحساب | Reactivate Account
- **الوظيفة**: إلغاء التعليق وإعادة تفعيل الحساب
- **Function**: Remove suspension and reactivate account
- **التأثير**:
  - العميل يستطيع تسجيل الدخول مجدداً
  - الوصول الكامل لجميع المزايا

**Effect**:
  - Client can log in again
  - Full access to all features restored

#### ج) 🗑️ فسخ الحساب | Delete Account (Permanent)
- **الوظيفة**: حذف نهائي للحساب وجميع البيانات المرتبطة
- **Function**: Permanent deletion of account and all related data
- **التأثير**:
  - حذف الحساب نهائياً
  - حذف جميع الطلبات (Orders)
  - حذف محادثات الدعم (Chat threads)
  - حذف الطلبات المعلقة (Pending subscriptions)
  - **لا يمكن التراجع عن هذا الإجراء!**

**Effect**:
  - Permanent account deletion
  - All orders deleted
  - All chat threads deleted
  - All pending subscriptions deleted
  - **This action cannot be undone!**

---

## 🔧 المكونات التقنية | Technical Components

### 1. Backend Endpoints (server.ts)

#### ✅ GET `/api/admin/clients`
احصل على قائمة جميع حسابات العملاء مع التفاصيل
```typescript
Response: {
  clients: Array<{
    id: string;
    name: string;
    email: string;
    phone?: string;
    accountStatus: 'active' | 'suspended' | 'pending_activation';
    hasActiveSubscription: boolean;
    totalOrders: number;
    activeOrders: number;
    createdAt: string;
    activatedAt?: string;
  }>
}
```

#### 🔒 POST `/api/admin/clients/:clientId/suspend`
تعليق حساب عميل
```typescript
Request Body: {
  reason?: string;
}
Response: {
  message: string;
  client: { id, name, email, accountStatus }
}
```

#### ✅ POST `/api/admin/clients/:clientId/reactivate`
إرجاع حساب معلق
```typescript
Response: {
  message: string;
  client: { id, name, email, accountStatus }
}
```

#### 🗑️ DELETE `/api/admin/clients/:clientId`
فسخ حساب نهائياً (حذف كامل)
```typescript
Response: {
  message: string;
  deletedClient: { id, name, email }
}
```

### 2. Frontend Component (AdminAccountsManager.tsx)

**المكون الرئيسي لإدارة الحسابات من لوحة تحكم الأدمن**

#### المزايا:
- ✅ جدول responsive يعمل على جميع الأجهزة
- ✅ دعم كامل للغة العربية (RTL) والإنجليزية (LTR)
- ✅ بحث وفلترة فورية
- ✅ نوافذ تأكيد لجميع العمليات الحساسة
- ✅ عرض تفصيلي لكل حساب مع طلباته
- ✅ تحديث فوري للبيانات بعد كل عملية

### 3. Authentication Middleware (server.ts)

**حماية تلقائية ضد الحسابات المعلقة**

```typescript
// في authenticate() middleware
if (client.accountStatus === 'suspended') {
  res.status(403).json({ 
    error: 'Your account has been suspended. Please contact support.' 
  });
  return;
}
```

### 4. Suspended Account Notice (AuthModal.tsx)

**رسالة خاصة عند محاولة تسجيل الدخول لحساب معلق**

عند رصد error 403، يتم:
- ✅ إخفاء نموذج تسجيل الدخول
- ✅ عرض رسالة تحذير واضحة
- ✅ عرض معلومات الحساب المعلق
- ✅ توفير زر مباشر للتواصل عبر تيليغرام

---

## 🎨 واجهة المستخدم | User Interface

### Admin Dashboard - تبويب "Client Accounts"

```
┌─────────────────────────────────────────────────────────────┐
│  📊 إحصائيات                                                │
│  ┌─────────┬─────────┬─────────┬──────────┐                │
│  │ Total   │ Active  │Suspended│ Pending  │                │
│  │   150   │   142   │    6    │    2     │                │
│  └─────────┴─────────┴─────────┴──────────┘                │
│                                                              │
│  🔍 Search: [____________]  [All][Active][Suspended][🔄]    │
│                                                              │
│  📋 Client List:                                            │
│  ┌────────────────────────────────────────────────────┐    │
│  │ Name        │ Email         │ Status    │ Orders   │    │
│  ├────────────────────────────────────────────────────┤    │
│  │ Ahmed Ali   │ ahmed@e.com   │ 🟢 Active │ 3 / 5    │    │
│  │ Sara Hassan │ sara@e.com    │ 🔴 Susp.  │ 1 / 2    │    │
│  │ ...                                                 │    │
│  └────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### Account Details Modal

```
┌─────────────────────────────────────────┐
│  👤 Ahmed Ali                           │
│     ahmed@example.com                   │
├─────────────────────────────────────────┤
│  📋 Account Information:                │
│  • Status: Active                       │
│  • Phone: +216 12 345 678               │
│  • Created: 2024-01-15                  │
│  • Activated: 2024-01-15                │
│                                         │
│  📦 Orders (3):                         │
│  ┌───────────────────────────────────┐ │
│  │ MovieTop IPTV      [🟢 Active]   │ │
│  │ Price: 10 USDT | Duration: 365d  │ │
│  └───────────────────────────────────┘ │
│                                         │
│  [🔒 Suspend] [🗑️ Delete Permanently] │
└─────────────────────────────────────────┘
```

### Suspended Account Login Screen

```
┌─────────────────────────────────────────┐
│  🛡️ حسابك معلق مؤقتاً                   │
│  Your Account is Suspended              │
├─────────────────────────────────────────┤
│  عزيزي العميل، تم تعليق حسابك من قبل   │
│  الإدارة. لا يمكنك تسجيل الدخول حالياً. │
│                                         │
│  Dear customer, your account has been   │
│  suspended by administration.           │
│                                         │
│  📧 Account: ahmed@example.com          │
│                                         │
│  📞 للاستفسار والمساعدة:                │
│  For Inquiries & Support:               │
│                                         │
│  يرجى التواصل مع فريق الدعم عبر تيليغرام│
│                                         │
│  [💬 تواصل معنا عبر تيليغرام]           │
│                                         │
│  [Close]                                │
└─────────────────────────────────────────┘
```

---

## 🔐 الأمان والصلاحيات | Security & Permissions

### 1. Admin Authentication
- ✅ جميع endpoints تتطلب تسجيل دخول الأدمن
- ✅ All endpoints require admin authentication
- ✅ التحقق من payload.type === 'admin'

### 2. Client Protection
- ✅ middleware يمنع الحسابات المعلقة تلقائياً
- ✅ Middleware automatically blocks suspended accounts
- ✅ رسالة واضحة بدلاً من خطأ غير مفهوم

### 3. Confirmation Dialogs
- ✅ نافذة تأكيد لكل عملية خطيرة
- ✅ Confirmation dialog for every critical operation
- ✅ تحذير خاص للحذف النهائي (لا يمكن التراجع)

---

## 📊 Types & Interfaces

### ClientAccount Interface
```typescript
interface ClientAccount {
  id: string;
  name: string;
  email: string;
  phone?: string;
  accountStatus: 'pending_activation' | 'active' | 'suspended';
  hasActiveSubscription: boolean;
  createdAt: string;
  activatedAt?: string;
  markedForDeletionAt?: string;
  totalOrders?: number;
  activeOrders?: number;
}
```

### AccountFilter Type
```typescript
type AccountFilter = 'all' | 'active' | 'suspended' | 'pending_activation';
```

---

## 🚀 طريقة الاستخدام | Usage Guide

### للأدمن | For Admin:

1. **الدخول إلى لوحة التحكم**
   - تسجيل الدخول كأدمن
   - الذهاب إلى تبويب "Client Accounts" (أيقونة المستخدمين)

2. **عرض الحسابات**
   - رؤية جميع الحسابات مع الإحصائيات
   - استخدام البحث أو الفلاتر لإيجاد حساب معين

3. **تعليق حساب**
   - النقر على "View Details" للحساب المطلوب
   - النقر على "Suspend Account"
   - تأكيد العملية

4. **إرجاع حساب**
   - فتح تفاصيل الحساب المعلق
   - النقر على "Reactivate Account"
   - تأكيد العملية

5. **فسخ حساب نهائياً**
   - فتح تفاصيل الحساب
   - النقر على "Delete Account Permanently"
   - قراءة التحذير بعناية
   - تأكيد الحذف النهائي

### للعميل | For Client:

**إذا تم تعليق حسابك:**

1. ستظهر لك رسالة عند محاولة تسجيل الدخول
2. اضغط على زر "تواصل معنا عبر تيليغرام"
3. تواصل مع فريق الدعم لمعرفة السبب
4. بعد حل المشكلة، سيتم إعادة تفعيل حسابك

---

## 🧪 الاختبار | Testing

### Test Scenarios:

#### ✅ Scenario 1: Suspend Account
```
1. Admin logs in
2. Navigate to "Client Accounts"
3. Select an active account
4. Click "Suspend Account"
5. Confirm action
6. ✓ Account status changes to "Suspended"
7. ✓ Client cannot log in
8. ✓ Suspended notice displayed to client
```

#### ✅ Scenario 2: Reactivate Account
```
1. Admin selects suspended account
2. Click "Reactivate Account"
3. Confirm action
4. ✓ Account status changes to "Active"
5. ✓ Client can log in again
```

#### ✅ Scenario 3: Delete Account
```
1. Admin selects any account
2. Click "Delete Account Permanently"
3. Read warning carefully
4. Confirm deletion
5. ✓ Account removed from list
6. ✓ All orders deleted
7. ✓ All related data deleted
8. ✓ Client cannot log in (account not found)
```

---

## 📝 ملاحظات مهمة | Important Notes

### ⚠️ تحذيرات | Warnings:

1. **الحذف النهائي لا يمكن التراجع عنه**
   - Permanent deletion cannot be undone
   - جميع البيانات ستُحذف للأبد
   - All data will be deleted forever

2. **التعليق يحفظ البيانات**
   - Suspension preserves all data
   - يمكن إرجاع الحساب في أي وقت
   - Account can be reactivated anytime

3. **التواصل مع العملاء**
   - عند التعليق، تأكد من إبلاغ العميل بالسبب
   - When suspending, ensure client is informed of reason
   - رابط تيليغرام ظاهر في رسالة التعليق
   - Telegram link is displayed in suspension notice

---

## 🎯 الخلاصة | Summary

نظام متكامل وجاهز للإنتاج لإدارة حسابات العملاء يوفر:

**A complete production-ready system for client account management providing:**

✅ عرض شامل لجميع الحسابات مع الإحصائيات
✅ بحث وفلترة متقدمة
✅ ثلاث عمليات: تعليق، إرجاع، فسخ
✅ حماية تلقائية للحسابات المعلقة
✅ رسائل واضحة للعملاء
✅ واجهة سهلة الاستخدام
✅ دعم كامل للعربية والإنجليزية
✅ جاهز للإنتاج والاستخدام الفوري

---

## 📂 الملفات المعدلة | Modified Files

1. **server.ts** - Backend endpoints & middleware
2. **src/components/AdminAccountsManager.tsx** - Main management component (NEW)
3. **src/components/AdminDashboard.tsx** - Integration with admin panel
4. **src/components/AuthModal.tsx** - Suspended account notice
5. **src/types.ts** - Type definitions

---

## 🎉 تم بنجاح! | Successfully Completed!

النظام جاهز للاستخدام الفوري في الإنتاج!
**The system is ready for immediate production use!**

تاريخ الإنجاز: 13 ديسمبر 2026
Completion Date: December 13, 2026

---

## 📞 الدعم | Support

للأسئلة أو المساعدة:
For questions or assistance:

- Telegram: [@Maxxstram](https://t.me/Maxxstram)
- Email: support@maxxstram.tv

---

**Made with ❤️ for Maxxstram IPTV Platform**
