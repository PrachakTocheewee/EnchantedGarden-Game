import {lightingClock,bangkokHour} from '../clock.mjs';
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const wrap=x=>x-Math.floor(x);
export function sampleLight(ms=Date.now(),event=null){
  const clock=lightingClock();
  if(event)clock.trigger(event.type,event.start,event.duration);
  const p=clock.sample(ms,ms);
  return {...p,hour:bangkokHour(ms),twilight:p.gold,
    moonlight:p.lunar,glow:p.night,fogDensity:.006+.003*p.night,
    eclipse:p.weights.Eclipse,solar:p.weights.Solar,lunarEvent:p.weights.Lunar};
}
// Linear RGB. Unit view direction shared by the sky and the pond.
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const add=(a,b,t)=>a.map((v,i)=>v+b[i]*t);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>{const n=Math.hypot(...a);return a.map(v=>v/n)};
function hash(x,y,z=0){
  let n=Math.imul(x,1597334677)^Math.imul(y,3812015801)^Math.imul(z,2798796415);
  n=Math.imul(n^(n>>>16),2246822519);
  return ((n^(n>>>13))>>>0)/4294967296;
}
function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
  return (1-v)*((1-u)*hash(i,j)+u*hash(i+1,j))+
    v*((1-u)*hash(i,j+1)+u*hash(i+1,j+1));
}
export function sky(d,l,t){
  const [x,y,z]=d, h=Math.sqrt(Math.max(0,y)),s=dot(d,l.sun);
  const horizon=mix([.042,.065,.115],[.78,.9,1],l.day);
  let c=mix(horizon,mix([.004,.009,.038],[.075,.32,.76],l.day),h);
  c=add(c,[1,.31,.07],l.twilight*(.35+.9*Math.max(0,s))*(1-h));
  if(y<=0)return horizon;
  const fade=smooth(y*9);
  if(l.glow>.01){
    // Scatter on a 3D lattice to avoid a longitude seam or polar crowding.
    const a=x*96,b=y*96,k=z*96;
    const seed=hash(Math.floor(a),Math.floor(b),Math.floor(k));
    const r=(wrap(a)-.5)**2+(wrap(b)-.5)**2+(wrap(k)-.5)**2;
    if(seed>.94)c=add(c,[.84,.91,1],fade*l.glow*4*(seed**12)*Math.exp(-65*r));
    const curtain=y-.35-.12*Math.sin(x*6+t*.07)-.04*Math.sin(x*19+t*.12);
    c=add(c,[.08,.85,.62],l.aurora*fade*Math.max(0,-z)*
      Math.exp(-48*curtain*curtain)*(.38+.62*noise(x*74+t*.25,z*4)));
  }
  const u=x*1.7/(y+.09)+t*.018,v=z*1.7/(y+.09)+t*.006;
  const cloud=fade*smooth((.65*noise(u,v)+.25*noise(u*2.6,v*2.6)+
    .1*noise(u*7,v*7)-.49)*4);
  c=add(c,[1,.83,.56],fade*((1-l.eclipse)*5*smooth((s-.99978)*12000)+
    (l.direct*.22+l.twilight*.36+l.eclipse*.12)*Math.exp(65*(s-1)))*(1+l.solar));
  c=add(c,[.69,.81,1],fade*(1+l.lunarEvent)*(2*smooth((dot(d,l.moon)-.99955)*5500)+
    .18*Math.exp(-95*(1-dot(d,l.moon)))));
  return mix(horizon,mix(c,mix([.052,.071,.12],[1,.98,.94],l.day),cloud*.83),smooth(y*24));
}

// Small CPU reference scene. The renderer adapter can use sampleLight independently.
export function render(out,w,h,l,t,yaw=0,pitch=0,height=2,lit=true){
  const sin=Math.sin(yaw),cos=Math.cos(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const light=l.direct>l.moonlight?l.sun:l.moon;
  const power=Math.max(l.direct,l.moonlight);
  const tint=l.direct>l.moonlight?[1,.95-.36*l.twilight,.83-.51*l.twilight]:[.52,.71,1];
  const objects=[
      [-4,0,-7,1.35,[.15,.24,.11],.04],[4,0,-8,1.6,[.16,.25,.1],.05],
      ...Array.from({length:6},(_,i)=>[-4,1+i*.22,-7,.26,[.18,.085,.04],0]),[-4,3.6,-7,1.85,[.09,.36,.08],0],
      [-2.85,.26,-6,.21,[.98,.21,.39],.15],[2.7,.25,-7,.23,[.85,.33,.1],.33],
      [3,.12,-6,.32,[.12,.38,.13],.1]];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=(2*i+1-w)/h,b=(h-2*j-1)/h,f=cp-b*sp;
    const d=unit([a*cos+f*sin,b*cp+sp,a*sin-f*cos]);
    let dist=d[1]<0?-height/d[1]:Infinity;
    let normal,material,glow=0;
    for(const [x,y,z,r,color,emission] of objects){
      const dy=y-height,p=x*d[0]+dy*d[1]+z*d[2],q=p*p-x*x-dy*dy-z*z+r*r;
      if(q<0)continue;
      const hit=p-Math.sqrt(q);
      if(hit>0&&hit<dist){
        dist=hit;normal=unit([d[0]*hit-x,d[1]*hit-dy,d[2]*hit-z]);material=color;glow=emission;
      }
    }
    let c;
    if(!isFinite(dist)) c=lit?sky(d,l,t):[.32,.45,.65];
    else{
      const x=d[0]*dist,z=d[2]*dist,pond=x*x/9+(z+6)**2/21<1;
      if(!normal&&pond){
        const n=unit([.023*Math.sin(6*x+t),1,.018*Math.cos(8*z+t*.8)]);
        const refl=add(d,n,-2*dot(n,d));
        c=lit?mix([.015,.13*l.ambient,.14*l.ambient],sky(refl,l,t),
          .035+.965*(1-Math.max(0,-dot(n,d)))**5):[.025,.12,.16];
      }else{
        const ground=!normal;
        const base=material||[.08,.23,.068],n=normal||[0,1,0];
        const contact=ground?1-.64*Math.max(Math.exp(-.5*((x+4)**2+(z+7)**2)),
          Math.exp(-.4*((x-4)**2+(z+8)**2))):1;
        const ray=3.6/Math.max(.08,light[1]);
        const canopy=Math.hypot(x+4+ray*light[0],z+7+ray*light[2]);
        const shade=ground?1-.85*smooth(2.5-canopy)*(.45+.55*noise(x*6+t*.12,z*6)):1;
        const diffuse=Math.max(0,dot(n,light))*power*shade;
        c=lit?base.map((v,k)=>v*(l.ambient*contact*(.55+.35*n[1])+
          [.04,.095,.035][k]*l.ambient*(1-n[1])+tint[k]*diffuse+glow*l.glow)):base;
      }
      if(lit)c=mix(c,mix([.042,.065,.115],[.78,.9,1],l.day),1-Math.exp(-((dist*l.fogDensity)**2)));
    }
    const idx=4*(j*w+i);
    for(let k=0;k<3;k++){
      const v=c[k]*l.exposure;
      out[idx+k]=255*(v/(1+v))**.4545;
    }
    out[idx+3]=255;
  }
  if(lit&&l.glow>.01)for(let k=0;k<36;k++){
    const x=hash(k,1)*10-5+Math.sin(t*.6+k)*.32,z=-3-6*hash(k,2);
    const y=.65+hash(k,3)*1.65+Math.cos(t*.81+k)*.25-height;
    const f=x*sin-z*cos,depth=f*cp+y*sp;
    if(depth<=0)continue;
    const u=Math.round(w/2+h*.5*(x*cos+z*sin)/depth),v=Math.round(h/2-h*.5*(y*cp-f*sp)/depth);
    const amp=l.glow*(.55+.45*Math.sin(t*2+k));
    for(let m=-1;m<=1;m++)for(let n=-1;n<=1;n++){
      if(u+m<0||v+n<0||u+m>=w||v+n>=h)continue;
      const i=4*((v+n)*w+u+m),q=amp/(1+5*(m*m+n*n));
      out[i]+=200*q;out[i+1]+=220*q;out[i+2]+=65*q;
    }
  }
}
