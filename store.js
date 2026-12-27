/* CloverChat store: a small Firebase Realtime Database shaped facade over Cloud Firestore.
   index.js keeps calling db.ref(path) exactly as before; this file maps each path to a
   Firestore document or collection. Firestore is the store the site reads from; every write
   is then mirrored to the old Realtime Database as a backup, and a failed mirror never
   blocks the write the user made. Rollback = revert this commit, nothing else changes.
   storeFor(app) builds the same facade on a named Firebase app: each signed-in account on
   this browser runs on its own app instance, so reads and writes carry its own auth uid. */
window.storeFor=function(app){
"use strict";
function fs(){return app.firestore();}
const COL={chat:"chat",messages:"messages",items:"chats",ai:"messages"};
function FV(){return firebase.firestore.FieldValue;}
function rtdb(){try{return app.database?app.database():null;}catch(e){return null;}}
function mirrorWrite(path,value,merge){
 const rt=rtdb();
 if(!rt||value===undefined)return;
 try{
  const r=merge?rt.ref(path).update(value):rt.ref(path).set(value);
  if(r&&typeof r.catch==="function")r.catch(e=>console.warn("store: RTDB mirror failed",path,(e&&(e.code||e.message))||e));
 }catch(e){console.warn("store: RTDB mirror threw",path,e);}
}
function mirrorDelete(path){
 const rt=rtdb();
 if(!rt)return;
 try{
  const r=rt.ref(path).remove();
  if(r&&typeof r.catch==="function")r.catch(e=>console.warn("store: RTDB mirror delete failed",path,(e&&(e.code||e.message))||e));
 }catch(e){console.warn("store: RTDB mirror delete threw",path,e);}
}

function parts(path){return String(path||"").split("/").filter(Boolean);}
/* pushTokens lives only in the Realtime Database (the app writes it there), so these paths
   bypass the Firestore facade entirely. Without this the site threw "unknown path" and no
   browser could ever register a web push token. */
function rtRef(path){
 const s=parts(path);
 if(!s.length||s[0]!=="pushTokens")return null;
 const rt=rtdb();
 return rt?rt.ref(path):null;
}
function isObj(v){return v&&typeof v==="object"&&!Array.isArray(v);}
function unwrap(data){
 if(!data)return null;
 const keys=Object.keys(data);
 if(keys.length===1&&keys[0]==="v")return data.v;
 return data;
}
function wrap(value){return isObj(value)?value:{v:value};}
function toMs(v){return typeof v==="number"?v:(v&&v.toMillis?v.toMillis():Date.now());}

function docRef(p){
 const s=parts(p);
 if(s.length===2&&s[0]==="users")return fs().collection("users").doc(s[1]);
 if(s.length===2&&s[0]==="usernames")return fs().collection("usernames").doc(s[1]);
 if(s.length===2&&s[0]==="chat")return fs().collection("chat").doc(s[1]);
 if(s.length===4&&s[0]==="chats"&&s[2]==="messages")return fs().collection("chats").doc(s[1]).collection("messages").doc(s[3]);
 if(s.length===3&&s[0]==="userChats")return fs().collection("userChats").doc(s[1]).collection("chats").doc(s[2]);
 if(s.length===4&&s[0]==="userChats")return fs().collection("userChats").doc(s[1]).collection("chats").doc(s[3]);
 if(s.length===4&&s[0]==="aiChats"&&s[2]==="messages")return fs().collection("aiChats").doc(s[1]).collection("messages").doc(s[3]);
 return null;
}

function collectionRef(p){
 const s=parts(p);
 if(s.length===1&&s[0]==="chat")return fs().collection("chat");
 if(s.length===3&&s[0]==="chats"&&s[2]==="messages")return fs().collection("chats").doc(s[1]).collection("messages");
 if(s.length===2&&s[0]==="userChats")return fs().collection("userChats").doc(s[1]).collection("chats");
 if(s.length===3&&s[0]==="aiChats"&&s[2]==="messages")return fs().collection("aiChats").doc(s[1]).collection("messages");
 return null;
}

function snapOf(doc){
 return {key:doc.id,exists:()=>doc.exists,val:()=>doc.exists?unwrap(doc.data()):null};
}
function querySnap(docs,order){
 const out=docs.map(snapOf);
 if(order)out.sort(order);
 out.exists=()=>out.length>0;
 out.val=()=>{const o={};for(const s of out)o[s.key]=s.val();return out.length?o:null;};
 return out;
}
function msOf(s){
 const v=s&&typeof s.val==="function"?s.val():null;
 const t=v&&v.time;
 if(typeof t==="number")return t;
 if(typeof t==="string"&&t.trim()!==""){const n=Number(t);return Number.isFinite(n)?n:0;}
 if(t&&typeof t.toMillis==="function")return t.toMillis();
 if(t&&typeof t.seconds==="number")return t.seconds*1000+Math.floor((t.nanoseconds||0)/1e6);
 return 0;
}

function Ref(path){
 this.path=path;
 this._order=null;
 this._limit=0;
 this._subs=[];
}
Ref.prototype.orderByChild=function(key){this._order=key;return this;};
Ref.prototype.limitToLast=function(n){this._limit=n;return this;};
Ref.prototype.startAt=function(v){this._startAt=v;return this;};
/* نهاية المدى: نفس فكرة startAt بس للاتجاه التاني، عشان التحميل صفحة ورا صفحة */
Ref.prototype.endAt=function(v){this._endAt=v;return this;};
Ref.prototype._query=function(){
 const col=collectionRef(this.path);
 if(!col)return null;
 if(!this._order&&!this._limit)return null;
 const field=this._order||"time";
 let q=col.orderBy(field);
 if(this._startAt!==undefined&&this._startAt!==null)q=q.where(field,">=",this._startAt);
 if(this._endAt!==undefined&&this._endAt!==null)q=q.where(field,"<=",this._endAt);
 if(this._limit)q=q.limitToLast(this._limit);
 return q;
};
Ref.prototype.on=function(event,cb,cancel){
 const self=this;
 const rt0=rtRef(this.path);
 if(rt0){
  rt0.on(event,cb,e=>{if(typeof cancel==="function"){try{cancel(e);}catch(x){}}});
  this._subs.push({event,cb,un:()=>rt0.off(event,cb)});
  return cb;
 }
 const onErr=err=>{
  if(typeof cancel==="function"){try{cancel(err);}catch(e){console.error(e);}}
  console.error("store on "+event,self.path,err);
 };
 if(event==="value"){
  const col=collectionRef(this.path);
  if(col){
   const q=this._query()||col;
   const un=q.onSnapshot(s=>{
    const docs=[];
    s.forEach(d=>docs.push(d));
    cb(querySnap(docs,(a,b)=>msOf(a)-msOf(b)));
   },onErr);
   this._subs.push({event,cb,un});
   return cb;
  }
  const d=docRef(this.path);
  if(!d)throw new Error("store: unknown path "+this.path);
  const un=d.onSnapshot(s=>cb(snapOf(s)),onErr);
  this._subs.push({event,cb,un});
  return cb;
 }
 const q=this._query()||collectionRef(this.path);
 if(!q)throw new Error("store: unknown collection "+this.path);
 const un=q.onSnapshot(s=>{
  s.docChanges().forEach(ch=>{
   const child={key:ch.doc.id,val:()=>unwrap(ch.doc.data())};
   if(ch.type==="added"&&event==="child_added")cb(child);
   if(ch.type==="removed"&&event==="child_removed")cb(child);
   /* العلامات بتتغير بعد الإرسال: لازم child_changed عشان الصح يتحوّل أزرق */
   if(ch.type==="modified"&&event==="child_changed")cb(child);
  });
 },onErr);
 this._subs.push({event,cb,un});
 return cb;
};
Ref.prototype.off=function(event,cb){
 this._subs=this._subs.filter(s=>{
  const hit=(!event||s.event===event)&&(!cb||s.cb===cb);
  if(hit&&s.un)s.un();
  return !hit;
 });
};
Ref.prototype.once=async function(){
 const rt0=rtRef(this.path);
 if(rt0){
  const sn=await rt0.once("value");
  return {key:String(this.path||"").split("/").pop(),val:()=>sn.val(),exists:()=>sn.exists()};
 }
 const col=collectionRef(this.path);
 if(col){
  const s=await (this._query()||col).get();
  const docs=[];
  s.forEach(d=>docs.push(d));
  return querySnap(docs,(a,b)=>msOf(a)-msOf(b));
 }
 const d=docRef(this.path);
 if(!d)throw new Error("store: unknown path "+this.path);
 return snapOf(await d.get());
};
Ref.prototype.set=async function(value){
 const rt0=rtRef(this.path);
 if(rt0)return rt0.set(value);
 const d=docRef(this.path);
 if(!d)throw new Error("store: unknown path "+this.path);
 const res=await d.set(wrap(value));
 mirrorWrite(this.path,value,false);
 return res;
};
Ref.prototype.update=async function(value){
 const rt0=rtRef(this.path);
 if(rt0)return rt0.update(value);
 if(!this.path){
  const map=value||{};
  const batch=fs().batch();
  Object.keys(map).forEach(p=>{
   const d=docRef(p);
   if(!d)throw new Error("store: unknown path "+p);
   batch.set(d,map[p],{merge:true});
  });
  const res=await batch.commit();
  Object.keys(map).forEach(p=>mirrorWrite(p,map[p],true));
  return res;
 }
 const d=docRef(this.path);
 if(!d)throw new Error("store: unknown path "+this.path);
 const res=await d.set(value,{merge:true});
 mirrorWrite(this.path,value,true);
 return res;
};
Ref.prototype.remove=async function(){
 const rt0=rtRef(this.path);
 if(rt0)return rt0.remove();
 const d=docRef(this.path);
 if(!d)throw new Error("store: unknown path "+this.path);
 const res=await d.delete();
 mirrorDelete(this.path);
 return res;
};
Ref.prototype.transaction=async function(fn){
 const d=docRef(this.path);
 if(!d)throw new Error("store: unknown path "+this.path);
 try{
  const res=await fs().runTransaction(async tx=>{
   const s=await tx.get(d);
   const cur=s.exists?unwrap(s.data()):null;
   const next=fn(cur);
   if(next===undefined)return {committed:false};
   if(next===null)tx.delete(d);else tx.set(d,wrap(next));
   return {committed:true,next};
  });
  if(res.committed){
   if(res.next===null)mirrorDelete(this.path);else mirrorWrite(this.path,res.next,false);
  }
  return res;
 }catch(e){
  console.error("store transaction",this.path,e);
  return {committed:false,error:e};
 }
};
Ref.prototype.push=function(value){
 const col=collectionRef(this.path);
 const id=col?col.doc().id:fs().collection("chat").doc().id;
 const childPath=String(this.path||"").replace(/\/+$/,"")+"/"+id;
 const out={key:id};
 const write=v=>col.doc(id).set(wrap(v)).then(r=>{mirrorWrite(childPath,v,false);return r;});
 if(value!==undefined){
  const p=write(value);
  out.then=p.then.bind(p);
  out.catch=p.catch.bind(p);
  return out;
 }
 out.set=v=>write(v);
 return out;
};

const root={
 ref(path){return new Ref(path==null?"":String(path));},
 timestamp:()=>Date.now(),
 update:async function(map){
  const batch=fs().batch();
  Object.keys(map).forEach(p=>{
   const d=docRef(p);
   if(!d)throw new Error("store: unknown path "+p);
   batch.set(d,map[p],{merge:true});
  });
  const res=await batch.commit();
  Object.keys(map).forEach(p=>mirrorWrite(p,map[p],true));
  return res;
 },
 serverTimestamp:()=>FV().serverTimestamp()
};

return root;
};
/* الملف ده بيتحمّل قبل index.js اللي بيعمل initializeApp، فممنوع نطلب firebase.app() هنا:
   بنحلّ التطبيق الافتراضي أول استخدام، وبنكاش النتيجة بعد كده */
var _defaultStore=null;
function resolveStore(){
 if(_defaultStore)return _defaultStore;
 if(!firebase.apps||!firebase.apps.length)throw new Error("store: Firebase app not ready");
 _defaultStore=window.storeFor(firebase.app());
 return _defaultStore;
}
/* بروكسي: القراءة نفسها مابتلمسش فايربيز، وأول استخدام بيحلّ التطبيق الافتراضي وقتها */
var _lazyStore=new Proxy({},{get:function(t,k){return resolveStore()[k];}});
window.store=_lazyStore;
window.db=_lazyStore;
