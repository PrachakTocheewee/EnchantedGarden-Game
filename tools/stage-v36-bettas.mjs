// Adds bettas after verified navigation patch; no changes to old fauna.
import {readFileSync,writeFileSync,copyFileSync,existsSync,rmSync,constants} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {patchGarden} from './stage-v36-navigation-budget.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const sha=b=>createHash('sha1').update(b).digest('hex');
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected unique native garden anchor: '+a);return s.replace(a,b);}
export function patchNativeBetta(s){
 s=once(s,"import {buildCascade,buildKoiSchool,buildPondSurface} from './realistic-water.js';","import {buildCascade,buildKoiSchool,buildPondSurface} from './realistic-water.js';\nimport {buildNativeBettas} from './native-betta-renderer.mjs';");
 s=once(s,'let aquaticPlants=null,forestEcology=null;','let aquaticPlants=null,forestEcology=null,nativeBettas=null;');
 s=once(s,'function dispose(){if(!world)return;aquaticPlants=null;','function dispose(){if(!world)return;nativeBettas?.dispose();nativeBettas=null;aquaticPlants=null;');
 s=once(s,'if(real){wildlife=buildWoodlandLife(world,p,quality);','view.dataset.bettaCount="0";if(real){try{nativeBettas=buildNativeBettas(T,world,p);view.dataset.bettaCount=String(nativeBettas.count)}catch(e){console.warn("Betta habitat fallback",e);}wildlife=buildWoodlandLife(world,p,quality);');
 return once(s,'function updateMotion(){setGardenWindTime(elapsed);','function updateMotion(){nativeBettas?.update(elapsed);setGardenWindTime(elapsed);');
}
export function stageBettas(root,{apply=false}={}){
 const dir=resolve(root,'3d-lab'),path=resolve(dir,'garden.js'),old=readFileSync(path,'utf8'),original=readFileSync(path+'.v36-original','utf8');
 if(sha(original)!=='c6b32fccc7f2a28494091aa5cfc036f577cac0a4'||old!==patchGarden(original))throw Error('Expected exact V36 with navigation patch only');
 const next=patchNativeBetta(old),names=['native-betta-habitat.mjs','native-betta-renderer.mjs','betta-anatomy.mjs'];
 const sources=names.map(n=>resolve(here,'../3d-lab',n)),targets=names.map(n=>resolve(dir,n)),backup=path+'.pre-betta';
 for(const p of sources)readFileSync(p);
 if(targets.some(existsSync)||existsSync(backup))throw Error('Betta output already exists');
 if(apply){const copied=[];copyFileSync(path,backup,constants.COPYFILE_EXCL);try{for(let i=0;i<targets.length;i++){copyFileSync(sources[i],targets[i],constants.COPYFILE_EXCL);copied.push(targets[i]);}writeFileSync(path,next);}catch(e){for(const p of copied)rmSync(p,{force:true});copyFileSync(backup,path);rmSync(backup);throw e;}}
 return {applied:apply,stagedSha1:sha(next),modules:names};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){if(!process.argv[2])throw Error('Supply V36 staging root');console.log(JSON.stringify(stageBettas(process.argv[2],{apply:process.argv.includes('--apply')}),null,2));}
