import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { FloatingSupportBar } from './components/FloatingSupportBar';
import { PromoFloatingCard } from './components/PromoFloatingCard';
import { Storefront } from './components/Storefront';
import { api, getAdminToken, getAuthToken, setAdminToken, setAuthToken } from './lib/api';

const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal })),
);
const BinanceCheckoutModal = lazy(() =>
  import('./components/BinanceCheckoutModal').then((m) => ({ default: m.BinanceCheckoutModal })),
);
const ClientPortal = lazy(() =>
  import('./components/ClientPortal').then((m) => ({ default: m.ClientPortal })),
);
import { Analytics } from './lib/analytics-api';
import { I18nProvider } from './lib/i18nWrapper';
import type {
  ClientOrderView,
  PlatformSettings,
  PublicPromoInfo,
  SubscriptionPlan,
  UserProfile,
} from './types';

type ActiveView = 'storefront' | 'client' | 'admin';

const DEFAULT_SETTINGS: PlatformSettings = {
  brandName: 'Maxxstram',
  binancePayId: '492647840',
  binanceWalletNote:
    'Send the exact USDT amount via Binance Pay (Maxstram · ID: 492647840) or scan the QR code, then upload your payment screenshot for instant verification.',
  binanceQrImageUrl: '/assets/aistudio/1000010285_aef5f1b1.jpg',
  telegramUrl: 'https://t.me/Maxxstram',
  youtubeUrl: 'https://www.youtube.com/@maxxstram',
  facebookUrl: 'https://www.facebook.com/maxxstram',
  supportEmail: 'support@maxxstram.tv',
  promoBannerEnabled: true,
  promoBannerTitle: '',
  heroMediaUrl: 'https://www.youtube.com/embed/aiEFR0g2UPo',
  heroMediaType: 'youtube',
  heroMediaUpdatedAt: 0,
};

export default function App() {
  const [view, setView] = useState<ActiveView>('storefront');
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [activePromos, setActivePromos] = useState<PublicPromoInfo[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [adminUser, setAdminUser] = useState<UserProfile | null>(null);

  const [checkoutTarget, setCheckoutTarget] = useState<{
    plan: SubscriptionPlan;
    isRenewal: boolean;
    parentOrderId?: string;
  } | null>(null);

  const [authModalMode, setAuthModalMode] = useState<'customer' | 'admin' | null>(null);
  const [portalRefreshSignal, setPortalRefreshSignal] = useState(0);

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await api.getBootstrap();
      setPlans(data.plans);
      setSettings(data.settings);
      setActivePromos(Array.isArray(data.activePromos) ? data.activePromos : []);
    } catch {
      // Handled gracefully
    }
  }, []);

  useEffect(() => {
    // Initialize Analytics tracking
    Analytics.init();
    
    loadBootstrap();
    api.trackVisit().catch(() => {});

    if (getAdminToken()) {
      api
        .adminGetMe()
        .then((res) => setAdminUser(res.admin))
        .catch(() => setAdminToken(null));
    }

    const clientToken = getAuthToken();
    if (clientToken) {
      api
        .getMe()
        .then((res) => {
          if (res.user.role === 'admin') {
            if (!getAdminToken()) {
              setAdminToken(clientToken);
            }
            setAdminUser(res.user);
            setAuthToken(null);
          } else {
            setUser(res.user);
          }
        })
        .catch(() => setAuthToken(null));
    }
  }, [loadBootstrap]);

  useEffect(() => {
    if (settings.brandName) {
      document.title = `IPTV 4K Annual Plans | ${settings.brandName}`;
    }
  }, [settings.brandName]);

  // Track page view changes
  useEffect(() => {
    Analytics.pageView();
  }, [view]);

  const handleOpenAdmin = () => {
    if (adminUser && adminUser.role === 'admin') {
      setView('admin');
      Analytics.click('open_admin_dashboard');
    } else {
      setAuthModalMode('admin');
      Analytics.click('open_admin_login');
    }
  };

  const handleAuthenticated = (authedUser: UserProfile) => {
    const mode = authModalMode;
    setAuthModalMode(null);
    if (authedUser.role === 'admin') {
      setAdminUser(authedUser);
      if (mode === 'admin') {
        setView('admin');
        Analytics.custom('auth', 'login', 'admin_login_success');
      }
    } else {
      setUser(authedUser);
      if (mode === 'customer') {
        setView('client');
        Analytics.custom('auth', 'login', 'customer_login_success');
      }
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setView('storefront');
    Analytics.custom('auth', 'logout', 'user_logout');
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    setAdminUser(null);
    setView('storefront');
    Analytics.custom('auth', 'logout', 'admin_logout');
  };

  const handleSelectPlan = (plan: SubscriptionPlan) => {
    setCheckoutTarget({ plan, isRenewal: false });
    Analytics.planSelect(plan.id, plan.title, plan.priceUsdt);
    Analytics.purchaseStart(plan.id, plan.title, plan.priceUsdt);
  };

  const handleRenewOrder = (order: ClientOrderView, plan: SubscriptionPlan) => {
    setCheckoutTarget({
      plan,
      isRenewal: true,
      parentOrderId: order.id,
    });
  };

  // تم إزالة شاشة التحميل - يتم عرض الموقع مباشرة

  return (
    <I18nProvider plans={plans} settings={settings}>
      {view === 'storefront' && (
        <Storefront
          plans={plans}
          settings={settings}
          user={user}
          onSelectPlan={handleSelectPlan}
          onOpenAccount={() => {
            if (user && user.role === 'customer') {
              // Customer logged in → open their portal
              setView('client');
            } else {
              // Visitor OR Admin → open customer login modal
              // (Admin can login as customer from here)
              setAuthModalMode('customer');
            }
          }}
          onOpenAdmin={handleOpenAdmin}
        />
      )}

      {view === 'client' && user && (
        <Suspense fallback={<div className="min-h-screen bg-zinc-950" />}>
          <ClientPortal
            user={user}
            plans={plans}
            settings={settings}
            refreshSignal={portalRefreshSignal}
            onBackToStore={() => setView('storefront')}
            onOrderNewPlan={handleSelectPlan}
            onRenewOrder={handleRenewOrder}
            onLogout={handleLogout}
          />
        </Suspense>
      )}

      {view === 'admin' && adminUser && adminUser.role === 'admin' && (
        <Suspense fallback={<div className="min-h-screen bg-zinc-950" />}>
          <AdminDashboard
            user={adminUser}
            onBackToStore={() => {
              loadBootstrap();
              setView('storefront');
            }}
            onDataUpdated={loadBootstrap}
            onAdminUpdated={(updated) => setAdminUser(updated)}
            onLogout={handleAdminLogout}
          />
        </Suspense>
      )}

      {/* Bottom Support Button: Telegram + Account (shown on Storefront & Client Portal) */}
      {view !== 'admin' && (
        <FloatingSupportBar 
          settings={settings} 
          user={user}
          onOpenAccount={() => {
            if (user && user.role === 'customer') {
              // Customer already logged in → open their portal
              setView('client');
            } else if (!user) {
              // Visitor not logged in → open login modal
              setAuthModalMode('customer');
            }
          }}
        />
      )}

      {/* Outer Storefront Promo Card (Admin Toggleable) */}
      {view === 'storefront' && (
        <PromoFloatingCard settings={settings} activePromos={activePromos} />
      )}

      {/* Binance Checkout & Payment Verification Modal */}
      {checkoutTarget && (
        <Suspense fallback={null}>
          <BinanceCheckoutModal
            plan={checkoutTarget.plan}
            settings={settings}
            user={user}
            isRenewal={checkoutTarget.isRenewal}
            parentOrderId={checkoutTarget.parentOrderId}
            onUserAuthenticated={(u) => setUser(u)}
            onOrderCreated={() => setPortalRefreshSignal((n) => n + 1)}
            onGoToAccount={() => {
              setCheckoutTarget(null);
              setView('client');
            }}
            onClose={() => setCheckoutTarget(null)}
          />
        </Suspense>
      )}

      {/* Auth Modal (Client or Admin) */}
      {authModalMode && (
        <Suspense fallback={null}>
          <AuthModal
            mode={authModalMode}
            onAuthenticated={handleAuthenticated}
            onClose={() => setAuthModalMode(null)}
          />
        </Suspense>
      )}
    </I18nProvider>
  );
}
