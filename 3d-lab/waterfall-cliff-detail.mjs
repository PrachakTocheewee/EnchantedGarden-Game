// Layered waterfall flank outcrops. Static world-space geometry, metres.
// Reuse the existing waterfall/shore rock PBR material and its colour grade.
// Keep the central waterfall curtain and gate approach completely unobstructed.
import {valley,terrainHeight} from './valley-600-layout.mjs';
import {sanctuarySurfaceTint,sanctuaryRockUvPerMetre} from './sanctuary-surface-style.mjs';
const TAU=2*Math.PI;
const rand=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function cliffSites(layout=valley,quality='High',seed=261213){
 const out=[],r=rand(seed),g=layout.gate,f=layout.foot;
 const n=quality==='Low'?4:quality==='Medium'?6:9;
 for(const side of [-1,1])for(let i=0;i<n;i++){
  const t=(i+.5)/n,z=g.z+(f.z-g.z)*t;
  const width=2.1+r()*2.4,depth=2.2+r()*2.8;
  const x=side*(Math.max(g.width,layout.scale.fallsWidth)/2+width+2.5+r()*2.2)+g.x;
  const base=terrainHeight(x,z,layout)-.8;
  const target=g.y*(1-t)+3.0+r()*2.5;
  const height=clamp(target-base,2.4,10);
  out.push({x,z,base,height,width,depth,side,seed:Math.floor(r()*2147483647),wetness:.45+.4*(1-t)});
 }
 return out;
}
// Irregular stacked erosion bands, with a closed cap and an embedded base.
// Geometry is not an independently coloured new asset.
export function cliffOutcrop(site,{sides=12,bands=7}={}){
 if(!Number.isInteger(sides)||sides<6||!Number.isInteger(bands)||bands<3)throw new RangeError('invalid rock tessellation');
 const positions=[],uvs=[],colors=[],indices=[],r=rand(site.seed),phase=r()*TAU;
 const push=(x,y,z,tone,wet)=>{positions.push(x,y,z);uvs.push((Math.abs(x-site.x)>.7*site.width?z:x)*sanctuaryRockUvPerMetre,-y*sanctuaryRockUvPerMetre);colors.push(...sanctuarySurfaceTint('rock',wet,tone));};
 for(let i=0;i<=bands;i++){
  const t=i/bands,profile=(1-.37*t)*(.88+.10*Math.sin(i*2.4+phase)),ledge=.09*Math.cos(i*2.7+phase);
  for(let j=0;j<sides;j++){
   const a=j*TAU/sides,shape=profile*(.91+.07*Math.sin(a*3+phase)+.06*Math.cos(a*5-phase));
   const dx=Math.cos(a)*site.width*shape,dz=Math.sin(a)*site.depth*shape;
   const x=site.x+dx+site.side*.18*site.width*t,z=site.z+dz;
   const y=site.base+site.height*(t+.026*Math.sin(a*2+phase)*Math.sin(Math.PI*t));
   push(x,y,z,.66+.22*Math.sin(i*1.7+phase)**2+.10*Math.cos(a*4),site.wetness*(1-.35*t)+ledge*.15);
  }
 }
 for(let i=0;i<bands;i++)for(let j=0;j<sides;j++){
  const a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;
  indices.push(a,c,b,b,c,d);
 }
 const bottom=positions.length/3;push(site.x,site.base,site.z,.7,site.wetness);
 const top=positions.length/3;push(site.x+site.side*.18*site.width,site.base+site.height,site.z,.8,site.wetness*.6);
 for(let j=0;j<sides;j++){indices.push(bottom,j,(j+1)%sides);indices.push(top,bands*sides+(j+1)%sides,bands*sides+j);}
 return {positions:new Float32Array(positions),uvs:new Float32Array(uvs),colors:new Float32Array(colors),indices:new Uint32Array(indices)};
}
export function buildWaterfallCliffs(T,parent,rockMaterial,{layout=valley,quality='High'}={}){
 const sites=cliffSites(layout,quality),p=[],uv=[],c=[],ix=[];
 for(const site of sites){
  const g=cliffOutcrop(site,{sides:quality==='Low'?8:12,bands:quality==='High'?9:6}),offset=p.length/3;
  p.push(...g.positions);uv.push(...g.uvs);c.push(...g.colors);for(const i of g.indices)ix.push(i+offset);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
 const mat=rockMaterial.clone();mat.vertexColors=true;const mesh=new T.Mesh(g,mat);mesh.name='Waterfall flank strata';mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
 return {mesh,sites,dispose(){parent.remove(mesh);g.dispose();mat.dispose();}};
}
