import test from 'node:test';
import assert from 'node:assert/strict';
// CPU reference for GLSL waterGradient, evaluated in double precision.
const fract=x=>x-Math.floor(x),mix=(a,b,t)=>a+(b-a)*t;
const hash=(x,z)=>fract(Math.sin(x*127.1+z*311.7)*43758.5453);
function noiseD(x,z){
 const i=Math.floor(x),j=Math.floor(z),s=fract(x),t=fract(z),u=s*s*(3-2*s),v=t*t*(3-2*t);
 const a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1);
 return [mix(mix(a,b,u),mix(c,d,u),v),mix(b-a,d-c,v)*6*s*(1-s),(mix(c,d,u)-mix(a,b,u))*6*t*(1-t)];
}
function fbmD(x,z){
 const a=noiseD(x,z),b=noiseD(x*2.03+17,z*2.03+17),c=noiseD(x*4.17+8,z*4.17+8);
 return a.map((v,i)=>.55*v+.28*b[i]*(i?2.03:1)+.12*c[i]*(i?4.17:1));
}
function wave(x,z,t){
 const a=fbmD(x*.11,z*.11)[0],b=fbmD(x*.23+13,z*.23+13)[0],d=Math.hypot(x*.58,z+45);
 return .032*Math.sin(.72*x+.42*z+1.15*t+2*a)+.018*Math.sin(-1.31*x+.93*z-1.5*t+1.5*b)+.008*Math.sin(2.2*x-2.7*z+2.1*t)+.020*Math.exp(-d*.035)*Math.sin(2.5*d-5.4*t);
}
function gradient(x,z,t){
 const a=fbmD(x*.11,z*.11),b=fbmD(x*.23+13,z*.23+13),d=Math.hypot(x*.58,z+45);
 const q1=.032*Math.cos(.72*x+.42*z+1.15*t+2*a[0]),q2=.018*Math.cos(-1.31*x+.93*z-1.5*t+1.5*b[0]),q3=.008*Math.cos(2.2*x-2.7*z+2.1*t);
 const p=2.5*d-5.4*t,k=.020*Math.exp(-d*.035)*(2.5*Math.cos(p)-.035*Math.sin(p))/Math.max(d,.001);
 return [q1*(.72+a[1]*.22)+q2*(-1.31+b[1]*.345)+q3*2.2+k*x*.3364,q1*(.42+a[2]*.22)+q2*(.93+b[2]*.345)-q3*2.7+k*(z+45)];
}
test('analytic water slope matches central difference over pond and times',()=>{
 let max=0;
 for(let i=0;i<1024;i++){const x=Math.sin(i*2.31)*110,z=26+Math.cos(i*3.17)*80,t=i*.13,h=1e-4,g=gradient(x,z,t);
 const dx=(wave(x+h,z,t)-wave(x-h,z,t))/(2*h),dz=(wave(x,z+h,t)-wave(x,z-h,t))/(2*h);
 max=Math.max(max,Math.abs(dx-g[0]),Math.abs(dz-g[1]));}
 assert.ok(max<.00002,'max slope error '+max);
});
function wake(a,l,t,w){if(a<=0||a>=2.4||Math.abs(l)>=1)return 0;const e=Math.sin(Math.PI*a/2.4),c=1-l*l;return .009*w*e*e*c*c*Math.sin(9*a+3*l*l-5*t);}
function wakeD(a,l,t,w){if(a<=0||a>=2.4||Math.abs(l)>=1)return [0,0];const e=Math.sin(Math.PI*a/2.4),c=1-l*l,k=e*e*c*c,p=9*a+3*l*l-5*t;return [.009*w*(2*e*Math.cos(Math.PI*a/2.4)*Math.PI/2.4*c*c*Math.sin(p)+k*9*Math.cos(p)),.009*w*(-4*l*c*e*e*Math.sin(p)+k*6*l*Math.cos(p))];}
test('wake slope is continuous at boundaries and matches height derivative',()=>{
 const h=1e-5;
 for(let i=0;i<=24;i++)for(let j=0;j<=20;j++){const a=i/10,l=j/10-1,t=.7,g=wakeD(a,l,t,1);
 assert.ok(Math.abs(g[0]-(wake(a+h,l,t,1)-wake(a-h,l,t,1))/(2*h))<.00001);
 assert.ok(Math.abs(g[1]-(wake(a,l+h,t,1)-wake(a,l-h,t,1))/(2*h))<.00001);}
 assert.deepEqual(wakeD(0,0,1,1),[0,0]);assert.deepEqual(wakeD(2.4,0,1,1),[0,0]);assert.deepEqual(wakeD(1,1,1,1),[0,0]);
});
