/* Supabase sync + access code.
   Every record is one row in public.records (kind, id, data). The browser keeps its localStorage copy as a cache;
   after each local save the changed rows are pushed, and changes from other devices arrive via Realtime.
   The access code is the password of one shared Supabase Auth user; it is never stored in this code. */
(function(){
const CFG=window.TRM_CONFIG||{};
const ST=window.TRM_STORE, SF=window.TRM_STAFF, X=window.__trmx;
const ACCESS_EMAIL=CFG.accessEmail;
const status={mode:'local',state:'idle',err:''};
let sb=null, synced=new Map(), pushT=null, pulling=false, ready=false;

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
async function push(){
  if(!sb) return;
  const now=rows(), up=[], del=[];
  now.forEach((r,k)=>{const j=JSON.stringify(r.data);if(synced.get(k)!==j)up.push(r);});
  synced.forEach((_,k)=>{if(!now.has(k))del.push(k);});
  try{
    for(let i=0;i<up.length;i+=500){const {error}=await sb.from('records').upsert(up.slice(i,i+500).map(r=>({kind:r.kind,id:r.id,data:r.data})));if(error)throw error;}
    for(const k of del){const [kind,...rest]=k.split('/');const {error}=await sb.from('records').delete().eq('kind',kind).eq('id',rest.join('/'));if(error)throw error;}
    up.forEach(r=>synced.set(r.kind+'/'+r.id,JSON.stringify(r.data))); del.forEach(k=>synced.delete(k));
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
    const {D,staff,logo}=fromRows(list);
    synced=new Map(list.map(r=>[r.kind+'/'+r.id,JSON.stringify(r.data)]));
    try{ if(logo) localStorage.setItem('trm.logo',logo); else localStorage.removeItem('trm.logo'); }catch(e){}
    SF.replaceAll(staff); ST.replaceAll(D); X.renderBrand&&X.renderBrand();
    setState('synced');
  }catch(e){setState('error',e.message||String(e));}
  pulling=false;
}

/* ---------- status chip ---------- */
function setState(s,err){status.state=s;status.err=err||'';renderChip();}
function renderChip(){
  let c=document.getElementById('cloudChip');
  if(!c){c=document.createElement('button');c.id='cloudChip';c.type='button';c.className='cloudchip';const nav=document.querySelector('.nav');nav.insertBefore(c,document.getElementById('opChip'));c.onclick=()=>{if(status.mode==='cloud')pull();else showGate();};}
  const t={local:['ออฟไลน์','เก็บในเครื่องนี้'],synced:['ซิงก์แล้ว','Supabase'],saving:['กำลังบันทึก…','Supabase'],error:['ซิงก์ไม่ได้','กดเพื่อลองใหม่']}[status.mode==='local'?'local':status.state]||['…',''];
  c.dataset.s=status.mode==='local'?'local':status.state; c.title=status.err||t[1];
  c.innerHTML=`<i></i><span class="bi"><span class="th">${t[0]}</span><span class="en">${t[1]}</span></span>`;
}

/* ---------- access gate ---------- */
function showGate(msg){
  let g=document.getElementById('gate');
  if(!g){g=document.createElement('div');g.id='gate';g.className='gate';document.body.appendChild(g);}
  g.innerHTML=`<form class="gatebox glass" id="gateForm"><div class="gh2"><span id="gateLogo"></span><div><b>Table Roll Management</b><span>UACJ (Thailand) · Hot Rolling Mill</span></div></div>
    <label for="gateCode">รหัสเข้าใช้</label><input id="gateCode" type="password" inputmode="numeric" autocomplete="current-password" maxlength="32" required>
    <span class="err" id="gateErr" ${msg?'':'hidden'}>${msg||''}</span>
    <button class="btn pri" id="gateGo">เข้าใช้งาน</button>
    <button type="button" class="btn" id="gateLocal" hidden>ใช้แบบออฟไลน์บนเครื่องนี้</button>
    <span class="sevname">รหัสเดียวกันทุกเครื่อง · จำการเข้าใช้ไว้ในเครื่องนี้</span></form>`;
  let l='';try{l=localStorage.getItem('trm.logo')||'';}catch(e){} document.getElementById('gateLogo').innerHTML=`<img src="${l||'icons/icon-192.png'}" alt="" style="${l?'':'height:52px;border-radius:14px'}">`;
  g.hidden=false; const i=document.getElementById('gateCode'); setTimeout(()=>i.focus(),50);
  if(msg&&/เชื่อมต่อ/.test(msg)) document.getElementById('gateLocal').hidden=false;
  document.getElementById('gateLocal').onclick=()=>{status.mode='local';g.hidden=true;renderChip();};
  document.getElementById('gateForm').onsubmit=async e=>{e.preventDefault();const b=document.getElementById('gateGo');b.disabled=true;b.textContent='กำลังตรวจรหัส…';
    try{const {error}=await sb.auth.signInWithPassword({email:ACCESS_EMAIL,password:i.value.trim()});
      if(error){showGate(/fetch|network/i.test(error.message)?'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่':'รหัสไม่ถูกต้อง');return;}
      g.hidden=true; await connected();
    }catch(err){showGate('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่');}};
}
async function connected(){
  status.mode='cloud'; setState('saving'); await pull();
  if(!ready){ready=true;
    sb.channel('records').on('postgres_changes',{event:'*',schema:'public',table:'records'},()=>{clearTimeout(window.__trmPullT);window.__trmPullT=setTimeout(()=>{if(!pushT||status.state==='synced')pull();},800);}).subscribe();
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&status.mode==='cloud')pull();});
  }
}

/* ---------- boot ---------- */
ST.onSave(schedulePush); SF.onSave(schedulePush);
window.TRM_CLOUD={status,pull,logoChanged:schedulePush,signOut:async()=>{if(sb)await sb.auth.signOut();status.mode='local';showGate();}};
renderChip();
if(!CFG.url||!CFG.key||!ACCESS_EMAIL) return;     // no cloud configured: local mode
const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
s.onload=async()=>{
  sb=window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,storageKey:'trm.auth'}});
  try{const {data}=await sb.auth.getSession(); if(data&&data.session) await connected(); else showGate();}
  catch(e){showGate('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่');}
};
s.onerror=()=>{status.mode='local';renderChip();};
document.head.appendChild(s);
})();
