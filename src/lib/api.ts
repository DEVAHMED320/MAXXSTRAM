import type {
  AccountCredentials,
  AdminOverviewData,
  ChatThread,
  ClientOrderView,
  PlatformSettings,
  PlanCategory,
  PromoCode,
  PublicPromoInfo,
  SubscriptionPlan,
  UserProfile,
} from '../types';

const TOKEN_KEY = 'maxxstram_auth_token';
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
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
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

  updateAccount: (payload: { name?: string; email?: string; currentPassword: string; newPassword?: string }) =>
    request<{ user: UserProfile; token?: string }>('/api/auth/update-account', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  createOrder: (payload: {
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
  }) =>
    request<{ order: ClientOrderView; user?: UserProfile; token?: string }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMyOrders: () => request<{ orders: ClientOrderView[] }>('/api/orders/my'),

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

  getAdminPlans: () => request<{ plans: SubscriptionPlan[] }>('/api/admin/plans'),

  createAdminPlan: (payload: {
    title: string;
    subtitle: string;
    category: PlanCategory;
    priceUsdt: number;
    durationDays: number;
    channelsCount: number;
    vodCount: number;
    quality: string;
    devicesCount: number;
    imageUrl: string;
    features: string[];
    active: boolean;
  }) =>
    request<{ plan: SubscriptionPlan }>('/api/admin/plans', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateAdminPlan: (id: string, payload: Partial<SubscriptionPlan>) =>
    request<{ plan: SubscriptionPlan }>(`/api/admin/plans/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteAdminPlan: (id: string) =>
    request<{ success: boolean }>(`/api/admin/plans/${encodeURIComponent(id)}`, {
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
    },
  ) =>
    request<{ order: ClientOrderView }>(`/api/admin/orders/${encodeURIComponent(id)}/verify`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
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
};
