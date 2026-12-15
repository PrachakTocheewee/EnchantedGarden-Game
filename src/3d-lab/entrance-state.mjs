// One entrance per page load. Required visual QA stays separate from autoplay.
export function createEntrance({reducedMotion=false,assetGraceMs=6000}={}){
 let first=null,settled=false;
 return {
  cancel(){settled=true;},
  frame(now,{assetsReady=false,playing=true}={}){
   if(!Number.isFinite(now))return false;
   if(first===null)first=now;
   if(settled)return false;
   if(reducedMotion||!playing){settled=true;return false;}
   if(!assetsReady&&now-first<assetGraceMs)return false;
   settled=true;return true;
  },get settled(){return settled;}
 };
}
