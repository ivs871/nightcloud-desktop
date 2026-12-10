'use strict';
const {app,dialog}=require('electron');
let updater,busy=false,downloaded=false;
const notice=(win,message)=>dialog.showMessageBox(win,{type:'info',title:'NightCloud Updates',message,buttons:['OK']});
function setup(){if(!app.isPackaged||process.platform!=='win32')return null;if(!updater){updater=require('electron-updater').autoUpdater;updater.autoDownload=false;updater.autoInstallOnAppQuit=false;updater.allowPrerelease=false;updater.allowDowngrade=false;updater.logger=null;updater.on('error',()=>{});}return updater;}
async function check(win,manual=false){
 if(!win||win.isDestroyed()||busy)return;
 const u=setup();if(!u){if(manual)await notice(win,'Automatic installation is supported for installed Windows builds only. On macOS, download the new DMG from GitHub Releases: https://github.com/ivs871/nightcloud-desktop/releases');return;}
 if(downloaded){if(manual)await installPrompt(win,u);return;}
 busy=true;try{
 u.setFeedURL({provider:'github',owner:'ivs871',repo:'nightcloud-desktop',private:false});
 const result=await u.checkForUpdates();
 if(!result||!result.isUpdateAvailable){if(manual)await notice(win,'NightCloud '+app.getVersion()+' is up to date.');return;}
 const answer=await dialog.showMessageBox(win,{type:'info',title:'NightCloud Updates',message:'NightCloud '+result.updateInfo.version+' is available.',detail:'Download this release from the public NightCloud GitHub repository?',buttons:['Download','Later'],defaultId:0,cancelId:1});
 if(answer.response!==0)return;
 win.webContents.send('nightcloud:status','Downloading update…');
 await u.downloadUpdate();downloaded=true;win.webContents.send('nightcloud:status','Update ready');
 await installPrompt(win,u);
 }catch{if(manual||downloaded)await notice(win,'Could not complete update. Check your internet connection and published release.');win.webContents.send('nightcloud:status','Update check/download failed');}finally{busy=false;}
}
async function installPrompt(win,u){const r=await dialog.showMessageBox(win,{type:'info',title:'NightCloud Updates',message:'Update downloaded. Install and restart NightCloud?',buttons:['Install and restart','Later'],defaultId:0,cancelId:1});if(r.response===0)u.quitAndInstall(false,true);}
module.exports={check};
