// Renderer-independent terrain geometry; inject approved layout and sampler.
// No pond, gate, water, material or renderer ownership.
export function createTerrainGrid({layout, heightAt, chunkSize=50, spacing=5}) {
  const {playableHalf,visibleHalf}=layout;
  if (![playableHalf,visibleHalf,chunkSize,spacing].every(Number.isFinite) || playableHalf<=0 || visibleHalf<playableHalf || spacing<=0 || chunkSize<=0 || !Number.isInteger(chunkSize/spacing) || !Number.isInteger(visibleHalf/chunkSize) || !Number.isInteger(playableHalf/chunkSize)) throw new RangeError('unaligned terrain grid');
  if(typeof heightAt!=='function') throw new TypeError('height sampler required');
  const n=chunkSize/spacing, half=visibleHalf/chunkSize;
  if(n>254) throw new RangeError('grid exceeds 16-bit index budget');
  function describe(ix,iz){
    if(!Number.isInteger(ix)||!Number.isInteger(iz)||ix< -half||iz< -half||ix>=half||iz>=half) return null;
    const x=ix*chunkSize,z=iz*chunkSize;
    return {id:`${ix}:${iz}`,ix,iz,x,z,playable:x>=-playableHalf&&z>=-playableHalf&&x+chunkSize<=playableHalf&&z+chunkSize<=playableHalf};
  }
  function* chunks(){for(let iz=-half;iz<half;iz++)for(let ix=-half;ix<half;ix++)yield describe(ix,iz);}
  function mesh(ix,iz){
    const c=describe(ix,iz); if(!c)throw new RangeError('outside visible terrain');
    const positions=new Float32Array((n+1)**2*3), normals=new Float32Array(positions.length),uv=new Float32Array((n+1)**2*2),indices=new Uint16Array(n*n*6);
    const sample=(x,z)=>{const y=heightAt(x,z,layout);if(!Number.isFinite(y))throw new RangeError('nonfinite terrain height');return y;};
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const x=c.x+i*spacing,z=c.z+j*spacing,k=j*(n+1)+i;
      positions.set([i*spacing,sample(x,z),j*spacing],k*3);
      const dx=sample(x+spacing,z)-sample(x-spacing,z),dz=sample(x,z+spacing)-sample(x,z-spacing),len=Math.hypot(dx,2*spacing,dz);
      normals.set([-dx/len,2*spacing/len,-dz/len],k*3);uv.set([x,z],k*2);
    }
    let k=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,d=a+n+1,e=d+1;indices.set([a,d,b,b,d,e],k);k+=6;}
    return {...c,positions,normals,uv,indices};
  }
  return {describe,chunks,mesh};
}
