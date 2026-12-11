'use strict';
const {randomBytes,randomUUID,createHash,timingSafeEqual}=require('node:crypto');
const perms=['users.view','users.create','users.block','users.rotate','roles.create','roles.edit','roles.delete','roles.assign','roles.revoke','badges.assign','audit.view','announcements.publish','maintenance.manage','beta.access'];
const hash=t=>createHash('sha256').update(t).digest('hex');
const token=()=>randomBytes(32).toString('base64url');
function safeEqual(a,b){return typeof a==='string'&&typeof b==='string'&&/^[0-9a-f]{64}$/.test(a)&&/^[0-9a-f]{64}$/.test(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));}
function makeDB(name){const secret=token(),owner={id:randomUUID(),name:String(name).trim().slice(0,80)||'Developer',owner:true,hash:hash(secret),roles:[],badge:'',blocked:false};return {secret,db:{version:1,users:[owner],roles:[{id:'admin',name:'Admin',color:'#6495ed',icon:'shield',priority:90,permissions:['users.view','users.create','users.block','users.rotate','roles.assign','roles.revoke','badges.assign','audit.view','announcements.publish'],visible:true},{id:'beta',name:'Beta Tester',color:'#9966cc',icon:'flask',priority:10,permissions:['beta.access'],visible:true}],audit:[],announcements:[],maintenance:false}};}
function authenticate(db,secret){if(typeof secret!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(secret))return null;const h=hash(secret);return db.users.find(u=>!u.blocked&&safeEqual(u.hash,h))||null;}
function rolesOf(db,u){return db.roles.filter(r=>u.roles.includes(r.id));}
function rights(db,u){return new Set(u.owner?perms:rolesOf(db,u).flatMap(r=>r.permissions));}
function priority(db,u){return u.owner?101:Math.max(0,...rolesOf(db,u).map(r=>r.priority));}
function has(db,u,p){return !!u&&(u.owner||rights(db,u).has(p));}
function subordinate(db,actor,target){return !!target&&!target.owner&&actor.id!==target.id&&priority(db,actor)>priority(db,target);}
function manageRole(db,actor,role){return !!role&&(actor.owner||(priority(db,actor)>role.priority&&role.permissions.every(p=>has(db,actor,p))));}
function roleInput(v){const name=typeof v?.name==='string'?v.name.trim().slice(0,48):'';if(!name||name.toLowerCase()==='developer')throw Error('Invalid or reserved role name');if(!Number.isInteger(v.priority)||v.priority<1||v.priority>100)throw Error('Priority must be 1–100');if(!Array.isArray(v.permissions)||v.permissions.some(p=>!perms.includes(p)))throw Error('Unknown permission');return {name,priority:v.priority,color:/^#[0-9a-f]{6}$/i.test(v.color||'')?v.color:'#999999',icon:typeof v.icon==='string'?v.icon.slice(0,40):'',permissions:[...new Set(v.permissions)],visible:v.visible!==false};}
function publicUser(db,u){return {id:u.id,name:u.name,owner:u.owner===true,roles:u.roles,badge:u.badge,blocked:u.blocked,priority:priority(db,u)};}
function profile(db,u){return {user:publicUser(db,u),displayRoles:u.owner?[{id:'owner',name:'Developer',color:'#dc5368',icon:'crown'}]:rolesOf(db,u).filter(r=>r.visible).map(({id,name,color,icon})=>({id,name,color,icon})),permissions:[...rights(db,u)],maintenance:db.maintenance};}
function audit(db,u,action,target){db.audit.unshift({at:new Date().toISOString(),actor:u.id,action,target:String(target||'').slice(0,200)});db.audit=db.audit.slice(0,5000);}
module.exports={perms,hash,token,makeDB,authenticate,rights,priority,has,subordinate,manageRole,roleInput,publicUser,profile,audit};