import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE, DEFAULT_STYLE } from '../../types/calendar';
import {
  loadAllMarks,
  loadProfile,
  loadStyle,
  saveAllMarks,
  saveProfile,
  saveStyle,
  STORAGE_KEYS,
} from '../storage';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    raw: map,
  };
}

describe('storage persistence', () => {
  it('round-trips profile, style, and monthly marks under namespaced keys', () => {
    const mem = createMemoryStorage();
    const profile = { ...DEFAULT_PROFILE, channelName: 'Luna Ch.', handle: '@luna_v' };
    const style = { ...DEFAULT_STYLE, template: 'pop-deco' as const, font: 'mplus-rounded' as const };
    const marks = { '2026-12': { 24: { day: 24, icon: '🦊', label: '歌枠' } } };

    expect(saveProfile(profile, mem).ok).toBe(true);
    expect(saveStyle(style, mem).ok).toBe(true);
    expect(saveAllMarks(marks, mem).ok).toBe(true);

    expect(mem.raw.has(STORAGE_KEYS.profile)).toBe(true);
    expect(loadProfile(mem)).toEqual(profile);
    expect(loadStyle(mem)).toEqual(style);
    expect(loadAllMarks(mem)).toEqual(marks);
  });

  it('recovers cleanly from corrupted JSON and quota errors', () => {
    const broken = createMemoryStorage();
    broken.raw.set(STORAGE_KEYS.profile, '{broken-json');
    expect(loadProfile(broken)).toEqual(DEFAULT_PROFILE);

    const quotaStorage = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    const res = saveProfile(DEFAULT_PROFILE, quotaStorage);
    expect(res.ok).toBe(false);
    expect(res.error).toBeTruthy();
  });
});
