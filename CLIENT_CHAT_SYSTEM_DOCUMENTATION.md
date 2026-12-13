# نظام المحادثة بين الأدمن والعملاء - التوثيق الكامل
# Client-Admin Chat System - Complete Documentation

## 📋 نظرة عامة | Overview

تم بناء نظام محادثة متكامل بين الأدمن والعملاء مرتبط بنظام **ClientAccount** الجديد.

**المميزات الرئيسية:**
- ✅ محادثة ثنائية الاتجاه بين Admin والعميل
- ✅ مرتبط بـ ClientAccount (نظام الحسابات الجديد)
- ✅ Unread message tracking للطرفين
- ✅ Real-time polling كل 3-5 ثوان
- ✅ واجهة Admin تعرض قائمة العملاء مع status badges
- ✅ واجهة Client نظيفة وبسيطة
- ✅ MongoDB storage مع indexing

---

## 🏗️ البنية المعمارية | Architecture

### 1. MongoDB Schema

#### ClientChat Collection

```typescript
{
  id: string;                    // unique identifier
  clientAccountId: string;       // FK to ClientAccount (unique, indexed)
  messages: [{
    id: string;
    senderId: string;            // clientAccountId أو adminId
    senderType: 'client' | 'admin';
    senderName: string;
    text: string;
    createdAt: string;           // ISO timestamp
  }];
  unreadByAdmin: number;         // عدد الرسائل غير المقروءة من الأدمن
  unreadByClient: number;        // عدد الرسائل غير المقروءة من العميل
  lastMessageAt: string;         // ISO timestamp
  createdAt: string;
  updatedAt: string;
}
```

**Indexes:**
- `clientAccountId`: unique index (كل عميل له محادثة واحدة فقط)
- `lastMessageAt`: للترتيب حسب آخر رسالة

---

## 🌐 API Endpoints

### Client Endpoints

#### 1. Get Chat Thread
```http
GET /api/client/chat
Authorization: Bearer {client-token}

Response:
{
  "thread": {
    "id": "clientchat-abc123",
    "messages": [...],
    "unreadByClient": 0,
    "lastMessageAt": "2024-01-15T10:30:00.000Z"
  }
}
```

**السلوك:**
- إذا لم يكن هناك thread، يتم إنشاء واحد فارغ
- يتم تعليم الرسائل كـ "مقروءة" تلقائياً (unreadByClient = 0)

#### 2. Send Message
```http
POST /api/client/chat/message
Authorization: Bearer {client-token}
Content-Type: application/json

{
  "text": "مرحباً، أحتاج مساعدة"
}

Response:
{
  "message": "Message sent successfully.",
  "thread": {
    "id": "clientchat-abc123",
    "messages": [...],
    "unreadByClient": 0,
    "lastMessageAt": "2024-01-15T10:35:00.000Z"
  }
}
```

**السلوك:**
- يضيف رسالة جديدة من العميل
- يزيد `unreadByAdmin` بمقدار 1
- يصفر `unreadByClient`
- يحدث `lastMessageAt` و `updatedAt`

---

### Admin Endpoints

#### 1. Get All Client Chats (Summary)
```http
GET /api/admin/client-chats
Authorization: Bearer {admin-token}

Response:
{
  "chats": [
    {
      "clientAccountId": "client-xyz789",
      "clientName": "أحمد محمد",
      "clientEmail": "ahmed@example.com",
      "lastMessage": "شكراً على المساعدة",
      "lastMessageAt": "2024-01-15T10:35:00.000Z",
      "unreadByAdmin": 2,
      "hasActiveSubscription": true,
      "accountStatus": "active"
    },
    ...
  ]
}
```

**الاستخدام:**
- يعرض قائمة بجميع العملاء الذين لديهم محادثات
- مرتبة حسب `lastMessageAt` (الأحدث أولاً)
- يظهر معلومات إضافية: status, subscription

#### 2. Get Specific Client Chat Thread
```http
GET /api/admin/client-chats/:clientAccountId
Authorization: Bearer {admin-token}

Response:
{
  "thread": {
    "id": "clientchat-abc123",
    "clientAccountId": "client-xyz789",
    "clientName": "أحمد محمد",
    "clientEmail": "ahmed@example.com",
    "messages": [
      {
        "id": "msg-001",
        "senderId": "client-xyz789",
        "senderType": "client",
        "senderName": "أحمد محمد",
        "text": "مرحباً، أحتاج مساعدة",
        "createdAt": "2024-01-15T10:30:00.000Z"
      },
      {
        "id": "msg-002",
        "senderId": "admin-123",
        "senderType": "admin",
        "senderName": "Admin",
        "text": "أهلاً، كيف يمكنني مساعدتك؟",
        "createdAt": "2024-01-15T10:32:00.000Z"
      }
    ],
    "unreadByAdmin": 0,
    "lastMessageAt": "2024-01-15T10:32:00.000Z"
  }
}
```

**السلوك:**
- يحضر المحادثة الكاملة لعميل محدد
- يعلم الرسائل كـ "مقروءة" تلقائياً (unreadByAdmin = 0)
- إذا لم يكن هناك thread، يتم إنشاء واحد فارغ

#### 3. Reply to Client
```http
POST /api/admin/client-chats/:clientAccountId/reply
Authorization: Bearer {admin-token}
Content-Type: application/json

{
  "text": "أهلاً، كيف يمكنني مساعدتك؟"
}

Response:
{
  "message": "Reply sent successfully.",
  "thread": {
    "id": "clientchat-abc123",
    "clientAccountId": "client-xyz789",
    "clientName": "أحمد محمد",
    "clientEmail": "ahmed@example.com",
    "messages": [...],
    "unreadByAdmin": 0,
    "lastMessageAt": "2024-01-15T10:32:00.000Z"
  }
}
```

**السلوك:**
- يضيف رسالة من الأدمن
- يزيد `unreadByClient` بمقدار 1
- يصفر `unreadByAdmin`
- يحدث `lastMessageAt` و `updatedAt`

---

## 🎨 Frontend Implementation

### Admin Dashboard

#### State Management

```typescript
const [clientChats, setClientChats] = useState<Array<ClientChatSummary>>([]);
const [selectedClientId, setSelectedClientId] = useState<string>('');
const [selectedChatThread, setSelectedChatThread] = useState<ClientChatThread | null>(null);
const [replyText, setReplyText] = useState('');
const [sendingReply, setSendingReply] = useState(false);
```

#### Polling Strategy

```typescript
// Poll chat list every 5 seconds
useEffect(() => {
  if (activeModule !== 'chats') return;
  const timer = window.setInterval(async () => {
    const res = await api.adminGetClientChats();
    setClientChats(res.chats);
  }, 5000);
  return () => window.clearInterval(timer);
}, [activeModule]);

// Poll active thread every 3 seconds
useEffect(() => {
  if (!selectedClientId || activeModule !== 'chats') return;
  
  const loadThread = async () => {
    const res = await api.adminGetClientChatThread(selectedClientId);
    setSelectedChatThread(res.thread);
  };
  
  loadThread();
  const timer = window.setInterval(loadThread, 3000);
  return () => window.clearInterval(timer);
}, [selectedClientId, activeModule]);
```

#### UI Features

**قائمة العملاء:**
- ✅ عرض اسم العميل والبريد الإلكتروني
- ✅ Badge أخضر للعملاء مع اشتراك نشط
- ✅ Unread counter أزرق
- ✅ عرض آخر رسالة

**المحادثة:**
- ✅ رسائل العميل على اليسار (خلفية بيضاء)
- ✅ رسائل الأدمن على اليمين (خلفية زرقاء)
- ✅ توقيت كل رسالة
- ✅ Auto-scroll للأسفل

---

### Client Portal

#### State Management

```typescript
const [supportThread, setSupportThread] = useState<{
  id: string;
  messages: ClientChatMessage[];
  unreadByClient: number;
  lastMessageAt: string;
} | null>(null);
const [supportText, setSupportText] = useState('');
const [supportSending, setSupportSending] = useState(false);
```

#### Polling Strategy

```typescript
// Poll every 4 seconds when support tab is active
useEffect(() => {
  if (activeTab !== 'support') return;
  
  const loadSupportChat = async () => {
    const res = await api.clientGetChat();
    setSupportThread(res.thread);
  };
  
  loadSupportChat();
  const timer = window.setInterval(loadSupportChat, 4000);
  return () => window.clearInterval(timer);
}, [activeTab]);
```

#### UI Features

- ✅ واجهة بسيطة ونظيفة
- ✅ رسائل العميل على اليمين
- ✅ رسائل الأدمن على اليسار
- ✅ Empty state عند عدم وجود رسائل
- ✅ Auto-scroll للأسفل

---

## 🔧 API Client Functions (api.ts)

### Client Functions

```typescript
// Get client chat thread
clientGetChat: () => request<{
  thread: {
    id: string;
    messages: ClientChatMessage[];
    unreadByClient: number;
    lastMessageAt: string;
  };
}>('/api/client/chat'),

// Send message
clientSendChatMessage: (text: string) => request<{
  message: string;
  thread: any;
}>('/api/client/chat/message', {
  method: 'POST',
  body: JSON.stringify({ text }),
}),
```

### Admin Functions

```typescript
// Get all client chats
adminGetClientChats: () => request<{
  chats: ClientChatSummary[];
}>('/api/admin/client-chats'),

// Get specific chat thread
adminGetClientChatThread: (clientAccountId: string) => request<{
  thread: ClientChatThread;
}>(`/api/admin/client-chats/${clientAccountId}`),

// Reply to client
adminReplyToClient: (clientAccountId: string, text: string) => request<{
  message: string;
  thread: any;
}>(`/api/admin/client-chats/${clientAccountId}/reply`, {
  method: 'POST',
  body: JSON.stringify({ text }),
}),
```

---

## 🔐 الأمان | Security

### Authentication

**Client Endpoints:**
- يتطلب JWT token من نوع `'client'`
- يتم التحقق من `payload.clientId`

**Admin Endpoints:**
- يتطلب JWT token من نوع `'admin'`
- يتم التحقق من `payload.adminId`

### Data Validation

```typescript
// Message validation
if (!text || text.length === 0) {
  res.status(400).json({ error: 'Message text is required.' });
  return;
}

if (text.length > 2000) {
  res.status(400).json({ error: 'Message too long (max 2000 characters).' });
  return;
}
```

### Access Control

- ✅ العميل يستطيع فقط الوصول لمحادثته الخاصة
- ✅ الأدمن يستطيع الوصول لجميع المحادثات
- ✅ لا يمكن للعميل حذف أو تعديل الرسائل
- ✅ لا يمكن للأدمن حذف أو تعديل الرسائل

---

## 📊 Database Performance

### Indexes

```typescript
ClientChatSchema:
- clientAccountId: { unique: true, index: true }
- lastMessageAt: { index: true } (implicit من sorting)
```

### Query Optimization

**Admin List Query:**
```typescript
// Sort by most recent
await ClientChat.find({}).sort({ lastMessageAt: -1 });
```

**Single Thread Query:**
```typescript
// Find by unique clientAccountId
await ClientChat.findOne({ clientAccountId });
```

**Complexity:**
- List query: O(n log n) - sorting
- Single query: O(1) - unique index
- Insert message: O(1) - array push

---

## 🧪 Testing Guide

### Manual Testing

#### 1. Test Client Chat

```bash
# 1. Register as client
curl -X POST http://localhost:5000/api/client/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Client",
    "email": "test@example.com",
    "password": "test123456"
  }'

# Save the token from response
TOKEN="eyJhbGc..."

# 2. Get chat (creates empty thread if not exists)
curl http://localhost:5000/api/client/chat \
  -H "Authorization: Bearer $TOKEN"

# 3. Send message
curl -X POST http://localhost:5000/api/client/chat/message \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"text": "مرحباً، أحتاج مساعدة"}'
```

#### 2. Test Admin Chat

```bash
# 1. Login as admin
curl -X POST http://localhost:5000/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@maxxstram.tv",
    "password": "your-password"
  }'

# Save admin token
ADMIN_TOKEN="eyJhbGc..."

# 2. Get all chats
curl http://localhost:5000/api/admin/client-chats \
  -H "Authorization: Bearer $ADMIN_TOKEN"

# 3. Get specific client chat
curl http://localhost:5000/api/admin/client-chats/client-xyz789 \
  -H "Authorization: Bearer $ADMIN_TOKEN"

# 4. Reply to client
curl -X POST http://localhost:5000/api/admin/client-chats/client-xyz789/reply \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"text": "أهلاً، كيف يمكنني مساعدتك؟"}'
```

---

## 🚀 الاستخدام | Usage

### للعميل | For Client

1. **تسجيل الدخول** إلى Client Portal
2. **الذهاب إلى تبويب "Support"**
3. **كتابة الرسالة** والضغط على "Send"
4. **الانتظار** للرد من الأدمن (يتم التحديث تلقائياً كل 4 ثوان)

### للأدمن | For Admin

1. **تسجيل الدخول** إلى Admin Dashboard
2. **الذهاب إلى "Chats" module**
3. **اختيار عميل** من القائمة
4. **رؤية المحادثة كاملة**
5. **كتابة الرد** والضغط على "Send"

---

## 📝 الملفات المعدلة | Modified Files

### Backend
- ✅ `server.ts` - API endpoints
- ✅ `src/lib/models.ts` - ClientChat Schema
- ✅ `src/types.ts` - TypeScript interfaces

### Frontend
- ✅ `src/lib/api.ts` - API client functions
- ✅ `src/components/AdminDashboard.tsx` - Admin UI
- ✅ `src/components/ClientPortal.tsx` - Client UI

---

## 🎯 المميزات الإضافية | Additional Features

### Auto-Creation
- يتم إنشاء thread تلقائياً عند أول رسالة
- لا حاجة لـ "بدء محادثة" يدوياً

### Unread Tracking
- يتم تعليم الرسائل كـ "مقروءة" عند فتح المحادثة
- Badges تظهر عدد الرسائل غير المقروءة

### Real-time Updates
- Polling كل 3-5 ثوان
- لا حاجة لتحديث الصفحة

### Client Info Display
- عرض اسم العميل والإيميل
- Status badge (active subscription)
- Account status indicator

---

## ⚠️ ملاحظات مهمة | Important Notes

### 1. الفرق عن النظام القديم

**النظام القديم:**
- مرتبط بـ `userId` (من store.json)
- يستخدم `ChatThread` مع `visitorName`
- API: `/api/chat/my` و `/api/admin/chats`

**النظام الجديد:**
- مرتبط بـ `clientAccountId` (من MongoDB)
- يستخدم `ClientChat` مع client account
- API: `/api/client/chat` و `/api/admin/client-chats`

### 2. Migration

النظام الجديد **لا يتعارض** مع القديم:
- النظام القديم لا يزال يعمل
- يمكن الترحيل تدريجياً
- أو الإبقاء على النظامين معاً

### 3. Data Storage

**MongoDB Only:**
- جميع المحادثات الجديدة في MongoDB
- لا يتم الحفظ في `store.json`
- أفضل للأداء والقابلية للتوسع

### 4. Future Enhancements

يمكن إضافة لاحقاً:
- 🔔 Web push notifications
- 📎 إرفاق ملفات/صور
- ✏️ تعديل الرسائل
- 🗑️ حذف الرسائات
- 👀 Typing indicators
- ✓✓ Read receipts
- 📊 Chat analytics

---

## 🎉 الخلاصة | Summary

تم بناء نظام محادثة متكامل يشمل:

✅ **Backend (MongoDB + API)**
- ClientChat Schema مع indexes
- 5 endpoints (2 client + 3 admin)
- Authentication & validation

✅ **Frontend (React + TypeScript)**
- Admin Dashboard مع قائمة عملاء
- Client Portal مع واجهة بسيطة
- Real-time polling

✅ **Features**
- Unread message tracking
- Auto-creation threads
- Status badges
- Real-time updates

النظام جاهز للاستخدام! 🚀

---

**التاريخ:** 13 ديسمبر 2026  
**النسخة:** 1.0  
**المطور:** Kiro AI Assistant
