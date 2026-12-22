import type { CurrencyRates, PlatformSettings, SupportedCurrency } from '../types';

export const DEFAULT_CURRENCY: SupportedCurrency = 'USD';

export const DEFAULT_CURRENCY_RATES: CurrencyRates = {
  USD: 1,
  EUR: 0.94,
  TND: 3.12,
};

export interface CurrencyMeta {
  code: SupportedCurrency;
  symbol: string;
  position: 'prefix' | 'suffix';
  decimals: number;
  label: string;
}

export const CURRENCY_META: Record<SupportedCurrency, CurrencyMeta> = {
  USD: {
    code: 'USD',
    symbol: '$',
    position: 'prefix',
    decimals: 2,
    label: 'USD ($)',
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    position: 'prefix',
    decimals: 2,
    label: 'EUR (€)',
  },
  TND: {
    code: 'TND',
    symbol: 'DT',
    position: 'suffix',
    decimals: 2,
    label: 'TND (DT)',
  },
};

export function normalizeCurrency(value: unknown): SupportedCurrency {
  if (value === 'EUR' || value === 'TND' || value === 'USD') {
    return value;
  }
  return DEFAULT_CURRENCY;
}

export function normalizeCurrencyRates(rates?: Partial<CurrencyRates> | null): CurrencyRates {
  const eur = Number(rates?.EUR);
  const tnd = Number(rates?.TND);
  return {
    USD: 1,
    EUR: Number.isFinite(eur) && eur > 0 ? Math.round(eur * 10000) / 10000 : DEFAULT_CURRENCY_RATES.EUR,
    TND: Number.isFinite(tnd) && tnd > 0 ? Math.round(tnd * 10000) / 10000 : DEFAULT_CURRENCY_RATES.TND,
  };
}

export function getActiveCurrency(settings?: Pick<PlatformSettings, 'currency'> | null): SupportedCurrency {
  return normalizeCurrency(settings?.currency);
}

export function getCurrencyRate(
  settings?: Pick<PlatformSettings, 'currency' | 'currencyRates'> | null,
  targetCurrency?: SupportedCurrency,
): number {
  const code = targetCurrency || getActiveCurrency(settings);
  if (code === 'USD') return 1;
  const rates = normalizeCurrencyRates(settings?.currencyRates);
  return rates[code];
}

export function convertFromUsd(
  amountUsd: number,
  settings?: Pick<PlatformSettings, 'currency' | 'currencyRates'> | null,
  targetCurrency?: SupportedCurrency,
): number {
  const numeric = Number(amountUsd);
  if (!Number.isFinite(numeric)) return 0;
  const rate = getCurrencyRate(settings, targetCurrency);
  return Math.round(numeric * rate * 100) / 100;
}

export function formatCurrency(
  amountUsd: number,
  settings?: Pick<PlatformSettings, 'currency' | 'currencyRates'> | null,
  options?: {
    currency?: SupportedCurrency;
    forceDecimals?: boolean;
    showCode?: boolean;
  },
): string {
  const code = options?.currency || getActiveCurrency(settings);
  const meta = CURRENCY_META[code];
  const converted = convertFromUsd(amountUsd, settings, code);

  const isWhole = Math.abs(converted - Math.round(converted)) < 0.001;
  const formattedNumber =
    options?.forceDecimals || !isWhole
      ? converted.toLocaleString('en-US', {
          minimumFractionDigits: meta.decimals,
          maximumFractionDigits: meta.decimals,
        })
      : Math.round(converted).toLocaleString('en-US');

  const core =
    meta.position === 'prefix'
      ? `${meta.symbol}${formattedNumber}`
      : `${formattedNumber} ${meta.symbol}`;

  if (options?.showCode && code === 'USD') {
    return `${core} USDT`;
  }
  return core;
}

export function formatPerYearLabel(
  perYearText: string,
  settings?: Pick<PlatformSettings, 'currency'> | null,
): string {
  const code = getActiveCurrency(settings);
  if (code === 'USD') return perYearText;
  if (code === 'EUR') return perYearText.replace(/USDT/i, 'EUR');
  return perYearText.replace(/USDT\s*/i, '');
}
