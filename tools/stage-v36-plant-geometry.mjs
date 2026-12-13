// Apply native plant geometry to an isolated, exact V36 source checkout.
// No deployment; V36 postbuild transformations still require integration QA.
import {readFile,writeFile,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(process.argv[2]||'.'),here=dirname(fileURLToPath(import.meta.url));
const path=resolve(root,'3d-lab/pond-plants.js'),target=resolve(root,'3d-lab/native-pond-plant-detail.mjs');
const old=await readFile(path,'utf8');
if(createHash('sha1').update(old).digest('hex')!=='0c2387eebf23108fa17bc538914fd7f1021852c3')throw Error('Expected exact V36 pond-plants.js; no changes made');
const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Expected exactly one source anchor: '+a);return s.replace(a,b);};
let next=replace(old,"import * as T from 'three';","import * as T from 'three';\nimport {petalMesh,lilyPadMesh,plantDetailGeometry} from './native-pond-plant-detail.mjs';");
const start=next.indexOf(' const shape=new T.Shape();'),end=next.indexOf(' const padMat=',start);
if(start<0||end<=start)throw Error('Missing original pad geometry');
next=next.slice(0,start)+" const padGeo=plantDetailGeometry(T,lilyPadMesh({rings:quality==='Low'?3:5,segments:quality==='Low'?28:40}));\n"+next.slice(end);
next=replace(next,"color:0xffffff,roughness:.62,side:T.DoubleSide","color:0xffffff,roughness:.62,side:T.DoubleSide,vertexColors:true");
next=replace(next,"new T.SphereGeometry(1,10,7),flowerSites","plantDetailGeometry(T,petalMesh({lengthSteps:quality==='Low'?7:10,widthSteps:quality==='Low'?4:6})),flowerSites");
next=replace(next,"color:0xffffff,roughness:.65","color:0xffffff,roughness:.65,side:T.DoubleSide,vertexColors:true");
next=replace(next,"dummy.scale.set(size,1,size)","dummy.scale.set(size,size,size)");
if(!process.argv.includes('--apply')){console.log('Pond geometry preflight passed; no changes made.');process.exit(0);}
await writeFile(path+'.v36-original',old,{flag:'wx'});
await copyFile(resolve(here,'../3d-lab/native-pond-plant-detail.mjs'),target,1);
await writeFile(path,next);
console.log('Native pond plant geometry staged. Existing positions, stems, color palette, instance counts and animation retained.');
