import test from 'node:test';import assert from 'node:assert/strict';
import {nativeBettaAnchors} from '../3d-lab/native-betta-habitat.mjs';
import {buildNativeBettas} from '../3d-lab/native-betta-renderer.mjs';
import {reactAnimal,reactionPulse} from '../3d-lab/animal-reaction.js';
const pond={x:0,z:-1,rx:9.2,rz:6,level:0},radius=(x,z)=>Math.hypot(x/9.2,(z+1)/6);
const anchors=nativeBettaAnchors({pond,depthAt:(x,z)=>1.8*Math.max(0,1-radius(x,z)**2),flowAt:()=>0,clearanceAt:()=>false});
class Attr{constructor(array,itemSize){this.array=array;this.itemSize=itemSize;this.needsUpdate=false;}}
class Geometry{constructor(){this.attributes={};this.disposed=false;}setAttribute(k,v){this.attributes[k]=v;}setIndex(v){this.index={array:Uint32Array.from(v)};}computeVertexNormals(){this.attributes.normal=new Attr(new Float32Array(this.attributes.position.array.length).fill(1),3);}computeBoundingSphere(){this.boundingSphere={radius:.1};}dispose(){this.disposed=true;}}
class Color{setHex(h){this.r=(h>>16&255)/255;this.g=(h>>8&255)/255;this.b=(h&255)/255;return this;}}
class Texture{constructor(data,width,height,format){Object.assign(this,{image:{data,width,height},format,disposed:false});}dispose(){this.disposed=true;}}
class Material{constructor(options){Object.assign(this,options);this.disposed=false;}dispose(){this.disposed=true;}}
class Group{constructor(){this.children=[];}add(x){this.children.push(x);}remove(x){this.children=this.children.filter(q=>q!==x);}}
class Mesh{constructor(geometry,material){Object.assign(this,{geometry,material,userData:{},position:{set(x,y,z){this.x=x;this.y=y;this.z=z;}},rotation:{y:0}});}}
class Sphere{constructor(){this.attributes={position:new Attr(new Float32Array([-.5,0,0,.5,0,0,0,.5,0]),3),uv:new Attr(new Float32Array([0,0,1,0,.5,1]),2)};this.index={array:new Uint16Array([0,1,2])};}dispose(){this.disposed=true;}}
const T={Color,BufferGeometry:Geometry,Float32BufferAttribute:Attr,SphereGeometry:Sphere,DataTexture:Texture,MeshStandardMaterial:Material,Group,Mesh,RGBAFormat:1,SRGBColorSpace:2,NoColorSpace:0,ClampToEdgeWrapping:1,LinearFilter:2,LinearMipmapLinearFilter:3,DoubleSide:2};
test('builds one textured draw mesh per fish with body and fin atlas',()=>{
 const parent=new Group(),result=buildNativeBettas(T,parent,anchors,{quality:'High'});
 assert.equal(result.count,16);assert.equal(parent.children.length,1);assert.equal(result.group.children.length,16);
 for(const m of result.group.children){assert.ok(m.geometry.attributes.position.array.length>0);assert.ok(m.geometry.attributes.uv.array.length>0);assert.equal(m.userData.kind,'betta');assert.ok(m.castShadow&&m.receiveShadow);assert.ok(m.material.map.image.width===128&&m.material.map.image.height===256);assert.ok(m.material.bumpMap&&m.material.roughnessMap);}
});
test('graphics tiers bound betta texture and shadow cost',()=>{for(const [quality,size] of [['Low',64],['Medium',96],['High',128]]){const parent=new Group(),result=buildNativeBettas(T,parent,anchors,{quality}),mesh=result.group.children[0];assert.equal(mesh.material.map.image.width,size);assert.equal(mesh.castShadow,quality!=='Low');assert.equal(mesh.receiveShadow,quality!=='Low');result.dispose();}});
test('fin shader uses shared time uniform and preserves the fish rest transform',()=>{
 const parent=new Group(),result=buildNativeBettas(T,parent,anchors);const mesh=result.group.children[0],shader={uniforms:{},vertexShader:'#include <begin_vertex>'};mesh.material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.uBettaTime.value,0);assert.match(shader.vertexShader,/aBettaWave/);assert.match(shader.vertexShader,/transformed\.z/);
 result.update(3.25);assert.equal(shader.uniforms.uBettaTime.value,3.25);for(const m of result.group.children)assert.ok([m.position.x,m.position.y,m.position.z,m.rotation.y].every(Number.isFinite));
});
test('fish are selectable through the original animal reaction system',()=>{const parent=new Group(),result=buildNativeBettas(T,parent,anchors),first=result.group.children[0],base=anchors[0];assert.equal(first.userData.animal.kind,'betta');assert.equal(first.userData.animal.label,first.name+' · '+anchors[0].profile.sex);assert.equal(reactAnimal(first,0),true);assert.ok(reactionPulse(first,.5)>0);const expectedY=base.y+.018*Math.sin((.5*.16+base.index*1.618)*.9);result.update(.5);assert.ok(first.position.y>expectedY);result.dispose();});
test('selection metadata identifies fish and dispose releases geometry/material/textures',()=>{
 let selected=null;const parent=new Group(),result=buildNativeBettas(T,parent,anchors,{onSelect:(profile,anchor)=>selected={profile,anchor}});
 const first=result.group.children[0];first.userData.onSelect();assert.equal(selected.profile.id,first.userData.profileId);assert.equal(selected.anchor.id,first.userData.profileId);
 const meshes=result.group.children.slice(),textures=meshes.flatMap(m=>[m.material.map,m.material.bumpMap,m.material.roughnessMap]);
 result.dispose();assert.equal(parent.children.length,0);assert.ok(meshes.every(m=>m.geometry.disposed&&m.material.disposed));assert.ok(textures.every(t=>t.disposed));
 result.update(5);assert.equal(parent.children.length,0);result.dispose();
});
test('refuses incomplete anchor sets',()=>assert.throws(()=>buildNativeBettas(T,new Group(),anchors.slice(0,15)),/Exactly 16/));
