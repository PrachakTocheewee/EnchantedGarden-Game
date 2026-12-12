// Central sanctuary: reusable mesh buffers and depth-aware habitat anchors.
// Renderer-independent; compatible with Three.js BufferGeometry.
import {valley,pondDepth,pondRadius} from './valley-600-layout.mjs';
const tau=2*Math.PI;
function polar(p,r,a){return {x:p.x+p.rx*r*Math.cos(a),z:p.z+p.rz*r*Math.sin(a)};}
export function createPondMesh({layout=valley,rings=48,segments=128,surface=false}={}){
 if(!Number.isInteger(rings)||rings<2||!Number.isInteger(segments)||segments<8)throw new RangeError('invalid tessellation');
 const p=layout.pond,positions=[],uvs=[],indices=[];
 const add=(x,z)=>{positions.push(x,surface?p.level:p.level-pondDepth(x,z,layout),z);uvs.push((x-p.x)/p.rx*.5+.5,(z-p.z)/p.rz*.5+.5);};
 add(p.x,p.z);
 for(let r=1;r<=rings;r++)for(let j=0;j<segments;j++){const q=polar(p,r/rings,j*tau/segments);add(q.x,q.z);}
 const at=(r,j)=>1+(r-1)*segments+(j+segments)%segments;
 for(let j=0;j<segments;j++)indices.push(0,at(1,j+1),at(1,j));
 for(let r=1;r<rings;r++)for(let j=0;j<segments;j++){const a=at(r,j),b=at(r,j+1),c=at(r+1,j),d=at(r+1,j+1);indices.push(a,b,c,b,d,c);}
 return {positions:new Float32Array(positions),uvs:new Float32Array(uvs),indices:new Uint32Array(indices)};
}
export function inDragonClearance(x,z,layout=valley){
 const p=layout.pond;
 // Keep a straight, generous open-water approach to the waterfall.
 return Math.abs(x-layout.gate.x)<layout.scale.fallsWidth*.72 && z<p.z+12;
}
export function pondHabitat(x,z,layout=valley){
 const radius=pondRadius(x,z,layout),depth=pondDepth(x,z,layout);
 if(radius>1)return {zone:'land',depth:0,allowPlants:false};
 if(inDragonClearance(x,z,layout))return {zone:'clearance',depth,allowPlants:false};
 const zone=depth<.45?'margin':depth<1.8?'shallow':depth<3.5?'submerged':'open-water';
 return {zone,depth,allowPlants:zone!=='open-water'};
}
export const habitatSpecies=Object.freeze({
 margin:['iris','sedge','reed','frog','freshwater-crab'],
 shallow:['lotus','water-lily','turtle','softshell-turtle','tadpole','medaka'],
 submerged:['vallisneria','potamogeton','myriophyllum','freshwater-shrimp','snail','medaka'],
 'open-water':['koi','medaka'],clearance:[],land:[]
});
export function pondHabitatAnchors({count=220,seed=20261212,layout=valley}={}){
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const p=layout.pond,out=[];
 for(let i=0;i<count;i++){
 const a=(i+rand())/count*tau,r=.68+.31*rand(),q=polar(p,r,a),h=pondHabitat(q.x,q.z,layout);
 if(!h.allowPlants)continue;
 const choices=habitatSpecies[h.zone];
 const species=choices[Math.floor(rand()*choices.length)];
 out.push({id:'pond-'+i,species,zone:h.zone,x:q.x,z:q.z,bedY:p.level-h.depth,depth:h.depth,rotation:rand()*tau});
 }
 return out;
}
export function koiStartAnchors(layout=valley){
 const p=layout.pond,out=[];
 for(let i=0;i<12;i++){
 const q=polar(p,.37+(i%2)*.16,(i+.5)*tau/12);
 const depth=pondDepth(q.x,q.z,layout),y=p.level-Math.min(depth-.35,.55+(i%4)*.28);
 out.push({id:i,x:q.x,z:q.z,y,heading:(i+.5)*tau/12+Math.PI/2});
 }
 return out;
}
