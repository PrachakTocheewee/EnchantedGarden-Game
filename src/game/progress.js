// Versioned, portable player progress. No Portfolio dependencies.
export const SCHEMA_VERSION = 1;
export const WORLD_ID = 'garden-v1';
export const MODES = ['explore','adventure'];
export const START = Object.freeze({x:0,z:10});
const ids = v => Array.isArray(v) ? [...new Set(v.filter(x=>typeof x==='string' && /^[a-z0-9_-]{1,80}$/.test(x)))].slice(0,2000) : [];
const bounded = (v,min,max,fallback) => Number.isFinite(v)?Math.min(max,Math.max(min,v)):fallback;
export function normalizeProgress(raw={}){
 if(raw===null||typeof raw!=='object')raw={};
 if(raw.version!==undefined&&raw.version!==SCHEMA_VERSION)throw new Error('Unsupported save version');
 return {version:SCHEMA_VERSION,world:WORLD_ID,mode:MODES.includes(raw.mode)?raw.mode:'explore',
 position:{x:bounded(raw.position?.x,-15,15,START.x),z:bounded(raw.position?.z,-15,15,START.z)},
 treasures:ids(raw.treasures),dragons:ids(raw.dragons).filter(x=>/^dragon-[1-8]$/.test(x)),quests:ids(raw.quests),
 playSeconds:bounded(raw.playSeconds,0,1e9,0),updatedAt:typeof raw.updatedAt==='string'&&Number.isFinite(Date.parse(raw.updatedAt))?raw.updatedAt:null};
}
export function collectTreasure(progress,id){const p=normalizeProgress(progress);return normalizeProgress({...p,treasures:[...p.treasures,id]})}
export function serializeProgress(progress){return JSON.stringify(normalizeProgress(progress),null,2)}
export function parseProgress(text){if(typeof text!=='string'||text.length>1000000)throw new Error('Invalid or oversized save');const p=JSON.parse(text);if(p?.version!==SCHEMA_VERSION||p.world!==WORLD_ID)throw new Error('Unsupported game save');return normalizeProgress(p)}
