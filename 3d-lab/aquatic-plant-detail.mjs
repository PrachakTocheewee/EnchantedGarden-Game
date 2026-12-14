// Sanctuary aquatic vegetation candidate: physical scale, shared geometry, depth placement.
// No replacement of V36 until renderer integration and visual approval.
import {valley,pondDepth} from './valley-600-layout.mjs';
import {pondHabitat} from './central-pond-geometry.mjs';
import {reliefNormal} from './material-relief.mjs';
const TAU=Math.PI*2;
const sat=x=>Math.max(0,Math.min(1,x));
const rng=seed=>{let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
const profiles=Object.freeze({
 lotus:{radius:.32,notch:0,palette:[.24,.39,.16]},'water-lily':{radius:.21,notch:.34,palette:[.17,.34,.13]},
 vallisneria:{height:.65,width:.012,palette:[.23,.39,.13]},potamogeton:{height:.48,width:.035,palette:[.28,.43,.16]},myriophyllum:{height:.38,width:.02,palette:[.20,.35,.10]}
});
export const aquaticKinds=Object.freeze(Object.keys(profiles));
export function aquaticLeafGeometry(kind,quality='High'){
 const p=profiles[kind];if(!p)throw new RangeError('unknown plant');
 const positions=[],uv=[],indices=[],v=(x,y,z,u,t)=>{positions.push(x,y,z);uv.push(u,t);return positions.length/3-1;};
 const low=quality==='Low';
 if(p.radius){
 const n=low?24:64,rings=low?3:6,center=v(0,.004,0,.5,.5),start=p.notch/2,end=TAU-p.notch/2,stride=n+1;
 for(let i=1;i<=rings;i++)for(let j=0;j<=n;j++){
 const r=i/rings,a=start+(end-start)*j/n,ripple=1+.022*Math.sin(a*9)+.014*Math.sin(a*17),x=r*Math.cos(a)*ripple,z=r*Math.sin(a)*ripple;
 const y=.008*r*r*Math.cos(a*5)+.012*r*r*r;v(x*p.radius,y,z*p.radius,x*.47+.5,z*.47+.5);
 }
 for(let j=0;j<n;j++)indices.push(center,1+j+1,1+j);
 for(let i=0;i<rings-1;i++)for(let j=0;j<n;j++){const a=1+i*stride+j,b=a+1,c=a+stride,d=c+1;indices.push(a,b,c,b,d,c);}
 }else{
 // Narrow curved ribbon versus alternating broad leaves versus dissected whorls.
 const n=low?7:13;
 if(kind==='vallisneria')for(let blade=0;blade<(low?4:7);blade++){
 const a=blade*2.399963,dx=Math.cos(a),dz=Math.sin(a),off=positions.length/3;
 for(let j=0;j<=n;j++){const t=j/n,h=p.height*t*(.70+.30*Math.sin(blade*1.3+2)**2),w=p.width*(.8+.2*Math.sin(t*Math.PI))*(1-t*.88),bend=.11*t*t;
 v(dx*bend-dz*w,h,dz*bend+dx*w,0,t);v(dx*bend+dz*w,h,dz*bend-dx*w,1,t);}
 for(let j=0;j<n;j++){const i=off+2*j;indices.push(i,i+1,i+2,i+1,i+3,i+2);}
 }else{
 const count=low?6:12,leaflets=kind==='myriophyllum'?(low?4:8):2;
 for(let j=0;j<count;j++)for(let k=0;k<leaflets;k++){
 const t=(j+.5)/count,a=j*2.399963+k*TAU/leaflets,dx=Math.cos(a),dz=Math.sin(a),y=t*p.height,l=p.width*(1.1+.8*Math.sin(t*Math.PI)),w=kind==='myriophyllum'?l*.13:l*.42,off=positions.length/3;
 v(0,y,0,.5,0);v(dx*l*.5-dz*w,y+l*.17,dz*l*.5+dx*w,0,.5);v(dx*l,y+l*.45,dz*l,.5,1);v(dx*l*.5+dz*w,y+l*.17,dz*l*.5-dx*w,1,.5);indices.push(off,off+1,off+2,off,off+2,off+3);
 }
 }
 }
 return {positions:new Float32Array(positions),uvs:new Float32Array(uv),indices:new Uint16Array(indices)};
}
// Layered petals use the same topology for several natural flowering stages.
export function aquaticBlossomGeometry(kind,stage='open',quality='High'){
 if(!['lotus','water-lily'].includes(kind)||!['bud','half','open'].includes(stage))throw new RangeError('invalid flower');
 const positions=[],uv=[],indices=[],layers=quality==='Low'?2:3,openness={bud:.26,half:.64,open:1}[stage],petals=kind==='lotus'?8:10;
 for(let layer=0;layer<layers;layer++)for(let k=0;k<petals;k++){
 const a=(k+layer*.45)*TAU/petals,dx=Math.cos(a),dz=Math.sin(a),off=positions.length/3,steps=quality==='Low'?4:7;
 const len=(1-.19*layer)*(kind==='lotus'?.16:.12),width=len*(kind==='lotus'?.29:.18);
 for(let j=0;j<=steps;j++){const t=j/steps,r=.012+len*t*openness,y=.015+len*(.54-.2*openness+.19*layer)*t+.024*Math.sin(t*Math.PI),w=width*Math.sin(Math.PI*t);
 for(const s of [-1,0,1]){positions.push(dx*r-dz*w*s,y+.012*s*s*Math.sin(t*Math.PI),dz*r+dx*w*s);uv.push((s+1)/2,t);}}
 for(let j=0;j<steps;j++)for(let s=0;s<2;s++){const i=off+j*3+s;indices.push(i,i+3,i+1,i+1,i+3,i+4);}
 }
 return {positions:new Float32Array(positions),uvs:new Float32Array(uv),indices:new Uint16Array(indices)};
}
export function aquaticSurface(kind,u,v){
 const p=profiles[kind];if(!p&&kind!=='petal')throw new RangeError('unknown surface');
 const x=(u-.5)*2,z=(v-.5)*2,r=Math.hypot(x,z),a=Math.atan2(z,x),bell=(n,w)=>Math.exp(-n*n/(w*w));
 const grain=.5+.5*Math.sin(u*137+v*41)*Math.cos(v*109-u*31);
 const vein=kind==='petal'?bell(x,.07)+.32*bell(Math.sin((u*5+v*.8)*Math.PI),.12):p.radius?bell(Math.sin(a*9+r*1.6),.14)*(1-sat(r*.4))+.24*bell(Math.sin(r*48+a*6),.2):bell(x,.075)+.25*bell(Math.sin((v-Math.abs(x)*.4)*Math.PI*16),.14);
 const h=sat(.40+.22*vein+.055*grain),shade=sat(.73+.22*h+.06*grain);
 return {height:h,color:(kind==='petal'?[1,.91,.94]:p.palette).map(c=>sat(c*shade)),roughness:kind==='petal'?.64:.53+.17*(1-h)};
}
export function aquaticPixels(kind,size=128){
 if(!Number.isInteger(size)||size<16||size>512)throw new RangeError('invalid map size');
 const color=new Uint8Array(size*size*4),normal=new Uint8Array(color.length),rough=new Uint8Array(color.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const u=(x+.5)/size,v=(y+.5)/size,i=(y*size+x)*4,s=aquaticSurface(kind,u,v);
 color.set([...s.color.map(c=>Math.round(c*255)),255],i);normal.set(reliefNormal((a,b)=>aquaticSurface(kind,a,b).height,u,v,.009),i);
 const q=Math.round(s.roughness*255);rough.set([q,q,q,255],i);
 }
 return {size,color,normal,rough};
}
export function aquaticSites({layout=valley,seed=20261213,quality='High'}={}){
 const p=layout.pond,out=[],count=quality==='Low'?80:quality==='Medium'?160:280;
 for(let i=0;i<count;i++){
 const r=rng(seed+i*7919),a=r()*TAU,rad=.68+.31*r(),x=p.x+p.rx*rad*Math.cos(a),z=p.z+p.rz*rad*Math.sin(a),h=pondHabitat(x,z,layout);
 if(!h.allowPlants||h.depth<.10)continue;
 const floating=h.depth>=.35&&h.depth<1.8&&r()<.63,kind=floating?(r()<.5?'lotus':'water-lily'):['vallisneria','potamogeton','myriophyllum'][Math.floor(r()*3)];
 const scale=.72+.58*r(),height=profiles[kind].height??0;
 const fit=floating?scale:Math.min(scale,(h.depth-.035)/(height||1));
 if(fit<.20)continue;
 out.push({id:'waterplant-'+i,kind,x,z,y:floating?p.level+(kind==='lotus'?.22:.018):p.level-h.depth,scale:fit,rotation:r()*TAU,stage:floating?['bud','half','open'][Math.floor(r()*3)]:null,phase:r()*TAU,depth:h.depth});
 }
 return out;
}
// Stable displacement for a later GPU plant shader; no CPU vertex rebuild.
export function aquaticSway(height,t,phase){const h=sat(height);if(h===0)return 0;return .035*h*h*Math.sin(t*1.2+phase);}
