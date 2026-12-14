import {readFileSync,writeFileSync,existsSync,copyFileSync,constants} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha1').update(b).digest('hex');
const hashes={'natural.js':'ac9d1d8752408966cb3d6cfa8df7d0aca993b649','realistic-botany.js':'36150a3adf0d3e4aa49e8408d8d3aa2d5ab90c13'};
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected unique V36 anchor: '+a);return s.replace(a,b);}
export function patchMeadow(s){
 s=once(s,"import {pondBedY} from './forest-water-profile.js';","import {pondBedY,inHeadwater} from './forest-water-profile.js';");
 s=once(s,'blades.push({p:[x+(rnd()-.5)*.23,gardenSurfaceHeight(x,z,p)-.015,z+(rnd()-.5)*.23],s:[bladeHeight*(.55+.4*rnd()),bladeHeight,bladeHeight],r:[(rnd()-.5)*.8,rnd()*6.28,0],c:grassColors[Math.max(0,colorIndex)]});','const bx=x+(rnd()-.5)*.23,bz=z+(rnd()-.5)*.23;const blade={p:[bx,gardenSurfaceHeight(bx,bz,p)-.015,bz],s:[bladeHeight*(.55+.4*rnd()),bladeHeight,bladeHeight],r:[(rnd()-.5)*.8,rnd()*6.28,0],c:grassColors[Math.max(0,colorIndex)]};if(isLand(bx,bz,p,.24)&&!inHeadwater(bx,bz,p,.15)&&!excludePath(bx,bz))blades.push(blade);');
 // Filter complete flower groups only after generation to preserve seeded draws.
 return once(s,'const gm=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:.88});','for(const list of [stems,petals,centers,lav]){let n=0;for(const item of list){const [x,,z]=item.anchor;if(isLand(x,z,p,.24)&&!inHeadwater(x,z,p,.15)&&!excludePath(x,z))list[n++]=item;}list.length=n;}const gm=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:.88});');
}
export function patchBorders(s){
 // Reject entire plant groups by anchor. Tile placement already avoids water.
 s=once(s,'const plant=(x,z,type)=>{if(!land(x,z)||','const plant=(x,z,type)=>{if(!land(x,z)||inHeadwater(x,z,p,.24)||');
 s=once(s,'if(!land(x,z)||routeDistance(x,z,routes)<1.05)continue;','if(!land(x,z)||inHeadwater(x,z,p,.35)||routeDistance(x,z,routes)<1.05)continue;');
 s=once(s,'if(!land(x,z)||routeDistance(x,z,routes)<1.5||','if(!land(x,z)||inHeadwater(x,z,p,.55)||routeDistance(x,z,routes)<1.5||');
 s=once(s,'batch(group,mossGeo,mossMat,moss);if(mossShoots.length)batch(group,blade,mossMat,mossShoots);','const dry=o=>land(o.p[0],o.p[2])&&!inHeadwater(o.p[0],o.p[2],p,.12);batch(group,mossGeo,mossMat,moss.filter(dry));if(mossShoots.length)batch(group,blade,mossMat,mossShoots.filter(dry));');
 return s;
}
export function stageBanks(root,{apply=false}={}){
 const dir=resolve(root,'3d-lab'),old={},next={},paths={};for(const [n,h] of Object.entries(hashes)){const p=paths[n]=resolve(dir,n);old[n]=readFileSync(p);if(sha(old[n])!==h)throw Error('Not exact V36: '+n);}
 next['natural.js']=patchMeadow(old['natural.js'].toString());next['realistic-botany.js']=patchBorders(old['realistic-botany.js'].toString());
 if(apply){if(Object.values(paths).some(p=>existsSync(p+'.v36-original')))throw Error('Backup exists');for(const p of Object.values(paths))copyFileSync(p,p+'.v36-original',constants.COPYFILE_EXCL);try{for(const n of Object.keys(paths))writeFileSync(paths[n],next[n]);}catch(e){for(const p of Object.values(paths))copyFileSync(p+'.v36-original',p);throw e;}}
 return {applied:apply,original:hashes,staged:Object.fromEntries(Object.entries(next).map(([n,s])=>[n,sha(s)]))};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){if(!process.argv[2])throw Error('Supply V36 staging root');console.log(JSON.stringify(stageBanks(process.argv[2],{apply:process.argv.includes('--apply')}),null,2));}
