#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
CAPTURE_DIR="$(cd "$CAPTURE_DIR" && pwd -P)"
case "$CAPTURE_DIR/" in "$PROJECT_DIR/"*) echo 'CAPTURE_DIR must be outside the project source.' >&2; exit 1;; esac
export CAPTURE_URL CAPTURE_DIR PROJECT_DIR
/usr/bin/time -p node --input-type=module <<'CAPTURE'
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
const started=Date.now(), mark=(label,from)=>console.log(`timing ${label}: ${((Date.now()-from)/1000).toFixed(3)}s`);
const url=process.env.CAPTURE_URL, output=resolve(process.env.CAPTURE_DIR), project=resolve(process.env.PROJECT_DIR);
if(!url||!output)throw new Error('Set CAPTURE_URL and CAPTURE_DIR.');
if(output===project||output.startsWith(project+('/'))){console.error('CAPTURE_DIR must be outside the project source.');process.exitCode=1;}
let target;try{target=new URL(url)}catch{throw new Error('CAPTURE_URL must be an absolute HTTP or HTTPS URL.');}
if(!['http:','https:'].includes(target.protocol))throw new Error('CAPTURE_URL must use HTTP or HTTPS.');
const runtime=join(process.env.HOME,'.local/share/omgithub-playwright'), require=createRequire(join(runtime,'package.json'));
const {chromium}=require('playwright');
const config=JSON.parse(readFileSync(join(runtime,process.platform==='darwin'?'metal.json':'linux.json'),'utf8'));
if(process.platform==='linux')process.env.DISPLAY ||= ':'+readFileSync(join(runtime,'display'),'utf8').trim();
mkdirSync(output,{recursive:true});
let browser, exitCode=0;
const infrastructure=error=>Object.assign(error,{exitCode:75});
try{
  let phase=Date.now();
  try{browser=await chromium.launch({...config.browser.launchOptions,timeout:30000});}
  catch(error){throw infrastructure(new Error(`Could not launch capture browser: ${error.message}`));}
  mark('browser launch',phase);
  for(const [name,width,height] of [['desktop',1280,900],['mobile',390,844]]){
    phase=Date.now();
    let page;
    try{page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});}
    catch(error){throw infrastructure(new Error(`Could not create ${name} page: ${error.message}`));}
    page.setDefaultTimeout(30000);
    const failures=[];
    page.on('pageerror',error=>failures.push(error.message));
    page.on('response',response=>{
      try{if(response.status()>=400&&new URL(response.url()).origin===target.origin)failures.push(`HTTP ${response.status()} ${response.url()}`)}catch{}
    });
    let response;
    try{response=await page.goto(url,{waitUntil:'load',timeout:45000});}
    catch(error){await page.close().catch(()=>{});throw infrastructure(new Error(`Temporary navigation failure for ${name}: ${error.message}`));}
    mark(`${name} navigation`,phase);
    if(!response?.ok()){
      const status=response?.status();await page.close().catch(()=>{});
      const transient=!status||[408,429,500,502,503,504].includes(status);
      throw Object.assign(new Error(`Preview returned HTTP ${status??'no response'} at ${url}`),{exitCode:transient?75:1});
    }
    phase=Date.now();
    try{
      // Body can legitimately have zero intrinsic height when all app content is fixed-positioned.
      // Validate the actual rendered canvas or visible page content instead of body geometry.
      await page.waitForFunction(()=>{const body=document.body;if(!body)return false;return [...body.querySelectorAll(':scope > *, canvas')].some(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'})},{timeout:15000});
      await page.waitForFunction(()=>document.fonts.status==='loaded',{timeout:15000});
      await page.waitForFunction(()=>{const body=document.body;if(!body)return false;return [...body.querySelectorAll('body > *, body canvas')].some(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&(el.tagName==='CANVAS'||(el.innerText||el.textContent||'').trim().length>0)})},{timeout:15000});
    }catch(error){await page.close().catch(()=>{});throw new Error(`${name} page loaded but rendered content was not found: ${error.message}`);}
    if(process.env.CAPTURE_AUTO_START!=='false'){
      const start=page.locator(process.env.CAPTURE_START_SELECTOR||'[data-capture-start]').first();
      if(await start.count()&&await start.isVisible().catch(()=>false))await start.click({timeout:5000}).catch(()=>{});
    }
    await page.waitForTimeout(900);
    mark(`${name} render wait`,phase);
    phase=Date.now();
    try{await page.screenshot({path:join(output,`final-${name}.png`),timeout:30000});}
    catch(error){await page.close().catch(()=>{});throw infrastructure(new Error(`Could not capture ${name} screenshot: ${error.message}`));}
    mark(`${name} screenshot`,phase);
    if(failures.length&&process.env.CAPTURE_STRICT!=='0'){
      await page.close().catch(()=>{});
      throw new Error(`Page rendering errors in ${name}: ${failures.join('; ')}`);
    }
    await page.close();
  }
  console.log(`Saved final-desktop.png and final-mobile.png in ${output}`);
}catch(error){console.error(error);exitCode=error.exitCode||1;}
finally{if(browser){try{await browser.close();mark('browser close',started);}catch(error){console.error(`Browser close failed: ${error.message}`);if(!exitCode)exitCode=75;}}}
process.exitCode=exitCode;
CAPTURE
