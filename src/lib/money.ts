import type { Cents } from '../types/catalog';

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(currency: string, locale: string): Intl.NumberFormat {
  const key = `${locale}|${currency}`;
  let instance = formatters.get(key);
  if (!instance) {
    instance = new Intl.NumberFormat(locale, { style: 'currency', currency });
    formatters.set(key, instance);
  }
  return instance;
}

/** 2798 -> "$27.98" */
export function formatCents(cents: Cents, currency = 'USD', locale = 'en-US'): string {
  return formatter(currency, locale).format(cents / 100);
}
