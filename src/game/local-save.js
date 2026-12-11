import {normalizeProgress,serializeProgress,parseProgress} from './progress.js';
const DB='enchanted-garden-game', STORE='saves', SLOT='single-player';
function openDB(factory=globalThis.indexedDB){return new Promise((resolve,reject)=>{if(!factory){reject(new Error('IndexedDB unavailable'));return}const req=factory.open(DB,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Database upgrade blocked'));})}
export function createLocalSaveStore(factory=globalThis.indexedDB){
 async function transact(mode,action){const db=await openDB(factory);try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode);let value;const req=action(tx.objectStore(STORE));req.onsuccess=()=>{value=req.result};tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Save aborted'));})}finally{db.close()}}
 return {async load(){const data=await transact('readonly',s=>s.get(SLOT));return normalizeProgress(data)},
 async save(progress){const value=normalizeProgress({...progress,updatedAt:new Date().toISOString()});await transact('readwrite',s=>s.put(value,SLOT));return value},
 export:serializeProgress,import:parseProgress};
}
export async function requestPersistentStorage(){try{return Boolean(await globalThis.navigator?.storage?.persist?.())}catch{return false}}
