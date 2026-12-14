// Signature tree wind: coherent tree-local bending of wood and instanced foliage.
// Same displacement for branches and attached flowers/leaves, including shadow pass.
// No per-frame instance uploads; only time/strength uniforms are updated.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function treeWindOffset(x,y,z,time,height,strength=1,kind='sakura',out=[0,0,0]){
 const w=clamp(y/height,0,1),s=clamp(strength,0,1.5),willow=kind==='willow'?1:0;
 if(w===0||s===0){out[0]=0;out[1]=0;out[2]=0;return out;}\n const gust=.72+.28*Math.sin(time*.39+x*.037+z*.052);
 const sway=w*w*s*(.11+.10*willow)*gust;
 const detail=w*w*w*s*(.021+.044*willow);
 out[0]=sway*Math.sin(time*.94+x*.19+z*.14)+detail*Math.sin(time*2.1+z*.7);
 out[1]=0;
 out[2]=sway*.53*Math.cos(time*.76+z*.22-x*.11)+detail*.45*Math.cos(time*1.8+x*.6);
 return out;
}
export const TREE_WIND_GLSL=`
uniform float uTreeWindTime;
uniform float uTreeWindHeight;
uniform float uTreeWindStrength;
uniform float uTreeWindWillow;
vec3 treeWindOffset(vec3 p){
 float w=clamp(p.y/uTreeWindHeight,0.,1.);
 float s=clamp(uTreeWindStrength,0.,1.5);
 float gust=.72+.28*sin(uTreeWindTime*.39+p.x*.037+p.z*.052);
 float sway=w*w*s*(.11+.10*uTreeWindWillow)*gust;
 float detail=w*w*w*s*(.021+.044*uTreeWindWillow);
 return vec3(sway*sin(uTreeWindTime*.94+p.x*.19+p.z*.14)+detail*sin(uTreeWindTime*2.1+p.z*.7),0.,
 sway*.53*cos(uTreeWindTime*.76+p.z*.22-p.x*.11)+detail*.45*cos(uTreeWindTime*1.8+p.x*.6));
}
`;
// Three.js chunks: transform the offset back through the instance basis so
// project_vertex applies the instance matrix exactly once. No inverse(mat3)
// requirement, so the uniform-scale orthogonal basis also works on GLSL ES 1.
export const TREE_WIND_VERTEX=`
#ifdef USE_INSTANCING
 vec3 treeAnchor=instanceMatrix[3].xyz;
 vec3 treeDelta=treeWindOffset(treeAnchor);
 vec3 treeX=instanceMatrix[0].xyz,treeY=instanceMatrix[1].xyz,treeZ=instanceMatrix[2].xyz;
 transformed+=vec3(dot(treeDelta,treeX)/max(dot(treeX,treeX),1.e-12),
 dot(treeDelta,treeY)/max(dot(treeY,treeY),1.e-12),
 dot(treeDelta,treeZ)/max(dot(treeZ,treeZ),1.e-12));
#else
 transformed+=treeWindOffset(transformed);
#endif
`;
export function installSignatureTreeWind(material,{height,kind='sakura'}={}){
 if(!Number.isFinite(height)||height<=0||!['sakura','willow'].includes(kind))throw new RangeError('invalid wind profile');
 const uniforms={uTreeWindTime:{value:0},uTreeWindHeight:{value:height},uTreeWindStrength:{value:1},uTreeWindWillow:{value:kind==='willow'?1:0}};
 const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey;
 const key=previousKey?.call(material)??'';
 material.onBeforeCompile=function(shader,renderer){
  previous?.call(this,shader,renderer);
  const anchor='#include <begin_vertex>';
  if(!shader.vertexShader.includes(anchor))throw new Error('tree wind vertex anchor missing');
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=TREE_WIND_GLSL+'\n'+shader.vertexShader.replace(anchor,anchor+'\n'+TREE_WIND_VERTEX);
 };
 material.customProgramCacheKey=()=>key+'|signature-tree-wind-v1';
 material.needsUpdate=true;
 return {uniforms,update(time,strength=1){
  if(!Number.isFinite(time)||!Number.isFinite(strength))throw new RangeError('invalid wind input');
  uniforms.uTreeWindTime.value=time;uniforms.uTreeWindStrength.value=clamp(strength,0,1.5);
 }};
}
// Each tree owns clones of its materials; caller's shared originals stay intact.
// Include custom depth/distance materials when shadow casting is enabled.
export function bindSignatureTreeWind(T,group,{height,kind='sakura'}){
 const owned=[],controllers=[],cache=new Map();
 const clone=(source)=>{if(!cache.has(source)){const mat=source.clone();
  mat.onBeforeCompile=source.onBeforeCompile;mat.customProgramCacheKey=source.customProgramCacheKey;
  cache.set(source,mat);owned.push(mat);controllers.push(installSignatureTreeWind(mat,{height,kind}));}return cache.get(source);};
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),distance=new T.MeshDistanceMaterial();
 owned.push(depth,distance);controllers.push(installSignatureTreeWind(depth,{height,kind}),installSignatureTreeWind(distance,{height,kind}));
 const entries=[];
 group.traverse(mesh=>{if(!mesh.isMesh)return;
  entries.push({mesh,material:mesh.material,depth:mesh.customDepthMaterial,distance:mesh.customDistanceMaterial});
  mesh.material=Array.isArray(mesh.material)?mesh.material.map(clone):clone(mesh.material);
  if(mesh.castShadow){mesh.customDepthMaterial=depth;mesh.customDistanceMaterial=distance;}
  // Expand static bounds by maximum wind displacement (metres, tree-local).
  if(mesh.isInstancedMesh){mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.65;}
  else if(mesh.geometry.boundingSphere){mesh.geometry.boundingSphere.radius+=.65;}
 });
 return {update(time,strength=1){for(const c of controllers)c.update(time,strength);},
 dispose(){for(const e of entries){e.mesh.material=e.material;e.mesh.customDepthMaterial=e.depth;e.mesh.customDistanceMaterial=e.distance;}for(const m of owned)m.dispose();}};
}
