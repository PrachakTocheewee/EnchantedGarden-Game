// Waterfall impact FX: preallocated buffers and deterministic particles.
// Coordinates are metres; wind and current are artistic parameters, not CFD.
// No mesh/material allocation or texture upload inside update().
import {valley,pondRadius} from './valley-600-layout.mjs';
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fract=v=>v-Math.floor(v);
export const impactBudgets=Object.freeze({Low:Object.freeze({foam:96,mist:48}),Medium:Object.freeze({foam:192,mist:96}),High:Object.freeze({foam:384,mist:192})});
function seeded(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function pool(n,rand){const seeds=new Float32Array(n*6);for(let i=0;i<seeds.length;i++)seeds[i]=rand();return {capacity:n,count:n,seeds,position:new Float32Array(n*3),size:new Float32Array(n),alpha:new Float32Array(n)};}
export function createImpactFX({layout=valley,seed=37}={}){
 const rand=seeded(seed),max=impactBudgets.High,foam=pool(max.foam,rand),mist=pool(max.mist,rand),p=layout.pond,f=layout.foot,w=layout.scale.fallsWidth;
 const scratch={foam,mist};
 // Geometry remains stable across quality tiers. Inactive entries are hidden
 // by drawRange, so no buffer rebuild or particle burst is needed on morph.
 function update(t,{quality='High',morph=false,windX=.3,windZ=.15}={}){
  if(!Number.isFinite(t))throw new RangeError('invalid time');
  const budget=impactBudgets[quality]??impactBudgets.Medium;
  foam.count=morph?Math.min(budget.foam,impactBudgets.Low.foam):budget.foam;
  mist.count=morph?Math.min(budget.mist,impactBudgets.Low.mist):budget.mist;
  windX=Number.isFinite(windX)?clamp(windX,-2,2):0;windZ=Number.isFinite(windZ)?clamp(windZ,-2,2):0;
  for(let i=0;i<foam.count;i++){
   const j=i*6,k=i*3,s=foam.seeds,life=3.2+3*s[j+1],a=fract(t/life+s[j]),lane=(s[j+2]-.5)*w*.86;
   const x=f.x+lane+Math.sin(a*TAU+s[j+3]*TAU)*(.3+a*1.3),z=f.z+1+a*(7+9*s[j+4]);
   foam.position[k]=x;foam.position[k+1]=p.level+.018;foam.position[k+2]=z;
   foam.size[i]=(.22+s[j+5]*.8)*(1+a*.9);
   foam.alpha[i]=pondRadius(x,z,layout)<.995?Math.min(1,a*12)*(1-a)**1.5*(.4+.5*s[j+3]):0;
  }
  for(let i=0;i<mist.count;i++){
   const j=i*6,k=i*3,s=mist.seeds,life=2+3*s[j+1],a=fract(t/life+s[j]),age=a*life;
   mist.position[k]=f.x+(s[j+2]-.5)*w*.9+windX*age+Math.sin(a*TAU+s[j+3]*TAU)*.8;
   mist.position[k+1]=p.level+.15+Math.sin(a*Math.PI)*(1.1+4*s[j+4]);
   mist.position[k+2]=f.z+.5+age*(.7+s[j+5]+windZ);
   mist.size[i]=.35+1.6*a+.8*s[j+4];
   mist.alpha[i]=Math.sin(a*Math.PI)**1.4*(.10+.13*s[j+3]);
  }
  return scratch;
 }
 return {foam,mist,update};
}
// GPU draw adapter: one Points draw per effect, using existing renderer camera.
// The point-size cap controls fill-rate. Fog integration and real GPU timing
// must be checked inside the game before approving the visual result.
export function buildImpactPoints(T,parent,options={}){
 const fx=createImpactFX(options);
 const make=(pool,color,cap)=>{
  const geo=new T.BufferGeometry();
  const attr=(name,array,size)=>geo.setAttribute(name,new T.BufferAttribute(array,size).setUsage(T.DynamicDrawUsage));
  attr('position',pool.position,3);attr('aSize',pool.size,1);attr('aAlpha',pool.alpha,1);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uColor:{value:new T.Color(color)},uPixels:{value:700},uCap:{value:cap},uLight:{value:1}},
  vertexShader:`attribute float aSize;attribute float aAlpha;uniform float uPixels;uniform float uCap;varying float vAlpha;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(aSize*uPixels/max(1.,-p.z),1.,uCap);vAlpha=aAlpha;}`,
  fragmentShader:`uniform vec3 uColor;uniform float uLight;varying float vAlpha;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);float a=pow(max(0.,1.-r),2.)*vAlpha;if(a<.003)discard;gl_FragColor=vec4(uColor*uLight,a);}`});
  const obj=new T.Points(geo,mat);obj.frustumCulled=false;parent.add(obj);return {geo,mat,obj,pool};
 };
 const foam=make(fx.foam,0xd5e7e2,32),mist=make(fx.mist,0xdbe9ed,48),layers=[foam,mist];
 return {update(t,settings={}){fx.update(t,settings);for(const l of layers){l.geo.setDrawRange(0,l.pool.count);for(const name of ['position','aSize','aAlpha'])l.geo.attributes[name].needsUpdate=true;l.mat.uniforms.uPixels.value=Number.isFinite(settings.pixelScale)?clamp(settings.pixelScale,100,2000):700;l.mat.uniforms.uLight.value=Number.isFinite(settings.light)?clamp(settings.light,.08,1.5):1;}},
 dispose(){for(const l of layers){parent.remove(l.obj);l.geo.dispose();l.mat.dispose();}}};
}
