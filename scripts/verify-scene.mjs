import assert from 'node:assert/strict';
import { buildFingerprint } from './build-fingerprint.mjs';
import { parseArgs } from 'node:util';
import { access, cp, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { build, preview as vitePreview } from 'vite';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { assetBase, sceneIds } from '../src/config/scenes.config.ts';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import jsQR from 'jsqr';
import { captureFireworks } from './capture-fireworks.mjs';
import { sanitizePowerSource } from './power-source.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const {values:args}=parseArgs({options:{
  scene:{type:'string'},port:{type:'string',default:'0'},'no-build':{type:'boolean',default:false}
}});
const scene=args.scene;
assert(sceneIds.includes(scene),'Choose --scene= from '+sceneIds.join(', '));
assert(/^\d+$/.test(args.port)&&Number(args.port)<=65535,'--port must be an integer from 0 to 65535 (0 selects a free port)');
const requestedPort=Number(args.port);
const out=path.join(root,'artifacts/qa',scene);
await mkdir(out,{recursive:true});
const scratch=await mkdtemp(path.join(root,'artifacts/qa','.'+scene+'-'));
const shots=path.join(scratch,'screenshots');
await mkdir(shots);
const buildDir=args['no-build']?path.join(root,'dist'):path.join(scratch,'dist');
const report={scene,started:new Date().toISOString(),run:path.basename(scratch),status:'running',buildMode:args['no-build']?'existing':'isolated',
  port:null,buildFingerprint:null,backend:null,renderer:null,consoleErrors:[],pageErrors:[],webglErrors:[],shots:[],checks:{},passed:false};
let browser,preview,base;
async function writeReport(dir){
  const temp=path.join(dir,report.run+'.json');
  await writeFile(temp,JSON.stringify(report,null,2)+'\n');await rename(temp,path.join(dir,'report.json'));
}
// An interrupted audit must never pair new desktop shots with a phone or print export from an old build.
await writeReport(out);
async function publish(){
  await writeReport(shots);
  const generated=new Set(['report.json',...report.shots.map(shot=>shot.name+'.png')]);
  for(const name of await readdir(out)){
    if(!generated.has(name))await cp(path.join(out,name),path.join(shots,name),{recursive:true});
  }
  const previous=path.join(scratch,'previous');
  await rename(out,previous);
  try{await rename(shots,out);}
  catch(error){await rename(previous,out);throw error;}
}
const collectedRequests=[];
async function executable(){
  const options=[process.env.CHROME_PATH,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',chromium.executablePath(),'/usr/bin/google-chrome','/usr/bin/chromium'];
  for(const cache of [process.env.PLAYWRIGHT_BROWSERS_PATH,path.join(homedir(),'Library/Caches/ms-playwright'),path.join(homedir(),'.cache/ms-playwright')].filter(Boolean)){
    const builds=await readdir(cache).catch(err=>{if(err.code==='ENOENT')return [];throw err;});
    for(const name of builds.filter(v=>/^chromium-\d+$/.test(v)).sort().reverse()){
      for(const leaf of ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing','chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing','chrome-mac/Chromium.app/Contents/MacOS/Chromium','chrome-linux/chrome','chrome-linux64/chrome'])
        options.push(path.join(cache,name,leaf));
    }
  }
  for(const file of options.filter(Boolean)){try{await access(file);return file;}catch(err){if(err.code!=='ENOENT')throw err;}}
  throw Error('No system Chrome or cached Playwright Chromium executable found');
}
async function startPreview(){
  if(!args['no-build'])await build({root,build:{outDir:buildDir}});
  report.buildFingerprint=await buildFingerprint(buildDir);
  preview=await vitePreview({root,build:{outDir:buildDir},preview:{host:'127.0.0.1',port:requestedPort,strictPort:true}});
  const address=preview.httpServer.address();
  assert(address&&typeof address!=='string','Vite preview did not bind a TCP port');
  report.port=address.port;
  console.log('Preview:',scene,'http://127.0.0.1:'+report.port,'('+report.buildMode+' build)');
  return 'http://127.0.0.1:'+report.port;
}
async function launch(){
  const executablePath=await executable();
  for(const backend of process.platform==='darwin'?['metal','swiftshader']:['default','swiftshader']){
    browser=await chromium.launch({executablePath,headless:true,args:['--use-gl=angle','--use-angle='+backend,'--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
    const probe=await browser.newPage();
    const available=await probe.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
    await probe.close();
    if(available){report.backend=backend;return;}
    await browser.close();
  }
  throw Error('WebGL2 context unavailable with hardware ANGLE and SwiftShader');
}
function watch(page){
  page.setDefaultTimeout(90000);
  page.on('console',m=>{
    if(m.type()==='error')report.consoleErrors.push(m.text());
    if(/INVALID_(?:OPERATION|ENUM|VALUE|FRAMEBUFFER_OPERATION)|GL_INVALID|shader error/i.test(m.text()))report.webglErrors.push(m.text());
  });
  page.on('pageerror',e=>report.pageErrors.push(e.stack||e.message));
  page.on('dialog',async dialog=>{report.pageErrors.push('Unexpected dialog '+dialog.message());await dialog.dismiss();});
  page.on('request',req=>collectedRequests.push(req.url()));
}
async function frames(page,n=3){
  const start=await page.evaluate(()=>window.__kynvioQA.getDiagnostics().frame);
  await page.waitForFunction(([i,n])=>window.__kynvioQA?.getDiagnostics().frame>=i+n,[start,n]);
}
async function ready(page){
  await page.waitForFunction(()=>window.__kynvioQA?.getDiagnostics().frame>=48);
  const gl=await page.evaluate(()=>window.__kynvioQA.getDiagnostics().renderer);
  report.renderer=gl;
}
async function go(page,preset){
  await page.evaluate(p=>window.__kynvioQA.setCameraPreset(p),preset);
  await page.waitForFunction(()=>window.__kynvioQA.settled());await frames(page);
}
async function posterBytes(page){
  const uri=await page.evaluate(()=>window.__kynvioQA.capturePolaroidDataUrl());
  assert(uri.startsWith('data:image/png;base64,'),'Expected a native PNG print export');
  return Buffer.from(uri.split(',')[1],'base64');
}
async function photoChannelMeans(input){
  // Both GPU pipelines render the same native print frame. Exclude all cotton paper, type and QR pixels.
  const {data,info}=await sharp(input).extract({left:54,top:60,width:972,height:920})
    .resize(64,60,{fit:'fill'}).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.channels,3);
  const means=[0,0,0];
  for(let i=0;i<data.length;i++)means[i%3]+=data[i];
  return means.map(sum=>sum/(info.width*info.height));
}
// Fixed sampling windows in the 1280×720 overview, outside the HUD.
const exposurePatches = {
  atelier: [['lamplit rocking-horse drawing',244,321],['spruce through the dial',675,372]],
  teahouse: [['left andon paper',310,349],['shaded water beside the stone lantern',520,385]],
  rooftop: [['lit projection canvas',643,279],['snow on the roof left of the gramophone',953,295]],
  snowglobe: [['lit rug',405,596],['ice lake',750,430]],
  express: [['front right lampshade',948,416],['fir trees outside the left window',96,420]],
  lighthouse: [['Fresnel lens',522,96],['brick below the right window',800,491]]
};
async function measureContrast(file){
  const linear=value=>{const c=value/255;return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4;};
  async function sample([name,x,y]){
    const data=await sharp(file).extract({left:x-5,top:y-5,width:11,height:11}).toColourspace('srgb').removeAlpha().raw().toBuffer();
    const luminance=[];
    for(let i=0;i<data.length;i+=3){
      luminance.push(0.2126*linear(data[i])+0.7152*linear(data[i+1])+0.0722*linear(data[i+2]));
    }
    luminance.sort((a,b)=>a-b);
    return {name,xy:[x,y],Y:luminance[60]};
  }
  const [bright,dark]=await Promise.all(exposurePatches[scene].map(sample));
  assert(dark.Y>0 && bright.Y>dark.Y,'Check overview lighting samples for '+scene);
  const ratio=bright.Y/dark.Y;
  return {method:'Ratio of 11×11 median linear-sRGB luminances in the final PNG (Rec.709 weights)',bright,dark,ratio,stops:Math.log2(ratio)};
}
async function capture(page,name,w,h,options={}){
  if(!options.poster){await page.setViewportSize({width:w,height:h});}
  if(options.stage)await frames(page);
  const file=path.join(shots,name+'.png');
  if(options.poster){
    await writeFile(file,await posterBytes(page));
  }else await page.screenshot({path:file,animations:'allow',timeout:90000});
  const picture=sharp(file);const meta=await picture.metadata();assert.deepEqual([meta.width,meta.height],[w,h]);
  // stats() uses original input channels; force a true luma image first.
  const luma=await sharp(await picture.clone().greyscale().png().toBuffer()).stats();
  const stdDev=luma.channels[0].stdev;
  if(options.poster){
    const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const decoded=jsQR(new Uint8ClampedArray(data.buffer,data.byteOffset,data.byteLength),info.width,info.height);
    assert(decoded,'Could not decode the QR in the exported PNG');
    const url=new URL(decoded.data);assert.equal(url.pathname,'/zh/christmas/'+scene);
    assert.equal(url.searchParams.get('to'),'小禾');assert.equal(url.searchParams.get('from'),'Lin');
    assert.equal(url.searchParams.get('msg'),'愿冬夜的灯光陪你走过回家的路。 Wishing you a bright winter.');
    report.checks.qrDecoded=true;
  }
  let diagnostics;
  if(options.stage){
    diagnostics=await page.evaluate(()=>window.__kynvioQA.getDiagnostics());
    const metrics=await page.evaluate(()=>{const canvas=document.querySelector('.holiday-viewport canvas'),r=canvas.getBoundingClientRect();return [r.width,r.height,canvas.width,canvas.height];});
    assert.deepEqual(metrics.slice(0,2),[w,h],name+' viewport');
    assert(Math.abs(metrics[2]-w*diagnostics.pixelRatio)<2 && Math.abs(metrics[3]-h*diagnostics.pixelRatio)<2,name+' framebuffer size');
  }
  const shot={name,width:w,height:h,lumaStdDev:stdDev,...(diagnostics?{diagnostics}:{})};
  if(name==='02_intro_16x9' && exposurePatches[scene])shot.photometry=await measureContrast(file);
  report.shots.push(shot);
  console.log(name,'luma',stdDev.toFixed(1),diagnostics?'calls '+diagnostics.drawCalls+' tris '+diagnostics.triangles:'');
  assert(stdDev>12,name+' luminance '+stdDev);
  if(diagnostics){
    assert(diagnostics.drawCalls<=260,name+' drawCalls '+diagnostics.drawCalls);
    const external=Object.values(diagnostics.assetSources).some(v=>/\.(glb|spz)/i.test(v));
    assert(diagnostics.triangles<=(external?420000:180000),name+' triangles '+diagnostics.triangles);
  }
}
async function checkDispose(page){
  const result=await page.evaluate(async()=>{
    const api=window.__kynvioQA;api.dispose();api.dispose();
    const before=api.getDiagnostics().frame;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return {stable:api.getDiagnostics().frame===before,running:api.getDiagnostics().running,canvas:!!document.querySelector('.holiday-stage'),qa:!!window.__kynvioQA};
  });
  assert.deepEqual(result,{stable:true,running:false,canvas:false,qa:false});
}
try{
  base=await startPreview();await launch();
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});watch(page);
  await page.goto(base+'/'+scene+'.html',{waitUntil:'networkidle'});
  assert(!collectedRequests.some(url=>/vendor-(three|spark)/.test(url)));
  assert.equal(await page.locator('canvas').count(),0);report.checks.lazyLanding=true;
  await capture(page,'01_landing_en',1440,900);
  await page.setViewportSize({width:1280,height:720});
  await page.goto(base+'/'+scene+'.html?play=1&qa=1');await ready(page);
  assert.equal(await page.locator('.director-toolbar').count(),0);
  const initialFiles=[...new Set(collectedRequests.map(value=>new URL(value)).filter(url=>url.protocol==='http:'&&url.origin===base)
    .map(url=>url.pathname.startsWith(assetBase+'/')?url.pathname.slice(assetBase.length+1):url.pathname.slice(1))
    .filter(file=>file && !/^assets\/vendor-(?:three|spark)-/.test(file)&&!/\.(?:glb|spz)$/.test(file)))];
  const initialGzip=await Promise.all(initialFiles.map(async file=>({file,gzipBytes:gzipSync(await readFile(path.join(buildDir,file))).length})));
  const total=initialGzip.reduce((sum,entry)=>sum+entry.gzipBytes,0);
  report.checks.initialSceneGzip={totalBytes:total,files:initialGzip};
  assert(total<=2500000,'Initial scene exceeds 2.5 MB gzip: '+total);

  await capture(page,'02_intro_16x9',1280,720,{stage:true});
  // Sample the actual running scene over wall-clock time after the adaptive DPR settles.
  await frames(page,96);
  report.checks.defaultOverviewPerformance=await page.evaluate(async()=>{
    const api=window.__kynvioQA,begin=performance.now(),start=api.getDiagnostics().frame;
    await new Promise(resolve=>setTimeout(resolve,6000));
    const elapsedMs=performance.now()-begin,stats=api.getDiagnostics();
    return {fps:1000*(stats.frame-start)/elapsedMs,frames:stats.frame-start,elapsedMs,
      pixelRatio:stats.pixelRatio,viewport:[innerWidth,innerHeight],renderer:stats.renderer};
  });
  const power=process.platform==='darwin'?execFileSync('/usr/bin/pmset',['-g','batt'],{encoding:'utf8'}):undefined;
  report.checks.defaultOverviewPerformance.power=sanitizePowerSource(power);
  console.log('Default overview FPS',report.checks.defaultOverviewPerformance.fps.toFixed(2));
  const desktopRGB=await photoChannelMeans(await posterBytes(page));
  await capture(page,'03_intro_9x16',540,960,{stage:true});
  await page.setViewportSize({width:1280,height:720});await page.evaluate(()=>window.__kynvioQA.inspect('rear'));
  await capture(page,'04_rear_180',1280,720,{stage:true});
  await go(page,'gifts');
  for(let i=0;i<6;i++){await page.evaluate(()=>window.__kynvioQA.openNextGift());await frames(page,3);}
  await page.waitForFunction(()=>window.__kynvioQA.getDiagnostics().openedCount===6);await frames(page,90);
  await capture(page,'05_gifts_opened',1280,720,{stage:true});
  await page.locator('.hud-collectible .hud-x').click();
  await page.evaluate(()=>window.__kynvioQA.inspect('closeup'));
  await capture(page,'06_gifts_closeup_crouch',1280,720,{stage:true});
  await go(page,'gifts');await page.keyboard.press('g');await frames(page,18);
  await capture(page,'07_gravity_fx',1280,720,{stage:true});
  await page.keyboard.press('v');await page.waitForFunction(()=>window.__kynvioQA.settled());
  await capture(page,'08_exterior_hero',1280,720,{stage:true});
  await page.keyboard.press('e');await capture(page,'09_wireframe_e',1280,720,{stage:true});
  await checkDispose(page);await page.close();

  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const phone=await context.newPage();watch(phone);
  const params=new URLSearchParams({qa:'1',play:'1',to:'<img src=x onerror=alert(1)>Alice',msg:'Visit https://example.invalid/probe',from:'Bob'});
  await phone.goto(base+'/zh/'+scene+'.html?'+params);await ready(phone);
  const sanitized=await phone.evaluate(()=>window.__kynvioQA.getPostcard());
  assert.deepEqual(sanitized,{to:'Alice',from:'Bob',msg:'Visit'});assert.equal(await phone.locator('img[src=x]').count(),0);report.checks.sanitization=true;
  await phone.evaluate(()=>window.__kynvioQA.updatePostcard({to:'小禾',from:'Lin',msg:'愿冬夜的灯光陪你走过回家的路。 Wishing you a bright winter.'}));
  await capture(phone,'10_mobile_390',390,844,{stage:true});
  const mobileActions=await phone.locator('.hud-actions button').evaluateAll(buttons=>{
    const bounds=buttons.map(button=>button.getBoundingClientRect());
    return {
      minimumGap:Math.min(...bounds.slice(1).map((r,i)=>r.left-bounds[i].right)),
      minimumTarget:Math.min(...bounds.map(r=>Math.min(r.width,r.height))),
      singleRow:bounds.every(r=>r.top===bounds[0].top),
      fits:bounds.every(r=>r.left>=0&&r.right<=innerWidth)
    };
  });
  report.checks.mobileActions=mobileActions;
  assert(mobileActions.minimumGap>=4&&mobileActions.minimumTarget>=40&&mobileActions.singleRow&&mobileActions.fits,
    'Overlapping, undersized or overflowing mobile HUD actions: '+JSON.stringify(mobileActions));
  const hudText=()=>phone.locator('.holiday-stage').innerText();
  const shareLabels=()=>phone.locator('meta[property="og:image:alt"],meta[name="twitter:image:alt"]').evaluateAll(tags=>tags.map(tag=>tag.content));
  const zhLabels=await shareLabels();
  const zh=await hudText();await phone.evaluate(()=>window.__kynvioQA.setLocale('en'));const en=await hudText();
  const enLabels=await shareLabels();
  assert.equal(zhLabels.length,2);assert.equal(enLabels.length,2);
  assert(zhLabels[0]&&enLabels[0]);assert.equal(zhLabels[0],zhLabels[1]);assert.equal(enLabels[0],enLabels[1]);
  assert.notEqual(enLabels[0],zhLabels[0]);
  assert.notEqual(zh,en);assert(!/undefined|\[missing:/.test(zh+en));
  await phone.evaluate(()=>window.__kynvioQA.setLocale('zh'));report.checks.i18n=true;
  await phone.evaluate(()=>window.__kynvioQA.openPostcard());
  const dialog=phone.locator('dialog[open]');assert.equal(await dialog.count(),1);
  assert(await dialog.evaluate(node=>node.getBoundingClientRect().width<=innerWidth));
  await phone.keyboard.press('Escape');
  await capture(phone,'11_polaroid_export',1080,1440,{poster:true});
  const mobileRGB=await photoChannelMeans(path.join(shots,'11_polaroid_export.png'));
  const maxDelta=Math.max(...desktopRGB.map((mean,i)=>Math.abs(mean-mobileRGB[i])));
  report.checks.printExposure={desktopRGB,mobileRGB,maxDelta,tolerance:5};
  assert(maxDelta<=5,'Desktop MSAA vs mobile FXAA at the same camera: mean photo RGB channel differs by '+maxDelta.toFixed(2)+' / 255 (maximum 5)');
  await checkDispose(phone);report.checks.disposal=true;await context.close();
  if(scene==='lighthouse'){
    const fireworks=await captureFireworks(browser,base,path.join(shots,'12_newyear_fireworks.png'),watch);
    report.shots.push(fireworks);
    console.log(fireworks.name,'calls',fireworks.diagnostics.drawCalls,'splats',fireworks.diagnostics.splats);
  }
  assert.deepEqual(report.consoleErrors,[]);assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.webglErrors,[]);
  assert.equal(report.shots.length,scene==='lighthouse'?12:11);report.passed=true;report.status='passed';report.finished=new Date().toISOString();
  await publish();
}catch(error){
  report.passed=false;report.status='failed';report.failure=error.stack??String(error);
  report.failedScreenshots=path.relative(root,shots);report.finished=new Date().toISOString();
  await writeReport(out);process.exitCode=1;
  console.error(report.failure,...report.consoleErrors,...report.pageErrors,...report.webglErrors);
}finally{
  await browser?.close();await preview?.close();
  if(report.passed)await rm(scratch,{recursive:true,force:true});
  else if(!args['no-build'])await rm(buildDir,{recursive:true,force:true});
}
