import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { BinanceCheckoutModal } from './components/BinanceCheckoutModal';
import { ClientPortal } from './components/ClientPortal';
import { FloatingSupportBar } from './components/FloatingSupportBar';
import { PromoFloatingCard } from './components/PromoFloatingCard';
import { Storefront } from './components/Storefront';
import { LoadingScreen } from './components/LoadingScreen';
import { api, getAuthToken, setAuthToken } from './lib/api';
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
};

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState<ActiveView>('storefront');
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [activePromos, setActivePromos] = useState<PublicPromoInfo[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);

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
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    // Initialize Analytics tracking
    Analytics.init();
    
    loadBootstrap();
    api.trackVisit().catch(() => {});

    if (getAuthToken()) {
      api
        .getMe()
        .then((res) => setUser(res.user))
        .catch(() => setAuthToken(null));
    }

    // Hide loading screen after a minimum time
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, [loadBootstrap]);

  // Track page view changes
  useEffect(() => {
    Analytics.pageView();
  }, [view]);

  const handleOpenAdmin = () => {
    if (user && user.role === 'admin') {
      setView('admin');
      Analytics.click('open_admin_dashboard');
    } else {
      setAuthModalMode('admin');
      Analytics.click('open_admin_login');
    }
  };

  const handleAuthenticated = (authedUser: UserProfile) => {
    setUser(authedUser);
    const mode = authModalMode;
    setAuthModalMode(null);
    if (mode === 'admin' && authedUser.role === 'admin') {
      setView('admin');
      Analytics.custom('auth', 'login', 'admin_login_success');
    } else if (mode === 'customer') {
      setView(authedUser.role === 'admin' ? 'admin' : 'client');
      Analytics.custom('auth', 'login', 'customer_login_success');
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setView('storefront');
    Analytics.custom('auth', 'logout', 'user_logout');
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

  // Show loading screen on initial load
  if (isLoading) {
    return <LoadingScreen onLoadComplete={() => setIsLoading(false)} />;
  }

  if (loadingBootstrap && plans.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/40 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 shadow-lg animate-pulse">
            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
            </svg>
          </div>
          <p className="font-display text-xl font-bold text-zinc-900">Maxxstram</p>
          <p className="text-sm text-zinc-600">Loading platform...</p>
        </div>
      </div>
    );
  }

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
      )}

      {view === 'admin' && user && user.role === 'admin' && (
        <AdminDashboard
          user={user}
          onBackToStore={() => setView('storefront')}
          onDataUpdated={loadBootstrap}
          onLogout={handleLogout}
        />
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
      )}

      {/* Auth Modal (Client or Admin) */}
      {authModalMode && (
        <AuthModal
          mode={authModalMode}
          onAuthenticated={handleAuthenticated}
          onClose={() => setAuthModalMode(null)}
        />
      )}
    </I18nProvider>
  );
}
