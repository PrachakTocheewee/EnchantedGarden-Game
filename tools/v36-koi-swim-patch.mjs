// Exact V36 body rings share x. Cache sway once per ring; preserve every
// vertex, the existing morph formula, and the existing normal recomputation.
export const KOI_SWIM_HELPER=`function updateKoiSwimPositions(attr,rest,stride,t,phase){
 const out=attr.array;
 for(let i=0;i<attr.count;i+=stride){
  const sway=koiSwimSway(rest[i*3],t,phase),end=Math.min(i+stride,attr.count)*3;
  for(let k=i*3;k<end;k+=3){out[k]=rest[k];out[k+1]=rest[k+1];out[k+2]=rest[k+2]+sway;}
 }
}`;
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected one V36 koi anchor: '+a);return s.replace(a,b);}
export function patchKoiSwim(s){
 s=once(s,'export function buildKoiSchool(parent,p,quality){',KOI_SWIM_HELPER+'\nexport function buildKoiSchool(parent,p,quality){');
 s=once(s,'for(let j=0;j<a.count;j++){const x=rest[j*3],y=rest[j*3+1],z=rest[j*3+2];a.setXYZ(j,x,y,z+koiSwimSway(x,t,phase))}', 'updateKoiSwimPositions(a,rest,rings+1,t,phase);');
 const old=`for(let j=0;j<attr.count;j++){
    const x=rest[j*3],y=rest[j*3+1],z=rest[j*3+2],sway=koiSwimSway(x,pose?t:swimTime,phase);
    if(pose)attr.setXYZ(j,...dragonVertex(x,y,z+sway,pose,t));else attr.setXYZ(j,x,y,z+sway);
   }`;
 return once(s,old,`if(!pose)updateKoiSwimPositions(attr,rest,rings+1,swimTime,phase);
   else for(let j=0;j<attr.count;j++){
    const x=rest[j*3],y=rest[j*3+1],z=rest[j*3+2],sway=koiSwimSway(x,t,phase);
    attr.setXYZ(j,...dragonVertex(x,y,z+sway,pose,t));
   }`);
}
