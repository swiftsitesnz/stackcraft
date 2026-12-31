import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {brandPages, languages} from '../premium/render.mjs';
import {retiredLocales} from '../premium/languages.mjs';

const {redirects} = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
// The two source shapes used in vercel.json: /:locale(a|b) and /:locale(a|b)/:path(.*). Anything else fails here on purpose.
const compiled = redirects.map(r => {
  const m = /^\/:locale\(([^)]+)\)(\/:path\(\.\*\))?$/.exec(r.source);
  assert.ok(m, 'unexpected redirect source ' + r.source);
  return {...r, locales: m[1].split('|'), re: new RegExp('^/(' + m[1] + ')' + (m[2] ? '/(.*)' : '') + '$')};
});
const follow = path => { for (const r of compiled) { const m = r.re.exec(path); if (m) return r.destination.replace(':path', m[2] ?? ''); } return null; };
const live = new Set(Object.keys(languages).flatMap(l => brandPages('stack').map(p => l === 'en' ? '/' + p : '/' + l + '/' + p)));

test('withdrawn languages redirect every published path to its English page in one permanent hop', () => {
  for (const r of compiled) { assert.equal(r.permanent, true); assert.deepEqual(r.locales, retiredLocales); }
  for (const l of retiredLocales) {
    assert.equal(follow('/' + l), '/');
    for (const page of brandPages('stack')) {
      const to = follow('/' + l + '/' + page);
      assert.equal(to, '/' + page);
      assert.ok(live.has(to), to);
      assert.equal(follow(to), null, to + ' redirects again');
    }
  }
});
test('published pages are never redirected', () => { for (const path of live) assert.equal(follow(path), null, path); });
