import {readFile,writeFile} from 'node:fs/promises';
const u=p=>new URL('../dist/'+p,import.meta.url);
let t=await readFile(u('tree-detail.mjs'),'utf8');
if(!t.includes(' }else{\n  // Blade'))throw Error('Unexpected tree baseline');
await writeFile(u('tree-detail.mjs'),t.replace(' }else{\n  // Blade',' }else{\n   // Blade'));
let html=await readFile(u('index.html'),'utf8');html=html.replace('width=device-width,initial-scale=1"','width=device-width,initial-scale=1,viewport-fit=cover"');
await writeFile(u('index.html'),html);
