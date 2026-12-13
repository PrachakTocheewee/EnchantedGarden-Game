import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const u=new URL('./forest-v35.mjs',import.meta.url);let s=await readFile(u,'utf8');
const a=s.indexOf("await edit('realistic-botany.js',["),b=s.indexOf("await edit('pond-plant-profile.js',[",a);
assert.ok(a>=0&&b>a,'V35 repair target not found');
s=s.slice(0,a)+`await edit('realistic-botany.js',[
 ["perTip=sakura?(quality==='Low'?14:quality==='Medium'?34:54):(quality==='Low'?18:quality==='Medium'?48:72)","perTip=sakura?(quality==='Low'?17:quality==='Medium'?42:66):(quality==='Low'?21:quality==='Medium'?58:88)"],
 ["Math.ceil(ordered.length/2):Math.ceil(ordered.length/4)","Math.ceil(ordered.length*.62):Math.ceil(ordered.length*.32)"]
]);
`+s.slice(b);
await writeFile(u,s);
console.log('V35 repair: correct conditional density for sakura and other feature trees.');
