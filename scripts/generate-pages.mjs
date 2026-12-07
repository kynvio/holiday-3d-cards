import { writeFile } from 'node:fs/promises';
import { brand, brandLink } from '../src/config/brand.config.ts';
import { assetPath, canonicalUrl, canonicalPath, localPath, sceneIds, scenes } from '../src/config/scenes.config.ts';
import { t } from '../src/config/i18n.ts';
import { structuredData } from '../src/landing/structured-data.ts';

const esc = (x) => String(x).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
const pen = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55"><path d="m5 18 1-5 10-10 4 4-10 10-5 1Zm8-12 4 4M4 21h16"/></svg>';
const globe = '<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M8.2 23.5a11 11 0 1 1 15.6 0M8 24q8 3.3 16 0l.9 3.3q-9 3.3-17.8 0zM10.5 18.6l4.4-7.6 4.5 7.6m-6.1-2.5h3.4m3.1 2.7 1.7-3.2 2.2 3.4M9 21q5-3.5 9-.9 2.8 1.7 5.4-.2"/></svg>';
const pages = [undefined, ...sceneIds];
const locales = ['en', 'zh'];
function alternatesFor(id) {
  return [
    { lang: 'en', url: canonicalUrl('en', id) },
    { lang: 'zh-Hans', url: canonicalUrl('zh', id) },
    { lang: 'x-default', url: canonicalUrl('en', id) },
  ];
}
const sitemapEntries = [];
for (const locale of locales) for (const id of pages) {
  const local = key => esc(t(locale,key));
  const title = t(locale,id ? id+'.title' : 'landing.title');
  const description = t(locale,id ? id+'.description' : 'landing.description');
  const metaTitle = title + ' · ' + t(locale,'landing.foot') + ' | ' + brand.name;
  const featured = id || 'snowglobe';
  const site = esc(brand.name);
  const shareImage = esc(new URL(assetPath('/covers/' + (id || 'collection') + '-og.jpg'), brand.origin).href);
  const shareAlt = local((id || 'collection') + '.socialAlt');
  const languageLinks = alternatesFor(id);
  const alternates = languageLinks.map(({lang,url}) =>
    `<link rel="alternate" hreflang="${lang}" href="${esc(url)}">`).join('\n');
  sitemapEntries.push(`  <url>
    <loc>${esc(canonicalUrl(locale,id))}</loc>
${languageLinks.map(({lang,url}) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${esc(url)}"/>`).join('\n')}
  </url>`);
  const translated = canonicalPath(locale==='en'?'zh':'en',id);
  const image = (scene, hero = false, eager = false) => {
    const portrait = hero ? `<source media="(max-width: 640px)" srcset="${assetPath('/covers/' + scene + '-portrait.webp')}" width="1200" height="1600">` : '';
    const priority = hero || eager ? 'fetchpriority="high"' : 'loading="lazy"';
    return `<picture>${portrait}<img ${priority} decoding="async" src="${scenes[scene].cover}" width="1920" height="1080" alt="${local(scene + '.alt')}"></picture>`;
  };
  const json = JSON.stringify(structuredData(locale,id)).replace(/</g,'\\u003c');
  const more = sceneIds.filter(s=>s!==id).map((s,i)=>'<a href="'+canonicalPath(locale,s)+'" class="place">'+image(s,false,!id && i===0)+'<h3>'+local(s+'.title')+' '+arrow+'</h3><span>'+local(s+'.caption')+'</span></a>').join('');
  const navLang = '<a class="switch-lang" data-language-link href="'+translated+'" lang="'+(locale==='en'?'zh-Hans':'en')+'" hreflang="'+(locale==='en'?'zh-Hans':'en')+'">'+local(locale==='en'?'nav.zh':'nav.en')+'</a>';
  const entry = '<button class="primary" data-enter>'+local('landing.enter')+arrow+'</button><button class="secondary" data-edit>'+pen+local('landing.edit')+'</button>';
  const features = Array.from({length:6},(_,i)=>'<article><h3>'+local('landing.feature'+(i+1))+'</h3><p>'+local('landing.feature'+(i+1)+'.text')+'</p></article>').join('');
  const steps = [1, 2, 3, 4];
  const stepLinks = steps.map(n => '<a id="step-link-'+n+'" href="#step-'+n+'"><span>0'+n+'</span> '+local('process.'+n)+'</a>').join('');
  const panels = steps.map(n => '<article id="step-'+n+'" class="step-detail"><img loading="lazy" decoding="async" width="600" height="320" src="'+assetPath('/covers/process-'+n+'.webp')+'" alt=""><p>'+local('process.'+n+'.text')+'</p></article>').join('');
  const sectionId = id ? 'related' : 'gallery';
  const faq = Array.from({length:5},(_,i)=>'<details><summary>'+local('faq.'+(i+1)+'.q')+'</summary><p>'+local('faq.'+(i+1)+'.a')+'</p></details>').join('');
  const page = `<!doctype html>
<html lang="${locale==='en'?'en':'zh-Hans'}" data-page="${id||'collection'}" data-locale="${locale}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(metaTitle)}</title><meta name="description" content="${esc(description)}">
<link rel="icon" href="${assetPath('/holiday-mark.svg')}" type="image/svg+xml">
<link rel="canonical" href="${canonicalUrl(locale,id)}">
${alternates}
<meta property="og:type" content="website"><meta property="og:site_name" content="${site}">
<meta property="og:title" content="${esc(metaTitle)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonicalUrl(locale,id)}"><meta property="og:locale" content="${locale==='en'?'en_US':'zh_CN'}">
<meta property="og:image" content="${shareImage}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${shareAlt}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(metaTitle)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${shareImage}"><meta name="twitter:image:alt" content="${shareAlt}">
<script type="application/ld+json">${json}</script>
<link rel="stylesheet" href="/src/landing/landing.css"><script type="module" src="/src/landing/landing.ts"></script>
</head>
<body><div id="publication">
<header class="masthead"><div class="pagewidth mast-inner"><div class="identity"><a href="${brand.origin}" class="brand">${globe}${site}</a><a class="collection" href="${canonicalPath(locale)}">${local('nav.collection')}</a></div>
<nav aria-label="${local('nav.scenes')}" class="scene-nav"><a href="${canonicalPath(locale)}#gallery">${local('nav.scenes')}</a><a href="#process">${local('landing.process')}</a></nav>
<div class="utilities"><a href="${brand.github}">${local('nav.source')}<span aria-hidden="true"> ↗</span></a>${navLang}</div></div></header>
<main class="pagewidth">
<section class="hero${id ? '' : ' gallery-intro'}"><div class="intro">${id ? '<div class="kicker"><span></span>'+local('landing.edition')+'</div>' : ''}
<h1>${esc(title)}</h1><p>${esc(description)}</p><div class="hero-actions">${entry}</div><output id="launch-status" aria-live="polite"></output></div>
${id ? '<figure class="cover">'+image(featured,true)+'<figcaption><span>'+local(featured+'.caption')+'</span><span>'+local('landing.material')+'</span></figcaption></figure>' : ''}</section>
${!id?'<section id="'+sectionId+'" class="scene-gallery" aria-label="'+local('landing.browse')+'"><div class="places">'+more+'</div></section>':''}
<section class="section"><h2>${local('landing.features')}</h2><div class="features">${features}</div></section>
<section id="process" class="section process"><h2>${local('landing.process')}</h2><div class="step-links" aria-label="${local('landing.process')}">${stepLinks}</div><div class="step-panels">${panels}</div><a class="text-arrow" href="${esc(brandLink('/?scene=website'))}">${local('landing.remix')} ${arrow}</a></section>
<section class="section source-section"><div><h2>${local('landing.source')}</h2><p>${local('landing.fork')}</p><a class="text-arrow" href="${brand.github}">${local('landing.opensource')} ↗</a><a class="text-arrow" href="https://vercel.com/new/clone?repository-url=${encodeURIComponent(brand.github)}">${local('landing.deploy')} ↗</a></div>
<pre><code>git clone ${brand.github}.git
cd ${brand.github.split('/').at(-1)}
npm ci &amp;&amp; npm run dev</code></pre><details class="brand-example"><summary>${local('landing.example')}</summary><pre><code>// src/config/brand.config.ts
name: '${site}',
origin: '${brand.origin}',
github: '${brand.github}',</code></pre></details></section>
<section class="section faqs"><h2>${local('landing.faq')}</h2><div>${faq}</div></section>
${id?'<section class="section"><h2>'+local('landing.more')+'</h2><div class="places">'+more+'</div></section>':''}
</main>
<footer><div class="pagewidth"><a class="brand" href="${brand.origin}">${site}</a><span>${local('landing.foot')}</span><nav>${scenes[featured].gifts.slice(0,5).map(g=>'<a href="'+esc(g.cta)+'">'+local(g.capabilityKey)+'</a>').join('')}<a href="${esc(brandLink(locale === 'zh' ? '/zh/pricing' : '/pricing'))}">${local('nav.pricing')}</a></nav></div></footer></div>
<div id="stage" hidden></div></body></html>\n`;
  await writeFile(new URL('..'+localPath(locale,id),import.meta.url),page);
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemapEntries.join('\n')}
</urlset>\n`;
await writeFile(new URL('../public/sitemap.xml', import.meta.url), sitemap);
await writeFile(new URL('../public/robots.txt', import.meta.url),
  `User-agent: *\nAllow: /\n\nSitemap: ${new URL(assetPath('/sitemap.xml'), brand.origin).href}\n`);
