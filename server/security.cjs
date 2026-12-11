'use strict';
const {randomBytes,createHmac,timingSafeEqual}=require('node:crypto');
const R=require('./rbac.cjs');
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function encode(buf){let bits=0,v=0,out='';for(const b of buf){v=(v<<8)|b;bits+=8;while(bits>=5){out+=alphabet[(v>>>(bits-=5))&31];}}if(bits)out+=alphabet[(v<<(5-bits))&31];return out;}
function decode(s){let bits=0,v=0,out=[];for(const c of s){const n=alphabet.indexOf(c);if(n<0)throw Error('Invalid 2FA secret');v=(v<<5)|n;bits+=5;if(bits>=8)out.push((v>>>(bits-=8))&255);}return Buffer.from(out);}
function secret(){return encode(randomBytes(20));}
function code(seed,counter){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(counter));const h=createHmac('sha1',decode(seed)).update(b).digest(),i=h[h.length-1]&15;return String((h.readUInt32BE(i)&0x7fffffff)%1000000).padStart(6,'0');}
function verify(seed,value,last=-1,now=Date.now()){if(typeof seed!=='string'||!/^[A-Z2-7]{32}$/.test(seed)||typeof value!=='string'||!/^\d{6}$/.test(value))return null;const c=Math.floor(now/30000);for(const n of [c,c-1,c+1])if(n>last&&n>=0&&timingSafeEqual(Buffer.from(code(seed,n)),Buffer.from(value)))return n;return null;}
function privileged(db,u){return !!u&&(u.owner||[...R.rights(db,u)].some(p=>p!=='beta.access'));}
function sessions(clock=Date.now,ttl=15*60*1000){const active=new Map();function prune(){const now=clock();for(const [k,v] of active)if(v.expires<=now)active.delete(k);}
return {issue(u){prune();for(const [k,v] of active)if(v.id===u.id)active.delete(k);if(active.size>=500)throw Error('Session limit');const token=R.token(),expires=clock()+ttl;active.set(R.hash(token),{id:u.id,hash:u.hash,seed:u.totpSecret,expires});return {token,expires};},authenticate(db,token){if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token))return null;prune();const s=active.get(R.hash(token));if(!s)return null;const u=db.users.find(x=>x.id===s.id);if(!u||u.blocked||u.hash!==s.hash||u.totpSecret!==s.seed||!privileged(db,u)){active.delete(R.hash(token));return null;}return u;},revoke(token){if(typeof token==='string')active.delete(R.hash(token));},revokeUser(id){for(const [k,v] of active)if(v.id===id)active.delete(k);},clear(){active.clear();}};}
module.exports={encode,secret,code,verify,privileged,sessions};