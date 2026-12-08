/* Supabase sync + sign-in with employee ID and password.
   Every record is one row in public.records (kind, id, data). The browser keeps its localStorage copy as a cache;
   after each local save the changed rows are pushed, and changes from other devices arrive via Realtime.
   Accounts live in public.members (Supabase Auth email = <employee id>@<emailDomain>); only active members can read or write. */
(function(){
const CFG=window.TRM_CONFIG||{};
const ST=window.TRM_STORE, SF=window.TRM_STAFF, X=window.__trmx;
const DOMAIN=CFG.emailDomain;
const emailOf=code=>String(code||'').trim().toLowerCase()+'@'+DOMAIN;
let me=null;   // {employee_code, display_name, role}
const status={mode:'local',state:'idle',err:''};
let sb=null, pushT=null, pulling=false, ready=false;
/* last state known to be in the cloud, as key -> short hash; kept in localStorage so unsent changes survive a reload */
const SKEY='trm.synced.v1';
const hash=str=>{let h=5381;for(let i=0;i<str.length;i++)h=((h<<5)+h+str.charCodeAt(i))|0;return (h>>>0).toString(36)+str.length.toString(36);};
let synced=(()=>{try{const o=JSON.parse(localStorage.getItem(SKEY)||'null');return o?new Map(Object.entries(o)):null;}catch(e){return null;}})();   // null = this browser never synced
function saveSynced(){try{localStorage.setItem(SKEY,JSON.stringify(Object.fromEntries(synced||[])));}catch(e){}}

/* ---------- local state <-> rows ---------- */
function rows(){
  const D=ST.snapshot(), m=new Map(), put=(k,id,data)=>m.set(k+'/'+id,{kind:k,id:String(id),data});
  put('meta','main',{version:D.version,source:D.source,demo:!!D.demo,cleanBaseline:!!D.cleanBaseline,makerSeeded:!!D.makerSeeded});
  D.inspections.forEach(x=>put('insp',x.id,x)); D.damages.forEach(x=>put('dmg',x.id,x)); D.replacements.forEach(x=>put('rep',x.id,x));
  Object.entries(D.rolls).forEach(([k,v])=>put('roll',k,v)); Object.entries(D.plans).forEach(([k,v])=>put('plan',k,v)); Object.entries(D.inventory).forEach(([k,v])=>put('inv',k,v));
  SF.people.forEach(p=>put('staff',p.code,p));
  let logo=''; try{logo=localStorage.getItem('trm.logo')||'';}catch(e){} if(logo) put('setting','logo',{url:logo});
  return m;
}
function fromRows(list){
  const meta=(list.find(r=>r.kind==='meta')||{}).data||{};
  const D={version:2,demo:!!meta.demo,source:meta.source||'',cleanBaseline:!!meta.cleanBaseline,makerSeeded:!!meta.makerSeeded,rolls:{},inspections:[],damages:[],replacements:[],plans:{},inventory:{}};
  const staff=[]; let logo='';
  list.forEach(({kind,id,data})=>{
    if(kind==='insp')D.inspections.push(data); else if(kind==='dmg')D.damages.push(data); else if(kind==='rep')D.replacements.push(data);
    else if(kind==='roll')D.rolls[id]=data; else if(kind==='plan')D.plans[id]=data; else if(kind==='inv')D.inventory[id]=data;
    else if(kind==='staff')staff.push(data); else if(kind==='setting'&&id==='logo')logo=data.url||'';
  });
  return {D,staff,logo};
}

/* ---------- push / pull ---------- */
function schedulePush(){ if(status.mode!=='cloud'||pulling) return; clearTimeout(pushT); pushT=setTimeout(push,500); setState('saving'); }
function dirtyOf(now){ // local changes not yet in the cloud
  const up=[],del=[]; if(!synced) return {up,del};
  now.forEach((r,k)=>{if(synced.get(k)!==hash(JSON.stringify(r.data)))up.push(r);});
  synced.forEach((_,k)=>{if(!now.has(k))del.push(k);});
  return {up,del};
}
async function push(){
  if(!sb||status.mode!=='cloud') return;
  pushT=null;
  if(!synced) synced=new Map();
  const {up,del}=dirtyOf(rows());
  if(!up.length&&!del.length){setState('synced');return;}
  try{
    for(let i=0;i<up.length;i+=500){const {error}=await sb.from('records').upsert(up.slice(i,i+500).map(r=>({kind:r.kind,id:r.id,data:r.data})));if(error)throw error;}
    for(const k of del){const [kind,...rest]=k.split('/');const {error}=await sb.from('records').delete().eq('kind',kind).eq('id',rest.join('/'));if(error)throw error;}
    up.forEach(r=>synced.set(r.kind+'/'+r.id,hash(JSON.stringify(r.data)))); del.forEach(k=>synced.delete(k)); saveSynced();
    setState('synced');
  }catch(e){setState('error',e.message||String(e)); clearTimeout(pushT); pushT=setTimeout(push,8000);}
}
async function fetchAll(){
  const out=[]; for(let from=0;;from+=1000){const {data,error}=await sb.from('records').select('kind,id,data').range(from,from+999);if(error)throw error;out.push(...data);if(data.length<1000)break;} return out;
}
async function pull(){
  if(!sb) return; pulling=true;
  try{
    const list=await fetchAll();
    if(!list.length){ pulling=false; synced=new Map(); await push(); return; }   // first device seeds the cloud
    // keep local changes that never reached the cloud (made offline, or before a reload) on top of the cloud copy
    const local=rows(), {up,del}=dirtyOf(local);
    const merged=new Map(list.map(r=>[r.kind+'/'+r.id,r]));
    up.forEach(r=>merged.set(r.kind+'/'+r.id,r)); del.forEach(k=>merged.delete(k));
    const {D,staff,logo}=fromRows([...merged.values()]);
    synced=new Map(list.map(r=>[r.kind+'/'+r.id,hash(JSON.stringify(r.data))])); saveSynced();
    try{ if(logo) localStorage.setItem('trm.logo',logo); else localStorage.removeItem('trm.logo'); }catch(e){}
    SF.replaceAll(staff); ST.replaceAll(D); X.renderBrand&&X.renderBrand();
    pulling=false;
    if(up.length||del.length) await push(); else setState('synced');
  }catch(e){pulling=false;setState('error',e.message||String(e));}
}

/* ---------- status chip ---------- */
function setState(s,err){status.state=s;status.err=err||'';renderChip();}
function renderChip(){
  let c=document.getElementById('cloudChip');
  if(!c){c=document.createElement('button');c.id='cloudChip';c.type='button';c.className='cloudchip';const nav=document.querySelector('.nav');nav.insertBefore(c,document.getElementById('opChip'));c.onclick=()=>{if(status.mode==='cloud')pull();else showGate();};}
  const off=status.mode==='cloud'&&!navigator.onLine;
  const t=off?['ไม่มีอินเทอร์เน็ต','บันทึกในเครื่อง รอส่ง']:({local:['ออฟไลน์','เก็บในเครื่องนี้'],synced:['ซิงก์แล้ว','Cloud'],saving:['กำลังบันทึก…','Cloud'],error:['ซิงก์ไม่ได้','กดเพื่อลองใหม่']}[status.mode==='local'?'local':status.state]||['…','']);
  c.dataset.s=off?'error':(status.mode==='local'?'local':status.state); c.title=status.err||t[1];
  c.innerHTML=`<i></i><span class="bi"><span class="th">${t[0]}</span><span class="en">${t[1]}</span></span>`;
}

/* ---------- sign-in ---------- */
const NETERR='เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่';
function showGate(msg,code){
  let g=document.getElementById('gate');
  if(!g){g=document.createElement('div');g.id='gate';g.className='gate';document.body.appendChild(g);}
  let last='';try{last=localStorage.getItem('trm.lastId')||'';}catch(e){}
  g.innerHTML=`<form class="gatebox glass" id="gateForm" autocomplete="on"><div class="gh2"><span id="gateLogo"></span><div><b>Table Roll Management</b><span>UACJ (Thailand) · Hot Rolling Mill</span></div></div>
    <label for="gateId">รหัสพนักงาน</label><input id="gateId" name="username" autocomplete="username" autocapitalize="off" spellcheck="false" inputmode="text" maxlength="20" value="${String(code??last).replace(/[^A-Za-z0-9_-]/g,'')}" required>
    <label for="gatePw">รหัสผ่าน</label><div class="pwrow"><input id="gatePw" name="password" type="password" autocomplete="current-password" maxlength="72" required><button type="button" class="pweye" id="gateEye" aria-label="แสดงรหัสผ่าน" aria-pressed="false"><svg class="i" viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></div>
    <span class="err" id="gateErr" ${msg?'':'hidden'}>${msg||''}</span>
    <button class="btn pri" id="gateGo">เข้าสู่ระบบ</button>
    <button type="button" class="btn" id="gateLocal" hidden>ใช้แบบออฟไลน์บนเครื่องนี้</button>
    <span class="sevname">ลืมรหัสผ่าน ติดต่อผู้ดูแลระบบ (Admin) เพื่อตั้งรหัสใหม่</span></form>`;
  let l='';try{l=localStorage.getItem('trm.logo')||'';}catch(e){} document.getElementById('gateLogo').innerHTML=`<img src="${l||'icons/icon-192.png'}" alt="" style="${l?'':'height:52px;border-radius:14px'}">`;
  g.hidden=false;
  const id=document.getElementById('gateId'), pw=document.getElementById('gatePw');
  setTimeout(()=>(id.value?pw:id).focus(),50);
  if(msg===NETERR) document.getElementById('gateLocal').hidden=false;
  document.getElementById('gateLocal').onclick=()=>{status.mode='local';g.hidden=true;renderChip();};
  document.getElementById('gateEye').onclick=e=>{const on=pw.type==='password';pw.type=on?'text':'password';e.currentTarget.setAttribute('aria-pressed',on);};
  document.getElementById('gateForm').onsubmit=async e=>{e.preventDefault();const b=document.getElementById('gateGo');b.disabled=true;b.textContent='กำลังเข้าสู่ระบบ…';
    const code=id.value.trim();
    try{const {error}=await sb.auth.signInWithPassword({email:emailOf(code),password:pw.value});
      if(error){showGate(/fetch|network/i.test(error.message)?NETERR:'รหัสพนักงานหรือรหัสผ่านไม่ถูกต้อง',code);return;}
      try{localStorage.setItem('trm.lastId',code);}catch(e){}
      g.hidden=true; await connected();
    }catch(err){showGate(NETERR,code);}};
}
async function loadMe(){
  const {data:u}=await sb.auth.getUser(); const uid=u&&u.user&&u.user.id; if(!uid) return null;
  const {data,error}=await sb.from('members').select('employee_code,display_name,role,active').eq('user_id',uid).maybeSingle();
  if(error) throw error; return data;
}
async function connected(){
  try{ me=await loadMe(); }catch(e){ setState('error',e.message||String(e)); return; }
  if(!me||!me.active){ await sb.auth.signOut(); me=null; showGate('บัญชีนี้ถูกปิดใช้งาน หรือยังไม่ได้ลงทะเบียน ติดต่อผู้ดูแลระบบ'); return; }
  status.mode='cloud'; setState('saving'); await pull();
  // the signed-in person is the recorder; make sure their name is on the staff list
  if(!SF.find(me.employee_code)) SF.addMany([{code:me.employee_code,name:me.display_name||me.employee_code,position:me.role==='admin'?'Admin':''}],'');
  SF.setOperator(me.employee_code);
  if(!ready){ready=true;
    sb.channel('records').on('postgres_changes',{event:'*',schema:'public',table:'records'},()=>{clearTimeout(window.__trmPullT);window.__trmPullT=setTimeout(()=>{if(status.state==='synced')pull();},800);}).subscribe();
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&status.mode==='cloud')pull();});
  }
  window.dispatchEvent(new Event('trm-auth'));
}
/* admin: accounts (uses the existing admin_* functions; they check the admin role in the database) */
async function members(){const {data,error}=await sb.from('members').select('employee_code,display_name,role,active,created_at').order('employee_code');if(error)throw error;return data;}
async function rpc(fn,args){const {error}=await sb.rpc(fn,args);if(error)throw new Error(error.message);}

/* ---------- boot ---------- */
ST.onSave(schedulePush); SF.onSave(schedulePush);
addEventListener('offline',renderChip); addEventListener('online',()=>{renderChip();if(status.mode==='cloud')pull();});
window.TRM_CLOUD={status,pull,logoChanged:schedulePush,
  get me(){return me;}, get isAdmin(){return !!(me&&me.role==='admin'&&status.mode==='cloud');},
  members, createMember:(code,name,password,role)=>rpc('admin_create_member',{p_code:code,p_name:name,p_password:password,p_role:role}),
  resetPassword:(code,password)=>rpc('admin_reset_password',{p_code:code,p_password:password}),
  updateMember:(code,name,role,active)=>rpc('admin_update_member',{p_code:code,p_name:name,p_role:role,p_active:active}),
  signOut:async()=>{clearTimeout(pushT);if(status.mode==='cloud'){try{await push();}catch(e){}}me=null;SF.setOperator(null);status.mode='local';renderChip();showGate();window.dispatchEvent(new Event('trm-auth'));
    if(sb){try{await sb.auth.signOut({scope:'local'});}catch(e){}}}};
renderChip();
if(!CFG.url||!CFG.key||!DOMAIN) return;             // no cloud configured: local mode
if(location.protocol==='http:'&&!/^(localhost|127\.)/.test(location.hostname)) return;
if(/claude|anthropic/.test(location.hostname)) return;  // preview inside claude.ai: offline demo only
const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
s.onload=async()=>{
  sb=window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,storageKey:'trm.auth'}});
  try{const {data}=await sb.auth.getSession(); if(data&&data.session) await connected(); else showGate();}
  catch(e){showGate(NETERR);}
};
s.onerror=()=>{status.mode='local';renderChip();};
document.head.appendChild(s);
})();
