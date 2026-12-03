import { afterEach, describe, expect, it, vi } from 'vitest';
import { catalog } from '../test/fixtures';
import { buildCatalogIndex } from './catalogIndex';
import {
  STORAGE_KEY,
  initialConfiguration,
  loadSavedSystem,
  sanitizeConfiguration,
  saveSystem,
} from './persistence';

const index = buildCatalogIndex(catalog);
const defaults = () => sanitizeConfiguration(catalog.defaultConfiguration, index);

afterEach(() => vi.restoreAllMocks());

describe('save my system for later', () => {
  it('round-trips the full configuration, including active colours and the open step', () => {
    const configuration = {
      ...defaults(),
      quantities: { ...defaults().quantities, 'wyze-cam-v4': { white: 1, black: 2 } },
      activeVariants: { 'wyze-cam-v4': 'black' },
      planId: 'cam-plus',
      openStepId: 'sensors',
    };
    const result = saveSystem(configuration, index);
    expect(result.ok).toBe(true);

    const loaded = loadSavedSystem(index);
    expect(loaded?.configuration).toEqual(configuration);
    expect(loaded?.savedAt).toBeInstanceOf(Date);
  });

  it('prefers the saved system over the catalog default on start-up', () => {
    saveSystem({ ...defaults(), planId: null, openStepId: null }, index);
    const initial = initialConfiguration(index);
    expect(initial.restored).toBe(true);
    expect(initial.configuration.planId).toBeNull();
    expect(initial.configuration.openStepId).toBeNull();
  });

  it('falls back to the default when nothing is saved or the data is corrupt', () => {
    expect(initialConfiguration(index)).toMatchObject({
      restored: false,
      configuration: defaults(),
    });

    window.localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadSavedSystem(index)).toBeNull();

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 999, configuration: {} }));
    expect(loadSavedSystem(index)).toBeNull();
  });

  it('drops data that no longer matches the catalog', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: 'not a date',
        configuration: {
          quantities: {
            'wyze-cam-v4': { white: 2, purple: 4 },
            'discontinued-camera': { default: 1 },
            'wyze-duo-cam-doorbell': { default: 500 },
          },
          activeVariants: { 'wyze-cam-v4': 'purple', 'wyze-cam-pan-v3': 'black' },
          planId: 'cam-gold',
          openStepId: 'checkout',
        },
      }),
    );
    const loaded = loadSavedSystem(index);
    expect(loaded?.savedAt).toBeNull();
    expect(loaded?.configuration).toEqual({
      quantities: {
        'wyze-cam-v4': { white: 2 },
        'wyze-duo-cam-doorbell': { default: 10 },
        // Required products always come back with their minimum.
        'wyze-sense-hub': { default: 1 },
      },
      activeVariants: { 'wyze-cam-pan-v3': 'black' },
      planId: 'cam-unlimited',
      openStepId: null,
    });
  });

  it('reports a failure instead of throwing when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    const result = saveSystem(defaults(), index);
    expect(result.ok).toBe(false);
  });
});
