# ⚡ أوامر سريعة للتشخيص والاختبار

## 🔍 التحقق من المستخدمين

### التحقق من جميع المستخدمين (API)
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/debug/users" | ConvertTo-Json -Depth 10
```

### التحقق من ملف store.json مباشرة
```powershell
# عرض جميع المستخدمين
Get-Content "data\store.json" | ConvertFrom-Json | Select-Object -ExpandProperty users | ConvertTo-Json -Depth 10

# عرض عدد المستخدمين فقط
(Get-Content "data\store.json" | ConvertFrom-Json).users.Count

# عرض العملاء فقط
(Get-Content "data\store.json" | ConvertFrom-Json).users | Where-Object { $_.role -eq 'customer' } | ConvertTo-Json -Depth 10

# عرض الأدمن فقط
(Get-Content "data\store.json" | ConvertFrom-Json).users | Where-Object { $_.role -eq 'admin' } | ConvertTo-Json -Depth 10
```

---

## 📦 إدارة السيرفر

### تشغيل السيرفر
```powershell
npm run dev
```

### إيقاف السيرفر (إذا كان يعمل في background)
```powershell
# إيقاف جميع عمليات node
Stop-Process -Name node -Force

# أو إيقاف عملية محددة
Stop-Process -Id <ProcessId> -Force
```

### التحقق من عمليات Node.js النشطة
```powershell
Get-Process -Name node -ErrorAction SilentlyContinue
```

---

## 🧪 اختبار API

### اختبار تسجيل الدخول
```powershell
$body = @{
    email = "testcustomer@example.com"
    password = "test123456"
    requireAdminRole = $false
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method POST -Body $body -ContentType "application/json" | ConvertTo-Json -Depth 10
```

### اختبار إنشاء طلب (يتطلب بيانات كاملة)
```powershell
# هذا مثال - يحتاج لتخصيص حسب البيانات الفعلية
$body = @{
    planId = "plan-top-movietop"
    quantity = 1
    binanceTxId = "TEST123456"
    paymentProofDataUrl = "data:image/png;base64,..."
    customerNote = "Test order"
    isRenewal = $false
    account = @{
        mode = "register"
        name = "Test Customer"
        email = "testcustomer2@example.com"
        phone = "+1234567890"
        password = "test123456"
    }
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/orders" -Method POST -Body $body -ContentType "application/json"
```

---

## 📊 مراقبة Logs

### عرض آخر 50 سطر من console السيرفر
```powershell
# إذا كان السيرفر يعمل في terminal منفصل
# استخدم أمر Get-Process output
```

### مراقبة ملف store.json للتغييرات
```powershell
# عرض آخر تعديل
(Get-Item "data\store.json").LastWriteTime

# مراقبة مستمرة (Ctrl+C للإيقاف)
while ($true) {
    Clear-Host
    Write-Host "Last modified: $((Get-Item 'data\store.json').LastWriteTime)"
    Write-Host "`nTotal users: $((Get-Content 'data\store.json' | ConvertFrom-Json).users.Count)"
    Write-Host "Customers: $(@((Get-Content 'data\store.json' | ConvertFrom-Json).users | Where-Object { $_.role -eq 'customer' }).Count)"
    Start-Sleep -Seconds 2
}
```

---

## 🔧 إصلاح المشاكل

### إعادة تعيين قاعدة البيانات (حذف جميع المستخدمين ما عدا Admin)
```powershell
# ⚠️ تحذير: هذا سيحذف جميع حسابات العملاء!
# احفظ نسخة احتياطية أولاً
Copy-Item "data\store.json" "data\store.backup.json"

# ثم قم بتحرير store.json يدوياً لإبقاء Admin فقط
```

### استعادة نسخة احتياطية
```powershell
Copy-Item "data\store.backup.json" "data\store.json" -Force
```

---

## 📁 إدارة البيانات

### عرض آخر 5 طلبات
```powershell
(Get-Content "data\store.json" | ConvertFrom-Json).orders | Select-Object -First 5 | ConvertTo-Json -Depth 10
```

### عرض طلبات عميل محدد
```powershell
$userEmail = "testcustomer@example.com"
(Get-Content "data\store.json" | ConvertFrom-Json).orders | Where-Object { $_.userEmail -eq $userEmail } | ConvertTo-Json -Depth 10
```

### عرض إحصائيات
```powershell
$store = Get-Content "data\store.json" | ConvertFrom-Json

Write-Host "=== Platform Statistics ==="
Write-Host "Total Users: $($store.users.Count)"
Write-Host "  - Admins: $(@($store.users | Where-Object { $_.role -eq 'admin' }).Count)"
Write-Host "  - Customers: $(@($store.users | Where-Object { $_.role -eq 'customer' }).Count)"
Write-Host ""
Write-Host "Total Orders: $($store.orders.Count)"
Write-Host "  - Pending: $(@($store.orders | Where-Object { $_.status -eq 'pending' }).Count)"
Write-Host "  - Verified: $(@($store.orders | Where-Object { $_.status -eq 'verified' }).Count)"
Write-Host "  - Rejected: $(@($store.orders | Where-Object { $_.status -eq 'rejected' }).Count)"
Write-Host ""
Write-Host "Total Plans: $($store.plans.Count)"
Write-Host "  - Active: $(@($store.plans | Where-Object { $_.active -eq $true }).Count)"
```

---

## 🎨 تنسيق JSON

### تنسيق store.json (إذا أصبح غير منسق)
```powershell
$store = Get-Content "data\store.json" | ConvertFrom-Json
$store | ConvertTo-Json -Depth 100 | Set-Content "data\store.json"
```

---

## 🔐 الأمان

### التحقق من تشفير كلمات المرور
```powershell
# جميع المستخدمين يجب أن يكون لديهم passwordHash و passwordSalt
(Get-Content "data\store.json" | ConvertFrom-Json).users | ForEach-Object {
    [PSCustomObject]@{
        Email = $_.email
        HasPasswordHash = ![string]::IsNullOrEmpty($_.passwordHash)
        HasPasswordSalt = ![string]::IsNullOrEmpty($_.passwordSalt)
        HashLength = $_.passwordHash.Length
    }
} | Format-Table
```

---

## 📧 البحث عن مستخدم

### بالبريد الإلكتروني
```powershell
$email = "testcustomer@example.com"
(Get-Content "data\store.json" | ConvertFrom-Json).users | Where-Object { $_.email -eq $email } | ConvertTo-Json -Depth 10
```

### بالاسم
```powershell
$name = "Test Customer"
(Get-Content "data\store.json" | ConvertFrom-Json).users | Where-Object { $_.name -like "*$name*" } | ConvertTo-Json -Depth 10
```

### بالتاريخ
```powershell
# المستخدمين المُنشأة بعد تاريخ معين
$date = Get-Date "2026-12-13"
(Get-Content "data\store.json" | ConvertFrom-Json).users | Where-Object { 
    [DateTime]::Parse($_.createdAt) -gt $date 
} | ConvertTo-Json -Depth 10
```

---

## 🌐 اختبار الاتصال

### التحقق من أن السيرفر يعمل
```powershell
try {
    Invoke-RestMethod -Uri "http://localhost:3000/api/public/bootstrap" -ErrorAction Stop
    Write-Host "✅ Server is running!" -ForegroundColor Green
} catch {
    Write-Host "❌ Server is not responding!" -ForegroundColor Red
}
```

### قياس وقت الاستجابة
```powershell
Measure-Command {
    Invoke-RestMethod -Uri "http://localhost:3000/api/debug/users"
} | Select-Object TotalMilliseconds
```

---

## 🎯 أوامر سريعة شائعة

```powershell
# 1. التحقق السريع من المستخدمين
Invoke-RestMethod "http://localhost:3000/api/debug/users"

# 2. عدد العملاء
(Get-Content "data\store.json" | ConvertFrom-Json).users | Where-Object { $_.role -eq 'customer' } | Measure-Object | Select-Object Count

# 3. آخر مستخدم تم إنشاؤه
(Get-Content "data\store.json" | ConvertFrom-Json).users | Sort-Object createdAt -Descending | Select-Object -First 1 | ConvertTo-Json

# 4. آخر طلب
(Get-Content "data\store.json" | ConvertFrom-Json).orders | Select-Object -First 1 | ConvertTo-Json

# 5. التحقق من تشغيل السيرفر
Get-Process -Name node -ErrorAction SilentlyContinue | Format-Table

# 6. إعادة تشغيل السيرفر
Stop-Process -Name node -Force -ErrorAction SilentlyContinue; npm run dev
```

---

## 📝 ملاحظات

- جميع الأوامر تفترض أنك في مجلد المشروع
- استبدل القيم مثل `testcustomer@example.com` بالقيم الفعلية
- احفظ نسخة احتياطية قبل أي تعديل على `store.json`
- استخدم `-ErrorAction SilentlyContinue` لتجنب رسائل الخطأ

---

## 🚀 نصائح للإنتاجية

1. احفظ الأوامر الشائعة في ملف `.ps1`
2. استخدم aliases في PowerShell profile
3. راقب Console السيرفر في terminal منفصل
4. استخدم VSCode terminals المتعددة

---

**انسخ والصق الأوامر حسب الحاجة! 🎉**
