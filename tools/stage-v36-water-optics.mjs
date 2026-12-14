// Stage against the exact recovered V36 wake module. No changes to fish paths.
import {readFileSync,writeFileSync,copyFileSync,constants,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha1').update(b).digest('hex');
const original='1f8c88bb3c43230702c285e6352b3f623cb73042';
export const WAKE_CUTOFF=4;
export function wakeIntersects(dx,dz,age){
 const radius=.06+.68*age,width=.12+.07*age,lo=Math.max(0,radius-WAKE_CUTOFF*width),hi=radius+WAKE_CUTOFF*width,d2=dx*dx+dz*dz;
 return d2>=lo*lo&&d2<=hi*hi;
}
export function patchWakeOptics(s){
 const a='vec2 delta=vKoiWakeXZ-evt.xy;float r=length(delta);';
 const b=`vec2 delta=vKoiWakeXZ-evt.xy;
   float radius=.06+.68*age, band=4.*(.12+.07*age);
   float lo=max(0.,radius-band), hi=radius+band, r2=dot(delta,delta);
   if(r2<lo*lo || r2>hi*hi) continue;
   float r=sqrt(r2);`;
 if(s.split(a).length!==2)throw Error('Expected unique V36 wake shader anchor');
 return s.replace(a,b);
}
// Basin overlay ends at the shoreline; fade the additive light there so
// it cannot form a bright outline on the dry bank.
export function patchCaustics(s){
 const a='strength*(v*.7+w*.3)*exp(-.8*depth)';
 const b=a+'*smoothstep(.025,.16,depth)';
 if(s.split(a).length!==2||s.includes(b))throw Error('Expected unique V36 caustic shader anchor');
 return s.replace(a,b);
}
export function stageWaterOptics(root,{apply=false}={}){
 const path=resolve(root,'3d-lab/koi-wake.mjs'),old=readFileSync(path);
 if(sha(old)!==original)throw Error('Not exact V36 koi wake');
 const next=patchWakeOptics(old.toString('utf8')),backup=path+'.v36-original';
 if(apply){if(existsSync(backup))throw Error('Backup exists');copyFileSync(path,backup,constants.COPYFILE_EXCL);try{writeFileSync(path,next)}catch(e){copyFileSync(backup,path);throw e;}}
 return {applied:apply,sourceSha1:original,stagedSha1:sha(next)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2])throw Error('Supply V36 staging root');console.log(JSON.stringify(stageWaterOptics(process.argv[2],{apply:process.argv.includes('--apply')}),null,2));
}
