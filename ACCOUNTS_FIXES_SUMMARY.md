# ✅ ملخص إصلاح نظام الحسابات
# Account System Fixes Summary

## 🎯 المشاكل التي تم إصلاحها | Fixed Issues

تم إصلاح **6 مشاكل حرجة** في نظام الحسابات:

---

## 1. ✅ إصلاح getAuthenticatedUser - جلب بيانات حقيقية

### المشكلة:
```typescript
// ❌ قبل الإصلاح
if (payload.type === 'admin' && payload.adminId) {
  return {
    id: payload.adminId,
    name: 'Admin',  // ⚠️ اسم ثابت!
    email: '',      // ⚠️ فارغ!
    // بيانات مزيفة...
  };
}
```

### الحل:
```typescript
// ✅ بعد الإصلاح
if (payload.type === 'admin' && payload.adminId) {
  await connectDB();
  const { AdminAccount } = await import('./src/lib/models.ts');
  const admin = await AdminAccount.findOne({ id: payload.adminId });
  
  return {
    id: admin.id,
    name: admin.name,       // ✅ اسم حقيقي
    email: admin.email,     // ✅ بريد حقيقي
    // بيانات حقيقية من MongoDB
  };
}
```

**النتيجة:**
- ✅ الأدمن يظهر باسمه الحقيقي
- ✅ البريد الإلكتروني صحيح
- ✅ جميع البيانات من MongoDB

---

## 2. ✅ إيقاف إنشاء حسابات في /api/orders

### المشكلة:
```typescript
// ❌ قبل الإصلاح
app.post('/api/orders', (req, res) => {
  let authUser = getAuthenticatedUser(req);
  
  if (!authUser) {
    // ⚠️ ينشئ حساب جديد!
    if (accountMode === 'register') {
      authUser = {
        id: `usr-${crypto.randomUUID()}`,
        role: 'customer',
        // ...
      };
      store.users.push(authUser);  // ⚠️ ثغرة أمنية!
    }
  }
});
```

### الحل:
```typescript
// ✅ بعد الإصلاح
app.post('/api/orders', async (req, res) => {
  const authUser = await getAuthenticatedUser(req);
  
  if (!authUser) {
    res.status(401).json({ 
      error: 'Please register and log in before placing an order.',
      action: 'redirect_to_register',
      hint: 'You need to create an account first using /api/client/register'
    });
    return;
  }
  
  // ✅ لا يتم إنشاء أي حساب هنا!
});
```

**النتيجة:**
- ✅ لا يمكن إنشاء حسابات في endpoint الطلبات
- ✅ يجب التسجيل أولاً من /api/client/register
- ✅ أمان أفضل

---

## 3. ✅ التحقق من نوع الحساب - فقط العملاء يمكنهم الطلب

### المشكلة:
```typescript
// ❌ قبل الإصلاح
app.post('/api/orders', (req, res) => {
  const authUser = getAuthenticatedUser(req);
  
  // ⚠️ لا يتحقق من role!
  // الأدمن يمكنه شراء اشتراكات!
});
```

### الحل:
```typescript
// ✅ بعد الإصلاح
app.post('/api/orders', async (req, res) => {
  const authUser = await getAuthenticatedUser(req);
  
  // ✅ التحقق من role
  if (authUser.role === 'admin') {
    res.status(403).json({ 
      error: 'Admin accounts cannot place orders. Please use a client account.' 
    });
    return;
  }
  
  if (authUser.role !== 'customer') {
    res.status(403).json({ 
      error: 'Only customer accounts can place orders.' 
    });
    return;
  }
  
  // ✅ فقط العملاء يمكنهم المتابعة
});
```

**النتيجة:**
- ✅ الأدمن لا يمكنه شراء اشتراكات
- ✅ فقط حسابات العملاء يمكنها الطلب
- ✅ فصل واضح للصلاحيات

---

## 4. ✅ إصلاح تحديث حساب الأدمن ليدعم MongoDB

### المشكلة:
```typescript
// ❌ قبل الإصلاح
app.put('/api/auth/update-account', (req, res) => {
  const authUser = getAuthenticatedUser(req);
  
  // ⚠️ يبحث فقط في store.json
  const userIdx = store.users.findIndex((u) => u.id === authUser.id);
  
  if (userIdx === -1) {
    // ⚠️ الأدمن من MongoDB لن يُجد!
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  
  // يحدث فقط في store.json
  store.users[userIdx] = updated;
});
```

### الحل:
```typescript
// ✅ بعد الإصلاح
app.put('/api/auth/update-account', async (req, res) => {
  const token = extractBearer(req);
  const payload = verifyToken(token);
  
  // ✅ دعم Admin من MongoDB
  if (payload.type === 'admin' && payload.adminId) {
    await connectDB();
    const { AdminAccount } = await import('./src/lib/models.ts');
    const admin = await AdminAccount.findOne({ id: payload.adminId });
    
    // تحديث البيانات...
    admin.name = newName;
    admin.email = newEmail;
    if (newPassword) {
      const { hash, salt } = hashPassword(newPassword);
      admin.passwordHash = hash;
      admin.passwordSalt = salt;
    }
    
    await admin.save();  // ✅ حفظ في MongoDB
    
    // إصدار token جديد
    const newToken = signAdminToken(admin.id);
    res.json({ user: sanitizeAdmin(admin), token: newToken });
    return;
  }
  
  // ✅ دعم Legacy من store.json
  if (payload.uid) {
    // الكود القديم...
  }
});
```

**النتيجة:**
- ✅ الأدمن من MongoDB يمكنه تحديث بياناته
- ✅ دعم كامل للنظام الجديد والقديم
- ✅ إصدار token جديد عند تغيير البريد أو كلمة المرور

---

## 5. ✅ إنشاء Middleware موحد للمصادقة

### قبل:
```typescript
// ❌ كل endpoint يتحقق بطريقة مختلفة
const authUser = getAuthenticatedUser(req);
// أو
const token = extractBearer(req);
const payload = verifyToken(token);
// أو
requireAuth(req, res, next);
```

### بعد:
```typescript
// ✅ Middleware موحد واحترافي

/**
 * authenticate() - التحقق من الهوية
 */
async function authenticate(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): Promise<void> {
  const user = await getAuthenticatedUser(req);
  
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  // التحقق من حالة الحساب
  if (user.role === 'customer') {
    const client = await ClientAccount.findOne({ id: user.id });
    if (client?.accountStatus === 'suspended') {
      res.status(403).json({ error: 'Account suspended.' });
      return;
    }
  }

  // ✅ حفظ البيانات في request
  req.user = user;
  req.userId = user.id;
  req.userRole = user.role === 'admin' ? 'admin' : 'customer';
  
  // جلب permissions للأدمن
  if (user.role === 'admin') {
    const admin = await AdminAccount.findOne({ id: user.id });
    req.userPermissions = admin?.permissions || ['all'];
  }

  next();
}

/**
 * requireRole(role) - التحقق من الدور
 */
function requireRole(role: 'admin' | 'customer') {
  return (req, res, next) => {
    if (!req.user || !req.userRole) {
      res.status(401).json({ error: 'Please authenticate first.' });
      return;
    }
    
    if (req.userRole !== role) {
      res.status(403).json({ 
        error: `This endpoint requires ${role} privileges.` 
      });
      return;
    }
    
    next();
  };
}

// ✅ الاستخدام
app.post('/api/orders', authenticate, requireRole('customer'), async (req, res) => {
  // ✅ req.user متاح ومضمون
  const customer = req.user;
  // ...
});

app.get('/api/admin/orders', authenticate, requireRole('admin'), async (req, res) => {
  // ✅ req.user متاح ومضمون
  const admin = req.user;
  // ...
});
```

**النتيجة:**
- ✅ كود موحد ومنظم
- ✅ سهل الاستخدام والصيانة
- ✅ تحقق تلقائي من حالة الحساب
- ✅ البيانات متاحة في req.user

---

## 6. ✅ نظام Permissions للأدمن

### التنفيذ:
```typescript
// ✅ تعريف الصلاحيات
type AdminPermission = 
  | 'all'                // وصول كامل
  | 'manage_plans'       // إدارة الخطط
  | 'manage_orders'      // إدارة الطلبات
  | 'approve_orders'     // الموافقة على الطلبات
  | 'reject_orders'      // رفض الطلبات
  | 'manage_promos'      // إدارة الكوبونات
  | 'manage_settings'    // إدارة الإعدادات
  | 'view_analytics'     // عرض التحليلات
  | 'manage_chats';      // إدارة الدعم

/**
 * requirePermission(permission) - التحقق من صلاحية محددة
 */
function requirePermission(permission: AdminPermission) {
  return (req, res, next) => {
    if (!req.user || req.userRole !== 'admin') {
      res.status(403).json({ error: 'Admin privileges required.' });
      return;
    }
    
    const permissions = req.userPermissions || [];
    
    // 'all' تعطي وصول لكل شيء
    if (permissions.includes('all') || permissions.includes(permission)) {
      next();
      return;
    }
    
    res.status(403).json({ 
      error: `You don't have permission to ${permission.replace(/_/g, ' ')}.`,
      requiredPermission: permission
    });
  };
}

// ✅ الاستخدام
app.delete(
  '/api/admin/plans/:id', 
  authenticate, 
  requireRole('admin'),
  requirePermission('manage_plans'),
  async (req, res) => {
    // فقط الأدمن مع صلاحية manage_plans
    // ...
  }
);

app.post(
  '/api/admin/subscriptions/:id/approve', 
  authenticate, 
  requireRole('admin'),
  requirePermission('approve_orders'),
  async (req, res) => {
    // فقط الأدمن مع صلاحية approve_orders
    // ...
  }
);
```

**النتيجة:**
- ✅ نظام صلاحيات دقيق ومرن
- ✅ 'all' للوصول الكامل
- ✅ صلاحيات محددة لكل عملية
- ✅ رسائل خطأ واضحة
- ✅ سهل الإضافة والتعديل

---

## 📊 ملخص التحسينات | Improvements Summary

### الأمان | Security
- ✅ لا يمكن إنشاء حسابات في endpoint الطلبات
- ✅ التحقق من نوع الحساب قبل أي عملية
- ✅ نظام صلاحيات دقيق للأدمن
- ✅ التحقق من حالة الحساب (suspended)

### الوظائف | Functionality
- ✅ تحديث حساب الأدمن يعمل مع MongoDB
- ✅ جلب بيانات حقيقية للأدمن والعملاء
- ✅ دعم كامل للنظام الجديد والقديم معاً

### الكود | Code Quality
- ✅ Middleware موحد ومنظم
- ✅ نظام صلاحيات مرن وقابل للتوسع
- ✅ رسائل خطأ واضحة ومفيدة
- ✅ Type definitions محسنة
- ✅ Async/await بشكل صحيح

### التوافق | Compatibility
- ✅ يعمل مع MongoDB (النظام الجديد)
- ✅ يعمل مع store.json (النظام القديم)
- ✅ Backward compatibility كامل
- ✅ لا يؤثر على الكود الموجود

---

## 🎯 كيفية الاستخدام | Usage Guide

### للأدمن:

```typescript
// تسجيل دخول
POST /api/admin/login
{
  "email": "admin@maxxstram.tv",
  "password": "admin123"
}

// تحديث الحساب
PUT /api/auth/update-account
Authorization: Bearer {token}
{
  "name": "Admin New Name",
  "email": "newemail@maxxstram.tv",
  "currentPassword": "admin123",
  "newPassword": "newpass123"  // اختياري
}

// الوصول لendpoints محمية
GET /api/admin/orders
Authorization: Bearer {token}
// ✅ يتحقق تلقائياً من:
// - المصادقة
// - role = admin
// - permissions (إذا مطلوب)
```

### للعملاء:

```typescript
// التسجيل
POST /api/client/register
{
  "name": "أحمد محمد",
  "email": "ahmed@example.com",
  "password": "secure123"
}

// تسجيل الدخول
POST /api/client/login
{
  "email": "ahmed@example.com",
  "password": "secure123"
}

// طلب اشتراك
POST /api/orders
Authorization: Bearer {token}
{
  "planId": "plan-top-shark",
  "paymentProofDataUrl": "data:image/jpeg;base64,...",
  // ...
}
// ✅ يتحقق تلقائياً من:
// - المصادقة
// - role = customer
// - حالة الحساب (ليس موقوف)
```

---

## 🧪 الاختبار | Testing

### اختبار المصادقة:
```bash
# 1. تسجيل عميل جديد
curl -X POST http://localhost:5000/api/client/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@test.com","password":"test123"}'

# 2. تسجيل دخول الأدمن
curl -X POST http://localhost:5000/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@maxxstram.tv","password":"admin123"}'

# 3. محاولة الطلب بدون مصادقة (يجب أن يفشل)
curl -X POST http://localhost:5000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"planId":"plan-top-shark"}'
# ❌ 401 Unauthorized

# 4. محاولة الأدمن شراء اشتراك (يجب أن يفشل)
curl -X POST http://localhost:5000/api/orders \
  -H "Authorization: Bearer ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"planId":"plan-top-shark"}'
# ❌ 403 Forbidden: Admin accounts cannot place orders

# 5. العميل يطلب اشتراك (يجب أن ينجح)
curl -X POST http://localhost:5000/api/orders \
  -H "Authorization: Bearer CLIENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"planId":"plan-top-shark","paymentProofDataUrl":"data:image/jpeg;base64,..."}'
# ✅ 201 Created
```

---

## 📝 الملاحظات | Notes

### للمطورين:

1. **استخدام Middleware الجديد:**
```typescript
// ✅ طريقة جديدة (موصى بها)
app.post('/api/endpoint', authenticate, requireRole('customer'), async (req, res) => {
  const user = req.user;  // ✅ متاح ومضمون
  // ...
});

// ✅ مع صلاحيات محددة
app.delete('/api/admin/plans/:id', 
  authenticate, 
  requireRole('admin'),
  requirePermission('manage_plans'),
  async (req, res) => {
    // ...
  }
);

// ⚠️ طريقة قديمة (لا تزال تعمل)
app.get('/api/orders/my', requireAuth, async (req, res) => {
  // ...
});
```

2. **إضافة صلاحية جديدة:**
```typescript
// في تعريف Type
type AdminPermission = 
  | 'all'
  | 'manage_plans'
  | 'new_permission';  // ⬅️ أضف هنا

// في الاستخدام
app.post('/api/new-endpoint',
  authenticate,
  requireRole('admin'),
  requirePermission('new_permission'),
  async (req, res) => {
    // ...
  }
);
```

3. **منح صلاحيات للأدمن:**
```typescript
// في MongoDB
await AdminAccount.updateOne(
  { id: 'admin-123' },
  { $set: { permissions: ['manage_plans', 'approve_orders', 'view_analytics'] } }
);

// أو منح كل الصلاحيات
await AdminAccount.updateOne(
  { id: 'admin-123' },
  { $set: { permissions: ['all'] } }
);
```

---

## ✅ الخلاصة | Conclusion

تم إصلاح **6 مشاكل حرجة** بشكل احترافي:

1. ✅ getAuthenticatedUser يجلب بيانات حقيقية
2. ✅ لا يمكن إنشاء حسابات في /api/orders
3. ✅ فقط العملاء يمكنهم الطلب
4. ✅ تحديث حساب الأدمن يعمل مع MongoDB
5. ✅ Middleware موحد واحترافي
6. ✅ نظام صلاحيات دقيق ومرن

**النظام الآن:**
- 🔒 أكثر أماناً
- 🎯 أكثر دقة
- 🧹 أنظف كوداً
- 🚀 أسهل صيانة
- ✨ جاهز للإنتاج

---

**التاريخ:** 13 ديسمبر 2026  
**المطور:** Kiro AI Assistant  
**الحالة:** ✅ تم بنجاح

