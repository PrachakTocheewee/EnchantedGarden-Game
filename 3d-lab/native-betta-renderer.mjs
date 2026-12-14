import {nativeBettaPose,nativeBettaProfiles} from './native-betta-habitat.mjs';
import {bettaAnatomy,smoothBettaSeam} from './betta-anatomy.mjs';
import {fishTexturePixels} from './betta-materials.mjs';
import {markAnimal,reactionPulse} from './animal-reaction.js';
function atlasTextures(T,profile,size){
 const body=fishTexturePixels(profile,'skin',size),fin=fishTexturePixels(profile,'fin',size),textures=[];
 const make=(field,colorSpace)=>{
  const bytes=new Uint8Array(size*size*2*4);bytes.set(body[field],0);bytes.set(fin[field],size*size*4);
  const t=new T.DataTexture(bytes,size,size*2,T.RGBAFormat);t.colorSpace=colorSpace;t.wrapS=T.ClampToEdgeWrapping;t.wrapT=T.ClampToEdgeWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;textures.push(t);return t;
 };
 return {map:make('color',T.SRGBColorSpace),bumpMap:make('bump',T.NoColorSpace),roughnessMap:make('rough',T.NoColorSpace),textures};
}
function geometry(T,profile,phase){
 const a=bettaAnatomy(profile),pos=[],uv=[],colors=[],wave=[],indices=[],color=new T.Color();
 function append(data,hex,kind){
  const offset=pos.length/3;color.setHex(hex);
  for(let i=0;i<data.positions.length;i+=3){
   const x=data.positions[i],y=data.positions[i+1],z=data.positions[i+2],u=data.uvs[i/3*2],v=data.uvs[i/3*2+1];
   pos.push(x,y,z);const tint=kind===1?.8+.2*v:kind===0?.9+.1*Math.cos(u*6.283):1;
   colors.push(color.r*tint,color.g*tint,color.b*tint);
   const atlasV=kind===0?v*.5:kind===1?.5+v*.5:0;
   uv.push(u,atlasV);wave.push(Math.max(0,Math.min(1.8,.5-x/profile.bodyLength)),kind===1?v:0,phase,profile.bodyLength);
  }
  for(const i of data.indices)indices.push(i+offset);
 }
 append(a.body,profile.body,0);for(const f of Object.values(a.fins))append(f,profile.fin,1);
 const eye=new T.SphereGeometry(1,8,6);
 try{for(const e of a.eyes){const positions=Float32Array.from(eye.attributes.position.array,(v,i)=>v*e.radius+e.position[i%3]);append({positions,uvs:eye.attributes.uv.array,indices:eye.index.array},0x101217,2);}}
 finally{eye.dispose();}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('aBettaWave',new T.Float32BufferAttribute(wave,4));g.setIndex(indices);g.computeVertexNormals();smoothBettaSeam(g.attributes.normal.array,a.body.seam);g.computeBoundingSphere();g.boundingSphere.radius+=.02;return g;
}
export function buildNativeBettas(T,parent,anchors,{quality='Medium',textureSize=quality==='High'?128:quality==='Low'?64:96,onSelect=null}={}){
 if(!Array.isArray(anchors)||anchors.length!==nativeBettaProfiles.length)throw new Error('Exactly 16 validated V36 betta anchors are required');
 const group=new T.Group(),clock={value:0},fish=[];group.name='V36 native betta habitats';
 let disposed=false;
 function dispose(){
  if(disposed)return;disposed=true;parent.remove(group);
  for(const f of fish){f.mesh.geometry.dispose();f.material.dispose();for(const t of f.textures)t.dispose();}
 }
 try{
  for(let i=0;i<anchors.length;i++){
   const anchor=anchors[i],profile=anchor.profile??nativeBettaProfiles[i],maps=atlasTextures(T,profile,textureSize);let material,mesh;
   try{
    material=new T.MeshStandardMaterial({map:maps.map,bumpMap:maps.bumpMap,roughnessMap:maps.roughnessMap,vertexColors:true,side:T.DoubleSide,roughness:.82,metalness:.035,bumpScale:profile.bodyLength*.002});
    material.onBeforeCompile=shader=>{
     shader.uniforms.uBettaTime=clock;
     shader.vertexShader='attribute vec4 aBettaWave;uniform float uBettaTime;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat t=aBettaWave.x,v=aBettaWave.y,ph=aBettaWave.z,L=aBettaWave.w;transformed.z+=L*(.065*pow(t,1.6)*sin(6.283*(2.1*uBettaTime-.72*t)+ph)+.041*v*v*sin(6.283*(2.7*uBettaTime-.85*v)+ph));');
    };
    material.customProgramCacheKey=()=> 'native-betta-wave-v2';
    mesh=new T.Mesh(geometry(T,profile,i*1.618),material);mesh.name=profile.name;mesh.castShadow=quality!=='Low';mesh.receiveShadow=quality!=='Low';
    mesh.userData={kind:'betta',species:'Betta splendens',profileId:profile.id,sex:profile.sex,onSelect:()=>onSelect?.(profile,anchor)};markAnimal(mesh,'betta',profile.name+' · '+profile.sex);
    group.add(mesh);fish.push({anchor,mesh,material,textures:maps.textures,pose:{}});
   }catch(e){material?.dispose();for(const t of maps.textures)t.dispose();throw e;}
  }
  parent.add(group);
 }catch(e){dispose();throw e;}
 function update(seconds){
  if(disposed)return;clock.value=seconds;
  for(const f of fish){const pulse=reactionPulse(f.mesh,seconds),p=nativeBettaPose(f.anchor,seconds+pulse*1.8,f.pose);f.mesh.position.set(p.x,p.y+pulse*.03,p.z);f.mesh.rotation.y=p.heading+pulse*.22;}
 }
 update(0);return {count:fish.length,group,update,dispose};
}
