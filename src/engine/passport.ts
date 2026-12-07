import { sceneIds, scenes } from '../config/scenes.config.ts';
import type { SceneId } from './types.ts';

export const passportKey = 'kynvio-holiday-passport-v2';
const giftIds = sceneIds.flatMap(scene => scenes[scene].gifts.map(gift => scene + '.' + gift.id));
const stampIds = sceneIds.map(scene => 'stamp.' + scene);

export interface Passport {
  version: 2;
  gifts: readonly string[];
  stamps: readonly string[];
  seals: readonly SceneId[];
  unlocked: boolean;
}

function snapshot(gifts: ReadonlySet<string>, stamps: ReadonlySet<string>): Passport {
  const found = giftIds.filter(id => gifts.has(id));
  const gold = stampIds.filter(id => stamps.has(id));
  const seals = sceneIds.filter(scene => scenes[scene].gifts.every(g => gifts.has(scene + '.' + g.id)));
  return { version: 2, gifts: found, stamps: gold, seals, unlocked: seals.length >= 3 || found.length >= 18 };
}

export function readPassport(raw: unknown): Passport {
  if (typeof raw === 'string') {
    try { raw = raw.length <= 32768 ? JSON.parse(raw) : null; }
    catch { raw = null; } // Invalid or interrupted browser writes start an empty passport.
  }
  const value = raw as Partial<Passport> | null;
  const valid = value?.version === 2 && Array.isArray(value.gifts) && Array.isArray(value.stamps);
  return snapshot(new Set(valid ? value.gifts : []), new Set(valid ? value.stamps : []));
}

export function createPassport(storage?: Pick<Storage, 'getItem' | 'setItem'>) {
  if (storage === undefined && typeof window !== 'undefined') {
    try { storage = window.localStorage; }
    catch (error) { if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error; }
  }
  function read() {
    try { return readPassport(storage?.getItem(passportKey)); }
    catch (error) {
      if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error;
      return readPassport(null);
    }
  }
  let state = read();
  const listeners = new Set<() => void>();
  function merge(value: unknown) {
    const incoming = readPassport(value);
    const disk = read();
    const next = snapshot(new Set([...state.gifts, ...disk.gifts, ...incoming.gifts]),
      new Set([...state.stamps, ...disk.stamps, ...incoming.stamps]));
    const changed = next.gifts.length !== state.gifts.length || next.stamps.length !== state.stamps.length;
    state = next;
    if (next.gifts.length !== disk.gifts.length || next.stamps.length !== disk.stamps.length) {
      try { storage?.setItem(passportKey, JSON.stringify({ version: 2, gifts: next.gifts, stamps: next.stamps })); }
      catch (error) {
        if (!(error instanceof DOMException && ['SecurityError', 'QuotaExceededError'].includes(error.name))) throw error;
        // Private/partitioned browsers can still collect for this visit.
      }
    }
    if (changed) listeners.forEach(listener => listener());
    return changed;
  }
  function onStorage(event: StorageEvent) {
    if (event.key === passportKey && event.newValue !== null) merge(event.newValue);
  }
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return {
    get: () => state,
    merge,
    openGift(scene: SceneId, giftId: string) {
      return merge({ version: 2, gifts: [scene + '.' + giftId], stamps: [] });
    },
    unlockStamp(scene: SceneId, id = 'stamp.' + scene) {
      if (id !== 'stamp.' + scene || state.stamps.includes(id)) return false;
      return merge({ version: 2, gifts: [], stamps: [id] });
    },
    subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); },
    dispose() {
      listeners.clear();
      if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
    },
  };
}
