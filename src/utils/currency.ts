import { CurrencyCode } from '../types';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  rateFromUsd: number;
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', label: 'US Dollar (USD)', rateFromUsd: 1, decimals: 0 },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro (EUR)', rateFromUsd: 0.92, decimals: 0 },
  GBP: { code: 'GBP', symbol: '£', label: 'British Pound (GBP)', rateFromUsd: 0.79, decimals: 0 },
  JPY: { code: 'JPY', symbol: '¥', label: 'Japanese Yen (JPY)', rateFromUsd: 152, decimals: 0 },
  CHF: { code: 'CHF', symbol: 'CHF ', label: 'Swiss Franc (CHF)', rateFromUsd: 0.88, decimals: 0 },
  AUD: { code: 'AUD', symbol: 'A$', label: 'Australian Dollar (AUD)', rateFromUsd: 1.53, decimals: 0 },
};

export function convertFromUsd(amountUsd: number, currency: CurrencyCode): number {
  const cfg = CURRENCIES[currency] || CURRENCIES.USD;
  return Math.round(amountUsd * cfg.rateFromUsd);
}

export function convertToUsd(amountInCurrency: number, currency: CurrencyCode): number {
  const cfg = CURRENCIES[currency] || CURRENCIES.USD;
  return Math.round(amountInCurrency / cfg.rateFromUsd);
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const cfg = CURRENCIES[currency] || CURRENCIES.USD;
  const formatted = Math.round(amount).toLocaleString('en-US');
  return `${cfg.symbol}${formatted}`;
}

export function formatUsdInCurrency(amountUsd: number, currency: CurrencyCode): string {
  return formatMoney(convertFromUsd(amountUsd, currency), currency);
}
