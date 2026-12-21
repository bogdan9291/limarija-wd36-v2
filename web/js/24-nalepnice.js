/* Nalepnice za Brother QL-800, rola DK-22205 (62 mm, beskonačna). Jedna nalepnica po grupi „Trapezni lim“.
   Štampa ide kroz običan prozor za štampu: stranica je široka 62 mm, a visina je jednaka najvišoj nalepnici u nalogu. */
const LBL_W=62; // mm
function lblProd(v){let s=String(v||"").trim();if(!s)return"";const fc=/\bfilc\b/i.test(s);s=s.replace(/\s*\bfilc\b\s*/ig," ").replace(/\s+/g," ").trim();s=s.replace(/^TR\s*(\d+)/i,"TR$1");return s+(fc?" + filc":"")}
function lblRowTxt(it){const u=rowUnit(it),k=num(it.kom);let len="";
  if(lenOf(it)&&num(it.duzina)){len=mLen(it)?mTxt(lenM(it))+" m":mTxt(num(it.duzina)/1000)+" m";if(kindOf(it.tip||"trapez")==="opsiv"&&num(it.sirina))len+=" · RŠ "+num(it.sirina)}
  const un=u==="komad"?"kom":u;const q=(u==="komad"||u==="set")||!len?(Number.isInteger(k)?String(k):fmt(k))+" "+un:(Number.isInteger(k)?String(k):fmt(k))+" kom";
  return len?[len,"× "+q]:["",q]}
/* Vraća listu nalepnica {html} za dati nalog (jedna po grupi sa stavkama). */
function lblBuild(o){
  const f=firma(),segs=(o.segments||[]).filter(sg=>(sg.tip||"trapez")==="trapez").map(sg=>({sg,its:(sg.items||[]).filter(it=>it.duzina||it.kom||it.sirina).map(it=>({...it,tip:sg.tip||it.tip||"trapez"}))})).filter(x=>x.its.length);
  const n=segs.length;
  return segs.map(({sg,its},i)=>{
    const combos=[];its.forEach(it=>{const key=lblProd(it.vrsta)+"|"+String(it.boja||"").trim();let c=combos.find(x=>x.key===key);if(!c){c={key,vrsta:lblProd(it.vrsta),boja:String(it.boja||"").trim(),rows:[]};combos.push(c)}c.rows.push(lblRowTxt(it))});
    const st=segTot({items:its});
    const body=combos.map(c=>`<div class="lp">${esc(c.vrsta)}${c.boja?" - "+esc(c.boja):""}</div>${c.rows.map(r=>`<div class="lr"><span>${esc(r[0])}</span><span>${esc(r[1])}</span></div>`).join("")}`).join("");
    const tot=st.m?fmt(st.m)+" m²":(st.k?(Number.isInteger(st.k)?st.k:fmt(st.k))+" kom":"–");
    return `<div class="lbl"><div class="lh"><b>${esc(f.brand)}</b>${f.tel?`<span>${esc(f.tel)}</span>`:""}<span>Nalog ${esc(o.no)}/${esc(o.year)}${n>1?` · ${i+1}/${n}`:""} · ${esc(fmtDate(o.date))}</span></div>
<div class="lk">${esc(o.customer||"")}</div>${body}
<div class="lt"><span>UKUPNO</span><b>${esc(tot)}</b></div></div>`}).join("");
}
let lblH=0;
/* Tekst koji ne sme da se lomi (firma, tip lima i boja, dimenzije, ukupno) se skuplja dok ne stane u jedan red. */
function lblFit(root){
  const fit=(el,tgt)=>{tgt=tgt||el;el.style.whiteSpace="nowrap";let s=parseFloat(getComputedStyle(tgt).fontSize);while(el.scrollWidth>el.clientWidth+0.5&&s>9){s-=0.5;tgt.style.fontSize=s+"px"}};
  root.querySelectorAll(".lh b,.lp,.lr").forEach(e=>fit(e));
  root.querySelectorAll(".lbl").forEach(l=>{const r=[...l.querySelectorAll(".lr")];if(r.length>1){const m=Math.min(...r.map(e=>parseFloat(getComputedStyle(e).fontSize)));r.forEach(e=>{e.style.fontSize=m+"px"})}});
  root.querySelectorAll(".lt").forEach(e=>fit(e,e.querySelector("b")));
}
function lblClose(){document.getElementById("lblRoot")?.remove();document.getElementById("lblStyle")?.remove();document.body.classList.remove("prtL")}
/* Pregled: nalepnice se prikažu na ekranu u pravoj srazmeri; iz pregleda se štampa ili zatvara. */
function lblOpen(o,S){
  const html=lblBuild(o);if(!html){if(S)S.textContent="Nalepnice se prave samo za grupu „Trapezni lim“, a ovaj nalog je nema (ili nema stavki).";return}
  lblClose();
  const root=document.createElement("div");root.id="lblRoot";root.innerHTML=html;
  root.style.cssText="display:block;position:absolute;left:-9999px;top:0;width:"+LBL_W+"mm";document.body.appendChild(root);
  lblFit(root);const html2=root.innerHTML;
  const labels=[...root.querySelectorAll(".lbl")];
  lblH=Math.ceil(Math.max(...labels.map(e=>e.getBoundingClientRect().height))*25.4/96)+2;
  root.removeAttribute("style");root.className="pv";
  const n=labels.length;
  root.innerHTML=`<div class="lpvbar"><b>Pregled nalepnica</b><span>${n} ${n===1?"nalepnica":"nalepnice"} · ${LBL_W} × ${lblH} mm · jedna po grupi naloga</span><span style="flex:1"></span><button class="p" data-a="print">Štampaj</button><button data-a="close">Zatvori</button></div><div class="lpvbody">${html2}</div>`;
  root.querySelectorAll(".lbl").forEach(e=>{e.style.height=lblH+"mm"});
  root.addEventListener("click",ev=>{const a=ev.target.dataset&&ev.target.dataset.a;if(a==="close")lblClose();else if(a==="print")lblDoPrint(S)});
  document.body.appendChild(root);
}
function lblDoPrint(S){
  const root=document.getElementById("lblRoot");if(!root)return;
  document.getElementById("lblStyle")?.remove();
  const st=document.createElement("style");st.id="lblStyle";
  st.textContent=`@media print{@page{size:${LBL_W}mm ${lblH}mm;margin:0}body.prtL{background:#fff}body.prtL>*:not(#lblRoot){display:none!important}body.prtL #lblRoot{display:block!important;position:static!important;background:none!important;padding:0!important}#lblRoot .lbl{height:${lblH}mm}.lpvbar{display:none!important}}`;
  document.head.appendChild(st);document.body.classList.add("prtL");
  const done=()=>{document.body.classList.remove("prtL");st.remove();window.removeEventListener("afterprint",done)};
  window.addEventListener("afterprint",done);
  setTimeout(()=>{try{window.print()}catch(e){done();if(S)S.textContent="Štampa nije dostupna u ovom prikazu."}},80);
}
(function(){const b=$("btnLbl");if(b)b.onclick=()=>{syncHead();lblOpen(cur,$("status"))}})();
