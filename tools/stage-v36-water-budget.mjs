// Explicit staging only: never modifies the original archive or deployment.
import {readFileSync,writeFileSync,copyFileSync,existsSync,constants} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {patchKoiSwim} from './v36-koi-swim-patch.mjs';
import {patchCascadeRenderer} from './v36-cascade-patch.mjs';
import {patchCaustics} from './stage-v36-water-optics.mjs';
import {patchKoiShadows} from './stage-v36-basin-optics.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const hashes={'water-render-budget.js':'30e0645d069a6d3a9cb59d2133b00977bd9e668a','realistic-water.js':'a1d6f37eba7f73c8a51dc4f9b6199d5f7f5a2b22'};
const sha=b=>createHash('sha1').update(b).digest('hex');
export function stageWaterBudget(root,{apply=false}={}){
 const dir=resolve(root,'3d-lab'),paths=Object.fromEntries(Object.keys(hashes).map(n=>[n,resolve(dir,n)]));
 const source=Object.fromEntries(Object.entries(paths).map(([n,p])=>[n,readFileSync(p)]));
 for(const n of Object.keys(hashes))if(sha(source[n])!==hashes[n])throw Error('Not the verified V36 source: '+n);
 const old=source['realistic-water.js'].toString('utf8');
 const anchor='captureBudget.consume(camera.projectionMatrix.elements,camera.matrixWorld.elements,forceCapture)';
 if(old.split(anchor).length!==2)throw Error('Expected exactly one Water2 capture anchor');
 // Existing forceCapture is set to dragonActive by update(). Preserve the
 // flag but pass it as morph state, with explicit invalidation still honored.
 const next=patchKoiShadows(patchCaustics(patchCascadeRenderer(patchKoiSwim(old.replace(anchor,'captureBudget.consume(camera.projectionMatrix.elements,camera.matrixWorld.elements,false,forceCapture)')))));
 const budget=readFileSync(resolve(here,'../patches/v36/water-render-budget.js'));
 const backups=Object.values(paths).map(p=>p+'.v36-original');
 if(apply){
  if(backups.some(existsSync))throw Error('Staging backup already exists; do not overwrite');
  for(const p of Object.values(paths))copyFileSync(p,p+'.v36-original',constants.COPYFILE_EXCL);
  try{writeFileSync(paths['water-render-budget.js'],budget);writeFileSync(paths['realistic-water.js'],next);}
  catch(error){for(const p of Object.values(paths))copyFileSync(p+'.v36-original',p);throw error;}
 }
 return {applied:apply,files:Object.keys(paths),sourceSha1:hashes,stagedSha1:{'water-render-budget.js':sha(budget),'realistic-water.js':sha(next)}};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2])throw Error('Usage: node tools/stage-v36-water-budget.mjs <staging-root> [--apply]');
 console.log(JSON.stringify(stageWaterBudget(process.argv[2],{apply:process.argv.includes('--apply')}),null,2));
}
