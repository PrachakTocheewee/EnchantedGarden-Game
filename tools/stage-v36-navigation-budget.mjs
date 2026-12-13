// Patch exact recovered V36 sources only. Camera motion never changes the
// world-space sun shadow camera; Water2 already observes camera matrices.
import {readFileSync,writeFileSync,copyFileSync,existsSync,constants} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha1').update(b).digest('hex');
const hashes={'garden.js':'c6b32fccc7f2a28494091aa5cfc036f577cac0a4','garden-navigation.js':'c23ab416eb1a53a88cd77c0b9584aaa8d02db54c'};
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected one V36 anchor: '+a);return s.replace(a,b);}
export function patchGarden(s){
 s=once(s,'invalidate:invalidateShadows,limits:()=>30','invalidate,limits:()=>30');
 // The live loop and renderer are disposed on real navigation, not BFCache.
 s=once(s,'if(e.persisted)return;disposedEnvironment=true;','if(e.persisted)return;clearInterval(clockTimer);disposedEnvironment=true;');
 return s;
}
export function patchNavigation(s){return once(s,'camera.position.x+=x;camera.position.z+=z;controls.target.x+=x;controls.target.z+=z;invalidate();return true;','if(!x&&!z)return false;\n  camera.position.x+=x;camera.position.z+=z;controls.target.x+=x;controls.target.z+=z;invalidate();return true;');}
export function stageNavigationBudget(root,{apply=false}={}){
 const dir=resolve(root,'3d-lab'),paths=Object.fromEntries(Object.keys(hashes).map(n=>[n,resolve(dir,n)]));
 const source=Object.fromEntries(Object.entries(paths).map(([n,p])=>[n,readFileSync(p)]));
 for(const n of Object.keys(hashes))if(sha(source[n])!==hashes[n])throw Error('Not exact recovered V36: '+n);
 const patched={'garden.js':patchGarden(source['garden.js'].toString('utf8')),'garden-navigation.js':patchNavigation(source['garden-navigation.js'].toString('utf8'))};
 if(apply){
  if(Object.values(paths).some(p=>existsSync(p+'.v36-original')))throw Error('Backup exists; refusing overwrite');
  for(const p of Object.values(paths))copyFileSync(p,p+'.v36-original',constants.COPYFILE_EXCL);
  try{for(const n of Object.keys(paths))writeFileSync(paths[n],patched[n]);}catch(e){for(const p of Object.values(paths))copyFileSync(p+'.v36-original',p);throw e;}
 }
 return {applied:apply,sourceSha1:hashes,stagedSha1:Object.fromEntries(Object.entries(patched).map(([n,s])=>[n,sha(s)]))};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2])throw Error('Usage: node tools/stage-v36-navigation-budget.mjs <staging-root> [--apply]');
 console.log(JSON.stringify(stageNavigationBudget(process.argv[2],{apply:process.argv.includes('--apply')}),null,2));
}
