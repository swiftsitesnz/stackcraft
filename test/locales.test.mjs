import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {renderPage, pageData, brandPages, languages, ogLocales} from '../premium/render.mjs';
import {htmlLang, retiredLocales} from '../premium/languages.mjs';

const brand = 'stack';
test('English is the default, is marked as New Zealand English, and withdrawn languages are gone', () => {
  assert.equal(Object.keys(languages)[0], 'en');
  assert.equal(htmlLang('en'), 'en-NZ');
  assert.equal(ogLocales.en, 'en_NZ');
  for (const l of Object.keys(languages)) {
    assert.ok(!retiredLocales.includes(l));
    assert.ok(fs.existsSync(new URL('../premium/locales/' + l + '.json', import.meta.url)));
  }
  assert.ok(!brandPages(brand).includes('website-seo-vietnam'));
});
test('Vietnam appears only inside the two Da Nang case studies', () => {
  const allowed = new Set(['work/caphe-commune', 'work/da-nang-rugby']);
  for (const locale of Object.keys(languages)) for (const page of brandPages(brand)) {
    const html = renderPage(brand, locale, page);
    const at = locale + '/' + page;
    if (!allowed.has(page)) assert.doesNotMatch(html, /vietnam/i, at);
    assert.doesNotMatch(html, /website-seo-vietnam|VND|four continents|quatre continents|cuatro continentes|Currently in|Actuellement au|Actualmente en/i, at);
    for (const l of retiredLocales) assert.ok(!html.includes('/' + l + '/') && !html.includes('data-locale="' + l + '"'), at + ' links to ' + l);
    assert.doesNotMatch(pageData(brand, locale, page).description, allowed.has(page) ? /four continents/ : /vietnam/i, at);
  }
});
