// Offline-only patch preflight. Usage: node tools/stage-v36-pond.mjs /path/to/intact-v36/src [--apply]
// The input is an isolated source checkout, never a live deployment.
import {createHash} from 'node:crypto';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
const source=process.argv[2];
if(!source||source.startsWith('--'))throw new Error('Supply the intact V36 source folder (the folder containing 3d-lab and package.json).');
const root=resolve(source),apply=process.argv.includes('--apply');
const sha=b=>createHash('sha1').update(b).digest('hex');
const originals={
 '3d-lab/garden.js':'c6b32fccc7f2a28494091aa5cfc036f577cac0a4',
 '3d-lab/realistic-water.js':'a1d6f37eba7f73c8a51dc4f9b6199d5f7f5a2b22',
 '3d-lab/forest-water-profile.js':'470db3d4a4cca1592a715a54ee5c7b6628f83c6b',
 '3d-lab/pond-plants.js':'0c2387eebf23108fa17bc538914fd7f1021852c3',
 '3d-lab/pond-basin.js':'b2d2a009e6687ce94a5bdc291bef9618cd8469f3',
 'package.json':'36a6d9fbbaff051192233dda39c0f84b0b647788',
 '3d-lab/pond-plant-profile.js':'ede732b67a5f2e924cd50931fce9b503818634cf',
 '3d-lab/natural-light-profile.js':'43f85f462d5634d14569a738d6339face07d3613'
};
const patches=['pond-plant-profile.js','natural-light-profile.js'];
const replacements=new Map();
for(const name of patches)replacements.set('3d-lab/'+name,await readFile(resolve(here,'../patches/v36',name)));
const failures=[],pending=[];
for(const [path,expected] of Object.entries(originals)){
 try{
  const file=resolve(root,path),st=await stat(file);
  if(!st.isFile())throw new Error('not a file');
  const actual=sha(await readFile(file)),replacement=replacements.get(path);
  if(actual===expected){if(replacement)pending.push([path,replacement]);console.log('BASELINE OK',path);}
  else if(replacement&&actual===sha(replacement))console.log('ALREADY PATCHED',path);
  else failures.push(path+': unexpected SHA1 '+actual);
 }catch(e){failures.push(path+': '+e.message);}
}
if(failures.length){console.error(failures.join('\n'));throw new Error('Preflight failed. No files modified. Do not use older backups as V36.');}
if(apply){
 for(const [path,data] of pending){const dest=resolve(root,path);await writeFile(dest+'.v36-original',await readFile(dest),{flag:'wx'});await writeFile(dest,data);console.log('STAGED',path);}
}else console.log('Dry run only. '+pending.length+' patch(es) ready.');
console.log('Next: run project build, test renderer and capture day/night visual comparison. No deployment performed.');
