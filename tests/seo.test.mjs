import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile,access } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import sharp from 'sharp';
import { brand } from '../src/config/brand.config.ts';
import { assetBase, assetPath, canonicalUrl, sceneIds } from '../src/config/scenes.config.ts';
import { t } from '../src/config/i18n.ts';

const distFile = url => join('dist', url.startsWith(assetBase + '/') ? url.slice(assetBase.length + 1) : url.replace(/^\//, ''));

const tags=(html,name)=>[...html.matchAll(new RegExp('<'+name+'\\b[^>]*>','gi'))].map(match=>Object.fromEntries([...match[0].matchAll(/([\w:-]+)=["']([^"']*)["']/g)].map(a=>[a[1],a[2]])));
const pages = [undefined, ...sceneIds];
for(const locale of ['en','zh'])for(const scene of pages){
 const file=(locale==='zh'?'zh/':'')+(scene??'index')+'.html';
 test('SEO, language alternates and lightweight first navigation · '+file,async()=>{
  const html=await readFile('dist/'+file,'utf8'),links=tags(html,'link'),meta=tags(html,'meta');
  assert.equal(tags(html,'html')[0].lang,locale==='en'?'en':'zh-Hans');
  assert.deepEqual(links.filter(l=>l.rel==='canonical').map(l=>l.href),[canonicalUrl(locale,scene)]);
  for(const [code,dest] of [['en','en'],['zh-Hans','zh'],['x-default','en']])assert.deepEqual(links.filter(l=>l.hreflang===code).map(l=>l.href),[canonicalUrl(dest,scene)]);
  for(const property of ['og:title','og:description','og:url','og:image','twitter:card','twitter:title','twitter:description','twitter:image','description'])
    assert(meta.some(m=>(m.property===property||m.name===property)&&m.content),file+' '+property);
  const imagePath = assetPath('/covers/' + (scene ?? 'collection') + '-og.jpg');
  for (const field of ['og:image', 'twitter:image']) {
    assert.deepEqual(meta.filter(m => (m.property ?? m.name) === field).map(m => m.content),
      [new URL(imagePath, brand.origin).href]);
  }
  const { format, width, height } = await sharp(distFile(imagePath)).metadata();
  assert.deepEqual({ format, width, height }, { format: 'jpeg', width: 1200, height: 630 });
  if (scene) {
    const figure = html.match(/<figure class="cover">([\s\S]*?)<\/figure>/)?.[1] ?? '';
    const [portrait] = tags(figure, 'source');
    assert.equal(portrait?.media, '(max-width: 640px)');
    assert.equal(portrait.srcset, assetPath('/covers/' + scene + '-portrait.webp'));
    const [wide] = tags(figure, 'img');
    assert.equal(wide.src, assetPath('/covers/' + scene + '.webp'));
    assert.equal(wide.fetchpriority, 'high');
    await Promise.all([access(distFile(portrait.srcset)), access(distFile(wide.src))]);
    assert(figure.includes(t(locale, 'landing.material')));
  } else {
    const grid = html.match(/<section id="gallery"[\s\S]*?<\/section>/)?.[0];
    assert(grid);
    assert.deepEqual(tags(grid, 'img').map(i => i.src), sceneIds.map(id => assetPath('/covers/' + id + '.webp')));
  }
  const json=[...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>{
    const data=JSON.parse(m[1]);return data['@graph']??data;
  });
  for(const type of ['WebApplication','FAQPage','BreadcrumbList'])assert(json.some(n=>n['@type']===type),file+' missing '+type);
  assert(json.find(n=>n['@type']==='FAQPage').mainEntity.length>=5);
  const initial=[...links.filter(l=>['modulepreload','stylesheet','preload'].includes(l.rel)&&/\.(js|css)$/.test(l.href)).map(l=>l.href),
    ...tags(html,'script').map(s=>s.src).filter(Boolean)];
  assert(!initial.some(url=>/vendor-three|vendor-spark/.test(url)));
  assert(initial.every(url => url.startsWith(assetBase + '/assets/')), file + ' asset outside ' + assetBase + '/assets/');
  let bytes=gzipSync(html).length;
  for(const url of new Set(initial)){const asset=distFile(url);await access(asset);bytes+=gzipSync(await readFile(asset)).length;}
  assert(bytes<45000,file+' initial HTML/CSS/JS gzip bytes '+bytes);
 });
}

test('the twelve bilingual scene routes have 36 reciprocal hreflang links plus both collection pages', async () => {
  const xml = await readFile('dist/sitemap.xml', 'utf8');
  const [urlset] = tags(xml, 'urlset');
  assert.equal(urlset.xmlns, 'http://www.sitemaps.org/schemas/sitemap/0.9');
  assert.equal(urlset['xmlns:xhtml'], 'http://www.w3.org/1999/xhtml');
  const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(entry => entry[1]);
  const locations = entries.map(entry => entry.match(/<loc>([^<]+)<\/loc>/)?.[1]);
  const sceneEntries = entries.filter((entry, i) => sceneIds.some(scene => locations[i]?.endsWith('/' + scene)));
  assert.equal(sceneEntries.length, 12);
  assert.equal(sceneEntries.flatMap(entry => tags(entry, 'xhtml:link')).length, 36);
  const expected = pages.flatMap(scene => ['en', 'zh'].map(locale => canonicalUrl(locale, scene)));
  assert.deepEqual([...locations].sort(), expected.sort());
  for (const scene of pages) {
    const en = canonicalUrl('en', scene), zh = canonicalUrl('zh', scene);
    for (const location of [en, zh]) {
      const links = tags(entries[locations.indexOf(location)], 'xhtml:link');
      assert.equal(links.length, 3);
      for (const [lang, href] of [['en', en], ['zh-Hans', zh], ['x-default', en]]) {
        assert(links.some(link => link.rel === 'alternate' && link.hreflang === lang && link.href === href), location + ' · ' + lang);
      }
    }
  }
  const robots = await readFile('dist/robots.txt', 'utf8');
  assert(robots.split(/\r?\n/).includes('Sitemap: ' + new URL(assetPath('/sitemap.xml'), brand.origin).href));
});
