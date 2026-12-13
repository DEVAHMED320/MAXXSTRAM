# ✅ ميزة حذف الاشتراكات من لوحة الإدارة

## 📋 الوصف

تم تفعيل ميزة حذف الاشتراكات بالكامل — الأدمن يقدر يحذف أي باقة من لوحة الإدارة والحذف يكون نهائي من قاعدة البيانات.

---

## 🎯 كيفاش تخدم

### 1️⃣ **في لوحة الإدارة**
```
الأدمن يفتح صفحة "Plans" (02. إدارة الاشتراكات)
  ↓
يشوف جدول الباقات الموجودة
  ↓
يضغط على أيقونة 🗑️ الحمراء (سلة المهملات)
  ↓
تظهر رسالة تأكيد بالعربي/الإنجليزي
```

### 2️⃣ **رسالة التأكيد**
**بالعربي:**
```
هل أنت متأكد من حذف الاشتراك "MovieTop IPTV"؟

سيتم حذفه نهائياً من قاعدة البيانات ولن يظهر في المتجر.
```

**بالإنجليزي:**
```
Are you sure you want to delete "MovieTop IPTV"?

This will permanently remove it from the database and it will no longer appear in the store.
```

### 3️⃣ **بعد التأكيد**
```
إذا ضغط "OK" ✅
  ↓
يُرسل طلب DELETE إلى /api/admin/plans/:id
  ↓
Backend يحذف الباقة من store.plans
  ↓
يحفظ التغييرات في data/store.json
  ↓
Frontend يحدّث القائمة (تختفي الباقة مباشرة)
  ↓
تظهر رسالة نجاح: "Plan removed."

إذا ضغط "Cancel" ❌
  ↓
ما يصير شي
```

---

## 🔧 التعديلات المُنفذة

### 1. **Frontend - AdminDashboard.tsx**

#### أ. تحديث `handleDeletePlan` (السطر 310-327)
```typescript
const handleDeletePlan = async (id: string) => {
  // طلب تأكيد قبل الحذف
  const plan = plans.find((p) => p.id === id);
  if (!plan) return;
  
  const confirmMessage = t('admin.deletePlanConfirm', { title: plan.title });
  if (!window.confirm(confirmMessage)) {
    return;
  }

  try {
    await api.deleteAdminPlan(id);
    setPlans((prev) => prev.filter((p) => p.id !== id));
    onDataUpdated();
    notifySuccess('Plan removed.');
  } catch (err) {
    setBannerError(err instanceof Error ? err.message : 'Unable to delete plan.');
  }
};
```

**التحسينات:**
- ✅ إيجاد الباقة قبل الحذف
- ✅ رسالة تأكيد مترجمة (عربي/إنجليزي)
- ✅ إلغاء العملية إذا رفض المستخدم
- ✅ تحديث القائمة فوراً بعد الحذف
- ✅ إظهار رسالة نجاح
- ✅ معالجة الأخطاء

#### ب. تحديث زر الحذف (السطر ~1009-1017)
```tsx
<button
  type="button"
  onClick={() => handleDeletePlan(rawPlan.id)}
  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
  aria-label={t('admin.deletePlan')}
  title={t('admin.deletePlan')}
>
  <Trash2 className="h-3.5 w-3.5" />
</button>
```

**التحسينات:**
- ✅ `aria-label` مترجم للـ accessibility
- ✅ `title` tooltip عند الـ hover
- ✅ ألوان حمراء عند الـ hover (rose-50, rose-700)

---

### 2. **Translations - i18nData.ts**

#### مفاتيح جديدة بالإنجليزي (بعد السطر 328)
```typescript
// زر حذف الباقة
'admin.deletePlan': 'Delete Plan',
// رسالة تأكيد حذف الباقة
'admin.deletePlanConfirm': 'Are you sure you want to delete "{title}"?\n\nThis will permanently remove it from the database and it will no longer appear in the store.',
```

#### مفاتيح جديدة بالعربي (بعد السطر 909)
```typescript
// زر حذف الباقة
'admin.deletePlan': 'حذف الباقة',
// رسالة تأكيد حذف الباقة
'admin.deletePlanConfirm': 'هل أنت متأكد من حذف الاشتراك "{title}"؟\n\nسيتم حذفه نهائياً من قاعدة البيانات ولن يظهر في المتجر.',
```

---

### 3. **Backend - server.ts**

#### DELETE endpoint (السطر 1412-1421) - **موجود مسبقاً**
```typescript
app.delete('/api/admin/plans/:id', requireAdmin, (req, res) => {
  const before = store.plans.length;
  store.plans = store.plans.filter((p) => p.id !== req.params.id);
  if (store.plans.length === before) {
    res.status(404).json({ error: 'Plan not found.' });
    return;
  }
  saveStore();
  res.json({ success: true });
});
```

**كيفاش يخدم:**
1. يتحقق من وجود الباقة
2. يفلتر `store.plans` (يحذف الباقة)
3. إذا ما لقاهاش → 404 error
4. يحفظ التغييرات في `data/store.json`
5. يرجع `success: true`

#### دالة `saveStore()` (السطر 486-491)
```typescript
function saveStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}
```

**ما تعمل:**
- تكتب `store` الكامل في `data/store.json`
- الحذف يكون **نهائي** في الملف
- التغييرات **دائمة**

---

### 4. **API Client - api.ts** - **موجود مسبقاً**

```typescript
deleteAdminPlan: (id: string) =>
  request<{ success: boolean }>(`/api/admin/plans/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  }),
```

---

## ✅ ما تم التأكد منه

| الميزة | الحالة | الملاحظات |
|--------|---------|-----------|
| زر الحذف موجود | ✅ نعم | أيقونة 🗑️ حمراء في جدول الباقات |
| رسالة تأكيد | ✅ مضافة | تظهر قبل الحذف بالعربي/الإنجليزي |
| الحذف من Frontend | ✅ يخدم | القائمة تتحدث فوراً |
| الحذف من Backend | ✅ يخدم | يُحذف من `store.plans` |
| الحفظ في الملف | ✅ يخدم | `saveStore()` يكتب في `store.json` |
| الحذف نهائي | ✅ نعم | لا يمكن استرجاع الباقة |
| معالجة الأخطاء | ✅ موجودة | رسائل خطأ واضحة |
| Accessibility | ✅ محسّن | `aria-label` و `title` |
| الترجمة | ✅ كاملة | عربي + إنجليزي |

---

## 🎨 واجهة المستخدم

### زر الحذف
```
┌────────┬────────┐
│ ✏️ Edit │ 🗑️ Del │  ← أزرار في نهاية كل صف
└────────┴────────┘
         ↑
      لون أحمر عند hover
```

### رسالة التأكيد
```
┌─────────────────────────────────────────┐
│  هل أنت متأكد من حذف الاشتراك          │
│  "MovieTop IPTV"؟                       │
│                                         │
│  سيتم حذفه نهائياً من قاعدة البيانات  │
│  ولن يظهر في المتجر.                   │
│                                         │
│         [ إلغاء ]    [ موافق ]         │
└─────────────────────────────────────────┘
```

---

## 🧪 طريقة الاختبار

### 1. افتح لوحة الإدارة
```
http://localhost:5173/admin
```

### 2. انتقل لصفحة Plans
```
02. إدارة الاشتراكات
```

### 3. اضغط على أيقونة 🗑️ لأي باقة

### 4. تأكد من:
- ✅ ظهور رسالة التأكيد بالعربي (أو الإنجليزي حسب اللغة)
- ✅ اسم الباقة ظاهر في الرسالة
- ✅ إذا ضغطت "إلغاء" → ما يصير شي
- ✅ إذا ضغطت "موافق" → الباقة تختفي مباشرة

### 5. تحقق من الـ database
```bash
# افتح data/store.json
# الباقة المحذوفة لازم تكون راحت نهائياً
```

### 6. حدّث المتجر
```
http://localhost:5173/
```
- ✅ الباقة المحذوفة ما تظهرش في الكتالوج

---

## ⚠️ تحذيرات مهمة

### 🔴 الحذف نهائي
- **لا يوجد سلة مهملات**
- **لا يمكن التراجع عن الحذف**
- **يُحذف فوراً من `store.json`**

### 💡 النصيحة
- قبل الحذف → تأكد أنك تحذف الباقة الصحيحة
- إذا حذفت بالغلط → لازم تضيفها من جديد يدوياً

### 📦 النسخ الاحتياطي
يُنصح بعمل backup لـ `data/store.json` قبل أي حذف:
```bash
cp data/store.json data/store.json.backup
```

---

## 🚀 الملخص

✅ **ميزة حذف الاشتراكات تخدم بالكامل!**

- الأدمن يقدر يحذف أي باقة
- رسالة تأكيد قبل الحذف
- الحذف نهائي من database
- الباقة تختفي من المتجر فوراً
- مترجم بالكامل (عربي + إنجليزي)
- Accessibility محسّن

**الكود جاهز للاستخدام في الإنتاج! 🎉**
