'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto'),R=require('./rbac.cjs'),S=require('./security.cjs');
const file=path.resolve(process.env.NC_DB||'nightcloud-server-data/db.json');
function persist(db){fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(db,null,2),{mode:0o600});fs.renameSync(tmp,file);}
if(require.main===module&&process.argv[2]==='init'){if(fs.existsSync(file))throw Error('Database already exists; refusing to replace owner');const {db,secret}=R.makeDB(process.argv[3]||'Developer');persist(db);console.log('Owner token (store privately, shown once): '+secret);process.exit(0);}
if(require.main===module&&['enable-2fa','recover-owner'].includes(process.argv[2])){if(!fs.existsSync(file))throw Error('Initialize database first');const db=JSON.parse(fs.readFileSync(file,'utf8'));const recover=process.argv[2]==='recover-owner';const u=recover?db.users.find(x=>x.owner):db.users.find(x=>x.id===process.argv[3]||x.name===process.argv[3]);if(!u||!S.privileged(db,u))throw Error('Administrative account not found');u.totpSecret=S.secret();u.totpLast=-1;let replacement;if(recover){replacement=R.token();u.hash=R.hash(replacement);}R.audit(db,u,recover?'security.owner_recovery':'security.2fa_provision',u.id);persist(db);console.log('PRIVATE authenticator setup key (TOTP, SHA1, 6 digits, 30 seconds): '+u.totpSecret);if(replacement)console.log('PRIVATE new owner token: '+replacement);process.exit(0);}
function createServer(initial,save,options={}){let db=initial;const limits=new Map(),failures=new Map(),sessions=S.sessions(options.clock||Date.now,options.ttl);const clock=options.clock||Date.now;
function limited(map,key,max,window){const now=clock();for(const [k,v] of map)if(v.until<=now)map.delete(k);let r=map.get(key);if(!r){if(map.size>=2000)return true;r={count:0,until:now+window};map.set(key,r);}return ++r.count>max;}
const bearer=req=>{const h=req.headers.authorization;return typeof h==='string'&&/^Bearer [A-Za-z0-9_-]{43}$/.test(h)?h.slice(7):'';};
const publicRead=(m,p)=>m==='GET'&&['/api/me','/api/announcements'].includes(p);
function guard(req){const origin=req.headers.origin;if(origin&&(!/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(origin)||origin!==('http://'+req.headers.host)))deny();if(req.headers['sec-fetch-site']==='cross-site')deny();}

const send=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()'});res.end(JSON.stringify(value));};
const staticFiles={'/':'admin.html','/admin.js':'admin.js','/admin.css':'admin.css'};
function readBody(req){return new Promise((resolve,reject)=>{let buf='',size=0;req.on('data',c=>{size+=c.length;if(size>32768){reject(Error('Body too large'));req.destroy();}else buf+=c;});req.on('end',()=>{try{resolve(JSON.parse(buf||'{}'));}catch{reject(Error('Invalid JSON'));}});req.on('error',reject);});}
function allowed(u,p){if(!R.has(db,u,p))throw Object.assign(Error('Forbidden'),{status:403});}
function deny(){throw Object.assign(Error('Forbidden'),{status:403});}
function missing(){throw Object.assign(Error('Not found'),{status:404});}
return http.createServer({requestTimeout:15000,headersTimeout:10000,keepAliveTimeout:5000,maxHeaderSize:8192},async(req,res)=>{try{
const url=new URL(req.url,'http://localhost'),p=url.pathname,m=req.method;
if(m==='GET'&&Object.hasOwn(staticFiles,p)){const n=staticFiles[p];res.writeHead(200,{'Content-Type':n.endsWith('.html')?'text/html; charset=utf-8':n.endsWith('.js')?'text/javascript; charset=utf-8':'text/css; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; connect-src 'self'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(fs.readFileSync(path.join(__dirname,n)));return;}
if(m==='GET'&&p==='/api/health')return send(res,200,{service:'NightCloud',version:2});
if(!p.startsWith('/api/'))return send(res,404,{error:'Not found'});
const ip=req.socket.remoteAddress||'unknown';if(limited(limits,ip,180,60000))return send(res,429,{error:'Rate limit'});
const credential=bearer(req);
if(p==='/api/admin/session'&&m==='POST'){
 guard(req);if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(res,415,{error:'JSON required'});
 if(limited(failures,'ip:'+ip,12,300000))return send(res,429,{error:'Too many login attempts'});
 const v=await readBody(req),u=R.authenticate(db,credential);
 if(!u||!S.privileged(db,u))return send(res,403,{error:'Administrative login denied'});
 if(limited(failures,'user:'+u.id,5,300000))return send(res,429,{error:'Too many login attempts'});
 const n=S.verify(u.totpSecret,v?.code,u.totpLast??-1,clock());
 if(n===null){if(u.totpSecret){const old=JSON.stringify(db);try{R.audit(db,u,'security.login_failed',u.id);save(db);}catch{db=JSON.parse(old);}}return send(res,403,{error:u.totpSecret?'Invalid or already used 2FA code':'2FA setup required by server operator'});}
 const old=JSON.stringify(db);try{u.totpLast=n;R.audit(db,u,'security.login',u.id);save(db);}catch{db=JSON.parse(old);throw Error('Could not persist login');}
 failures.delete('user:'+u.id);return send(res,200,sessions.issue(u));
}
if(p==='/api/admin/session'&&m==='DELETE'){guard(req);sessions.revoke(credential);return send(res,200,{ok:true});}
const admin=sessions.authenticate(db,credential);
const u=admin||(publicRead(m,p)?R.authenticate(db,credential):null);
if(!u)return send(res,401,{error:'Authentication or administrative session required'});
if(m==='GET'){if(p==='/api/me')return send(res,200,R.profile(db,u));if(p==='/api/roles')return send(res,200,db.roles.filter(r=>r.visible||R.has(db,u,'users.view')));if(p==='/api/summary'){allowed(u,'users.view');return send(res,200,{users:db.users.length,blocked:db.users.filter(x=>x.blocked).length,roles:db.roles.length,announcements:db.announcements.length,maintenance:db.maintenance});}if(p==='/api/users'){allowed(u,'users.view');return send(res,200,db.users.map(x=>R.publicUser(db,x)));}if(p==='/api/audit'){allowed(u,'audit.view');return send(res,200,db.audit.slice(0,200));}if(p==='/api/announcements')return send(res,200,db.announcements.slice(0,100));return send(res,404,{error:'Not found'});}
if(!['POST','PUT','DELETE'].includes(m))return send(res,405,{error:'Method not allowed'});
if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(res,415,{error:'JSON required'});
guard(req);const v=await readBody(req);if(!v||typeof v!=='object'||Array.isArray(v))return send(res,400,{error:'Invalid body'});
// All mutations are synchronous after body read. Re-authenticate in case a role changed while reading.
const actor=sessions.authenticate(db,credential);if(!actor)return send(res,401,{error:'Unauthorized'});const old=JSON.stringify(db);let result;
try{
if(p==='/api/users'&&m==='POST'){allowed(actor,'users.create');const name=typeof v.name==='string'?v.name.trim().slice(0,80):'';if(!name||db.users.some(x=>x.name.toLowerCase()===name.toLowerCase()))throw Error('Name missing or already exists');const secret=R.token(),target={id:randomUUID(),name,owner:false,hash:R.hash(secret),roles:[],badge:'',blocked:false};db.users.push(target);R.audit(db,actor,'user.create',target.id);result={user:R.publicUser(db,target),token:secret};}
else if(p==='/api/roles'&&m==='POST'){allowed(actor,'roles.create');const role={id:randomUUID(),...R.roleInput(v)};if(!R.manageRole(db,actor,role))deny();db.roles.push(role);R.audit(db,actor,'role.create',role.id);result=role;}
else if(/^\/api\/roles\/[\w-]+$/.test(p)&&['PUT','DELETE'].includes(m)){const role=db.roles.find(r=>r.id===p.split('/').pop());if(!role)missing();if(!R.manageRole(db,actor,role))deny();if(m==='PUT'){allowed(actor,'roles.edit');const updated={id:role.id,...R.roleInput(v)};if(!R.manageRole(db,actor,updated))deny();Object.assign(role,updated);result=role;}else{allowed(actor,'roles.delete');db.roles=db.roles.filter(r=>r.id!==role.id);for(const x of db.users)x.roles=x.roles.filter(id=>id!==role.id);result={ok:true};}R.audit(db,actor,m==='PUT'?'role.edit':'role.delete',role.id);}
else if(/^\/api\/users\/[\w-]+\/roles$/.test(p)&&m==='PUT'){const target=db.users.find(x=>x.id===p.split('/')[3]);if(!R.subordinate(db,actor,target))deny();if(!Array.isArray(v.roles)||v.roles.some(id=>!db.roles.some(r=>r.id===id)))throw Error('Unknown role');const next=[...new Set(v.roles)];for(const id of next.filter(x=>!target.roles.includes(x))){allowed(actor,'roles.assign');if(!R.manageRole(db,actor,db.roles.find(r=>r.id===id)))deny();}for(const id of target.roles.filter(x=>!next.includes(x))){allowed(actor,'roles.revoke');if(!R.manageRole(db,actor,db.roles.find(r=>r.id===id)))deny();}target.roles=next;R.audit(db,actor,'user.roles',target.id);result=R.publicUser(db,target);}
else if(/^\/api\/users\/[\w-]+\/(block|rotate)$/.test(p)&&m==='PUT'){const target=db.users.find(x=>x.id===p.split('/')[3]);if(!R.subordinate(db,actor,target))deny();if(p.endsWith('/block')){allowed(actor,'users.block');if(typeof v.blocked!=='boolean')throw Error('Boolean required');target.blocked=v.blocked;R.audit(db,actor,v.blocked?'user.block':'user.unblock',target.id);result=R.publicUser(db,target);}else{allowed(actor,'users.rotate');const secret=R.token();target.hash=R.hash(secret);R.audit(db,actor,'user.rotate',target.id);result={user:R.publicUser(db,target),token:secret};}}
else if(/^\/api\/users\/[\w-]+\/badge$/.test(p)&&m==='PUT'){allowed(actor,'badges.assign');const target=db.users.find(x=>x.id===p.split('/')[3]);if(!R.subordinate(db,actor,target))deny();target.badge=typeof v.badge==='string'?v.badge.slice(0,80):'';R.audit(db,actor,'user.badge',target.id);result=R.publicUser(db,target);}
else if(p==='/api/announcements'&&m==='POST'){allowed(actor,'announcements.publish');const msg=typeof v.text==='string'?v.text.trim().slice(0,1000):'';if(!msg)throw Error('Empty announcement');const a={id:randomUUID(),text:msg,at:new Date().toISOString()};db.announcements.unshift(a);db.announcements=db.announcements.slice(0,500);R.audit(db,actor,'announcement.publish',a.id);result=a;}
else if(/^\/api\/announcements\/[\w-]+$/.test(p)&&m==='DELETE'){allowed(actor,'announcements.publish');const id=p.split('/').pop();if(!db.announcements.some(a=>a.id===id))missing();db.announcements=db.announcements.filter(a=>a.id!==id);R.audit(db,actor,'announcement.delete',id);result={ok:true};}
else if(p==='/api/maintenance'&&m==='PUT'){allowed(actor,'maintenance.manage');if(typeof v.enabled!=='boolean')throw Error('Boolean required');db.maintenance=v.enabled;R.audit(db,actor,'maintenance',v.enabled);result={enabled:db.maintenance};}
else missing();
save(db);if(/^role\.|^user\./.test(db.audit[0]?.action||'')&&['role.edit','role.delete','user.roles','user.block','user.unblock','user.rotate'].includes(db.audit[0]?.action)){/* current rights, blocked state and token hash are checked on every request */}}catch(e){db=JSON.parse(old);throw e;}return send(res,200,result);
}catch(e){if(!res.headersSent&&!res.destroyed)send(res,e.status||400,{error:e.status?e.message:'Request could not be completed'});}});}
if(require.main===module){if(!fs.existsSync(file))throw Error('Initialize with: node server/server.cjs init YourName');const db=JSON.parse(fs.readFileSync(file,'utf8'));const port=Number(process.env.NC_PORT||8787);createServer(db,persist).listen(port,process.env.NC_HOST||'127.0.0.1',()=>console.log('NightCloud server listening on port '+port));}
module.exports={createServer};