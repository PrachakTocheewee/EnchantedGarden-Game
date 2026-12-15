// Pure mesh profiles used by the browser and the offline material review.
export function plantRibbon(kind,segments=12){
 if(!['grass','petal'].includes(kind)||!Number.isInteger(segments)||segments<4||segments>32)throw new RangeError('Invalid ribbon');
 const position=[],uv=[],index=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments;
  for(let j=0;j<3;j++){
   const w=j-1;
   if(kind==='grass'){
    const width=(.030+.035*Math.sin(Math.PI*t))*(1-t)**.65+.0005;
    position.push(.18*t*t+w*width,t,.105*t*t+.021*(1-w*w)*Math.sin(Math.PI*t));
   }else{
    const width=.88*Math.sin(Math.PI*(.03+.94*t))**.65;
    position.push(2*t-1,.42*Math.sin(Math.PI*t)+.32*t*t+.27*w*w*Math.sin(Math.PI*t),w*width);
   }
   uv.push(j/2,t);
  }
 }
 for(let i=0;i<segments;i++)for(let j=0;j<2;j++){const a=i*3+j,b=a+3;index.push(a,b,a+1,a+1,b,b+1);}
 return {position,uv,index};
}
export const groundMixUniform={value:1};
// Same UV offset and blend for all maps: no mismatched color/normal/roughness.
export function patchGroundSampling(shader,chunks){
 const items=[['map_fragment','map','vMapUv'],['normal_fragment_maps','normalMap','vNormalMapUv'],['roughnessmap_fragment','roughnessMap','vRoughnessMapUv']];
 const replacements=[];
 for(const [name,map,uv] of items){
  const token='#include <'+name+'>';const source=chunks[name];
  const re=new RegExp('texture2D\\s*\\(\\s*'+map+'\\s*,\\s*'+uv+'\\s*\\)','g');
  if(!source||!shader.fragmentShader.includes(token)||!re.test(source))return false;
  replacements.push([token,source.replace(re,`forestSample(${map}, ${uv})`)]);
 }
 shader.uniforms.forestVariation=groundMixUniform;
 const helper=`uniform float forestVariation;
 vec4 forestSample(sampler2D tex, vec2 uv){
   vec4 a=texture2D(tex,uv);
   if(forestVariation<.5)return a;
   float w=smoothstep(.24,.76,meadowNoise(meadowWorld*.37+vec2(11.37,-5.29)));
   vec4 b=texture2D(tex,uv+vec2(.317,.573));
   return mix(a,b,w);
 }
 `;
 // meadowNoise and meadowWorld are defined in the existing ground shader prefix.
 const at=shader.fragmentShader.indexOf('void main()');
 if(at<0)return false;
 shader.fragmentShader=shader.fragmentShader.slice(0,at)+helper+shader.fragmentShader.slice(at);
 for(const [token,source] of replacements)shader.fragmentShader=shader.fragmentShader.replace(token,source);
 return true;
}
