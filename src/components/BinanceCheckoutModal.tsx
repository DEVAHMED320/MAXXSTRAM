import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Image as ImageIcon,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  Tag,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { api, setAuthToken } from '../lib/api';
import { formatCurrency, getActiveCurrency } from '../lib/currency';
import { useI18n } from '../lib/i18nWrapper';
import type { ClientOrderView, PlatformSettings, SubscriptionPlan, UserProfile } from '../types';
import { BinanceQrDisplay } from './BinanceQrDisplay';

interface BinanceCheckoutModalProps {
  plan: SubscriptionPlan;
  settings: PlatformSettings;
  user: UserProfile | null;
  isRenewal?: boolean;
  parentOrderId?: string;
  onUserAuthenticated: (user: UserProfile) => void;
  onOrderCreated: (order: ClientOrderView) => void;
  onGoToAccount: () => void;
  onClose: () => void;
}

async function compressImageIfNeeded(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Invalid image file.'));
        return;
      }
      if (file.size <= 900_000) {
        resolve(result);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Failed to load image for compression'));
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export const BinanceCheckoutModal: React.FC<BinanceCheckoutModalProps> = ({
  plan,
  settings,
  user,
  isRenewal = false,
  parentOrderId,
  onUserAuthenticated,
  onOrderCreated,
  onGoToAccount,
  onClose,
}) => {
  const { t, translatePlan, translateWalletNote } = useI18n();
  const localizedPlan = translatePlan(plan);

  const [step, setStep] = useState<'pay' | 'verify' | 'done'>('pay');
  const paypalEnabled = Boolean(settings.paypalEnabled);
  const paypalConfigured = Boolean(settings.paypalClientId?.trim() && settings.paypalHasSecret);
  const paypalAvailable = paypalEnabled && paypalConfigured;
  const [paymentMethod, setPaymentMethod] = useState<'binance' | 'paypal'>('binance');
  const [paypalSdkReady, setPaypalSdkReady] = useState(false);
  const [paypalSdkError, setPaypalSdkError] = useState('');
  const [paypalProcessing, setPaypalProcessing] = useState(false);
  const paypalContainerRef = useRef<HTMLDivElement | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountPercent: number;
  } | null>(null);
  const [promoError, setPromoError] = useState('');
  const [validatingPromo, setValidatingPromo] = useState(false);

  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const [copiedId, setCopiedId] = useState(false);
  const [binanceTxId, setBinanceTxId] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [proofDataUrl, setProofDataUrl] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [testClientSession, setTestClientSession] = useState<{
    token: string;
    account: UserProfile;
  } | null>(null);
  const [createdOrder, setCreatedOrder] = useState<ClientOrderView | null>(null);
  const [error, setError] = useState('');

  const round2 = (n: number) => Math.round(n * 100) / 100;
  const subtotalUsdt = round2(plan.priceUsdt * quantity);
  const discountAmountUsdt = appliedPromo
    ? round2((subtotalUsdt * appliedPromo.discountPercent) / 100)
    : 0;
  const finalAmountUsdt = appliedPromo
    ? Math.max(0.5, round2(subtotalUsdt - discountAmountUsdt))
    : subtotalUsdt;

  const isCustomerAuthed =
    (user && user.role === 'customer') || Boolean(testClientSession?.token);

  const latestPaypalPayloadRef = useRef({
    planId: plan.id,
    quantity,
    promoCode: appliedPromo?.code,
    customerNote,
    isRenewal,
    parentOrderId,
    authToken: testClientSession?.token,
  });
  latestPaypalPayloadRef.current = {
    planId: plan.id,
    quantity,
    promoCode: appliedPromo?.code,
    customerNote,
    isRenewal,
    parentOrderId,
    authToken: testClientSession?.token,
  };

  const paypalCurrency = getActiveCurrency(settings) === 'EUR' ? 'EUR' : 'USD';

  useEffect(() => {
    if (
      !paypalAvailable ||
      paymentMethod !== 'paypal' ||
      step !== 'pay' ||
      !isCustomerAuthed
    ) {
      return;
    }

    const clientId = settings.paypalClientId?.trim();
    if (!clientId) return;

    let cancelled = false;
    setPaypalSdkError('');

    const scriptId = 'paypal-js-sdk-script';
    const expectedSrc = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=${paypalCurrency}&intent=capture&enable-funding=card`;

    const existingScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (existingScript && existingScript.src === expectedSrc) {
      if ((window as any).paypal?.Buttons) {
        setPaypalSdkReady(true);
        return;
      }
      const onLoad = () => {
        if (!cancelled) setPaypalSdkReady(true);
      };
      const onError = () => {
        if (!cancelled) {
          setPaypalSdkReady(false);
          setPaypalSdkError(t('checkout.paypalLoadError'));
        }
      };
      existingScript.addEventListener('load', onLoad);
      existingScript.addEventListener('error', onError);
      return () => {
        cancelled = true;
        existingScript.removeEventListener('load', onLoad);
        existingScript.removeEventListener('error', onError);
      };
    }

    if (existingScript && existingScript.src !== expectedSrc) {
      existingScript.remove();
      delete (window as any).paypal;
      setPaypalSdkReady(false);
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.src = expectedSrc;
    script.async = true;
    script.onload = () => {
      if (!cancelled) setPaypalSdkReady(true);
    };
    script.onerror = () => {
      if (!cancelled) {
        setPaypalSdkReady(false);
        setPaypalSdkError(t('checkout.paypalLoadError'));
      }
    };
    document.body.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [
    paypalAvailable,
    paymentMethod,
    step,
    isCustomerAuthed,
    settings.paypalClientId,
    paypalCurrency,
    t,
  ]);

  const onOrderCreatedRef = useRef(onOrderCreated);
  onOrderCreatedRef.current = onOrderCreated;
  const paypalLoadErrRef = useRef(t('checkout.paypalLoadError'));
  paypalLoadErrRef.current = t('checkout.paypalLoadError');
  const paypalPayErrRef = useRef(t('checkout.paypalPaymentError'));
  paypalPayErrRef.current = t('checkout.paypalPaymentError');

  useEffect(() => {
    if (
      !paypalSdkReady ||
      paymentMethod !== 'paypal' ||
      step !== 'pay' ||
      !isCustomerAuthed ||
      !paypalContainerRef.current
    ) {
      return;
    }

    const paypalObj = (window as any).paypal;
    if (!paypalObj?.Buttons) return;

    paypalContainerRef.current.innerHTML = '';
    const buttons = paypalObj.Buttons({
      style: {
        layout: 'vertical',
        color: 'gold',
        shape: 'rect',
        label: 'paypal',
      },
      createOrder: async () => {
        setError('');
        try {
          const p = latestPaypalPayloadRef.current;
          const res = await api.createPaypalOrder(
            {
              planId: p.planId,
              quantity: p.quantity,
              promoCode: p.promoCode,
            },
            p.authToken,
          );
          return res.paypalOrderId;
        } catch (err) {
          const msg = err instanceof Error ? err.message : paypalPayErrRef.current;
          setError(msg);
          throw err;
        }
      },
      onApprove: async (data: { orderID: string }) => {
        setError('');
        setPaypalProcessing(true);
        try {
          const p = latestPaypalPayloadRef.current;
          const res = await api.capturePaypalOrder(
            {
              paypalOrderId: data.orderID,
              planId: p.planId,
              quantity: p.quantity,
              promoCode: p.promoCode,
              customerNote: p.customerNote,
              isRenewal: p.isRenewal,
              parentOrderId: p.parentOrderId,
            },
            p.authToken,
          );
          setCreatedOrder(res.order);
          onOrderCreatedRef.current(res.order);
          setStep('done');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'PayPal payment capture failed.');
        } finally {
          setPaypalProcessing(false);
        }
      },
      onError: (err: unknown) => {
        setError((prev) =>
          prev ||
          (err instanceof Error && err.message ? err.message : paypalPayErrRef.current),
        );
      },
    });

    if (buttons.isEligible()) {
      buttons.render(paypalContainerRef.current).catch(() => {});
    }
  }, [paypalSdkReady, paymentMethod, step, isCustomerAuthed]);

  const handlePaypalInlineAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const isAdminTesting = user?.role === 'admin';
    try {
      let authRes: { token: string; account: UserProfile };
      if (authMode === 'register') {
        authRes = await api.clientRegister({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          password,
        });
      } else {
        authRes = await api.clientLogin({
          email: email.trim(),
          password,
        });
      }

      if (isAdminTesting) {
        setTestClientSession({ token: authRes.token, account: authRes.account });
      } else {
        setAuthToken(authRes.token);
        onUserAuthenticated(authRes.account);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyPromo = async () => {
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned) {
      setPromoError('Please enter a promo code.');
      return;
    }
    setPromoError('');
    setValidatingPromo(true);
    try {
      const res = await api.validatePromo({
        code: cleaned,
        planId: plan.id,
        quantity,
      });
      setAppliedPromo({ code: res.code, discountPercent: res.discountPercent });
      setPromoInput(res.code);
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err instanceof Error ? err.message : 'Invalid promo code.');
    } finally {
      setValidatingPromo(false);
    }
  };

  const handleCopyPayId = async () => {
    try {
      await navigator.clipboard.writeText(settings.binancePayId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleProofChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file (PNG, JPG, WebP).');
      return;
    }
    try {
      const compressed = await compressImageIfNeeded(file);
      setProofDataUrl(compressed);
      setProofFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const submitOrderRequest = async (authTokenOverride?: string) => {
    const res = await api.createOrder(
      {
        planId: plan.id,
        quantity,
        promoCode: appliedPromo?.code,
        binanceTxId,
        paymentProofDataUrl: proofDataUrl,
        customerNote,
        isRenewal,
        parentOrderId,
      },
      authTokenOverride,
    );
    if (!authTokenOverride && res.token && res.user) {
      setAuthToken(res.token);
      onUserAuthenticated(res.user);
    }
    setCreatedOrder(res.order);
    onOrderCreated(res.order);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofDataUrl) {
      setError('Please attach your Binance Pay transfer screenshot first.');
      return;
    }
    setError('');

    // If not logged in as a customer (guest or admin testing), proceed to Activation step to sign in / create a client account
    if (!user || user.role !== 'customer') {
      setStep('done');
      return;
    }

    setSubmitting(true);
    try {
      await submitOrderRequest();
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleActivateWithAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofDataUrl) {
      setError('Please attach your Binance Pay transfer screenshot first.');
      setStep('verify');
      return;
    }
    setError('');
    setSubmitting(true);
    const isAdminTesting = user?.role === 'admin';
    try {
      let authRes: { token: string; account: UserProfile };
      if (authMode === 'register') {
        authRes = await api.clientRegister({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          password,
        });
      } else {
        authRes = await api.clientLogin({
          email: email.trim(),
          password,
        });
      }

      if (isAdminTesting) {
        // Keep Admin token in localStorage intact so open Admin tabs do not get 403
        setTestClientSession({ token: authRes.token, account: authRes.account });
        await submitOrderRequest(authRes.token);
      } else {
        setAuthToken(authRes.token);
        onUserAuthenticated(authRes.account);
        await submitOrderRequest();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-3 sm:p-4 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={localizedPlan.title}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-4 sm:px-6 py-3.5 sm:py-4">
          <div className="min-w-0">
            <p className="text-xs text-zinc-500">
              {isRenewal ? t('checkout.renewalLabel') : t('checkout.newLabel')}
            </p>
            <h2 className="text-base sm:text-lg font-bold text-zinc-900 truncate">{localizedPlan.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Stepper bar */}
        <div className="grid grid-cols-3 border-b border-zinc-200 bg-white text-center text-[11px] sm:text-xs font-semibold">
          <div
            className={`py-2.5 sm:py-3 px-1 border-b-2 truncate ${
              step === 'pay' ? 'border-blue-700 text-blue-700' : 'border-transparent text-zinc-500'
            }`}
          >
            {t('checkout.step1')}
          </div>
          <div
            className={`py-2.5 sm:py-3 px-1 border-b-2 truncate ${
              step === 'verify'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-zinc-500'
            }`}
          >
            {t('checkout.step2')}
          </div>
          <div
            className={`py-2.5 sm:py-3 px-1 border-b-2 truncate ${
              step === 'done'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-zinc-500'
            }`}
          >
            {t('checkout.step3')}
          </div>
        </div>

        <div className="p-4 sm:p-6 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          {/* Step 1: Quantity, Promo Code & Binance Pay QR/ID */}
          {step === 'pay' && (
            <div className="space-y-4 sm:space-y-5">
              {/* Quantity & Promo Code Panel */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 rounded-2xl border border-zinc-200 bg-white p-3.5 sm:p-4">
                {/* Multi-Account Quantity Stepper */}
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-zinc-700">
                      {t('checkout.accountsQty')}
                    </label>
                    <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                      {formatCurrency(plan.priceUsdt, settings)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300 bg-[#F8FAFC] text-zinc-800 hover:bg-zinc-100 disabled:opacity-40 transition-colors shrink-0"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={quantity}
                      onChange={(e) => {
                        const v = Math.floor(Number(e.target.value) || 1);
                        setQuantity(Math.min(50, Math.max(1, v)));
                      }}
                      className="min-w-0 flex-1 h-10 rounded-xl border border-zinc-300 bg-white px-3 text-center font-mono text-sm font-bold text-zinc-900 focus:border-blue-700 focus:outline-none tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                      disabled={quantity >= 50}
                      aria-label="Increase quantity"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300 bg-[#F8FAFC] text-zinc-800 hover:bg-zinc-100 disabled:opacity-40 transition-colors shrink-0"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Promo Code Input */}
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-zinc-700">
                    {t('checkout.promoCodeLabel')}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <div className="relative min-w-0 flex-1">
                      <Tag className="absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400 pointer-events-none" />
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => {
                          setPromoInput(e.target.value.toUpperCase());
                          if (promoError) setPromoError('');
                        }}
                        disabled={Boolean(appliedPromo)}
                        placeholder={t('checkout.promoPlaceholder')}
                        className="w-full h-10 rounded-xl border border-zinc-300 bg-white ps-8 pe-3 font-mono text-xs font-semibold uppercase text-zinc-900 placeholder:normal-case placeholder:font-sans focus:border-blue-700 focus:outline-none disabled:bg-zinc-50"
                      />
                    </div>
                    {appliedPromo ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedPromo(null);
                          setPromoInput('');
                          setPromoError('');
                        }}
                        className="inline-flex h-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 whitespace-nowrap shrink-0"
                      >
                        {t('checkout.promoRemove')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        disabled={validatingPromo || !promoInput.trim()}
                        className="inline-flex h-10 items-center justify-center rounded-xl bg-zinc-900 px-3.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
                      >
                        {t('checkout.promoApply')}
                      </button>
                    )}
                  </div>
                  {promoError && <p className="text-[11px] font-medium text-rose-600">{promoError}</p>}
                  {appliedPromo && (
                    <p className="text-[11px] font-semibold text-emerald-700">
                      {appliedPromo.code} (-{appliedPromo.discountPercent}% · -{formatCurrency(discountAmountUsdt, settings)})
                    </p>
                  )}
                </div>
              </div>

              {/* Payment Method Switcher (shown whenever PayPal is enabled in Admin Settings) */}
              {paypalEnabled && (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setPaymentMethod('binance');
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                      paymentMethod === 'binance'
                        ? 'border-blue-700 bg-blue-50 text-blue-800 ring-1 ring-blue-700'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>Binance Pay (USDT)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setPaymentMethod('paypal');
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                      paymentMethod === 'paypal'
                        ? 'border-blue-700 bg-blue-50 text-blue-800 ring-1 ring-blue-700'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                    }`}
                  >
                    <CreditCard className="h-4 w-4 shrink-0" />
                    <span>{t('checkout.paypalMethodLabel')}</span>
                    {!paypalConfigured && (
                      <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600">
                        {t('checkout.paypalOfflineBadge')}
                      </span>
                    )}
                  </button>
                </div>
              )}

              {paymentMethod === 'binance' || !paypalEnabled ? (
                <>
                  <div className="flex flex-col md:flex-row items-center gap-5 sm:gap-6 rounded-2xl border border-zinc-200 bg-[#FAFAFA] p-4 sm:p-5">
                    <div className="shrink-0 text-center">
                      <BinanceQrDisplay
                        payId={settings.binancePayId}
                        customQrUrl={settings.binanceQrImageUrl}
                        size={172}
                      />
                      <p className="mt-2 text-xs text-zinc-500">{t('checkout.scanQr')}</p>
                    </div>

                    <div className="flex-1 w-full space-y-4 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3">
                        <div>
                          <span className="text-sm text-zinc-600">{t('checkout.amountToSend')}</span>
                          {quantity > 1 && (
                            <p className="text-[11px] text-zinc-500 tabular-nums">
                              {t('checkout.subtotalLabel', { qty: quantity })} · {formatCurrency(subtotalUsdt, settings)}
                            </p>
                          )}
                        </div>
                        <div className="text-end">
                          {appliedPromo && (
                            <span className="me-2 font-mono text-sm text-zinc-400 line-through tabular-nums">
                              {formatCurrency(subtotalUsdt, settings)}
                            </span>
                          )}
                          <span className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
                            {formatCurrency(finalAmountUsdt, settings, { showCode: true })}
                          </span>
                          {getActiveCurrency(settings) !== 'USD' && (
                            <p className="text-[11px] font-mono text-zinc-500 tabular-nums">
                              ≈ ${finalAmountUsdt} USDT
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label className="block text-xs font-semibold text-zinc-600">
                            {t('checkout.payIdLabel')}
                          </label>
                          <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800">
                            Maxstram
                          </span>
                        </div>
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                          <div className="min-w-0 flex-1 rounded-xl border border-zinc-300 bg-white px-3.5 sm:px-4 py-2.5 font-mono text-sm sm:text-base font-bold text-zinc-900 tracking-wide select-all break-all">
                            {settings.binancePayId}
                          </div>
                          <button
                            type="button"
                            onClick={handleCopyPayId}
                            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 transition-colors whitespace-nowrap shrink-0"
                          >
                            {copiedId ? (
                              <>
                                <Check className="h-4 w-4 text-emerald-600" />
                                <span>{t('checkout.copied')}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4" />
                                <span>{t('checkout.copyId')}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-zinc-600 leading-relaxed">
                        {translateWalletNote(settings.binanceWalletNote)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-zinc-500">
                      {t('checkout.durationNote', { days: plan.durationDays })}
                    </p>
                    <button
                      type="button"
                      onClick={() => setStep('verify')}
                      className="w-full sm:w-auto inline-flex h-11 items-center justify-center rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                    >
                      {t('checkout.paidNext')}
                    </button>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-zinc-200 bg-[#FAFAFA] p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3">
                    <div>
                      <span className="text-sm font-semibold text-zinc-700">
                        {t('checkout.paypalTotalLabel')}
                      </span>
                      {getActiveCurrency(settings) === 'TND' && (
                        <p className="text-[11px] text-zinc-500">
                          {t('checkout.paypalUsdChargeNote', { usd: finalAmountUsdt })}
                        </p>
                      )}
                    </div>
                    <div className="text-end">
                      <span className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
                        {formatCurrency(finalAmountUsdt, settings)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      {t('checkout.noteLabel')}
                    </label>
                    <input
                      type="text"
                      value={customerNote}
                      onChange={(e) => setCustomerNote(e.target.value)}
                      placeholder="e.g. LG Smart TV / IPTV Smarters"
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>

                  {!paypalConfigured ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-center space-y-2.5">
                      <p className="text-xs font-bold text-amber-900">
                        {t('checkout.paypalOfflineTitle')}
                      </p>
                      <p className="text-[11px] text-amber-800 leading-relaxed">
                        {t('checkout.paypalOfflineDesc')}
                      </p>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('binance')}
                        className="inline-flex h-9 items-center justify-center rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
                      >
                        Binance Pay (USDT)
                      </button>
                    </div>
                  ) : !isCustomerAuthed ? (
                    <form
                      onSubmit={handlePaypalInlineAuth}
                      className="rounded-xl border border-blue-200 bg-white p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-zinc-900">
                          {t('checkout.paypalLoginRequired')}
                        </p>
                        <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setAuthMode('register')}
                            className={`rounded-md px-2.5 py-1 font-semibold ${
                              authMode === 'register'
                                ? 'bg-blue-700 text-white'
                                : 'text-zinc-600'
                            }`}
                          >
                            {t('checkout.newAccountTab')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setAuthMode('login')}
                            className={`rounded-md px-2.5 py-1 font-semibold ${
                              authMode === 'login'
                                ? 'bg-blue-700 text-white'
                                : 'text-zinc-600'
                            }`}
                          >
                            {t('checkout.existingAccountTab')}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {authMode === 'register' && (
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={t('auth.namePlaceholder')}
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-blue-700 focus:outline-none"
                          />
                        )}
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={t('auth.emailPlaceholder')}
                          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-blue-700 focus:outline-none"
                        />
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={t('auth.passwordPlaceholder')}
                          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs text-zinc-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full inline-flex h-10 items-center justify-center rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                      >
                        {submitting ? t('admin.saving') : t('checkout.paypalContinueBtn')}
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-3">
                      {paypalSdkError && (
                        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                          {paypalSdkError}
                        </div>
                      )}
                      {paypalProcessing && (
                        <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800">
                          {t('checkout.paypalProcessing')}
                        </div>
                      )}
                      {!paypalSdkReady && !paypalSdkError && (
                        <div className="py-6 text-center text-xs text-zinc-500">
                          {t('checkout.paypalLoading')}
                        </div>
                      )}
                      <div ref={paypalContainerRef} className="min-h-[48px]" />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Verification Image Upload + Subscriber Account (Only Opened Upon Order Submission) */}
          {step === 'verify' && (
            <form onSubmit={handleSubmitOrder} className="space-y-5">
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950 space-y-2">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">{t('checkout.verifyTitle')}</p>
                    <p className="mt-1 text-xs leading-relaxed text-amber-900">
                      {t('checkout.verifyDesc')}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-amber-200/80 pt-2 text-xs font-semibold text-amber-950">
                  <span>{t('checkout.accountsSummary', { qty: quantity })}</span>
                  {appliedPromo && (
                    <span>
                      · {t('checkout.promoSummary', { code: appliedPromo.code, percent: appliedPromo.discountPercent })}
                    </span>
                  )}
                  <span className="ms-auto font-mono font-bold">
                    {formatCurrency(finalAmountUsdt, settings, { showCode: true })}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-2">
                  {t('checkout.uploadLabel')}
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 bg-[#FAFAFA] px-4 py-6 text-center hover:border-blue-700 hover:bg-blue-50/30 transition-colors">
                  {proofDataUrl ? (
                    <div className="space-y-3">
                      <img
                        src={proofDataUrl}
                        alt="Payment proof preview"
                        className="mx-auto max-h-48 rounded-lg border border-zinc-200 object-contain"
                      />
                      <div className="flex items-center justify-center gap-2 text-xs font-semibold text-blue-700">
                        <ImageIcon className="h-4 w-4" />
                        <span>
                          {proofFileName ? `${proofFileName} — ` : ''}
                          {t('checkout.changeImage')}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <Upload className="h-8 w-8 text-zinc-400 mb-2" />
                      <span className="text-sm font-semibold text-zinc-800">
                        {t('checkout.uploadPrompt')}
                      </span>
                      <span className="mt-1 text-xs text-zinc-500">
                        {t('checkout.uploadFormats')}
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProofChange}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    {t('checkout.txIdLabel')}
                  </label>
                  <input
                    type="text"
                    value={binanceTxId}
                    onChange={(e) => setBinanceTxId(e.target.value)}
                    placeholder="e.g. 294810294810"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-mono text-zinc-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    {t('checkout.noteLabel')}
                  </label>
                  <input
                    type="text"
                    value={customerNote}
                    onChange={(e) => setCustomerNote(e.target.value)}
                    placeholder="e.g. LG Smart TV / IPTV Smarters"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('pay')}
                  className="w-full sm:w-auto inline-flex h-11 items-center justify-center rounded-xl border border-zinc-300 px-5 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 transition-colors"
                >
                  {t('checkout.backToPay')}
                </button>
                <button
                  type="submit"
                  disabled={submitting || !proofDataUrl}
                  className="w-full sm:w-auto inline-flex h-11 items-center justify-center rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {submitting ? t('checkout.submitting') : t('checkout.submitProof')}
                </button>
              </div>
            </form>
          )}

          {/* Step 3: Activation (Account setup if guest/admin, then Confirmation) */}
          {step === 'done' && !createdOrder && (
            <form onSubmit={handleActivateWithAccount} className="space-y-5">
              {user?.role === 'admin' && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
                  Vous êtes connecté en tant qu&apos;Admin. Créez ou connectez un compte client ci-dessous pour finaliser et tester l&apos;activation de cette commande.
                </div>
              )}

              <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-3.5">
                <div className="flex items-start gap-2.5">
                  <UserPlus className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-zinc-900">
                      {t('checkout.subscriberAccountTitle')}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-600 leading-relaxed">
                      {t('checkout.authDesc')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-zinc-200/70 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setError('');
                    }}
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      authMode === 'register'
                        ? 'bg-white text-zinc-900 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {t('checkout.tabRegister')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setError('');
                    }}
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      authMode === 'login'
                        ? 'bg-white text-zinc-900 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {t('checkout.tabLogin')}
                  </button>
                </div>

                {authMode === 'register' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {t('checkout.fullName')}
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Morgan"
                        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        {t('checkout.phoneOptional')}
                      </label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 ..."
                        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 font-mono focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 font-mono focus:border-blue-700 focus:outline-none"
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
                      placeholder="Min. 6 characters"
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('verify')}
                  className="w-full sm:w-auto inline-flex h-11 items-center justify-center rounded-xl border border-zinc-300 px-5 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 transition-colors"
                >
                  {t('checkout.backToPay')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex h-11 items-center justify-center rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {submitting ? t('checkout.submitting') : t('checkout.submitProof')}
                </button>
              </div>
            </form>
          )}

          {/* Step 3: Confirmation */}
          {step === 'done' && createdOrder && (
            <div className="py-3 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>

              <div className="space-y-2 max-w-lg mx-auto">
                <h3 className="text-xl font-bold text-zinc-900">{t('checkout.doneTitle')}</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  {t('checkout.doneDesc', { order: createdOrder?.orderNumber || '' })}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-4 text-start text-xs text-zinc-600 space-y-2 max-w-md mx-auto">
                <div className="flex justify-between gap-4 border-b border-zinc-200/70 pb-2">
                  <span>{t('checkout.orderNumberLabel')}</span>
                  <span className="font-mono font-bold text-zinc-900 select-all">
                    {createdOrder?.orderNumber}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span>{t('checkout.selectedPlan')}</span>
                  <span className="font-semibold text-zinc-900">{localizedPlan.title}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span>{t('checkout.accountsQty')}</span>
                  <span className="font-mono font-bold text-zinc-900">
                    {createdOrder?.quantity || quantity}
                  </span>
                </div>
                {createdOrder?.promoCode && (
                  <div className="flex justify-between gap-4">
                    <span>{t('checkout.promoCodeLabel')}</span>
                    <span className="font-mono font-semibold text-emerald-700">
                      {createdOrder.promoCode} (-{createdOrder.discountPercent}%)
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span>{t('checkout.amountToSend')}</span>
                  <span className="font-mono font-bold text-zinc-900">
                    {formatCurrency(createdOrder?.amountUsdt ?? finalAmountUsdt, settings, { showCode: true })}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span>{t('checkout.validity')}</span>
                  <span className="font-semibold text-zinc-900">{t('checkout.validityVal')}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span>{t('checkout.orderStatus')}</span>
                  <span className="font-semibold text-amber-700">
                    {t('checkout.statusPending')}
                  </span>
                </div>
              </div>

              {/* Screenshot + Telegram Admin Confirmation Callout */}
              <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-start max-w-md mx-auto space-y-3">
                <div className="flex items-start gap-2.5">
                  <Camera className="h-5 w-5 text-sky-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-sky-950">
                      {t('checkout.telegramFollowupTitle')}
                    </p>
                    <p className="text-xs text-sky-900 leading-relaxed">
                      {t('checkout.telegramFollowupDesc', {
                        order: createdOrder?.orderNumber || '',
                      })}
                    </p>
                  </div>
                </div>
                <a
                  href={settings.telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 text-xs font-semibold text-white hover:bg-sky-700 transition-colors"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{t('checkout.telegramFollowupBtn')}</span>
                </a>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (testClientSession) {
                      setAuthToken(testClientSession.token);
                      onUserAuthenticated(testClientSession.account);
                    }
                    onGoToAccount();
                  }}
                  className="w-full sm:w-auto inline-flex h-11 items-center justify-center rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                >
                  {t('checkout.goToAccount')}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto inline-flex h-11 items-center justify-center rounded-xl border border-zinc-300 px-6 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 transition-colors"
                >
                  {t('checkout.backToStore')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
