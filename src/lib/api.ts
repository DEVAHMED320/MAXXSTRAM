import type {
  AccountCredentials,
  AdminOverviewData,
  ChatThread,
  ClientAccount,
  ClientOrderView,
  PlatformSettings,
  PlanCategory,
  PromoCode,
  PublicPromoInfo,
  SubscriptionPlan,
  UserProfile,
} from '../types';

const TOKEN_KEY = 'maxxstram_auth_token';
const ADMIN_TOKEN_KEY = 'maxxstram_admin_token';
const CHAT_THREAD_KEY = 'maxxstram_chat_thread_id';
const VISITOR_SESSION_KEY = 'maxxstram_visitor_session';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getAdminToken(): string | null {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token: string | null) {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
}

export function getVisitorSessionId(): string {
  let id = sessionStorage.getItem(VISITOR_SESSION_KEY);
  if (!id) {
    id = `vis-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem(VISITOR_SESSION_KEY, id);
  }
  return id;
}

export function getStoredChatThreadId(): string {
  return localStorage.getItem(CHAT_THREAD_KEY) || '';
}

export function setStoredChatThreadId(id: string) {
  if (id) {
    localStorage.setItem(CHAT_THREAD_KEY, id);
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const isAdminEndpoint = url.startsWith('/api/admin');
  const token = isAdminEndpoint ? getAdminToken() || getAuthToken() : getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { cache: 'no-store', ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Error connecting to server.');
  }
  return data as T;
}

export const api = {
  translate: (payload: {
    targetLang: string;
    targetLangName?: string;
    strings: Record<string, string>;
    plans: Array<{
      id: string;
      title: string;
      subtitle: string;
      quality: string;
      features: string[];
    }>;
    walletNote: string;
  }) =>
    request<{
      targetLang: string;
      strings: Record<string, string>;
      plans: Record<string, { title: string; subtitle: string; quality: string; features: string[] }>;
      walletNote: string;
      rtl: boolean;
    }>('/api/translate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  trackVisit: () =>
    request<{ today: number; thisMonth: number; thisYear: number }>('/api/visitors/track', {
      method: 'POST',
      body: JSON.stringify({ sessionId: getVisitorSessionId() }),
    }),

  getBootstrap: () =>
    request<{
      plans: SubscriptionPlan[];
      settings: PlatformSettings;
      activePromos?: PublicPromoInfo[];
    }>('/api/public/bootstrap'),

  validatePromo: (payload: { code: string; planId: string; quantity?: number }) =>
    request<{
      valid: boolean;
      code: string;
      discountPercent: number;
      unitPriceUsdt: number;
      quantity: number;
      subtotalUsdt: number;
      discountAmountUsdt: number;
      finalAmountUsdt: number;
    }>('/api/promos/validate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAdminStatus: () => request<{ initialized: boolean }>('/api/auth/admin-status'),

  setupAdmin: (payload: { name: string; email: string; password: string }) =>
    request<{ user: UserProfile; token: string }>('/api/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // ==================== NEW CLIENT AUTHENTICATION ====================
  
  clientRegister: (payload: { name: string; email: string; phone?: string; password: string }) =>
    request<{ account: UserProfile; token: string; message?: string }>('/api/client/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  clientLogin: (payload: { email: string; password: string }) =>
    request<{ account: UserProfile; token: string }>('/api/client/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  clientGetMe: () => request<{ account: UserProfile }>('/api/client/me'),

  clientRequestSubscription: (payload: {
    planId: string;
    paymentProofUrl: string;
    binanceTxId?: string;
    customerNote?: string;
  }) =>
    request<{
      subscription: {
        id: string;
        orderNumber: string;
        planTitle: string;
        priceUsdt: number;
        status: string;
        createdAt: string;
      };
      message: string;
    }>('/api/client/subscription/request', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  clientGetSubscriptions: () =>
    request<{
      pending: Array<{
        id: string;
        orderNumber: string;
        planTitle: string;
        priceUsdt: number;
        durationDays: number;
        status: string;
        adminNote?: string;
        createdAt: string;
        reviewedAt?: string;
      }>;
      active: Array<{
        id: string;
        orderNumber: string;
        planTitle: string;
        status: string;
        activatedAt?: string;
        expiresAt?: string;
        credentials?: any;
      }>;
    }>('/api/client/subscriptions'),

  // Client Chat
  clientGetChat: () =>
    request<{
      thread: {
        id: string;
        messages: Array<{
          id: string;
          senderId: string;
          senderType: 'client' | 'admin';
          senderName: string;
          text: string;
          createdAt: string;
        }>;
        unreadByClient: number;
        lastMessageAt: string;
      };
    }>('/api/client/chat'),

  clientSendChatMessage: (text: string) =>
    request<{
      message: string;
      thread: any;
    }>('/api/client/chat/message', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  // ==================== NEW ADMIN AUTHENTICATION ====================

  adminSetup: (payload: { name: string; email: string; password: string }) =>
    request<{ admin: UserProfile; token: string; message?: string }>('/api/admin/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminLogin: (payload: { email: string; password: string }) =>
    request<{ admin: UserProfile; token: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminGetMe: () => request<{ admin: UserProfile }>('/api/admin/me'),

  adminGetPendingSubscriptions: () =>
    request<{
      requests: Array<{
        id: string;
        orderNumber: string;
        clientName: string;
        clientEmail: string;
        planTitle: string;
        priceUsdt: number;
        durationDays: number;
        paymentProofUrl: string;
        binanceTxId?: string;
        customerNote?: string;
        createdAt: string;
      }>;
    }>('/api/admin/subscriptions/pending'),

  adminApproveSubscription: (
    subscriptionId: string,
    payload: {
      adminNote?: string;
      credentials?: {
        username?: string;
        password?: string;
        serverUrl?: string;
        macAddress?: string;
      };
    },
  ) =>
    request<{
      message: string;
      order: {
        id: string;
        status: string;
        activatedAt: string;
        expiresAt: string;
      };
    }>(`/api/admin/subscriptions/${encodeURIComponent(subscriptionId)}/approve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminRejectSubscription: (subscriptionId: string, payload: { adminNote: string }) =>
    request<{ message: string }>(
      `/api/admin/subscriptions/${encodeURIComponent(subscriptionId)}/reject`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  adminGetClients: () => request<{ clients: ClientAccount[] }>('/api/admin/clients'),

  adminGetCleanupStatus: () =>
    request<{
      totalAccounts: number;
      activeAccounts: number;
      markedForDeletion: number;
      pendingActivation: number;
      nextCleanupAt: string;
    }>('/api/admin/cleanup/status'),

  adminRunCleanup: () =>
    request<{
      message: string;
      result: {
        checked: number;
        markedForDeletion: number;
        deleted: number;
        errors: string[];
      };
    }>('/api/admin/cleanup/run', {
      method: 'POST',
    }),

  // Admin Client Chats
  adminGetClientChats: () =>
    request<{
      chats: Array<{
        clientAccountId: string;
        clientName: string;
        clientEmail: string;
        lastMessage?: string;
        lastMessageAt?: string;
        unreadByAdmin: number;
        hasActiveSubscription: boolean;
        accountStatus: 'pending_activation' | 'active' | 'suspended';
      }>;
    }>('/api/admin/client-chats'),

  adminGetClientChatThread: (clientAccountId: string) =>
    request<{
      thread: {
        id: string;
        clientAccountId: string;
        clientName: string;
        clientEmail: string;
        messages: Array<{
          id: string;
          senderId: string;
          senderType: 'client' | 'admin';
          senderName: string;
          text: string;
          createdAt: string;
        }>;
        unreadByAdmin: number;
        lastMessageAt: string;
      };
    }>(`/api/admin/client-chats/${clientAccountId}`),

  adminReplyToClient: (clientAccountId: string, text: string) =>
    request<{
      message: string;
      thread: any;
    }>(`/api/admin/client-chats/${clientAccountId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  // ==================== LEGACY (keeping for backward compatibility) ====================

  register: (payload: { name: string; email: string; phone?: string; password: string }) =>
    request<{ user: UserProfile; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string; requireAdminRole?: boolean }) =>
    request<{ user: UserProfile; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => request<{ user: UserProfile }>('/api/auth/me'),

  updateAccount: (
    payload: { name?: string; email?: string; currentPassword: string; newPassword?: string },
    asAdmin = false,
  ) =>
    request<{ user: UserProfile; token?: string }>('/api/auth/update-account', {
      method: 'PUT',
      headers: asAdmin && getAdminToken() ? { Authorization: `Bearer ${getAdminToken()}` } : undefined,
      body: JSON.stringify(payload),
    }),

  createOrder: (
    payload: {
      planId: string;
      quantity?: number;
      promoCode?: string;
      binanceTxId: string;
      paymentProofDataUrl: string;
      customerNote: string;
      isRenewal?: boolean;
      parentOrderId?: string;
      account?: {
        mode: 'register' | 'login';
        name?: string;
        phone?: string;
        email: string;
        password: string;
      };
    },
    authTokenOverride?: string,
  ) =>
    request<{ order: ClientOrderView; user?: UserProfile; token?: string }>('/api/orders', {
      method: 'POST',
      headers: authTokenOverride ? { Authorization: `Bearer ${authTokenOverride}` } : undefined,
      body: JSON.stringify(payload),
    }),

  createPaypalOrder: (
    payload: {
      planId: string;
      quantity?: number;
      promoCode?: string;
    },
    authTokenOverride?: string,
  ) =>
    request<{ paypalOrderId: string; amount: number; currency: 'USD' | 'EUR' }>(
      '/api/paypal/create-order',
      {
        method: 'POST',
        headers: authTokenOverride ? { Authorization: `Bearer ${authTokenOverride}` } : undefined,
        body: JSON.stringify(payload),
      },
    ),

  capturePaypalOrder: (
    payload: {
      paypalOrderId: string;
      planId: string;
      quantity?: number;
      promoCode?: string;
      customerNote?: string;
      isRenewal?: boolean;
      parentOrderId?: string;
    },
    authTokenOverride?: string,
  ) =>
    request<{ order: ClientOrderView }>('/api/paypal/capture-order', {
      method: 'POST',
      headers: authTokenOverride ? { Authorization: `Bearer ${authTokenOverride}` } : undefined,
      body: JSON.stringify(payload),
    }),

  getMyOrders: () => request<{ orders: ClientOrderView[] }>('/api/orders/my'),

  unlockOrderCredentials: (orderId: string, password: string) =>
    request<{ order: ClientOrderView; unlocked: boolean }>(
      `/api/orders/${encodeURIComponent(orderId)}/unlock-credentials`,
      {
        method: 'POST',
        body: JSON.stringify({ password }),
      },
    ),

  getMyChat: (threadId?: string) => {
    const q = threadId ? `?threadId=${encodeURIComponent(threadId)}` : '';
    return request<{ thread: ChatThread | null }>(`/api/chat/my${q}`);
  },

  sendMyChatMessage: (payload: { threadId?: string; text: string; visitorName?: string }) =>
    request<{ thread: ChatThread }>('/api/chat/my', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin APIs
  getAdminOverview: () => request<{ overview: AdminOverviewData }>('/api/admin/overview'),

  resetAdminRevenue: (securityCode: string) =>
    request<{ success: boolean; resetAt: string }>('/api/admin/overview/reset-revenue', {
      method: 'POST',
      body: JSON.stringify({ securityCode }),
    }),

  getAdminPlans: () => request<{ plans: SubscriptionPlan[] }>('/api/admin/plans'),

  createAdminPlan: (payload: {
    title: string;
    subtitle: string;
    category: PlanCategory;
    priceUsdt: number;
    durationDays: number;
    displayOrder?: number;
    channelsCount: number;
    vodCount: number;
    quality: string;
    devicesCount: number;
    imageUrl: string;
    features: string[];
    active: boolean;
  }) =>
    request<{ plan: SubscriptionPlan; plans?: SubscriptionPlan[] }>('/api/admin/plans', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateAdminPlan: (id: string, payload: Partial<SubscriptionPlan>) =>
    request<{ plan: SubscriptionPlan; plans?: SubscriptionPlan[] }>(`/api/admin/plans/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  reorderAdminPlans: (orderedIds: string[]) =>
    request<{ plans: SubscriptionPlan[] }>('/api/admin/plans/reorder', {
      method: 'PUT',
      body: JSON.stringify({ orderedIds }),
    }),

  deleteAdminPlan: (id: string) =>
    request<{ success: boolean; plans?: SubscriptionPlan[] }>(`/api/admin/plans/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getAdminOrders: () => request<{ orders: ClientOrderView[] }>('/api/admin/orders'),

  verifyAdminOrder: (
    id: string,
    payload: {
      action: 'approve' | 'reject';
      activationCode?: string;
      xtreamHost?: string;
      xtreamUser?: string;
      xtreamPass?: string;
      m3uUrl?: string;
      accounts?: Partial<AccountCredentials>[];
      adminNote?: string;
      activationGuide?: string;
      welcomeMessage?: string;
    },
  ) =>
    request<{ order: ClientOrderView }>(`/api/admin/orders/${encodeURIComponent(id)}/verify`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteAdminOrder: (id: string, securityCode: string) =>
    request<{ success: boolean }>(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      body: JSON.stringify({ securityCode }),
    }),

  getAdminPromos: () => request<{ promos: PromoCode[] }>('/api/admin/promos'),

  createAdminPromo: (payload: { code: string; discountPercent: number; active: boolean }) =>
    request<{ promo: PromoCode }>('/api/admin/promos', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateAdminPromo: (id: string, payload: { active?: boolean; discountPercent?: number }) =>
    request<{ promo: PromoCode }>(`/api/admin/promos/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteAdminPromo: (id: string) =>
    request<{ success: boolean }>(`/api/admin/promos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getAdminChats: () => request<{ chats: ChatThread[] }>('/api/admin/chats'),

  replyAdminChat: (threadId: string, text: string) =>
    request<{ thread: ChatThread }>(`/api/admin/chats/${encodeURIComponent(threadId)}/reply`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  markAdminChatRead: (threadId: string) =>
    request<{ success: boolean }>(`/api/admin/chats/${encodeURIComponent(threadId)}/read`, {
      method: 'PATCH',
    }),

  updateAdminSettings: (payload: Partial<PlatformSettings>) =>
    request<{ settings: PlatformSettings }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getLiveCurrencyRates: () =>
    request<{ rates: { USD: number; EUR: number; TND: number }; source: string; updatedAt: string }>(
      '/api/admin/currency/live-rates',
    ),

  adminSuspendClient: (clientId: string, reason?: string) =>
    request<{ message: string }>(`/api/admin/clients/${encodeURIComponent(clientId)}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  adminReactivateClient: (clientId: string) =>
    request<{ message: string }>(`/api/admin/clients/${encodeURIComponent(clientId)}/reactivate`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  adminDeleteClient: (clientId: string) =>
    request<{ message: string }>(`/api/admin/clients/${encodeURIComponent(clientId)}`, {
      method: 'DELETE',
    }),
};
