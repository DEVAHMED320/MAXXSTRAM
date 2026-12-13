# دليل البداية السريعة - نظام الحسابات

## 🚀 التشغيل

### 1. تأكد من إعدادات البيئة

تأكد إنو ملف `.env` فيه:

```env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/database
AUTH_SECRET=your-secret-key-minimum-32-characters-long
```

### 2. شغّل السيرفر

```bash
npm run dev
```

الآن السيرفر شغال على `http://localhost:5000` والنظام التلقائي مفعّل! ✅

---

## 👤 للعملاء

### الخطوة 1: تسجيل حساب جديد

```javascript
// Frontend Code
const response = await fetch('http://localhost:5000/api/client/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'أحمد محمد',
    email: 'ahmed@example.com',
    phone: '+216 12345678',
    password: 'mypassword123'
  })
});

const data = await response.json();
// احفظ الـ token
localStorage.setItem('clientToken', data.token);
```

### الخطوة 2: طلب اشتراك

```javascript
// بعد الدفع عبر Binance Pay، ارفع صورة إثبات الدفع

const fileInput = document.getElementById('paymentProof');
const file = fileInput.files[0];

// Convert image to base64
const reader = new FileReader();
reader.onload = async () => {
  const paymentProofUrl = reader.result; // Data URL

  const response = await fetch('http://localhost:5000/api/client/subscription/request', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('clientToken')}`
    },
    body: JSON.stringify({
      planId: 'plan-top-shark',
      paymentProofUrl: paymentProofUrl,
      binanceTxId: '492647840',
      customerNote: 'تم الدفع بنجاح'
    })
  });

  const data = await response.json();
  console.log('Subscription requested:', data);
};
reader.readAsDataURL(file);
```

### الخطوة 3: متابعة الاشتراكات

```javascript
const response = await fetch('http://localhost:5000/api/client/subscriptions', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('clientToken')}`
  }
});

const data = await response.json();
console.log('Pending:', data.pending);
console.log('Active:', data.active);
```

---

## 🔧 للأدمن

### الخطوة 1: إنشاء حساب أدمن (أول مرة فقط)

```javascript
const response = await fetch('http://localhost:5000/api/admin/setup', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Admin',
    email: 'admin@maxxstram.tv',
    password: 'admin123456'
  })
});

const data = await response.json();
localStorage.setItem('adminToken', data.token);
```

### الخطوة 2: مشاهدة الطلبات المعلقة

```javascript
const response = await fetch('http://localhost:5000/api/admin/subscriptions/pending', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
  }
});

const data = await response.json();
console.log('Pending requests:', data.requests);

// كل طلب فيه:
// - معلومات العميل
// - صورة الدفع (paymentProofUrl)
// - تفاصيل الخطة
```

### الخطوة 3: الموافقة على طلب

```javascript
const subscriptionId = 'pending-xxx'; // من الطلبات المعلقة

const response = await fetch(`http://localhost:5000/api/admin/subscriptions/${subscriptionId}/approve`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
  },
  body: JSON.stringify({
    adminNote: 'تم التحقق من الدفع',
    credentials: {
      username: 'user123',
      password: 'pass456',
      serverUrl: 'http://server.com:8080',
      macAddress: '00:1A:2B:3C:4D:5E'
    }
  })
});

const data = await response.json();
console.log('Approved:', data);

// الآن الاشتراك مفعل والعميل يقدر يستخدم الخدمة
```

### الخطوة 4: متابعة نظام الحذف التلقائي

```javascript
const response = await fetch('http://localhost:5000/api/admin/cleanup/status', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
  }
});

const data = await response.json();
console.log('Cleanup status:', data);
// {
//   totalAccounts: 150,
//   activeAccounts: 120,
//   markedForDeletion: 5,
//   pendingActivation: 25,
//   nextCleanupAt: "2024-01-16T00:00:00.000Z"
// }
```

---

## 🗑️ نظام الحذف التلقائي

### كيفية العمل:

1. **يفحص كل الحسابات** كل 24 ساعة عند منتصف الليل
2. **يحدد الحسابات** الي ما عندهاش اشتراكات نشطة
3. **يمهل 7 أيام** من تاريخ إنشاء الحساب
4. **يحذف بعد 7 أيام** من التحذير

### مثال:

```
📅 يوم 1: العميل يسجل حساب جديد
⏰ يوم 7: النظام يفحص - ما فماش اشتراك - يوضع علامة للحذف
⏰ يوم 14: النظام يفحص - مازال ما فماش اشتراك - يُحذف نهائياً
```

### استثناءات:

- إذا العميل اشترك أثناء الإمهال → تُلغى العلامة
- إذا عنده طلب معلق → يمهل 7 أيام إضافية
- إذا عنده اشتراك نشط → ما يُحذفش أبداً

### ما يتم حذفه:

#### ✅ من MongoDB:
- الحساب من `ClientAccount`
- الطلبات من `Order`
- الطلبات المعلقة من `PendingSubscription`

#### ✅ من store.json:
- الحساب من `users[]`
- الطلبات من `orders[]`
- المحادثات من `chats[]`

**⚠️ الحذف نهائي من كل مكان! لا يمكن الاسترجاع!**

---

## 📱 Integration مع Frontend

### حماية الصفحات

```javascript
// في أي صفحة تحتاج authentication

async function checkAuth() {
  const token = localStorage.getItem('clientToken');
  
  if (!token) {
    window.location.href = '/login';
    return;
  }

  const response = await fetch('http://localhost:5000/api/client/me', {
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (!response.ok) {
    localStorage.removeItem('clientToken');
    window.location.href = '/login';
    return;
  }

  const data = await response.json();
  console.log('Logged in as:', data.account);
}

checkAuth();
```

### تسجيل الخروج

```javascript
function logout() {
  localStorage.removeItem('clientToken');
  window.location.href = '/';
}
```

---

## 🔒 الأمان

### Best Practices:

1. **استخدم HTTPS** في production
2. **غيّر AUTH_SECRET** لقيمة عشوائية قوية
3. **ما تعرضش sensitive data** في console.log
4. **تحقق من tokens** في كل request
5. **استخدم rate limiting** لحماية من brute force

### Production Settings:

```env
# .env للـ production
MONGODB_URI=mongodb+srv://...
AUTH_SECRET=use-openssl-rand-hex-64-to-generate-this
NODE_ENV=production
```

---

## ✅ Checklist

قبل ما تنشر في production:

- [ ] MongoDB متصل وشغال
- [ ] AUTH_SECRET قوي وعشوائي
- [ ] Admin account تم إنشاءه
- [ ] HTTPS مفعّل
- [ ] Backup system شغال
- [ ] Monitoring مفعّل
- [ ] Error logging configured
- [ ] Rate limiting مضاف
- [ ] CORS settings صحيحة
- [ ] Environment variables آمنة

---

## 🆘 Troubleshooting

### المشكلة: "MongoDB connection error"
**الحل:** تحقق من MONGODB_URI في .env

### المشكلة: "Invalid token"
**الحل:** Token منتهي، لازم login من جديد

### المشكلة: "Admin account already exists"
**الحل:** استخدم `/api/admin/login` بدل setup

### المشكلة: "Cleanup not running"
**الحل:** تحقق من السجلات، أو شغّله يدوياً عبر `/api/admin/cleanup/run`

---

## 📞 الدعم

للمزيد من المعلومات، راجع:
- `CLIENT_ACCOUNT_SYSTEM_DOCUMENTATION.md` - الوثائق الكاملة
- `src/lib/client-auth.ts` - الكود المصدري
- `src/lib/account-cleanup.ts` - نظام الحذف

---

## 🎉 جاهز!

النظام الآن جاهز للاستخدام. بالتوفيق! 🚀
