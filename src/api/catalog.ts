import type { Catalog } from '../types/catalog';

export class CatalogRequestError extends Error {}

export async function fetchCatalog(signal?: AbortSignal): Promise<Catalog> {
  const response = await fetch('/api/catalog', { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new CatalogRequestError(`Catalog request failed (${response.status})`);
  }
  const data: unknown = await response.json();
  if (!isCatalog(data)) throw new CatalogRequestError('Catalog response was malformed');
  return data;
}

/** Shallow structural check so a bad payload fails loudly instead of rendering garbage. */
function isCatalog(value: unknown): value is Catalog {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<Catalog>;
  return (
    Array.isArray(candidate.steps) &&
    Array.isArray(candidate.products) &&
    Array.isArray(candidate.plans) &&
    Array.isArray(candidate.categories) &&
    typeof candidate.defaultConfiguration === 'object'
  );
}
