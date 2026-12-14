// Transient, per-object or per-instance interactions. No progress or journal side effects.
const states=new WeakMap();
export const animalNames=Object.freeze({koi:'Koi',bird:'Woodland bird',butterfly:'Butterfly',dragonfly:'Dragonfly',rabbit:'Rabbit',squirrel:'Squirrel',owl:'Owl',firefly:'Firefly',medaka:'Medaka',turtle:'Freshwater turtle',frog:'Tree frog',deer:'Spotted deer'});
export function markAnimal(object,kind,label=animalNames[kind]){object.userData.animal={kind,label};return object}
export function reactAnimal(object,t,index=-1){if(!object?.userData?.animal||!Number.isFinite(t))return false;let m=states.get(object);if(!m){m=new Map();states.set(object,m)}m.set(index,t);return true}
export function reactionPulse(object,t,index=-1,duration=3){const start=states.get(object)?.get(index);if(!Number.isFinite(start)||!Number.isFinite(t)||duration<=0)return 0;const u=(t-start)/duration;if(u<0||u>=1)return 0;return Math.sin(Math.PI*u)**2}
export function findAnimal(object){for(let o=object;o;o=o.parent)if(o.userData?.animal)return o;return null}
export function visibleInTree(object){for(let o=object;o;o=o.parent)if(o.visible===false)return false;return true}
