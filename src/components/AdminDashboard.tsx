import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  GripVertical,
  LineChart,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Tag,
  ToggleLeft,
  ToggleRight,
  Megaphone,
  Trash2,
  Upload,
  User,
  Users,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import {
  buildYouTubeEmbedUrl,
  DEFAULT_HERO_YOUTUBE_URL,
  extractYouTubeVideoId,
  inferHeroMediaType,
  LEGACY_DEFAULT_HERO_VIDEO,
  normalizeHeroMediaInput,
} from '../lib/heroMedia';
import { api, setAdminToken } from '../lib/api';
import { useI18n } from '../lib/i18nWrapper';
import { AdminAccountsManager } from './AdminAccountsManager';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import type {
  AccountCredentials,
  AdminOverviewData,
  ClientOrderView,
  PlanCategory,
  PlatformSettings,
  PromoCode,
  SubscriptionPlan,
  SupportedCurrency,
  UserProfile,
} from '../types';
import {
  CURRENCY_META,
  DEFAULT_CURRENCY_RATES,
  formatCurrency,
  normalizeCurrency,
  normalizeCurrencyRates,
} from '../lib/currency';
import { BinanceQrDisplay } from './BinanceQrDisplay';
import { BrandMark } from './BrandMark';
import { LanguageSwitcher } from './LanguageSwitcher';

type AdminModule = 'overview' | 'analytics' | 'plans' | 'orders' | 'accounts' | 'chats' | 'promos' | 'settings';

interface AdminDashboardProps {
  user: UserProfile;
  onBackToStore: () => void;
  onDataUpdated: () => void;
  onAdminUpdated?: (updated: UserProfile) => void;
  onLogout: () => void;
}



export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onBackToStore,
  onDataUpdated,
  onAdminUpdated,
  onLogout,
}) => {
  const { t, isRtl, translatePlan } = useI18n();
  const [activeModule, setActiveModule] = useState<AdminModule>('overview');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [orders, setOrders] = useState<ClientOrderView[]>([]);
  
  // New Client Chat System
  const [clientChats, setClientChats] = useState<Array<{
    clientAccountId: string;
    clientName: string;
    clientEmail: string;
    lastMessage?: string;
    lastMessageAt?: string;
    unreadByAdmin: number;
    hasActiveSubscription: boolean;
    accountStatus: 'pending_activation' | 'active' | 'suspended';
  }>>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [selectedChatThread, setSelectedChatThread] = useState<{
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
  } | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [settingsForm, setSettingsForm] = useState<PlatformSettings>({
    brandName: 'Maxxstram',
    binancePayId: '',
    binanceWalletNote: '',
    binanceQrImageUrl: '',
    telegramUrl: '',
    youtubeUrl: '',
    facebookUrl: '',
    supportEmail: '',
    promoBannerEnabled: true,
    promoBannerTitle: '',
    heroMediaUrl: DEFAULT_HERO_YOUTUBE_URL,
    heroMediaType: 'youtube',
    heroMediaUpdatedAt: 0,
    currency: 'USD',
    currencyRates: { ...DEFAULT_CURRENCY_RATES },
    paypalEnabled: false,
    paypalMode: 'sandbox',
    paypalClientId: '',
    paypalClientSecret: '',
    paypalHasSecret: false,
  });
  const [youtubeEmbedDraft, setYoutubeEmbedDraft] = useState('');
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoPercent, setNewPromoPercent] = useState('15');
  const [newPromoActive, setNewPromoActive] = useState(true);
  const [savingPromo, setSavingPromo] = useState(false);
  const [togglingBanner, setTogglingBanner] = useState(false);
  const [fetchingRates, setFetchingRates] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bannerError, setBannerError] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState('');

  // Orders Verification State
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending' | 'active' | 'rejected'>('all');
  const [selectedOrder, setSelectedOrder] = useState<ClientOrderView | null>(null);
  const [verifyAccounts, setVerifyAccounts] = useState<Partial<AccountCredentials>[]>([]);
  const [verifyNote, setVerifyNote] = useState('');
  const [verifyGuide, setVerifyGuide] = useState('');
  const [verifyWelcomeMsg, setVerifyWelcomeMsg] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [deleteOrderTarget, setDeleteOrderTarget] = useState<ClientOrderView | null>(null);
  const [deleteOrderCode, setDeleteOrderCode] = useState('');
  const [deleteOrderError, setDeleteOrderError] = useState('');
  const [deletingOrder, setDeletingOrder] = useState(false);
  const [resetRevenueModalOpen, setResetRevenueModalOpen] = useState(false);
  const [resetRevenueCode, setResetRevenueCode] = useState('');
  const [resetRevenueError, setResetRevenueError] = useState('');
  const [resettingRevenue, setResettingRevenue] = useState(false);

  // Plan Editor Modal State
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planTitle, setPlanTitle] = useState('');
  const [planSubtitle, setPlanSubtitle] = useState('');
  const [planCategory, setPlanCategory] = useState<PlanCategory>('popular');
  const [planPrice, setPlanPrice] = useState('49');
  const [planDuration, setPlanDuration] = useState('365');
  const [planDisplayOrder, setPlanDisplayOrder] = useState('1');
  const [planChannels, setPlanChannels] = useState('14000');
  const [planVod, setPlanVod] = useState('45000');
  const [planQuality, setPlanQuality] = useState('4K HDR');
  const [planDevices, setPlanDevices] = useState('1');
  const [planImage, setPlanImage] = useState('');
  const [planFeaturesText, setPlanFeaturesText] = useState('');
  const [planActive, setPlanActive] = useState(true);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planModalError, setPlanModalError] = useState('');
  const [planCategoryFilter, setPlanCategoryFilter] = useState<'all' | PlanCategory>('all');
  const [reorderingPlans, setReorderingPlans] = useState(false);
  const [draggedPlanId, setDraggedPlanId] = useState<string | null>(null);
  const [dragOverPlanId, setDragOverPlanId] = useState<string | null>(null);

  // Settings State
  const [savingSettings, setSavingSettings] = useState(false);

  const CATEGORY_ORDER: Record<PlanCategory, number> = {
    top: 0,
    popular: 1,
    new: 2,
    standard: 3,
  };

  const sortPlansList = (list: SubscriptionPlan[]) =>
    [...list].sort((a, b) => {
      const catDiff = (CATEGORY_ORDER[a.category] ?? 9) - (CATEGORY_ORDER[b.category] ?? 9);
      if (catDiff !== 0) return catDiff;
      const orderA =
        typeof a.displayOrder === 'number' && Number.isFinite(a.displayOrder) && a.displayOrder > 0
          ? a.displayOrder
          : 999;
      const orderB =
        typeof b.displayOrder === 'number' && Number.isFinite(b.displayOrder) && b.displayOrder > 0
          ? b.displayOrder
          : 999;
      if (orderA !== orderB) return orderA - orderB;
      return (a.createdAt || '').localeCompare(b.createdAt || '');
    });

  const getNextDisplayOrder = (category: PlanCategory) => {
    const inCat = (plans || []).filter((p) => p.category === category);
    if (inCat.length === 0) return 1;
    const maxOrder = Math.max(...inCat.map((p) => Number(p.displayOrder) || 0));
    return maxOrder + 1;
  };

  // Image Upload Handler with automatic client-side resize/compression
  const handlePlanImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPlanModalError('');

    if (!file.type.startsWith('image/')) {
      setPlanModalError('Please upload a valid image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPlanModalError('Image size must be less than 5MB');
      return;
    }

    try {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = objectUrl;
      });

      const maxDim = 800;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        throw new Error('Canvas unavailable');
      }
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(objectUrl);

      let compressed = canvas.toDataURL('image/webp', 0.82);
      if (!compressed.startsWith('data:image/webp')) {
        compressed = canvas.toDataURL('image/jpeg', 0.82);
      }
      setPlanImage(compressed);
    } catch {
      // Fallback to FileReader for formats like SVG or if canvas fails
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPlanImage(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Account Update State
  const [accountName, setAccountName] = useState(user.name);
  const [accountEmail, setAccountEmail] = useState(user.email);
  const [accountCurrentPassword, setAccountCurrentPassword] = useState('');
  const [accountNewPassword, setAccountNewPassword] = useState('');
  const [updatingAccount, setUpdatingAccount] = useState(false);

  const categoryName = (cat: PlanCategory) => {
    if (cat === 'top') return t('cat.top');
    if (cat === 'popular') return t('cat.popular');
    if (cat === 'new') return t('cat.new');
    return t('cat.standard');
  };

  const loadAllAdminData = async () => {
    setLoading(true);
    setBannerError('');
    try {
      const [ovRes, plRes, ordRes, clientChatsRes, promoRes, bootRes] = await Promise.all([
        api.getAdminOverview(),
        api.getAdminPlans(),
        api.getAdminOrders(),
        api.adminGetClientChats(),
        api.getAdminPromos(),
        api.getBootstrap(),
      ]);
      setOverview(ovRes.overview);
      setPlans(sortPlansList(plRes.plans || []));
      setOrders(ordRes.orders);
      setClientChats(clientChatsRes.chats);
      setPromos(promoRes.promos);
      if (clientChatsRes.chats.length > 0 && !selectedClientId) {
        setSelectedClientId(clientChatsRes.chats[0].clientAccountId);
      }
      setSettingsForm(bootRes.settings);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to load admin dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAdminData();
  }, []);

  useEffect(() => {
    if (activeModule !== 'chats') return;
    const timer = window.setInterval(async () => {
      try {
        const res = await api.adminGetClientChats();
        setClientChats(res.chats);
      } catch (err) {
        console.error('Failed to refresh chats:', err);
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [activeModule]);

  // Load selected client chat thread
  useEffect(() => {
    if (!selectedClientId || activeModule !== 'chats') return;
    
    const loadThread = async () => {
      try {
        const res = await api.adminGetClientChatThread(selectedClientId);
        setSelectedChatThread(res.thread);
      } catch (err) {
        console.error('Failed to load chat thread:', err);
      }
    };
    
    loadThread();
    const timer = window.setInterval(loadThread, 3000);
    return () => window.clearInterval(timer);
  }, [selectedClientId, activeModule]);

  const notifySuccess = (msg: string) => {
    setBannerSuccess(msg);
    window.setTimeout(() => setBannerSuccess(''), 3500);
  };

  // Plan CRUD handlers
  const openCreatePlanModal = () => {
    setEditingPlanId(null);
    setPlanModalError('');
    setPlanTitle('');
    setPlanSubtitle('');
    setPlanCategory('popular');
    setPlanPrice('45');
    setPlanDuration('365');
    setPlanDisplayOrder(String(getNextDisplayOrder('popular')));
    setPlanChannels('12000');
    setPlanVod('40000');
    setPlanQuality('4K Ultra HD');
    setPlanDevices('1');
    setPlanImage('');
    setPlanFeaturesText(
      'Stable year-round streaming\nAll Smart TVs & mobile apps\nRenewable directly in account',
    );
    setPlanActive(true);
    setPlanModalOpen(true);
  };

  const openEditPlanModal = (plan: SubscriptionPlan) => {
    setEditingPlanId(plan.id);
    setPlanModalError('');
    setPlanTitle(plan.title);
    setPlanSubtitle(plan.subtitle);
    setPlanCategory(plan.category);
    setPlanPrice(String(plan.priceUsdt));
    setPlanDuration(String(plan.durationDays));
    setPlanDisplayOrder(String(plan.displayOrder || 1));
    setPlanChannels(String(plan.channelsCount));
    setPlanVod(String(plan.vodCount));
    setPlanQuality(plan.quality);
    setPlanDevices(String(plan.devicesCount));
    setPlanImage(plan.imageUrl);
    setPlanFeaturesText(plan.features.join('\n'));
    setPlanActive(plan.active);
    setPlanModalOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlanModalError('');
    setBannerError('');
    const trimmedTitle = planTitle.trim();
    if (!trimmedTitle) {
      setPlanModalError('Plan title is required.');
      return;
    }
    const parsedPrice = Number(planPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setPlanModalError('Price must be greater than 0.');
      return;
    }
    const parsedDuration = Number(planDuration);
    const parsedChannels = Number(planChannels);
    const parsedVod = Number(planVod);
    const parsedDevices = Number(planDevices);
    const parsedOrder = Number(planDisplayOrder);
    setSavingPlan(true);
    try {
      const payload = {
        title: trimmedTitle,
        subtitle: planSubtitle.trim(),
        category: planCategory,
        priceUsdt: parsedPrice,
        durationDays: Number.isFinite(parsedDuration) && parsedDuration >= 1 ? Math.floor(parsedDuration) : 365,
        displayOrder: Number.isFinite(parsedOrder) && parsedOrder >= 1 ? Math.floor(parsedOrder) : 1,
        channelsCount: Number.isFinite(parsedChannels) && parsedChannels >= 0 ? Math.floor(parsedChannels) : 0,
        vodCount: Number.isFinite(parsedVod) && parsedVod >= 0 ? Math.floor(parsedVod) : 0,
        quality: planQuality.trim() || '4K HDR',
        devicesCount: Number.isFinite(parsedDevices) && parsedDevices >= 1 ? Math.floor(parsedDevices) : 1,
        imageUrl: planImage.trim(),
        features: planFeaturesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 12),
        active: planActive,
      };
      if (editingPlanId) {
        const res = await api.updateAdminPlan(editingPlanId, payload);
        setPlans((prev) =>
          sortPlansList(res.plans || prev.map((p) => (p.id === editingPlanId ? res.plan : p))),
        );
        notifySuccess('Plan updated successfully.');
      } else {
        const res = await api.createAdminPlan(payload);
        setPlans((prev) => sortPlansList(res.plans || [...prev, res.plan]));
        notifySuccess('New subscription plan added.');
      }
      setPlanModalOpen(false);
      onDataUpdated();
    } catch (err) {
      setPlanModalError(err instanceof Error ? err.message : 'Unable to save plan.');
    } finally {
      setSavingPlan(false);
    }
  };

  const commitCategoryOrder = async (reorderedInCat: SubscriptionPlan[]) => {
    const previousPlans = plans;
    const orderMap = new Map(reorderedInCat.map((p, idx) => [p.id, idx + 1]));
    setPlans((prev) =>
      sortPlansList(
        prev.map((p) => (orderMap.has(p.id) ? { ...p, displayOrder: orderMap.get(p.id)! } : p)),
      ),
    );
    setReorderingPlans(true);
    setBannerError('');
    try {
      const res = await api.reorderAdminPlans(reorderedInCat.map((p) => p.id));
      if (res.plans) {
        setPlans(sortPlansList(res.plans));
      }
      onDataUpdated();
    } catch (err) {
      setPlans(previousPlans);
      setBannerError(err instanceof Error ? err.message : 'Unable to reorder plans.');
    } finally {
      setReorderingPlans(false);
    }
  };

  const handleMovePlan = async (plan: SubscriptionPlan, direction: 'up' | 'down') => {
    if (reorderingPlans) return;
    const inCat = sortPlansList((plans || []).filter((p) => p.category === plan.category));
    const idx = inCat.findIndex((p) => p.id === plan.id);
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx === -1 || targetIdx < 0 || targetIdx >= inCat.length) return;
    const reordered = [...inCat];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    await commitCategoryOrder(reordered);
  };

  const handleDropPlanOnRow = async (targetPlan: SubscriptionPlan) => {
    const sourceId = draggedPlanId;
    setDraggedPlanId(null);
    setDragOverPlanId(null);
    if (!sourceId || sourceId === targetPlan.id || reorderingPlans) return;
    const sourcePlan = plans.find((p) => p.id === sourceId);
    if (!sourcePlan || sourcePlan.category !== targetPlan.category) return;

    const inCat = sortPlansList((plans || []).filter((p) => p.category === targetPlan.category));
    const fromIdx = inCat.findIndex((p) => p.id === sourceId);
    const toIdx = inCat.findIndex((p) => p.id === targetPlan.id);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;

    const reordered = [...inCat];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    await commitCategoryOrder(reordered);
  };

  const handleDeletePlan = async (id: string) => {
    // طلب تأكيد قبل الحذف
    const plan = plans.find((p) => p.id === id);
    if (!plan) return;
    
    const confirmMessage = t('admin.deletePlanConfirm', { title: plan.title });
    if (!window.confirm(confirmMessage)) {
      return;
    }

    try {
      const res = await api.deleteAdminPlan(id);
      setPlans((prev) => sortPlansList(res.plans || prev.filter((p) => p.id !== id)));
      onDataUpdated();
      notifySuccess('Plan removed.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to delete plan.');
    }
  };

  // Order Verification handlers
  const buildRandomPass = () => Math.random().toString(36).slice(2, 10);
  const buildRandomCode = () => `SH-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;

  const openOrderModal = (order: ClientOrderView) => {
    setSelectedOrder(order);
    const qty = Math.max(1, order.quantity || 1);
    const baseUser = `sp_${order.orderNumber.toLowerCase().replace('-', '')}`;
    const existingList = order.accounts && order.accounts.length > 0 ? order.accounts : [];

    const slots: Partial<AccountCredentials>[] = [];
    for (let i = 0; i < qty; i += 1) {
      const existing = existingList[i];
      const suffix = qty > 1 ? `_${i + 1}` : '';
      slots.push({
        slotIndex: i + 1,
        activationCode:
          existing?.activationCode ||
          (i === 0 && order.activationCode ? order.activationCode : buildRandomCode()),
        xtreamHost:
          existing?.xtreamHost ||
          (i === 0 && order.xtreamHost ? order.xtreamHost : 'http://cdn.maxxstram-tv.com:8080'),
        xtreamUser:
          existing?.xtreamUser ||
          (i === 0 && order.xtreamUser ? order.xtreamUser : `${baseUser}${suffix}`),
        xtreamPass:
          existing?.xtreamPass ||
          (i === 0 && order.xtreamPass ? order.xtreamPass : buildRandomPass()),
        m3uUrl: existing?.m3uUrl || (i === 0 ? order.m3uUrl || '' : ''),
      });
    }
    setVerifyAccounts(slots);
    setVerifyNote(order.adminNote || '');
  };

  const updateVerifyAccountSlot = (
    idx: number,
    field: keyof Omit<AccountCredentials, 'slotIndex'>,
    value: string,
  ) => {
    setVerifyAccounts((prev) =>
      prev.map((slot, i) => (i === idx ? { ...slot, [field]: value } : slot)),
    );
  };

  const handleAutoFillAccounts = () => {
    if (!selectedOrder) return;
    const qty = Math.max(1, selectedOrder.quantity || 1);
    const baseUser = `sp_${selectedOrder.orderNumber.toLowerCase().replace('-', '')}`;
    const defaultHost = verifyAccounts[0]?.xtreamHost || 'http://cdn.maxxstram-tv.com:8080';
    const nextSlots: Partial<AccountCredentials>[] = [];
    for (let i = 0; i < qty; i += 1) {
      const suffix = qty > 1 ? `_${i + 1}` : '';
      nextSlots.push({
        slotIndex: i + 1,
        activationCode: buildRandomCode(),
        xtreamHost: defaultHost,
        xtreamUser: `${baseUser}${suffix}`,
        xtreamPass: buildRandomPass(),
        m3uUrl: '',
      });
    }
    setVerifyAccounts(nextSlots);
  };

  const handleVerifyAction = async (action: 'approve' | 'reject') => {
    if (!selectedOrder) return;
    setVerifying(true);
    setBannerError('');
    try {
      const primary = verifyAccounts[0];
      const res = await api.verifyAdminOrder(selectedOrder.id, {
        action,
        activationCode: primary?.activationCode,
        xtreamHost: primary?.xtreamHost,
        xtreamUser: primary?.xtreamUser,
        xtreamPass: primary?.xtreamPass,
        m3uUrl: primary?.m3uUrl,
        accounts: verifyAccounts,
        adminNote: verifyNote,
        activationGuide: verifyGuide,
        welcomeMessage: verifyWelcomeMsg,
      });
      setOrders((prev) => prev.map((o) => (o.id === res.order.id ? res.order : o)));
      setSelectedOrder(null);
      const ovRes = await api.getAdminOverview();
      setOverview(ovRes.overview);
      onDataUpdated();
      notifySuccess(
        action === 'approve'
          ? 'Payment verified and subscription activated in customer account.'
          : 'Order rejected and customer notified.',
      );
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to update order status.');
    } finally {
      setVerifying(false);
    }
  };

  const handleConfirmResetRevenue = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = resetRevenueCode.trim();
    if (!code) {
      setResetRevenueError('Veuillez saisir le code de sécurité.');
      return;
    }
    setResettingRevenue(true);
    setResetRevenueError('');
    try {
      await api.resetAdminRevenue(code);
      setResetRevenueModalOpen(false);
      setResetRevenueCode('');
      await loadAllAdminData();
      onDataUpdated();
      notifySuccess('Revenus et abonnements réinitialisés à 0.');
    } catch (err) {
      setResetRevenueError(err instanceof Error ? err.message : 'Code de sécurité incorrect.');
    } finally {
      setResettingRevenue(false);
    }
  };

  const openDeleteOrderModal = (order: ClientOrderView) => {
    setDeleteOrderTarget(order);
    setDeleteOrderCode('');
    setDeleteOrderError('');
  };

  const handleConfirmDeleteOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteOrderTarget) return;
    const code = deleteOrderCode.trim();
    if (!code) {
      setDeleteOrderError('Veuillez saisir le code de sécurité.');
      return;
    }
    setDeletingOrder(true);
    setDeleteOrderError('');
    try {
      await api.deleteAdminOrder(deleteOrderTarget.id, code);
      setOrders((prev) => prev.filter((o) => o.id !== deleteOrderTarget.id));
      if (selectedOrder?.id === deleteOrderTarget.id) {
        setSelectedOrder(null);
      }
      setDeleteOrderTarget(null);
      setDeleteOrderCode('');
      onDataUpdated();
      notifySuccess(`Commande ${deleteOrderTarget.orderNumber} supprimée de la base de données.`);
    } catch (err) {
      setDeleteOrderError(err instanceof Error ? err.message : 'Code de sécurité incorrect.');
    } finally {
      setDeletingOrder(false);
    }
  };

  // Promo Codes & Storefront Banner handlers
  const handleToggleBannerEnabled = async () => {
    setTogglingBanner(true);
    setBannerError('');
    const nextVal = settingsForm.promoBannerEnabled === false;
    try {
      const res = await api.updateAdminSettings({
        promoBannerEnabled: nextVal,
        promoBannerTitle: settingsForm.promoBannerTitle || '',
      });
      setSettingsForm(res.settings);
      onDataUpdated();
      notifySuccess(
        nextVal
          ? 'Storefront promo card is now visible when active promo codes exist.'
          : 'Storefront promo card is now hidden.',
      );
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to update promo banner.');
    } finally {
      setTogglingBanner(false);
    }
  };

  const handleSaveBannerTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    setTogglingBanner(true);
    setBannerError('');
    try {
      const res = await api.updateAdminSettings({
        promoBannerEnabled: settingsForm.promoBannerEnabled !== false,
        promoBannerTitle: settingsForm.promoBannerTitle || '',
      });
      setSettingsForm(res.settings);
      onDataUpdated();
      notifySuccess('Promo banner settings saved.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to save promo banner title.');
    } finally {
      setTogglingBanner(false);
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromoCode.trim()) return;
    setSavingPromo(true);
    setBannerError('');
    try {
      const res = await api.createAdminPromo({
        code: newPromoCode.trim().toUpperCase(),
        discountPercent: Number(newPromoPercent) || 10,
        active: newPromoActive,
      });
      setPromos((prev) => [res.promo, ...prev]);
      setNewPromoCode('');
      setNewPromoPercent('15');
      setNewPromoActive(true);
      onDataUpdated();
      notifySuccess(`Promo code ${res.promo.code} created.`);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to create promo code.');
    } finally {
      setSavingPromo(false);
    }
  };

  const handleTogglePromoActive = async (promo: PromoCode) => {
    setBannerError('');
    try {
      const res = await api.updateAdminPromo(promo.id, { active: !promo.active });
      setPromos((prev) => prev.map((p) => (p.id === promo.id ? res.promo : p)));
      onDataUpdated();
      notifySuccess(
        res.promo.active
          ? `Promo code ${res.promo.code} activated.`
          : `Promo code ${res.promo.code} disabled.`,
      );
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to update promo code.');
    }
  };

  const handleDeletePromo = async (id: string) => {
    // تأكيد الحذف من الأدمن
    if (!window.confirm(t('admin.confirmDeletePromo') || 'Delete this promo code?')) {
      return;
    }
    
    setBannerError('');
    try {
      // 1. حذف الكود من الداتابيز
      await api.deleteAdminPromo(id);
      
      // 2. حذف من الكاش المحلي
      setPromos((prev) => prev.filter((p) => p.id !== id));
      
      // 3. إعادة تحميل البيانات (يُحدّث activePromos في App.tsx)
      // هذا يضمن اختفاء الكود من اللافتة فوراً
      onDataUpdated();
      
      notifySuccess('Promo code deleted completely.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to delete promo code.');
    }
  };

  const handlePublishPromoToBanner = async (promo: PromoCode) => {
    setBannerError('');
    try {
      // 1. تفعيل الكود إن لم يكن مفعلاً
      let activePromo = promo;
      if (!promo.active) {
        const toggled = await api.updateAdminPromo(promo.id, { active: true });
        activePromo = toggled.promo;
        setPromos((prev) => prev.map((p) => (p.id === promo.id ? activePromo : p)));
      }
      // 2. تشغيل البانر + ضبط عنوانه باسم الكود
      const res = await api.updateAdminSettings({
        promoBannerEnabled: true,
        promoBannerTitle: settingsForm.promoBannerTitle || '',
      });
      setSettingsForm(res.settings);
      onDataUpdated();
      notifySuccess(`${activePromo.code} ${t('admin.promoPublishedSuccess')}`);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to publish promo to banner.');
    }
  };

  // Settings handlers
  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setBannerError('Please upload a valid image file for QR.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setBannerError('QR image size must be less than 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const nextForm: PlatformSettings = {
          ...settingsForm,
          binanceQrImageUrl: reader.result,
        };
        setSettingsForm(nextForm);
        setSavingSettings(true);
        setBannerError('');
        try {
          const res = await api.updateAdminSettings(nextForm);
          setSettingsForm(res.settings);
          onDataUpdated();
          notifySuccess('Custom QR code uploaded and saved.');
        } catch (err) {
          setBannerError(err instanceof Error ? err.message : 'Unable to save QR code.');
        } finally {
          setSavingSettings(false);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetQr = async () => {
    const nextForm: PlatformSettings = {
      ...settingsForm,
      binanceQrImageUrl: '/assets/aistudio/1000010285_aef5f1b1.jpg',
    };
    setSettingsForm(nextForm);
    setSavingSettings(true);
    setBannerError('');
    try {
      const res = await api.updateAdminSettings(nextForm);
      setSettingsForm(res.settings);
      onDataUpdated();
      notifySuccess('Default QR code restored.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to reset QR code.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleHeroMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const maxBytes = 3 * 1024 * 1024; // 3 MB max for base64 DB upload (Vercel 4.5 MB body limit)
    if (file.size > maxBytes) {
      setBannerError(
        'File exceeds 3 MB direct upload limit. For large 4K videos, paste a direct MP4/GIF URL instead.',
      );
      return;
    }
    const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');
    const isImage = !isGif && file.type.startsWith('image/');
    const mediaType: 'video' | 'gif' | 'image' = isGif ? 'gif' : isImage ? 'image' : 'video';
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const nextForm: PlatformSettings = {
          ...settingsForm,
          heroMediaUrl: reader.result,
          heroMediaType: mediaType,
        };
        setSettingsForm(nextForm);
        setSavingSettings(true);
        setBannerError('');
        try {
          const res = await api.updateAdminSettings(nextForm);
          setSettingsForm(res.settings);
          onDataUpdated();
          notifySuccess('Hero media uploaded and saved.');
        } catch (err) {
          setBannerError(err instanceof Error ? err.message : 'Unable to save hero media.');
        } finally {
          setSavingSettings(false);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetHeroMedia = async () => {
    setSavingSettings(true);
    setBannerError('');
    try {
      const nextForm: PlatformSettings = {
        ...settingsForm,
        heroMediaUrl: DEFAULT_HERO_YOUTUBE_URL,
        heroMediaType: 'youtube',
      };
      const res = await api.updateAdminSettings(nextForm);
      setSettingsForm(res.settings);
      setYoutubeEmbedDraft('');
      onDataUpdated();
      notifySuccess('Hero media reset to default YouTube video and old media cleared from database & cache.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to reset hero media.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setBannerError('');
    try {
      const res = await api.updateAdminSettings(settingsForm);
      setSettingsForm(res.settings);
      onDataUpdated();
      notifySuccess('Payment & Telegram settings saved.');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountCurrentPassword) {
      setBannerError(t('admin.accountUpdateError') + ': Current password is required');
      return;
    }
    setUpdatingAccount(true);
    setBannerError('');
    setBannerSuccess('');
    try {
      const res = await api.updateAccount(
        {
          name: accountName,
          email: accountEmail,
          currentPassword: accountCurrentPassword,
          newPassword: accountNewPassword || undefined,
        },
        true,
      );

      // Update token if provided
      if (res.token) {
        setAdminToken(res.token);
      }
      if (res.user) {
        setAccountName(res.user.name);
        setAccountEmail(res.user.email);
        onAdminUpdated?.(res.user);
      }
      
      // Clear password fields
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

  // Client Chat handlers
  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await api.adminReplyToClient(selectedClientId, replyText.trim());
      setSelectedChatThread(res.thread);
      setReplyText('');
      // Refresh chat list
      const listRes = await api.adminGetClientChats();
      setClientChats(listRes.chats);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to send reply.');
    } finally {
      setSendingReply(false);
    }
  };

  const filteredOrders = (orders || []).filter((o) =>
    orderFilter === 'all' ? true : o.status === orderFilter,
  );
  const totalUnreadChats = (clientChats || []).reduce((sum, c) => sum + c.unreadByAdmin, 0);

  const navItems: { id: AdminModule; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: t('admin.navOverview'), icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'analytics', label: 'Analytics', icon: <LineChart className="h-4 w-4" /> },
    { id: 'plans', label: t('admin.navPlans'), icon: <Package className="h-4 w-4" /> },
    {
      id: 'orders',
      label: t('admin.navOrders'),
      icon: <CreditCard className="h-4 w-4" />,
      badge: overview?.subscriptions.pendingCount || 0,
    },
    {
      id: 'accounts',
      label: isRtl ? 'حسابات العملاء' : 'Client Accounts',
      icon: <Users className="h-4 w-4" />,
    },
    {
      id: 'chats',
      label: t('admin.navChats'),
      icon: <MessageSquare className="h-4 w-4" />,
      badge: totalUnreadChats,
    },
    {
      id: 'promos',
      label: t('admin.navPromos'),
      icon: <Tag className="h-4 w-4" />,
      badge: (promos || []).filter((p) => p.active).length,
    },
    { id: 'settings', label: t('admin.navSettings'), icon: <Settings className="h-4 w-4" /> },
  ];

  const maxDailyVisitors = Math.max(
    1,
    ...(overview?.visitors.dailySeries.map((d) => d.count) || [1]),
  );

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#FAFAFA] text-[#111827] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-[272px] shrink-0 border-b lg:border-b-0 lg:border-e border-zinc-200 bg-white flex flex-col justify-between">
        <div className="min-w-0">
          <div className="border-b border-zinc-200 px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandMark brandName={settingsForm.brandName} size="sm" />
              <div className="border-s border-zinc-200 ps-2.5 min-w-0">
                <p className="text-[11px] font-semibold text-blue-700 leading-tight">{t('admin.console')}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onBackToStore}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 px-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
              >
                {isRtl ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowLeft className="h-3.5 w-3.5" />}
                <span>{t('admin.store')}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                aria-label={t('admin.signOut')}
                className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <nav className="p-2.5 sm:p-3 flex lg:flex-col overflow-x-auto gap-1.5 lg:gap-1 max-w-full">
            {navItems.map((item) => {
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveModule(item.id)}
                  className={`flex items-center justify-between gap-2.5 sm:gap-3 rounded-xl px-3 sm:px-3.5 py-2 sm:py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block border-t border-zinc-200 p-4 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-zinc-900 truncate">{user.name}</p>
            <p className="font-mono text-[11px] text-zinc-500 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t('admin.signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 w-full flex flex-col">
        {/* Top Bar Contract */}
        <header className="border-b border-zinc-200 bg-white px-4 sm:px-6 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
          <div className="text-xs text-zinc-500 min-w-0 truncate">
            {t('admin.breadcrumbPrefix')} /{' '}
            <span className="font-semibold text-zinc-900">
              {navItems.find((n) => n.id === activeModule)?.label}
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={loadAllAdminData}
              className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 sm:px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{t('admin.refreshData')}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full min-w-0 p-4 sm:p-6 space-y-6 max-w-full overflow-x-hidden">
          {bannerError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {bannerError}
            </div>
          )}
          {bannerSuccess && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {bannerSuccess}
            </div>
          )}

          {loading && !overview ? (
            <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center text-sm text-zinc-500">
              {t('admin.loading')}
            </div>
          ) : (
            <>
              {/* MODULE 0: FULL ANALYTICS DASHBOARD */}
              {activeModule === 'analytics' && (
                <AnalyticsDashboard />
              )}

              {/* MODULE 1: ANALYTICS & VISITORS */}
              {activeModule === 'overview' && overview && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold text-zinc-900">
                        {t('admin.overviewTitle')}
                      </h2>
                      <p className="text-xs text-zinc-500 mt-1">{t('admin.overviewDesc')}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        {t('admin.permanentLedgerBadge')}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setResetRevenueCode('');
                          setResetRevenueError('');
                          setResetRevenueModalOpen(true);
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Reset à 0</span>
                      </button>
                    </div>
                  </div>

                  {/* Permanent Revenue & Activated Subscriptions KPIs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/70 to-white p-5">
                      <p className="text-xs font-medium text-blue-800">{t('admin.totalRevenue')}</p>
                      <p className="mt-2 font-mono text-3xl font-extrabold text-blue-700 tabular-nums">
                        {formatCurrency(overview.subscriptions.totalRevenueUsdt, settingsForm, { forceDecimals: true })}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        {normalizeCurrency(settingsForm.currency)} · {t('admin.confirmed')}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
                      <p className="text-xs font-medium text-zinc-500">{t('admin.totalSold')}</p>
                      <p className="mt-2 font-mono text-3xl font-bold text-zinc-900 tabular-nums">
                        {overview.subscriptions.totalSold.toLocaleString()}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-500">{t('admin.permanentCountNote')}</p>
                    </div>
                    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
                      <p className="text-xs font-medium text-zinc-500">{t('admin.activeSubscriptions')}</p>
                      <p className="mt-2 font-mono text-3xl font-bold text-emerald-700 tabular-nums">
                        {(overview.subscriptions.currentlyActiveCount ?? overview.subscriptions.activeCount).toLocaleString()}
                      </p>
                      <p className="mt-1 text-[11px] text-emerald-700 font-medium">{t('admin.liveNow')}</p>
                    </div>
                    <div className="rounded-2xl border border-zinc-200 bg-white p-5 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium text-zinc-500">{t('admin.pendingVerification')}</p>
                        <p className="mt-2 font-mono text-3xl font-bold text-amber-600 tabular-nums">
                          {overview.subscriptions.pendingCount.toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveModule('orders')}
                        className="text-xs font-semibold text-blue-700 hover:underline shrink-0"
                      >
                        {t('admin.reviewNow')}
                      </button>
                    </div>
                  </div>

                  {/* Permanent Activated Subscriptions Breakdown */}
                  <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-4">
                      <div>
                        <h3 className="font-display text-base font-bold text-zinc-900">
                          {t('admin.activatedLedgerTitle')}
                        </h3>
                        <p className="text-xs text-zinc-500 mt-0.5">{t('admin.activatedLedgerDesc')}</p>
                      </div>
                      <span className="font-mono text-xs font-bold text-blue-700 tabular-nums">
                        {overview.subscriptions.totalSold} · {formatCurrency(overview.subscriptions.totalRevenueUsdt, settingsForm, { forceDecimals: true, showCode: true })}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-zinc-50 text-xs font-semibold text-zinc-500 border-b border-zinc-200">
                          <tr>
                            <th className="px-4 py-3 text-start">{t('admin.colOrder')}</th>
                            <th className="px-4 py-3 text-start">{t('admin.colPlan')}</th>
                            <th className="px-4 py-3 text-start">{t('admin.colCustomer')}</th>
                            <th className="px-4 py-3 text-start">{t('admin.colAmount')}</th>
                            <th className="px-4 py-3 text-end">{t('admin.colDate')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {(overview.subscriptions.recentActivatedSubscriptions || []).length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-8 text-center text-xs text-zinc-500">
                                {t('admin.noActivatedYet')}
                              </td>
                            </tr>
                          ) : (
                            (overview.subscriptions.recentActivatedSubscriptions || []).map((item) => (
                              <tr key={item.orderId} className="hover:bg-zinc-50/70">
                                <td className="px-4 py-3 font-mono text-xs font-semibold text-zinc-900 whitespace-nowrap">
                                  {item.orderNumber}
                                </td>
                                <td className="px-4 py-3 text-xs font-medium text-zinc-800">
                                  {item.planTitle}
                                </td>
                                <td className="px-4 py-3 text-xs text-zinc-600">
                                  {item.userName || item.userEmail || '—'}
                                </td>
                                <td className="px-4 py-3 font-mono text-xs font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                                  +{formatCurrency(Number(item.amountUsdt), settingsForm, { forceDecimals: true, showCode: true })}
                                </td>
                                <td className="px-4 py-3 text-end font-mono text-xs text-zinc-500 whitespace-nowrap">
                                  {new Date(item.activatedAt).toLocaleDateString()}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 2: SUBSCRIPTION CATALOG MANAGEMENT */}
              {activeModule === 'plans' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-zinc-900">
                        {t('admin.plansTitle')}
                      </h2>
                      <p className="text-xs text-zinc-500 mt-1">{t('admin.plansDesc')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={openCreatePlanModal}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{t('admin.addNewPlan')}</span>
                    </button>
                  </div>

                  {/* Category Filter Pills */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-zinc-200/60 p-1">
                      {(['all', 'top', 'popular', 'new', 'standard'] as const).map((cat) => {
                        const count =
                          cat === 'all'
                            ? (plans || []).length
                            : (plans || []).filter((p) => p.category === cat).length;
                        const active = planCategoryFilter === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setPlanCategoryFilter(cat)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                              active
                                ? 'bg-white text-zinc-900 shadow-sm'
                                : 'text-zinc-600 hover:text-zinc-900'
                            }`}
                          >
                            <span>{cat === 'all' ? t('admin.filterAll') : categoryName(cat)}</span>
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono ${
                                active ? 'bg-blue-100 text-blue-700' : 'bg-zinc-300/70 text-zinc-700'
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {reorderingPlans && (
                      <span className="text-xs font-medium text-blue-700">
                        {t('admin.saving')}...
                      </span>
                    )}
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                    <div className="overflow-x-auto">
                      <table className="w-full text-start text-sm">
                        <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                          <tr>
                            <th className="px-4 py-3 text-start"># / Ordre</th>
                            <th className="px-4 py-3 text-start">{t('admin.colPlan')}</th>
                            <th className="px-4 py-3 text-start">{t('admin.colCategory')}</th>
                            <th className="px-4 py-3 text-start">{t('admin.colPrice')}</th>
                            <th className="px-4 py-3 text-start">{t('admin.colChannelsVod')}</th>
                            <th className="px-4 py-3 text-start">{t('admin.colSales')}</th>
                            <th className="px-4 py-3 text-start">{t('admin.colStatus')}</th>
                            <th className="px-4 py-3 text-end">{t('admin.colActions')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {(() => {
                            const sortedAll = sortPlansList(plans || []);
                            const visiblePlans =
                              planCategoryFilter === 'all'
                                ? sortedAll
                                : sortedAll.filter((p) => p.category === planCategoryFilter);
                            const draggedSource = draggedPlanId
                              ? sortedAll.find((p) => p.id === draggedPlanId)
                              : null;

                            return visiblePlans.map((rawPlan) => {
                              const localized = translatePlan(rawPlan);
                              const sameCatPlans = sortedAll.filter(
                                (p) => p.category === rawPlan.category,
                              );
                              const catIdx = sameCatPlans.findIndex((p) => p.id === rawPlan.id);
                              const isFirstInCat = catIdx <= 0;
                              const isLastInCat = catIdx === sameCatPlans.length - 1;
                              const canDropHere =
                                Boolean(draggedSource) &&
                                draggedSource?.id !== rawPlan.id &&
                                draggedSource?.category === rawPlan.category;

                              return (
                                <tr
                                  key={rawPlan.id}
                                  draggable={!reorderingPlans}
                                  onDragStart={(e) => {
                                    setDraggedPlanId(rawPlan.id);
                                    e.dataTransfer.effectAllowed = 'move';
                                  }}
                                  onDragOver={(e) => {
                                    if (canDropHere) {
                                      e.preventDefault();
                                      e.dataTransfer.dropEffect = 'move';
                                      if (dragOverPlanId !== rawPlan.id) {
                                        setDragOverPlanId(rawPlan.id);
                                      }
                                    }
                                  }}
                                  onDragLeave={() => {
                                    if (dragOverPlanId === rawPlan.id) {
                                      setDragOverPlanId(null);
                                    }
                                  }}
                                  onDrop={(e) => {
                                    e.preventDefault();
                                    handleDropPlanOnRow(rawPlan);
                                  }}
                                  onDragEnd={() => {
                                    setDraggedPlanId(null);
                                    setDragOverPlanId(null);
                                  }}
                                  className={`transition-colors ${
                                    draggedPlanId === rawPlan.id
                                      ? 'opacity-50 bg-blue-50/40'
                                      : dragOverPlanId === rawPlan.id && canDropHere
                                        ? 'bg-blue-50 ring-2 ring-inset ring-blue-400'
                                        : 'hover:bg-zinc-50/70'
                                  }`}
                                >
                                  <td className="px-4 py-3 font-mono text-xs font-semibold text-zinc-500 tabular-nums whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      <span
                                        className="cursor-grab active:cursor-grabbing text-zinc-400 hover:text-zinc-600"
                                        title="Drag to reorder"
                                      >
                                        <GripVertical className="h-3.5 w-3.5" />
                                      </span>
                                      <span className="min-w-[24px]">#{rawPlan.displayOrder || 1}</span>
                                      <div className="inline-flex items-center gap-0.5 ms-1">
                                        <button
                                          type="button"
                                          disabled={isFirstInCat || reorderingPlans}
                                          onClick={() => handleMovePlan(rawPlan, 'up')}
                                          className="inline-flex h-6 w-6 items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30 disabled:pointer-events-none"
                                          title="Move up"
                                          aria-label="Move up"
                                        >
                                          <ArrowUp className="h-3 w-3" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={isLastInCat || reorderingPlans}
                                          onClick={() => handleMovePlan(rawPlan, 'down')}
                                          className="inline-flex h-6 w-6 items-center justify-center rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30 disabled:pointer-events-none"
                                          title="Move down"
                                          aria-label="Move down"
                                        >
                                          <ArrowDown className="h-3 w-3" />
                                        </button>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                      <img
                                        src={rawPlan.imageUrl}
                                        alt={localized.title}
                                        referrerPolicy="no-referrer"
                                        className="h-10 w-16 rounded-lg border border-zinc-200 bg-zinc-950 object-contain shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <p className="font-semibold text-zinc-900 truncate max-w-[220px]">
                                          {localized.title}
                                        </p>
                                        <p className="text-xs text-zinc-500">{localized.quality}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-xs font-medium text-zinc-700 whitespace-nowrap">
                                    {categoryName(rawPlan.category)}
                                  </td>
                                  <td className="px-4 py-3 font-mono font-bold text-zinc-900 tabular-nums whitespace-nowrap">
                                    {formatCurrency(rawPlan.priceUsdt, settingsForm)}
                                  </td>
                                  <td className="px-4 py-3 font-mono text-xs text-zinc-600 tabular-nums whitespace-nowrap">
                                    +{rawPlan.channelsCount.toLocaleString()} / +
                                    {rawPlan.vodCount.toLocaleString()}
                                  </td>
                                  <td className="px-4 py-3 font-mono text-xs font-semibold text-zinc-900 tabular-nums">
                                    {rawPlan.salesCount}
                                  </td>
                                  <td className="px-4 py-3 text-xs whitespace-nowrap">
                                    <span
                                      className={`font-semibold ${
                                        rawPlan.active ? 'text-emerald-700' : 'text-zinc-400'
                                      }`}
                                    >
                                      {rawPlan.active ? t('admin.visible') : t('admin.hidden')}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-end whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => openEditPlanModal(rawPlan)}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                                        aria-label={t('admin.editPlanTitle')}
                                      >
                                        <Edit3 className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeletePlan(rawPlan.id)}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                                        aria-label={t('admin.deletePlan')}
                                        title={t('admin.deletePlan')}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            });
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 3: PAYMENT VERIFICATION & ORDERS */}
              {activeModule === 'orders' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-zinc-900">
                        {t('admin.ordersTitle')}
                      </h2>
                      <p className="text-xs text-zinc-500 mt-1">{t('admin.ordersDesc')}</p>
                    </div>

                    <div className="w-full sm:w-auto flex flex-wrap items-center gap-1 rounded-xl bg-zinc-200/60 p-1">
                      {(
                        [
                          { id: 'all', label: t('admin.filterAll') },
                          { id: 'pending', label: t('admin.filterPending') },
                          { id: 'active', label: t('admin.filterActive') },
                          { id: 'rejected', label: t('admin.filterRejected') },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setOrderFilter(tab.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            orderFilter === tab.id
                              ? 'bg-white text-zinc-900 shadow-sm'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
                      {t('admin.noOrdersFilter')}
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                      <div className="overflow-x-auto">
                        <table className="w-full text-start text-sm">
                          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                            <tr>
                              <th className="px-4 py-3 text-start">{t('admin.colOrderNum')}</th>
                              <th className="px-4 py-3 text-start">{t('admin.colCustomer')}</th>
                              <th className="px-4 py-3 text-start">{t('admin.colPlan')}</th>
                              <th className="px-4 py-3 text-start">{t('admin.colAmount')}</th>
                              <th className="px-4 py-3 text-start">{t('admin.colTxId')}</th>
                              <th className="px-4 py-3 text-start">{t('admin.colStatus')}</th>
                              <th className="px-4 py-3 text-end">{t('admin.colVerify')}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100">
                            {filteredOrders.map((order) => (
                              <tr key={order.id} className="hover:bg-zinc-50/70">
                                <td className="px-4 py-3 font-mono text-xs font-bold text-zinc-900 whitespace-nowrap">
                                  {order.orderNumber}
                                  {order.isRenewal && (
                                    <span className="ms-1.5 text-[11px] font-sans font-medium text-blue-700">
                                      {t('admin.renewalTag')}
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3">
                                  <p className="font-semibold text-zinc-900 text-xs">
                                    {order.userName}
                                  </p>
                                  <p className="font-mono text-[11px] text-zinc-500">
                                    {order.userEmail}
                                  </p>
                                </td>
                                <td className="px-4 py-3 text-xs text-zinc-800">
                                  <span>{order.planTitle}</span>
                                  {(order.quantity || 1) > 1 && (
                                    <span className="ms-1.5 inline-flex items-center rounded bg-blue-50 border border-blue-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-blue-700">
                                      x{order.quantity}
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 font-mono text-xs font-bold text-zinc-900 tabular-nums">
                                  <span>{formatCurrency(order.amountUsdt, settingsForm)}</span>
                                  {order.promoCode && (
                                    <span className="block text-[10px] font-semibold text-emerald-700">
                                      {order.promoCode} (-{order.discountPercent || 0}%)
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 font-mono text-xs text-zinc-600">
                                  <div className="flex flex-col gap-1">
                                    <span
                                      className={`inline-flex w-fit items-center rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                        order.paymentMethod === 'paypal'
                                          ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                                      }`}
                                    >
                                      {order.paymentMethod === 'paypal' ? 'PayPal' : 'Binance Pay'}
                                    </span>
                                    <span>{order.binanceTxId}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-xs font-semibold whitespace-nowrap">
                                  {order.status === 'pending' && (
                                    <span className="text-amber-700">
                                      {t('admin.filterPending')}
                                    </span>
                                  )}
                                  {order.status === 'active' && (
                                    <span className="text-emerald-700">
                                      {t('admin.filterActive')}
                                    </span>
                                  )}
                                  {order.status === 'rejected' && (
                                    <span className="text-rose-700">
                                      {t('admin.filterRejected')}
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-end whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openOrderModal(order)}
                                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-700 px-3 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                      <span>
                                        {order.status === 'pending'
                                          ? t('admin.inspectActivate')
                                          : t('admin.details')}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openDeleteOrderModal(order)}
                                      aria-label="Supprimer la commande"
                                      title="Supprimer la commande"
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* MODULE 3.5: CLIENT ACCOUNTS MANAGEMENT */}
              {activeModule === 'accounts' && (
                <AdminAccountsManager onDataUpdated={onDataUpdated} />
              )}

              {/* MODULE 4: CLIENT SUPPORT & ISSUES CHAT */}
              {activeModule === 'chats' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-zinc-900">
                      {t('admin.chatsTitle')}
                    </h2>
                    <p className="text-xs text-zinc-500 mt-1">{t('admin.chatsDesc')}</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-zinc-200 bg-white overflow-hidden min-h-[520px]">
                    {/* Client List */}
                    <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-e border-zinc-200 divide-y divide-zinc-100 max-h-[520px] overflow-y-auto">
                      {!clientChats || clientChats.length === 0 ? (
                        <div className="p-6 text-center text-xs text-zinc-500">
                          {t('admin.noChats')}
                        </div>
                      ) : (
                        clientChats.map((chat) => {
                          const isSelected = chat.clientAccountId === selectedClientId;
                          return (
                            <button
                              key={chat.clientAccountId}
                              type="button"
                              onClick={() => handleSelectClient(chat.clientAccountId)}
                              className={`w-full text-start p-4 transition-colors ${
                                isSelected ? 'bg-blue-50/70' : 'hover:bg-zinc-50'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-zinc-900 truncate">
                                  {chat.clientName}
                                </span>
                                <div className="flex items-center gap-2">
                                  {chat.hasActiveSubscription && (
                                    <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                      ✓
                                    </span>
                                  )}
                                  {chat.unreadByAdmin > 0 && (
                                    <span className="rounded-md bg-blue-700 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                                      {chat.unreadByAdmin}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p className="text-[11px] font-mono text-zinc-500 truncate mt-0.5">
                                {chat.clientEmail}
                              </p>
                              {chat.lastMessage && (
                                <p className="mt-1 text-xs text-zinc-600 truncate">
                                  {chat.lastMessage}
                                </p>
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>

                    {/* Active Conversation */}
                    <div className="lg:col-span-8 flex flex-col">
                      {!selectedChatThread ? (
                        <div className="flex-1 flex items-center justify-center p-8 text-sm text-zinc-500">
                          {t('admin.selectChatPrompt')}
                        </div>
                      ) : (
                        <>
                          <div className="border-b border-zinc-200 px-5 py-3.5 flex items-center justify-between bg-zinc-50/60">
                            <div>
                              <p className="text-sm font-bold text-zinc-900">
                                {selectedChatThread.clientName}
                              </p>
                              <p className="text-[11px] text-zinc-500 font-mono">
                                {selectedChatThread.clientEmail}
                              </p>
                            </div>
                          </div>

                          <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#FAFAFA] max-h-[380px]">
                            {selectedChatThread.messages.map((m) => {
                              const isAdmin = m.senderType === 'admin';
                              return (
                                <div
                                  key={m.id}
                                  className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                                >
                                  <span className="text-[11px] text-zinc-500 mb-1">
                                    {isAdmin ? t('admin.youAdmin') : m.senderName}
                                  </span>
                                  <div
                                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                                      isAdmin
                                        ? 'bg-blue-700 text-white rounded-te-sm'
                                        : 'bg-white border border-zinc-200 text-zinc-900 rounded-ts-sm'
                                    }`}
                                  >
                                    {m.text}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <form
                            onSubmit={handleSendReply}
                            className="border-t border-zinc-200 p-3 sm:p-4 bg-white flex items-center gap-2 sm:gap-3"
                          >
                            <input
                              type="text"
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder={t('admin.replyPlaceholder')}
                              className="min-w-0 flex-1 rounded-xl border border-zinc-300 px-3 sm:px-4 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={sendingReply || !replyText.trim()}
                              className="inline-flex h-10 items-center gap-1.5 sm:gap-2 rounded-xl bg-blue-700 px-3.5 sm:px-5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 shrink-0"
                            >
                              <Send className="h-3.5 w-3.5 shrink-0" />
                              <span>{t('chat.send')}</span>
                            </button>
                          </form>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 5: PROMO CODES & STOREFRONT BANNER */}
              {activeModule === 'promos' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-bold text-zinc-900">
                      {t('admin.promosTitle')}
                    </h2>
                    <p className="text-xs text-zinc-500 mt-1">{t('admin.promosDesc')}</p>
                  </div>

                  {/* Storefront Outer Floating Promo Card Toggle */}
                  <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-zinc-900">
                          {t('admin.promoBannerControlTitle')}
                        </h3>
                        <p className="mt-1 text-xs text-zinc-600">
                          {settingsForm.promoBannerEnabled !== false
                            ? t('admin.promoBannerVisible')
                            : t('admin.promoBannerHidden')}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={togglingBanner}
                        onClick={handleToggleBannerEnabled}
                        className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          settingsForm.promoBannerEnabled !== false
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100'
                        } disabled:opacity-50`}
                      >
                        {settingsForm.promoBannerEnabled !== false ? (
                          <>
                            <ToggleRight className="h-4 w-4 shrink-0" />
                            <span>{t('admin.promoBannerToggleOff')}</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="h-4 w-4 shrink-0" />
                            <span>{t('admin.promoBannerToggleOn')}</span>
                          </>
                        )}
                      </button>
                    </div>

                    <form
                      onSubmit={handleSaveBannerTitle}
                      className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 pt-3 border-t border-zinc-100"
                    >
                      <div className="flex-1 min-w-0">
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          {t('admin.promoBannerCustomTitle')}
                        </label>
                        <input
                          type="text"
                          value={settingsForm.promoBannerTitle || ''}
                          onChange={(e) =>
                            setSettingsForm((p) => ({ ...p, promoBannerTitle: e.target.value }))
                          }
                          placeholder={t('admin.promoBannerCustomPlaceholder')}
                          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={togglingBanner}
                        className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-700 px-5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        {t('admin.promoBannerSaveBtn')}
                      </button>
                    </form>
                  </div>

                  {/* Create Promo Code */}
                  <form
                    onSubmit={handleCreatePromo}
                    className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4"
                  >
                    <h3 className="font-display text-base font-bold text-zinc-900">
                      {t('admin.promoCreateTitle')}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-5">
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          {t('admin.promoCodeInputLabel')}
                        </label>
                        <input
                          type="text"
                          required
                          value={newPromoCode}
                          onChange={(e) =>
                            setNewPromoCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                          }
                          placeholder="MAXX20"
                          className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-mono uppercase text-zinc-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          {t('admin.promoPercentLabel')}
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="90"
                          required
                          value={newPromoPercent}
                          onChange={(e) => setNewPromoPercent(e.target.value)}
                          className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-4 flex items-center justify-between gap-3">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700">
                          <input
                            type="checkbox"
                            checked={newPromoActive}
                            onChange={(e) => setNewPromoActive(e.target.checked)}
                            className="h-4 w-4 rounded border-zinc-300 text-blue-700"
                          />
                          <span>{t('admin.promoActiveCheck')}</span>
                        </label>
                        <button
                          type="submit"
                          disabled={savingPromo || !newPromoCode.trim()}
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-4 w-4" />
                          <span>{t('admin.promoCreateBtn')}</span>
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Promo Codes List */}
                  {promos.length === 0 ? (
                    <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
                      {t('admin.promoEmpty')}
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                      <div className="overflow-x-auto">
                        <table className="w-full text-start text-sm">
                          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                            <tr>
                              <th className="px-4 py-3 text-start">{t('admin.promoColCode')}</th>
                              <th className="px-4 py-3 text-start">{t('admin.promoColDiscount')}</th>
                              <th className="px-4 py-3 text-start">{t('admin.promoColUses')}</th>
                              <th className="px-4 py-3 text-start">{t('admin.promoColStatus')}</th>
                              <th className="px-4 py-3 text-start">{t('admin.promoPublishTitle')}</th>
                              <th className="px-4 py-3 text-end">{t('admin.colActions')}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100">
                            {(promos || []).map((promo) => (
                              <tr key={promo.id} className="hover:bg-zinc-50/70">
                                <td className="px-4 py-3 font-mono text-xs font-extrabold text-zinc-900 whitespace-nowrap">
                                  {promo.code}
                                </td>
                                <td className="px-4 py-3 font-mono text-xs font-bold text-emerald-700 whitespace-nowrap">
                                  -{promo.discountPercent}%
                                </td>
                                <td className="px-4 py-3 font-mono text-xs text-zinc-600 tabular-nums">
                                  {promo.usageCount}
                                </td>
                                <td className="px-4 py-3 text-xs whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => handleTogglePromoActive(promo)}
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                                      promo.active
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                        : 'border-zinc-200 bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                                    }`}
                                  >
                                    {promo.active ? (
                                      <ToggleRight className="h-3.5 w-3.5" />
                                    ) : (
                                      <ToggleLeft className="h-3.5 w-3.5" />
                                    )}
                                    <span>
                                      {promo.active
                                        ? t('admin.promoStatusActive')
                                        : t('admin.promoStatusDisabled')}
                                    </span>
                                  </button>
                                </td>
                                <td className="px-4 py-3 text-end whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handlePublishPromoToBanner(promo)}
                                      title={t('admin.promoPublishTitle')}
                                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 hover:border-blue-300 transition-colors whitespace-nowrap"
                                    >
                                      <Megaphone className="h-3.5 w-3.5 shrink-0" />
                                      <span>{t('admin.promoPublishBtn')}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeletePromo(promo.id)}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
                                      aria-label="Delete promo"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* MODULE 6: PLATFORM & BINANCE SETTINGS */}
              {activeModule === 'settings' && (
                <div className="space-y-6">
                  {/* Account Settings Section */}
                  <form onSubmit={handleUpdateAccount} className="space-y-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-zinc-900">
                        {t('admin.accountSettingsTitle')}
                      </h2>
                      <p className="text-xs text-zinc-500 mt-1">{t('admin.accountSettingsDesc')}</p>
                    </div>

                    <div className="rounded-2xl border border-zinc-200 bg-white p-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {t('admin.accountNameLabel')}
                          </label>
                          <input
                            type="text"
                            value={accountName}
                            onChange={(e) => setAccountName(e.target.value)}
                            required
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {t('admin.accountEmailLabel')}
                          </label>
                          <input
                            type="email"
                            value={accountEmail}
                            onChange={(e) => setAccountEmail(e.target.value)}
                            required
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {t('admin.accountCurrentPasswordLabel')} *
                          </label>
                          <input
                            type="password"
                            value={accountCurrentPassword}
                            onChange={(e) => setAccountCurrentPassword(e.target.value)}
                            required
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {t('admin.accountNewPasswordLabel')}
                          </label>
                          <input
                            type="password"
                            value={accountNewPassword}
                            onChange={(e) => setAccountNewPassword(e.target.value)}
                            placeholder={t('admin.accountNewPasswordPlaceholder')}
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="pt-4">
                        <button
                          type="submit"
                          disabled={updatingAccount}
                          className="inline-flex h-11 items-center justify-center rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                        >
                          {updatingAccount ? t('admin.accountUpdating') : t('admin.accountUpdateBtn')}
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Platform Settings Section */}
                  <form onSubmit={handleSaveSettings} className="space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-zinc-900">
                      {t('admin.settingsTitle')}
                    </h2>
                    <p className="text-xs text-zinc-500 mt-1">{t('admin.settingsDesc')}</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl border border-zinc-200 bg-white p-6">
                    <div className="lg:col-span-8 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {t('admin.brandNameLabel')}
                          </label>
                          <input
                            type="text"
                            value={settingsForm.brandName}
                            onChange={(e) =>
                              setSettingsForm((p) => ({ ...p, brandName: e.target.value }))
                            }
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {t('checkout.payIdLabel')}
                          </label>
                          <input
                            type="text"
                            required
                            value={settingsForm.binancePayId}
                            onChange={(e) =>
                              setSettingsForm((p) => ({ ...p, binancePayId: e.target.value }))
                            }
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">
                          {t('admin.paymentNoteLabel')}
                        </label>
                        <textarea
                          rows={2}
                          value={settingsForm.binanceWalletNote}
                          onChange={(e) =>
                            setSettingsForm((p) => ({ ...p, binanceWalletNote: e.target.value }))
                          }
                          className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {t('admin.telegramUrlLabel')}
                          </label>
                          <input
                            type="url"
                            value={settingsForm.telegramUrl}
                            onChange={(e) =>
                              setSettingsForm((p) => ({ ...p, telegramUrl: e.target.value }))
                            }
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {t('admin.supportEmailLabel')}
                          </label>
                          <input
                            type="email"
                            value={settingsForm.supportEmail}
                            onChange={(e) =>
                              setSettingsForm((p) => ({ ...p, supportEmail: e.target.value }))
                            }
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {t('admin.youtubeUrlLabel')}
                          </label>
                          <input
                            type="url"
                            value={settingsForm.youtubeUrl || ''}
                            onChange={(e) =>
                              setSettingsForm((p) => ({ ...p, youtubeUrl: e.target.value }))
                            }
                            placeholder="https://www.youtube.com/@maxxstram"
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-zinc-700 mb-1">
                            {t('admin.facebookUrlLabel')}
                          </label>
                          <input
                            type="url"
                            value={settingsForm.facebookUrl || ''}
                            onChange={(e) =>
                              setSettingsForm((p) => ({ ...p, facebookUrl: e.target.value }))
                            }
                            placeholder="https://www.facebook.com/maxxstram"
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Currency & Exchange Rates */}
                      <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <label className="block text-xs font-bold text-zinc-900">
                              {t('admin.currencyTitle')}
                            </label>
                            <p className="text-[11px] text-zinc-500 mt-0.5">
                              {t('admin.currencyDesc')}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={fetchingRates}
                              onClick={async () => {
                                setFetchingRates(true);
                                setBannerError('');
                                try {
                                  const res = await api.getLiveCurrencyRates();
                                  setSettingsForm((p) => ({
                                    ...p,
                                    currencyRates: normalizeCurrencyRates(res.rates),
                                  }));
                                  notifySuccess(t('admin.ratesUpdatedLive'));
                                } catch (err) {
                                  setBannerError(
                                    err instanceof Error ? err.message : 'Unable to fetch live rates.',
                                  );
                                } finally {
                                  setFetchingRates(false);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                            >
                              <RefreshCw className={`h-3 w-3 ${fetchingRates ? 'animate-spin' : ''}`} />
                              <span>{t('admin.fetchLiveRates')}</span>
                            </button>
                            <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-700">
                              {t('admin.currencyPreview', {
                                base: '$15 USD',
                                converted: formatCurrency(15, settingsForm),
                              })}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2.5">
                          {(['USD', 'EUR', 'TND'] as SupportedCurrency[]).map((code) => {
                            const meta = CURRENCY_META[code];
                            const active = normalizeCurrency(settingsForm.currency) === code;
                            return (
                              <button
                                key={code}
                                type="button"
                                onClick={() =>
                                  setSettingsForm((p) => ({
                                    ...p,
                                    currency: code,
                                    currencyRates: normalizeCurrencyRates(p.currencyRates),
                                  }))
                                }
                                className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-start transition-colors ${
                                  active
                                    ? 'border-blue-700 bg-blue-50 text-blue-800 ring-1 ring-blue-700'
                                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                                }`}
                              >
                                <span className="font-mono text-sm font-bold">{meta.code}</span>
                                <span className="text-[11px] text-zinc-500">
                                  {code === 'USD'
                                    ? t('admin.currencyUsdBase')
                                    : code === 'EUR'
                                      ? t('admin.currencyEurName')
                                      : t('admin.currencyTndName')}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                              {t('admin.rateEurLabel')}
                            </label>
                            <div className="relative">
                              <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={
                                  settingsForm.currencyRates?.EUR ?? DEFAULT_CURRENCY_RATES.EUR
                                }
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value);
                                  if (Number.isFinite(val) && val > 0) {
                                    setSettingsForm((p) => ({
                                      ...p,
                                      currencyRates: {
                                        ...normalizeCurrencyRates(p.currencyRates),
                                        EUR: val,
                                      },
                                    }));
                                  }
                                }}
                                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 pe-12 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                              />
                              <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-zinc-400">
                                EUR
                              </span>
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                              {t('admin.rateTndLabel')}
                            </label>
                            <div className="relative">
                              <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={
                                  settingsForm.currencyRates?.TND ?? DEFAULT_CURRENCY_RATES.TND
                                }
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value);
                                  if (Number.isFinite(val) && val > 0) {
                                    setSettingsForm((p) => ({
                                      ...p,
                                      currencyRates: {
                                        ...normalizeCurrencyRates(p.currencyRates),
                                        TND: val,
                                      },
                                    }));
                                  }
                                }}
                                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 pe-12 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                              />
                              <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-zinc-400">
                                DT
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* PayPal Smart Checkout Configuration */}
                      <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <label className="block text-xs font-bold text-zinc-900">
                              {t('admin.paypalTitle')}
                            </label>
                            <p className="text-[11px] text-zinc-500 mt-0.5">
                              {t('admin.paypalDesc')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setSettingsForm((p) => ({ ...p, paypalEnabled: !p.paypalEnabled }))
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                              settingsForm.paypalEnabled
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                                : 'border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-100'
                            }`}
                          >
                            {settingsForm.paypalEnabled ? (
                              <>
                                <ToggleRight className="h-4 w-4" />
                                <span>{t('admin.paypalActive')}</span>
                              </>
                            ) : (
                              <>
                                <ToggleLeft className="h-4 w-4" />
                                <span>{t('admin.paypalInactive')}</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                              {t('admin.paypalModeLabel')}
                            </label>
                            <select
                              value={settingsForm.paypalMode === 'live' ? 'live' : 'sandbox'}
                              onChange={(e) =>
                                setSettingsForm((p) => ({
                                  ...p,
                                  paypalMode: e.target.value === 'live' ? 'live' : 'sandbox',
                                }))
                              }
                              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 focus:border-blue-700 focus:outline-none"
                            >
                              <option value="sandbox">{t('admin.paypalSandbox')}</option>
                              <option value="live">{t('admin.paypalLive')}</option>
                            </select>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                              {t('admin.paypalClientIdLabel')}
                            </label>
                            <input
                              type="text"
                              name="paypal_client_id"
                              autoComplete="off"
                              value={settingsForm.paypalClientId || ''}
                              onChange={(e) =>
                                setSettingsForm((p) => ({ ...p, paypalClientId: e.target.value }))
                              }
                              placeholder="A..."
                              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <label className="block text-[11px] font-semibold text-zinc-600">
                              {t('admin.paypalSecretLabel')}
                            </label>
                            {settingsForm.paypalHasSecret && (
                              <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                {t('admin.paypalSecretSaved')}
                              </span>
                            )}
                          </div>
                          <input
                            type="password"
                            name="paypal_client_secret"
                            autoComplete="new-password"
                            value={settingsForm.paypalClientSecret || ''}
                            onChange={(e) =>
                              setSettingsForm((p) => ({ ...p, paypalClientSecret: e.target.value }))
                            }
                            placeholder={
                              settingsForm.paypalHasSecret
                                ? t('admin.paypalSecretKeepPlaceholder')
                                : 'E...'
                            }
                            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>

                        {/* Complete PayPal Step-by-Step Guide & Important Notes */}
                        <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 text-[11px] text-blue-950 space-y-2">
                          <p className="font-bold text-blue-900">
                            {t('admin.paypalStepsTitle')}
                          </p>
                          <ol className="list-decimal ps-4 space-y-1 text-blue-900/90 leading-relaxed">
                            <li>{t('admin.paypalStep1')}</li>
                            <li>{t('admin.paypalStep2')}</li>
                            <li>{t('admin.paypalStep3')}</li>
                            <li>{t('admin.paypalStep4')}</li>
                            <li>{t('admin.paypalStep5')}</li>
                          </ol>
                        </div>

                        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-[11px] text-amber-950 space-y-1.5">
                          <p className="font-bold text-amber-900">
                            {t('admin.paypalNotesTitle')}
                          </p>
                          <ul className="list-disc ps-4 space-y-1 text-amber-900/90 leading-relaxed">
                            <li>{t('admin.paypalNote1')}</li>
                            <li>{t('admin.paypalNote2')}</li>
                            <li>{t('admin.paypalNote3')}</li>
                            <li>{t('admin.paypalNote4')}</li>
                            <li>{t('admin.paypalNote5')}</li>
                            <li>{t('admin.paypalNote6')}</li>
                          </ul>
                        </div>
                      </div>

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={savingSettings}
                          className="inline-flex h-11 items-center justify-center rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                        >
                          {savingSettings ? t('admin.saving') : t('admin.saveSettings')}
                        </button>
                      </div>
                    </div>

                    <div className="lg:col-span-4 space-y-5">
                      <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-[#FAFAFA] p-5 space-y-4">
                        <p className="text-xs font-semibold text-zinc-700">{t('admin.qrPreview')}</p>
                        <BinanceQrDisplay
                          payId={settingsForm.binancePayId || '492647840'}
                          customQrUrl={settingsForm.binanceQrImageUrl}
                          size={176}
                        />
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <label className="cursor-pointer inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-100">
                            <Upload className="h-3.5 w-3.5" />
                            <span>{t('admin.uploadQr')}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleQrUpload}
                              className="sr-only"
                            />
                          </label>
                          {settingsForm.binanceQrImageUrl !== '/assets/aistudio/1000010285_aef5f1b1.jpg' && (
                            <button
                              type="button"
                              onClick={handleResetQr}
                              disabled={savingSettings}
                              className="inline-flex h-9 items-center rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                            >
                              {t('admin.useGeneratedQr')}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Hero Video / GIF / YouTube Management */}
                      <div className="rounded-2xl border border-zinc-200 bg-[#FAFAFA] p-5 space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-zinc-800">Hero Video / YouTube / GIF (4K / 1080p)</p>
                          <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                            {extractYouTubeVideoId(settingsForm.heroMediaUrl || '') ||
                            settingsForm.heroMediaType === 'youtube' ||
                            settingsForm.heroMediaUrl === LEGACY_DEFAULT_HERO_VIDEO
                              ? 'YOUTUBE'
                              : settingsForm.heroMediaType === 'gif'
                                ? 'GIF'
                                : settingsForm.heroMediaType === 'image'
                                  ? 'IMAGE'
                                  : 'VIDEO'}
                          </span>
                        </div>

                        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-zinc-200 bg-zinc-950">
                          {(() => {
                            const rawUrl = (settingsForm.heroMediaUrl || '').trim();
                            const url =
                              !rawUrl || rawUrl === LEGACY_DEFAULT_HERO_VIDEO
                                ? DEFAULT_HERO_YOUTUBE_URL
                                : rawUrl;
                            const ytId = extractYouTubeVideoId(url);
                            if (ytId) {
                              return (
                                <iframe
                                  key={ytId}
                                  src={buildYouTubeEmbedUrl(ytId)}
                                  title="Hero YouTube preview"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                  referrerPolicy="strict-origin-when-cross-origin"
                                  allowFullScreen
                                  className="h-full w-full border-0 pointer-events-none select-none"
                                />
                              );
                            }
                            const lower = url.toLowerCase();
                            const isGifOrImage =
                              settingsForm.heroMediaType === 'gif' ||
                              settingsForm.heroMediaType === 'image' ||
                              lower.startsWith('data:image/') ||
                              /\.(gif|png|jpe?g|webp|avif)(\?|#|$)/i.test(lower);

                            if (isGifOrImage) {
                              return (
                                <img
                                  key={url}
                                  src={url}
                                  alt="Hero preview"
                                  className="h-full w-full object-cover block contrast-[1.04] saturate-[1.06]"
                                />
                              );
                            }
                            return (
                              <video
                                key={url}
                                src={url}
                                autoPlay
                                loop
                                muted
                                playsInline
                                className="h-full w-full object-cover block contrast-[1.04] saturate-[1.06]"
                              />
                            );
                          })()}
                        </div>

                        {/* YouTube Embed Code / URL Integration */}
                        <div className="rounded-xl border border-zinc-200 bg-white p-3 space-y-2">
                          <label className="block text-[11px] font-semibold text-zinc-700">
                            YouTube Embed Code (&lt;iframe&gt;) or Video Link
                          </label>
                          <textarea
                            rows={2}
                            value={youtubeEmbedDraft}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setYoutubeEmbedDraft(raw);
                              const ytId = extractYouTubeVideoId(raw);
                              if (ytId) {
                                setSettingsForm((p) => ({
                                  ...p,
                                  heroMediaUrl: `https://www.youtube.com/embed/${ytId}`,
                                  heroMediaType: 'youtube',
                                }));
                              }
                            }}
                            placeholder='<iframe src="https://www.youtube.com/embed/..." ...></iframe> or https://youtu.be/...'
                            className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-[11px] font-mono text-zinc-900 focus:border-blue-700 focus:bg-white focus:outline-none"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] text-zinc-500">
                              Auto-plays 1080p uncropped in 16:9 without YouTube controls.
                            </span>
                            <button
                              type="button"
                              disabled={savingSettings || !extractYouTubeVideoId(youtubeEmbedDraft)}
                              onClick={async () => {
                                const ytId = extractYouTubeVideoId(youtubeEmbedDraft);
                                if (!ytId) return;
                                const nextForm: PlatformSettings = {
                                  ...settingsForm,
                                  heroMediaUrl: `https://www.youtube.com/embed/${ytId}`,
                                  heroMediaType: 'youtube',
                                };
                                setSettingsForm(nextForm);
                                setSavingSettings(true);
                                setBannerError('');
                                try {
                                  const res = await api.updateAdminSettings(nextForm);
                                  setSettingsForm(res.settings);
                                  setYoutubeEmbedDraft('');
                                  onDataUpdated();
                                  notifySuccess('YouTube video integrated and saved to database.');
                                } catch (err) {
                                  setBannerError(
                                    err instanceof Error ? err.message : 'Unable to save YouTube video.',
                                  );
                                } finally {
                                  setSavingSettings(false);
                                }
                              }}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-700 px-3 text-[11px] font-semibold text-white hover:bg-blue-800 disabled:opacity-40"
                            >
                              Apply & Save YouTube
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                            Direct Video / GIF / YouTube URL
                          </label>
                          <input
                            type="text"
                            value={
                              settingsForm.heroMediaUrl?.startsWith('data:')
                                ? '[Uploaded file ready — click Save Settings]'
                                : settingsForm.heroMediaUrl || ''
                            }
                            onChange={(e) => {
                              const raw = e.target.value;
                              const normalized = normalizeHeroMediaInput(raw);
                              const inferred = inferHeroMediaType(normalized);
                              setSettingsForm((p) => ({
                                ...p,
                                heroMediaUrl: normalized,
                                heroMediaType: inferred,
                              }));
                            }}
                            placeholder="https://www.youtube.com/embed/... or https://.../hero-4k.mp4"
                            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="cursor-pointer inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-100">
                            <Upload className="h-3.5 w-3.5" />
                            <span>Upload Video / GIF</span>
                            <input
                              type="file"
                              accept="video/mp4,video/webm,video/quicktime,image/gif,image/webp"
                              onChange={handleHeroMediaUpload}
                              className="sr-only"
                            />
                          </label>

                          {settingsForm.heroMediaUrl &&
                            settingsForm.heroMediaUrl !== DEFAULT_HERO_YOUTUBE_URL && (
                              <button
                                type="button"
                                onClick={handleResetHeroMedia}
                                disabled={savingSettings}
                                className="inline-flex h-9 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete & Reset</span>
                              </button>
                            )}
                        </div>

                        <p className="text-[11px] text-zinc-500 leading-relaxed">
                          Paste a YouTube embed code/link, upload MP4/WebM/GIF (max 3 MB), or paste any 4K video/GIF URL. Saving replaces and removes the previous media from the database & cache.
                        </p>
                      </div>
                    </div>
                  </div>
                </form>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Modal: Inspect & Verify Payment Order */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl rounded-2xl border border-zinc-200 bg-white shadow-2xl overflow-hidden my-auto">
            <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-6 py-4">
              <div>
                <p className="text-xs text-zinc-500">{t('admin.modalVerifySubtitle')}</p>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  {t('admin.modalOrderHeader', {
                    order: selectedOrder.orderNumber,
                    plan: selectedOrder.planTitle,
                  })}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 max-h-[82vh] overflow-y-auto">
              {/* Screenshot / PayPal Verification Preview */}
              <div className="md:col-span-5 space-y-3 min-w-0">
                <p className="text-xs font-semibold text-zinc-700">
                  {selectedOrder.paymentMethod === 'paypal'
                    ? t('admin.paypalPaymentDetails')
                    : t('admin.uploadedScreenshot')}
                </p>
                {selectedOrder.paymentMethod === 'paypal' || !selectedOrder.paymentProofDataUrl ? (
                  <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-2 text-xs">
                    <div className="flex items-center gap-2 font-bold text-sky-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>PayPal Verified ({selectedOrder.paypalStatus || 'COMPLETED'})</span>
                    </div>
                    {selectedOrder.paypalCaptureId && (
                      <p className="font-mono text-[11px] text-sky-900 break-all">
                        Capture ID: {selectedOrder.paypalCaptureId}
                      </p>
                    )}
                    {selectedOrder.paypalOrderId && (
                      <p className="font-mono text-[11px] text-sky-800 break-all">
                        Order ID: {selectedOrder.paypalOrderId}
                      </p>
                    )}
                    {selectedOrder.paypalPayerEmail && (
                      <p className="font-mono text-[11px] text-sky-800 break-all">
                        Payer: {selectedOrder.paypalPayerEmail}
                      </p>
                    )}
                    {selectedOrder.paypalPaidAmount !== undefined && (
                      <p className="font-mono font-bold text-emerald-700">
                        Paid: {selectedOrder.paypalPaidAmount} {selectedOrder.paypalCurrency || 'USD'}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-2">
                    <img
                      src={selectedOrder.paymentProofDataUrl}
                      alt={`Payment proof ${selectedOrder.orderNumber}`}
                      className="w-full max-h-[340px] rounded-lg object-contain"
                    />
                  </div>
                )}
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs space-y-1 break-words">
                  <p>
                    <span className="text-zinc-500">{t('admin.customerLabel')}</span>{' '}
                    <span className="font-semibold text-zinc-900">{selectedOrder.userName}</span>
                  </p>
                  <p className="break-all">
                    <span className="text-zinc-500">{t('admin.emailLabel')}</span>{' '}
                    <span className="font-mono text-zinc-900">{selectedOrder.userEmail}</span>
                  </p>
                  <p>
                    <span className="text-zinc-500">{t('admin.amountLabel')}</span>{' '}
                    <span className="font-mono font-bold text-zinc-900">
                      {formatCurrency(selectedOrder.amountUsdt, settingsForm, { showCode: true })}
                    </span>
                  </p>
                  <p>
                    <span className="text-zinc-500">{t('checkout.accountsQty')}:</span>{' '}
                    <span className="font-mono font-bold text-blue-700">
                      {selectedOrder.quantity || 1}
                    </span>
                  </p>
                  {selectedOrder.promoCode && (
                    <p>
                      <span className="text-zinc-500">{t('checkout.promoCodeLabel')}:</span>{' '}
                      <span className="font-mono font-bold text-emerald-700">
                        {selectedOrder.promoCode} (-{selectedOrder.discountPercent || 0}%)
                      </span>
                    </p>
                  )}
                  <p className="break-all">
                    <span className="text-zinc-500">{t('admin.txIdShort')}</span>{' '}
                    <span className="font-mono text-zinc-900">{selectedOrder.binanceTxId}</span>
                  </p>
                  {selectedOrder.customerNote && (
                    <p>
                      <span className="text-zinc-500">{t('admin.customerNoteLabel')}</span>{' '}
                      <span className="text-zinc-900">{selectedOrder.customerNote}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Activation Credentials Form (supports 1..N accounts in same order guide) */}
              <div className="md:col-span-7 space-y-3 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-zinc-700">
                    {t('admin.credsDeliveredTitle')}
                  </p>
                  {(selectedOrder.quantity || 1) > 1 && (
                    <button
                      type="button"
                      onClick={handleAutoFillAccounts}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
                    >
                      <Wand2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {t('admin.autoFillAllAccounts', { qty: selectedOrder.quantity || 1 })}
                      </span>
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {verifyAccounts.map((slot, idx) => (
                    <div
                      key={`verify-slot-${idx + 1}`}
                      className={
                        verifyAccounts.length > 1
                          ? 'rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3 space-y-2.5'
                          : 'space-y-3'
                      }
                    >
                      {verifyAccounts.length > 1 && (
                        <p className="text-xs font-bold text-blue-700 border-b border-zinc-200 pb-1.5">
                          {t('admin.accountSlotLabel', {
                            index: idx + 1,
                            total: verifyAccounts.length,
                          })}
                        </p>
                      )}

                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          {t('portal.credCode')}
                        </label>
                        <input
                          type="text"
                          value={slot.activationCode || ''}
                          onChange={(e) =>
                            updateVerifyAccountSlot(idx, 'activationCode', e.target.value)
                          }
                          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          {t('portal.credHost')}
                        </label>
                        <input
                          type="text"
                          value={slot.xtreamHost || ''}
                          onChange={(e) =>
                            updateVerifyAccountSlot(idx, 'xtreamHost', e.target.value)
                          }
                          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                            {t('portal.credUser')}
                          </label>
                          <input
                            type="text"
                            value={slot.xtreamUser || ''}
                            onChange={(e) =>
                              updateVerifyAccountSlot(idx, 'xtreamUser', e.target.value)
                            }
                            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                            {t('portal.credPass')}
                          </label>
                          <input
                            type="text"
                            value={slot.xtreamPass || ''}
                            onChange={(e) =>
                              updateVerifyAccountSlot(idx, 'xtreamPass', e.target.value)
                            }
                            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                          {t('admin.m3uAutoNote')}
                        </label>
                        <input
                          type="text"
                          value={slot.m3uUrl || ''}
                          onChange={(e) => updateVerifyAccountSlot(idx, 'm3uUrl', e.target.value)}
                          placeholder="http://.../get.php?..."
                          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                    {t('admin.adminNoteLabel')}
                  </label>
                  <input
                    type="text"
                    value={verifyNote}
                    onChange={(e) => setVerifyNote(e.target.value)}
                    placeholder="..."
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>

                {/* دليل الاستخدام */}
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                    📖 دليل الاستخدام (Usage Guide)
                  </label>
                  <textarea
                    value={verifyGuide}
                    onChange={(e) => setVerifyGuide(e.target.value)}
                    placeholder="مثال: قم بتحميل التطبيق من الرابط التالي... أو استخدم الأكواد في أي مشغل IPTV..."
                    rows={4}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-blue-700 focus:outline-none resize-none"
                  />
                </div>

                {/* رسالة الترحيب */}
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                    💬 رسالة الترحيب (Welcome Message)
                  </label>
                  <textarea
                    value={verifyWelcomeMsg}
                    onChange={(e) => setVerifyWelcomeMsg(e.target.value)}
                    placeholder="مثال: مرحباً بك! تم تفعيل اشتراكك بنجاح. نتمنى لك تجربة ممتعة..."
                    rows={3}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-blue-700 focus:outline-none resize-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-zinc-100">
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={() => handleVerifyAction('approve')}
                    className="flex-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{t('admin.confirmActivateBtn')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={() => handleVerifyAction('reject')}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>{t('admin.rejectOrderBtn')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create / Edit Subscription Plan */}
      {planModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white shadow-2xl overflow-hidden my-auto">
            <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-6 py-4">
              <h3 className="font-display text-base font-bold text-zinc-900">
                {editingPlanId ? t('admin.editPlanTitle') : t('admin.newPlanTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              {planModalError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                  {planModalError}
                </div>
              )}
              {/* SECTION 1: معلومات الباقة */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-zinc-200">
                  <Package className="h-4 w-4 text-blue-700" />
                  <h4 className="text-sm font-bold text-zinc-900">
                    {t('admin.planInfoSection')}
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      {t('admin.planTitleLabel')} <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={planTitle}
                      onChange={(e) => setPlanTitle(e.target.value)}
                      placeholder="Cinema 4K Ultra Plan"
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      {t('admin.storeCategoryLabel')} <span className="text-rose-600">*</span>
                    </label>
                    <select
                      value={planCategory}
                      onChange={(e) => {
                        const nextCat = e.target.value as PlanCategory;
                        setPlanCategory(nextCat);
                        const editingOrigCat = editingPlanId
                          ? plans.find((p) => p.id === editingPlanId)?.category
                          : null;
                        if (!editingPlanId || (editingOrigCat && editingOrigCat !== nextCat)) {
                          setPlanDisplayOrder(String(getNextDisplayOrder(nextCat)));
                        }
                      }}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none bg-white"
                    >
                      <option value="top">{t('cat.top')}</option>
                      <option value="popular">{t('cat.popular')}</option>
                      <option value="new">{t('cat.new')}</option>
                      <option value="standard">{t('cat.standard')}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    {t('admin.shortSubtitleLabel')} <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={planSubtitle}
                    onChange={(e) => setPlanSubtitle(e.target.value)}
                    placeholder={t('admin.subtitlePlaceholder')}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>

              {/* SECTION 2: التسعير والمدة */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-zinc-200">
                  <CreditCard className="h-4 w-4 text-blue-700" />
                  <h4 className="text-sm font-bold text-zinc-900">
                    {t('admin.pricingSection')}
                  </h4>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      {t('admin.priceUsdtLabel')} <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      required
                      value={planPrice}
                      onChange={(e) => setPlanPrice(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      {t('admin.durationDaysLabel')} <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={planDuration}
                      onChange={(e) => setPlanDuration(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      {t('admin.displayOrderLabel')}
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={planDisplayOrder}
                      onChange={(e) => setPlanDisplayOrder(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                      placeholder="1"
                    />
                    {(() => {
                      const ordersInCat = sortPlansList(
                        (plans || []).filter((p) => p.category === planCategory),
                      ).map((p) => p.displayOrder || 1);
                      if (ordersInCat.length === 0) return null;
                      return (
                        <p className="text-[11px] text-zinc-500 mt-1">
                          {categoryName(planCategory)}: #{ordersInCat.join(', #')}
                        </p>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* SECTION 3: المحتوى */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-zinc-200">
                  <BarChart3 className="h-4 w-4 text-blue-700" />
                  <h4 className="text-sm font-bold text-zinc-900">
                    {t('admin.contentSection')}
                  </h4>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      {t('admin.channelsCountLabel')} <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="number"
                      required
                      value={planChannels}
                      onChange={(e) => setPlanChannels(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      {t('admin.vodCountLabel')} <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="number"
                      required
                      value={planVod}
                      onChange={(e) => setPlanVod(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 4: المواصفات التقنية */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-zinc-200">
                  <Settings className="h-4 w-4 text-blue-700" />
                  <h4 className="text-sm font-bold text-zinc-900">
                    {t('admin.technicalSection')}
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      {t('admin.qualityLabel')} <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={planQuality}
                      onChange={(e) => setPlanQuality(e.target.value)}
                      placeholder="4K Ultra HD"
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      {t('admin.devicesLabel')} <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      required
                      value={planDevices}
                      onChange={(e) => setPlanDevices(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 5: صورة الباقة */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-zinc-200">
                  <Upload className="h-4 w-4 text-blue-700" />
                  <h4 className="text-sm font-bold text-zinc-900">
                    {t('admin.imageSection')}
                  </h4>
                </div>

                {/* Image Upload */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-2">
                    {t('admin.uploadImageLabel')}
                  </label>
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-zinc-300 rounded-lg cursor-pointer bg-zinc-50 hover:bg-zinc-100 transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Upload className="h-8 w-8 text-zinc-400 mb-2" />
                      <p className="text-xs text-zinc-600 font-semibold">
                        {t('admin.clickToUpload')}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-1">
                        PNG, JPG, WEBP {t('admin.maxSize')} 5MB (auto-compressed)
                      </p>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePlanImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Image URL input */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Image URL (optionnel)
                  </label>
                  <input
                    type="text"
                    value={planImage.startsWith('data:') ? '' : planImage}
                    onChange={(e) => setPlanImage(e.target.value)}
                    placeholder="https://... or /assets/..."
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>

                {/* Image Preview */}
                {planImage && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs font-semibold text-zinc-700">
                        {t('admin.imagePreview')}
                      </label>
                      <button
                        type="button"
                        onClick={() => setPlanImage('')}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Supprimer l'image</span>
                      </button>
                    </div>
                    <div className="rounded-xl border-2 border-zinc-200 bg-zinc-50 p-2">
                      <div className="relative aspect-[16/10] max-h-48 w-full overflow-hidden rounded-lg bg-zinc-950">
                        <img
                          src={planImage}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 h-full w-full object-cover blur-xl scale-110 opacity-45 brightness-75 pointer-events-none select-none"
                        />
                        <img
                          src={planImage}
                          alt="Plan preview"
                          referrerPolicy="no-referrer"
                          className="relative z-10 h-full w-full object-contain"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 6: المميزات */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-zinc-200">
                  <Tag className="h-4 w-4 text-blue-700" />
                  <h4 className="text-sm font-bold text-zinc-900">
                    {t('admin.featuresSection')}
                  </h4>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    {t('admin.featuresLabel')}
                  </label>
                  <textarea
                    rows={4}
                    value={planFeaturesText}
                    onChange={(e) => setPlanFeaturesText(e.target.value)}
                    placeholder={t('admin.featuresPlaceholder')}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                  />
                  <p className="text-[11px] text-zinc-500 mt-1">
                    {t('admin.featuresHint')}
                  </p>
                </div>
              </div>

              {/* SECTION 7: الحالة */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-zinc-200">
                  <Eye className="h-4 w-4 text-blue-700" />
                  <h4 className="text-sm font-bold text-zinc-900">
                    {t('admin.visibilitySection')}
                  </h4>
                </div>

                <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-zinc-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={planActive}
                    onChange={(e) => setPlanActive(e.target.checked)}
                    className="h-4 w-4 rounded border-zinc-300 text-blue-700"
                  />
                  <span>{t('admin.activeVisibleCheck')}</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setPlanModalOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-zinc-300 px-5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  {t('admin.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={savingPlan}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-700 px-6 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {savingPlan ? t('admin.saving') : t('admin.savePlan')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resetRevenueModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white shadow-2xl overflow-hidden my-auto">
            <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-5 py-3.5">
              <h3 className="font-display text-sm font-bold text-zinc-900">
                Réinitialiser Revenus & Abonnements à 0
              </h3>
              <button
                type="button"
                onClick={() => setResetRevenueModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmResetRevenue} className="p-5 space-y-4">
              <p className="text-xs text-zinc-600 leading-relaxed">
                Cette action remettra le compteur des revenus, le cumul des abonnements activés et l&apos;historique financier à <span className="font-mono font-bold text-zinc-900">0</span> dans la base de données pour repartir à neuf.
              </p>

              {resetRevenueError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  {resetRevenueError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Code de sécurité requis <span className="text-rose-600">*</span>
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  required
                  value={resetRevenueCode}
                  onChange={(e) => setResetRevenueCode(e.target.value)}
                  placeholder="Entrez le code de sécurité"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-rose-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setResetRevenueModalOpen(false)}
                  className="inline-flex h-9 items-center justify-center rounded-xl border border-zinc-300 px-4 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  {t('admin.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={resettingRevenue}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{resettingRevenue ? 'Réinitialisation...' : 'Confirmer le Reset à 0'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteOrderTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white shadow-2xl overflow-hidden my-auto">
            <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-5 py-3.5">
              <h3 className="font-display text-sm font-bold text-zinc-900">
                Supprimer la commande {deleteOrderTarget.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setDeleteOrderTarget(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmDeleteOrder} className="p-5 space-y-4">
              <p className="text-xs text-zinc-600 leading-relaxed">
                Cette action supprimera définitivement la commande{' '}
                <span className="font-mono font-bold text-zinc-900">
                  {deleteOrderTarget.orderNumber}
                </span>{' '}
                ({deleteOrderTarget.planTitle} · ${deleteOrderTarget.amountUsdt}) ainsi que son cache de la base de données.
              </p>

              {deleteOrderError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  {deleteOrderError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Code de sécurité requis <span className="text-rose-600">*</span>
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  required
                  value={deleteOrderCode}
                  onChange={(e) => setDeleteOrderCode(e.target.value)}
                  placeholder="Entrez le code de sécurité"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono text-zinc-900 focus:border-rose-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setDeleteOrderTarget(null)}
                  className="inline-flex h-9 items-center justify-center rounded-xl border border-zinc-300 px-4 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  {t('admin.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={deletingOrder}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{deletingOrder ? 'Suppression...' : 'Supprimer définitivement'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
