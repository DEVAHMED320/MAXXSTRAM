import React, { useEffect, useState } from 'react';
import { Lock, MessageSquare, Shield, UserCheck, UserPlus, X } from 'lucide-react';
import { api, setAdminToken, setAuthToken } from '../lib/api';
import { useI18n } from '../lib/i18nWrapper';
import type { UserProfile } from '../types';

interface AuthModalProps {
  mode: 'customer' | 'admin';
  onAuthenticated: (user: UserProfile) => void;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ mode, onAuthenticated, onClose }) => {
  const { t, isRtl } = useI18n();
  const [adminInitialized, setAdminInitialized] = useState<boolean | null>(null);
  
  // New state for client registration
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSuspended, setIsSuspended] = useState(false);
  const [suspendedAccountInfo, setSuspendedAccountInfo] = useState<{
    name: string;
    email: string;
  } | null>(null);

  useEffect(() => {
    if (mode === 'admin') {
      api
        .getAdminStatus()
        .then((res) => setAdminInitialized(res.initialized))
        .catch(() => setAdminInitialized(true));
    }
  }, [mode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setIsSuspended(false);
    setSuspendedAccountInfo(null);
    setLoading(true);
    
    try {
      if (mode === 'admin') {
        // Admin authentication
        const res =
          adminInitialized === false
            ? await api.setupAdmin({ name: name || 'Platform Admin', email, password })
            : await api.adminLogin({ email, password });
        setAdminToken(res.token);
        onAuthenticated('admin' in res ? res.admin : res.user);
      } else {
        // Client authentication
        if (isRegisterMode) {
          // Register new client
          const res = await api.clientRegister({ name, email, phone, password });
          setAuthToken(res.token);
          setSuccessMessage(res.message || t('auth.registerSuccess'));
          setTimeout(() => {
            onAuthenticated(res.account);
          }, 1500);
        } else {
          // Login existing client
          const res = await api.clientLogin({ email, password });
          setAuthToken(res.token);
          onAuthenticated(res.account);
        }
      }
    } catch (err: any) {
      // Check if account is suspended (403 error)
      if (err.response?.status === 403 || err.message?.includes('suspended')) {
        setIsSuspended(true);
        setSuspendedAccountInfo({ name: name || 'User', email });
      } else {
        setError(err instanceof Error ? err.message : 'Unable to authenticate.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-3 sm:p-4 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 sm:px-6 py-3.5 sm:py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {mode === 'admin' ? (
              <Shield className="h-5 w-5 text-blue-700 shrink-0" />
            ) : isRegisterMode ? (
              <UserPlus className="h-5 w-5 text-blue-700 shrink-0" />
            ) : (
              <UserCheck className="h-5 w-5 text-blue-700 shrink-0" />
            )}
            <h2 className="font-display text-sm sm:text-base font-bold text-zinc-900 truncate">
              {mode === 'admin'
                ? adminInitialized === false
                  ? t('auth.adminSetupTitle')
                  : t('auth.adminLoginTitle')
                : isRegisterMode
                  ? t('auth.registerTitle')
                  : t('auth.clientTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {/* Suspended Account Warning */}
          {isSuspended && (
            <div className="space-y-4">
              <div className="rounded-xl border-2 border-orange-200 bg-orange-50 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="bg-orange-100 p-2 rounded-lg shrink-0">
                    <Shield className="h-6 w-6 text-orange-600" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <h3 className="font-bold text-orange-900">
                      {isRtl ? 'حسابك معلق مؤقتاً' : 'Your Account is Suspended'}
                    </h3>
                    <p className="text-sm text-orange-800 leading-relaxed">
                      {isRtl
                        ? 'عزيزي العميل، تم تعليق حسابك من قبل الإدارة. لا يمكنك تسجيل الدخول حالياً.'
                        : 'Dear customer, your account has been suspended by administration. You cannot log in at this time.'}
                    </p>
                    <div className="bg-white rounded-lg p-3 space-y-2 border border-orange-200">
                      <p className="text-xs font-semibold text-orange-900">
                        {isRtl ? 'معلومات الحساب:' : 'Account Information:'}
                      </p>
                      <p className="text-xs text-orange-800 font-mono">{suspendedAccountInfo?.email}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Support Section */}
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 space-y-3">
                <h4 className="font-semibold text-blue-900 text-sm">
                  {isRtl ? '📞 للاستفسار والمساعدة' : '📞 For Inquiries & Support'}
                </h4>
                <p className="text-xs text-blue-800 leading-relaxed">
                  {isRtl
                    ? 'يرجى التواصل مع فريق الدعم عبر تيليغرام لمعرفة سبب التعليق وإمكانية إعادة تفعيل حسابك:'
                    : 'Please contact our support team via Telegram to learn the reason for suspension and discuss reactivating your account:'}
                </p>
                <a
                  href="https://t.me/Maxxstram"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm transition-colors"
                >
                  <MessageSquare className="h-5 w-5" />
                  <span>{isRtl ? 'تواصل معنا عبر تيليغرام' : 'Contact Us on Telegram'}</span>
                </a>
                <p className="text-xs text-blue-700 text-center">
                  {isRtl ? 'سنكون سعداء بمساعدتك' : "We'll be happy to assist you"}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 px-4 border border-zinc-300 text-zinc-700 rounded-lg hover:bg-zinc-50 font-medium text-sm transition-colors"
              >
                {isRtl ? 'إغلاق' : 'Close'}
              </button>
            </div>
          )}

          {/* Normal Form (hidden when suspended) */}
          {!isSuspended && (
            <>
              {/* Client mode toggle */}
              {mode === 'customer' && !successMessage && (
                <div className="flex gap-2 p-1 bg-zinc-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setIsRegisterMode(false)}
                    className={`flex-1 py-2 px-3 text-sm font-semibold rounded-md transition-colors ${
                      !isRegisterMode
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {t('auth.signInTab')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRegisterMode(true)}
                    className={`flex-1 py-2 px-3 text-sm font-semibold rounded-md transition-colors ${
                      isRegisterMode
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {t('auth.registerTab')}
                  </button>
                </div>
              )}

              {mode === 'admin' && adminInitialized === false && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-900 leading-relaxed">
                  {t('auth.adminSetupNote')}
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  {error}
                </div>
              )}

              {successMessage && (
                <div className="rounded-xl border border-green-200 bg-green-50 px-3.5 py-2.5 text-xs text-green-800">
                  {successMessage}
                </div>
              )}

              {/* Name field (for registration and admin setup) */}
              {((mode === 'customer' && isRegisterMode) || (mode === 'admin' && adminInitialized === false)) && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    {t('auth.nameLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('auth.namePlaceholder')}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              )}

              {/* Phone field (for client registration only) */}
              {mode === 'customer' && isRegisterMode && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    {t('auth.phoneLabel')} <span className="text-zinc-400">({t('auth.optional')})</span>
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+216 12 345 678"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  {t('checkout.email')}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  {t('checkout.password')}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                />
                {((mode === 'customer' && isRegisterMode) || (mode === 'admin' && adminInitialized === false)) && (
                  <p className="mt-1 text-xs text-zinc-500">{t('auth.passwordHint')}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || !!successMessage}
                className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors"
              >
                <Lock className="h-4 w-4" />
                <span>
                  {loading
                    ? t('auth.processing')
                    : mode === 'admin'
                      ? adminInitialized === false
                        ? t('auth.adminSetupBtn')
                        : t('auth.adminLoginBtn')
                      : isRegisterMode
                        ? t('auth.registerBtn')
                        : t('auth.signInBtn')}
                </span>
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
