'use strict';
const {app,dialog,safeStorage}=require('electron');
const fs=require('node:fs');const path=require('node:path');
let updater,busy=false,downloaded=false;
const tokenPath=()=>path.join(app.getPath('userData'),'update-access.bin');
const getToken=()=>{try{return safeStorage.isEncryptionAvailable()?safeStorage.decryptString(fs.readFileSync(tokenPath())):null;}catch{return null;}};
const notice=(win,message)=>dialog.showMessageBox(win,{type:'info',title:'NightCloud Updates',message,buttons:['OK']});
function setup(){if(!app.isPackaged||process.platform!=='win32')return null;if(!updater){updater=require('electron-updater').autoUpdater;updater.autoDownload=false;updater.autoInstallOnAppQuit=false;updater.allowPrerelease=false;updater.allowDowngrade=false;updater.logger=null;updater.on('error',()=>{});}return updater;}
async function check(win,manual=false){
 if(!win||win.isDestroyed()||busy)return;
 const u=setup();if(!u){if(manual)await notice(win,'Updates require the installed Windows version (.exe).');return;}
 if(downloaded){if(manual)await installPrompt(win,u);return;}
 const token=getToken();if(!token){if(manual)await notice(win,'Private GitHub repository: save a read-only repository access token in Settings → Updates first.');return;}
 busy=true;try{
 u.setFeedURL({provider:'github',owner:'ivs871',repo:'nightcloud-desktop',private:true,token});
 const result=await u.checkForUpdates();
 if(!result||!result.isUpdateAvailable){if(manual)await notice(win,'NightCloud '+app.getVersion()+' is up to date.');return;}
 const answer=await dialog.showMessageBox(win,{type:'info',title:'NightCloud Updates',message:'NightCloud '+result.updateInfo.version+' is available.',detail:'Download this release from the private NightCloud GitHub repository?',buttons:['Download','Later'],defaultId:0,cancelId:1});
 if(answer.response!==0)return;
 win.webContents.send('nightcloud:status','Downloading update…');
 await u.downloadUpdate();downloaded=true;win.webContents.send('nightcloud:status','Update ready');
 await installPrompt(win,u);
 }catch{if(manual||downloaded)await notice(win,'Could not complete update. Check your internet connection, GitHub token permissions and published release.');win.webContents.send('nightcloud:status','Update check/download failed');}finally{busy=false;}
}
async function installPrompt(win,u){const r=await dialog.showMessageBox(win,{type:'info',title:'NightCloud Updates',message:'Update downloaded. Install and restart NightCloud?',buttons:['Install and restart','Later'],defaultId:0,cancelId:1});if(r.response===0)u.quitAndInstall(false,true);}
async function saveToken(win,token){if(busy)return;if(typeof token!=='string'||!/^github_pat_[A-Za-z0-9_]{20,250}$/.test(token.trim())){await notice(win,'Use a fine-grained GitHub personal access token.');return;}try{if(!safeStorage.isEncryptionAvailable())throw Error('encryption unavailable');fs.writeFileSync(tokenPath(),safeStorage.encryptString(token.trim()));await notice(win,'Access saved securely on this Windows account.');await check(win,true);}catch{await notice(win,'Could not store the token securely. No plaintext token is saved.');}}
async function clearToken(win){if(busy)return;try{fs.rmSync(tokenPath(),{force:true});await notice(win,'Saved update access removed.');}catch{await notice(win,'Could not remove saved access.');}}
module.exports={check,saveToken,clearToken};
