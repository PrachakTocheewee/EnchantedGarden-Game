import {nativeBettaAnchors,nativeBettaPose} from './native-betta-habitat.mjs';
import {bettaAnatomy,smoothBettaSeam} from './betta-anatomy.mjs';
import {markAnimal,reactionPulse} from './animal-reaction.js';
// Single mesh per fish, shared material and clock; no per-frame mesh uploads.
function geometry(T,profile,phase){
 const a=bettaAnatomy(profile),pos=[],colors=[],wave=[],indices=[],color=new T.Color();
 function append(data,hex,kind){const offset=pos.length/3; color.setHex(hex);for(let i=0;i<data.positions.length;i+=3){const x=data.positions[i],y=data.positions[i+1],z=data.positions[i+2],u=data.uvs[i/3*2],v=data.uvs[i/3*2+1];pos.push(x,y,z);const tint=kind===1?.8+.2*v:kind===0?.9+.1*Math.cos(u*6.283):1;colors.push(color.r*tint,color.g*tint,color.b*tint);wave.push(Math.max(0,Math.min(1.8,.5-x/profile.bodyLength)),kind===1?v:0,phase,profile.bodyLength);}for(const i of data.indices)indices.push(i+offset);}
 append(a.body,profile.body,0);for(const f of Object.values(a.fins))append(f,profile.fin,1);
 const eye=new T.SphereGeometry(1,8,6);try{for(const e of a.eyes){const positions=Float32Array.from(eye.attributes.position.array,(v,i)=>v*e.radius+e.position[i%3]);append({positions,uvs:eye.attributes.uv.array,indices:eye.index.array},0x101217,2);}}finally{eye.dispose();}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('aBettaWave',new T.Float32BufferAttribute(wave,4));g.setIndex(indices);g.computeVertexNormals();smoothBettaSeam(g.attributes.normal.array,a.body.seam);g.computeBoundingSphere();g.boundingSphere.radius+=.02;return g;
}
export function buildNativeBettas(T,parent,p){
 const anchors=nativeBettaAnchors(p),group=new T.Group(),clock={value:0},fish=[];group.name='Native betta sheltered habitats';
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48,metalness:.05});
 material.onBeforeCompile=shader=>{shader.uniforms.uBettaTime=clock;shader.vertexShader='attribute vec4 aBettaWave;uniform float uBettaTime;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat t=aBettaWave.x,v=aBettaWave.y,ph=aBettaWave.z,L=aBettaWave.w;transformed.z+=L*(.065*pow(t,1.6)*sin(6.283*(2.1*uBettaTime-.72*t)+ph)+.041*v*v*sin(6.283*(2.7*uBettaTime-.85*v)+ph));');};material.customProgramCacheKey=()=> 'native-betta-wave-v1';
 let disposed=false;function dispose(){if(disposed)return;disposed=true;parent.remove(group);for(const f of fish)f.mesh.geometry.dispose();material.dispose();}
 try{for(const a of anchors){const mesh=new T.Mesh(geometry(T,a.profile,a.phase),material);mesh.name=a.profile.name;markAnimal(mesh,'betta',a.profile.name+' · '+a.profile.sex);group.add(mesh);fish.push({a,mesh,pose:{}});}parent.add(group);}catch(e){dispose();throw e;}
 function update(t){if(disposed)return;clock.value=t;for(const f of fish){const pulse=reactionPulse(f.mesh,t),q=nativeBettaPose(f.a,t+.3*pulse,f.pose);f.mesh.position.set(q.x,q.y,q.z);f.mesh.rotation.y=q.heading;}}
 update(0);return {count:fish.length,update,dispose};
}
