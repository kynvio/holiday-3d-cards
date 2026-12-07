import { brand } from '../config/brand.config.ts';
import { sanitizePostcard } from './postcard.ts';
import type { CameraPresetId, HolidayAnalyticsEvent, MountedScene, SceneId } from './types';

interface HostCommands {
  syncPassport(data: unknown): void;
  acceptGreeting(requestId: string, message: string): void;
}

export function createBridge(sceneId: SceneId, api: MountedScene, onEvent?: (ev: HolidayAnalyticsEvent) => void, commands?: HostCommands) {
  const allowed = new Set<string>(brand.allowedOrigins);
  const selfOrigin = window.location?.origin;
  if (selfOrigin && selfOrigin !== 'null') allowed.add(selfOrigin);
  const referrer = document.referrer ? new URL(document.referrer).origin : '';
  // After an in-frame trip the referrer is the preceding scene, even though
  // the parent did not change. Prefer the browser's immediate ancestor origin.
  const ancestor = window.location?.ancestorOrigins?.[0];
  const candidate = ancestor || referrer;
  let parentOrigin = allowed.has(candidate) ? candidate : '';
  const storageKey = 'kynvio-holiday-parent-origin';
  if (window !== window.parent && !ancestor && window.location) {
    try {
      if (parentOrigin) window.sessionStorage.setItem(storageKey, parentOrigin);
      else if (referrer === window.location.origin) {
        const previous = window.sessionStorage.getItem(storageKey);
        if (previous && allowed.has(previous)) parentOrigin = previous;
      }
    } catch (error) {
      if (!(error instanceof DOMException && ['SecurityError','QuotaExceededError'].includes(error.name))) throw error;
    }
  }
  const inbound = (ev: MessageEvent) => {
    if (window.parent === window || ev.source !== window.parent || !allowed.has(ev.origin)) return;
    const m = ev.data;
    if (!m || m.source !== 'kynvio-holiday-3d' || m.version !== 1 || typeof m.payload !== 'object' || !m.payload || Array.isArray(m.payload)) return;
    parentOrigin = ev.origin;
    const p = m.payload;
    switch (m.type) {
      case 'set_locale': if (p.locale === 'en' || p.locale === 'zh') api.setLocale(p.locale); break;
      case 'set_camera': if (['overview','gifts','card','exterior'].includes(p.preset)) api.setCameraPreset(p.preset as CameraPresetId); break;
      case 'update_postcard':
        if (['to','from','msg'].every(k => p[k] === undefined || typeof p[k] === 'string')) api.updatePostcard(sanitizePostcard(p));
        break;
      case 'open_gift': api.openNextGift(); break;
      case 'sync_passport': commands?.syncPassport(p); break;
      case 'ai_greeting_result':
        if (typeof p.requestId === 'string' && p.requestId.length <= 128 && typeof p.message === 'string') {
          commands?.acceptGreeting(p.requestId, sanitizePostcard({ msg: p.message }).msg);
        }
        break;
    }
  };
  window.addEventListener('message', inbound);
  return {
    emit(type: HolidayAnalyticsEvent['type'], payload: Record<string, unknown> = {}) {
      const event: HolidayAnalyticsEvent = { source: 'kynvio-holiday-3d', version: 1, type, payload: { ...payload, sceneId } };
      onEvent?.(event);
      if (window !== window.parent && parentOrigin) window.parent.postMessage(event, parentOrigin);
    },
    dispose() { window.removeEventListener('message', inbound); }
  };
}
