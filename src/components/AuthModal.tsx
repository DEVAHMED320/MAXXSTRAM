import React, { useEffect, useState } from 'react';
import { Lock, Shield, UserCheck, X } from 'lucide-react';
import { api, setAuthToken } from '../lib/api';
import { useI18n } from '../lib/i18nWrapper';
import type { UserProfile } from '../types';

interface AuthModalProps {
  mode: 'customer' | 'admin';
  onAuthenticated: (user: UserProfile) => void;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ mode, onAuthenticated, onClose }) => {
  const { t } = useI18n();
  const [adminInitialized, setAdminInitialized] = useState<boolean | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
    setLoading(true);
    try {
      if (mode === 'admin') {
        const res =
          adminInitialized === false
            ? await api.setupAdmin({ name: name || 'Platform Admin', email, password })
            : await api.login({ email, password, requireAdminRole: true });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      } else {
        const res = await api.login({ email, password });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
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
            ) : (
              <UserCheck className="h-5 w-5 text-blue-700 shrink-0" />
            )}
            <h2 className="font-display text-sm sm:text-base font-bold text-zinc-900 truncate">
              {mode === 'admin'
                ? adminInitialized === false
                  ? t('auth.adminSetupTitle')
                  : t('auth.adminLoginTitle')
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
          {mode === 'customer' && (
            <div className="rounded-xl border border-blue-200/80 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900 leading-relaxed">
              {t('auth.purchaseOnlyNote')}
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

          {mode === 'admin' && adminInitialized === false && (
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                {t('auth.nameLabel')}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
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
          </div>

          <button
            type="submit"
            disabled={loading}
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
                  : t('auth.signInBtn')}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
