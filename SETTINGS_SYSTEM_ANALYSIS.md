# تحليل شامل لنظام إعدادات الحساب والمنصة

## 📋 نظرة عامة
هذا التقرير يوضح بالتفصيل كيفية عمل صفحة الإعدادات في لوحة الأدمن، وكيف تتدفق البيانات من الفرونت إند إلى الباك إند ثم إلى قاعدة البيانات.

---

## 🎯 القسم الأول: تحديث معلومات حساب الأدمن (Account Settings)

### 1️⃣ واجهة المستخدم (Frontend)

**الموقع:** `src/components/AdminDashboard.tsx` - سطر 1580-1660

#### الحقول المتاحة:
```typescript
// State Variables للحساب
const [accountName, setAccountName] = useState('');           // اسم الأدمن
const [accountEmail, setAccountEmail] = useState('');         // البريد الإلكتروني
const [accountCurrentPassword, setAccountCurrentPassword] = useState(''); // كلمة السر الحالية (إجبارية)
const [accountNewPassword, setAccountNewPassword] = useState('');         // كلمة السر الجديدة (اختيارية)
const [updatingAccount, setUpdatingAccount] = useState(false);            // حالة التحميل
```

#### Form HTML:
```tsx
<form onSubmit={handleUpdateAccount}>
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
    {/* Admin Name */}
    <input 
      type="text" 
      value={accountName}
      onChange={(e) => setAccountName(e.target.value)}
      required
    />
    
    {/* Email Address */}
    <input 
      type="email" 
      value={accountEmail}
      onChange={(e) => setAccountEmail(e.target.value)}
      required
    />
    
    {/* Current Password */}
    <input 
      type="password" 
      value={accountCurrentPassword}
      onChange={(e) => setAccountCurrentPassword(e.target.value)}
      required
    />
    
    {/* New Password (Optional) */}
    <input 
      type="password" 
      value={accountNewPassword}
      onChange={(e) => setAccountNewPassword(e.target.value)}
      placeholder="Leave empty to keep current"
    />
  </div>
  
  <button type="submit" disabled={updatingAccount}>
    {updatingAccount ? 'Updating...' : 'Update Account'}
  </button>
</form>
```

---

### 2️⃣ معالجة الإرسال في Frontend

**الموقع:** `src/components/AdminDashboard.tsx` - سطر 620-650

```typescript
const handleUpdateAccount = async (e: React.FormEvent) => {
  e.preventDefault();
  
  // ✅ التحقق من إدخال كلمة السر الحالية
  if (!accountCurrentPassword) {
    setBannerError(t('admin.accountUpdateError') + ': Current password is required');
    return;
  }
  
  setUpdatingAccount(true);
  setBannerError('');
  setBannerSuccess('');
  
  try {
    // 🔥 إرسال الطلب إلى API
    const res = await api.updateAccount({
      name: accountName,
      email: accountEmail,
      currentPassword: accountCurrentPassword,
      newPassword: accountNewPassword || undefined,
    });
    
    // ✅ تحديث التوكن إذا تغير البريد أو كلمة السر
    if (res.token) {
      setAuthToken(res.token);
    }
    
    // ✅ مسح حقول كلمات السر
    setAccountCurrentPassword('');
    setAccountNewPassword('');
    
    notifySuccess(t('admin.accountUpdateSuccess'));
    onDataUpdated();
    
  } catch (err) {
    setBannerError(err instanceof Error ? err.message : t('admin.accountUpdateError'));
  } finally {
    setUpdatingAccount(false);
  }
};
```

---

### 3️⃣ طبقة API في Frontend

**الموقع:** `src/lib/api.ts` - سطر 215-220

```typescript
updateAccount: (payload: { 
  name?: string; 
  email?: string; 
  currentPassword: string; 
  newPassword?: string 
}) =>
  request<{ user: UserProfile; token?: string }>('/api/auth/update-account', {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),
```

**البيانات المرسلة:**
```json
{
  "name": "Amin",
  "email": "amin51500@maxxstram.tv",
  "currentPassword": "••••••••",
  "newPassword": "new_password_here" // أو undefined إذا كان فارغاً
}
```

---

### 4️⃣ Backend API Endpoint

**الموقع:** `server.ts` - سطر 3041-3140

```typescript
app.put('/api/auth/update-account', async (req, res) => {
  // 1️⃣ استخراج والتحقق من التوكن
  const token = extractBearer(req);
  const payload = verifyToken(token);
  
  if (!payload) {
    res.status(401).json({ error: 'Not authenticated.' });
    return;
  }

  // 2️⃣ استخراج البيانات من الطلب
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' && req.body.newPassword.length > 0 
    ? req.body.newPassword 
    : undefined;

  try {
    // ✅ حالة حساب الأدمن (MongoDB)
    if (payload.type === 'admin' && payload.adminId) {
      await connectDB();
      const { AdminAccount } = await import('./src/lib/models.ts');
      const { hashPassword, verifyPassword, signAdminToken } = await import('./src/lib/client-auth.ts');

      // 3️⃣ البحث عن الأدمن في قاعدة البيانات
      const admin = await AdminAccount.findOne({ id: payload.adminId });
      if (!admin) {
        res.status(404).json({ error: 'Admin account not found.' });
        return;
      }

      // 4️⃣ التحقق من كلمة السر الحالية
      if (!verifyPassword(currentPassword, admin.passwordHash, admin.passwordSalt)) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }

      // 5️⃣ التحقق من عدم تكرار البريد الإلكتروني
      if (email && email !== admin.email) {
        const emailTaken = await AdminAccount.findOne({ email, id: { $ne: admin.id } });
        if (emailTaken) {
          res.status(409).json({ error: 'Email address is already in use.' });
          return;
        }
        if (!email.includes('@')) {
          res.status(400).json({ error: 'Please enter a valid email address.' });
          return;
        }
        admin.email = email;
      }

      // 6️⃣ تحديث الاسم
      if (name) {
        admin.name = name;
      }

      // 7️⃣ تحديث كلمة السر (إذا تم إدخال واحدة جديدة)
      if (newPassword) {
        if (newPassword.length < 6) {
          res.status(400).json({ error: 'New password must be at least 6 characters.' });
          return;
        }
        const { hash, salt } = hashPassword(newPassword);
        admin.passwordHash = hash;
        admin.passwordSalt = salt;
      }

      // 8️⃣ حفظ التغييرات في MongoDB
      await admin.save();

      // 9️⃣ إصدار توكن جديد إذا تغير البريد أو كلمة السر
      let newToken: string | undefined;
      if ((email && email !== admin.email) || newPassword) {
        newToken = signAdminToken(admin.id);
      }

      // 🔟 إرجاع النتيجة
      res.json({ 
        user: {
          id: admin.id,
          name: admin.name,
          email: admin.email,
          role: 'admin',
          createdAt: admin.createdAt,
        },
        ...(newToken && { token: newToken })
      });
      return;
    }
    
    // ... معالجة المستخدمين القدامى من store.json
    
  } catch (err) {
    res.status(500).json({ error: 'Failed to update account.' });
  }
});
```

---

### 5️⃣ قاعدة البيانات (MongoDB)

**Collection:** `adminaccounts`

**Schema:** `src/lib/models.ts`

```typescript
const adminAccountSchema = new Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  passwordSalt: { type: String, required: true },
  permissions: [String],
  createdAt: { type: String, required: true },
  lastLoginAt: String,
});
```

**مثال على المستند المحفوظ:**
```json
{
  "_id": "674fe...",
  "id": "admin-123456",
  "name": "Amin",
  "email": "amin51500@maxxstram.tv",
  "passwordHash": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
  "passwordSalt": "randomsalt123",
  "permissions": ["manage_plans", "manage_orders", "manage_settings"],
  "createdAt": "2024-12-04T10:30:00.000Z",
  "lastLoginAt": "2024-12-13T08:15:00.000Z"
}
```

---

## 🎯 القسم الثاني: إعدادات المنصة (Platform Settings)

### 1️⃣ واجهة المستخدم (Frontend)

**الموقع:** `src/components/AdminDashboard.tsx` - سطر 1664-1800

#### الحقول المتاحة:
```typescript
// State للإعدادات
const [settingsForm, setSettingsForm] = useState<PlatformSettings>({
  brandName: 'Maxxstram',                    // اسم العلامة التجارية
  binancePayId: '',                          // Binance Pay ID
  binanceWalletNote: '',                     // ملاحظة الدفع
  binanceQrImageUrl: '',                     // صورة QR Code
  telegramUrl: '',                           // رابط تيليجرام
  youtubeUrl: '',                            // رابط يوتيوب
  facebookUrl: '',                           // رابط فيسبوك
  supportEmail: '',                          // بريد الدعم
  promoBannerEnabled: true,                  // تفعيل بانر العروض
  promoBannerTitle: '',                      // عنوان البانر
});
```

#### Form HTML:
```tsx
<form onSubmit={handleSaveSettings}>
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <div className="lg:col-span-8 space-y-4">
      
      {/* Brand Name & Binance Pay ID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input 
          type="text"
          value={settingsForm.brandName}
          onChange={(e) => setSettingsForm((p) => ({ ...p, brandName: e.target.value }))}
        />
        
        <input 
          type="text"
          required
          value={settingsForm.binancePayId}
          onChange={(e) => setSettingsForm((p) => ({ ...p, binancePayId: e.target.value }))}
        />
      </div>

      {/* Payment Note */}
      <textarea
        rows={2}
        value={settingsForm.binanceWalletNote}
        onChange={(e) => setSettingsForm((p) => ({ ...p, binanceWalletNote: e.target.value }))}
      />

      {/* Telegram URL & Support Email */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input 
          type="url"
          value={settingsForm.telegramUrl}
          onChange={(e) => setSettingsForm((p) => ({ ...p, telegramUrl: e.target.value }))}
        />
        
        <input 
          type="email"
          value={settingsForm.supportEmail}
          onChange={(e) => setSettingsForm((p) => ({ ...p, supportEmail: e.target.value }))}
        />
      </div>

      {/* YouTube & Facebook URLs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input 
          type="url"
          value={settingsForm.youtubeUrl || ''}
          onChange={(e) => setSettingsForm((p) => ({ ...p, youtubeUrl: e.target.value }))}
          placeholder="https://www.youtube.com/@maxxstram"
        />
        
        <input 
          type="url"
          value={settingsForm.facebookUrl || ''}
          onChange={(e) => setSettingsForm((p) => ({ ...p, facebookUrl: e.target.value }))}
          placeholder="https://www.facebook.com/maxxstram"
        />
      </div>
    </div>

    {/* QR Code Preview */}
    <div className="lg:col-span-4">
      <div className="text-center">
        <BinanceQrDisplay
          payId={settingsForm.binancePayId}
          customQrUrl={settingsForm.binanceQrImageUrl}
          size={172}
        />
        <input 
          type="file" 
          accept="image/*"
          onChange={handleQrUpload}
        />
      </div>
    </div>
  </div>

  <button type="submit" disabled={savingSettings}>
    {savingSettings ? 'Saving...' : 'Save Settings'}
  </button>
</form>
```

---

### 2️⃣ معالجة الإرسال في Frontend

**الموقع:** `src/components/AdminDashboard.tsx` - سطر 603-618

```typescript
const handleSaveSettings = async (e: React.FormEvent) => {
  e.preventDefault();
  setSavingSettings(true);
  setBannerError('');
  
  try {
    // 🔥 إرسال الطلب إلى API
    const res = await api.updateAdminSettings(settingsForm);
    
    // ✅ تحديث النموذج بالقيم المحفوظة
    setSettingsForm(res.settings);
    
    // ✅ تحديث البيانات في التطبيق بأكمله
    onDataUpdated();
    
    notifySuccess('Payment & Telegram settings saved.');
    
  } catch (err) {
    setBannerError(err instanceof Error ? err.message : 'Unable to save settings.');
  } finally {
    setSavingSettings(false);
  }
};
```

---

### 3️⃣ طبقة API في Frontend

**الموقع:** `src/lib/api.ts` - سطر 465-470

```typescript
updateAdminSettings: (payload: Partial<PlatformSettings>) =>
  request<{ settings: PlatformSettings }>('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),
```

**البيانات المرسلة:**
```json
{
  "brandName": "Maxxstram",
  "binancePayId": "492647840",
  "binanceWalletNote": "Send the exact USDT amount via Binance Pay...",
  "binanceQrImageUrl": "data:image/png;base64,...",
  "telegramUrl": "https://t.me/Maxxstram",
  "youtubeUrl": "https://www.youtube.com/@maxxstram",
  "facebookUrl": "https://www.facebook.com/maxxstram",
  "supportEmail": "support@maxxstram.tv",
  "promoBannerEnabled": true,
  "promoBannerTitle": "Special Offers Available!"
}
```

---

### 4️⃣ Backend API Endpoint

**الموقع:** `server.ts` - سطر 3836-3886

```typescript
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const s = store.settings;
  
  // ✅ تحديث كل حقل مع التحقق من النوع والقيمة
  store.settings = {
    // 1️⃣ Brand Name
    brandName:
      typeof req.body?.brandName === 'string' && req.body.brandName.trim()
        ? req.body.brandName.trim()
        : s.brandName,
    
    // 2️⃣ Binance Pay ID (إجباري)
    binancePayId:
      typeof req.body?.binancePayId === 'string' && req.body.binancePayId.trim()
        ? req.body.binancePayId.trim()
        : s.binancePayId,
    
    // 3️⃣ Payment Note
    binanceWalletNote:
      typeof req.body?.binanceWalletNote === 'string'
        ? req.body.binanceWalletNote.trim()
        : s.binanceWalletNote,
    
    // 4️⃣ QR Code Image (Base64)
    binanceQrImageUrl:
      typeof req.body?.binanceQrImageUrl === 'string'
        ? req.body.binanceQrImageUrl
        : s.binanceQrImageUrl,
    
    // 5️⃣ Telegram URL
    telegramUrl:
      typeof req.body?.telegramUrl === 'string' && req.body.telegramUrl.trim()
        ? req.body.telegramUrl.trim()
        : s.telegramUrl,
    
    // 6️⃣ YouTube URL
    youtubeUrl:
      typeof req.body?.youtubeUrl === 'string'
        ? req.body.youtubeUrl.trim()
        : s.youtubeUrl || 'https://www.youtube.com/@maxxstram',
    
    // 7️⃣ Facebook URL
    facebookUrl:
      typeof req.body?.facebookUrl === 'string'
        ? req.body.facebookUrl.trim()
        : s.facebookUrl || 'https://www.facebook.com/maxxstram',
    
    // 8️⃣ Support Email
    supportEmail:
      typeof req.body?.supportEmail === 'string' && req.body.supportEmail.trim()
        ? req.body.supportEmail.trim()
        : s.supportEmail,
    
    // 9️⃣ Promo Banner Enabled
    promoBannerEnabled:
      typeof req.body?.promoBannerEnabled === 'boolean'
        ? req.body.promoBannerEnabled
        : s.promoBannerEnabled !== false,
    
    // 🔟 Promo Banner Title
    promoBannerTitle:
      typeof req.body?.promoBannerTitle === 'string'
        ? req.body.promoBannerTitle.trim().slice(0, 120)
        : s.promoBannerTitle || '',
  };
  
  // ✅ حفظ في store.json
  saveStore();
  
  // ✅ إرجاع الإعدادات المحدثة
  res.json({ settings: store.settings });
});
```

---

### 5️⃣ قاعدة البيانات (store.json)

**الموقع:** `data/store.json`

```json
{
  "settings": {
    "brandName": "Maxxstram",
    "binancePayId": "492647840",
    "binanceWalletNote": "Send the exact USDT amount via Binance Pay (Maxstram · ID: 492647840) or scan the QR code, then upload your payment screenshot for verification.",
    "binanceQrImageUrl": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...",
    "telegramUrl": "https://t.me/Maxxstram",
    "youtubeUrl": "https://www.youtube.com/@maxxstram",
    "facebookUrl": "https://www.facebook.com/maxxstram",
    "supportEmail": "support@maxxstram.tv",
    "promoBannerEnabled": true,
    "promoBannerTitle": "🎉 Special Offers Available Now!"
  },
  "users": [...],
  "subscriptions": [...],
  "plans": [...],
  "promos": [...]
}
```

---

## 📊 مخطط تدفق البيانات الكامل

```
┌─────────────────────────────────────────────────────────────┐
│                   👤 USER INTERFACE                         │
│                 (AdminDashboard.tsx)                        │
│                                                             │
│  [Account Settings Form]      [Platform Settings Form]     │
│   • Name: "Amin"              • Brand: "Maxxstram"         │
│   • Email: "amin@..."         • Pay ID: "492647840"        │
│   • Current Password          • Telegram URL               │
│   • New Password              • Support Email              │
│                                • YouTube/Facebook           │
└─────────────────┬───────────────────────┬───────────────────┘
                  │                       │
                  ▼                       ▼
        ┌─────────────────┐    ┌─────────────────┐
        │ handleUpdate    │    │ handleSave      │
        │ Account()       │    │ Settings()      │
        └────────┬────────┘    └────────┬────────┘
                 │                      │
                 ▼                      ▼
        ┌─────────────────────────────────────────┐
        │          API LAYER (api.ts)             │
        │                                         │
        │  PUT /api/auth/update-account          │
        │  PUT /api/admin/settings               │
        └────────┬───────────────────────┬────────┘
                 │                       │
                 ▼                       ▼
        ┌─────────────────────────────────────────┐
        │       BACKEND (server.ts)               │
        │                                         │
        │  • Token Verification                   │
        │  • Data Validation                      │
        │  • Password Hashing                     │
        │  • Email Uniqueness Check              │
        └────────┬───────────────────────┬────────┘
                 │                       │
                 ▼                       ▼
        ┌──────────────┐       ┌──────────────┐
        │   MongoDB    │       │  store.json  │
        │              │       │              │
        │ adminaccounts│       │  settings{}  │
        │  collection  │       │              │
        └──────────────┘       └──────────────┘
```

---

## 🔄 استخدام الإعدادات في الفرونت إند

### المواقع التي تستخدم PlatformSettings:

#### 1. **Storefront.tsx** (الصفحة الرئيسية)
```typescript
// عرض اسم العلامة التجارية
<BrandMark brandName={settings.brandName} />

// روابط التواصل الاجتماعي في Footer
<a href={settings.youtubeUrl}>YouTube</a>
<a href={settings.facebookUrl}>Facebook</a>
```

#### 2. **BinanceCheckoutModal.tsx** (صفحة الدفع)
```typescript
// عرض QR Code و Pay ID
<BinanceQrDisplay
  payId={settings.binancePayId}
  customQrUrl={settings.binanceQrImageUrl}
/>

// ملاحظة الدفع
<p>{translateWalletNote(settings.binanceWalletNote)}</p>

// رابط الدعم
<a href={settings.telegramUrl}>Contact Support</a>
```

#### 3. **FloatingSupportBar.tsx** (شريط الدعم العائم)
```typescript
<a href={settings.telegramUrl} target="_blank">
  <MessageCircle /> Support
</a>
```

#### 4. **ClientPortal.tsx** (بوابة العميل)
```typescript
<BrandMark brandName={settings.brandName} />
<span>{t('portal.title', { brand: settings.brandName })}</span>

// رابط الدعم في حالة الطلبات المعلقة
<a href={settings.telegramUrl}>Contact Admin</a>
```

#### 5. **PromoFloatingCard.tsx** (بطاقة العروض)
```typescript
// التحكم في عرض البطاقة
if (settings.promoBannerEnabled === false) {
  return null;
}

// عرض عنوان البانر
<span>{settings.promoBannerTitle || t('promo.cardTitle')}</span>
```

---

## 🔐 الأمان والتحقق

### حماية حساب الأدمن:
1. ✅ **كلمة السر الحالية إجبارية** لأي تعديل
2. ✅ **التحقق من عدم تكرار البريد** الإلكتروني
3. ✅ **كلمة السر الجديدة 6 أحرف على الأقل**
4. ✅ **Hash & Salt** لكلمات السر
5. ✅ **إصدار توكن جديد** عند تغيير البريد/كلمة السر

### حماية إعدادات المنصة:
1. ✅ **requireAdmin middleware** للتحقق من صلاحيات الأدمن
2. ✅ **التحقق من نوع البيانات** قبل الحفظ
3. ✅ **Trim** للقيم النصية
4. ✅ **Validation** لروابط URL والبريد الإلكتروني
5. ✅ **حد أقصى 120 حرف** لعنوان البانر

---

## 📝 ملخص الملفات الرئيسية

| الملف | الوظيفة |
|------|---------|
| `src/components/AdminDashboard.tsx` | واجهة المستخدم والنماذج |
| `src/lib/api.ts` | طبقة الاتصال بال API |
| `src/types.ts` | تعريفات الأنواع TypeScript |
| `server.ts` (3041-3140) | API تحديث حساب الأدمن |
| `server.ts` (3836-3886) | API تحديث إعدادات المنصة |
| `src/lib/models.ts` | Schema قاعدة البيانات MongoDB |
| `data/store.json` | ملف حفظ الإعدادات |

---

## ✅ الخلاصة

### تحديث حساب الأدمن:
```
Frontend Form → handleUpdateAccount() → api.updateAccount() 
→ PUT /api/auth/update-account → MongoDB (adminaccounts)
```

### تحديث إعدادات المنصة:
```
Frontend Form → handleSaveSettings() → api.updateAdminSettings()
→ PUT /api/admin/settings → store.json
```

جميع البيانات تمر عبر **validation** و**security checks** قبل الحفظ، والنظام يدعم **real-time updates** عبر `onDataUpdated()` callback.
