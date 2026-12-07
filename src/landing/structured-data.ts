import { brand } from '../config/brand.config.ts';
import { canonicalUrl } from '../config/scenes.config.ts';
import { t } from '../config/i18n.ts';
import type { Locale, SceneId } from '../engine/types.ts';

export function structuredData(locale: Locale, id?: SceneId) {
  const url = canonicalUrl(locale, id);
  const title = t(locale, id ? id + '.title' : 'landing.title');
  const crumbs = [{name: brand.name, item: brand.origin}, {name: t(locale,'landing.title'), item: canonicalUrl(locale)}];
  if (id) crumbs.push({name: title, item: url});
  return {
    '@context': 'https://schema.org',
    '@graph': [{
      '@type': 'WebApplication', '@id': url + '#app', name: title, url,
      description: t(locale, id ? id + '.description' : 'landing.description'),
      inLanguage: locale === 'zh' ? 'zh-Hans' : 'en', isAccessibleForFree: true,
      applicationCategory: 'EntertainmentApplication', operatingSystem: 'Web',
      browserRequirements: 'WebGL2', publisher: {'@type': 'Organization', name: brand.name, url: brand.origin},
    }, {
      '@type':'BreadcrumbList', itemListElement:crumbs.map((crumb,i)=>({'@type':'ListItem',position:i+1,...crumb})),
    }, {
      '@type':'FAQPage', mainEntity: Array.from({length:5},(_,i)=>({
        '@type':'Question', name:t(locale,'faq.'+(i+1)+'.q'),
        acceptedAnswer:{'@type':'Answer',text:t(locale,'faq.'+(i+1)+'.a')},
      })),
    }],
  };
}
