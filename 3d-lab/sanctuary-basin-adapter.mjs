// V36 pond-basin adapter for the approved 220 x 160 m sanctuary.
 // Retains the original world-space UV convention and depth vertex colours.
 // THREE is injected so this module can be tested without a WebGL context.
import {valley,pondDepth} from './valley-600-layout.mjs';
import {createPondMesh} from './central-pond-geometry.mjs';
const presets=Object.freeze({Low:[18,64],Medium:[26,96],High:[36,128]});
export function sanctuaryBasinGeometry(T,{layout=valley,quality='High',offset=0}={}){
 if(!Number.isFinite(offset))throw new RangeError('Invalid vertical offset');
 const [rings,segments]=presets[quality]??presets.Medium;
 const {positions,indices}=createPondMesh({layout,rings,segments});
 const uv=new Float32Array(positions.length/3*2),colors=new Float32Array(positions.length);
 for(let i=0,j=0;i<positions.length;i+=3,j+=2){
  const x=positions[i],z=positions[i+2],d=pondDepth(x,z,layout),c=Math.exp(-.25*d);
  positions[i+1]+=offset;uv[j]=x;uv[j+1]=-z;
  colors[i]=c*.98;colors[i+1]=c;colors[i+2]=c*.95;
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 // All three presets fit Uint16. Preserve compatibility with lower-end devices.
 geo.setIndex(new T.BufferAttribute(new Uint16Array(indices),1));
 geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 return geo;
}
export function buildSanctuaryBasin(T,parent,material,options={}){
 // Clone the existing V36 material to avoid changing shared material consumers.
 const owned=material.clone();owned.vertexColors=true;
 const mesh=new T.Mesh(sanctuaryBasinGeometry(T,options),owned);
 mesh.name='Sanctuary 220x160m natural sloping pond basin';
 mesh.receiveShadow=true;parent.add(mesh);
 return {mesh,dispose(){parent.remove(mesh);mesh.geometry.dispose();owned.dispose();}};
}
