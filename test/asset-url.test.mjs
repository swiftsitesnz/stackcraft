import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {assetUrl,contentVersion} from '../premium/asset-url.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
test('an asset URL changes with the file content, not with line endings',()=>{
  const url=text=>assetUrl('site.js',()=>text);
  assert.match(url('a'),/^\/premium\/site\.js\?v=[0-9a-f]{12}$/);
  assert.notEqual(url('a\n'),url('b\n'));assert.equal(url('a\n'),url('a\r\n'));
  assert.equal(assetUrl('site.js'),'/premium/site.js?v='+contentVersion(fs.readFileSync(path.join(root,'public/premium/site.js'),'utf8')));
});
test('built pages reference only versioned scripts and styles',()=>{
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'premium-static-'));
  try{
    execFileSync(process.execPath,['scripts/build-static.mjs','stack',out],{cwd:root});
    for(const file of ['index.html','de/contact.html','404.html']){
      const html=fs.readFileSync(path.join(out,file),'utf8');
      const urls=[...html.matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)].map(m=>m[1]).filter(u=>!u.includes('/analytics-'));
      assert.equal(urls.length,8,file);for(const u of urls)assert.equal(u,assetUrl(u.slice('/premium/'.length).split('?')[0]));
    }
  }finally{fs.rmSync(out,{recursive:true,force:true})}
});
