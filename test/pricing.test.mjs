import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import catalogue from '../premium/catalogue.json' with {type:'json'};
import dictionaries from '../premium/dictionaries.json' with {type:'json'};
import {CURRENCIES,offersFor,productById,pagesFor,productsOnPage,groupsFor,displayEntries,formatUSDRange,budgetIds} from '../premium/pricing.mjs';
import {convertedCatalogue} from '../premium/prices.mjs';
import {renderPage,brandPages} from '../premium/render.mjs';

const UNITS=['projectUnit','auditUnit','monthUnit','hourUnit','programmeUnit','engagementUnit'];

test('catalogue products are complete, unique and translated in every language',()=>{
 const ids=catalogue.offers.map(o=>o.id);assert.equal(new Set(ids).size,ids.length);
 const groups=new Set(catalogue.groups.map(g=>g.brand+':'+g.id));
 for(const o of catalogue.offers){
  assert.ok(['swift','stack'].includes(o.brand),o.id);assert.ok(UNITS.includes(o.unit),o.id);
  assert.ok(Number.isFinite(o.min)&&Number.isFinite(o.max)&&o.min>0&&o.min<=o.max,o.id);
  assert.ok(groups.has(o.brand+':'+o.group),o.id+' group');assert.ok(o.page,o.id+' page');
  for(const [loc,d] of Object.entries(dictionaries))for(const k of [o.id+'Name',o.id+'Desc',o.id+'Scope',o.unit])assert.ok(d[k]?.trim(),loc+':'+k);
 }
 for(const brand of ['swift','stack'])for(const page of pagesFor(brand)){
  if(productsOnPage(brand,page).length>1)for(const [loc,d] of Object.entries(dictionaries))for(const k of ['pg_'+page+'_title','pg_'+page+'_lead'])assert.ok(d[k]?.trim(),loc+':'+k);
  assert.ok(brandPages(brand).includes('services/'+page),brand+' page '+page);
 }
});

test('approved entry ranges are published as customer-paid prices',()=>{
 const expect={fix:[150,400],compact:[450,800],web:[900,1800],premium:[2000,4500],store:[1200,3000],automate:[250,750],workflow:[800,2000],pilot:[2500,6500],caretech:[49,99],carecontent:[99,199],audit:[150,400],localsearch:[300,600],diagnostic:[150,300]};
 for(const [id,[min,max]] of Object.entries(expect)){const o=productById(id);assert.deepEqual([o.min,o.max],[min,max],id)}
 assert.deepEqual([productById('consult').min,productById('consult').unit],[349,'hourUnit']);
 assert.deepEqual([productById('commerce').min,productById('commerce').plus],[15000,true]);
});

test('no promotion, discount or campaign is published anywhere',()=>{
 assert.equal('campaigns' in catalogue,false);assert.equal(Object.keys(displayEntries()).some(k=>k.includes('~')),false);
 assert.equal(formatUSDRange(productById('consult'),'en'),'USD 349');
 for(const brand of ['swift','stack'])for(const locale of Object.keys(dictionaries))for(const page of brandPages(brand)){const html=renderPage(brand,locale,page);assert.doesNotMatch(html,/promo-|data-campaign|danang-2026|da-nang-offer/,brand+'/'+locale+'/'+page)}
});

test('conversion converts each USD amount once and fails rather than mislabel',async()=>{
 const fetcher=async()=>({ok:true,json:async()=>({result:'success',base_code:'USD',time_last_update_unix:Math.floor(Date.now()/1000),rates:{EUR:.9,NZD:1.6,AUD:1.5}})});
 const out=await convertedCatalogue('NZD',fetcher);
 assert.equal(out.prices.compact.min,720);assert.equal(out.prices.consult.min,Math.round(349*1.6));
 const usd=await convertedCatalogue('USD',fetcher);assert.equal(usd.prices.consult.min,349);
 assert.equal(usd.prices['budget:swift:b-500'].upTo,true);
 const {convertedCatalogue:fresh}=await import('../premium/prices.mjs?fail='+Math.random());
 await assert.rejects(fresh('NZD',async()=>{throw Error('offline')}),/offline/);
});

test('enquiry forms list every current product and budgets small enough for entry work',()=>{
 for(const brand of ['swift','stack']){
  const html=renderPage(brand,'en','contact');
  const service=html.slice(html.indexOf('name="service"'),html.indexOf('</select>',html.indexOf('name="service"')));
  const values=[...service.matchAll(/value="([^"]*)"/g)].map(m=>m[1]).filter(Boolean);
  assert.deepEqual(values.filter(v=>v!=='unsure').sort(),offersFor(brand).map(o=>o.id).sort());
  const budget=html.slice(html.indexOf('name="budget"'),html.indexOf('</select>',html.indexOf('name="budget"')));
  const budgets=[...budget.matchAll(/value="([^"]*)"/g)].map(m=>m[1]).filter(v=>v!=='unsure');
  for(const b of budgets)assert.ok(budgetIds(brand).includes(b),b);
  assert.ok(budget.includes('Up to USD 500'),brand+' smallest budget band');assert.ok(!budget.includes('≤'));
  assert.ok(renderPage(brand,'fr','contact').includes(dictionaries.fr.budgetUpTo+' USD 500'));assert.ok(html.includes(dictionaries.en.enquiryNoCharge));
  assert.ok(!budget.includes('5,000–9,000'));
 }
 const faq=renderPage('swift','en','');for(const m of faq.matchAll(/service=([a-z]+)/g))assert.ok(m[1]==='unsure'||productById(m[1]),m[1]);
});

test('home pages lead with affordable starting points and keep the larger work visible',()=>{
 const swift=renderPage('swift','en','');
 for(const s of ['data-price="from:swift:fix">USD 150','data-price="from:swift:web">USD 450','data-price="from:swift:commerce">USD 1,200','data-price="flagship">USD 10,000–18,000','data-price="commerce">USD 15,000–30,000+'])assert.ok(swift.includes(s),s);
 assert.ok(!swift.includes('USD 5,000–9,000'));
 const stack=renderPage('stack','en','');
 for(const s of ['data-price="from:stack:automation">USD 250','data-price="from:stack:consult">USD 150','data-price="from:stack:app">USD 2,500','data-price="app">USD 12,000–25,000'])assert.ok(stack.includes(s),s);
 const web=renderPage('swift','en','services/web');for(const id of ['compact','web','premium'])assert.ok(web.includes(`id="${id}"`),id);
});

test('pricing files are identical to the recorded lock shared with the sibling repository',()=>{
 const lock=JSON.parse(fs.readFileSync(new URL('../premium/pricing.lock.json',import.meta.url),'utf8'));
 for(const [file,hash] of Object.entries(lock.files)){const text=fs.readFileSync(new URL('../'+file,import.meta.url),'utf8').replace(/\r\n/g,'\n');assert.equal(crypto.createHash('sha256').update(text).digest('hex'),hash,file+' changed without running scripts/sync-pricing.mjs')}
});

// site.js in a minimal browser stand-in: currency precedence and the failure fallback.
function runSite({locale='en',saved=null,legacy=null,fetchOk=true}){
 const store=new Map([...(saved?[['premium-currency-nz',saved]]:[]),...(legacy?[['premium-currency',legacy]]:[])]);const fetched=[];const listeners={};
 const el=(extra={})=>new Proxy({value:'USD',textContent:'',dataset:{},classList:{toggle(){},add(){},remove(){},contains(){return false}},style:{},options:[],elements:{},addEventListener(t,f){listeners[t]=f},setAttribute(){},removeAttribute(){},getAttribute(){return null},querySelector(){return el()},querySelectorAll(){return []},closest(){return null},focus(){},remove(){},...extra},{get(t,k){return k in t?t[k]:undefined},set(t,k,v){t[k]=v;return true}});
 const shell=el();const shown=[];shell.classList.add=c=>shown.push(c);const currency=el();const amount=el({dataset:{price:'compact'},textContent:'USD 450–800'});
 const data={locale,page:'',words:{menu:'Menu',close:'Close',fxUpdated:'Updated',fxUnavailable:'Unavailable'},basePrices:displayEntries()};
 const document={getElementById:id=>id==='site-data'?el({textContent:JSON.stringify(data)}):null,querySelector:s=>s==='#currency'?currency:s==='.enquiry-form'?null:s==='.premium-site'?shell:el(),querySelectorAll:s=>s==='[data-price]'?[amount]:[],addEventListener(){}};
 const window={};const ctx={window,document,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},location:{search:'',hash:'',assign(){}},fetch:async url=>{fetched.push(url);if(!fetchOk)return {ok:false};const c=new URL(url,'https://x').searchParams.get('currency');return {ok:true,json:async()=>({currency:c,date:new Date().toISOString(),prices:{compact:{min:c==='USD'?450:450*(c==='NZD'?1.6:.9),max:c==='USD'?800:800*(c==='NZD'?1.6:.9),plus:false}}})}},Intl,Date,URL,URLSearchParams,JSON,Math,Number,String,Object,Array,Error,Promise,console,setTimeout,IntersectionObserver:undefined};
 vm.runInNewContext(fs.readFileSync(new URL('../public/premium/site.js',import.meta.url),'utf8'),ctx);
 return {store,fetched,currency,amount,shown,flush:()=>new Promise(r=>setTimeout(r,20))};
}
test('currency precedence: a saved choice wins; every language otherwise starts in NZD without saving it',async()=>{
 let s=runSite({locale:'fr',saved:'EUR'});await s.flush();assert.equal(s.fetched.length,1);assert.ok(s.fetched[0].includes('currency=EUR'));assert.equal(s.store.get('premium-currency-nz'),'EUR');assert.equal(s.currency.value,'EUR');
 s=runSite({legacy:'USD'});await s.flush();assert.ok(s.fetched[0].includes('currency=NZD'),'a choice saved before the NZ release is dropped');assert.equal(s.currency.value,'NZD');assert.equal(s.store.has('premium-currency'),false);assert.equal(s.store.has('premium-currency-nz'),false);
 for(const locale of Object.keys(dictionaries)){s=runSite({locale});await s.flush();assert.ok(s.fetched[0].includes('currency=NZD'),locale);assert.equal(s.store.has('premium-currency-nz'),false);assert.equal(s.currency.value,'NZD');assert.ok(s.amount.textContent.startsWith('≈ NZD'));assert.deepEqual(s.shown,['fx-ready'])}
 s=runSite({saved:'USD'});await s.flush();assert.equal(s.fetched.length,0,'a saved USD choice needs no rates');assert.equal(s.currency.value,'USD');assert.equal(s.amount.textContent,'USD 450–800');assert.deepEqual(s.shown,['fx-ready']);
 s=runSite({saved:'VND'});await s.flush();assert.ok(s.fetched[0].includes('currency=NZD'),'a withdrawn currency falls back to the default');
 s=runSite({fetchOk:false});await s.flush();assert.equal(s.currency.value,'USD');assert.equal(s.amount.textContent,'USD 450–800');assert.equal(s.store.has('premium-currency-nz'),false);assert.deepEqual(s.shown,['fx-ready'],'amounts are revealed when rates fail');
});
test('the selector offers four currencies, NZD first, and site.js accepts the same list',()=>{
 assert.deepEqual(CURRENCIES,['NZD','USD','EUR','AUD']);
 for(const locale of Object.keys(dictionaries)){const html=renderPage('swift',locale,'');const select=html.slice(html.indexOf('<select id="currency"'),html.indexOf('</select>',html.indexOf('<select id="currency"')));assert.deepEqual([...select.matchAll(/<option>([A-Z]{3})/g)].map(m=>m[1]),CURRENCIES)}
 assert.ok(fs.readFileSync(new URL('../public/premium/site.js',import.meta.url),'utf8').includes("['"+CURRENCIES.join("','")+"'].includes(saved)"));
});

test('FAQ prices come from the catalogue and convert with the rest of the page',()=>{
 for(const loc of Object.keys(dictionaries)){const html=renderPage('swift',loc,'');assert.ok(!/\{(fix|store)\}/.test(html),loc);assert.ok(html.includes('data-price="from:swift:fix"'),loc);assert.ok(html.includes('data-price="from:swift:commerce"'),loc)}
});

test('the "we handle your updates" box quotes the care tier that includes content changes',()=>{
 const tier=catalogue.offers.find(o=>o.id==='carecontent');
 for(const loc of Object.keys(dictionaries))for(const page of ['','services','investment']){
  const box=renderPage('swift',loc,page).match(/class="update-option-price">(.*?)<\/div>/s);assert.ok(box,loc+'/'+page);
  assert.ok(box[1].includes('data-price="from:swift:content-updates">USD '+tier.min+'<'),loc+'/'+page);
 }
 assert.deepEqual([displayEntries()['from:swift:content-updates'].min,displayEntries()['from:swift:care'].min],[99,49]);
});
