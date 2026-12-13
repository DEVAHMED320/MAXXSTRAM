# تحليل نظام حسابات العملاء وتسجيل الدخول

## 📋 ملخص المشكلة

العملاء لا يستطيعون تسجيل الدخول إلى حساباتهم بعد شراء الاشتراكات، مما يؤدي إلى ظهور رسالة خطأ "Invalid email or password".

---

## 🔍 التحليل الفني

### 1. كيفية إنشاء حسابات العملاء حاليًا

#### الطريقة الحالية (في server.ts)
الحسابات يتم إنشاؤها **فقط عند تقديم طلب شراء** وليس بشكل منفصل:

```typescript
// من ملف server.ts (السطر 1641)
app.post('/api/orders', (req, res) => {
  // ...
  if (!authUser) {
    const accountMode = req.body?.account?.mode === 'login' ? 'login' : 'register';
    
    if (accountMode === 'login') {
      // محاولة تسجيل الدخول
      const existing = store.users.find((u) => u.email === email);
      if (!existing || !verifyPassword(password, existing.passwordHash, existing.passwordSalt)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      authUser = existing;
    } else {
      // إنشاء حساب جديد
      if (name.length < 2 || !email.includes('@') || password.length < 6) {
        res.status(400).json({
          error: 'Please enter your full name, a valid email, and a password of at least 6 characters.',
        });
        return;
      }
      if (store.users.some((u) => u.email === email)) {
        res.status(409).json({ 
          error: 'This email is already registered. Please sign in instead.' 
        });
        return;
      }
      
      const { hash, salt } = hashPassword(password);
      authUser = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        name,
        email,
        phone,
        role: 'customer',
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: new Date().toISOString(),
      };
      createdNewUser = true;
    }
    
    // إصدار Token
    issuedToken = signToken({
      uid: authUser.id,
      role: authUser.role,
      exp: Date.now() + 14 * 24 * 60 * 60 * 1000,
    });
  }
  
  if (createdNewUser) {
    store.users.push(authUser);
  }
  // ... باقي كود إنشاء الطلب
});
```

### 2. نظام تسجيل الدخول (Login)

#### Endpoint تسجيل الدخول الحالي
```typescript
// من ملف server.ts (السطر 1541)
app.post('/api/auth/login', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const requireAdminRole = Boolean(req.body?.requireAdminRole);

  const user = store.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (requireAdminRole && user.role !== 'admin') {
    res.status(403).json({ error: 'This account does not have administrator privileges.' });
    return;
  }

  const token = signToken({
    uid: user.id,
    role: user.role,
    exp: Date.now() + 14 * 24 * 60 * 60 * 1000,
  });
  res.json({ user: sanitizeUser(user), token });
});
```

### 3. واجهة المستخدم (AuthModal)

#### المكون AuthModal.tsx
```typescript
// يظهر للعميل رسالة:
'auth.purchaseOnlyNote': 'Accounts created with purchase.'
// بالعربي:
'auth.purchaseOnlyNote': 'يتم فتح حساب العميل حصرياً عند شراء باقة اشتراك وإتمام الدفع.'
```

#### عملية التسجيل من المودال
```typescript
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError('');
  setLoading(true);
  try {
    if (mode === 'admin') {
      // ... كود الأدمن
    } else {
      // العملاء
      const res = await api.login({ email, password });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    }
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Unable to authenticate.');
  } finally {
    setLoading(false);
  }
};
```

---

## ⚠️ المشاكل المكتشفة

### 1. **انفصال بين إنشاء الحساب وتسجيل الدخول**

**المشكلة:**
- الحساب يتم إنشاؤه أثناء تقديم الطلب (POST `/api/orders`)
- **لكن** Token لا يتم حفظه في المتصفح بعد إنشاء الطلب
- عندما يحاول العميل تسجيل الدخول لاحقًا عبر `/api/auth/login`، قد يفشل

### 2. **عدم حفظ Token بعد الشراء**

```typescript
// في endpoint الطلبات:
let issuedToken: string | undefined;

if (!authUser) {
  // ... إنشاء الحساب
  issuedToken = signToken({...});
}

// ⚠️ المشكلة: issuedToken يتم إنشاؤه لكن لا يتم إرجاعه في الاستجابة بشكل صحيح!
```

### 3. **احتمال وجود مشكلة في حفظ كلمة المرور**

إذا كان الحساب يتم إنشاؤه لكن كلمة المرور لا تُحفظ بشكل صحيح:
```typescript
const { hash, salt } = hashPassword(password);
authUser = {
  // ...
  passwordHash: hash,
  passwordSalt: salt,
  // ...
};

if (createdNewUser) {
  store.users.push(authUser);
}
```

### 4. **عدم حفظ البيانات في store.json**

البيانات قد لا تُحفظ في الملف بعد إنشاء الحساب إذا لم يتم استدعاء `saveStore()`.

---

## 🔧 الحلول المقترحة

### الحل 1: إرجاع Token بعد إنشاء الطلب ✅

**التعديل في server.ts:**

```typescript
// في نهاية endpoint /api/orders
// بدلاً من:
res.json({ success: true, order: newOrder });

// نغيرها إلى:
res.json({ 
  success: true, 
  order: newOrder,
  ...(issuedToken ? { token: issuedToken, user: sanitizeUser(authUser) } : {})
});
```

### الحل 2: تحديث واجهة الطلب لحفظ Token ✅

**التعديل في الكود الأمامي (Checkout):**

```typescript
// بعد نجاح الطلب، حفظ Token إذا تم إرجاعه
const response = await api.createOrder(orderData);
if (response.token) {
  setAuthToken(response.token);
  // تحديث حالة المستخدم
  onAuthenticated(response.user);
}
```

### الحل 3: التأكد من حفظ البيانات ✅

**التعديل في server.ts:**

```typescript
if (createdNewUser) {
  store.users.push(authUser);
  // إضافة:
  await saveStore();
}

store.orders.unshift(newOrder);
// إضافة:
await saveStore();
```

### الحل 4: إضافة Logging للتشخيص 🔍

```typescript
// في endpoint /api/auth/login
console.log('Login attempt:', { email, hasUser: !!user });

if (user) {
  const passwordMatch = verifyPassword(password, user.passwordHash, user.passwordSalt);
  console.log('Password verification:', passwordMatch);
}
```

### الحل 5: التحقق من القاعدة الحالية 📊

```typescript
// إضافة endpoint للتحقق من المستخدمين (للتطوير فقط)
app.get('/api/debug/users', (req, res) => {
  res.json({
    totalUsers: store.users.length,
    customers: store.users.filter(u => u.role === 'customer').map(u => ({
      id: u.id,
      email: u.email,
      name: u.name,
      createdAt: u.createdAt
    }))
  });
});
```

---

## 📊 فحص البيانات الحالية

### من ملف data/store.json:

```json
"users": [
  {
    "id": "usr-66c854fa",
    "name": "Amin",
    "email": "amin51500@maxxstram.tv",
    "role": "admin",
    "passwordHash": "e6353afe1277f691c8a1b0160dc20a7f77b0b0564fdce609711d06b6b47ee83bb1d8c35e7396b65cafe44627860519c747a7103d47163d0ca70f67b33c42c27b",
    "passwordSalt": "396724a30acf632cacb5bac758643a41",
    "createdAt": "2026-12-12T20:36:18.860Z"
  }
]
```

**الملاحظة:** يوجد حساب Admin واحد فقط. لا توجد حسابات عملاء (customers) في البيانات.

**هذا يعني:**
1. إما لم يتم إنشاء حسابات عملاء بعد
2. أو تم إنشاؤها لكن لم تُحفظ في الملف

---

## 🎯 خطوات التنفيذ الموصى بها

### المرحلة 1: التشخيص 🔍
1. ✅ إضافة logging في endpoint تسجيل الدخول
2. ✅ إضافة logging في endpoint إنشاء الطلبات
3. ✅ فحص store.json بعد كل عملية شراء

### المرحلة 2: الإصلاح 🔧
1. ✅ إرجاع Token في استجابة إنشاء الطلب
2. ✅ حفظ Token في المتصفح بعد الشراء
3. ✅ التأكد من استدعاء saveStore() بعد إنشاء الحساب

### المرحلة 3: الاختبار ✨
1. ✅ شراء اشتراك جديد مع إنشاء حساب
2. ✅ التحقق من حفظ الحساب في store.json
3. ✅ تسجيل الخروج
4. ✅ تسجيل الدخول بنفس البريد وكلمة المرور
5. ✅ التأكد من نجاح تسجيل الدخول

---

## 💡 ملاحظات إضافية

### تحسينات مستقبلية:
1. **إنشاء endpoint منفصل للتسجيل**: السماح للعملاء بإنشاء حساب قبل الشراء
2. **إرسال بريد تأكيد**: إرسال بريد إلكتروني بعد إنشاء الحساب
3. **Reset Password**: إضافة ميزة استعادة كلمة المرور
4. **Email Verification**: التحقق من البريد الإلكتروني
5. **استخدام قاعدة بيانات حقيقية**: MongoDB بدلاً من JSON file

### أمان:
- ✅ تشفير كلمات المرور باستخدام hash و salt
- ✅ تحويل البريد الإلكتروني إلى lowercase
- ✅ التحقق من صحة البيانات المدخلة
- ⚠️ إضافة rate limiting لمنع هجمات brute force
- ⚠️ إضافة CAPTCHA في تسجيل الدخول

---

## 📝 الخلاصة

**السبب الرئيسي لمشكلة تسجيل الدخول:**

1. **Token لا يتم حفظه بعد الشراء**: عند إنشاء حساب جديد مع الطلب، يتم إنشاء Token لكن لا يتم إرجاعه للواجهة الأمامية
2. **عدم حفظ البيانات بشكل صحيح**: قد لا يتم استدعاء `saveStore()` بعد إنشاء المستخدم
3. **انفصال في تدفق العمل**: إنشاء الحساب يحدث في سياق الطلب وليس بشكل منفصل

**الحل الأمثل:**

إصلاح endpoint إنشاء الطلبات ليقوم بـ:
1. إنشاء الحساب بشكل صحيح
2. حفظ البيانات في store.json
3. إرجاع Token للواجهة الأمامية
4. حفظ Token في المتصفح

هذا سيسمح للعملاء بتسجيل الدخول مباشرة بعد الشراء وفي أي وقت لاحق.
