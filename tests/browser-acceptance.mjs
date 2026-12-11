// Run after the website build: node tests/browser-acceptance.mjs
import {chromium, webkit} from 'playwright-core';
import {readFile,readdir,mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve('apps/website/dist');
const artifacts=await mkdtemp('/tmp/l77-browser-acceptance-');
const routes=[];
async function discover(dir,prefix='/') {
 for(const item of await readdir(dir,{withFileTypes:true})) {
  if(item.isDirectory()) await discover(path.join(dir,item.name),prefix+item.name+'/');
  else if(item.name==='index.html'&&!['/about/','/en/about/'].includes(prefix))routes.push(prefix);
 }
}
await discover(root);
const server=createServer(async(req,res)=>{
 try {
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+'/'))throw Error('Invalid path');
  const body=await readFile(file);
  res.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'})[path.extname(file)]||'application/octet-stream');res.end(body);
 }catch{res.writeHead(404).end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
const results=[];
try {
 for(const [name,engine,options] of [['Chrome',chromium,{channel:'chrome'}],['WebKit',webkit,{}]]) {
  const browser=await engine.launch({headless:true,...options});
  try {
   for(const viewport of [{width:1366,height:900},{width:683,height:450},{width:390,height:844}]) {
    const context=await browser.newContext({viewport});
    // Isolate acceptance visits from production analytics.
    await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
    const page=await context.newPage();const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    for(const route of routes) {
     const response=await page.goto(base+route);assert.equal(response.status(),200,route);
     await page.evaluate(()=>document.fonts.ready);
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${name} ${viewport.width} overflow ${route}`);
     const focusables=await page.locator('a[href],button,summary,[tabindex="0"]').count();
     const visited=new Set();
     for(let i=0;i<Math.min(focusables+3,60);i++) {
      await page.keyboard.press(name==='WebKit'?'Alt+Tab':'Tab');
      const focus=await page.evaluate(()=>{
       const e=document.activeElement,r=e.getBoundingClientRect(),s=getComputedStyle(e);
       return {tag:e.tagName,key:e.outerHTML,visible:r.width>0&&r.height>0&&s.visibility!=='hidden',ring:s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0};
      });
      if(focus.tag==='BODY')continue;
      assert.ok(focus.visible,`${route}: hidden focus`);
      assert.ok(focus.ring,`${route}: missing focus outline ${focus.tag}`);
      visited.add(focus.key);
     }
     assert.ok(visited.size>0,`${name} ${viewport.width} ${route}: no keyboard targets`);
     if(viewport.width!==1366)await page.screenshot({path:path.join(artifacts,`${name}-${viewport.width}-${route.replaceAll('/','_')||'home'}.png`),fullPage:true});
     results.push({browser:name,viewport,route,keyboardTargets:visited.size,overflow:false});
    }
    // Verify actual keyboard activation of navigation and return links.
    await page.goto(base+'/');
    const builds=page.locator('a[href="/builds/"]').first();
    await builds.focus();await page.keyboard.press('Enter');await page.waitForURL(base+'/builds/');
    const detail=page.locator('main a[href^="/builds/"]').first();
    if(await detail.count()) {
     await detail.focus();await page.keyboard.press('Enter');await page.waitForURL(/\/builds\/.+\/$/);
     const back=page.locator('a[href="/builds/"]').filter({hasText:/返回|Back/}).first();
     await back.focus();await page.keyboard.press('Enter');await page.waitForURL(base+'/builds/');
     assert.ok(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor!=='rgb(255, 255, 255)'),'Return lost stylesheet');
    }
    assert.deepEqual(errors,[],`${name}: JavaScript exceptions`);
    await context.close();
   }
  }finally{await browser.close()}
 }
 const profile=await mkdtemp('/tmp/l77-chrome-zoom-');
 let zoom;
 try {
  await mkdir(path.join(profile,'Default'));
  await writeFile(path.join(profile,'Default/Preferences'),JSON.stringify({partition:{default_zoom_level:{x:Math.log(2)/Math.log(1.2)}}}));
  zoom=await chromium.launchPersistentContext(profile,{channel:'chrome',headless:true,viewport:null,args:['--window-size=1366,900']});
  await zoom.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  const page=await zoom.newPage();
  for(const route of routes) {
   await page.goto(base+route);await page.evaluate(()=>document.fonts.ready);
   const metrics=await page.evaluate(()=>({width:innerWidth,outer:outerWidth,outerHeight:outerHeight,overflow:document.documentElement.scrollWidth>innerWidth+1}));
   assert.ok(Math.abs(metrics.width*2-metrics.outer)<=2,'Actual Chrome 200% zoom did not activate');
   assert.equal(metrics.overflow,false,`200% zoom overflow ${route}`);
   const session=await zoom.newCDPSession(page);
   const shot=await session.send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:metrics.outer,height:metrics.outerHeight,scale:1},fromSurface:true});
   await writeFile(path.join(artifacts,`Chrome-200pct-${route.replaceAll('/','_')}.png`),Buffer.from(shot.data,'base64'));
   await session.detach();
   results.push({browser:'Chrome',zoom:'200%',route,metrics});
  }
 }finally{await zoom?.close();await rm(profile,{recursive:true,force:true})}
 await writeFile(path.join(artifacts,'results.json'),JSON.stringify({results,limitations:['WebKit does not certify installed Safari']},null,2));
 console.log(`PASS ${results.length} page/browser/viewport checks; keyboard activation and return styles; artifacts ${artifacts}`);
}finally{await new Promise(resolve=>server.close(resolve))}
