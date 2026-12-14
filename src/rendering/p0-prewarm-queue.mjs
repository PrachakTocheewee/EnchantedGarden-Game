// Cooperative queue; synchronous bounded steps only.
export function createPrewarmQueue({now=()=>performance.now(),budgetMs=2,maxSteps=4}={}){
 if(!Number.isFinite(budgetMs)||budgetMs<=0||!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('budget');
 const jobs=new Map();let active=false;
 return {enqueue(key,step){if(typeof step!=='function')throw new TypeError('step');if(jobs.has(key))return false;jobs.set(key,step);return true;},cancel(key){return jobs.delete(key);},tick({morph=false,frameMs=0,targetMs=1000/45}={}){
 if(active||morph||!Number.isFinite(frameMs)||frameMs<0||!Number.isFinite(targetMs)||targetMs<=0)return 0;
 const allowance=Math.min(budgetMs,Math.max(0,targetMs-frameMs));if(!allowance)return 0;
 const start=now();let count=0;active=true;
 try{while(jobs.size&&count<maxSteps&&now()-start<allowance){const [key,step]=jobs.entries().next().value;jobs.delete(key);const done=step();count++;if(typeof done!=='boolean')throw new TypeError('step must return boolean');if(!done&&!jobs.has(key))jobs.set(key,step);}return count;}finally{active=false;}
 },get pending(){return jobs.size;}};
}
