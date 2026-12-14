// Stage only the exact recovered native V36 wind adapter; never deploy.
import {readFileSync,writeFileSync,copyFileSync,constants,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {patchPlantWind} from './v36-plant-wind-patch.mjs';
const sha=b=>createHash('sha1').update(b).digest('hex');
export function stagePlantWind(root,{apply=false}={}){
 const path=resolve(root,'3d-lab/plant-wind-three.js'),old=readFileSync(path),original='7692713dd626b9334087160b4369874a0b852878';
 if(sha(old)!==original)throw Error('Expected exact V36 wind adapter');
 const next=patchPlantWind(old.toString('utf8')),backup=path+'.v36-original';
 if(apply){if(existsSync(backup))throw Error('Backup exists');copyFileSync(path,backup,constants.COPYFILE_EXCL);try{writeFileSync(path,next)}catch(e){copyFileSync(backup,path);throw e;}}
 return {applied:apply,original,stagedSha1:sha(next)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2])throw Error('Usage: node tools/stage-v36-plant-wind.mjs <staging-root> [--apply]');
 console.log(JSON.stringify(stagePlantWind(process.argv[2],{apply:process.argv.includes('--apply')}),null,2));
}
