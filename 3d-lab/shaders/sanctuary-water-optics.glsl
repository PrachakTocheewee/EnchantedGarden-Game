// World metres. Linear-light colours. Separate from V36 until integration QA.
float sat(float x){return clamp(x,0.,1.);}
float smooth01(float x){x=sat(x);return x*x*(3.-2.*x);}
float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .55*noise2(p)+.28*noise2(p*2.03+17.)+.12*noise2(p*4.17+8.);}
float pondR(vec2 p){return length((p-vec2(0,26))/vec2(110,80));}
float pondD(vec2 p){return 6.*(1.-smooth01((pondR(p)-.18)/.82));}
float ripple(vec2 p,float t){vec2 a=p-vec2(0,-45);float d=length(a*vec2(.58,1));return .020*exp(-d*.035)*sin(d*2.5-t*5.4);}
float wave(vec2 p,float t){return .032*sin(dot(p,vec2(.72,.42))+t*1.15+fbm(p*.11)*2.)+.018*sin(dot(p,vec2(-1.31,.93))-t*1.5+fbm(p*.23+13.)*1.5)+.008*sin(dot(p,vec2(2.2,-2.7))+t*2.1)+ripple(p,t);}
// Analytic derivatives preserve the original wave height field, replacing
// four repeated evaluations of the multi-octave noise per shaded pixel.
vec3 noise2D(vec2 p){
 vec2 i=floor(p),s=fract(p),u=s*s*(3.-2.*s),du=6.*s*(1.-s);
 float a=hash21(i),b=hash21(i+vec2(1,0)),c=hash21(i+vec2(0,1)),d=hash21(i+vec2(1,1));
 return vec3(mix(mix(a,b,u.x),mix(c,d,u.x),u.y),
   mix(b-a,d-c,u.y)*du.x,(mix(c,d,u.x)-mix(a,b,u.x))*du.y);
}
vec3 fbmD(vec2 p){
 vec3 a=noise2D(p),b=noise2D(p*2.03+17.),c=noise2D(p*4.17+8.);
 return .55*a+.28*b*vec3(1.,2.03,2.03)+.12*c*vec3(1.,4.17,4.17);
}
// Optional localized koi wake, supplied by the renderer with a fixed pool.
// Each entry is (world x, world z, heading radians, strength 0..1).
#ifdef SANCTUARY_KOI_WAKE
#ifndef SANCTUARY_WAKE_COUNT
#define SANCTUARY_WAKE_COUNT 4
#endif
uniform vec4 uKoiWake[SANCTUARY_WAKE_COUNT];
vec2 koiWakeGradient(vec2 p,float t){
 vec2 g=vec2(0.);
 for(int i=0;i<SANCTUARY_WAKE_COUNT;i++){
  vec4 w=uKoiWake[i];
  vec2 forward=vec2(cos(w.z),sin(w.z)),side=vec2(-forward.y,forward.x),q=p-w.xy;
  float along=-dot(q,forward),across=dot(q,side);
  if(w.w>0.001&&along>0.&&along<2.4&&abs(across)<1.0){
   float s=along/2.4,l=across;
   float env=sin(3.14159265*s);float crossEnv=1.-l*l;
   float envelope=env*env*crossEnv*crossEnv;
   float phase=9.*along+3.*l*l-t*5.;
   float alongD=2.*env*cos(3.14159265*s)*3.14159265/2.4*crossEnv*crossEnv;
   float crossD=-4.*l*crossEnv*env*env;
   float da=.009*w.w*(alongD*sin(phase)+envelope*9.*cos(phase));
   float dc=.009*w.w*(crossD*sin(phase)+envelope*6.*l*cos(phase));
   g+=-forward*da+side*dc;
  }
 }
 return g;
}
#endif
vec2 waterGradient(vec2 p,float t){
 vec3 a=fbmD(p*.11),b=fbmD(p*.23+13.);
 float q1=dot(p,vec2(.72,.42))+t*1.15+a.x*2.;
 float q2=dot(p,vec2(-1.31,.93))-t*1.5+b.x*1.5;
 vec2 g=.032*cos(q1)*(vec2(.72,.42)+a.yz*.22)
       +.018*cos(q2)*(vec2(-1.31,.93)+b.yz*.345)
       +.008*cos(dot(p,vec2(2.2,-2.7))+t*2.1)*vec2(2.2,-2.7);
 vec2 q=p-vec2(0,-45);float d=length(q*vec2(.58,1.));
 float phase=d*2.5-t*5.4;
 g+=.020*exp(-d*.035)*(2.5*cos(phase)-.035*sin(phase))*q*vec2(.3364,1.)/max(d,.001);
 #ifdef SANCTUARY_KOI_WAKE
 g+=koiWakeGradient(p,t);
 #endif
 return g;
}
vec3 waterN(vec2 p,float t){vec2 g=waterGradient(p,t);return normalize(vec3(-g.x,1.,-g.y));}
vec3 transmittance(float distanceM){return exp(-vec3(.48,.115,.075)*max(distanceM,0.));}
float fresnelWater(float cosTheta){return .0204+.9796*pow(1.-sat(cosTheta),5.);}
float caustic(vec2 p,float t){vec2 q=p*.9+vec2(.13*t,-.09*t);q+=vec2(fbm(p*.18),fbm(p*.17+43.))*2.;float a=sin(q.x*2.3+sin(q.y*1.7+t*.4))+sin(q.y*2.6+sin(q.x*1.5-t*.35));float w=max(.12,fwidth(a));return (1.-smoothstep(.05,.19+w,abs(a)))*(1.-smoothstep(.25,1.2,length(fwidth(p))));}
float impactFoam(vec2 p,float t){vec2 q=p-vec2(0,-45);float envelope=exp(-pow(abs(q.x)/24.,4.)-pow(abs(q.y)/7.,2.));float broken=smoothstep(.48,.76,fbm(p*1.4+vec2(.2*t,-.55*t)));return sat(envelope*(.25+.75*broken));}
vec3 skyRadiance(vec3 d,vec3 lightDir,float night){float h=sat(d.y);vec3 day=mix(vec3(.66,.80,.92),vec3(.13,.36,.67),pow(h,.55));float clouds=smoothstep(.56,.73,fbm(d.xz/max(.16,d.y)*1.9));day=mix(day,vec3(.88,.91,.92),clouds*.40*smoothstep(.06,.28,h));vec3 dark=mix(vec3(.065,.10,.16),vec3(.009,.019,.049),h);float disk=pow(max(dot(d,lightDir),0.),2200.);return mix(day,dark,night)+disk*mix(vec3(4.,3.2,2.),vec3(.65,.79,1.),night);}
vec3 bedRadiance(vec2 p,float depth,float t,float night){float coarse=fbm(p*.19);float pebble=noise2(p*2.7);float fleck=noise2(p*12.);vec3 sand=mix(vec3(.17,.135,.075),vec3(.40,.34,.22),coarse);vec3 stone=mix(vec3(.10,.14,.13),vec3(.31,.36,.29),pebble);vec3 bed=mix(sand,stone,smoothstep(.39,.65,pebble));bed*=.87+.22*fleck;float moss=smoothstep(.53,.73,fbm(p*.48))*(1.-smooth01(depth/2.6));bed=mix(bed,vec3(.085,.19,.10),moss*.63);bed*=mix(1.,.20,night);bed+=vec3(.36,.49,.30)*caustic(p,t)*exp(-depth*.48)*(1.-night)*.28;return bed;}
vec3 waterRadiance(vec2 p,vec3 viewDir,float t,vec3 lightDir,float night){vec3 n=waterN(p,t);float depth=pondD(p);vec3 refr=refract(-viewDir,n,1./1.333);float dist=depth/max(.2,-refr.y);vec2 hit=p+refr.xz*dist;vec3 tr=transmittance(dist);vec3 bottom=bedRadiance(hit,depth,t,night);vec3 scatter=mix(vec3(.033,.24,.20),vec3(.014,.049,.058),night);vec3 transmitted=bottom*tr+scatter*(1.-tr);vec3 refl=skyRadiance(reflect(-viewDir,n),lightDir,night);float f=fresnelWater(dot(viewDir,n));vec3 c=mix(transmitted,refl,f);float sun=pow(max(dot(normalize(lightDir+viewDir),n),0.),220.);c+=sun*mix(vec3(.60,.46,.26),vec3(.08,.12,.19),night);float foam=impactFoam(p,t);return mix(c,mix(vec3(.78,.88,.83),vec3(.14,.21,.27),night),foam*.67);}
