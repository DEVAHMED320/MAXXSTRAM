# نظام حسابات العملاء والإدارة - التوثيق الكامل

## 📋 نظرة عامة

تم بناء نظام حسابات متكامل ومنفصل للعملاء (Clients) والمديرين (Admins) مع نظام حذف تلقائي للحسابات غير النشطة.

---

## 🏗️ البنية المعمارية

### 1. MongoDB Models الجديدة

تم إضافة 3 models جديدة في `src/lib/models.ts`:

#### **ClientAccount**
```typescript
{
  id: string;
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  passwordSalt: string;
  accountStatus: 'pending_activation' | 'active' | 'suspended';
  hasActiveSubscription: boolean;
  lastSubscriptionCheck: string;
  createdAt: string;
  activatedAt?: string;
  markedForDeletionAt?: string; // متى تم وضع علامة للحذف
}
```

#### **PendingSubscription**
```typescript
{
  id: string;
  clientAccountId: string;
  orderNumber: string;
  planId: string;
  planTitle: string;
  priceUsdt: number;
  durationDays: number;
  paymentProofUrl: string; // صورة إثبات الدفع (Data URL)
  binanceTxId?: string;
  customerNote?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string; // Admin ID
}
```

#### **AdminAccount**
```typescript
{
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  permissions: string[];
  createdAt: string;
  lastLoginAt?: string;
}
```

---

## 🔐 نظام المصادقة (Authentication)

تم إنشاء ملف `src/lib/client-auth.ts` يحتوي على:

### JWT Tokens المنفصلة

```typescript
// Client Token
{
  clientId: string;
  type: 'client';
  exp: number;
}

// Admin Token
{
  adminId: string;
  type: 'admin';
  exp: number;
}
```

### الوظائف الرئيسية

- `hashPassword()` - تشفير كلمة المرور
- `verifyPassword()` - التحقق من كلمة المرور
- `signClientToken()` - إنشاء token للعميل (صالح 14 يوم)
- `signAdminToken()` - إنشاء token للأدمن (صالح 7 أيام)
- `verifyToken()` - التحقق من صحة أي token
- `requireClientAuth()` - Middleware للعملاء فقط
- `requireAdminAuth()` - Middleware للأدمن فقط

---

## 🌐 API Endpoints

### 👤 Client Endpoints

#### 1. تسجيل حساب جديد
```http
POST /api/client/register
Content-Type: application/json

{
  "name": "أحمد محمد",
  "email": "ahmed@example.com",
  "phone": "+216 12345678", // اختياري
  "password": "mypassword123"
}

Response:
{
  "account": { ... },
  "token": "eyJhbGc...",
  "message": "Account created successfully!"
}
```

#### 2. تسجيل الدخول
```http
POST /api/client/login
Content-Type: application/json

{
  "email": "ahmed@example.com",
  "password": "mypassword123"
}

Response:
{
  "account": { ... },
  "token": "eyJhbGc..."
}
```

#### 3. معلومات الحساب
```http
GET /api/client/me
Authorization: Bearer {token}

Response:
{
  "account": {
    "id": "client-xxx",
    "name": "أحمد محمد",
    "email": "ahmed@example.com",
    "accountStatus": "pending_activation",
    "hasActiveSubscription": false,
    "createdAt": "2024-01-15T..."
  }
}
```

#### 4. طلب اشتراك مع رفع صورة الدفع
```http
POST /api/client/subscription/request
Authorization: Bearer {token}
Content-Type: application/json

{
  "planId": "plan-top-shark",
  "paymentProofUrl": "data:image/jpeg;base64,/9j/4AAQSkZJRg...",
  "binanceTxId": "492647840", // اختياري
  "customerNote": "تم الدفع عبر Binance Pay" // اختياري
}

Response:
{
  "subscription": {
    "id": "pending-xxx",
    "orderNumber": "SH-ABC123",
    "planTitle": "Shark Ultra 4K",
    "priceUsdt": 20,
    "status": "pending",
    "createdAt": "..."
  },
  "message": "Subscription request submitted successfully!"
}
```

#### 5. قائمة الاشتراكات
```http
GET /api/client/subscriptions
Authorization: Bearer {token}

Response:
{
  "pending": [
    {
      "id": "pending-xxx",
      "orderNumber": "SH-ABC123",
      "planTitle": "Shark Ultra 4K",
      "status": "pending",
      "createdAt": "..."
    }
  ],
  "active": [
    {
      "id": "order-xxx",
      "planTitle": "Shark Ultra 4K",
      "status": "active",
      "activatedAt": "...",
      "expiresAt": "...",
      "credentials": { ... }
    }
  ]
}
```

---

### 🔧 Admin Endpoints

#### 1. إنشاء حساب أدمن (أول مرة فقط)
```http
POST /api/admin/setup
Content-Type: application/json

{
  "name": "Admin",
  "email": "admin@maxxstram.tv",
  "password": "admin123456"
}

Response:
{
  "admin": { ... },
  "token": "eyJhbGc...",
  "message": "Admin account created successfully!"
}
```

#### 2. تسجيل دخول الأدمن
```http
POST /api/admin/login
Content-Type: application/json

{
  "email": "admin@maxxstram.tv",
  "password": "admin123456"
}

Response:
{
  "admin": { ... },
  "token": "eyJhbGc..."
}
```

#### 3. معلومات حساب الأدمن
```http
GET /api/admin/me
Authorization: Bearer {token}

Response:
{
  "admin": {
    "id": "admin-xxx",
    "name": "Admin",
    "email": "admin@maxxstram.tv",
    "permissions": ["all"],
    "createdAt": "...",
    "lastLoginAt": "..."
  }
}
```

#### 4. قائمة الطلبات المعلقة
```http
GET /api/admin/subscriptions/pending
Authorization: Bearer {token}

Response:
{
  "requests": [
    {
      "id": "pending-xxx",
      "orderNumber": "SH-ABC123",
      "clientName": "أحمد محمد",
      "clientEmail": "ahmed@example.com",
      "planTitle": "Shark Ultra 4K",
      "priceUsdt": 20,
      "durationDays": 365,
      "paymentProofUrl": "data:image/jpeg;base64,...",
      "binanceTxId": "492647840",
      "customerNote": "تم الدفع...",
      "createdAt": "..."
    }
  ]
}
```

#### 5. الموافقة على طلب اشتراك
```http
POST /api/admin/subscriptions/{id}/approve
Authorization: Bearer {token}
Content-Type: application/json

{
  "adminNote": "تم التحقق من الدفع",
  "credentials": {
    "username": "user123",
    "password": "pass456",
    "serverUrl": "http://server.com:8080",
    "macAddress": "00:1A:2B:3C:4D:5E"
  }
}

Response:
{
  "message": "Subscription approved successfully!",
  "order": {
    "id": "order-xxx",
    "status": "active",
    "activatedAt": "...",
    "expiresAt": "..."
  }
}
```

#### 6. رفض طلب اشتراك
```http
POST /api/admin/subscriptions/{id}/reject
Authorization: Bearer {token}
Content-Type: application/json

{
  "adminNote": "صورة الدفع غير واضحة"
}

Response:
{
  "message": "Subscription request rejected."
}
```

#### 7. قائمة جميع العملاء
```http
GET /api/admin/clients
Authorization: Bearer {token}

Response:
{
  "clients": [
    {
      "id": "client-xxx",
      "name": "أحمد محمد",
      "email": "ahmed@example.com",
      "accountStatus": "active",
      "hasActiveSubscription": true,
      "createdAt": "...",
      "activatedAt": "...",
      "markedForDeletionAt": null
    }
  ]
}
```

#### 8. حالة نظام الحذف التلقائي
```http
GET /api/admin/cleanup/status
Authorization: Bearer {token}

Response:
{
  "totalAccounts": 150,
  "activeAccounts": 120,
  "markedForDeletion": 5,
  "pendingActivation": 25,
  "nextCleanupAt": "2024-01-16T00:00:00.000Z"
}
```

#### 9. تشغيل الحذف التلقائي يدوياً
```http
POST /api/admin/cleanup/run
Authorization: Bearer {token}

Response:
{
  "message": "Manual cleanup completed",
  "result": {
    "checked": 150,
    "markedForDeletion": 3,
    "deleted": 2,
    "errors": []
  }
}
```

---

## 🗑️ نظام الحذف التلقائي

تم إنشاء ملف `src/lib/account-cleanup.ts`

### القواعد

1. **حساب بدون اشتراك نشط:**
   - إذا مر 7 أيام منذ إنشاء الحساب ولم يتم شراء أي اشتراك
   - يتم وضع علامة `markedForDeletionAt`

2. **حساب موضوع عليه علامة:**
   - إذا مر 7 أيام إضافية ولم يتم التفعيل
   - يتم حذف الحساب نهائياً مع كل بياناته

3. **حساب مع طلب معلق:**
   - إذا كان هناك طلب اشتراك قيد الانتظار
   - يُمهل 7 أيام إضافية قبل الحذف

4. **حساب حصل على اشتراك:**
   - إذا تم تفعيل اشتراك أثناء فترة الإمهال
   - يتم إلغاء علامة الحذف تلقائياً

### التشغيل التلقائي

- **الجدولة:** كل 24 ساعة عند منتصف الليل
- **التشغيل:** تلقائي عند بدء السيرفر
- **السجلات:** كل عملية مسجلة في console

### ما يتم حذفه

عند حذف حساب، يتم حذف **من MongoDB ومن store.json**:

#### من MongoDB:
- ✅ الحساب نفسه من `ClientAccount`
- ✅ جميع الطلبات من `Order`
- ✅ جميع الطلبات المعلقة من `PendingSubscription`

#### من store.json (قاعدة البيانات المحلية):
- ✅ الحساب من `users[]` (إذا كان موجوداً)
- ✅ جميع الطلبات من `orders[]`
- ✅ جميع المحادثات من `chats[]`

**الحذف النهائي والكامل من كل مكان! لا يمكن استرجاع البيانات بعد الحذف.** ⚠️

---

## 🔄 سير العمل (Workflow)

### للعميل:

1. **التسجيل**
   ```
   العميل → يسجل حساب جديد
   النظام → ينشئ ClientAccount (status: pending_activation)
   العميل → يحصل على token للدخول
   ```

2. **طلب اشتراك**
   ```
   العميل → يختار خطة
   العميل → يدفع عبر Binance Pay
   العميل → يرفع صورة إثبات الدفع
   النظام → ينشئ PendingSubscription (status: pending)
   ```

3. **انتظار الموافقة**
   ```
   العميل → ينتظر مراجعة الأدمن
   الأدمن → يشاهد صورة الدفع
   الأدمن → يوافق أو يرفض
   ```

4. **بعد الموافقة**
   ```
   النظام → ينشئ Order (status: active)
   النظام → يحدث ClientAccount (status: active)
   العميل → يحصل على credentials
   العميل → يستخدم الخدمة
   ```

### للأدمن:

1. **المراجعة**
   ```
   الأدمن → يفتح قائمة الطلبات المعلقة
   الأدمن → يشاهد صورة الدفع
   الأدمن → يتحقق من المعلومات
   ```

2. **الموافقة**
   ```
   الأدمن → يضيف credentials
   الأدمن → يضيف ملاحظة (اختياري)
   الأدمن → يوافق
   النظام → يفعل الاشتراك
   ```

3. **الرفض**
   ```
   الأدمن → يضيف سبب الرفض
   الأدمن → يرفض
   العميل → يشاهد سبب الرفض
   العميل → يمكنه إعادة المحاولة
   ```

---

## 🛡️ الأمان

### حماية كلمات المرور
- **التشفير:** scrypt مع salt عشوائي
- **التخزين:** فقط hash + salt (لا يتم حفظ كلمة المرور الأصلية)
- **التحقق:** timing-safe comparison

### JWT Tokens
- **الفصل:** tokens منفصلة للعملاء والأدمن
- **الصلاحية:** 14 يوم للعملاء، 7 أيام للأدمن
- **التوقيع:** HMAC SHA-256 مع AUTH_SECRET

### التحقق من البيانات
- **Email:** regex validation
- **Password:** 6 أحرف minimum
- **Data URLs:** image format validation
- **Sanitization:** XSS protection

---

## 📊 قاعدة البيانات

### Collections الجديدة

```
clientaccounts
  ↳ المعلومات الأساسية للعملاء
  ↳ حالة التفعيل والاشتراك

pendingsubscriptions
  ↳ طلبات الاشتراك قبل الموافقة
  ↳ صور إثبات الدفع

adminaccounts
  ↳ حسابات الإدارة
  ↳ الصلاحيات

orders (existing)
  ↳ الاشتراكات المفعلة
  ↳ credentials
```

### Indexes

تم إضافة indexes على:
- `ClientAccount.email` (unique)
- `ClientAccount.id` (unique)
- `ClientAccount.accountStatus`
- `ClientAccount.hasActiveSubscription`
- `ClientAccount.markedForDeletionAt`
- `PendingSubscription.clientAccountId`
- `PendingSubscription.status`
- `AdminAccount.email` (unique)

---

## 🚀 التشغيل

### متطلبات البيئة

```env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/database
AUTH_SECRET=your-secret-key-here
```

### بدء السيرفر

```bash
npm run dev
```

سيتم تلقائياً:
- ✅ الاتصال بـ MongoDB
- ✅ تفعيل نظام الحذف التلقائي
- ✅ جدولة المهام اليومية
- ✅ تشغيل جميع الـ endpoints

---

## 🧪 الاختبار

### اختبار تسجيل عميل جديد

```bash
curl -X POST http://localhost:5000/api/client/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Ahmed Test",
    "email": "ahmed@test.com",
    "password": "test123456"
  }'
```

### اختبار تسجيل دخول

```bash
curl -X POST http://localhost:5000/api/client/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ahmed@test.com",
    "password": "test123456"
  }'
```

### اختبار حالة النظام (admin)

```bash
curl -X GET http://localhost:5000/api/admin/cleanup/status \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

---

## 📝 الملفات المعدلة

### ملفات جديدة:
- ✅ `src/lib/client-auth.ts` - نظام المصادقة
- ✅ `src/lib/account-cleanup.ts` - نظام الحذف التلقائي

### ملفات محدثة:
- ✅ `src/lib/models.ts` - Models الجديدة
- ✅ `src/types.ts` - Types الجديدة
- ✅ `server.ts` - Endpoints جديدة

---

## ⚠️ ملاحظات مهمة

### 1. الحسابات القديمة (Legacy)
- النظام يدعم كل من الحسابات القديمة والجديدة
- `User` model محفوظ للتوافق
- يمكن الترحيل تدريجياً

### 2. صور الدفع
- يتم حفظها كـ Data URLs في قاعدة البيانات
- Maximum size: 6MB (من express.json limit)
- Supported formats: JPEG, PNG, GIF, WebP

### 3. الأمن
- JWT secret يجب أن يكون قوي وعشوائي
- تغيير AUTH_SECRET يبطل كل الـ tokens الموجودة
- استخدم HTTPS في production

### 4. Performance
- Indexes موجودة على جميع الحقول المهمة
- Cleanup يعمل مرة واحدة يومياً
- يمكن تشغيله يدوياً عند الحاجة

---

## 🎉 الخلاصة

تم بناء نظام حسابات متكامل يشمل:

✅ **تسجيل ودخول منفصل** للعملاء والأدمن  
✅ **رفع صور الدفع** مع الطلبات  
✅ **موافقة/رفض** من الأدمن  
✅ **حذف تلقائي** للحسابات غير النشطة  
✅ **أمان عالي** مع JWT و encryption  
✅ **MongoDB integration** كامل  
✅ **API documentation** شامل

النظام جاهز للاستخدام! 🚀
