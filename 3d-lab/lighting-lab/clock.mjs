import {environmentLight} from '../environment-v37.mjs';

const rad=Math.PI/180, sin=Math.sin, cos=Math.cos;
const lat=13.7563*rad, longitude=100.5018;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function bangkokHour(ms){
  return ((ms/3600000+7)%24+24)%24;
}

// Low-order geocentric ephemeris for art direction. +X east, +Y up, -Z north.
export function skyAt(ms){
  const d=ms/86400000-10957.5;
  const sidereal=(280.46061837+360.98564736629*d+longitude)*rad;
  const tilt=(23.4393-.00000036*d)*rad;
  function local(l,b=0){
    const x=cos(l)*cos(b), y=sin(l)*cos(b)*cos(tilt)-sin(b)*sin(tilt);
    const z=sin(l)*cos(b)*sin(tilt)+sin(b)*cos(tilt);
    const h=x*cos(sidereal)+y*sin(sidereal);
    return [y*cos(sidereal)-x*sin(sidereal),h*cos(lat)+z*sin(lat),h*sin(lat)-z*cos(lat)];
  }
  const g=(357.529+.98560028*d)*rad;
  const solar=(280.459+.98564736*d+1.915*sin(g)+.020*sin(2*g))*rad;
  const m=(134.963+13.064993*d)*rad, f=(93.272+13.229350*d)*rad;
  const lunar=(218.316+13.176396*d+6.289*sin(m))*rad;
  const sun=local(solar),moon=local(lunar,5.128*rad*sin(f));
  return {sun,moon,moonPhase:(1-cos(lunar-solar))/2};
}

// Pass monotonic milliseconds for effects and Unix milliseconds for the sky.
// Cancelling a token never restores a stale clock or removes a later event.
export function lightingClock(){
  const events=new Set();
  return {
    trigger(kind,start,duration=12000){
      if(!['Solar','Lunar','Eclipse'].includes(kind)||!Number.isFinite(start)||
         !Number.isFinite(duration)||duration<=0) throw new RangeError('lighting event');
      const event={kind,start,duration};
      events.add(event);
      return (now)=>{if(Number.isFinite(now)) event.stop??=now};
    },
    sample(ms,now,{sun,moon,moonPhase}=skyAt(ms)){
      const weights={Solar:0,Lunar:0,Eclipse:0};
      for(const e of events){
        const elapsed=now-e.start, fade=Math.min(1500,e.duration/3);
        const remaining=Math.min(e.duration-elapsed,(e.stop??Infinity)+fade-now);
        if(remaining<=0){events.delete(e);continue}
        const w=smooth(elapsed/fade)*smooth((e.duration-elapsed)/fade)*
          smooth(((e.stop??Infinity)+fade-now)/fade);
        weights[e.kind]=Math.max(weights[e.kind],w);
      }
      const altitude=v=>Math.asin(Math.min(1,Math.max(-1,v[1])))/rad;
      const a=altitude(sun);
      const p=environmentLight({sunAltitude:a,moonAltitude:altitude(moon),moonPhase});
      const {Solar:s,Lunar:l,Eclipse:e}=weights;
      const day=p.dayBlend*(1-.93*e)*(1-.55*l);
      const gold=smooth((a+7)/8)*smooth((24-a)/20)*(1-e);
      return {sun,moon,day,gold,weights,night:1-day,
        direct:p.sunDirect*(1+.33*s)*(1-.97*e)*(1-.8*l),
        lunar:p.moonDirect*(1+.55*l)+.26*l*smooth(moon[1]*5),
        ambient:.27+p.ambient*(1-.76*e)*(1-.48*l),
        exposure:p.exposure,aurora:(1-day)*(.19+.55*l+.32*e)};
    }
  };
}
