(function(root){
'use strict';
const frequencies=[31,62,125,250,500,1000,2000,4000,8000,16000];
const presets=Object.freeze({flat:[0,0,0,0,0,0,0,0,0,0],bass:[7,6,5,3,1,0,0,0,0,0],vocal:[-3,-2,-1,0,2,4,5,3,1,0],rock:[4,3,2,0,-1,1,3,4,3,2],pop:[-1,1,2,3,2,1,2,3,2,0],electronic:[5,4,2,0,-2,0,2,4,5,4],jazz:[3,2,1,0,1,2,1,2,3,2],classical:[2,2,0,-1,0,0,1,2,3,3],treble:[0,0,0,0,0,1,2,4,5,6]});
const themes=['night','black','white','christmas','halloween','purple','gothic'];
const qualities=['minimum','high','very-high'];
const defaultKeys=Object.freeze({play:'Ctrl+Shift+KeyP',mute:'Ctrl+Shift+KeyM',volumeUp:'Ctrl+Shift+ArrowUp',volumeDown:'Ctrl+Shift+ArrowDown',seekBack:'Ctrl+Shift+ArrowLeft',seekForward:'Ctrl+Shift+ArrowRight'});
function validKey(value){return typeof value==='string'&&/^(?:(?:Ctrl\+)?(?:Alt\+)?(?:Shift\+)?(?:Meta\+)?)(?:Key[A-Z]|Digit[0-9]|Arrow(?:Up|Down|Left|Right)|F(?:[1-9]|1[0-2])|Space)$/.test(value)&&/^(?:Ctrl|Alt|Meta|Shift)\+/.test(value);}
function normalizeKeys(value){const out={},used=new Set();for(const [action,fallback] of Object.entries(defaultKeys)){const v=value&&Object.hasOwn(value,action)?value[action]:fallback;out[action]=validKey(v)&&!used.has(v)?v:null;if(out[action])used.add(out[action]);}return out;}
function eventKey(e){return [e.ctrlKey?'Ctrl':null,e.altKey?'Alt':null,e.shiftKey?'Shift':null,e.metaKey?'Meta':null,e.code].filter(Boolean).join('+');}
const defaults=()=>({theme:'night',quality:'high',lang:'ru',enabled:true,preset:'flat',gains:presets.flat.slice(),hotkeys:{...defaultKeys},visualizer:true});
function normalize(value){const d=defaults();if(!value||typeof value!=='object')return d; if(themes.includes(value.theme))d.theme=value.theme;if(qualities.includes(value.quality))d.quality=value.quality;if(['ru','en'].includes(value.lang))d.lang=value.lang;if(typeof value.enabled==='boolean')d.enabled=value.enabled;if(value.preset==='custom'||Object.hasOwn(presets,value.preset))d.preset=value.preset;if(Array.isArray(value.gains)&&value.gains.length===10)d.gains=value.gains.map(v=>typeof v==='number'&&Number.isFinite(v)?Math.max(-12,Math.min(12,v)):0);d.hotkeys=normalizeKeys(value.hotkeys);if(typeof value.visualizer==='boolean')d.visualizer=value.visualizer;if(d.preset!=='custom')d.gains=presets[d.preset].slice();return d;}
const api={frequencies,presets,themes,qualities,defaults,normalize,defaultKeys,validKey,normalizeKeys,eventKey};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NCSettings=api;
})(typeof globalThis!=='undefined'?globalThis:this);
