import type { Configuration, Product, Quantities } from '../types/catalog';
import {
  type CatalogIndex,
  clampQuantity,
  findVariant,
  quantityBounds,
  variantIdsOf,
} from './catalogIndex';

export const STORAGE_KEY = 'secure-bundle-builder:saved-system';
const SCHEMA_VERSION = 1;

interface SavedSystemV1 {
  version: typeof SCHEMA_VERSION;
  savedAt: string;
  catalogVersion: number;
  configuration: Configuration;
}

export type SaveResult = { ok: true; savedAt: Date } | { ok: false; error: string };

export interface LoadedSystem {
  configuration: Configuration;
  savedAt: Date | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    // Accessing localStorage throws when storage is blocked (e.g. some privacy modes).
    return null;
  }
}

/**
 * Coerces untrusted data (a saved system or the catalog's default) into a valid
 * configuration for the current catalog: unknown products, variants, plans and steps
 * are dropped, quantities are clamped and required products get their minimum.
 */
export function sanitizeConfiguration(raw: unknown, index: CatalogIndex): Configuration {
  const source = isRecord(raw) ? raw : {};
  const rawQuantities = isRecord(source.quantities) ? source.quantities : {};
  const rawActive = isRecord(source.activeVariants) ? source.activeVariants : {};

  const quantities: Quantities = {};
  index.catalog.products.forEach((product: Product) => {
    const rawLines = isRecord(rawQuantities[product.id]) ? rawQuantities[product.id] : {};
    const lines: Record<string, number> = {};
    const variantIds = variantIdsOf(product);
    variantIds.forEach((variantId: string) => {
      const value = (rawLines as Record<string, unknown>)[variantId];
      if (typeof value === 'number' && value > 0) {
        lines[variantId] = clampQuantity(product, value);
      }
    });
    // Required products (e.g. the hub) always carry their minimum quantity.
    const { min } = quantityBounds(product);
    if (min > 0 && !variantIds.some((variantId: string) => (lines[variantId] ?? 0) >= min)) {
      lines[variantIds[0]] = min;
    }
    if (Object.keys(lines).length > 0) quantities[product.id] = lines;
  });

  const activeVariants: Record<string, string> = {};
  Object.entries(rawActive).forEach(([productId, variantId]: [string, unknown]) => {
    const product = index.productsById.get(productId);
    if (product && typeof variantId === 'string' && findVariant(product, variantId)) {
      activeVariants[productId] = variantId;
    }
  });

  const planId =
    typeof source.planId === 'string' && index.plansById.has(source.planId)
      ? source.planId
      : source.planId === null
        ? null
        : (index.catalog.defaultConfiguration.planId ?? null);

  const openStepId =
    typeof source.openStepId === 'string' && index.stepsById.has(source.openStepId)
      ? source.openStepId
      : null;

  return { quantities, activeVariants, planId, openStepId };
}

export function saveSystem(configuration: Configuration, index: CatalogIndex): SaveResult {
  const storage = getStorage();
  if (!storage) return { ok: false, error: 'Saving is unavailable in this browser.' };
  const savedAt = new Date();
  const payload: SavedSystemV1 = {
    version: SCHEMA_VERSION,
    savedAt: savedAt.toISOString(),
    catalogVersion: index.catalog.version,
    configuration,
  };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return { ok: true, savedAt };
  } catch {
    return { ok: false, error: 'We couldn’t save your system. Storage may be full or disabled.' };
  }
}

/** Returns the saved system, or null when nothing (valid) has been saved. */
export function loadSavedSystem(index: CatalogIndex): LoadedSystem | null {
  const storage = getStorage();
  if (!storage) return null;
  let parsed: unknown;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || parsed.version !== SCHEMA_VERSION) return null;
  if (!isRecord(parsed.configuration)) return null;

  const savedAt = typeof parsed.savedAt === 'string' ? new Date(parsed.savedAt) : null;
  return {
    configuration: sanitizeConfiguration(parsed.configuration, index),
    savedAt: savedAt && !Number.isNaN(savedAt.getTime()) ? savedAt : null,
  };
}

/** Initial state: the saved system if there is one, otherwise the catalog's default. */
export function initialConfiguration(index: CatalogIndex): LoadedSystem & { restored: boolean } {
  const saved = loadSavedSystem(index);
  if (saved) return { ...saved, restored: true };
  return {
    configuration: sanitizeConfiguration(index.catalog.defaultConfiguration, index),
    savedAt: null,
    restored: false,
  };
}
