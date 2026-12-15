// Keep RAF ownership independent of WebGLRenderer's callback chain. A thrown
// frame cannot silently stop scheduling; the user can explicitly retry it.
export function createLiveFrameLoop({request,cancel,frame,onFault=()=>{}}){
 let id=null,running=false,fault=null;
 function schedule(){if(running&&!fault&&id===null)id=request(tick);}
 function tick(now){id=null;if(!running||fault)return;try{frame(now);}catch(error){fault=error;onFault(error);}finally{schedule();}}
 return {start(){running=true;schedule();},retry(){fault=null;running=true;schedule();},stop(){running=false;if(id!==null)cancel(id);id=null;},get fault(){return fault;}};
}
