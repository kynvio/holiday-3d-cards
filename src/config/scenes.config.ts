import { brand, brandLink } from './brand.config.ts';
import type { Locale, SceneId } from '../engine/types.ts';

export const assetBase = '/christmas';
export function assetPath(path: string) {
  return assetBase + (path.startsWith('/') ? path : '/' + path);
}
export const sceneIds: SceneId[] = ['snowglobe', 'express', 'lighthouse', 'atelier', 'teahouse', 'rooftop'];
const capabilities = ['slides', 'image', 'video', 'research', 'web', 'ssr'];
const destinations = ['/?scene=slides', '/?scene=media&mode=image', '/?scene=media&mode=video',
  '/?scene=research', '/?scene=website', '/sign-in?campaign=christmas'];

function scene(id: SceneId) {
  return {
    id, titleKey: id + '.title', descriptionKey: id + '.description',
    cover: assetPath('/covers/' + id + '.webp'),
    gifts: capabilities.map((capability, index) => {
      const giftId = 'gift_0' + (index + 1) + '_' + capability;
      return {
        id: giftId, nameKey: id + '.gift.' + capability,
        capabilityKey: 'ability.' + capability, deliverableKey: 'deliverable.' + capability,
        ctaKey: 'cta.' + capability, cta: brandLink(destinations[index]),
        workbenchScene: capability === 'ssr' ? 'image' : capability,
        promptKey: id + '.prompt.' + capability, template: 'holiday-' + id + '-' + capability,
        modelUrl: assetPath('/models/' + id + '/' + giftId + '.glb'),
      };
    }),
  };
}

export const scenes = {
  snowglobe: scene('snowglobe'), express: scene('express'), lighthouse: scene('lighthouse'),
  atelier: scene('atelier'), teahouse: scene('teahouse'), rooftop: scene('rooftop'),
};

export function canonicalPath(locale: Locale, id?: SceneId) {
  return (locale === 'zh' ? '/zh' : '') + '/christmas' + (id ? '/' + id : '');
}
export function canonicalUrl(locale: Locale, id?: SceneId) {
  return new URL(canonicalPath(locale, id), brand.origin).href;
}
export function localPath(locale: Locale, id?: SceneId) {
  return (locale === 'zh' ? '/zh/' : '/') + (id ? id + '.html' : 'index.html');
}
export async function readModelManifest(id: SceneId, signal?: AbortSignal): Promise<Record<string, string>> {
  const response = await fetch(assetPath('/models/manifest.json'), { signal });
  if (!response.ok) throw new Error('Asset manifest HTTP ' + response.status);
  const data = await response.json();
  if (data.version !== 1 || !data.scenes?.[id] || typeof data.scenes[id] !== 'object' || Array.isArray(data.scenes[id])) {
    throw new Error('Invalid model manifest for ' + id);
  }
  const entries: Record<string, string> = {};
  for (const [slot, path] of Object.entries(data.scenes[id])) {
    const gift = scenes[id].gifts.find(item => item.id === slot);
    if (!gift || typeof path !== 'string' || ![gift.modelUrl, gift.modelUrl.replace(/\.glb$/, '.spz')].includes(path)) {
      throw new Error('Invalid model slot ' + slot);
    }
    entries[slot] = path;
  }
  return entries;
}
