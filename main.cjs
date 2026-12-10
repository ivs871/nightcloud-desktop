const {app, BrowserWindow, WebContentsView, ipcMain, shell, Menu, session, nativeTheme} = require('electron');
const path = require('node:path');
const {page, search, trusted} = require('./routes.cjs');
const updates=require('./updater.cjs');
let win, view;
const SIDE = 248, TOP = 76;
function tell(state) { if (win && !win.isDestroyed()) win.webContents.send('nightcloud:status', state); }
function navigate(url) { if (url && view && trusted(url)) view.webContents.loadURL(url).catch(() => {}); }
function external(url) { try { const u = new URL(url); if (u.protocol === 'https:' && !u.username && !u.password) shell.openExternal(u.href).catch(() => {}); } catch {} }
function create() {
  win = new BrowserWindow({width: 1360, height: 900, minWidth: 850, minHeight: 560, title: 'NightCloud — Music desktop', backgroundColor: '#101014', webPreferences: {preload: path.join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true}});
  win.webContents.setWindowOpenHandler(() => ({action:'deny'}));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile('index.html');
  const ses = session.fromPartition('persist:nightcloud-soundcloud');
  ses.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  ses.setPermissionCheckHandler(() => false);
  view = new WebContentsView({webPreferences: {session: ses, nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true}});
  win.contentView.addChildView(view);
  function resize() { if (!win || win.isDestroyed()) return; const [width,height] = win.getContentSize(); view.setBounds({x:SIDE,y:TOP,width:Math.max(1,width-SIDE),height:Math.max(1,height-TOP)}); }
  resize(); win.on('resize',resize);
  const wc = view.webContents;
  wc.on('will-navigate', (event,url) => { if (!trusted(url)) {event.preventDefault(); external(url);} });
  wc.on('will-redirect', (event,url) => { if (!trusted(url)) {event.preventDefault(); external(url);} });
  wc.setWindowOpenHandler(({url}) => { if (trusted(url)) navigate(url); else external(url); return {action:'deny'}; });
  wc.on('did-start-loading', () => tell('Загрузка SoundCloud…'));
  wc.on('did-stop-loading', () => tell('SoundCloud • онлайн'));
  wc.on('did-fail-load', (_e, code, _desc, _url, isMainFrame) => {if (isMainFrame && code !== -3) tell('Не удалось загрузить. Нажми ↻.');});
  wc.on('render-process-gone', () => tell('Страница остановилась. Нажми ↻.'));
  win.on('closed', () => { if (!wc.isDestroyed()) wc.close(); win = null; view = null; });
  navigate(page('home'));
  win.webContents.once('did-finish-load',()=>{setTimeout(()=>{if(win&&!win.isDestroyed())updates.check(win,false);},3000);});
}
ipcMain.on('nightcloud:command', (event, cmd, arg) => {
  if (!win || !view || event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame) return;
  const wc = view.webContents;
  switch(cmd) {
    case 'update-check': updates.check(win,true); break;
    case 'update-token': updates.saveToken(win,arg); break;
    case 'update-clear': updates.clearToken(win); break;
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
app.whenReady().then(() => {Menu.setApplicationMenu(null);create();});
app.on('window-all-closed', () => app.quit());
