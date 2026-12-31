// Browser URL for an unbundled file in public/premium, versioned by its content: a changed file gets a new URL,
// so a cached copy is never paired with newer HTML. Reads the file, so call it at build time only.
import fs from 'node:fs';import {createHash} from 'node:crypto';
export const contentVersion=text=>createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex').slice(0,12);
export const assetUrl=(name,read=n=>fs.readFileSync(new URL('../public/premium/'+n,import.meta.url),'utf8'))=>'/premium/'+name+'?v='+contentVersion(read(name));
