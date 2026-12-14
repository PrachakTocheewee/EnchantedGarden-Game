// Build a single isolated candidate from exact V36 inputs. No deploy.
import {cpSync,existsSync,mkdtempSync,readFileSync,renameSync,rmSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const here=dirname(fileURLToPath(import.meta.url));
const sha=b=>createHash('sha1').update(b).digest('hex');
const stages=['stage-v36-pond.mjs','stage-v36-plant-geometry.mjs','stage-v36-water-budget.mjs','stage-v36-navigation-budget.mjs','stage-v36-plant-wind.mjs','stage-v36-bank-vegetation.mjs','stage-v36-shore-stones.mjs','stage-v36-water-optics.mjs','stage-v36-basin-optics.mjs','stage-v36-bettas.mjs'];
const changed=['pond-plant-profile.js','natural-light-profile.js','pond-plants.js','native-pond-plant-detail.mjs','water-render-budget.js','realistic-water.js','garden.js','garden-navigation.js','plant-wind-three.js','natural.js','realistic-botany.js','weathered-stones.js','koi-wake.mjs','pond-basin.js','betta-habitat.mjs','betta-anatomy.mjs','betta-materials.mjs','valley-600-layout.mjs','central-pond-geometry.mjs','native-betta-habitat.mjs','native-betta-renderer.mjs'];
const nested=(a,b)=>a===b||b.startsWith(a+sep);
function run(args){const r=spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:4*1024*1024});if(r.error||r.status!==0)throw Error((r.error?.message||'Node exited '+r.status)+'\n'+r.stdout+'\n'+r.stderr);return r.stdout;}
export function stageCombined(source,destination,{manifest,allowIncomplete=false}={}){
 source=resolve(source);destination=resolve(destination);
 if(nested(source,destination)||nested(destination,source))throw Error('Source and destination must be separate trees');
 if(existsSync(destination))throw Error('Destination already exists');
 const files=manifest?.files;
 if(!Array.isArray(files)||!files.length)throw Error('V36 manifest required');
 const canonical=manifest.deploymentId==='dpl_2XrRgxn2dbfNaQ8cPuVfh8DHmdY8'&&files.length===142;
 const verified=[],missing=[];
 for(const {path,sha1} of files){const src=resolve(source,path);if(!nested(source,src)||src===source||!(/^[0-9a-f]{40}$/.test(sha1)))throw Error('Invalid manifest entry: '+path);if(!existsSync(src)||sha(readFileSync(src))!==sha1)missing.push(path);else verified.push({path,sha1});}
 if((!canonical||missing.length)&&!allowIncomplete)throw Error('Exact source incomplete: '+(!canonical?'noncanonical manifest; ':'')+missing.join(', '));
 mkdirSync(dirname(destination),{recursive:true});const tmp=mkdtempSync(resolve(dirname(destination),'.v36-stage-'));
 try{
  for(const {path} of verified){const dest=resolve(tmp,path);mkdirSync(dirname(dest),{recursive:true});cpSync(resolve(source,path),dest,{errorOnExist:true,force:false});}
  const results=[];
  for(const name of stages)results.push({name,output:run([resolve(here,name),tmp,'--apply'])});
  const outputs=changed.map(name=>{const path='3d-lab/'+name,p=resolve(tmp,path);run(['--check',p]);return {path,sha1:sha(readFileSync(p))};});
  const report={sourceFiles:files.length,verified:verified.length,missing,completeSource:canonical&&missing.length===0,canonicalManifest:canonical,stages:results,outputs,syntaxPassed:outputs.length,buildRun:false,renderRun:false,deploy:false};
  writeFileSync(resolve(tmp,'staging-report.json'),JSON.stringify(report,null,2));
  if(existsSync(destination))throw Error('Destination appeared during staging');
  renameSync(tmp,destination);return report;
 }catch(e){rmSync(tmp,{recursive:true,force:true});throw e;}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv[2]||!process.argv[3])throw Error('Usage: node tools/stage-v36-combined.mjs <exact-source> <new-destination> [--allow-incomplete]');
 const manifest=JSON.parse(readFileSync(resolve(here,'../docs/v36-source-manifest.json'),'utf8'));
 console.log(JSON.stringify(stageCombined(process.argv[2],process.argv[3],{manifest,allowIncomplete:process.argv.includes('--allow-incomplete')}),null,2));
}
