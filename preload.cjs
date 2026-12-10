const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('nightcloud', {command: (cmd,arg) => ipcRenderer.send('nightcloud:command',cmd,arg), onPlayer: cb=>{if(typeof cb==='function')ipcRenderer.on('nightcloud:player',(_e,action)=>cb(action));}, onStatus: cb => { if(typeof cb === 'function') ipcRenderer.on('nightcloud:status', (_event, status) => cb(status)); }});
