/* Second language. Thai is always the primary line; the small secondary line (.en) shows English or Japanese.
   Strings are translated from their English source, so the rest of the app only ever writes English. */
window.TRM_I18N=(function(){
  const KEY='trm.lang2';
  const JA={
    'Dashboard':'ダッシュボード','3D Layout':'3Dレイアウト','Quick entry':'一括入力','Inspection':'点検','Damage Report':'損傷報告',
    'Replacement Planning':'交換計画','History':'履歴','Reports':'レポート','Analytics':'分析','Inventory':'在庫','Settings':'設定',
    'Zones':'ゾーン','Rolls':'ロール','Detail':'詳細','Cloud':'クラウド','HRM · Roughing Mill':'HRM · 粗圧延機',
    'Line status · Dashboard':'ライン状況 · ダッシュボード','Loading 3D layout':'3Dレイアウトを読み込み中',
    'Needs action':'要対応','Activity':'最近の活動','Not inspected':'未点検','In replacement plan':'交換計画中',
    'Replace now':'即時交換','Replace ≤ 1 month':'1か月以内に交換','Replace ≤ 3 months':'3か月以内に交換',
    'Record Inspection':'点検を記録','Report Damage':'損傷を報告','Replace Roll':'ロール交換','View History':'履歴を見る','Add to Planning':'計画に追加',
    'Severity history':'重大度の履歴','Inspection records':'点検記録','Damage records':'損傷記録','Replacement history':'交換履歴',
    'Surface crack inspection':'表面割れ点検','Table Roll Surface Crack Inspection Standard':'テーブルロール表面割れ点検基準',
    'Monthly':'月次','By zone':'ゾーン別','Single roll':'ロール別',
    'Monthly summary':'月次サマリー','Zone status':'ゾーン状況','Roll history card':'ロール履歴カード',
    'Language':'言語','Critical':'重大','High':'高','Medium':'中','Low':'低','Normal':'正常','Open damage reports':'未解決の損傷報告'
  };
  const JA_RX=[[/^Roll sizes · (.+)$/,'ロールサイズ · $1'],[/^Roll sizes$/,'ロールサイズ']];
  let lang=(()=>{try{return localStorage.getItem(KEY)==='ja'?'ja':'en';}catch(e){return 'en';}})();
  function tr(src){ if(JA[src]) return JA[src]; for(const [rx,to] of JA_RX){ if(rx.test(src)) return src.replace(rx,to); } return null; }
  function apply(el){
    if(!el.dataset.src) el.dataset.src=el.textContent.trim();
    const src=el.dataset.src;
    if(lang==='ja'){ const t=tr(src); if(t!==null&&el.textContent!==t){ el.textContent=t; } el.lang=t!==null?'ja':''; }
    else if(el.textContent.trim()!==src){ el.textContent=src; el.removeAttribute('lang'); }
  }
  const all=()=>document.querySelectorAll('.en').forEach(apply);
  function loadFont(){ if(lang!=='ja'||document.getElementById('jaFont')) return; const l=document.createElement('link'); l.id='jaFont'; l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600&display=swap'; document.head.appendChild(l); }
  new MutationObserver(ms=>{ for(const m of ms) for(const n of m.addedNodes){ if(n.nodeType!==1) continue; if(n.classList.contains('en')) apply(n); n.querySelectorAll&&n.querySelectorAll('.en').forEach(apply); } })
    .observe(document.body,{childList:true,subtree:true});
  loadFont(); all();
  return {
    get lang(){return lang;},
    set(v){ lang=v==='ja'?'ja':'en'; try{localStorage.setItem(KEY,lang);}catch(e){} document.documentElement.dataset.lang2=lang; loadFont(); all(); dispatchEvent(new Event('resize')); },
    tr
  };
})();
document.documentElement.dataset.lang2=window.TRM_I18N.lang;
