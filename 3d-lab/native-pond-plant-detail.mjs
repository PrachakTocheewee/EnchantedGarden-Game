// Native V36 pond plant surface detail. No additional runtime dependencies.
// Geometry is generated once, shared by instanced meshes, and has no frame allocations.
const clamp=v=>Math.max(0,Math.min(1,v));
export function petalMesh({lengthSteps=14,widthSteps=8}={}){
 if(!Number.isInteger(lengthSteps)||lengthSteps<4||!Number.isInteger(widthSteps)||widthSteps<4)throw new RangeError('petal resolution');
 const position=[],uv=[],color=[],indices=[];
 for(let i=0;i<=lengthSteps;i++){
  const t=i/lengthSteps,span=Math.max(.012,Math.pow(Math.sin(Math.PI*t),.68))*(.80+.24*t);
  for(let j=0;j<=widthSteps;j++){
   const v=j/widthSteps,s=2*v-1;
   const x=2*t-1,y=.22*Math.sin(Math.PI*t)+.55*t*t*t+.29*s*s*span,z=s*span;
   position.push(x,y,z);uv.push(t,v);
   const vein=Math.exp(-Math.abs(s)*9),edge=Math.abs(s)**5;
   const a=.82+.13*t-.065*vein-.05*edge;
   color.push(clamp(a+.06),clamp(a-.035*(1-t)),clamp(a-.05*(1-t)));
  }
 }
 for(let i=0;i<lengthSteps;i++)for(let j=0;j<widthSteps;j++){const a=i*(widthSteps+1)+j,b=a+1,c=a+widthSteps+1,d=c+1;indices.push(a,b,c,b,d,c);}
 return {position:new Float32Array(position),uv:new Float32Array(uv),color:new Float32Array(color),indices:new Uint16Array(indices)};
}
export function lilyPadMesh({rings=12,segments=72}={}){
 if(!Number.isInteger(rings)||rings<2||!Number.isInteger(segments)||segments<12)throw new RangeError('pad resolution');
 const position=[0,-.018,0],uv=[.5,.5],color=[.68,.74,.56],indices=[];
 for(let r=1;r<=rings;r++){
  const t=r/rings;
  for(let j=0;j<=segments;j++){
   const a=.16+j/segments*(Math.PI*2-.32),radius=t*(1+.028*Math.sin(a*7)+.013*Math.sin(a*13));
   const rib=Math.pow(.5+.5*Math.cos(a*13),14),edge=t**7;
   const x=radius*Math.cos(a),z=radius*Math.sin(a),y=-.018+.023*t+.06*edge*(.35+.65*Math.sin(a*3+.7)**2)+.016*rib*t;
   position.push(x,y,z);uv.push(.5+x*.48,.5+z*.48);
   const n=.86+.07*Math.sin(a*4+t*9)+.09*rib-.19*edge;
   color.push(clamp(n*.91),clamp(n+.06),clamp(n*.79));
  }
 }
 const row=segments+1;
 for(let j=0;j<segments;j++)indices.push(0,1+j+1,1+j);
 for(let r=0;r<rings-1;r++)for(let j=0;j<segments;j++){const a=1+r*row+j,b=a+1,c=a+row,d=c+1;indices.push(a,b,c,b,d,c);}
 return {position:new Float32Array(position),uv:new Float32Array(uv),color:new Float32Array(color),indices:new Uint16Array(indices)};
}
export function plantDetailGeometry(T,data){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(data.position,3));g.setAttribute('uv',new T.BufferAttribute(data.uv,2));g.setAttribute('color',new T.BufferAttribute(data.color,3));g.setIndex(new T.BufferAttribute(data.indices,1));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
