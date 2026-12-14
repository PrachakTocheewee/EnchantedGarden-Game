import {createEntrance} from './entrance-state.mjs';
import {createLiveFrameLoop} from './live-frame-loop.mjs';
import {reviewReadiness,createReviewEvidence} from './review-guard.mjs';
import {bundleAssets} from './bundle-assets.mjs';
import {reviewShots,sampleReview} from './animation-review.mjs';
import {setVegetationRelief} from './vegetation-materials.js';
import {setGardenWindTime} from './plant-wind-three.js';
import {createPerformanceReview} from './performance-review.mjs';
import {groundMixUniform} from './surface-detail.mjs';
import {addScanShore,clearScanShore} from './scan-shore.js';
import {markAnimal,reactAnimal,reactionPulse,findAnimal,visibleInTree} from './animal-reaction.js';
import { createFrameProbe } from './render-frame-probe.js';
import * as T from 'three';
import {createActivityClock,initialGardenQuality} from './garden-activity.js';
import {buildTimberBridge} from './timber-bridge.js';
import {buildShoreStones} from './weathered-stones.js';
import {createGardenNavigation} from './garden-navigation.js';
import {inHeadwater} from './forest-water-profile.js';
import {buildPondBasin} from './pond-basin.js';
import {buildPondPlants} from './pond-plants.js';
import {buildForestEcology} from './forest-ecology.js';
import {buildForestDiscoveries} from './forest-discovery-detail.js';
import {buildGardenSurface} from './garden-surface.js';
import {gardenSurfaceHeight} from './garden-surface-profile.js';
import {collectGroundContacts} from './ground-contacts.js';
import {koiVariants} from './koi-variants.js';
import {createRareDragonClock} from './rare-dragon-clock.js';
import {finaleState} from './finale-state.js';
import {celestialEffectPosition} from './celestial-effect-state.js';
import {applySeasonFoliage} from './season-foliage.js';
import {applyColour,mountColour,buildBlooms,createNature} from './nature-v34.js';
let natureV34=null;
import {renderPixelRatio,withExistingShadows,createShadowBudget} from './water-render-budget.js';
import {createGardenAudio} from './garden-audio.js';
import {specialDate} from './garden-extras-state.js';
import {createJournalPanel} from './garden-journal.js';
import {createEventSchedule,names as eventNames} from './event-schedule.js';
import {createGardenEvents} from './garden-events.js';
import {isRadianceHeader,normalizeSkyView} from './sky-view-state.js';
import {createSkyExplorer} from './sky-explorer.js';
import {createSeasonParticles} from './season-particles.js';
import {seasonFor,seasonOptions} from './season-state.js';
import {createRenderBudget} from './render-budget.js';
import {skyState,direction} from './bangkok-sky.js';
import {addApprovedModels, addRealismTrees, disposeApprovedModels} from './approved-models.js';
import {photoMaterial,photoReady} from './photo-materials.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Water} from 'three/addons/objects/Water2.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {naturalTree, meadowDetail, groundMaterial, stoneMaterial, normalTexture, pathCenter, flagstone, pondFloor, waterfallDetail, landscapeDetail, applyCaustics} from './natural.js';
import {buildBotanicalTree,buildGardenBorders,gardenRoutes,routeDistance} from './realistic-botany.js';
import {buildCascade,buildKoiSchool,buildPondSurface} from './realistic-water.js';
import {createRealisticLighting} from './realistic-lighting.js';
import {buildWoodlandLife} from './woodland-life.js';
const $=id=>document.getElementById(id),view=$('viewport'),status=$('status');
const configs={
paradise:{name:'F+B · Enchanted Paradise',ground:0x839b58,leaf:0xe8a6b9,leaf2:0xf7d1dc,water:0xe4f5ed,flowers:0xffc6d7,pond:[0,-1,9.2,6.0],bridge:false,trees:4},
sakura:{name:'A · Sakura sanctuary',ground:0x849958,leaf:0xe8a6b9,leaf2:0xf7d1dc,water:0x489c9f,flowers:0xffc6d7,pond:[0,0,6.8,4.4],bridge:true,trees:8},
meadow:{name:'B · Wildflower valley',ground:0x829f50,leaf:0x729943,leaf2:0xa4b968,water:0x4f9292,flowers:0xf4dc7b,pond:[3,-1,5.3,3.5],bridge:false,trees:6},
moon:{name:'C · Maple sanctuary',ground:0x6e845a,leaf:0xb64d35,leaf2:0xd9a543,water:0x397e9d,flowers:0xc6bae7,pond:[0,-.5,7.1,4.8],bridge:true,trees:10}
};
let style='paradise',night=false,playing=true,quality=initialGardenQuality(matchMedia('(pointer: coarse)').matches?'Low':null),world,water,fish=[],crowns=[],drops=[],lanterns=[],elapsed=0,seed=82;
try{quality=initialGardenQuality(localStorage.getItem('garden3d-quality')||(matchMedia('(pointer: coarse)').matches?'Low':null))}catch{}
let canvasVisible=true;const activeClock=createActivityClock(),rareDragonClock=createRareDragonClock();let naturalDragon=false;
function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const V=(x,y,z)=>new T.Vector3(x,y,z),mat=(c,r=.8)=>new T.MeshStandardMaterial({color:c,roughness:r});
const renderBudget=createRenderBudget(),shadowBudget=createShadowBudget();const invalidate=()=>renderBudget.invalidate();const invalidateShadows=()=>{shadowBudget.invalidate();pondSurface?.invalidateCapture();invalidate()};
const caustic={time:{value:0},strength:{value:1}};let aquaticPlants=null,forestEcology=null;let realisticWater=null,waterNormals=[],naturalUpdate=null,fallUpdate=null,cascade=null,wildlife=null,koiSchool=null,pondSurface=null;let renderer;try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})}catch(e){throw Error('WebGL is not available on this device')}
renderer.info.autoReset=false;renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;view.appendChild(renderer.domElement);
const journal=createJournalPanel();const audio=createGardenAudio();
const scene=new T.Scene();const eventSchedule=createEventSchedule(),gardenEvents=createGardenEvents(scene);let seasonMode='auto';try{const saved=localStorage.getItem('garden3d-season');if(saved==='auto'||Object.hasOwn(seasonOptions,saved))seasonMode=saved}catch{};
const seasonParticles=createSeasonParticles(scene);let activeSeason='winter';const pmrem=new T.PMREMGenerator(renderer);const env=new RoomEnvironment();const envTarget=pmrem.fromScene(env,.06);scene.environment=envTarget.texture;scene.environmentIntensity=.28;env.dispose();pmrem.dispose();const camera=new T.PerspectiveCamera(54,1,.1,140),controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enableRotate=true;controls.enablePan=true;controls.screenSpacePanning=true;controls.mouseButtons.LEFT=T.MOUSE.ROTATE;controls.mouseButtons.RIGHT=T.MOUSE.PAN;controls.touches.ONE=T.TOUCH.ROTATE;controls.touches.TWO=T.TOUCH.DOLLY_PAN;controls.enableZoom=true;controls.zoomSpeed=1.05;renderer.domElement.style.touchAction="none";controls.minDistance=.75;controls.maxDistance=54;controls.minPolarAngle=.025;controls.maxPolarAngle=Math.PI*.495;controls.minAzimuthAngle=-Infinity;controls.maxAzimuthAngle=Infinity;controls.rotateSpeed=.65;controls.target.set(0,.4,0);controls.addEventListener('change',invalidate);
const skyExplorer=createSkyExplorer({scene,renderer,controls,view,invalidate});
const navigation=createGardenNavigation({canvas:renderer.domElement,camera,controls,active:()=>!skyExplorer.active&&canvasVisible,invalidate:invalidateShadows,limits:()=>30});
const hemi=new T.HemisphereLight(0xcce5ff,0x777b45,1.7),sun=new T.DirectionalLight(0xffe4b5,3);sun.position.set(-12,18,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:.5,far:65});sun.shadow.bias=-.0005;scene.add(hemi,sun,sun.target);
const skyUniforms={night:{value:0},sunDir:{value:sun.position.clone().normalize()},moonDir:{value:new T.Vector3(-.35,.56,-.75).normalize()},sunVisible:{value:1},moonVisible:{value:1}};
const skyMaterial=new T.ShaderMaterial({uniforms:skyUniforms,side:T.BackSide,depthWrite:false,vertexShader:`
varying vec3 direction;
void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`,fragmentShader:`
uniform float night,sunVisible,moonVisible;uniform vec3 sunDir,moonDir;varying vec3 direction;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(direction);float h=max(d.y,0.);vec3 day=mix(vec3(.72,.84,.88),vec3(.12,.39,.69),pow(h,.55));vec3 evening=mix(vec3(.105,.16,.23),vec3(.009,.02,.062),pow(h,.6));float sd=max(dot(d,sunDir),0.);day+=vec3(.98,.66,.28)*pow(sd,45.)*.13;day+=vec3(1.,.91,.68)*pow(sd,2300.)*1.1*sunVisible;vec2 q=d.xz/max(.14,d.y+.18)*2.3;float n=noise(q)*.55+noise(q*2.03)*.29+noise(q*4.1)*.16;float clouds=smoothstep(.57,.76,n)*smoothstep(.04,.2,h)*(1.-smoothstep(.75,1.,h));day=mix(day,vec3(.91,.92,.91),clouds*.57);vec3 md=moonDir;float moonDist=length(d-md);float disc=(1.-smoothstep(.028,.030,moonDist))*moonVisible;float halo=exp(-moonDist*17.)*moonVisible;float lunar=noise(d.xz*250.)*.17+noise(d.xz*95.)*.14;evening+=vec3(.30,.46,.68)*halo;evening=mix(evening,vec3(.82,.89,1.)*(1.15-lunar),disc);evening=mix(evening,vec3(.24,.35,.51),clouds*.16);vec3 col=mix(day,evening,night);gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}
`});
const skyMesh=new T.Mesh(new T.SphereGeometry(95,32,20),skyMaterial);skyMesh.frustumCulled=false;skyMesh.renderOrder=-100;scene.add(skyMesh);
let lighting=null;
// Scene-linked contact shadows and canopy openings are rebuilt with each garden layout.
const contactPoints=[];
let photoEnvironment=null, disposedEnvironment=false;
// Real outdoor image-based lighting in daylight; keep the authored moonlit night environment.
function usePhotoEnvironment(){if(!night&&photoEnvironment){scene.environment=photoEnvironment.texture;scene.environmentIntensity=.46;}}
async function loadPhotoEnvironment(){
 if(!bundleAssets.hdri){view.dataset.hdri='not-bundled';return;}
 let hdr=null,gen=null;
 try{
  const response=await fetch(new URL('./pbr/daylight.hdr',import.meta.url));
  if(!response.ok)throw Error('HDR unavailable');
  const bytes=await response.arrayBuffer();
  if(!isRadianceHeader(bytes))throw Error('Invalid Radiance HDR header');
  const {HDRLoader}=await import('three/addons/loaders/HDRLoader.js');
  const parsed=new HDRLoader().parse(bytes);
  if(!parsed?.data||!parsed.width||!parsed.height)throw Error('Invalid HDR payload');
  if(disposedEnvironment)return;
  hdr=new T.DataTexture(parsed.data,parsed.width,parsed.height,T.RGBAFormat,parsed.type||T.HalfFloatType);
  hdr.colorSpace=T.LinearSRGBColorSpace;hdr.minFilter=T.LinearFilter;hdr.magFilter=T.LinearFilter;hdr.generateMipmaps=false;hdr.flipY=true;hdr.needsUpdate=true;
  gen=new T.PMREMGenerator(renderer);photoEnvironment=gen.fromEquirectangular(hdr);view.dataset.hdri='on';usePhotoEnvironment();invalidate();
 }catch(error){view.dataset.hdri='fallback';console.warn('Using procedural daylight environment:',error.message);}
 finally{hdr?.dispose();gen?.dispose();}
}
loadPhotoEnvironment();
try{lighting=createRealisticLighting({renderer,scene,sun,hemi,quality,legacySky:skyMesh});}catch(e){console.warn('Enhanced lighting unavailable',e);}

function cameraView(name='garden'){invalidateShadows();skyExplorer.close();const p=configs[style].pond;const targets={garden:[p[0]-p[2]*.32,1.8,p[1]-.35,p[0]+p[2]*.70,4.2,p[1]+p[3]+2.5],walk:[0,1.7,-2,2.6,2.2,13.5],pond:[p[0],.1,p[1],p[0]+3,4.5,p[1]+p[3]+3],waterfall:[p[0]-p[2]-.9,1.65,p[1]-.2,p[0]-p[2]+4.8,3.9,p[1]+6.3],headwater:[p[0]-p[2]-11,2.8,p[1]+.4,p[0]-p[2]-7,6,p[1]+8],grove:[12,2,-6,17,2.8,-1],clearing:[1,3,-13,1,2.4,-19],trees:[-11,3,8.5,-5,3.6,14],path:[0,.4,9,1.8,1.7,12.5],bridge:[p[0],.9,p[1],p[0]+4,3.4,p[1]+6.5],lotus:[p[0]+p[2]*.64,.1,p[1]+p[3]*.45,p[0]+p[2]*.95,2.4,p[1]+p[3]+1.6],maple:[-11,2.7,8.5,-4,3.1,13],ginkgo:[11,3,8.5,4,3.7,13]};const a=targets[name]||targets.garden;controls.minDistance=.75;controls.target.set(...a.slice(0,3));camera.position.set(...a.slice(3));controls.update()}function reset(){navigation.clear();const damping=controls.enableDamping;controls.enableDamping=false;controls.update();cameraView('garden');controls.enableDamping=damping;$('camera-view').value='garden';const overlay=$('canvas-view');if(overlay)overlay.value='garden';}reset();
function mesh(g,m,parent,x=0,y=0,z=0,sx=1,sy=1,sz=1){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function beam(a,b,r1,r2,m,parent){const d=b.clone().sub(a),o=mesh(new T.CylinderGeometry(r2,r1,d.length(),8),m,parent);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
const temp=new T.Object3D();
function inst(g,m,items,parent,shadow=false){const o=new T.InstancedMesh(g,m,items.length);items.forEach((a,i)=>{temp.position.set(a[0],a[1],a[2]);temp.scale.set(a[3],a[4],a[5]);temp.rotation.set(0,a[6]||0,0);temp.updateMatrix();o.setMatrixAt(i,temp.matrix);if(a[7]!=null)o.setColorAt(i,new T.Color(a[7]))});o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
function inPond(x,z,p,pad=0){return ((x-p[0])/(p[2]+pad))**2+((z-p[1])/(p[3]+pad))**2<1}
function tree(x,z,h,c){const g=new T.Group();g.position.set(x,0,z);world.add(g);const bark=mat(0x675344);beam(V(0,0,0),V(.12,h*.75,0),h*.055,h*.025,bark,g);const crown=new T.Group();crown.position.y=h*.57;g.add(crown);const foliage=[];for(let i=0;i<8;i++){const a=i*Math.PI/4+rnd()*.25,r=h*(.17+rnd()*.11),end=V(Math.cos(a)*r,h*(.2+rnd()*.21),Math.sin(a)*r);beam(V(0,0,0),end,h*.025,h*.006,bark,crown);for(let j=0;j<24;j++){const s=h*(.042+rnd()*.055);foliage.push([end.x+(rnd()-.5)*h*.28,end.y+(rnd()-.5)*h*.21,end.z+(rnd()-.5)*h*.28,s*1.4,s*.8,s,rnd()*6,rnd()<.55?c.leaf:c.leaf2])}}inst(new T.IcosahedronGeometry(1,1),mat(0xffffff),foliage,crown,true);crowns.push({o:crown,phase:rnd()*6})}
function rock(x,y,z,r,m){if(style==='paradise'&&y>=0&&y<.12&&!inPond(x,z,configs[style].pond,-.04))contactPoints.push({x,y:0,z,rx:r*1.2,rz:r*.95});const o=mesh(new T.IcosahedronGeometry(1,1),m,world,x,y,z,r*(.9+rnd()*.6),r*(.55+rnd()*.3),r);o.rotation.set(rnd()*.5,rnd()*6,rnd()*.3);return o}
function lantern(x,z){const g=new T.Group();g.position.set(x,0,z);world.add(g);const stone=mat(0x777d72),glow=new T.MeshStandardMaterial({color:0xf5c27e,emissive:0xffb95d,emissiveIntensity:.18});mesh(new T.CylinderGeometry(.3,.37,.14,6),stone,g,0,.07,0);mesh(new T.CylinderGeometry(.14,.18,.65,6),stone,g,0,.42,0);mesh(new T.BoxGeometry(.52,.14,.52),stone,g,0,.8,0);mesh(new T.BoxGeometry(.35,.35,.35),glow,g,0,1.02,0);mesh(new T.ConeGeometry(.48,.33,4),stone,g,0,1.37,0).rotation.y=Math.PI/4;const lamp=new T.PointLight(0xffc879,0,5,2);lamp.position.y=1.03;g.add(lamp);lanterns.push({glow,lamp,group:g})}
function makeFish(p,i){
 const g=new T.Group();markAnimal(g,'koi','Koi '+(i+1));world.add(g);
 const colors=[0xf7e6d4,0xf7f3e5,0x303c43,0x759eb7,0xdab24e,0xd8e8e7],spots=[0xc45033,0xd95d39,0xe8e7d7,0xc67542,0xf3d58a,0xf7ffff];
 const base=new T.Color(colors[i]),patch=new T.Color(spots[i]),dark=new T.Color(0x263239);
 // A continuous tapered body, with pigment following the skin rather than protruding spheres.
 const profile=[[-.47,.018],[-.40,.035],[-.31,.072],[-.20,.122],[-.04,.16],[.11,.171],[.24,.145],[.34,.105],[.41,.045],[.43,.001]].map(([x,r])=>new T.Vector2(r,x));
 const geo=new T.LatheGeometry(profile,40);geo.rotateZ(-Math.PI/2);geo.scale(1,.83,1);
 const pos=geo.attributes.position,pigment=[];for(let k=0;k<pos.count;k++){const x=pos.getX(k),y=pos.getY(k),z=pos.getZ(k),angle=Math.atan2(z,y);const wave=Math.sin(x*22+i*2+angle*1.6)+.63*Math.cos(x*39-angle*3+i)+.24*Math.sin(angle*9+x*51);const blend=T.MathUtils.smoothstep(wave,.24,.53)*T.MathUtils.smoothstep(y,-.10,.035);const c=base.clone().lerp(patch,blend);if(i===1&&wave<-.82&&y>0)c.lerp(dark,.9);const scalePattern=.95+.05*Math.cos(x*145+Math.sin(angle*22)*2);c.multiplyScalar(scalePattern*(.79+.21*T.MathUtils.smoothstep(y,-.12,.10)));pigment.push(c.r,c.g,c.b)}geo.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
 const skin=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.34,clearcoat:.38,clearcoatRoughness:.32});mesh(geo,skin,g);
 const tail=new T.Group();tail.position.x=-.43;g.add(tail);
 const fin=new T.MeshPhysicalMaterial({color:colors[i],side:T.DoubleSide,roughness:.55,transparent:true,opacity:.83,depthWrite:false});
 const sh=new T.Shape();sh.moveTo(0,0);sh.quadraticCurveTo(-.11,.07,-.29,.17);sh.quadraticCurveTo(-.21,0,-.29,-.17);sh.quadraticCurveTo(-.11,-.07,0,0);const tailMesh=mesh(new T.ShapeGeometry(sh,12),fin,tail);tailMesh.castShadow=false;
 const fins=[];for(const sign of [-1,1]){const f=new T.Group();f.position.set(.07,-.045,sign*.105);g.add(f);const outline=new T.Shape();outline.moveTo(0,0);outline.quadraticCurveTo(-.05,.13,-.22,.23*(i===4?1.4:1));outline.quadraticCurveTo(-.23,.08,0,0);const flap=mesh(new T.ShapeGeometry(outline,10),fin,f);flap.rotation.x=sign*Math.PI/2;flap.castShadow=false;fins.push({f,sign});mesh(new T.SphereGeometry(.018,12,8),mat(0x172125),g,.31,.045,sign*.092);mesh(new T.SphereGeometry(.007,8,6),mat(0xbcc4a7),g,.316,.054,sign*.103)}
 const dorsal=new T.Shape();dorsal.moveTo(.12,0);dorsal.quadraticCurveTo(-.07,.13,-.29,.02);dorsal.lineTo(-.21,0);mesh(new T.ShapeGeometry(dorsal,12),fin,g,-.02,.09,0).castShadow=false;
 fish.push({g,tail,fins,phase:i*1.047,p,i});
}
function bridge(p){const g=new T.Group();g.position.set(p[0],0,p[1]);world.add(g);const wood=photoMaterial(mat(0x815439),'wood',1,.4),rail=photoMaterial(mat(0x523b30),'wood',1,2),len=p[3]*2+.8;for(let i=0;i<32;i++){const t=i/31,z=(t-.5)*len,y=.22+Math.sin(Math.PI*t)*.95;mesh(new T.BoxGeometry(1.45,.14,len/31+.035),wood,g,0,y,z).rotation.x=-Math.atan(Math.PI*.95/len*Math.cos(Math.PI*t));if(i%5===0)for(const x of [-.78,.78])mesh(new T.BoxGeometry(.105,.72,.105),rail,g,x,y+.36,z)}for(const x of [-.78,.78]){const pts=Array.from({length:26},(_,i)=>V(x,.91+Math.sin(Math.PI*i/25)*.95,(i/25-.5)*len));mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.065,8,false),rail,g)}}
function dispose(){if(!world)return;natureV34?.dispose();natureV34=null;aquaticPlants=null;forestEcology=null;disposeApprovedModels(world);clearScanShore(world);pondSurface?.dispose();pondSurface=null;koiSchool?.dispose();koiSchool=null;wildlife?.dispose();wildlife=null;cascade?.dispose();cascade=null;fallUpdate=null;if(realisticWater&&realisticWater.parent===world)world.remove(realisticWater);scene.remove(world);const gs=new Set(),ms=new Set();world.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of [].concat(o.material))ms.add(m)});gs.forEach(g=>g.dispose());const ts=new Set();ms.forEach(m=>{for(const k of ['map','normalMap','roughnessMap','bumpMap'])if(m[k]?.isTexture)ts.add(m[k]);m.dispose()});ts.forEach(t=>t.dispose())}
function build(){reviewEvidence.reset();view.dataset.readyFrames='0';view.dataset.pbr='loading';view.dataset.woodlandSpecies='0';view.dataset.meadowBlades='0';view.dataset.pondSurface='loading';view.dataset.koiCount='0';view.dataset.scanShore='loading';view.dataset.koiModel='fallback';view.dataset.waterDistortionTuned='false';dispose();naturalDragon=false;contactPoints.length=0;seed=82;world=new T.Group();scene.add(world);fish=[];crowns=[];drops=[];lanterns=[];const c=configs[style],p=c.pond,real=style==='paradise';naturalUpdate=null;fallUpdate=null;wildlife=null;const routes=real?gardenRoutes(p):[];const pathClear=(x,z)=>real&&(routeDistance(x,z,routes)<.95||inHeadwater(x,z,p));
if(real){const terrain=buildGardenSurface(world,p,quality,groundMaterial());view.dataset.terrainTriangles=String(terrain.triangles);view.dataset.terrain='sculpted';}else{const shape=new T.Shape();shape.moveTo(-15,-14);shape.lineTo(15,-14);shape.lineTo(15,14);shape.lineTo(-15,14);shape.closePath();const hole=new T.Path();hole.absellipse(p[0],-p[1],p[2],p[3],0,Math.PI*2,true);shape.holes.push(hole);mesh(new T.ShapeGeometry(shape,96),mat(c.ground),world).rotation.x=-Math.PI/2;view.dataset.terrain='flat';view.dataset.terrainTriangles='0';}
if(real){buildPondBasin(world,p,quality,applyCaustics(groundMaterial(true),caustic));view.dataset.pondDepth='3';view.dataset.pondSize=String(2*p[2])+' × '+String(2*p[3]);}else{const bottom=mesh(new T.CircleGeometry(1,96),mat(0x344c42),world,p[0],-.63,p[1],p[2],p[3],1);bottom.rotation.x=-Math.PI/2;view.dataset.pondDepth='0.575';}let fallbackGravel=null;if(real){fallbackGravel=pondFloor(world,p,rnd,caustic);landscapeDetail(world,p,quality,pathClear);view.dataset.forestPlants=String(buildBlooms(world,p,quality,pathClear));aquaticPlants=buildPondPlants(world,p,quality);view.dataset.lilyPads=String(aquaticPlants.count);view.dataset.lotusFlowers=String(aquaticPlants.flowers);view.dataset.forestDetails=String(buildForestDiscoveries(world,p,quality,pathClear).count);}
if(real){if(!realisticWater){waterNormals=[normalTexture(0),normalTexture(2.4)];const disk=new T.CircleGeometry(1,128);disk.scale(p[2],p[3],1);realisticWater=new Water(disk,{color:0xffffff,textureWidth:768,textureHeight:768,flowDirection:new T.Vector2(.25,.08),flowSpeed:.012,reflectivity:.014,scale:2.4,clipBias:.002,normalMap0:waterNormals[0],normalMap1:waterNormals[1]});const before=realisticWater.onBeforeRender;realisticWater.onBeforeRender=function(...args){const cfg=this.material.uniforms.config.value;const x=cfg.x,y=cfg.y;try{return withExistingShadows(args[0],()=>before.apply(this,args))}finally{if(!playing){cfg.x=x;cfg.y=y}}};realisticWater.rotation.x=-Math.PI/2;realisticWater.position.set(p[0],-.055,p[1]);realisticWater.castShadow=false;realisticWater.receiveShadow=false;}water=realisticWater;view.dataset.pondSurface='fallback';world.add(water);const owner=world,legacy=water;const staging=new T.Group();buildPondSurface(staging,p,quality).then(next=>{if(world!==owner||!owner.parent){next.dispose();return;}owner.remove(legacy);owner.add(staging);if(fallbackGravel){fallbackGravel.removeFromParent();fallbackGravel.dispose();fallbackGravel.geometry.dispose();fallbackGravel.material.dispose();fallbackGravel=null;}pondSurface=next;next.setWaterStudy($('pond-study').checked);water=next.surface;view.dataset.pondSurface='enhanced';view.dataset.waterDistortionTuned=String(next.surface.userData.distortionTuned);view.dataset.koiWakeShader=String(next.wakeShader);koiSchool?.setShaderWakes(next.wakeShader);next.setKoiWakes(elapsed,koiSchool?.wakeSamples()||[]);next.update(elapsed,night);invalidateShadows();}).catch(error=>console.warn('Enhanced pond fallback',error));}else{const wm=new T.MeshPhysicalMaterial({color:c.water,transparent:true,opacity:.48,roughness:.18,metalness:.15,clearcoat:1,clearcoatRoughness:.15,depthWrite:false,side:T.DoubleSide});const geo=new T.PlaneGeometry(2,2,42,42);const pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),r=Math.max(Math.abs(x),Math.abs(y));const l=Math.hypot(x,y)||1;pos.setXYZ(i,x*r/l*p[2],y*r/l*p[3],0)}geo.computeVertexNormals();water=mesh(geo,wm,world,p[0],-.055,p[1]);water.rotation.x=-Math.PI/2;water.castShadow=false;water.renderOrder=4;}
const stone=real?stoneMaterial():mat(0x858d83);if(real){buildShoreStones(world,p,quality,stone);/* Keep the original seeded sequence for existing plants and tree positions. */for(let i=0;i<90;i++){const a=i/90*Math.PI*2,x=p[0]+Math.cos(a)*p[2];if(Math.abs(x-p[0])<1.1||Math.abs(a-Math.PI)<.16)continue;for(let j=0;j<6;j++)rnd();}}else for(let i=0;i<90;i++){const a=i/90*Math.PI*2;rock(p[0]+Math.cos(a)*p[2],.025,p[1]+Math.sin(a)*p[3],.19+rnd()*.18,stone)}
if(real){for(const [kind,x,z,h] of [['sakura',-11,-9,6.6],['maple',11,-9,5.8],['sakura',-11,8.5,6.2],['ginkgo',11,8.5,6.6]]){let crown;{const staging=new T.Group();try{crown=buildBotanicalTree(staging,kind,x,z,h,rnd,quality);if(!crown?.isObject3D)throw new Error('Invalid botanical crown');world.add(staging)}catch(error){staging.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of [].concat(o.material)){m.map?.dispose();m.bumpMap?.dispose();m.dispose()}}});console.warn('Botanical tree fallback',error);crown=naturalTree(world,kind,x,z,h,rnd,quality)}}crown.parent.position.y=gardenSurfaceHeight(x,z,p);crowns.push({o:crown,phase:rnd()*6})}naturalUpdate=meadowDetail(world,p,rnd,quality,pathClear);buildGardenBorders(world,p,quality,stone);}else{for(let i=0;i<c.trees;i++){const a=i/c.trees*Math.PI*2+.3;tree(Math.cos(a)*11.2,Math.sin(a)*9.8,3.3+rnd()*1.6,c)}
const grass=[],flowers=[],centers=[];for(let i=0;i<2000;i++){const x=(rnd()-.5)*28,z=(rnd()-.5)*25;if(inPond(x,z,p,.9)||Math.abs(x-(style==='meadow'?-5:0))<1.1&&z>p[1]+p[3])continue;const h=.1+rnd()*.25;grass.push([x,h/2,z,.035,h,.055,rnd()*6,rnd()>.5?0x749348:0x557a3b]);if(i%5===0){flowers.push([x,h+.06,z,.12,.045,.12,rnd()*6,i%3===0?0xf7f0d8:i%3===1?c.flowers:0xb3a2d8]);centers.push([x,h+.11,z,.035,.025,.035,0,0xe1b84b])}}
inst(new T.ConeGeometry(1,1,3),mat(0xffffff),grass,world);inst(new T.SphereGeometry(1,8,5),mat(0xffffff),flowers,world);inst(new T.SphereGeometry(1,7,5),mat(0xffffff),centers,world);
for(let i=0;i<23;i++){const z=13-i*.37,x=(style==='meadow'?-5:0)+Math.sin(i*.33)*.32;if(!inPond(x,z,p,.35))mesh(new T.CylinderGeometry(.65,.71,.12,7),stone,world,x,.06,z,1,.6,.62).rotation.y=rnd()*6}
}if(c.bridge){if(real)buildTimberBridge(world,p,quality);else bridge(p);}for(const x of [-2.3,2.3])lantern(x,p[1]+p[3]+2);if(style==='moon'){for(let i=0;i<5;i++)rock(-3+i*.4,0,-.7, .65,stone)}
const wx=p[0]-p[2]+.4,wz=p[1]-.2;for(let i=0;i<(real?0:11);i++)rock(wx-.9+(rnd()-.5)*1.2,.15+i*.19,wz+(rnd()-.5)*1.6,.65+rnd()*.4,stone);
if(real){cascade=buildCascade(world,wx,wz,quality,stone,p);fallUpdate=cascade.update;view.dataset.cascadeSheets=String(cascade.sheetCount);view.dataset.cascadeStreams=String(cascade.streamCount);view.dataset.forestSource=String(cascade.streamSegments||0);view.dataset.cascadeCliff=String(!!cascade.cliff?.isMesh);}const dropMat=new T.MeshStandardMaterial({color:0xbde5e4,transparent:true,opacity:.65,roughness:.2});for(let i=0;i<(real?0:24);i++){const o=mesh(new T.SphereGeometry(.055,6,5),dropMat,world,wx,0,wz,.8,3,.8);o.castShadow=false;drops.push({o,phase:rnd(),x:wx+(rnd()-.5)*.75,z:wz+(rnd()-.5)*.65})}
if(real){try{koiSchool=buildKoiSchool(world,p,quality);koiSchool.setMotionStudy($('pond-study').checked);view.dataset.koiModel='enhanced'}catch(error){console.warn('Koi school fallback',error);for(let i=0;i<8;i++)makeFish(p,i)}}else for(let i=0;i<6;i++)makeFish(p,i);if(real){wildlife=buildWoodlandLife(world,p,quality);wildlife.setPaused(!playing);forestEcology=buildForestEcology(world,p,quality);forestEcology.update(elapsed,night,activeSeason);view.dataset.ecology=JSON.stringify(forestEcology.counts);view.dataset.woodlandSpecies=String(world.userData.woodlandSpecies||0);}view.dataset.dandelionSeeds=String(wildlife?.seedCount||0);view.dataset.birdNests=String(wildlife?.nestCount||0);view.dataset.birdPerches=String(wildlife?.perchCount||0);view.dataset.fireflies=String(wildlife?.fireflyCount||0);view.dataset.foliageBatches=String(applySeasonFoliage(world,activeSeason));view.dataset.meadowBlades=String(world.getObjectByName('Natural meadow grass')?.count||0);view.dataset.edgeGrass=String(world.getObjectByName('Woodland transition grass')?.count||0);view.dataset.woodlandTrees=String(world.userData.woodlandTreeCount||0);view.dataset.woodlandUnderstory=String(world.getObjectByName('Layered woodland understory')?.count||0);let leafBatches=0,curvedTrees=0;world.traverse(o=>{if(o.isMesh&&o.material?.userData?.leafTransmission)leafBatches++;if(o.name==='Curved tapered tree architecture')curvedTrees++});view.dataset.leafTransmissionBatches=String(leafBatches);view.dataset.curvedFeatureTrees=String(curvedTrees);view.dataset.koiCount=String(koiSchool?.count||fish.length);syncDragonControl();
if(real){for(const [x,z] of [[-11,-9],[11,-9],[-11,8.5],[11,8.5]])contactPoints.push({x,y:gardenSurfaceHeight(x,z,p),z,rx:.8,rz:.66});for(const x of [-2.3,2.3])contactPoints.push({x,y:0,z:p[1]+p[3]+2,rx:.48,rz:.48});contactPoints.push(...collectGroundContacts(world,quality));view.dataset.contactShadowVertices=String(lighting?.setContacts(contactPoints,(x,z)=>gardenSurfaceHeight(x,z,p),p)||0);lighting?.setCanopyOpenings([{x:-8,y:5.6,z:-6.2,length:5.2,width:.65},{x:8.3,y:5.1,z:-5.8,length:4.8,width:.52},{x:-8.4,y:4.7,z:6.1,length:4.2,width:.46},{x:8.6,y:5.4,z:6.7,length:4.8,width:.6}]);}else{lighting?.setContacts([]);lighting?.setCanopyOpenings([]);}
applyColour(world);if(real){natureV34=createNature(world,p,quality);view.dataset.fallingFoliage=String(natureV34.count);view.dataset.interactiveDandelions=String(natureV34.heads);}const modelOwner=world;view.dataset.models=bundleAssets.approvedModels?'fallback':'not-bundled';if(bundleAssets.approvedModels&&real&&quality!=='Low'){addApprovedModels(modelOwner,{pond:p,pathClear,quality,isCurrent:()=>world===modelOwner&&!!modelOwner.parent&&!disposedEnvironment}).then(result=>{if(world===modelOwner&&modelOwner.parent){view.dataset.models=result.loaded+'/'+result.requested;invalidateShadows();}}).catch(e=>console.warn('Approved models fallback',e));}
view.dataset.scanShore='loading';if(real&&quality!=='Low'){addScanShore(modelOwner,{pond:p,quality,pathClear,isCurrent:()=>world===modelOwner&&!!modelOwner.parent&&!disposedEnvironment}).then(r=>{if(world===modelOwner&&modelOwner.parent){view.dataset.scanShore=JSON.stringify(r);for(const o of modelOwner.children)if(o.userData.scanShore)o.visible=$('scan-compare').checked;$('scan-status').textContent=`${r.rocks} scanned rocks · ${r.ferns} scanned ferns`;invalidateShadows();}}).catch(e=>{if(world===modelOwner){view.dataset.scanShore='failed';$('scan-status').textContent='Scan load failed — original scene kept';}console.warn('Scanned shoreline fallback',e);});}else view.dataset.scanShore='disabled';
view.dataset.realismTrees=bundleAssets.realismTrees?'fallback':'not-bundled';if(bundleAssets.realismTrees&&real&&quality!=='Low')addRealismTrees(modelOwner,{quality,pond:p,isCurrent:()=>world===modelOwner&&!!modelOwner.parent&&!disposedEnvironment}).then(r=>{if(world===modelOwner&&modelOwner.parent){view.dataset.realismTrees=r.loaded+'/'+r.requested;view.dataset.realismTreeInstances=String(r.instances);view.dataset.realismTreeTriangles=String(r.triangles);invalidateShadows();}}).catch(e=>console.warn('Detailed trees fallback',e));
photoReady().then(r=>{if(world===modelOwner){view.dataset.pbr=r.loaded+'/'+r.requested;const sources={};const seen=new Set();modelOwner.traverse(o=>{for(const m of [].concat(o.material||[])){if(seen.has(m))continue;seen.add(m);const key=m.userData?.materialSource;if(key)sources[key]=(sources[key]||0)+1;}});view.dataset.materialSources=JSON.stringify(sources);view.dataset.curvedWoodlandPaths=String(modelOwner.userData.curvedWoodlandPaths||0);invalidateShadows();}});updateMotion();applyLight();status.textContent=configs[style].name+' · live WebGL';}
function applyLight(){forestEcology?.update(elapsed,night,activeSeason);invalidateShadows();pondSurface?.update(elapsed,night);wildlife?.update(elapsed,night);caustic.strength.value=night?.012:.075;skyUniforms.night.value=night?1:0;if(lighting){lighting.setNight(night,lanterns);usePhotoEnvironment();return;}scene.background=new T.Color(night?0x142b43:0xaccdd9);scene.fog=new T.Fog(night?0x142b43:0xaccdd9,26,68);hemi.color.set(night?0x8ca9d4:0xcce5ff);hemi.groundColor.set(night?0x454e55:0x777b45);scene.environmentIntensity=night?.09:.28;hemi.intensity=night?.55:1.12;sun.position.set(night?-10:-12,night?16:18,night?-21:10);sun.color.set(night?0xadc9ff:0xffe4b5);sun.intensity=night?.65:3.0;renderer.toneMappingExposure=night?.85:1.03;lanterns.forEach(({glow,lamp})=>{glow.emissiveIntensity=night?2:.1;lamp.intensity=night?6:0})}
// Medium balances visual detail with sustained frame rate; High stays at the selected ceiling.
let adaptiveScale=1,slowWindows=0,fastWindows=0,baseRenderRatio=1;
function adaptResolution(fps){
 if(quality!=='Medium'||skyExplorer.active||!Number.isFinite(fps)){slowWindows=fastWindows=0;return;}
 slowWindows=fps<28?slowWindows+1:0;fastWindows=fps>52?fastWindows+1:0;
 let next=adaptiveScale;
 if(slowWindows>=2){next=Math.max(.65,adaptiveScale-.10);slowWindows=fastWindows=0;}
 else if(fastWindows>=3){next=Math.min(1,adaptiveScale+.05);slowWindows=fastWindows=0;}
 if(Math.abs(next-adaptiveScale)<.001)return;
 adaptiveScale=next;const ratio=baseRenderRatio*adaptiveScale;
 renderer.setPixelRatio(ratio);view.dataset.renderRatio=ratio.toFixed(3);
 view.dataset.adaptiveScale=adaptiveScale.toFixed(2);invalidate();
}
let resizeKey='';function resize(){const w=view.clientWidth,h=view.clientHeight;if(w<=0||h<=0)return;const key=[w,h,devicePixelRatio,quality].join('|');if(key===resizeKey)return;resizeKey=key;invalidateShadows();seasonParticles.setQuality(quality);gardenEvents.setQuality(quality);adaptiveScale=1;slowWindows=fastWindows=0;baseRenderRatio=renderPixelRatio(w,h,devicePixelRatio,quality);const ratio=baseRenderRatio;renderer.setPixelRatio(ratio);view.dataset.renderRatio=ratio.toFixed(3);view.dataset.adaptiveScale='1.00';renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();skyExplorer.resize(w,h);renderer.shadowMap.enabled=quality!=='Low';lighting?.setQuality(quality);}
let resizeFrame=0;const resizeObserver=new ResizeObserver(()=>{if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;resize()})});resizeObserver.observe(view);
document.querySelectorAll('[data-style]').forEach(b=>b.addEventListener('click',()=>{style=b.dataset.style;document.querySelectorAll('[data-style]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('saved').textContent='';build();cameraView($('camera-view').value)}));
// Bangkok garden clock: automatic real time, manual preview, explicit lighting override.
let clockMode='auto',previewDate=null,lightOverride=null;
const clockFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const clockBar=document.createElement('div');clockBar.className='controls';clockBar.style.flexWrap='wrap';
clockBar.innerHTML='<button type="button" id="clock-auto" aria-pressed="true">Live Bangkok time</button><label>Preview date <input id="clock-date" type="date"></label><label>Time (ICT) <input id="clock-time" type="time" step="60"></label><button type="button" id="clock-preview">Apply preview</button><output id="clock-display" aria-live="off"></output><label>Season <select id="garden-season"><option value="auto">Auto (Bangkok)</option><option value="spring">Spring</option><option value="summer">Summer</option><option value="rain">Rainy</option><option value="autumn">Autumn</option><option value="winter">Winter</option></select></label><output id="season-display"></output><output id="sky-position" aria-live="off"></output>';
const embeddedClock=document.documentElement.dataset.embedded==='true';
const embeddedSky=embeddedClock ? document.querySelector('.sky-controls') : null;
if(embeddedClock){
  const followsView=node=>node && node.parentNode===view.parentNode &&
    (view.compareDocumentPosition(node)&Node.DOCUMENT_POSITION_FOLLOWING);
  const primary=document.querySelector('.garden-primary-controls');
  const anchors=[view,primary,embeddedSky].filter(node=>node===view||followsView(node));
  const anchor=anchors.reduce((last,node)=>
    last.compareDocumentPosition(node)&Node.DOCUMENT_POSITION_FOLLOWING ? node : last);
  anchor.after(clockBar);
} else (document.getElementById('review-panel')||view.parentNode).appendChild(clockBar);
$('garden-season').value=seasonMode;
$('garden-season').onchange=e=>{seasonMode=e.target.value;try{localStorage.setItem('garden3d-season',seasonMode)}catch{};tickGardenClock();};
function clockParts(date){return Object.fromEntries(clockFormat.formatToParts(date).map(p=>[p.type,p.value]));}
function setGardenNight(value){const changed=night!==value;night=value;$('day').setAttribute('aria-pressed',String(!night));$('night').setAttribute('aria-pressed',String(night));if(changed)applyLight();}
let renderedSkyKey='',eventCelestial=null,lastClockLabel='',lastSeasonLabel='';
function tickGardenClock(){
 const date=clockMode==='preview'&&previewDate?previewDate:new Date(),p=clockParts(date),state=skyState(date,lightOverride);
 const clockLabel=p.day+'/'+p.month+'/'+p.year+' '+p.hour+':'+p.minute+':'+p.second+' ICT · '+(clockMode==='auto'?'Live':'Preview')+(state.manual?' · Manual light':'');if(clockLabel!==lastClockLabel){$('clock-display').textContent=clockLabel;lastClockLabel=clockLabel;}
 eventCelestial=state;setGardenNight(state.night);
 const nextSeason=seasonFor(date,seasonMode);if(nextSeason!==activeSeason||view.dataset.season!==nextSeason){activeSeason=nextSeason;forestEcology?.update(elapsed,night,activeSeason);view.dataset.season=nextSeason;seasonParticles.setSeason(nextSeason);view.dataset.foliageBatches=String(applySeasonFoliage(world,nextSeason));invalidate();}
 const seasonLabel=seasonOptions[nextSeason].label+' · '+seasonOptions[nextSeason].description;if(seasonLabel!==lastSeasonLabel){$('season-display').textContent=seasonLabel;lastSeasonLabel=seasonLabel;}
 audio.setEnvironment(activeSeason,night,playing&&canvasVisible);const special=specialDate(date);const liveSpecial=clockMode==='auto'&&lightOverride===null;if(special&&liveSpecial)journal.discover(special);const msg=special?(special==='birthday'?'Happy birthday · Garden of wishes':'Happy garden anniversary')+(liveSpecial?'':' · Calendar preview'):'';if($('special-date').textContent!==msg)$('special-date').textContent=msg;
 const skyKey=[Math.floor(date.getTime()/60000),state.night,state.manual,state.sunVisible,state.moonVisible].join('|');view.dataset.skyTime=date.toISOString();if(skyKey===renderedSkyKey)return;renderedSkyKey=skyKey;
 const solar=direction(state.solar),lunar=direction(state.lunar);
 skyUniforms.sunDir.value.set(...solar);skyUniforms.moonDir.value.set(...lunar);
 skyUniforms.sunVisible.value=Number(state.sunVisible);skyUniforms.moonVisible.value=Number(state.moonVisible);
 lighting?.setCelestial?.({solar,lunar,sunVisible:state.sunVisible,moonVisible:state.moonVisible});
 view.dataset.lightDirection=JSON.stringify(sun.position.clone().normalize().toArray());view.dataset.directLight=sun.intensity.toFixed(3);invalidateShadows();
 skyExplorer.setCelestial(state,date);
 const describe=(name,pos,visible)=>name+' '+pos.az.toFixed(1)+'° az / '+pos.alt.toFixed(1)+'° alt'+(visible?'':' (not shown)');
 $('sky-position').textContent=describe('Sun',state.solar,state.sunVisible)+' · '+describe('Moon',state.lunar,state.moonVisible)+' · Approximate Bangkok sky';
 invalidate();
 view.dataset.skyTime=date.toISOString();view.dataset.sunAz=state.solar.az.toFixed(2);view.dataset.sunAlt=state.solar.alt.toFixed(2);view.dataset.moonAz=state.lunar.az.toFixed(2);view.dataset.moonAlt=state.lunar.alt.toFixed(2);view.dataset.sunVisible=String(state.sunVisible);view.dataset.moonVisible=String(state.moonVisible);
}
function resetClockInputs(){const p=clockParts(new Date());$('clock-date').value=p.year+'-'+p.month+'-'+p.day;$('clock-time').value=p.hour+':'+p.minute;}
resetClockInputs();
$('clock-auto').onclick=()=>{clockMode='auto';previewDate=null;lightOverride=null;$('clock-auto').setAttribute('aria-pressed','true');resetClockInputs();tickGardenClock();};
$('clock-preview').onclick=()=>{const d=$('clock-date').value,t=$('clock-time').value;if(!d||!t)return;const candidate=new Date(d+'T'+t+':00+07:00');if(!Number.isFinite(candidate.getTime()))return;previewDate=candidate;clockMode='preview';lightOverride=null;$('clock-auto').setAttribute('aria-pressed','false');tickGardenClock();};
for(const id of ['day','night'])$(id).onclick=()=>{lightOverride=id==='night';setGardenNight(lightOverride);tickGardenClock();};
const clockTimer=setInterval(tickGardenClock,1000);
window.addEventListener('pagehide',e=>{if(!e.persisted)clearInterval(clockTimer)});

// Keep motion controls visible even when the canvas occupies the mobile viewport.
const motionOverlay=document.createElement('button');
motionOverlay.id='canvas-motion';motionOverlay.type='button';
motionOverlay.className='live-motion-button';
// A primary action in the top bar, never under the camera toolbar.
$('review-tour').before(motionOverlay);
const motionReadout=document.createElement('output');motionReadout.id='live-motion-status';motionReadout.setAttribute('aria-live','off');view.appendChild(motionReadout);
let frameFault=null,frameStage='initializing';
const resetOverlay=document.createElement('button');resetOverlay.id='canvas-reset';resetOverlay.type='button';resetOverlay.className='canvas-reset';resetOverlay.textContent='Reset view';resetOverlay.setAttribute('aria-label','Reset garden camera view');resetOverlay.onclick=()=>{reset();renderer.domElement.focus({preventScroll:true})};const cameraToolbar=document.createElement('div');cameraToolbar.className='canvas-camera-toolbar';const canvasView=$('camera-view').cloneNode(true);canvasView.id='canvas-view';canvasView.setAttribute('aria-label','Change camera view');canvasView.value=$('camera-view').value;canvasView.onchange=()=>{$('camera-view').value=canvasView.value;$('camera-view').dispatchEvent(new Event('change'));};cameraToolbar.append(canvasView,resetOverlay);view.appendChild(cameraToolbar);
function syncMotionControls(){
 $('motion').textContent=playing?'Pause':'Play';
 motionOverlay.textContent=frameFault?'Retry animation':playing?'Pause live motion':'Start live motion';
 motionOverlay.setAttribute('aria-label',playing?'Pause garden animation':'Play garden animation');
 view.dataset.motionPreference=playing?'play':'pause';
}
function setMotion(next){if(playing===next)return;playing=next;invalidate();wildlife?.setPaused?.(!playing);syncMotionControls();audio.setEnvironment(activeSeason,night,playing&&canvasVisible);activeClock.reset();syncDragonControl();updateEvents()}
function toggleMotion(){if(frameFault){frameFault=null;delete view.dataset.frameError;activeClock.reset();invalidateShadows();syncMotionControls();liveLoop.retry();return;}setMotion(!playing);}
syncMotionControls();$('motion').onclick=toggleMotion;motionOverlay.onclick=toggleMotion;
$('reset').onclick=reset;$('camera-view').onchange=e=>{cameraView(e.target.value);canvasView.value=e.target.value;journal.discover(style==='paradise'&&e.target.value==='bridge'?'pond':e.target.value)};$('quality').value=quality;$('quality').onchange=e=>{quality=e.target.value;try{localStorage.setItem('garden3d-quality',quality)}catch{}resize();if(style==='paradise')build()};
function syncDragonControl(){const button=$('dragon-preview');if(!button)return;const state=koiSchool?.dragonState?.();button.disabled=!koiSchool?.triggerDragon;$('dragon-variant').disabled=button.disabled||!!state?.active;button.textContent=state?.active?'Cancel dragon preview':'Preview koi → dragon';view.dataset.dragon=state?.active?state.name:'idle';view.dataset.dragonStage=state?.stage||'idle';$('dragon-note').textContent=state?.active?(state.name+' · '+(naturalDragon?'Rare encounter · ':'Preview · ')+(playing?state.stage:'Paused — press Play to continue')):koiSchool?.triggerDragon?'Procedural dragon preview · eight koi variants':'Available in F+B garden';}
for(const [i,[name]] of koiVariants.entries())$('dragon-variant').add(new Option(name,String(i)));
$('dragon-preview').onclick=()=>{if(!koiSchool)return;if(koiSchool.dragonState().active){naturalDragon=false;koiSchool.cancelDragon(elapsed);}else{naturalDragon=false;const choice=$('dragon-variant').value;if(!koiSchool.triggerDragon(elapsed,choice==='auto'?null:Number(choice)))return;setMotion(true);cameraView('waterfall');$('camera-view').value='waterfall';canvasView.value='waterfall';view.scrollIntoView({block:'center',behavior:'auto'});}syncDragonControl();invalidate();};
function updateEvents(dt=0){const manualDragon=!!koiSchool?.dragonState().active&&!naturalDragon;const state=eventSchedule.tick(dt,{playing,visible:!document.hidden&&canvasVisible,night,livePaused:manualDragon});const e=state.active;journal.event(e);const finale=finaleState(e);$('finale-detail').hidden=!finale;if(finale){const title=finale.title+' · '+finale.text;if($('finale-chapter').textContent!==title)$('finale-chapter').textContent=title;$('finale-progress').value=finale.fraction;const time=Math.floor(e.age)+' / '+e.duration+' seconds'+(e.replay?' · Replay':e.preview?' · compressed preview':'');if($('finale-time').textContent!==time)$('finale-time').textContent=time;}gardenEvents.update(e,configs[style].pond,!playing,eventCelestial);view.dataset.event=e?.kind||'idle';const label=e?(eventNames[e.kind]+(e.replay?' · Replay '+e.minute+' min':e.preview?' · Preview':' · Minute '+e.minute)+(!playing?' · Paused — press Play to continue':'')):'No active event';if($('event-status').textContent!==label)$('event-status').textContent=label;const clock=Math.floor(state.elapsed/60)+'m '+Math.floor(state.elapsed%60)+'s';if($('event-clock').textContent!==clock)$('event-clock').textContent=clock;$('event-stop').disabled=!e;$('event-sky-focus').disabled=!celestialEffectPosition(e?.kind,eventCelestial);}
$('event-preview').onclick=()=>{eventSchedule.show($('event-kind').value,Number($('finale-minute').value));setMotion(true);updateEvents();invalidate();view.scrollIntoView({block:'center',behavior:'auto'})};
$('event-stop').onclick=()=>{eventSchedule.stop();updateEvents();invalidate()};
$('event-sky-focus').onclick=()=>{const target=celestialEffectPosition(eventSchedule.snapshot().active?.kind,eventCelestial);if(target){skyExplorer.focus(target);view.scrollIntoView({block:'center',behavior:'auto'});}};
journal.setReplayHandler(minute=>{if(!journal.canReplay(minute))return;if(eventSchedule.replay(night?'finalenight':'finaleday',minute)){setMotion(true);updateEvents();invalidate();view.scrollIntoView({block:'center',behavior:'auto'});}});
// A click/tap on a visible lantern (not a drag) unlocks a garden secret.
const secretRay=new T.Raycaster(),secretPointer=new T.Vector2();secretRay.params.Points.threshold=.10;let secretDown=null;const animalNotice=document.createElement('div');animalNotice.className='animal-notice';animalNotice.setAttribute('role','status');animalNotice.hidden=true;view.appendChild(animalNotice);let animalNoticeUntil=0;
renderer.domElement.addEventListener('pointerdown',e=>{secretDown=e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId}:null});
renderer.domElement.addEventListener('pointercancel',()=>{secretDown=null});
renderer.domElement.addEventListener('pointerup',e=>{const d=secretDown;secretDown=null;if(!d||d.id!==e.pointerId||Math.hypot(d.x-e.clientX,d.y-e.clientY)>7||skyExplorer.active||!world)return;const box=renderer.domElement.getBoundingClientRect();if(!box.width||!box.height)return;secretPointer.set((e.clientX-box.left)/box.width*2-1,1-(e.clientY-box.top)/box.height*2);secretRay.setFromCamera(secretPointer,camera);const hits=secretRay.intersectObjects(world.children,true).filter(x=>visibleInTree(x.object));if(natureV34?.pick(secretRay.ray,hits,elapsed)){setMotion(true);animalNotice.textContent='Dandelion · Make a wish!';animalNotice.hidden=false;animalNoticeUntil=performance.now()+4000;view.dataset.lastInteraction='dandelion';journal.discover('dandelion');invalidate();return;}const animalHit=hits.find(x=>findAnimal(x.object));if(animalHit){const animal=findAnimal(animalHit.object);const blocker=hits.find(x=>x.distance<animalHit.distance-.04&&!findAnimal(x.object)&&x.object.isMesh&&!x.object.material?.transparent&&x.object.name!=='Planar pond reflection and refraction');if(!blocker){reactAnimal(animal,elapsed,animalHit.instanceId??(animal.isPoints?animalHit.index:-1));animalNotice.textContent=animal.userData.animal.label+(playing?' · Hello!':' · Press Play to see the response');animalNotice.hidden=false;animalNoticeUntil=performance.now()+4000;view.dataset.lastAnimal=animal.userData.animal.kind;invalidate();return;}}const hit=hits.find(x=>x.object.isMesh);if(!hit)return;let o=hit.object;while(o){if(lanterns.some(l=>l.group===o)){if(journal.discover('lantern')){$('special-date').textContent='A little light for your journey';invalidate();}break}o=o.parent}});
$('save').onclick=()=>{try{localStorage.setItem('garden3d-review-choice',style);$('saved').textContent='Saved: '+configs[style].name+' (local only)'}catch{$('saved').textContent='Storage unavailable; note your choice manually.'}};
function updateMotion(){setGardenWindTime(elapsed);if(natureV34)view.dataset.foliageWaterImpacts=String(natureV34.update(elapsed));aquaticPlants?.update(elapsed);forestEcology?.update(elapsed,night,activeSeason);seasonParticles.update(elapsed,night);koiSchool?.setShaderWakes(!!pondSurface?.wakeShader);koiSchool?.update(elapsed);pondSurface?.setKoiWakes(elapsed,koiSchool?.wakeSamples()||[]);pondSurface?.update(elapsed,night,koiSchool?.dragonState().active);if(view.dataset.dragon!==(koiSchool?.dragonState?.().name||'idle')||view.dataset.dragonStage!==(koiSchool?.dragonState?.().stage||'idle'))syncDragonControl();lighting?.update(elapsed);wildlife?.update(elapsed,night);caustic.time.value=elapsed;crowns.forEach(({o,phase})=>{o.rotation.z=Math.sin(elapsed*.7+phase)*.025;o.rotation.x=Math.cos(elapsed*.55+phase)*.018});fish.forEach(({g,tail,fins,p,phase,i})=>{const a=elapsed*(.25+i*.014)+phase,rx=p[2]*(.46+i*.035),rz=p[3]*(.49+i*.025);g.position.set(p[0]+Math.cos(a)*rx,-.21+Math.sin(elapsed*.8+phase)*.026+reactionPulse(g,elapsed)*.08,p[1]+Math.sin(a)*rz);g.rotation.y=-Math.atan2(Math.cos(a)*rz,-Math.sin(a)*rx);tail.rotation.y=Math.sin(elapsed*6+phase)*.42;g.rotation.z=Math.sin(elapsed*3+phase)*.025;fins.forEach(({f,sign})=>{f.rotation.y=sign*(.18+Math.sin(elapsed*4.2+phase)*.23)})});drops.forEach(({o,phase,x,z})=>{const f=(elapsed*.9+phase)%1;o.position.set(x+f*.3,2*(1-f)+.04,z)});if(naturalUpdate)naturalUpdate(elapsed);if(fallUpdate)fallUpdate(elapsed);if(water!==realisticWater&&!pondSurface){const a=water.geometry.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,Math.sin(a.getX(i)*2+elapsed*2)*Math.cos(a.getY(i)*2-elapsed)*.019);a.needsUpdate=true;water.geometry.computeVertexNormals()}}
// Live scene entrance/review; strict asset QA is still required for recordings.
let tour=null,recording=null;
const entrance=createEntrance({reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});
const cancelEntrance=()=>entrance.cancel();
const tourButton=$('review-tour'),recordButton=$('review-record'),tourStatus=$('review-tour-status');
function finishRecording(){if(recording&&recording.rec.state!=='inactive')recording.rec.stop();}
function stopTour(message='Review stopped'){
 if(!tour)return;const saved=tour;tour=null;controls.enabled=saved.controls;controls.enableDamping=saved.damping;controls.minDistance=saved.minDistance;
 lightOverride=saved.lightOverride;tickGardenClock();if(!saved.playing)setMotion(false);performanceReview.reset();tourButton.textContent='Play animation review';tourButton.setAttribute('aria-pressed','false');tourStatus.textContent=message;finishRecording();invalidateShadows();
}
const reviewEvidence=createReviewEvidence();
function reviewOptions(){return {style,quality,scanEnabled:$('scan-compare').checked,pondEnabled:$('pond-study').checked,skyOnly:skyExplorer.active};}
function currentReviewReadiness(){return reviewReadiness(view.dataset,reviewOptions());}
function startTour({entranceMode=false}={}){
 cancelEntrance();
 if(tour){stopTour();return false;}
 const gate=currentReviewReadiness();if(!gate.ready&&!entranceMode){setMotion(true);tourStatus.textContent='Live motion enabled. Guided review pending: '+gate.problems.join(' · ');return false;}
 skyExplorer.close();navigation.clear();
 tour={entranceMode,shots:reviewShots(configs[style].pond),seconds:0,shot:-1,controls:controls.enabled,damping:controls.enableDamping,minDistance:controls.minDistance,lightOverride,playing};
 controls.enabled=false;controls.enableDamping=false;controls.minDistance=.1;setMotion(true);performanceReview.reset();tourButton.textContent=entranceMode?'Skip intro':'Stop review';tourButton.setAttribute('aria-pressed','true');updateTour(0);invalidateShadows();return true;
}
function updateTour(dt){
 if(!tour)return;const s=sampleReview(tour.shots,tour.seconds+=Math.max(0,dt));
 if(s.index!==tour.shot){tour.shot=s.index;lightOverride=s.night;tickGardenClock();invalidateShadows();}
 camera.position.set(...s.position);controls.target.set(...s.target);camera.lookAt(controls.target);invalidate();
 tourStatus.textContent=`${s.index+1}/${s.total} · ${s.label} · ${Math.floor(s.elapsed)}/${s.duration}s`;
 if(s.done)tour.completed=true; // Restore the scene only after the final night frame has rendered.
}
tourButton.onclick=()=>startTour();
recordButton.onclick=()=>{
 if(recording){finishRecording();return;}
 const gate=currentReviewReadiness();if(!gate.ready){tourStatus.textContent=gate.problems.join(' · ');return;}
 if(!renderer.domElement.captureStream||typeof MediaRecorder==='undefined'){tourStatus.textContent='Canvas video recording is unavailable in this browser';return;}
 try{
  const stream=renderer.domElement.captureStream(30),mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
  let rec;try{rec=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:6000000}:undefined);}catch(e){stream.getTracks().forEach(t=>t.stop());throw e;}
  const chunks=[];recording={rec,stream};recordButton.textContent='Save clip';rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());recording=null;recordButton.textContent='Record review';if(!chunks.length){tourStatus.textContent='No video frames captured';return;}const blob=new Blob(chunks,{type:rec.mimeType||'video/webm'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='EnchantedValley-animation-review.'+(blob.type.includes('mp4')?'mp4':'webm');a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);};rec.onerror=()=>{finishRecording();tourStatus.textContent='Video recording failed';};rec.start(1000);if(!tour)startTour();
 }catch(e){tourStatus.textContent='Recording unavailable: '+e.message;}
};
renderer.domElement.addEventListener('pointerdown',()=>{cancelEntrance();if(tour)stopTour();},{capture:true});
renderer.domElement.addEventListener('wheel',()=>{cancelEntrance();if(tour)stopTour();},{capture:true,passive:true});
window.addEventListener('keydown',e=>{if(['Escape','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){cancelEntrance();if(tour)stopTour();}},{capture:true});
$('review-settings').addEventListener('click',()=>{cancelEntrance();if(tour?.entranceMode)stopTour();},{capture:true});
for(const id of ['reset','camera-view','canvas-view','quality','day','night','sky-toggle','motion','canvas-motion','dragon-preview'])$(id)?.addEventListener('click',()=>{cancelEntrance();if(tour)stopTour();},{capture:true});
$('camera-view').addEventListener('change',()=>{cancelEntrance();if(tour)stopTour();},{capture:true});
$('quality').addEventListener('change',()=>{cancelEntrance();if(tour)stopTour();},{capture:true});
document.querySelectorAll('[data-style]').forEach(b=>b.addEventListener('click',()=>{cancelEntrance();if(tour)stopTour();},{capture:true}));
window.addEventListener('pagehide',()=>{if(tour)stopTour();finishRecording();});
let frameProbe=createFrameProbe(renderer),gpuMs=null;
const performanceReview=createPerformanceReview();let performanceUpdate=0;
window.dispatchEvent(new CustomEvent('garden:loading-stage',{detail:'Growing the forest and preparing the waterfall…'}));
build();resize();tickGardenClock();updateEvents();window.dispatchEvent(new CustomEvent('garden:loading-stage',{detail:'Rendering the first view…'}));let measureStart=performance.now(),frames=0,renderedFrames=0,wasHidden=false,contextLost=false;
const viewportObserver=new IntersectionObserver(entries=>{const entry=entries.at(-1);if(!entry)return;const visible=view.clientWidth>0&&view.clientHeight>0;if(canvasVisible!==visible){canvasVisible=visible;activeClock.reset();audio.setEnvironment(activeSeason,night,playing&&canvasVisible);if(canvasVisible)invalidate();}view.dataset.inView=String(canvasVisible);},{threshold:0});viewportObserver.observe(view);
function visibilityChanged(){performanceReview.reset();activeClock.reset();invalidate();}
document.addEventListener('visibilitychange',visibilityChanged);
function renderLiveFrame(now){frameStage='visibility';if(!animalNotice.hidden&&now>animalNoticeUntil)animalNotice.hidden=true;
 const visible=!document.hidden&&!contextLost&&view.clientWidth>0&&view.clientHeight>0;
 const motionState=contextLost?'context-lost':!visible?'offscreen':playing?'running':'paused';if(view.dataset.motionState!==motionState)view.dataset.motionState=motionState;
 const activeDt=activeClock.sample(now,visible,playing); // Absolute-time animation must not slow down below 10 FPS.
 if(!visible){motionReadout.textContent=contextLost?'Graphics context lost':'Hidden / inactive';performanceReview.reset();measureStart=now;frames=0;wasHidden=true;slowWindows=fastWindows=0;return;}
 if(wasHidden){wasHidden=false;invalidate();}
 frameStage='events';if(playing)updateEvents(activeDt);
 if(skyExplorer.active&&view.dataset.skyExplorer==='on')journal.discover('sky');
 frameStage='camera';if(tour){updateTour(activeDt);}else if(!skyExplorer.active){navigation.update(now);controls.update();}else navigation.clear();
 if(!renderBudget.consume({playing,visible:true}))return;
 frameStage='animation';if(playing){
  elapsed+=activeDt;
  const eligible=style==='paradise'&&!skyExplorer.active&&['pond','garden'].includes($('camera-view').value)&&$('rare-dragon').checked&&!!koiSchool;
  const activeEvent=eventSchedule.snapshot().active,manualDragon=!!koiSchool?.dragonState().active&&!naturalDragon;
  if(rareDragonClock.tick(activeDt,{eligible:eligible&&!activeEvent?.preview&&!manualDragon,busy:!!activeEvent||!!koiSchool?.dragonState().active})){naturalDragon=koiSchool.triggerDragon(elapsed);syncDragonControl();}
  const previousDragon=koiSchool?.dragonState();updateMotion();
  if(naturalDragon&&previousDragon?.active&&!koiSchool?.dragonState().active){if(eligible)journal.discover('dragon:'+previousDragon.name);naturalDragon=false;}
 }
 if(!skyExplorer.active){for(const {o} of crowns)o.userData.updateLOD?.(camera);}
 frameStage='WebGL render';const sample=frameProbe.measure(()=>{
  if(skyExplorer.active)skyExplorer.render(lighting?.sky||skyMesh,gardenEvents.skyGroup);
  else {renderer.shadowMap.needsUpdate=shadowBudget.consume(now,{quality,playing,visible:true});renderer.render(scene,camera);}
 });
 if(sample.gpuMs!==null)gpuMs=sample.gpuMs;
 frames++;renderedFrames++;frameStage='frame diagnostics';
 motionReadout.textContent=(playing?'LIVE':'PAUSED')+' · '+elapsed.toFixed(1)+' s · frame '+renderedFrames;
 if(playing){performanceReview.record(now);if(now-performanceUpdate>=1000){performanceUpdate=now;const p=performanceReview.snapshot();if(p){view.dataset.frameReview=JSON.stringify(p);$('performance-review').textContent=`${p.fps.toFixed(1)} FPS · mean ${p.meanMs.toFixed(1)} ms · p95 ${p.p95Ms.toFixed(1)} ms · >50 ms: ${p.over50Ms}/${p.samples}`;}}}else{performanceReview.reset();$('performance-review').textContent='Paused — no frame statistics';}
 view.dataset.renderFrames=String(renderedFrames);view.dataset.animationTime=elapsed.toFixed(3);
 view.dataset.readyFrames=String(reviewEvidence.complete(view.dataset,reviewOptions(),[style,quality,$('scan-compare').checked,$('pond-study').checked,skyExplorer.active].join('|')));
 if(reviewEvidence.frames===1)invalidate();
 if(renderedFrames===1)window.dispatchEvent(new Event('garden:first-frame'));
 if(entrance.frame(now,{assetsReady:currentReviewReadiness().ready,playing}))startTour({entranceMode:true});
 if(tour?.completed)stopTour('Review completed — use camera controls to inspect again');
 // Renderer counters describe the completed frame; object counts are not VRAM bytes.
 if(renderedFrames===1||!playing||now-measureStart>=2000){const info=renderer.info;view.dataset.renderStats=JSON.stringify({scope:'all render passes per frame',pondCaptures:pondSurface?.captures??null,calls:info.render.calls,triangles:info.render.triangles,points:info.render.points,renderSubmitMs:Math.round(sample.cpuMs*100)/100,gpuMs:gpuMs===null?null:Math.round(gpuMs*100)/100,geometries:info.memory.geometries,textures:info.memory.textures,pixelRatio:renderer.getPixelRatio(),width:renderer.domElement.width,height:renderer.domElement.height});}
 const detail=(view.dataset.pbr?' · PBR '+view.dataset.pbr:'')+(view.dataset.hdri==='on'&&!night?' · HDRI':'')+' · Extra models '+view.dataset.models+' · '+($('scan-status')?.textContent||'Scans pending');
 if(!playing){status.textContent=configs[style].name+' · '+quality+' · Paused'+detail;measureStart=now;frames=0;slowWindows=fastWindows=0;}
 else if(now-measureStart>=2000){const fps=frames*1000/(now-measureStart);status.textContent=configs[style].name+' · '+quality+' · '+Math.round(fps)+' FPS'+(adaptiveScale<.999?' · Adaptive '+Math.round(adaptiveScale*100)+'%':'')+detail;adaptResolution(fps);measureStart=now;frames=0;}
}
const liveLoop=createLiveFrameLoop({request:cb=>requestAnimationFrame(cb),cancel:id=>cancelAnimationFrame(id),frame:renderLiveFrame,onFault:error=>{frameFault=error;const msg=frameStage+': '+(error?.message||String(error));view.dataset.frameError=msg;motionReadout.textContent='ANIMATION ERROR · '+msg;status.textContent='Animation stopped — '+msg;syncMotionControls();window.dispatchEvent(new CustomEvent('garden:loading-fault',{detail:error}));console.error('Garden frame failed',error);}});liveLoop.start();
window.addEventListener('pagehide',e=>{if(e.persisted)return;disposedEnvironment=true;photoEnvironment?.dispose();liveLoop.stop();frameProbe.dispose();viewportObserver.disconnect();resizeObserver.disconnect();document.removeEventListener('visibilitychange',visibilityChanged);navigation.dispose();skyExplorer.dispose();controls.dispose();dispose();if(realisticWater){realisticWater.geometry.dispose();realisticWater.material.dispose();waterNormals.forEach(t=>t.dispose())}audio.dispose();gardenEvents.dispose();seasonParticles.dispose();lighting?.dispose();skyMesh.geometry.dispose();skyMaterial.dispose();envTarget.dispose();renderer.dispose()});
renderer.domElement.addEventListener('garden-review-frame',invalidate);
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;reviewEvidence.reset();view.dataset.readyFrames='0';if(tour)stopTour('Graphics context lost');frameProbe.dispose();gpuMs=null;activeClock.reset();audio.setEnvironment(activeSeason,night,false);status.textContent='Graphics context lost. Reload this review page if the scene does not recover.'});renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;frameProbe=createFrameProbe(renderer);pondSurface?.invalidateCapture();activeClock.reset();audio.setEnvironment(activeSeason,night,playing&&canvasVisible);invalidateShadows();status.textContent=configs[style].name+' · live WebGL'});
for(const id of ['scan-compare','pond-study'])$(id).addEventListener('change',()=>{if(tour)stopTour();reviewEvidence.reset();view.dataset.readyFrames='0';invalidate();});
$('scan-compare').addEventListener('change',()=>{if(world)for(const o of world.children)if(o.userData.scanShore)o.visible=$('scan-compare').checked;invalidateShadows();invalidate();});

$('pond-study').addEventListener('change',()=>{const enabled=$('pond-study').checked;pondSurface?.setWaterStudy(enabled);koiSchool?.setMotionStudy(enabled);pondSurface?.update(elapsed,night,koiSchool?.dragonState().active);koiSchool?.update(elapsed);invalidateShadows();invalidate();});

$('quality').addEventListener('change',()=>performanceReview.reset());
$('ground-variation').addEventListener('change',()=>{groundMixUniform.value=$('ground-variation').checked?1:0;invalidate();});

for(const kind of ['bark','leaf','grass','petal'])$('relief-'+kind).addEventListener('input',e=>{setVegetationRelief(kind,Number(e.target.value)/100);invalidate();});

mountColour(invalidate);
