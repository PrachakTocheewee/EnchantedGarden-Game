// Attach the tested betta candidate to the exact V36 garden lifecycle.
// Run after stage-v36-navigation-budget.mjs; never edit an unknown renderer.
import {readFileSync,writeFileSync,copyFileSync,existsSync,mkdirSync,rmSync,constants} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {patchGarden} from './stage-v36-navigation-budget.mjs';
const here=dirname(fileURLToPath(import.meta.url)),lab=resolve(here,'../3d-lab');
const sha=b=>createHash('sha1').update(b).digest('hex');
const hashes={
 'garden.js':'c6b32fccc7f2a28494091aa5cfc036f577cac0a4',
 'realistic-water.js':'a1d6f37eba7f73c8a51dc4f9b6199d5f7f5a2b22',
 'forest-water-profile.js':'470db3d4a4cca1592a715a54ee5c7b6628f83c6b',
 'animal-reaction.js':'242bbc72716d14ef4579bb793fae003d62a30879'
};
const modules=['betta-habitat.mjs','betta-anatomy.mjs','betta-materials.mjs','valley-600-layout.mjs','central-pond-geometry.mjs','native-betta-habitat.mjs','native-betta-renderer.mjs'];
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected one V36 betta anchor: '+a);return s.replace(a,b);}
export function patchV36Bettas(s){
 s=once(s,"import {inHeadwater} from './forest-water-profile.js';","import {inHeadwater,WATER_LEVEL,pondDepth} from './forest-water-profile.js';");
 s=once(s,"import {buildCascade,buildKoiSchool,buildPondSurface} from './realistic-water.js';","import {buildCascade,buildKoiSchool,buildPondSurface} from './realistic-water.js';\nimport {nativeBettaAnchors} from './native-betta-habitat.mjs';\nimport {buildNativeBettas} from './native-betta-renderer.mjs';");
 s=once(s,'let aquaticPlants=null,forestEcology=null;','let aquaticPlants=null,forestEcology=null,nativeBettas=null;');
 s=once(s,'function dispose(){if(!world)return;aquaticPlants=null;','function dispose(){if(!world)return;nativeBettas?.dispose();nativeBettas=null;aquaticPlants=null;');
 s=once(s,"function build(){reviewEvidence.reset();","function build(){reviewEvidence.reset();view.dataset.bettaCount='0';");
 const add="if(real){try{const anchors=nativeBettaAnchors({pond:{x:p[0],z:p[1],rx:p[2],rz:p[3],level:WATER_LEVEL},depthAt:(x,z)=>pondDepth(x,z,p),flowAt:(x,z)=>inHeadwater(x,z,p,.55)?1:0,clearanceAt:(x,z)=>pathClear(x,z)});nativeBettas=buildNativeBettas(T,world,anchors,{quality});view.dataset.bettaCount=String(nativeBettas.count);}catch(error){view.dataset.bettaCount='0';console.warn('Betta habitat fallback',error);}wildlife=buildWoodlandLife(world,p,quality);";
 s=once(s,'if(real){wildlife=buildWoodlandLife(world,p,quality);',add);
 return once(s,'function updateMotion(){setGardenWindTime(elapsed);','function updateMotion(){nativeBettas?.update(elapsed);setGardenWindTime(elapsed);');
}
export function stageBettas(root,{apply=false}={}){
 const dir=resolve(root,'3d-lab'),garden=resolve(dir,'garden.js'),backup=resolve(dir,'garden.js.v36-original');
 if(!existsSync(backup))throw Error('Run exact V36 navigation staging first; garden.js.v36-original is missing');
 const original=readFileSync(backup),current=readFileSync(garden,'utf8');
 if(sha(original)!==hashes['garden.js']||current!==patchGarden(original.toString('utf8')))throw Error('V36 garden.js is not the verified navigation-staged source');
 if(sha(readFileSync(resolve(dir,'realistic-water.js.v36-original')))!==hashes['realistic-water.js'])throw Error('Not exact V36 original water source');
 for(const n of ['forest-water-profile.js','animal-reaction.js'])if(sha(readFileSync(resolve(dir,n)))!==hashes[n])throw Error('Not exact V36 source: '+n);
 const next=patchV36Bettas(current),staged=modules.map(n=>({name:n,source:resolve(lab,n),target:resolve(dir,n)}));
 for(const f of staged){readFileSync(f.source);if(existsSync(f.target)&&!readFileSync(f.target).equals(readFileSync(f.source)))throw Error('Conflicting V36 module: '+f.name);}
 const gardenBackup=resolve(dir,'garden.js.pre-betta'),created=[];
 if(apply){
  if(existsSync(gardenBackup))throw Error('Betta backup already exists');
  copyFileSync(garden,gardenBackup,constants.COPYFILE_EXCL);
  try{
   for(const f of staged)if(!existsSync(f.target)){copyFileSync(f.source,f.target,constants.COPYFILE_EXCL);created.push(f.target);}
   writeFileSync(garden,next);
  }catch(e){for(const p of created)rmSync(p,{force:true});copyFileSync(gardenBackup,garden);rmSync(gardenBackup,{force:true});throw e;}
 }
 return {applied:apply,sourceSha1:hashes['garden.js'],stagedSha1:sha(next),modules:modules.slice(),pondAdapter:'V36 pondDepth + inHeadwater + original gardenRoutes/pathClear'};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2])throw Error('Usage: node tools/stage-v36-bettas.mjs <exact-V36-source-root> [--apply]');
 console.log(JSON.stringify(stageBettas(process.argv[2],{apply:process.argv.includes('--apply')}),null,2));
}
