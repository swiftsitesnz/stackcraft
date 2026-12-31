import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {renderPage, pageData, brandPages, languages, ogLocales} from '../premium/render.mjs';
import {htmlLang, retiredLocales} from '../premium/languages.mjs';

const brand = 'stack';
test('English is the default, is marked as New Zealand English, and withdrawn languages are gone', () => {
  assert.deepEqual(Object.values(languages), ['English', 'Français', 'Español', 'Deutsch']);
  assert.deepEqual(ogLocales, {en: 'en_NZ', fr: 'fr_FR', es: 'es_ES', de: 'de_DE'});
  assert.equal(htmlLang('en'), 'en-NZ');
  assert.equal(htmlLang('de'), 'de');
  for (const l of Object.keys(languages)) {
    assert.ok(!retiredLocales.includes(l));
    assert.ok(fs.existsSync(new URL('../premium/locales/' + l + '.json', import.meta.url)));
  }
  assert.ok(!brandPages(brand).includes('website-seo-vietnam'));
});
test('every translated page has its own description, not the English fallback', () => {
  for (const locale of Object.keys(languages).filter(l => l !== 'en')) for (const page of ['', 'services', 'investment', 'contact', 'about', 'privacy']) {
    assert.notEqual(pageData(brand, locale, page).description, pageData(brand, 'en', page).description, locale + '/' + page);
  }
});
test('Vietnam appears only inside the two Da Nang case studies', () => {
  const allowed = new Set(['work/caphe-commune', 'work/da-nang-rugby']);
  for (const locale of Object.keys(languages)) for (const page of brandPages(brand)) {
    const html = renderPage(brand, locale, page);
    const at = locale + '/' + page;
    if (!allowed.has(page)) assert.doesNotMatch(html, /vietnam/i, at);
    assert.doesNotMatch(html, /website-seo-vietnam|VND|four continents|quatre continents|cuatro continentes|Currently in|Actuellement au|Actualmente en|vier Kontinenten|Derzeit in|Zurzeit in/i, at);
    for (const l of retiredLocales) assert.ok(!html.includes('/' + l + '/') && !html.includes('data-locale="' + l + '"'), at + ' links to ' + l);
    assert.doesNotMatch(pageData(brand, locale, page).description, allowed.has(page) ? /four continents/ : /vietnam/i, at);
  }
});
