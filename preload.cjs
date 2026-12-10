const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('nightcloud', {command: (cmd,arg) => ipcRenderer.send('nightcloud:command',cmd,arg), onStatus: cb => { if(typeof cb === 'function') ipcRenderer.on('nightcloud:status', (_event, status) => cb(status)); }});
