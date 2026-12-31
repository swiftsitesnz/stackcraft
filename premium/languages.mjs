// The one list of published languages. English is the default and has no URL prefix.
// To add a language: add a line here, then its data in premium/locales/<code>.json,
// restored-locales.json and update-options-locales.json, and its code in the analytics
// runtime allow-list (that file is content-hashed: see premium/ANALYTICS.md).
const published=[
 {code:'en',label:'English',og:'en_NZ',html:'en-NZ'},
 {code:'fr',label:'Français',og:'fr_FR'},
 {code:'es',label:'Español',og:'es_ES'},
 {code:'de',label:'Deutsch',og:'de_DE'},
];
export const localeCodes=published.map(l=>l.code);
export const languages=Object.fromEntries(published.map(l=>[l.code,l.label]));
export const ogLocales=Object.fromEntries(published.map(l=>[l.code,l.og]));
export const htmlLang=code=>published.find(l=>l.code===code)?.html||code;
// Languages withdrawn on 31/12/2026 (archive/vietnam-2026-12). Their URLs redirect to English.
export const retiredLocales=['vi','ru','zh-Hans','ko','ja','af'];
