import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  KeyRound,
  Lock,
  LogOut,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Timer,
  Tv,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatCurrency, formatPerYearLabel } from '../lib/currency';
import { useI18n } from '../lib/i18nWrapper';
import type {
  AccountCredentials,
  ClientOrderView,
  PlatformSettings,
  SubscriptionPlan,
  UserProfile,
} from '../types';
import { LanguageSwitcher } from './LanguageSwitcher';
import { BrandMark } from './BrandMark';

type PortalTab = 'orders' | 'active' | 'new' | 'support';

interface ClientPortalProps {
  user: UserProfile;
  plans: SubscriptionPlan[];
  settings: PlatformSettings;
  refreshSignal: number;
  onBackToStore: () => void;
  onOrderNewPlan: (plan: SubscriptionPlan) => void;
  onRenewOrder: (order: ClientOrderView, plan: SubscriptionPlan) => void;
  onLogout: () => void;
}

interface ChronometerProps {
  order: ClientOrderView;
  nowMs: number;
  lang: string;
}

const LiveChronometer: React.FC<ChronometerProps> = ({ order, nowMs, lang }) => {
  const { t } = useI18n();

  const activatedMs = order.activatedAt ? new Date(order.activatedAt).getTime() : nowMs;
  const expiresMs = order.expiresAt
    ? new Date(order.expiresAt).getTime()
    : activatedMs + (order.totalDays || 365) * 86_400_000;

  const remainingMs = Math.max(0, expiresMs - nowMs);
  const totalSpanMs = Math.max(86_400_000, expiresMs - activatedMs);
  const elapsedMs = Math.min(totalSpanMs, Math.max(0, nowMs - activatedMs));

  const days = Math.floor(remainingMs / 86_400_000);
  const hours = Math.floor((remainingMs % 86_400_000) / 3_600_000);
  const minutes = Math.floor((remainingMs % 3_600_000) / 60_000);
  const seconds = Math.floor((remainingMs % 60_000) / 1000);

  const daysElapsed = Math.floor(elapsedMs / 86_400_000);
  const totalDays = Math.max(1, Math.round(totalSpanMs / 86_400_000));
  const remainingPct = Math.max(0, Math.min(100, (remainingMs / totalSpanMs) * 100));

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const locale = lang || 'en';
  const formattedActivated = order.activatedAt
    ? new Date(order.activatedAt).toLocaleDateString(locale)
    : '—';
  const formattedExpiry = order.expiresAt
    ? new Date(order.expiresAt).toLocaleDateString(locale)
    : '—';

  const units = [
    { label: t('portal.chronoDays'), value: String(days) },
    { label: t('portal.chronoHours'), value: pad2(hours) },
    { label: t('portal.chronoMinutes'), value: pad2(minutes) },
    { label: t('portal.chronoSeconds'), value: pad2(seconds) },
  ];

  return (
    <div className="rounded-xl border border-blue-200/80 bg-gradient-to-br from-slate-50 via-white to-blue-50/40 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-900">
          <Timer className="h-4 w-4 text-blue-700" />
          <span>{t('portal.chronoTitle')}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>{t('portal.chronoLiveBadge')}</span>
        </span>
      </div>

      {/* 4-Tile Live Countdown Readout */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-3" dir="ltr">
        {units.map((unit) => (
          <div
            key={unit.label}
            className="min-w-0 rounded-xl border border-zinc-200 bg-white px-1 sm:px-2 py-2.5 sm:py-3 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          >
            <p className="font-mono text-lg sm:text-2xl font-extrabold text-blue-700 tabular-nums leading-none">
              {unit.value}
            </p>
            <p className="mt-1.5 text-[9.5px] sm:text-[11px] font-semibold text-zinc-500 truncate">
              {unit.label}
            </p>
          </div>
        ))}
      </div>

      {/* Annual Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-700">
            <CalendarClock className="h-3.5 w-3.5 text-blue-700" />
            <span>{t('portal.dailyTracker')}</span>
          </span>
          <span className="font-mono font-bold text-zinc-900 tabular-nums">
            {t('portal.daysRemaining', { days, total: totalDays })}
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-200">
          <div
            className="h-full rounded-full bg-blue-700 transition-all duration-500"
            style={{ width: `${Math.max(3, remainingPct)}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 tabular-nums">
          <span>{t('portal.activatedOn', { date: formattedActivated })}</span>
          <span>{t('portal.daysUsed', { days: daysElapsed })}</span>
          <span>{t('portal.expiresOn', { date: formattedExpiry })}</span>
        </div>
      </div>
    </div>
  );
};

export const ClientPortal: React.FC<ClientPortalProps> = ({
  user,
  plans,
  settings,
  refreshSignal,
  onBackToStore,
  onOrderNewPlan,
  onRenewOrder,
  onLogout,
}) => {
  const { t, translatePlan, lang, isRtl } = useI18n();
  const [activeTab, setActiveTab] = useState<PortalTab>('orders');
  const [orders, setOrders] = useState<ClientOrderView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const hasInitializedTab = useRef(false);

  // Activation Notifications System
  const [newActivations, setNewActivations] = useState<ClientOrderView[]>([]);
  const [showNotification, setShowNotification] = useState(false);
  const [currentNotification, setCurrentNotification] = useState<ClientOrderView | null>(null);
  const previousOrdersRef = useRef<ClientOrderView[]>([]);

  // Secure Credentials System
  const [unlockingOrderId, setUnlockingOrderId] = useState<string | null>(null);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [unlockedOrders, setUnlockedOrders] = useState<Set<string>>(new Set());

  // Module 4: Client-Admin Support Chat (New System)
  const [supportThread, setSupportThread] = useState<{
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
  } | null>(null);
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportText, setSupportText] = useState('');
  const [supportSending, setSupportSending] = useState(false);
  const [supportError, setSupportError] = useState('');
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const loadOrders = async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const res = await api.getMyOrders();
      setOrders(res.orders);
      if (!hasInitializedTab.current) {
        hasInitializedTab.current = true;
        const hasActive = res.orders.some((o) => o.status === 'active');
        const hasSubmitted = res.orders.length > 0;
        if (hasActive && refreshSignal === 0) {
          setActiveTab('active');
        } else if (hasSubmitted) {
          setActiveTab('orders');
        } else {
          setActiveTab('orders');
        }
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Unable to load your subscriptions.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (refreshSignal > 0) {
      setActiveTab('orders');
    }
    loadOrders();
  }, [refreshSignal, user.id]);

  // Detect newly activated orders and show notification
  useEffect(() => {
    if (previousOrdersRef.current.length === 0) {
      previousOrdersRef.current = orders;
      return;
    }

    const previousActiveIds = new Set(
      previousOrdersRef.current.filter((o) => o.status === 'active').map((o) => o.id),
    );
    const newlyActivated = orders.filter(
      (o) => o.status === 'active' && !previousActiveIds.has(o.id),
    );

    if (newlyActivated.length > 0) {
      setNewActivations(newlyActivated);
      setCurrentNotification(newlyActivated[0]);
      setShowNotification(true);
    }

    previousOrdersRef.current = orders;
  }, [orders]);

  // Auto-hide notification after 10 seconds
  useEffect(() => {
    if (!showNotification) return;
    const timer = setTimeout(() => {
      setShowNotification(false);
    }, 10000);
    return () => clearTimeout(timer);
  }, [showNotification]);

  // Auto-lock credentials after viewing (60 seconds of inactivity)
  useEffect(() => {
    if (unlockedOrders.size === 0) return;
    const timer = setTimeout(() => {
      unlockedOrders.forEach((orderId) => {
        handleAutoLockCredentials(orderId);
      });
    }, 60000); // 60 seconds
    return () => clearTimeout(timer);
  }, [unlockedOrders]);

  // Live 1-second tick for the chronometer when viewing active subscriptions
  useEffect(() => {
    if (activeTab !== 'active') return;
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeTab]);

  // Poll pending orders automatically
  const hasPendingOrders = orders.some((o) => o.status === 'pending');
  useEffect(() => {
    if (!hasPendingOrders) return;
    const timer = window.setInterval(() => {
      loadOrders(true);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [hasPendingOrders, user.id]);

  // Load & poll client-admin support chat (New System)
  const loadSupportChat = async (silent = false) => {
    if (!silent) setSupportLoading(true);
    try {
      const res = await api.clientGetChat();
      setSupportThread(res.thread);
    } catch {
      // Ignore transient polling errors
    } finally {
      if (!silent) setSupportLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'support') return;
    loadSupportChat();
    const timer = window.setInterval(() => {
      loadSupportChat(true);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [activeTab, user.id]);

  useEffect(() => {
    if (activeTab === 'support' && chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [supportThread?.messages.length, activeTab]);

  const handleSendSupportMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = supportText.trim();
    if (!trimmed || supportSending) return;
    setSupportSending(true);
    setSupportError('');
    try {
      const res = await api.clientSendChatMessage(trimmed);
      setSupportThread(res.thread);
      setSupportText('');
    } catch (err) {
      setSupportError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSupportSending(false);
    }
  };

  const handleCopy = async (key: string, value?: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      window.setTimeout(() => setCopiedField(''), 1800);
    } catch {
      // Ignored
    }
  };

  const handleUnlockCredentials = async (orderId: string) => {
    if (!unlockPassword.trim()) {
      setUnlockError(lang === 'ar' ? 'الرجاء إدخال كلمة المرور' : 'Please enter your password');
      return;
    }

    setUnlockError('');
    try {
      const res = await api.unlockOrderCredentials(orderId, unlockPassword);
      if (res.unlocked) {
        setUnlockedOrders((prev) => new Set(prev).add(orderId));
        setUnlockingOrderId(null);
        setUnlockPassword('');
        // Update the order in the list
        setOrders((prev) => prev.map((o) => (o.id === res.order.id ? res.order : o)));
      }
    } catch (err) {
      setUnlockError(
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'كلمة المرور غير صحيحة'
            : 'Incorrect password',
      );
    }
  };

  const handleAutoLockCredentials = (orderId: string) => {
    setUnlockedOrders((prev) => {
      const next = new Set(prev);
      next.delete(orderId);
      return next;
    });
  };

  const activeOrders = useMemo(() => orders.filter((o) => o.status === 'active'), [orders]);
  const pendingCount = useMemo(
    () => orders.filter((o) => o.status === 'pending').length,
    [orders],
  );

  const resolveOrderPlanTitle = (order: ClientOrderView) => {
    const found = plans.find((p) => p.id === order.planId);
    return found ? translatePlan(found).title : order.planTitle;
  };

  const tabs: {
    id: PortalTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    badgeTone?: 'blue' | 'amber' | 'emerald';
  }[] = [
    {
      id: 'orders',
      label: t('portal.tabOrders'),
      icon: <CreditCard className="h-4 w-4" />,
      badge: orders.length,
      badgeTone: pendingCount > 0 ? 'amber' : 'blue',
    },
    {
      id: 'active',
      label: t('portal.tabActive'),
      icon: <Timer className="h-4 w-4" />,
      badge: activeOrders.length,
      badgeTone: 'emerald',
    },
    {
      id: 'new',
      label: t('portal.tabNew'),
      icon: <PlusCircle className="h-4 w-4" />,
    },
    {
      id: 'support',
      label: t('portal.tabSupport'),
      icon: <MessageSquare className="h-4 w-4" />,
    },
  ];

  const categoryLabel = (cat: SubscriptionPlan['category']) => {
    if (cat === 'top') return t('cat.top');
    if (cat === 'popular') return t('cat.popular');
    if (cat === 'new') return t('cat.new');
    return t('cat.standard');
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#FAFAFA] text-[#111827] pb-24">
      {/* Top Bar */}
      <header className="border-b border-zinc-200 bg-white/95 backdrop-blur-md sticky top-0 z-30 w-full">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 py-2.5 sm:py-3">
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
            <button
              type="button"
              onClick={onBackToStore}
              aria-label={t('portal.backToStore')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 sm:px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
            >
              {isRtl ? <ArrowRight className="h-4 w-4 shrink-0" /> : <ArrowLeft className="h-4 w-4 shrink-0" />}
              <span className="hidden sm:inline">{t('portal.backToStore')}</span>
            </button>
            <span className="hidden sm:inline-block h-7 w-px bg-zinc-200 shrink-0" aria-hidden="true" />
            <BrandMark brandName={settings.brandName} size="sm" />
            <span className="hidden md:inline-block h-6 w-px bg-zinc-200 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline text-xs font-semibold text-zinc-500 truncate">
              {t('portal.title', { brand: settings.brandName })}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <LanguageSwitcher />
            <span className="hidden lg:inline text-xs text-zinc-500 font-mono truncate max-w-[180px]">{user.email}</span>
            <button
              type="button"
              onClick={onLogout}
              aria-label={t('portal.logout')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 sm:px-3 text-xs font-semibold text-zinc-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{t('portal.logout')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6">
        {/* Account Overview */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-blue-700">{t('portal.kicker')}</p>
              <h1 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-zinc-900 break-words">
                {t('portal.welcome', { name: user.name })}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-zinc-600">{t('portal.subtitle')}</p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-6 border-t md:border-t-0 md:border-s border-zinc-200 pt-4 md:pt-0 md:ps-8 shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs text-zinc-500 truncate">{t('portal.activeCount')}</p>
                <p className="mt-1 font-mono text-lg sm:text-2xl font-bold text-emerald-700 tabular-nums">
                  {activeOrders.length}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs text-zinc-500 truncate">{t('portal.pendingCount')}</p>
                <p className="mt-1 font-mono text-lg sm:text-2xl font-bold text-amber-600 tabular-nums">
                  {pendingCount}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs text-zinc-500 truncate">{t('portal.totalOrders')}</p>
                <p className="mt-1 font-mono text-lg sm:text-2xl font-bold text-zinc-900 tabular-nums">
                  {orders.length}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Segmented 4-Module Portal Navbar */}
        <nav
          aria-label="Account Modules"
          className="rounded-2xl border border-zinc-200 bg-white p-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-between gap-2.5 rounded-xl px-4 py-3 text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-700 text-white shadow-sm'
                    : 'bg-zinc-50/70 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0">{tab.icon}</span>
                  <span className="truncate">{tab.label}</span>
                </span>
                {tab.badge !== undefined && (
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : tab.badgeTone === 'emerald'
                          ? 'bg-emerald-100 text-emerald-800'
                          : tab.badgeTone === 'amber'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-zinc-200 text-zinc-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {error}
          </div>
        )}

        {/* MODULE 1: SUBMITTED ORDERS & PAYMENT VERIFICATION STATUS */}
        {activeTab === 'orders' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-zinc-900">
                {t('portal.pendingHeading')}
              </h2>
              <button
                type="button"
                onClick={() => loadOrders()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t('portal.refresh')}</span>
              </button>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
                {t('portal.loading')}
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center space-y-4">
                <CreditCard className="mx-auto h-9 w-9 text-zinc-400" />
                <div className="space-y-1.5">
                  <h3 className="font-display text-base font-bold text-zinc-900">
                    {t('portal.ordersEmptyTitle')}
                  </h3>
                  <p className="text-sm text-zinc-600 max-w-md mx-auto">
                    {t('portal.ordersEmptyDesc')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('new')}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>{t('portal.ordersGoNew')}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {orders.map((order) => {
                  const isPending = order.status === 'pending';
                  const isActive = order.status === 'active';
                  const orderDate = new Date(order.createdAt).toLocaleDateString(lang || 'en');
                  return (
                    <article
                      key={order.id}
                      className="min-w-0 w-full rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start gap-3 sm:gap-4 min-w-0">
                        {order.paymentMethod === 'paypal' || !order.paymentProofDataUrl ? (
                          <div className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-xl border border-sky-200 bg-sky-50 flex flex-col items-center justify-center gap-1 text-sky-800">
                            <CreditCard className="h-6 w-6 text-sky-700" />
                            <span className="font-mono text-[10px] font-bold">PayPal</span>
                            <span className="text-[9px] font-semibold text-emerald-700">Paid</span>
                          </div>
                        ) : (
                          <img
                            src={order.paymentProofDataUrl}
                            alt={`Proof ${order.orderNumber}`}
                            className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-xl border border-zinc-200 object-cover bg-zinc-50"
                          />
                        )}
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs font-bold text-zinc-900">
                                {order.orderNumber}
                              </span>
                              {order.isRenewal && (
                                <span className="text-[11px] font-semibold text-blue-700">
                                  {t('admin.renewalTag')}
                                </span>
                              )}
                            </div>

                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                isActive
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : isPending
                                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {isActive ? (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>{t('portal.statusActiveLabel')}</span>
                                </>
                              ) : isPending ? (
                                <>
                                  <Clock className="h-3.5 w-3.5" />
                                  <span>{t('portal.statusPendingLabel')}</span>
                                </>
                              ) : (
                                <>
                                  <ShieldAlert className="h-3.5 w-3.5" />
                                  <span>{t('portal.statusRejectedLabel')}</span>
                                </>
                              )}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <h3 className="text-sm font-bold text-zinc-900 truncate">
                              {resolveOrderPlanTitle(order)}
                            </h3>
                            {(order.quantity || 1) > 1 && (
                              <span className="inline-flex items-center rounded-md bg-blue-50 border border-blue-200 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 shrink-0">
                                {t('checkout.accountsSummary', { qty: order.quantity || 1 })}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 tabular-nums">
                            <span>
                              {formatCurrency(order.amountUsdt, settings, { showCode: true })} · {orderDate}
                            </span>
                            {order.promoCode && (
                              <span className="inline-flex items-center rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                                {t('checkout.promoSummary', {
                                  code: order.promoCode,
                                  percent: order.discountPercent || 0,
                                })}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-zinc-600 truncate">
                            TxID: {order.binanceTxId}
                          </p>
                        </div>
                      </div>

                      {order.adminNote && (
                        <div
                          className={`rounded-xl px-3 py-2 text-xs ${
                            order.status === 'rejected'
                              ? 'bg-rose-50 text-rose-800 border border-rose-200'
                              : 'bg-zinc-50 text-zinc-700 border border-zinc-200'
                          }`}
                        >
                          {order.adminNote}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-100">
                        {isPending && (
                          <a
                            href={settings.telegramUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0088cc] px-3.5 text-xs font-semibold text-white hover:bg-[#0077b5] transition-colors"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>{t('portal.confirmOnTelegram')}</span>
                          </a>
                        )}

                        {isActive && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('active')}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                          >
                            <Timer className="h-3.5 w-3.5" />
                            <span>{t('portal.tabActive')}</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* MODULE 2: ACTIVE SUBSCRIPTIONS, CREDENTIALS, LIVE CHRONOMETER & RENEWAL */}
        {activeTab === 'active' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-zinc-900">
                {t('portal.activeHeading')}
              </h2>
              <button
                type="button"
                onClick={() => loadOrders()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t('portal.refresh')}</span>
              </button>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
                {t('portal.loading')}
              </div>
            ) : activeOrders.length === 0 ? (
              <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center space-y-4">
                <KeyRound className="mx-auto h-9 w-9 text-zinc-400" />
                <div className="space-y-1.5">
                  <h3 className="font-display text-base font-bold text-zinc-900">
                    {t('portal.emptyTitle')}
                  </h3>
                  <p className="text-sm text-zinc-600 max-w-md mx-auto">{t('portal.emptyDesc')}</p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('new')}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>{t('portal.ordersGoNew')}</span>
                  </button>
                  {orders.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors"
                    >
                      {t('portal.tabOrders')}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {activeOrders.map((order) => {
                  const matchedPlan = plans.find((p) => p.id === order.planId) || plans[0];
                  const accountList: AccountCredentials[] =
                    order.accounts && order.accounts.length > 0
                      ? order.accounts
                      : [
                          {
                            slotIndex: 1,
                            activationCode: order.activationCode || '',
                            xtreamHost: order.xtreamHost || '',
                            xtreamUser: order.xtreamUser || '',
                            xtreamPass: order.xtreamPass || '',
                            m3uUrl: order.m3uUrl || '',
                          },
                        ];

                  return (
                    <article
                      key={order.id}
                      className="min-w-0 w-full rounded-2xl border border-zinc-200 bg-white p-4 sm:p-6 space-y-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4 border-b border-zinc-100 pb-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs font-semibold text-emerald-700">
                              {t('portal.activeTag', { order: order.orderNumber })}
                            </p>
                            {accountList.length > 1 && (
                              <span className="inline-flex items-center rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                                {t('checkout.accountsSummary', { qty: accountList.length })}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 font-display text-lg font-bold text-zinc-900 break-words">
                            {resolveOrderPlanTitle(order)}
                          </h3>
                        </div>
                        {matchedPlan && (
                          <button
                            type="button"
                            onClick={() => onRenewOrder(order, matchedPlan)}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>{t('portal.renewBtn')}</span>
                          </button>
                        )}
                      </div>

                      {/* Live Annual Chronometer (shared guide across all accounts in order) */}
                      <LiveChronometer order={order} nowMs={nowMs} lang={lang} />

                      {/* Admin Guide & Welcome Message */}
                      {(order.activationGuide || order.welcomeMessage) && (
                        <div className="space-y-3">
                          {order.welcomeMessage && (
                            <div className="rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 p-4">
                              <div className="flex items-start gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 shrink-0">
                                  <Sparkles className="h-4 w-4 text-white" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="text-sm font-bold text-blue-900 mb-2">
                                    {lang === 'ar' ? '💬 رسالة ترحيب' : '💬 Welcome Message'}
                                  </h4>
                                  <p className="text-sm text-blue-800 leading-relaxed whitespace-pre-wrap">
                                    {order.welcomeMessage}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}

                          {order.activationGuide && (
                            <div className="rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 p-4">
                              <div className="flex items-start gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-600 shrink-0">
                                  <svg
                                    className="h-4 w-4 text-white"
                                    fill="currentColor"
                                    viewBox="0 0 20 20"
                                  >
                                    <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
                                  </svg>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="text-sm font-bold text-amber-900 mb-2">
                                    {lang === 'ar' ? '📖 دليل الاستخدام' : '📖 Usage Guide'}
                                  </h4>
                                  <p className="text-sm text-amber-800 leading-relaxed whitespace-pre-wrap">
                                    {order.activationGuide}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Important Security Warning */}
                      <div className="rounded-xl bg-gradient-to-br from-rose-50 to-red-50 border-2 border-rose-300 p-4">
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-600 shrink-0 animate-pulse">
                            <ShieldAlert className="h-5 w-5 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-bold text-rose-900 mb-2 flex items-center gap-2">
                              {lang === 'ar' ? (
                                <>⚠️ تحذير مهم - للاستخدام الشخصي فقط</>
                              ) : (
                                <>⚠️ Important Warning - Personal Use Only</>
                              )}
                            </h4>
                            <div className="space-y-2 text-xs text-rose-800 leading-relaxed">
                              {lang === 'ar' ? (
                                <>
                                  <p className="font-semibold">
                                    🔒 هذا الاشتراك مخصص للاستخدام الشخصي فقط ولا يجوز مشاركته
                                  </p>
                                  <ul className="list-disc list-inside space-y-1 mr-2">
                                    <li>كل كود صالح لشخص واحد فقط</li>
                                    <li>مشاركة الأكواد مع الآخرين سيؤدي إلى انقطاع الخدمة فوراً</li>
                                    <li>الاستخدام المتزامن من أجهزة متعددة قد يتسبب في حظر الحساب</li>
                                    <li>أنت تتحمل المسؤولية الكاملة عن أي إساءة استخدام</li>
                                  </ul>
                                  <p className="font-bold text-rose-900 pt-2 border-t border-rose-200">
                                    ⚡ تحذير: مشاركة الكود = إلغاء الاشتراك بدون استرجاع
                                  </p>
                                </>
                              ) : (
                                <>
                                  <p className="font-semibold">
                                    🔒 This subscription is for personal use only and must not be shared
                                  </p>
                                  <ul className="list-disc list-inside space-y-1 ml-2">
                                    <li>Each code is valid for one person only</li>
                                    <li>Sharing credentials will result in immediate service termination</li>
                                    <li>Simultaneous use from multiple devices may lead to account suspension</li>
                                    <li>You are fully responsible for any misuse</li>
                                  </ul>
                                  <p className="font-bold text-rose-900 pt-2 border-t border-rose-200">
                                    ⚡ Warning: Code sharing = Subscription cancellation without refund
                                  </p>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Secure Activation & Streaming Credentials */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold text-zinc-700 flex items-center gap-2">
                            <Lock className="h-3.5 w-3.5 text-zinc-500" />
                            <span>{t('portal.credentialsHeading')}</span>
                          </p>
                          {unlockedOrders.has(order.id) && (
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                              <Check className="h-3 w-3" />
                              <span>{lang === 'ar' ? 'مفتوح' : 'Unlocked'}</span>
                            </span>
                          )}
                        </div>

                        {!unlockedOrders.has(order.id) ? (
                          <div className="rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 p-6 text-center space-y-4">
                            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 mb-2">
                              <Lock className="h-7 w-7 text-blue-700" />
                            </div>
                            <div className="space-y-2">
                              <h4 className="font-display text-sm font-bold text-zinc-900">
                                {lang === 'ar'
                                  ? '🔐 الأكواد محمية بكلمة المرور'
                                  : '🔐 Credentials Protected'}
                              </h4>
                              <p className="text-xs text-zinc-600 max-w-xs mx-auto">
                                {lang === 'ar'
                                  ? 'لحماية حسابك، الرجاء إدخال كلمة المرور الخاصة بك لعرض الأكواد'
                                  : 'For your security, enter your password to view credentials'}
                              </p>
                            </div>

                            {unlockingOrderId === order.id ? (
                              <div className="space-y-3 max-w-sm mx-auto">
                                <input
                                  type="password"
                                  value={unlockPassword}
                                  onChange={(e) => setUnlockPassword(e.target.value)}
                                  onKeyPress={(e) =>
                                    e.key === 'Enter' && handleUnlockCredentials(order.id)
                                  }
                                  placeholder={
                                    lang === 'ar' ? 'أدخل كلمة المرور...' : 'Enter password...'
                                  }
                                  className="w-full rounded-lg border border-zinc-300 px-4 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                                  autoFocus
                                />
                                {unlockError && (
                                  <p className="text-xs text-rose-600">{unlockError}</p>
                                )}
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleUnlockCredentials(order.id)}
                                    className="flex-1 h-10 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors"
                                  >
                                    {lang === 'ar' ? '🔓 فتح الأكواد' : '🔓 Unlock'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setUnlockingOrderId(null);
                                      setUnlockPassword('');
                                      setUnlockError('');
                                    }}
                                    className="h-10 px-4 rounded-lg border border-zinc-300 bg-white text-zinc-700 text-xs font-semibold hover:bg-zinc-50 transition-colors"
                                  >
                                    {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setUnlockingOrderId(order.id)}
                                className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-700 px-5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
                              >
                                <KeyRound className="h-4 w-4" />
                                <span>
                                  {lang === 'ar' ? 'عرض الأكواد' : 'View Credentials'}
                                </span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-3">
                          {accountList.map((slot) => {
                            const fields = [
                              {
                                key: `${order.id}-${slot.slotIndex}-code`,
                                label: t('portal.credCode'),
                                val: slot.activationCode,
                              },
                              {
                                key: `${order.id}-${slot.slotIndex}-host`,
                                label: t('portal.credHost'),
                                val: slot.xtreamHost,
                              },
                              {
                                key: `${order.id}-${slot.slotIndex}-user`,
                                label: t('portal.credUser'),
                                val: slot.xtreamUser,
                              },
                              {
                                key: `${order.id}-${slot.slotIndex}-pass`,
                                label: t('portal.credPass'),
                                val: slot.xtreamPass,
                              },
                              {
                                key: `${order.id}-${slot.slotIndex}-m3u`,
                                label: t('portal.credM3u'),
                                val: slot.m3uUrl,
                              },
                            ];

                            return (
                              <div
                                key={`${order.id}-slot-${slot.slotIndex}`}
                                className={
                                  accountList.length > 1
                                    ? 'rounded-xl border border-zinc-200 bg-zinc-50/40 p-3 space-y-2'
                                    : 'space-y-2'
                                }
                              >
                                {accountList.length > 1 && (
                                  <div className="flex items-center justify-between gap-2 pb-1 border-b border-zinc-200/70">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700">
                                      <KeyRound className="h-3.5 w-3.5 shrink-0" />
                                      <span>
                                        {t('portal.accountNumbered', {
                                          index: slot.slotIndex,
                                          total: accountList.length,
                                        })}
                                      </span>
                                    </span>
                                    <span className="font-mono text-[10px] font-semibold text-zinc-500">
                                      {order.orderNumber}
                                    </span>
                                  </div>
                                )}

                                {fields.map((item) => (
                                  <div
                                    key={item.key}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2 min-w-0"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <p className="text-[11px] text-zinc-500">{item.label}</p>
                                      <p className="truncate font-mono text-xs font-semibold text-zinc-900 select-all">
                                        {item.val || '—'}
                                      </p>
                                    </div>
                                    {item.val && (
                                      <button
                                        type="button"
                                        onClick={() => handleCopy(item.key, item.val)}
                                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100"
                                      >
                                        {copiedField === item.key ? (
                                          <>
                                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                                            <span>{t('checkout.copied')}</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="h-3.5 w-3.5" />
                                            <span>{t('portal.copy')}</span>
                                          </>
                                        )}
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            );
                          })}

                            {/* Lock Button */}
                            <div className="pt-2 border-t border-zinc-200 space-y-3">
                              {/* Final Reminder */}
                              <div className="rounded-lg bg-amber-50 border border-amber-300 px-3 py-2">
                                <p className="text-[10px] text-amber-900 text-center leading-relaxed">
                                  {lang === 'ar' ? (
                                    <>
                                      <span className="font-bold">⚠️ تذكير:</span> هذه الأكواد سرية ومخصصة لك فقط. مشاركتها قد تؤدي لإلغاء الاشتراك نهائياً بدون استرجاع.
                                    </>
                                  ) : (
                                    <>
                                      <span className="font-bold">⚠️ Reminder:</span> These credentials are confidential and for your use only. Sharing may result in permanent subscription termination without refund.
                                    </>
                                  )}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleAutoLockCredentials(order.id)}
                                className="w-full h-10 rounded-lg border-2 border-zinc-300 bg-zinc-50 text-zinc-700 text-xs font-semibold hover:bg-zinc-100 transition-colors inline-flex items-center justify-center gap-2"
                              >
                                <Lock className="h-4 w-4" />
                                <span>
                                  {lang === 'ar' ? '🔒 إقفال الأكواد' : '🔒 Lock Credentials'}
                                </span>
                              </button>
                              <p className="mt-2 text-center text-[10px] text-zinc-500">
                                {lang === 'ar'
                                  ? 'ستُقفل الأكواد تلقائياً بعد 60 ثانية من عدم النشاط'
                                  : 'Credentials will auto-lock after 60 seconds of inactivity'}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* MODULE 3: ORDER NEW 1-YEAR SUBSCRIPTION (BINANCE PAY CHECKOUT) */}
        {activeTab === 'new' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-zinc-900">
                  {t('portal.newSubHeading')}
                </h2>
                <p className="mt-1 text-sm text-zinc-600">{t('portal.newSubDesc')}</p>
              </div>
              <button
                type="button"
                onClick={onBackToStore}
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                {t('portal.viewAllInStore')}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {plans.map((rawPlan) => {
                const plan = translatePlan(rawPlan);
                const isTop = rawPlan.category === 'top';
                return (
                  <article
                    key={plan.id}
                    className={`min-w-0 w-full flex flex-col justify-between rounded-2xl border bg-white overflow-hidden transition-shadow hover:shadow-md ${
                      isTop ? 'border-blue-200' : 'border-zinc-200'
                    }`}
                  >
                    <div>
                      <div
                        className={`relative h-44 w-full overflow-hidden ${
                          isTop || plan.imageUrl.includes('/assets/aistudio/')
                            ? 'bg-zinc-950'
                            : 'bg-zinc-100'
                        }`}
                      >
                        <img
                          src={plan.imageUrl}
                          alt={plan.title}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full ${
                            isTop || plan.imageUrl.includes('/assets/aistudio/')
                              ? 'object-contain'
                              : 'object-cover'
                          }`}
                        />
                      </div>

                      <div className="p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              isTop ? 'text-blue-700' : 'text-zinc-500'
                            }`}
                          >
                            {isTop ? <Sparkles className="h-3.5 w-3.5" /> : <Tv className="h-3.5 w-3.5 text-blue-700" />}
                            <span>{categoryLabel(rawPlan.category)}</span>
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-zinc-600">
                            {plan.quality}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-display text-base font-bold text-zinc-900">
                            {plan.title}
                          </h3>
                          <p className="mt-1 text-xs text-zinc-600 line-clamp-2">{plan.subtitle}</p>
                        </div>

                        <p className="text-xs text-zinc-500 tabular-nums">
                          {t('plan.channels', { count: plan.channelsCount.toLocaleString() })} ·{' '}
                          {t('plan.vod', { count: plan.vodCount.toLocaleString() })} ·{' '}
                          {t('hero.statDuration')}
                        </p>

                        <ul className="space-y-1.5 pt-1">
                          {plan.features.slice(0, 3).map((feat, idx) => (
                            <li key={idx} className="flex items-center gap-2 text-xs text-zinc-700">
                              <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate">{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-zinc-100 bg-zinc-50/60 px-5 py-4">
                      <div>
                        <span className="font-mono text-2xl font-extrabold text-zinc-900 tabular-nums">
                          {formatCurrency(plan.priceUsdt, settings)}
                        </span>
                        <span className="ms-1 text-[11px] text-zinc-500">
                          {formatPerYearLabel(t('plan.perYear'), settings)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOrderNewPlan(rawPlan)}
                        className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                      >
                        {t('plan.subscribeNow')}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* MODULE 4: CLIENT-TO-ADMIN SUPPORT & ISSUE RESOLUTION CHAT */}
        {activeTab === 'support' && (
          <section className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
            <div className="border-b border-zinc-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4 bg-zinc-50/70">
              <div>
                <h2 className="font-display text-lg font-bold text-zinc-900">
                  {t('portal.supportTitle')}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-600">{t('portal.supportDesc')}</p>
              </div>
              <a
                href={settings.telegramUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-[#0088cc] hover:bg-sky-50 transition-colors whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{t('support.telegram')}</span>
              </a>
            </div>

            <div
              ref={chatScrollRef}
              className="h-[420px] overflow-y-auto p-6 space-y-3 bg-[#FAFAFA]"
            >
              {supportLoading && !supportThread ? (
                <p className="text-center text-xs text-zinc-500 py-10">{t('portal.loading')}</p>
              ) : !supportThread || supportThread.messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <MessageSquare className="h-9 w-9 text-zinc-300 mb-3" />
                  <p className="text-sm text-zinc-600 max-w-md">{t('portal.supportEmpty')}</p>
                </div>
              ) : (
                supportThread.messages.map((msg) => {
                  const isClient = msg.senderType === 'client';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isClient ? 'items-end' : 'items-start'}`}
                    >
                      <span className="mb-1 text-[11px] font-medium text-zinc-500">
                        {isClient ? t('chat.you') : t('chat.adminSender')} ·{' '}
                        {new Date(msg.createdAt).toLocaleTimeString(lang || 'en', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          isClient
                            ? 'bg-blue-700 text-white rounded-te-sm'
                            : 'bg-white border border-zinc-200 text-zinc-900 rounded-ts-sm'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {supportError && (
              <div className="border-t border-rose-200 bg-rose-50 px-6 py-2 text-xs text-rose-700">
                {supportError}
              </div>
            )}

            <form
              onSubmit={handleSendSupportMessage}
              className="border-t border-zinc-200 bg-white p-3 sm:p-4 flex items-center gap-2 sm:gap-3"
            >
              <input
                type="text"
                value={supportText}
                onChange={(e) => setSupportText(e.target.value)}
                placeholder={t('portal.supportPlaceholder')}
                className="min-w-0 flex-1 rounded-xl border border-zinc-300 px-3 sm:px-4 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
              />
              <button
                type="submit"
                disabled={supportSending || !supportText.trim()}
                className="inline-flex h-11 items-center gap-1.5 sm:gap-2 rounded-xl bg-blue-700 px-3.5 sm:px-5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors shrink-0"
              >
                <Send className="h-4 w-4 shrink-0" />
                <span>{t('chat.send')}</span>
              </button>
            </form>
          </section>
        )}
      </main>

      {/* Activation Notification */}
      {showNotification && currentNotification && (
        <div className="fixed top-4 right-4 z-50 max-w-md animate-in slide-in-from-right duration-300">
          <div className="rounded-2xl border border-emerald-200 bg-white shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
                  <CheckCircle2 className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    🎉 {lang === 'ar' ? 'تم تفعيل اشتراكك!' : 'Subscription Activated!'}
                  </h3>
                  <p className="text-xs text-emerald-50">
                    {currentNotification.planTitle}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowNotification(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Welcome Message */}
              {currentNotification.welcomeMessage && (
                <div className="rounded-xl bg-blue-50 border border-blue-200 p-4">
                  <p className="text-sm text-blue-900 leading-relaxed whitespace-pre-wrap">
                    {currentNotification.welcomeMessage}
                  </p>
                </div>
              )}

              {/* Quick Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 text-center">
                  <p className="text-xs font-semibold text-zinc-600 mb-1">
                    {lang === 'ar' ? 'عدد الحسابات' : 'Accounts'}
                  </p>
                  <p className="text-2xl font-bold text-blue-700">
                    {currentNotification.accounts?.length || 1}
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 text-center">
                  <p className="text-xs font-semibold text-zinc-600 mb-1">
                    {lang === 'ar' ? 'المدة' : 'Duration'}
                  </p>
                  <p className="text-2xl font-bold text-emerald-600">
                    {currentNotification.durationDays}{' '}
                    <span className="text-sm">{lang === 'ar' ? 'يوم' : 'days'}</span>
                  </p>
                </div>
              </div>

              {/* CTA Button */}
              <button
                onClick={() => {
                  setShowNotification(false);
                  setActiveTab('active');
                }}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold text-sm hover:from-blue-700 hover:to-blue-800 transition-all shadow-lg hover:shadow-xl"
              >
                {lang === 'ar' ? '🔓 عرض التفاصيل والأكواد' : '🔓 View Details & Codes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
