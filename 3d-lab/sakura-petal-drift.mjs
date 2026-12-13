// Falling petals sampled from actual signature-tree blossom positions.
// Metres, fixed particle pool; no new objects or textures per simulation tick.
import {valley,pondRadius,terrainHeight} from './valley-600-layout.mjs';
import {inDragonClearance} from './central-pond-geometry.mjs';
const TAU=2*Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const petalBudgets=Object.freeze({Low:32,Medium:64,High:112});
export function createSakuraPetals(pair,{layout=valley,quality='High',seed=261213}={}){
 const sources=[];
 for(const tree of pair)for(const f of tree.architecture.flowers)
  sources.push({x:tree.position[0]+f.position[0],y:tree.position[1]+f.position[1],z:tree.position[2]+f.position[2],radius:f.radius,tint:f.tint});
 if(!sources.length)throw new Error('Petals require real blossom anchors');
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const pool=Array.from({length:petalBudgets[quality]??64},()=>({x:0,y:0,z:0,age:0,wait:rand()*24,phase:0,size:0,tint:1,heading:0,tilt:0,visible:false,mode:0,life:0,ground:0}));
 function respawn(p){
  const s=sources[Math.floor(rand()*sources.length)];
  p.x=s.x;p.y=s.y;p.z=s.z;p.age=0;p.phase=rand()*TAU;
  p.size=s.radius*(.65+rand()*.25);p.tint=s.tint;p.heading=rand()*TAU;
  p.tilt=0;p.visible=true;p.mode=1;p.life=0;p.ground=0;
 }
 function retire(p){p.visible=false;p.mode=0;p.wait=5+rand()*20;}
 const level=layout.pond.level;
 function step(t,dt,wind,morph){
  for(const p of pool){
   if(!p.mode){p.wait-=dt;if(p.wait<=0&&!morph)respawn(p);continue;}
   p.age+=dt;p.life+=dt;
   if(p.mode===1){
    p.x+=(wind*.24+.14*Math.sin(t*.9+p.phase))*dt;
    p.z+=(.40+wind*.40+.16*Math.cos(t*.73+p.phase))*dt;
    p.y-=(.48+.11*Math.sin(t*2+p.phase))*dt;
    p.heading+=dt*.85;p.tilt=.9*Math.sin(t*2.3+p.phase);
    const wet=pondRadius(p.x,p.z,layout)<1;
    const ground=wet?level:terrainHeight(p.x,p.z,layout);
    if(p.y<=ground+.008){
     p.ground=ground;p.y=ground+.008;p.mode=wet?2:3;p.life=0;p.tilt=0;
    }
   }else if(p.mode===2){
    // Small downstream drift, no artificial attraction towards the gate.
    p.x+=(wind*.045+.018*Math.sin(t*.31+p.phase))*dt;
    p.z+=(.065+.025*Math.cos(t*.4+p.phase))*dt;
    p.y=level+.008;p.heading+=dt*.12;p.tilt=.065*Math.sin(t*1.5+p.phase);
    if(pondRadius(p.x,p.z,layout)>=1){p.mode=3;p.life=0;p.ground=terrainHeight(p.x,p.z,layout);p.y=p.ground+.008;}
   }
   if(inDragonClearance(p.x,p.z,layout)||p.age>110||(p.mode===2&&p.life>35)||(p.mode===3&&p.life>18))retire(p);
  }
 }
 let time=0,acc=0;const h=1/30;
 return {pool,update(dt,{wind=.5,morph=false}={}){
  if(!Number.isFinite(dt)||dt<0||!Number.isFinite(wind))throw new RangeError('invalid petal step');
  acc+=Math.min(dt,.25);while(acc+1e-10>=h){time+=h;step(time,h,clamp(wind,-1,1),morph);acc-=h;}return pool;
 }};
}
// Same pink petal pigmentation as the parent tree, lit by scene lights.
// One instanced draw, no shadows or emissive lighting, no sprite texture.
export function buildSakuraPetals(T,parent,pair,{blossomMaterial,...options}={}){
 const sim=createSakuraPetals(pair,options),g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([0,.03,0,-.45,.08,.48,-.50,.12,.85,-.16,.12,1,0,.09,.89,.16,.12,1,.50,.12,.85,.45,.08,.48,0,.07,.54],3));
 g.setIndex([0,1,8,1,2,8,2,3,8,3,4,8,4,5,8,5,6,8,6,7,8,7,0,8]);
 g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute([1,.55,.68,1,.83,.89,1,.9,.94,1,.9,.94,1,.87,.93,1,.9,.94,1,.9,.94,1,.83,.89,1,.78,.85],3));
 const mat=blossomMaterial.clone();mat.vertexColors=true;mat.side=T.DoubleSide;
 mat.emissive?.setRGB(0,0,0);
 const mesh=new T.InstancedMesh(g,mat,sim.pool.length);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;parent.add(mesh);
 const position=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),m=new T.Matrix4(),c=new T.Color();
 return {mesh,simulation:sim,update(dt,settings){
  sim.update(dt,settings);let i=0;
  for(const p of sim.pool){if(!p.visible)continue;
   position.set(p.x,p.y,p.z);scale.setScalar(p.size);e.set(p.tilt,p.heading,0,'YXZ');q.setFromEuler(e);m.compose(position,q,scale);
   mesh.setMatrixAt(i,m);c.setRGB(p.tint,p.tint*.96,p.tint*.98);mesh.setColorAt(i,c);i++;
  }
  mesh.count=i;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 },dispose(){parent.remove(mesh);mesh.dispose?.();g.dispose();mat.dispose();}};
}
