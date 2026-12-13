import * as T from 'three';
import {pondBedY,pondDepth} from './forest-water-profile.js';
export function pondBasinGeometry(p,quality,offset=0){
 const sectors=quality==='High'?128:quality==='Low'?64:96,rings=quality==='High'?36:quality==='Low'?18:26;
 const pos=[p[0],pondBedY(p[0],p[1],p)+offset,p[1]],uv=[p[0],-p[1]],colors=[.47,.49,.45],indices=[];
 for(let j=1;j<=rings;j++)for(let i=0;i<sectors;i++){
 const a=i/sectors*Math.PI*2,r=j/rings,x=p[0]+Math.cos(a)*r*p[2],z=p[1]+Math.sin(a)*r*p[3],d=pondDepth(x,z,p),c=Math.exp(-.25*d);
 pos.push(x,pondBedY(x,z,p)+offset,z);uv.push(x,-z);colors.push(c*.98,c,c*.95);
 }
 for(let i=0;i<sectors;i++)indices.push(0,1+(i+1)%sectors,1+i);
 for(let j=1;j<rings;j++)for(let i=0;i<sectors;i++){const a=1+(j-1)*sectors+i,b=1+(j-1)*sectors+(i+1)%sectors,c=a+sectors,d=b+sectors;indices.push(a,b,d,a,d,c)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
export function buildPondBasin(parent,p,quality,material){material.vertexColors=true;const bed=new T.Mesh(pondBasinGeometry(p,quality),material);bed.name='Three metre natural sloping pond basin';bed.receiveShadow=true;parent.add(bed);return bed}
