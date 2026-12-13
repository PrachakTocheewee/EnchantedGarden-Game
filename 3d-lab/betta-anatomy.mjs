// Betta splendens candidate geometry, in metres. Forward +X, dorsal +Y.
// Continuous body surface and separate articulated fin membranes.
// Procedural model for visual review; not a validated anatomical scan.
const TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const stations=[[0,.025,.025],[.07,.095,.065],[.19,.16,.10],[.34,.19,.115],[.49,.175,.10],[.64,.13,.078],[.81,.075,.045],[.94,.04,.026],[1,.032,.022]];
function section(t){
 let i=1;while(i<stations.length-1&&t>stations[i][0])i++;
 const a=stations[i-1],b=stations[i],u=clamp((t-a[0])/(b[0]-a[0]),0,1);
 return [lerp(a[1],b[1],u),lerp(a[2],b[2],u)];
}
function buffer(pos,uv,idx){return {positions:new Float32Array(pos),uvs:new Float32Array(uv),indices:new Uint16Array(idx)};}
export function bettaBody(profile,{rings=32,sides=24}={}){
 const L=profile.bodyLength;if(!(L>=.04&&L<=.07)||rings<8||sides<8||(rings+1)*(sides+1)+2>65535)throw new RangeError('invalid fish geometry');
 const pos=[],uv=[],idx=[],stride=sides+1;
 for(let i=0;i<=rings;i++){
 const t=i/rings,[h,w]=section(t);
 for(let j=0;j<=sides;j++){
 const a=(j===sides?0:j/sides)*TAU;
 pos.push(L*(.5-t),L*h*Math.cos(a),L*w*Math.sin(a));uv.push(t,j/sides);
 }}
 for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){const a=i*stride+j,b=a+1,c=a+stride,d=b+stride;idx.push(a,c,b,b,c,d);}
 // Close the mouth and peduncle with small fans.
 for(const end of [0,rings]){const k=pos.length/3;pos.push(L*(.5-end/rings),0,0);uv.push(end/rings,.5);for(let j=0;j<sides;j++){const a=end*stride+j,b=a+1;idx.push(k,...(end===0?[a,b]:[b,a]));}}
 return {...buffer(pos,uv,idx),seam:{rings,stride}};
}
function membrane(L,root,edge,{rays=24,rows=6}={}){
 const pos=[],uv=[],idx=[];
 for(let i=0;i<=rays;i++){const t=i/rays,a=root(t),b=edge(t);for(let j=0;j<=rows;j++){
 const v=j/rows;pos.push(L*lerp(a[0],b[0],v),L*lerp(a[1],b[1],v),L*lerp(a[2],b[2],v));uv.push(t,v);
 }}
 const stride=rows+1;for(let i=0;i<rays;i++)for(let j=0;j<rows;j++){const a=i*stride+j,b=a+1,c=a+stride,d=c+1;idx.push(a,b,c,b,d,c);}
 return buffer(pos,uv,idx);
}
export function bettaFins(profile){
 const L=profile.bodyLength,short=profile.form==='plakat',crown=profile.form==='crowntail',veil=profile.form==='veil';
 const reach=(short?.24:veil?.62:crown?.44:.48)*(profile.sex==='female'?.82:1),spread=short?1.15:veil?1.10:1.48;
 const tail=membrane(L,t=>[-.49,.025*(2*t-1),0],t=>{
 const a=(2*t-1)*spread,fringe=crown?.72+.28*Math.pow(Math.abs(Math.sin(t*Math.PI*12)),.45):1;
 return [-.5-reach*Math.cos(a)*fringe,reach*Math.sin(a)*fringe-(veil?.14*Math.sin(t*Math.PI):0),.022*Math.sin(t*TAU)];
 },{rays:48,rows:8});
 const dorsal=membrane(L,t=>[lerp(.14,-.38,t),section(.36+.52*t)[0]*.9,0],t=>[lerp(.12,-.49,t),.12+(short?.14:.27)*Math.pow(Math.sin(t*Math.PI),.65),.012*Math.sin(t*TAU)]);
 const anal=membrane(L,t=>[lerp(.27,-.46,t),-section(.23+.73*t)[0]*.88,0],t=>[lerp(.24,-.65,t),-.12-(short?.12:.24)*Math.pow(Math.sin(t*Math.PI),.65),0]);
 const paired={};for(const sign of [-1,1]){
 paired[sign===1?'pectoralRight':'pectoralLeft']=membrane(L,t=>[.24,-.035,sign*.085],t=>[.24-.20*Math.sin(t*Math.PI),-.04+.14*Math.cos(t*Math.PI),sign*(.085+.15*Math.sin(t*Math.PI))],{rays:16,rows:4});
 paired[sign===1?'pelvicRight':'pelvicLeft']=membrane(L,t=>[.20-.045*t,-.12,sign*.045],t=>[.20-.20*t,-.12-(short?.19:.35)*Math.sin(t*Math.PI*.8),sign*.065],{rays:10,rows:5});
 }
 return {tail,dorsal,anal,...paired};
}
export function bettaAnatomy(profile){
 const L=profile.bodyLength;
 return {body:bettaBody(profile),fins:bettaFins(profile),eyes:[-1,1].map(s=>({position:[.35*L,.065*L,s*.075*L],radius:.043*L})),gills:[-1,1].map(s=>({position:[.205*L,0,s*.098*L],height:.19*L})),mouth:{position:[.5*L,.012*L,0],width:.075*L},material:{body:profile.body,fin:profile.fin,roughness:.42,finRoughness:.52,finOpacity:.88}};
}
// Apply the same travelling body wave to all attached fin roots; distal
// membranes add a small independent flutter. Always sample rest vertices.
export function deformBetta(mesh,profile,time,{fin=false,phase=0,kind='',activity=1,out}={}){
 const p=mesh.positions,L=profile.bodyLength;out=out??new Float32Array(p.length);
 if(out.length!==p.length||out===p)throw new RangeError('deformation requires separate output of matching size');
 const effort=clamp(activity,.15,1.5);
 for(let i=0;i<p.length;i+=3){
 const x=p[i],t=clamp(.5-x/L,0,1.8),a=.065*L*Math.pow(t,1.6);
 const u=fin?mesh.uvs[i/3*2]:0,v=fin?mesh.uvs[i/3*2+1]:0;
 const paired=kind.startsWith('pectoral'),side=kind.endsWith('Left')?-1:1;
 const flutter=fin?L*v*v*(paired?.024:.041)*effort*Math.sin(TAU*((paired?4.2:2.7)*time-.85*v-.27*u)+phase+(paired?side*.65:0)):0;
 out[i]=x;out[i+1]=p[i+1]+(fin?.012*L*v*v*Math.sin(TAU*(1.65*time-.55*u-.3*v)+phase):0);
 out[i+2]=p[i+2]+a*effort*Math.sin(TAU*(2.1*time-.72*t)+phase)+flutter;
 }return out;
}

// Keep UV seam vertices distinct, but weld their normals after deformation.
export function smoothBettaSeam(normals,seam){
 if(!seam)return normals;
 const {rings,stride}=seam;
 for(let i=0;i<=rings;i++){
  const a=i*stride*3,b=a+(stride-1)*3;
  const x=normals[a]+normals[b],y=normals[a+1]+normals[b+1],z=normals[a+2]+normals[b+2],len=Math.hypot(x,y,z)||1;
  normals[a]=normals[b]=x/len;normals[a+1]=normals[b+1]=y/len;normals[a+2]=normals[b+2]=z/len;
 }return normals;
}
