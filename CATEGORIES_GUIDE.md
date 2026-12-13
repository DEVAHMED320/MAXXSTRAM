# 📂 دليل الفئات (Categories) - Maxxstram

## 🎯 العلاقة بين Admin Panel و Frontend

### الفئات المتاحة:

| في Admin Panel | يُحفظ في Database | يظهر في Frontend |
|---------------|------------------|------------------|
| **Premium** | `category: "top"` | زر "Premium" / "الاختيار الأفضل" |
| **Populaire** | `category: "popular"` | زر "Populaire" / "الأكثر مبيعاً" |
| **Nouveau** | `category: "new"` | زر "Nouveau" / "إصدار جديد" |
| **Standard** | `category: "standard"` | زر "Budget" / "الباقة الاقتصادية" |

---

## 📝 مثال عملي:

### 1️⃣ في Admin Panel - إنشاء خطة:
```
Title: Shark Ultra 4K
Category: Premium  ← (تختار من القائمة المنسدلة)
Price: 20 USDT
...
```

### 2️⃣ يتم الحفظ في Database:
```json
{
  "id": "plan-shark-4k",
  "title": "Shark Ultra 4K",
  "category": "top",  ← (تم الحفظ كـ "top")
  "priceUsdt": 20,
  ...
}
```

### 3️⃣ في Frontend - عرض الخطة:
- الخطة تظهر في القسم الرئيسي (Premium Section)
- عند الضغط على زر "Premium" → تظهر هذه الخطة
- يظهر Badge: "Premium" / "الاختيار الأفضل · Top"

---

## 🔄 تدفق البيانات:

```
Admin Panel (Interface)
       ↓
   Category: "Premium"
       ↓
   Database: category: "top"
       ↓
   Frontend: يعرض في قسم Premium
       ↓
   Button: "Premium" (FR) / "الاختيار الأفضل" (AR)
```

---

## 💡 نصائح للاستخدام:

### 1. **Premium (top)**
- أغلى الباقات
- أفضل جودة
- مميزات حصرية
- **مثال:** Shark Ultra 4K، Alpha ACs

### 2. **Populaire (popular)**
- الباقات الأكثر مبيعاً
- سعر متوسط
- توازن بين السعر والمميزات
- **مثال:** Matador Pro، Xstream IPTV

### 3. **Nouveau (new)**
- باقات جديدة
- عروض تجريبية
- **مثال:** باقة جديدة تم إطلاقها مؤخراً

### 4. **Standard (standard)**
- الباقات الاقتصادية
- أسعار منخفضة
- مناسبة للميزانية المحدودة

---

## ✅ التوافق:

**نعم، متوافق 100%!**

عندما تختار أي فئة في Admin Panel:
- ✅ يتم حفظها بشكل صحيح في Database
- ✅ تظهر في Frontend تحت الفلتر الصحيح
- ✅ الترجمة تلقائية (عربي/إنجليزي/فرنسي)

---

## 🧪 اختبار:

### خطوات الاختبار:
1. إنشاء خطة جديدة في Admin
2. اختر Category: **Premium**
3. احفظ الخطة
4. اذهب إلى Frontend
5. اضغط على زر **Premium**
6. يجب أن تظهر الخطة الجديدة ✅

---

## 📞 ملاحظات:

- **لا تقلق من الترجمة:** النظام يترجم تلقائياً حسب لغة المستخدم
- **الفلترة تلقائية:** عند اختيار الفئة، تظهر تحت الفلتر المناسب
- **يمكنك تغيير الفئة:** في أي وقت من صفحة تعديل الخطة

---

**تم إنشاء هذا الدليل لمشروع Maxxstram - منصة اشتراكات IPTV** 🎬
