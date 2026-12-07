interface WorkbenchLink {
  scene: string;
  prompt: string;
  template: string;
  contentTag: string;
}

export const brand = {
  name: 'Kynvio',
  origin: 'https://kynvioai.com',
  github: 'https://github.com/kynvio/holiday-3d-cards',
  utm: { utm_source: 'holiday3d' },
  allowedOrigins: [
    'https://kynvioai.com', 'https://www.kynvioai.com',
    'http://127.0.0.1:5178', 'http://localhost:5178',
  ] as readonly string[],
  buildWorkbenchUrl,
  buildRewardUrl,
};

export function brandLink(path: string) {
  const url = new URL(path, brand.origin);
  for (const [key, value] of Object.entries(brand.utm)) url.searchParams.set(key, value);
  return url.href;
}

export function buildWorkbenchUrl({ scene, prompt, template, contentTag }: WorkbenchLink) {
  const url = new URL(brandLink('/'));
  const media = scene === 'image' || scene === 'video';
  url.searchParams.set('scene', media ? 'media' : scene === 'web' ? 'website' : scene);
  if (media) url.searchParams.set('mode', scene);
  url.searchParams.set('prompt', prompt);
  url.searchParams.set('template', template);
  url.searchParams.set('utm_content', contentTag);
  return url.href;
}

export function buildRewardUrl({ stamps, unlocked }: { stamps: number; unlocked: boolean }) {
  const url = new URL(brandLink('/sign-in?campaign=christmas'));
  url.searchParams.set('stamps', String(Number.isFinite(stamps) ? Math.min(6, Math.max(0, Math.trunc(stamps))) : 0));
  url.searchParams.set('unlocked', unlocked ? '1' : '0');
  return url.href;
}
