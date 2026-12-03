import catalogJson from '../../server/data/catalog.json';
import type { Catalog } from '../types/catalog';

/** The real catalog served by the API, used as the test fixture. */
export const catalog = catalogJson as Catalog;
