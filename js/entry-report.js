/* Quick entry (keyboard / tap grid, one zone at a time) and Reports (month / zone / single roll → Excel or PDF).
   Loaded after app.js; app.js exposes the helpers it needs on window.__trmx. */
(function(){
const X=window.__trmx, {$,$$,esc,ST,SF,CRIT,ZONES,ROLLS,LV,LVTH,sevBadge,fmtDate,fmtPlan,fmtMonth,TH_M,who,toast,sizeOf,rollSvg,tile}=X;
const zoneOf=id=>ZONES.find(z=>z.id===id);
const kw=z=>(z.motor.match(/([\d.]+)\s*kW/)||[])[1]||'';

/* ======================= QUICK ENTRY ======================= */
const E={zone:'A',date:ST.today(),draft:{},notes:{},row:0};   // draft: {rollId: level}
function entryRolls(){return ROLLS.filter(r=>r.z.id===E.zone);}
function pEntry(){
  const list=entryRolls(), done=list.filter(r=>E.draft[r.id]).length;
  const ng=list.filter(r=>E.draft[r.id]&&E.draft[r.id]<=3).length, stop=list.filter(r=>E.draft[r.id]===1).length;
  const opC=SF.operator;
  const zoneTabs=ZONES.map(z=>{const n=ROLLS.filter(r=>r.z===z&&E.draft[r.id]).length;return `<button class="qzone" data-qz="${z.id}" aria-pressed="${z.id===E.zone}"><span class="ztag sm">${z.id}</span><span class="qzn">${n?`<b>${n}</b>/`:''}${z.count}</span></button>`;}).join('');
  const rows=list.map((r,i)=>{const v=ST.roll(r.id),cur=E.draft[r.id]||0;return `<div class="qrow ${cur?'set':''} ${i===E.row?'focus':''}" style="${cur?`--c:var(--l${cur})`:''}" data-qi="${i}" data-id="${esc(r.id)}" tabindex="-1">
    <span class="qno mono">${i+1}</span><span class="qid"><b class="mono">${esc(r.id)}</b><span class="mono sevname">${esc(v.code)}</span></span>
    <span class="qlast">${sevBadge(v.level)}<span class="sevname">${v.lastInsp?fmtDate(v.lastInsp.date):'—'}</span></span>
    <span class="qpick" role="radiogroup" aria-label="ระดับ ${esc(r.id)}">${[1,2,3,4,5].map(k=>`<button type="button" data-ql="${k}" aria-checked="${cur===k}" style="--c:var(--l${k})">${k}</button>`).join('')}</span>
    <input class="qnote" data-qn="${esc(r.id)}" value="${esc(E.notes[r.id]||'')}" placeholder="${i===E.row?'หมายเหตุ':''}" aria-label="หมายเหตุ ${esc(r.id)}">
  </div>`;}).join('');
  return X.pageShell(['ลงผลตรวจรายโซน','Quick entry'],['<kbd>1</kbd>–<kbd>5</kbd> ใส่ระดับแล้วไปลูกถัดไป','<kbd>↑</kbd> <kbd>↓</kbd> เลื่อนแถว','<kbd>0</kbd> ล้าง','<kbd>Ctrl</kbd>+<kbd>Enter</kbd> บันทึก'].map(x=>`<span class="nw">${x}</span>`).join('<span class="hsep"> · </span>'),
  `<div class="qbar glass"><div class="qzones" role="tablist" aria-label="โซน">${zoneTabs}</div>
     <div class="qmeta"><label class="qfield"><span>วันที่ตรวจ</span><input type="date" id="qdate" value="${E.date}" max="${ST.today()}"></label>
     <div class="qfield"><span>ผู้บันทึก</span>${opC?`<b>${esc(who(opC))}</b>`:'<button class="btn sm tonal" id="qop">ใส่รหัสพนักงาน</button>'}</div></div></div>
   <section class="card qcard">
     <div class="qhead"><span>#</span><span>ลูก</span><span>ล่าสุด</span><span>ระดับใหม่ ${[1,2,3,4,5].map(k=>`<i style="--c:var(--l${k})" title="${CRIT.levels[k].verdict} · ${esc(CRIT.levels[k].name)}">${k}</i>`).join('')}</span><span>หมายเหตุ</span></div>
     <div class="qlist" id="qlist">${rows}</div>
   </section>
   <div class="qfoot glass"><span class="qsum"><b class="mono">${done}</b> / ${list.length} ลูก · NG <b class="mono" style="color:var(--l2)">${ng}</b>${stop?` · <b style="color:var(--l1)">STOP ${stop}</b>`:''}</span>
     <span class="sp"></span>
     <button class="btn sm" id="qfill" ${done===list.length?'disabled':''}>ที่เหลือ = 5 ปกติ</button>
     <button class="btn sm" id="qclear" ${done?'':'disabled'}>ล้าง</button>
     <button class="btn pri" id="qsave" ${done?'':'disabled'}>บันทึก ${done} รายการ</button></div>
   ${stop?`<div class="warn" style="white-space:normal"><b>มีลูกระดับ 1 (STOP)</b> · ${esc(CRIT.levels[1].actions.join(' · '))}</div>`:''}`);
}
function setLevel(i,k){const r=entryRolls()[i];if(!r)return;if(k)E.draft[r.id]=k;else delete E.draft[r.id];E.row=Math.min(i+(k?1:0),entryRolls().length-1);rerenderEntry(true);}
function rerenderEntry(keepScroll){const el=$('.page[data-page="entry"]');const sc=el.scrollTop;const nf=document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.qn;el.innerHTML=pEntry();wireEntry(el);if(keepScroll)el.scrollTop=sc;focusRow(!nf);}
function focusRow(scroll){const row=$(`.qrow[data-qi="${E.row}"]`);if(!row)return;$$('.qnote').forEach(n=>n.placeholder='');const qn=$('.qnote',row);if(qn)qn.placeholder='หมายเหตุ';row.focus({preventScroll:true});if(scroll){const el=$('.page[data-page="entry"]'),b=row.getBoundingClientRect(),H=innerHeight;if(b.bottom>H-120||b.top<140)el.scrollBy({top:b.top-H/2,behavior:'smooth'});}}
function saveEntry(){
  const by=SF.operator; if(!by){openOpFromEntry();return;}
  const list=entryRolls().filter(r=>E.draft[r.id]).map(r=>({pos:r.id,level:E.draft[r.id],date:E.date,by,note:E.notes[r.id]||''}));
  if(!list.length) return;
  ST.addInspections(list);
  list.forEach(x=>{delete E.draft[x.pos];delete E.notes[x.pos];});
  const ng=list.filter(x=>x.level<=3).length;
  toast(`บันทึกผลตรวจโซน ${E.zone} แล้ว ${list.length} ลูก`,ng?`NG ${ng} ลูก · ดูกำหนดเปลี่ยนในหน้ารายละเอียดลูก`:'ทุกลูกที่บันทึกอยู่ในระดับ 4–5','insp');
  E.row=0; rerenderEntry();
}
function openOpFromEntry(){document.getElementById('opChip').click();}
function wireEntry(el){
  $$('[data-qz]',el).forEach(b=>b.onclick=()=>{E.zone=b.dataset.qz;E.row=0;rerenderEntry();});
  $('#qdate',el).onchange=e=>{E.date=e.target.value||ST.today();};
  const op=$('#qop',el); if(op) op.onclick=openOpFromEntry;
  $$('.qrow',el).forEach(row=>{const i=+row.dataset.qi;
    row.onclick=e=>{const b=e.target.closest('[data-ql]');if(b){setLevel(i,(+b.dataset.ql===E.draft[row.dataset.id])?0:+b.dataset.ql);return;}if(!e.target.closest('input')){E.row=i;$$('.qrow.focus',el).forEach(x=>x.classList.remove('focus'));row.classList.add('focus');row.focus({preventScroll:true});}};
  });
  $$('[data-qn]',el).forEach(inp=>{inp.oninput=()=>{E.notes[inp.dataset.qn]=inp.value;};inp.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();inp.blur();focusRow();}};});
  $('#qfill',el).onclick=()=>{entryRolls().forEach(r=>{if(!E.draft[r.id])E.draft[r.id]=5;});rerenderEntry(true);};
  $('#qclear',el).onclick=()=>{entryRolls().forEach(r=>{delete E.draft[r.id];delete E.notes[r.id];});E.row=0;rerenderEntry();};
  $('#qsave',el).onclick=saveEntry;
}
addEventListener('keydown',e=>{
  if(X.ui.page!=='entry')return; const t=e.target; if(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT')return;
  if(/^[1-5]$/.test(e.key)){e.preventDefault();setLevel(E.row,+e.key);}
  else if(e.key==='0'||e.key==='Backspace'||e.key==='Delete'){e.preventDefault();setLevel(E.row,0);}
  else if(e.key==='ArrowDown'){e.preventDefault();E.row=Math.min(E.row+1,entryRolls().length-1);$$('.qrow.focus').forEach(x=>x.classList.remove('focus'));$(`.qrow[data-qi="${E.row}"]`).classList.add('focus');focusRow(true);}
  else if(e.key==='ArrowUp'){e.preventDefault();E.row=Math.max(E.row-1,0);$$('.qrow.focus').forEach(x=>x.classList.remove('focus'));$(`.qrow[data-qi="${E.row}"]`).classList.add('focus');focusRow(true);}
  else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();saveEntry();}
  else if(e.key==='n'||e.key==='N'){const i=$(`[data-qn="${entryRolls()[E.row].id}"]`);if(i){e.preventDefault();i.focus();}}
});
pEntry.wire=el=>{wireEntry(el);setTimeout(()=>focusRow(false),50);};

/* ======================= REPORTS ======================= */
const RP={kind:'month',month:ST.today().slice(0,7),zone:'A',roll:''};
const levelName=l=>l?`L${l} ${CRIT.levels[l].verdict} · ${CRIT.levels[l].name}`:'ยังไม่ตรวจ';
const dt=d=>d?fmtDate(d):'—';
/* a report = title + meta + sections of {title, columns, rows, kind?} — rendered as HTML and as Excel sheets */
function buildReport(){
  const now=new Date().toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'});
  const meta=[['สร้างเมื่อ',now],['ผู้ออกรายงาน',SF.operator?who(SF.operator):'—'],['เกณฑ์',`${CRIT.doc} ${CRIT.attachment} Rev.${CRIT.rev}`]];
  if(RP.kind==='month'){
    const m=RP.month, inM=d=>d&&d.slice(0,7)===m, D=ST.data;
    const insp=D.inspections.filter(x=>inM(x.date)), dmg=D.damages.filter(x=>inM(x.date)), rep=D.replacements.filter(x=>inM(x.date));
    const plans=Object.entries(D.plans).filter(([,p])=>(p.month||(p.date||'').slice(0,7))===m);
    const latestInMonth={}; insp.slice().sort((a,b)=>a.date<b.date?-1:1).forEach(x=>latestInMonth[x.pos]=x.level);
    const zoneRows=ZONES.map(z=>{const rs=ROLLS.filter(r=>r.z===z);const c=[0,0,0,0,0,0];rs.forEach(r=>{const l=latestInMonth[r.id];if(l)c[l]++;});const cur=ST.counts(z.id);
      return [z.id,z.name,z.count,rs.filter(r=>latestInMonth[r.id]).length,c[1],c[2],c[3],c[4],c[5],cur[1]+cur[2]+cur[3]];});
    const tot=zoneRows.reduce((a,r)=>a.map((v,i)=>i<2?v:v+r[i]),['รวม','',0,0,0,0,0,0,0,0]);
    return {kindLabel:'สรุปรายเดือน · Monthly summary',title:`รายงานสรุปประจำเดือน ${fmtMonth(m)}`,file:`TableRoll_Monthly_${m}`,docNo:`TR-M-${m.slice(2).replace('-','')}`,meta,kpis:[['ตรวจในเดือน',insp.length,'ครั้ง'],['ลูกที่ตรวจ',Object.keys(latestInMonth).length,'/ '+ROLLS.length],['แจ้งเสียหาย',dmg.length,'รายการ'],['เปลี่ยนลูก',rep.length,'ลูก']],
      sections:[
        {title:'สรุปรายโซน (ระดับล่าสุดที่ตรวจในเดือน)',columns:['โซน','ชื่อโซน','จำนวนลูก','ตรวจแล้ว','L1','L2','L3','L4','L5','NG ปัจจุบัน'],rows:[...zoneRows,tot],num:[2,3,4,5,6,7,8,9],total:true},
        {title:'ลูกที่ผลตรวจ NG ในเดือน (ระดับ 1–3)',columns:['วันที่','ลูก','รหัส','โซน','ระดับ','กำหนดตามเกณฑ์','ผู้ตรวจ','หมายเหตุ'],rows:insp.filter(x=>x.level<=3).sort((a,b)=>a.level-b.level||(a.date<b.date?-1:1)).map(x=>{const r=ROLLS.find(q=>q.id===x.pos);return [dt(x.date),x.pos,ST.codeOf(x.pos),r.z.id,levelName(x.level),CRIT.levels[x.level].deadline,who(x.by)||'—',x.note||''];}),empty:'ไม่มีผลตรวจ NG ในเดือนนี้'},
        {title:'การแจ้งความเสียหาย',columns:['วันที่','ลูก','รหัส','ประเภท','ระดับ','สถานะ','ผู้แจ้ง'],rows:dmg.map(x=>[dt(x.date),x.pos,ST.codeOf(x.pos),x.type,levelName(x.level),x.status==='open'?'เปิดอยู่':'ปิดแล้ว',who(x.by)||'—']),empty:'ไม่มีการแจ้งเสียหาย'},
        {title:'การเปลี่ยนลูก',columns:['วันที่','ลูก','รหัส','Physical ID เดิม','Maker เดิม','Physical ID ใหม่','Maker ใหม่','เหตุผล','ผู้บันทึก'],rows:rep.map(x=>[dt(x.date),x.pos,ST.codeOf(x.pos),x.oldPhys||'—',x.oldMaker||'—',x.newPhys,x.newMaker||'—',x.reason||'',who(x.by)||'—']),empty:'ไม่มีการเปลี่ยนลูก'},
        {title:'แผนเปลี่ยนที่กำหนดในเดือนนี้',columns:['ลูก','รหัส','คู่ที่','ระดับปัจจุบัน','สถานะ','หมายเหตุ'],rows:plans.map(([id,p])=>[id,ST.codeOf(id),p.pair??'—',levelName(ST.level(id)),ST.roll(id).rep.some(r=>r.date.slice(0,7)===m)?'เปลี่ยนแล้ว':(p.status==='approved'?'อนุมัติ':'วางแผน'),p.note||'']),empty:'ไม่มีแผนเปลี่ยนในเดือนนี้'}
      ]};
  }
  if(RP.kind==='zone'){
    const z=zoneOf(RP.zone), c=sizeOf(z), rs=ROLLS.filter(r=>r.z===z), cnt=ST.counts(z.id);
    return {kindLabel:'รายงานรายโซน · Zone status',title:`รายงานสถานะโซน ${z.id} · ${z.name}`,file:`TableRoll_Zone_${z.id}_${ST.today()}`,docNo:`TR-Z-${z.id}-${ST.today().slice(2).replace(/-/g,'')}`,meta:[...meta,['ขนาดลูก',`Ø${c.dEnd} / ${c.dMid} × ${c.len} mm (${c.type})`],['มอเตอร์',z.motor.replace(/\n/g,' / ')],['แบบ GA',z.dwg]],
      kpis:[['จำนวนลูก',z.count,'ลูก'],['NG (L1–L3)',cnt[1]+cnt[2]+cnt[3],'ลูก'],['ปกติ (L4–L5)',cnt[4]+cnt[5],'ลูก'],['ยังไม่ตรวจ',cnt[0],'ลูก']],
      sections:[{title:'รายการลูกทั้งโซน',columns:['ลูก','รหัส','ระดับล่าสุด','ตรวจล่าสุด','ผู้ตรวจ','กำหนดตามเกณฑ์','แผนเปลี่ยน','Physical ID','Maker','ติดตั้ง','อายุ (วัน)'],
        rows:rs.map(r=>{const v=ST.roll(r.id);return [r.id,v.code,levelName(v.level),dt(v.lastInsp&&v.lastInsp.date),v.lastInsp?(who(v.lastInsp.by)||'—'):'—',v.due?dt(v.due):(v.level&&CRIT.levels[v.level].days!=null?CRIT.levels[v.level].deadline:'—'),v.plan?fmtPlan(v.plan):'—',v.phys||'—',v.maker||'—',dt(v.install),v.age??'—'];}),num:[10]}]};
  }
  const r=ROLLS.find(q=>q.id===X.normId(RP.roll));
  if(!r) return {title:'รายงานรายลูก',meta,empty:true};
  const v=ST.roll(r.id), z=r.z, c=sizeOf(z), cr=v.level?CRIT.levels[v.level]:null;
  // maker history: the original roll, then each replacement
  const firstRep=v.rep.length?v.rep[v.rep.length-1]:null;
  const makerRows=[[firstRep?'ก่อน '+dt(firstRep.date):dt(v.install),'ติดตั้งเดิม',firstRep?(firstRep.oldPhys||'—'):(v.phys||'—'),firstRep?(firstRep.oldMaker||'—'):(v.maker||'—'),firstRep?'':(v.makerSrc?'ข้อมูลจาก'+v.makerSrc:''),'—'],
    ...v.rep.slice().reverse().map(x=>[dt(x.date),'เปลี่ยนลูก',x.newPhys,x.newMaker||'—',x.reason||'',who(x.by)||'—'])];
  return {kindLabel:'ประวัติรายลูก · Roll history card',title:`ประวัติลูก ${r.id} · ${v.code}`,file:`TableRoll_${r.id.replace('#','')}_${v.code}_${ST.today()}`,docNo:`TR-R-${v.code}-${ST.today().slice(2).replace(/-/g,'')}`,roll:r,
    meta:[...meta,['โซน',`${z.id} · ${z.name}`],['ขนาด',`Ø${c.dEnd} / ${c.dMid} × ${c.len} mm`],['ประเภท',z.type],['มอเตอร์',`${kw(z)} kW · ${z.motor.replace(/\n/g,' / ')}`],['Pitch',z.pitchTxt],['แบบ GA',z.dwg]],
    kpis:[['ระดับล่าสุด',v.level?('L'+v.level):'—',cr?cr.verdict:'ยังไม่ตรวจ'],['Maker ปัจจุบัน',v.maker||'—',v.makerSrc||''],['อายุใช้งาน',v.age??'—',v.age!=null?'วัน':'ไม่ทราบวันติดตั้ง'],['แผนเปลี่ยน',v.plan?fmtPlan(v.plan):'—',v.plan&&v.plan.pair?'คู่ที่ '+v.plan.pair:'']],
    sections:[
      {title:'ข้อมูลลูกปัจจุบัน',columns:['Physical ID','Maker','วันที่ติดตั้ง','สถานะตามเกณฑ์','กำหนดเปลี่ยน'],rows:[[v.phys||'—',v.maker||'—',dt(v.install),cr?`${cr.verdict} · ${cr.verdictTh}`:'ยังไม่ตรวจ',v.due?dt(v.due):(cr?cr.deadline:'—')]]},
      {title:'ประวัติ Maker / การติดตั้ง',columns:['วันที่','รายการ','Physical ID','Maker','เหตุผล / แหล่งข้อมูล','ผู้บันทึก'],rows:makerRows},
      {title:'ประวัติการตรวจ',columns:['วันที่','ระดับ','ผลตัดสิน','ผู้ตรวจ','หมายเหตุ'],rows:v.insp.map(x=>[dt(x.date),'L'+x.level,`${CRIT.levels[x.level].verdict} · ${CRIT.levels[x.level].name}`,who(x.by)||'—',x.note||'']),empty:'ยังไม่มีบันทึกการตรวจ'},
      {title:'ประวัติความเสียหาย',columns:['วันที่','ประเภท','ระดับ','สถานะ','ผู้แจ้ง','รายละเอียด'],rows:v.dmg.map(x=>[dt(x.date),x.type,'L'+x.level,x.status==='open'?'เปิดอยู่':'ปิดแล้ว',who(x.by)||'—',x.note||'']),empty:'ไม่มีรายงานความเสียหาย'}
    ]};
}
/* company logo: uploaded in Settings, kept in this browser (not in the repository) */
const logoUrl=()=>{try{return localStorage.getItem('trm.logo')||'';}catch(e){return '';}};
const COMPANY='UACJ (Thailand) Co., Ltd.';
let docSeq=0;
function cell(v){
  const t=String(v??'');
  const m=t.match(/^L([1-5])\b(.*)$/);           // severity → coloured pill
  if(m) return `<span class="rpl" style="--c:var(--l${m[1]})">L${m[1]}</span>${esc(m[2].replace(/^\s*/,' '))}`;
  if(t==='เปิดอยู่') return `<span class="rpst open">${esc(t)}</span>`;
  if(t==='ปิดแล้ว'||t==='เปลี่ยนแล้ว') return `<span class="rpst done">${esc(t)}</span>`;
  return esc(t);
}
function reportHtml(R){
  if(R.empty) return `<div class="emptyst"><b>เลือกลูกที่ต้องการ</b>พิมพ์เลขลูก เช่น 152 หรือรหัสในแผน เช่น F36</div>`;
  const logo=logoUrl(), docNo=R.docNo||'TR';
  const metaMain=R.meta.filter(([k])=>!['สร้างเมื่อ','ผู้ออกรายงาน','เกณฑ์'].includes(k));
  const get=k=>(R.meta.find(m=>m[0]===k)||[])[1]||'—';
  return `<article class="rpaper">
    <header class="rpband">
      <div class="rplogo">${logo?`<img src="${logo}" alt="UACJ">`:`<span class="rpco">UACJ</span>`}<span class="rpcotext"><b>${esc(COMPANY)}</b><span>Hot Rolling Mill · Roughing Mill Table Rolls</span></span></div>
      <dl class="rpdoc"><div><dt>เลขที่เอกสาร</dt><dd>${esc(docNo)}</dd></div><div><dt>วันที่ออก</dt><dd>${esc(get('สร้างเมื่อ'))}</dd></div><div><dt>อ้างอิงเกณฑ์</dt><dd>${esc(get('เกณฑ์'))}</dd></div></dl>
    </header>
    <div class="rptitle"><div><span class="rpkind">${(()=>{const k=String(R.kindLabel||'รายงาน'),i=k.lastIndexOf(' · ');return i<0?esc(k):esc(k.slice(0,i))+' · <span class="en">'+esc(k.slice(i+3))+'</span>';})()}</span><h2>${esc(R.title)}</h2></div>${R.roll?`<div class="rpfig">${rollSvg(R.roll.z)}</div>`:''}</div>
    ${metaMain.length?`<dl class="rpspec">${metaMain.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:''}
    ${R.kpis?`<div class="rpkpi">${R.kpis.map(([k,v,u])=>`<div><span>${esc(k)}</span><b>${esc(v)}</b><small>${esc(u||'')}</small></div>`).join('')}</div>`:''}
    ${R.sections.map((s,si)=>`<section class="rps"><h3><span class="rpn">${String(si+1).padStart(2,'0')}</span>${esc(s.title)}<span class="rpc">${s.rows.length} รายการ</span></h3>${s.rows.length?`<div class="tblwrap"><table class="rpt"><thead><tr>${s.columns.map((c,i)=>`<th class="${(s.num||[]).includes(i)?'n':''}">${esc(c)}</th>`).join('')}</tr></thead><tbody>${s.rows.map((r,ri)=>`<tr class="${s.total&&ri===s.rows.length-1?'tot':''}">${r.map((v,i)=>{const num=(s.num||[]).includes(i),z=num&&(v===0||v==='0');return `<td class="${num?'n':''}${z?' z':''}">${z?'–':cell(v)}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`:`<p class="rpe">${esc(s.empty||'ไม่มีข้อมูล')}</p>`}</section>`).join('')}
    <section class="rpsign">${['จัดทำ','ตรวจสอบ','อนุมัติ'].map((t,i)=>`<div><span class="rpline"></span><b>${t}</b><span>${i===0&&get('ผู้ออกรายงาน')!=='—'?esc(get('ผู้ออกรายงาน')):'(..............................)'}</span><span>วันที่ ......../......../........</span></div>`).join('')}</section>
    <footer class="rpf"><span>${esc(COMPANY)} · Table Roll Management</span><span>${esc(CRIT.doc)} ${esc(CRIT.attachment)} Rev.${esc(CRIT.rev)}</span></footer>
  </article>`;
}
function pReport(){
  const R=buildReport();
  const kinds=[['month','สรุปรายเดือน','Monthly'],['zone','รายโซน','By zone'],['roll','รายลูก','Single roll']];
  return X.pageShell(['รายงาน','Reports'],'เลือกรูปแบบรายงาน ดูตัวอย่างด้านล่าง แล้วส่งออกเป็น Excel หรือ PDF',
  `<div class="rpbar glass">
     <div class="seg big" role="tablist">${kinds.map(([k,t,e])=>`<button data-rk="${k}" aria-pressed="${RP.kind===k}"><span class="bi"><span class="th">${t}</span><span class="en">${e}</span></span></button>`).join('')}</div>
     <div class="rpopt">${RP.kind==='month'?`<label class="qfield"><span>เดือน</span><input type="month" id="rpm" value="${RP.month}"></label>`:''}
       ${RP.kind==='zone'?`<div class="qzones">${ZONES.map(z=>`<button class="qzone" data-rz="${z.id}" aria-pressed="${RP.zone===z.id}"><span class="ztag sm">${z.id}</span><span class="qzn">${z.count}</span></button>`).join('')}</div>`:''}
       ${RP.kind==='roll'?`<form id="rpf" class="qfield"><span>ลูก</span><input id="rpr" value="${esc(RP.roll)}" placeholder="เช่น 152 หรือ F36" autocomplete="off"><button class="btn sm tonal">แสดง</button></form>`:''}</div>
     <span class="sp"></span>
     <button class="btn tonal" id="rpx" ${R.empty?'disabled':''}>${tile('box',28)}Excel</button>
     <button class="btn pri" id="rpp" ${R.empty?'disabled':''}>${tile('hist',28)}PDF</button>
   </div>
   <div class="rpwrap" id="rpView">${reportHtml(R)}</div>
   <p class="sevname" style="white-space:normal">PDF ใช้หน้าต่างพิมพ์ของเบราว์เซอร์ เลือกปลายทาง “บันทึกเป็น PDF” · กระดาษ A4 แนวนอน</p>`);
}
pReport.wire=el=>{
  $$('[data-rk]',el).forEach(b=>b.onclick=()=>{RP.kind=b.dataset.rk;X.renderPage('report');});
  const m=$('#rpm',el); if(m) m.onchange=()=>{RP.month=m.value||RP.month;X.renderPage('report');};
  $$('[data-rz]',el).forEach(b=>b.onclick=()=>{RP.zone=b.dataset.rz;X.renderPage('report');});
  const f=$('#rpf',el); if(f) f.onsubmit=e=>{e.preventDefault();RP.roll=$('#rpr',el).value.trim();X.renderPage('report');const i=$('#rpr');if(i&&!X.normId(RP.roll))i.focus();};
  $('#rpx',el).onclick=()=>exportXlsx(buildReport());
  $('#rpp',el).onclick=()=>exportPdf(buildReport());
};
/* Excel: SheetJS loaded on first use; one sheet per section plus a cover sheet */
function loadXlsx(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('load'));document.head.appendChild(s);});}
function exportXlsx(R){
  loadXlsx().then(()=>{
    const wb=XLSX.utils.book_new();
    const cover=[[COMPANY],[R.title],[],...R.meta,[],...(R.kpis||[]).map(([k,v,u])=>[k,v,u])];
    const ws0=XLSX.utils.aoa_to_sheet(cover); ws0['!cols']=[{wch:22},{wch:44},{wch:16}]; XLSX.utils.book_append_sheet(wb,ws0,'สรุป');
    const used=new Set(['สรุป']);
    R.sections.forEach((s,i)=>{const aoa=[s.columns,...s.rows.map(r=>r.map((v,j)=>(s.num||[]).includes(j)&&v!==''&&!isNaN(+v)?+v:v))];if(!s.rows.length)aoa.push([s.empty||'ไม่มีข้อมูล']);
      const ws=XLSX.utils.aoa_to_sheet(aoa); ws['!cols']=s.columns.map((c,j)=>({wch:Math.min(40,Math.max(c.length+4,...s.rows.map(r=>String(r[j]??'').length+2)))}));
      ws['!autofilter']={ref:XLSX.utils.encode_range({s:{r:0,c:0},e:{r:Math.max(1,aoa.length-1),c:s.columns.length-1}})};
      let name=s.title.replace(/[\\/?*\[\]:]/g,'').slice(0,28)||('Sheet'+(i+1)); while(used.has(name)) name=name.slice(0,26)+i; used.add(name);
      XLSX.utils.book_append_sheet(wb,ws,name);});
    XLSX.writeFile(wb,R.file+'.xlsx');
    toast('ส่งออก Excel แล้ว',R.file+'.xlsx','box');
  }).catch(()=>toast('ส่งออก Excel ไม่สำเร็จ','โหลดตัวสร้างไฟล์ Excel ไม่ได้ ตรวจการเชื่อมต่อแล้วลองใหม่','dmg'));
}
/* PDF: print the report in a fixed light, A4 landscape layout */
function exportPdf(R){
  let root=document.getElementById('printRoot'); if(!root){root=document.createElement('div');root.id='printRoot';document.body.appendChild(root);}
  root.innerHTML=reportHtml(R);
  const t=document.title; document.title=R.file;
  setTimeout(()=>{try{window.print();}catch(e){} document.title=t;},50);
}

X.registerPage('entry',pEntry);
X.registerPage('report',pReport);
})();
