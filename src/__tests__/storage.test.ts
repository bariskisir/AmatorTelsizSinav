import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearStoredState,
  createDefaultState,
  DEFAULT_SETTINGS,
  loadStoredState,
  saveStoredState,
  STORAGE_KEY,
} from '../services/storage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('localStorage persistence', () => {
  let memoryStorage: Storage;

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
  });

  it('uses dark theme, Turkish UI, autoAdvance ON, and showAnswerAfterSelect ON by default', () => {
    const state = loadStoredState(memoryStorage);
    expect(state.settings).toEqual({
      theme: 'dark',
      language: 'tr',
      autoAdvance: true,
      showAnswerAfterSelect: true,
    });
    expect(DEFAULT_SETTINGS.autoAdvance).toBe(true);
    expect(DEFAULT_SETTINGS.showAnswerAfterSelect).toBe(true);
  });

  it('saves and restores updated settings and bank progress', () => {
    const state = createDefaultState();
    state.settings.theme = 'light';
    state.settings.language = 'en';
    state.settings.autoAdvance = false;
    state.settings.showAnswerAfterSelect = true;
    state.bankProgress.answers['operating-001'] = 'c';
    state.bankProgress.bookmarkedIds = ['technical-025'];

    saveStoredState(state, memoryStorage);
    const loaded = loadStoredState(memoryStorage);

    expect(loaded.settings).toEqual(state.settings);
    expect(loaded.bankProgress.answers['operating-001']).toBe('c');
    expect(loaded.bankProgress.bookmarkedIds).toEqual(['technical-025']);
  });

  it('recovers gracefully from corrupt storage payloads and clears cleanly', () => {
    memoryStorage.setItem(STORAGE_KEY, '{not-valid-json');
    expect(loadStoredState(memoryStorage)).toEqual(createDefaultState());

    saveStoredState(createDefaultState(), memoryStorage);
    clearStoredState(memoryStorage);
    expect(memoryStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
