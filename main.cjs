const {app, BrowserWindow, WebContentsView, ipcMain, shell, Menu, session, nativeTheme, Tray, nativeImage, Notification, globalShortcut} = require('electron');
const path = require('node:path');
const mac=process.platform==='darwin';const appIcon=path.join(__dirname,mac?'icon.png':'icon.ico');
const {page, search, trusted} = require('./routes.cjs');
const updates=require('./updater.cjs');
const Game=require('./game-mode.js');
const NCServer=require('./server-client.cjs').createClient();
const {Presence}=require('./discord.cjs');const rpc=new Presence(status=>{if(win&&!win.isDestroyed())win.webContents.send('nightcloud:rpc-status',status);});
let game=Game.defaults(),registered=new Map(),capturing=false,lastBindings={};
function shortcutStatus(){if(win&&!win.isDestroyed())win.webContents.send('nightcloud:shortcuts',{active:[...registered.keys()],failed:game.globalKeys&&!capturing?Game.plan(lastBindings).filter(x=>!registered.has(x.action)).map(x=>x.action):[]});}
function registerKeys(){for(const key of registered.values())globalShortcut.unregister(key);registered.clear();if(game.globalKeys&&!capturing){for(const {action,key} of Game.plan(lastBindings)){try{if(globalShortcut.register(key,()=>playerAction('hotkey:'+action)))registered.set(action,key);}catch{}}}shortcutStatus();}
function setGame(value){game=Game.normalize(value);registerKeys();refreshTray();}
function visibility(){if(win&&!win.isDestroyed())win.webContents.send('nightcloud:visibility',win.isVisible()&&!win.isMinimized());}

let win, view, tray, quitting=false, scale=.9, closeToTray=true, localPlaying=false, trackName='', trayMenu;
const SIDE = 198, TOP = 56;
function resizeView(){if(!win||!view||win.isDestroyed())return;const [width,height]=win.getContentSize();const x=Math.round(SIDE*scale),y=Math.round(TOP*scale);view.setBounds({x,y,width:Math.max(1,width-x),height:Math.max(1,height-y)});}
function show(){if(win&&!win.isDestroyed()){win.show();win.focus();}}
function playerAction(action){if(win&&!win.isDestroyed())win.webContents.send('nightcloud:player',action);}
function refreshTray(){if(!tray)return;trayMenu=Menu.buildFromTemplate([{label:'Открыть NightCloud',click:show},{label:localPlaying?'Пауза (локальный трек)':'Воспроизвести локальный трек',click:()=>playerAction('toggle')},{label:'Следующий локальный трек',click:()=>playerAction('next')},{label:'Предыдущий локальный трек',click:()=>playerAction('prev')},{label:'Выключить / включить звук',click:()=>playerAction('mute')},{type:'separator'},{label:'Игровой режим',type:'checkbox',checked:game.enabled,click:()=>playerAction('game-toggle')},{label:'Настройки',click:()=>{show();playerAction('settings');}},{label:'Выход',click:()=>{quitting=true;app.quit();}}]);tray.setContextMenu(trayMenu);tray.setToolTip(('NightCloud'+(trackName?' — '+trackName:'')).slice(0,120));}
function createTray(){try{tray=new Tray(mac?nativeImage.createFromPath(appIcon).resize({width:18,height:18}):nativeImage.createFromPath(appIcon));tray.on('double-click',show);refreshTray();}catch(e){console.warn('Tray unavailable',e.message);}}
function tell(state) { if (win && !win.isDestroyed()) win.webContents.send('nightcloud:status', state); }
function navigate(url) { if (url && view && trusted(url)) view.webContents.loadURL(url).catch(() => {}); }
function external(url) { try { const u = new URL(url); if (u.protocol === 'https:' && !u.username && !u.password) shell.openExternal(u.href).catch(() => {}); } catch {} }
function create() {
  win = new BrowserWindow({width: 1360, height: 900, minWidth: 850, minHeight: 560, title: 'NightCloud — Music desktop', backgroundColor: '#090909', icon:appIcon, webPreferences: {preload: path.join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true}});
  win.webContents.setWindowOpenHandler(() => ({action:'deny'}));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile('index.html');
  const ses = session.fromPartition('persist:nightcloud-soundcloud');
  ses.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  ses.setPermissionCheckHandler(() => false);
  view = new WebContentsView({webPreferences: {session: ses, nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true}});
  win.contentView.addChildView(view);
  win.webContents.setZoomFactor(scale); view.webContents.setZoomFactor(scale); resizeView(); win.on('resize',resizeView);for(const ev of ['show','hide','minimize','restore'])win.on(ev,visibility);
  win.on('close',e=>{if(!quitting&&closeToTray&&tray){e.preventDefault();win.hide();}});
  const wc = view.webContents;
  wc.on('will-navigate', (event,url) => { if (!trusted(url)) {event.preventDefault(); external(url);} });
  wc.on('will-redirect', (event,url) => { if (!trusted(url)) {event.preventDefault(); external(url);} });
  wc.setWindowOpenHandler(({url}) => { if (trusted(url)) navigate(url); else external(url); return {action:'deny'}; });
  wc.on('did-start-loading', () => tell('Загрузка SoundCloud…'));
  wc.on('did-stop-loading', () => tell('SoundCloud • онлайн'));
  wc.on('did-fail-load', (_e, code, _desc, _url, isMainFrame) => {if (isMainFrame && code !== -3) tell('Не удалось загрузить. Нажми ↻.');});
  wc.on('render-process-gone', () => tell('Страница остановилась. Нажми ↻.'));
  win.on('closed', () => { for(const key of registered.values())globalShortcut.unregister(key);registered.clear(); if (!wc.isDestroyed()) wc.close(); win = null; view = null; });
  navigate(page('home'));
  win.webContents.once('did-finish-load',()=>{setTimeout(()=>{if(win&&!win.isDestroyed())updates.check(win,false);},3000);});
}
ipcMain.handle('nightcloud:track-meta',async(event,filePath)=>{if(!win||win.isDestroyed()||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)return null;return require('./track-meta.cjs').readTrack(filePath);});
ipcMain.handle('nightcloud:account',async(event,action,arg)=>{if(!win||win.isDestroyed()||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)return {error:'Forbidden'};try{let data;if(action==='login')data=await NCServer.login(arg?.address,arg?.token);else if(action==='refresh')data=await NCServer.refresh();else if(action==='logout')data=NCServer.logout();else return {error:'Unknown action'};return {data};}catch(e){return {error:e.message,status:e.status||0};}});
ipcMain.on('nightcloud:command', (event, cmd, arg) => {
  if (!win || !view || event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame) return;
  const wc = view.webContents;
  switch(cmd) {
    case 'server-admin': shell.openExternal((NCServer.address()||'http://127.0.0.1:8787')+'/').catch(()=>{}); break;
    case 'rpc-config': if(arg&&typeof arg==='object')rpc.configure(arg); break;
    case 'game-mode': if(arg&&typeof arg==='object')setGame(arg); break;
    case 'global-bindings': if(arg&&typeof arg==='object'){lastBindings=arg;registerKeys();} break;
    case 'shortcut-capture': if(typeof arg==='boolean'){capturing=arg;registerKeys();} break;
    case 'scale': if(Number.isInteger(arg)&&arg>=75&&arg<=150&&arg%5===0){scale=arg/100;win.webContents.setZoomFactor(scale);wc.setZoomFactor(scale);resizeView();} break;
    case 'tray-pref': if(typeof arg==='boolean')closeToTray=arg; break;
    case 'rpc-progress': if(arg&&typeof arg.name==='string'&&typeof arg.playing==='boolean')rpc.update(arg.playing,arg.name.slice(0,128),arg); break;
    case 'player-state': if(arg&&typeof arg.playing==='boolean'&&typeof arg.name==='string'){localPlaying=arg.playing;trackName=arg.name.slice(0,120);refreshTray();rpc.update(localPlaying,trackName,arg);} break;
    case 'track-notification': if(!game.enabled&&arg&&typeof arg.name==='string'&&Notification.isSupported()){new Notification({title:'NightCloud',body:arg.name.slice(0,160),silent:arg.silent!==false}).show();} break;
    case 'search-category': if(arg&&typeof arg.q==='string'&&['all','sounds','people','sets'].includes(arg.category)){const q=arg.q.trim().slice(0,300);if(q){view.setVisible(true);navigate('https://soundcloud.com/search'+(arg.category==='all'?'':'/'+arg.category)+'?q='+encodeURIComponent(q));}} break;
    case 'update-check': updates.check(win,true); break;
    case 'view': if(typeof arg === 'boolean') view.setVisible(arg); break;
    case 'local-audio': if(typeof arg === 'boolean') wc.setAudioMuted(arg); break;
    case 'theme': if(arg === 'light' || arg === 'dark') nativeTheme.themeSource = arg; break;
    case 'page': view.setVisible(true); navigate(page(arg)); break;
    case 'search': view.setVisible(true); navigate(search(arg)); break;
    case 'back': if(wc.navigationHistory.canGoBack()) wc.navigationHistory.goBack(); break;
    case 'forward': if(wc.navigationHistory.canGoForward()) wc.navigationHistory.goForward(); break;
    case 'reload': wc.reload(); break;
    case 'browser': external(trusted(wc.getURL()) ? wc.getURL() : page('home')); break;
  }
});
app.whenReady().then(() => {if(mac){Menu.setApplicationMenu(Menu.buildFromTemplate([{role:'appMenu'},{role:'editMenu'},{role:'viewMenu'},{role:'windowMenu'}]));}else{Menu.setApplicationMenu(null);if(process.platform==='win32')app.setAppUserModelId('local.nightcloud.desktop');}create();createTray();});
app.on('before-quit',()=>{quitting=true;globalShortcut.unregisterAll();rpc.stop();});
app.on('window-all-closed', () => {if(!mac)app.quit();});
app.on('activate',()=>{if(win)show();else create();});
