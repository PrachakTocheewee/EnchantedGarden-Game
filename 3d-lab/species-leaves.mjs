// Reusable local-space foliage meshes. All positions in units of nominal leaf length.
// Procedural botanical approximation, not photogrammetry. Two LODs share a silhouette.
const profiles=Object.freeze({
 'red-pine':{needle:6,width:.036,length:1.18,spread:.57,arc:.12,rough:.76,transmission:.07},
 cedar:{needle:7,width:.075,length:.75,spread:.40,arc:.21,rough:.80,transmission:.08},
 oak:{width:[.17,.46,.31,.34,.15],length:1,arc:.13,lobes:.14,rough:.77,transmission:.13},
 beech:{width:[.15,.35,.37,.27,.10],length:1.06,arc:.17,lobes:.045,rough:.65,transmission:.16},
 maple:{width:[.18,.54,.23,.40,.09],length:1.08,arc:.10,lobes:.10,rough:.70,transmission:.15},
 willow:{width:[.08,.13,.12,.07,.025],length:1.35,arc:.28,lobes:.01,rough:.64,transmission:.15},
 birch:{width:[.23,.44,.33,.18,.055],length:.86,arc:.15,lobes:.065,rough:.67,transmission:.19},
 camellia:{width:[.15,.36,.43,.34,.12],length:.95,arc:.09,lobes:.018,rough:.48,transmission:.10}
});
export const LEAF_IDS=Object.freeze(Object.keys(profiles));
export function speciesLeafProfile(id){const p=profiles[id];if(!p)throw new RangeError('unknown foliage species');return p;}
export function speciesLeafMesh(id,lod='near'){
 const p=speciesLeafProfile(id);if(!['near','far'].includes(lod))throw new RangeError('unknown foliage LOD');
 const positions=[],uv=[],indices=[];
 const add=(x,y,z,u,v)=>{positions.push(x,y,z);uv.push(u,v);return positions.length/3-1;};
 if(p.needle){
  // Each blade is a curved tapered ribbon in an independent radial direction.
  const n=lod==='near'?p.needle:Math.max(3,p.needle-2);
  for(let j=0;j<n;j++){
   const a=j*2.399963,dx=Math.cos(a),dz=Math.sin(a),w=p.width,b=p.spread*(.8+.18*Math.sin(j*2.1));
   const h=p.length*(.88+.12*Math.cos(j*1.7)),base=add(0,0,0,.5,0);
   const center=add(dx*b*.48,h*.55,dz*b*.48,.5,.55);
   const l=add(dx*b*.48-dz*w,h*.55, dz*b*.48+dx*w,0,.55);
   const r=add(dx*b*.48+dz*w,h*.55, dz*b*.48-dx*w,1,.55);
   const tip=add(dx*b,h,dz*b+p.arc,.5,1);
   if(lod==='near')indices.push(base,l,center,base,center,r,l,tip,center,center,tip,r);
   else indices.push(base,l,r,l,tip,r);
  }
 }else{
  // Raised midrib with species-specific lamina width and serration/lobes.
  const widths=p.width,steps=lod==='near'?6:4;
  const base=add(0,0,0,.5,0),rows=[];
  const wAt=t=>{const a=t*6,i=Math.floor(a),f=a-i,ws=[0,...widths,0];return (ws[i]??0)*(1-f)+(ws[i+1]??0)*f;};
  for(let i=1;i<steps;i++){
   const t=i/steps,w=wAt(t)*(1+(i%2?1:-1)*p.lobes),y=t*p.length,mid=p.arc*Math.sin(Math.PI*t)-.12*t*t;
   rows.push([add(-w,y,mid-.035*Math.sin(Math.PI*t),0,t),add(0,y,mid,.5,t),add(w,y,mid-.035*Math.sin(Math.PI*t),1,t)]);
  }
  const tip=add(0,p.length,-.12,.5,1);indices.push(base,rows[0][0],rows[0][1],base,rows[0][1],rows[0][2]);
  for(let i=1;i<rows.length;i++){const [a,b,c]=rows[i-1],[d,e,f]=rows[i];indices.push(a,d,b,b,d,e,b,e,c,c,e,f);}
  const [a,b,c]=rows.at(-1);indices.push(a,tip,b,b,tip,c);
 }
 return {positions,uv,indices,triangles:indices.length/3};
}
