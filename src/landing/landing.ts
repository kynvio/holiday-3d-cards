import { sceneIds, canonicalPath, canonicalUrl } from '../config/scenes.config.ts';
import { t } from '../config/i18n.ts';
import { brand } from '../config/brand.config.ts';
import { structuredData } from './structured-data.ts';
import type { Locale, MountedScene, SceneId } from '../engine/types.ts';

const publication = document.querySelector<HTMLElement>('#publication')!;
const stage = document.querySelector<HTMLElement>('#stage')!;
const status = document.querySelector<HTMLOutputElement>('#launch-status')!;
const loadingNotice = document.createElement('div');
loadingNotice.className = 'scene-loading';
loadingNotice.setAttribute('role','status');
const enter = document.querySelector<HTMLButtonElement>('[data-enter]')!;
const edit = document.querySelector<HTMLButtonElement>('[data-edit]')!;
const params = new URLSearchParams(location.search);
const locale: Locale = document.documentElement.dataset.locale === 'zh' ? 'zh' : 'en';
const page = document.documentElement.dataset.page;
const queryScene = params.get('scene');
const id: SceneId = sceneIds.find(value => value === page) ?? sceneIds.find(value => value === queryScene) ?? 'snowglobe';
const requestedLang = params.get('lang');
const manualLocale = requestedLang === 'zh' || requestedLang === 'zh-Hans' ? 'zh' : requestedLang === 'en' ? 'en' : locale;
const languageLink = document.querySelector<HTMLAnchorElement>('[data-language-link]')!;
const alternate = new URL(languageLink.href);
function sharedParameters(source: URLSearchParams) {
  const result = new URLSearchParams();
  for (const key of ['to','from','msg','postcard','gift','scene','play','director','embed','edit','newyear','mood','lamp']) {
    const value = source.get(key);
    if (value !== null) result.set(key, value);
  }
  return result;
}
const translatedParams = sharedParameters(params);
alternate.search = translatedParams.toString();
languageLink.href = alternate.href;
let mounted: MountedScene | undefined;
let pending = false;
let generation = 0;
let activeLocale: Locale = locale;
function localizedPage(next:Locale, preservePlayback:boolean) {
  const url=new URL(canonicalPath(next,page==='collection'?undefined:id),location.origin);
  url.search=sharedParameters(new URLSearchParams(location.search)).toString();
  if(!preservePlayback) {
    for(const key of ['play','director','embed','edit'])url.searchParams.delete(key);
  }
  return url;
}
stage.addEventListener('holiday-locale', e=>{
  const next=(e as CustomEvent<{locale:Locale}>).detail?.locale;
  if((next!=='en'&&next!=='zh')||activeLocale===next)return;
  activeLocale=next;
  const scene=page==='collection'?undefined:id;
  const title=t(next,scene?scene+'.title':'landing.title')+' · '+t(next,'landing.foot')+' | '+brand.name;
  const description=t(next,scene?scene+'.description':'landing.description');
  const shareAlt=t(next,(scene??'collection')+'.socialAlt');
  document.title=title;
  document.documentElement.lang=next==='zh'?'zh-Hans':'en';
  for(const [selector,value] of [
    ['meta[name="description"]',description],['meta[property="og:description"]',description],
    ['meta[name="twitter:description"]',description],['meta[property="og:title"]',title],['meta[name="twitter:title"]',title],
    ['meta[property="og:url"]',canonicalUrl(next,scene)],['meta[property="og:locale"]',next==='en'?'en_US':'zh_CN'],
    ['meta[property="og:image:alt"]',shareAlt],['meta[name="twitter:image:alt"]',shareAlt],
  ])document.querySelector<HTMLMetaElement>(selector)!.content=value;
  document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href=canonicalUrl(next,scene);
  document.querySelector('script[type="application/ld+json"]')!.textContent=JSON.stringify(structuredData(next,scene));
  history.replaceState(history.state,'',localizedPage(next,true));
});

function restore() {
  generation++;
  mounted?.dispose(); mounted = undefined; pending = false; loadingNotice.remove();
  publication.hidden = false; stage.hidden = true;
  document.body.classList.remove('is-playing');
  enter.disabled = edit.disabled = false;
  enter.focus({preventScroll:true});
}

async function launch(openEditor: boolean) {
  if (pending || mounted) return;
  const ticket = ++generation;
  pending = true; enter.disabled = edit.disabled = true; status.textContent = t(locale,'landing.loading');
  loadingNotice.textContent=t(manualLocale,'landing.loading');stage.append(loadingNotice);
  publication.hidden = true;stage.hidden = false;document.body.classList.add('is-playing');
  try {
    const { mountHolidayScene } = await import('../engine/host.ts');
    if (ticket !== generation) return;
    const api = await mountHolidayScene(stage,{sceneId:id,locale:manualLocale,
      director:params.get('director')==='1',embed:params.get('embed')==='1',newYear:params.get('newyear')==='1'});
    if (ticket !== generation) { api.dispose(); return; }
    mounted = api; pending = false;status.textContent = '';loadingNotice.remove();
    if (openEditor) api.openPostcard();
  } catch (error) {
    if (ticket !== generation) throw error;
    restore(); status.textContent = t(locale,'landing.error');
    throw error;
  }
}
enter.addEventListener('click',()=>void launch(false));
edit.addEventListener('click',()=>void launch(true));
stage.addEventListener('holiday-exit',()=>{
  if(activeLocale!==locale){
    mounted?.dispose();mounted=undefined;location.replace(localizedPage(activeLocale,false));return;
  }
  history.replaceState(history.state,'',localizedPage(locale,false));
  restore();
});
window.addEventListener('pagehide',()=>{if (mounted || pending) restore();});
if (manualLocale !== locale) {
  const url = new URL(canonicalPath(manualLocale, page === 'collection' ? undefined : id), location.origin);
  url.search = sharedParameters(params).toString(); location.replace(url);
} else if (['play','director','embed'].some(flag=>params.get(flag)==='1')) {
  void launch(params.get('edit')==='1');
}


const steps = Array.from(document.querySelectorAll<HTMLAnchorElement>('.step-links a'));
const panels = Array.from(document.querySelectorAll<HTMLElement>('.step-detail'));
const stepNavigation = steps[0]?.parentElement;
if (stepNavigation) {
  stepNavigation.setAttribute('role', 'tablist');
  function selectStep(index: number, focus = false) {
    for (const [i, tab] of steps.entries()) {
      const active = index === i;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', String(active));
      panels[i].hidden = !active;
    }
    if (focus) steps[index].focus();
  }
  for (const [i, tab] of steps.entries()) {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    panels[i].tabIndex = 0;
    tab.addEventListener('click', event => { event.preventDefault(); selectStep(i); });
    tab.addEventListener('keydown', event => {
      const next = { ArrowRight: (i + 1) % steps.length, ArrowLeft: (i + steps.length - 1) % steps.length, Home: 0, End: steps.length - 1 }[event.key];
      if (next !== undefined) { event.preventDefault(); selectStep(next, true); }
    });
  }
  selectStep(Math.max(0, panels.findIndex(panel => '#' + panel.id === location.hash)));
}
