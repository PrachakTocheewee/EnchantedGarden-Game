// Small Siamese fighting fish for sheltered freshwater pockets.
// Design proposal: 16 individually coloured fish, no forced pairing/schooling.
import {valley,pondDepth} from './valley-600-layout.mjs';
import {inDragonClearance} from './central-pond-geometry.mjs';
const palettes=[
 ['Royal blue',0x2445ad,0x65b8e4,'veil'],['Crimson',0xb42539,0xf56a54,'halfmoon'],
 ['Turquoise',0x258f92,0x61d8c9,'plakat'],['Copper',0x9c6947,0xe6b789,'plakat'],
 ['Marble blue',0xe1e7ef,0x3048a0,'marble'],['Purple',0x71418b,0xcf8bd6,'veil'],
 ['Koi mosaic',0xecc9a6,0xe55c31,'marble'],['Black orchid',0x242d39,0x5178ae,'crowntail'],
 ['Pearl white',0xe6ece5,0xf7f2ef,'plakat'],['Rose',0xa24679,0xe7a4bd,'plakat'],
 ['Ocean green',0x2d6e63,0x71bba3,'plakat'],['Gold',0xc49438,0xf0d478,'plakat'],
 ['Lavender',0x9881b7,0xc5b9e4,'plakat'],['Steel blue',0x55758f,0x95bacd,'plakat'],
 ['Orange',0xd26e30,0xf2a254,'plakat'],['Red marble',0xe8d6c3,0xb53542,'marble']
];
export const bettaProfiles=Object.freeze(palettes.map(([name,body,fin,form],i)=>Object.freeze({
 id:'betta-'+(i+1),name,body,fin,form,sex:i<8?'male':'female',
 bodyLength:.045+(i%5)*.004,territoryRadius:1.4,finScale:i<8?1.5:1.0
})));
function distanceToRoute(x,z,route){
 let min=Infinity;
 for(let i=1;i<route.points.length;i++){
 const a=route.points[i-1],b=route.points[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
 min=Math.min(min,Math.hypot(x-a.x-t*dx,z-a.z-t*dz));
 }
 return min;
}
export function bettaHabitatAnchors(layout=valley){
 const p=layout.pond,out=[];
 // Sample a shallow bank shelf, away from fast water and future dragon routes.
 for(let i=0;i<160&&out.length<bettaProfiles.length;i++){
 const a=i*2.399963229728653,r=.86+(i%3)*.02;
 const x=p.x+p.rx*r*Math.cos(a),z=p.z+p.rz*r*Math.sin(a),depth=pondDepth(x,z,layout);
 if(depth<.18||depth>.95||inDragonClearance(x,z,layout))continue;
 if(layout.routes.some(route=>distanceToRoute(x,z,route)<route.width*.5+5))continue;
 if(out.some(q=>Math.hypot(x-q.x,z-q.z)<5))continue;
 const profile=bettaProfiles[out.length];
 out.push(Object.freeze({id:profile.id,x,z,y:p.level-Math.min(.15,depth*.45),depth,territoryRadius:profile.territoryRadius,habitat:'sheltered-vegetated-margin',flow:'slow'}));
 }
 return Object.freeze(out);
}
// Slow independent motion within each territory; the eventual renderer must
// use depth, obstacle avoidance and fin deformation, not scale up the fish.
export function bettaLocalPose(anchor,seconds,index=0){
 const t=seconds*.16+index*1.618;
 const r=anchor.territoryRadius*.30;
 return {x:anchor.x+r*Math.sin(t),z:anchor.z+r*.55*Math.sin(t*.73+index),y:anchor.y+.018*Math.sin(t*.9),heading:Math.atan2(.55*.73*Math.cos(t*.73+index),Math.cos(t))};
}
