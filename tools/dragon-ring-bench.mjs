// node tools/dragon-ring-bench.mjs /path/to/preview/dragon-morph.js
import {pathToFileURL} from 'node:url'
import {ringAnimator} from '../3d-lab/dragon-pool.mjs'
const {dragonVertex,koiSwimSway,dragonPose}=await import(pathToFileURL(process.argv[2]))
// Columns: vertices, max absolute error, old/new/new/old ms per iteration
function benchmark(segments,rings){
 const rest=[]
 for(let j=0;j<=segments;j++)for(let k=0;k<=rings;k++)rest.push(-.44+.87*j/segments,Math.cos(k*2*Math.PI/rings)*.08,Math.sin(k*2*Math.PI/rings)*.1)
 const src=new Float32Array(rest)
 const buffer=()=>({count:src.length/3,array:new Float32Array(src.length),setXYZ(j,x,y,z){this.array[3*j]=x;this.array[3*j+1]=y;this.array[3*j+2]=z}})
 const a=buffer(),b=buffer(),fast=ringAnimator(src,b,dragonVertex,koiSwimSway)
 function old(p,t,f){
 for(let j=0;j<a.count;j++){
 const x=src[j*3],y=src[j*3+1],z=src[j*3+2]+koiSwimSway(x,t,f)
 if(p)a.setXYZ(j,...dragonVertex(x,y,z,p,t));else a.setXYZ(j,x,y,z)
 }}
 let error=0
 for(let i=-1;i<=1320;i++){
 const t=i/60,p=i<0?null:dragonPose(t)
 old(p,t,.8);fast(p,t,.8)
 for(let k=0;k<src.length;k++)error=Math.max(error,Math.abs(a.array[k]-b.array[k]))
 }
 if(!(error<1e-6))throw Error(error)
 function measure(fn){
 const start=Date.now()
 for(let i=0;i<3000;i++)fn(dragonPose(i/150),i/150,.8)
 return (Date.now()-start)/3000
 }
 return [a.count,error,measure(old),measure(fast),measure(fast),measure(old)]
}
console.table([[16,12],[28,16],[40,20]].map(x=>benchmark(...x)))
