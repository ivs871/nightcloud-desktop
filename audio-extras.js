(function(root){'use strict';
const fields=['speed','pitch','effect','enabled','preset','gains'];
function snapshot(s){const o={};for(const k of fields)o[k]=Array.isArray(s[k])?[...s[k]]:s[k];return o;}
function key(f){return f?JSON.stringify([f.name,f.size,f.lastModified]):'';}
function validLoop(a,b,d){return Number.isFinite(a)&&Number.isFinite(b)&&Number.isFinite(d)&&a>=0&&b-a>=.3&&b<=d;}
function clampFade(v){return Number.isFinite(v)?Math.round(Math.max(1,Math.min(12,v))):4;}
function normalize(v,S){const out={fade:v?.fade===true,seconds:clampFade(v?.seconds),tracks:{}};if(v?.tracks&&typeof v.tracks==='object')for(const [k,s] of Object.entries(v.tracks).slice(-200)){if(k.length<600&&s&&typeof s==='object')out.tracks[k]=snapshot(S.normalize(s));}return out;}
const api={snapshot,key,validLoop,clampFade,normalize};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NCAudioExtra=api;})(typeof globalThis!=='undefined'?globalThis:this);