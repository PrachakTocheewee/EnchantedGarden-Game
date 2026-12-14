// Exact V36 basin shading and koi body shadow integration. No deploy.
import {readFileSync,writeFileSync,copyFileSync,existsSync,constants} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha1').update(b).digest('hex');
const original='b2d2a009e6687ce94a5bdc291bef9618cd8469f3';
// Restrained artistic attenuation of the basin's existing vertex tint.
// Not a volumetric scattering model; no additional shader or render pass.
export function basinDepthTint(depth){
 const d=Math.max(0,Math.min(3,Number.isFinite(depth)?depth:0));
 return [.98*Math.exp(-.30*d),Math.exp(-.25*d),.95*Math.exp(-.22*d)];
}
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected unique V36 anchor: '+a);return s.replace(a,b);}
export function patchBasinOptics(s){
 s=once(s,'export function pondBasinGeometry(p,quality,offset=0){',basinDepthTint.toString()+'\nexport function pondBasinGeometry(p,quality,offset=0){');
 s=once(s,'colors=[.47,.49,.45],indices=[];','colors=basinDepthTint(pondDepth(p[0],p[1],p)),indices=[];');
 s=once(s,'d=pondDepth(x,z,p),c=Math.exp(-.25*d);','d=pondDepth(x,z,p);');
 return once(s,'colors.push(c*.98,c,c*.95);','colors.push(...basinDepthTint(d));');
}
export function patchKoiShadows(s){
 s=once(s,'body.frustumCulled=false;g.add(body);',"body.frustumCulled=false;body.castShadow=quality!=='Low';g.add(body);");
 s=once(s,'const {g,geo,rest,tail,fins,attachments,features,appendages,phase,radiusX,radiusZ}=fish[i]', 'const {g,body,geo,rest,tail,fins,attachments,features,appendages,phase,radiusX,radiusZ}=fish[i]');
 s=once(s,'g.scale.setScalar(1);\n   if(pose){',"g.scale.setScalar(1);\n   body.castShadow=quality!=='Low'&&!pose;\n   if(pose){");
 return once(s,'if(o===source.body)copy.geometry=replacementGeometry;',"if(o===source.body){copy.geometry=replacementGeometry;copy.castShadow=quality!=='Low';}");
}
export function stageBasinOptics(root,{apply=false}={}){
 const p=resolve(root,'3d-lab/pond-basin.js'),old=readFileSync(p);
 if(sha(old)!==original)throw Error('Not exact V36 pond basin');
 const next=patchBasinOptics(old.toString('utf8')),backup=p+'.v36-original';
 if(apply){if(existsSync(backup))throw Error('Backup exists');copyFileSync(p,backup,constants.COPYFILE_EXCL);try{writeFileSync(p,next)}catch(e){copyFileSync(backup,p);throw e;}}
 return {applied:apply,sourceSha1:original,stagedSha1:sha(next)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){if(!process.argv[2])throw Error('Supply V36 staging root');console.log(JSON.stringify(stageBasinOptics(process.argv[2],{apply:process.argv.includes('--apply')}),null,2));}
