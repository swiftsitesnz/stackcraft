// Pricing rules shared by both brands. Pure functions over catalogue.json:
// products, pages, groups and display amounts. USD is canonical.
import catalogue from './catalogue.json' with {type:'json'};

export {catalogue};
// Display order. The first is the default for visitors who have not chosen one (site.js).
export const CURRENCIES=['NZD','USD','EUR','AUD'];

const byMin=(a,b)=>a.min-b.min||a.max-b.max;
export const offersFor=brand=>catalogue.offers.filter(o=>o.brand===brand);
export const productById=id=>catalogue.offers.find(o=>o.id===id)||catalogue.scenarios.find(o=>o.id===id)||null;
export const pagesFor=brand=>[...new Set(offersFor(brand).map(o=>o.page))];
export const productsOnPage=(brand,page)=>offersFor(brand).filter(o=>o.page===page).sort(byMin);
export const groupsFor=brand=>catalogue.groups.filter(g=>g.brand===brand).map(g=>({...g,products:offersFor(brand).filter(o=>o.group===g.id).sort(byMin)}));
export const budgetsFor=brand=>catalogue.budgets[brand]||[];
export const budgetIds=brand=>[...budgetsFor(brand).map(b=>b.id),...catalogue.budgets.extra];

// The lowest entry price on a page or in a group, used for "From USD …" lines.
export function fromAmount(products){const list=products.filter(Boolean);if(!list.length)return null;const o=list.reduce((a,b)=>a.min<=b.min?a:b);return {min:o.min,max:o.min,unit:o.unit}}

// The care tier whose scope includes content changes; Technical care (caretech) excludes them.
export const contentUpdatesTier=()=>productById('carecontent');

// Every amount the site can display, keyed for data-price attributes.
// Base products and scenarios use their id;
// "from" amounts use `from:<brand>:<page|group|content-updates>`; budget bands use `budget:<brand>:<id>`.
export function displayEntries(){
 const out={};
 for(const o of [...catalogue.offers,...catalogue.scenarios])out[o.id]={min:o.min,max:o.max,plus:!!o.plus};
 for(const brand of ['swift','stack']){
  for(const page of pagesFor(brand)){const f=fromAmount(productsOnPage(brand,page));if(f)out[`from:${brand}:${page}`]={min:f.min,max:f.max,plus:false,from:true}}
  for(const g of groupsFor(brand)){const f=fromAmount(g.products);if(f)out[`from:${brand}:group-${g.id}`]={min:f.min,max:f.max,plus:false,from:true}}
  for(const b of budgetsFor(brand))out[`budget:${brand}:${b.id}`]={min:b.min,max:b.max,plus:!!b.plus,upTo:!!b.upTo};
 }
 const updates=fromAmount([contentUpdatesTier()]);if(updates)out['from:swift:content-updates']={min:updates.min,max:updates.max,plus:false,from:true};
 return out;
}

// USD text: whole numbers without decimals, fractional amounts with two.
export function formatUSDNumber(v,locale='en'){const whole=Math.abs(v-Math.round(v))<1e-9;return new Intl.NumberFormat(locale,whole?{maximumFractionDigits:0}:{minimumFractionDigits:2,maximumFractionDigits:2}).format(v)}
export function formatUSDRange(p,locale='en',upToLabel='Up to'){const min=formatUSDNumber(p.min,locale);if(p.upTo)return upToLabel+' USD '+min;return 'USD '+min+(p.max!==p.min?'–'+formatUSDNumber(p.max,locale):'')+(p.plus?'+':'')}

// How long shared caches may keep converted prices.
export const PRICE_CACHE_SECONDS=3600;
