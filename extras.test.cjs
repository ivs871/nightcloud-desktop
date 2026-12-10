const test=require('node:test');const assert=require('node:assert/strict');const S=require('./settings.js');
test('hotkey defaults and visualizer',()=>{const d=S.defaults();assert.equal(d.hotkeys.play,'Ctrl+Shift+KeyP');assert.equal(d.visualizer,true);});
test('reject invalid and duplicate keys, preserve explicit null',()=>{const k=S.normalizeKeys({play:'Ctrl+KeyA',mute:'Ctrl+KeyA',volumeUp:null,volumeDown:'bad'});assert.equal(k.play,'Ctrl+KeyA');assert.equal(k.mute,null);assert.equal(k.volumeUp,null);assert.equal(k.volumeDown,null);});
test('convert keyboard events',()=>{assert.equal(S.eventKey({ctrlKey:true,shiftKey:true,code:'KeyP'}),'Ctrl+Shift+KeyP');assert.equal(S.validKey('KeyP'),false);assert.equal(S.validKey('Ctrl+Shift+KeyP'),true);});
