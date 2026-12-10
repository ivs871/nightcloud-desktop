(function(root){
'use strict';
const defaults=()=>({enabled:false,globalKeys:false});
function normalize(v){return {enabled:v?.enabled===true,globalKeys:v?.globalKeys===true};}
const actions=['play','mute','volumeUp','volumeDown','seekBack','seekForward'];
function accelerator(key){if(typeof key!=='string')return null;const p=key.split('+'),last=p.pop();if(!p.length||new Set(p).size!==p.length||p.some(x=>!['Ctrl','Alt','Shift','Meta'].includes(x)))return null;const m=last.match(/^(?:Key([A-Z])|Digit([0-9])|Arrow(Up|Down|Left|Right)|(F(?:[1-9]|1[0-2]))|(Space))$/);if(!m)return null;return [...p.map(x=>x==='Ctrl'?'Control':x==='Meta'?'Super':x),m.slice(1).find(Boolean)].join('+');}
function plan(keys){const used=new Set();return actions.flatMap(action=>{const key=accelerator(keys?.[action]);if(!key||used.has(key))return [];used.add(key);return [{action,key}];});}
const api={defaults,normalize,accelerator,plan};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NCGame=api;
})(typeof globalThis!=='undefined'?globalThis:this);