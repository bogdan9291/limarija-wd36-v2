/* Nalepnice za Brother QL-800, rola DK-22205 (62 mm, beskonačna). Jedna nalepnica po grupi „Trapezni lim“.
   Štampa ide kroz običan prozor za štampu: stranica je široka 62 mm, a visina je jednaka najvišoj nalepnici u nalogu. */
const LBL_W=62; // mm
const LBL_FONTS={bahn:'"Bahnschrift SemiCondensed",Bahnschrift,"Arial Narrow",Arial,sans-serif',narrow:'"Arial Narrow","Liberation Sans Narrow",Arial,sans-serif',arial:'Arial,"Liberation Sans",sans-serif'};
const LBL_SIZE={m:.88,n:1,v:1.12};
/* Podešavanja nalepnica (Podešavanja → Nalepnice) sa podrazumevanim vrednostima. */
function lblCfg(){const c=(typeof SET!=="undefined"&&SET&&SET.lbl)||{};return{size:LBL_SIZE[c.size]?c.size:"n",font:LBL_FONTS[c.font]?c.font:"bahn",brand:c.brand!==false,tel:c.tel!==false,date:c.date!==false,prev:c.prev!==false,same:!!c.same,rot:c.rot==="90"||c.rot==="270"?c.rot:"0",printer:typeof c.printer==="string"?c.printer:""}}
function lblProd(v){let s=String(v||"").trim().replace(/^trapezni\s+lim\b[\s:\-–]*/i,"");if(!s)return"";const fc=/\bfilc\b/i.test(s);s=s.replace(/\s*\bfilc\b\s*/ig," ").replace(/\s*[+&\/,-]+\s*$/,"").replace(/^\s*[+&\/,-]+\s*/,"").replace(/\s+/g," ").trim();s=s.replace(/^TR\s*(\d+)/i,"TR$1");return s+(fc?" + filc":"")}
function lblRowTxt(it){const u=rowUnit(it),k=num(it.kom);let len="";
  if(lenOf(it)&&num(it.duzina)){len=mLen(it)?mTxt(lenM(it))+" m":mTxt(num(it.duzina)/1000)+" m";if(kindOf(it.tip||"trapez")==="opsiv"&&num(it.sirina))len+=" · RŠ "+num(it.sirina)}
  const un=u==="komad"?"kom":u;const q=(u==="komad"||u==="set")||!len?(Number.isInteger(k)?String(k):fmt(k))+" "+un:(Number.isInteger(k)?String(k):fmt(k))+" kom";
  return len?[len,"× "+q]:["",q]}
/* Vraća listu nalepnica {html} za dati nalog (jedna po grupi sa stavkama). */
function lblBuild(o,opt){opt=opt||{};const C=lblCfg();
  const f=firma(),segs=(o.segments||[]).filter(sg=>(sg.tip||"trapez")==="trapez").map(sg=>({sg,its:(sg.items||[]).filter(it=>it.duzina||it.kom||it.sirina).map(it=>({...it,tip:sg.tip||it.tip||"trapez"}))})).filter(x=>x.its.length);
  const n=segs.length;
  return segs.map(({sg,its},i)=>{
    const combos=[];its.forEach(it=>{const key=lblProd(it.vrsta)+"|"+String(it.boja||"").trim();let c=combos.find(x=>x.key===key);if(!c){c={key,vrsta:lblProd(it.vrsta),boja:String(it.boja||"").trim(),rows:[]};combos.push(c)}c.rows.push(lblRowTxt(it))});
    const st=segTot({items:its});
    const body=combos.map(c=>`<div class="lp">${esc(c.vrsta)}${c.boja?" - "+esc(c.boja):""}</div>${c.rows.map(r=>`<div class="lr"><span>${esc(r[0])}</span><span>${esc(r[1])}</span></div>`).join("")}`).join("");
    const tot=st.m?fmt(st.m)+" m²":(st.k?(Number.isInteger(st.k)?st.k:fmt(st.k))+" kom":"–");
    return `<div class="lbl" style="--ls:${LBL_SIZE[C.size]};font-family:${LBL_FONTS[C.font]}"><div class="lh">${C.brand?`<b>${esc(opt.prep?opt.naziv||"":f.brand)}</b>`:""}${C.tel&&(opt.prep?opt.tel:f.tel)?`<span>${esc(opt.prep?opt.tel:f.tel)}</span>`:""}<span>Nalog ${esc(o.no)}/${esc(o.year)}${n>1?` · ${i+1}/${n}`:""}${C.date?` · ${esc(fmtDate(o.date))}`:""}</span></div>
${opt.prep?"":`<div class="lk">${esc(o.customer||"")}</div>`}${body}
<div class="lt"><span>UKUPNO</span><b>${esc(tot)}</b></div></div>`}).join("");
}
let lblH=0,lblHs=[];
/* Tekst koji ne sme da se lomi (firma, tip lima i boja, dimenzije, ukupno) se skuplja dok ne stane u jedan red. */
function lblFit(root){
  const fit=(el,tgt)=>{tgt=tgt||el;el.style.whiteSpace="nowrap";let s=parseFloat(getComputedStyle(tgt).fontSize);const pr=parseFloat(getComputedStyle(el).paddingRight)||0;while(el.scrollWidth+pr>el.clientWidth+0.5&&s>9){s-=0.5;tgt.style.fontSize=s+"px"}};
  root.querySelectorAll(".lh b,.lp,.lr").forEach(e=>fit(e));
  root.querySelectorAll(".lbl").forEach(l=>{const r=[...l.querySelectorAll(".lr")];if(r.length>1){const m=Math.min(...r.map(e=>parseFloat(getComputedStyle(e).fontSize)));r.forEach(e=>{e.style.fontSize=m+"px"})}});
  root.querySelectorAll(".lt").forEach(e=>fit(e,e.querySelector("b")));
}
function lblClose(){document.getElementById("lblRoot")?.remove();document.getElementById("lblStyle")?.remove();document.body.classList.remove("prtL")}
/* Pregled: nalepnice se prikažu na ekranu u pravoj srazmeri; iz pregleda se štampa ili zatvara. */
let lblSt=null;
function lblOpts(o){const c=typeof custBy==="function"?custBy(o.customer):null;return{prep:!!(c&&c.lblTip==="prep"),naziv:(c&&c.lblNaziv)||"",tel:(c&&c.lblTel)||""}}
/* Crtanje nalepnica u pregledu: meri se visina, a tekst se skuplja da stane u jedan red. */
function lblDraw(){
  const root=document.getElementById("lblRoot");if(!root||!lblSt)return;const opt=lblSt.opt,C=lblCfg();
  const tmp=document.createElement("div");tmp.style.cssText="position:absolute;left:-9999px;top:0;width:"+LBL_W+"mm";tmp.innerHTML=lblBuild(lblSt.o,opt);root.appendChild(tmp);
  lblFit(tmp);const h2=tmp.innerHTML,labels=[...tmp.querySelectorAll(".lbl")];
  const hs=labels.map(e=>Math.ceil(e.getBoundingClientRect().height*25.4/96)),mx=Math.max(...hs);tmp.remove();
  lblHs=C.same?hs.map(()=>mx):hs;lblH=mx;
  const bd=root.querySelector(".lpvbody");bd.innerHTML=h2;bd.querySelectorAll(".lbl").forEach((e,i)=>{e.style.height=lblHs[i]+"mm"});
  const n=labels.length,w=opt.prep&&!opt.naziv?` <b style="color:#c0392b">Upiši naziv preprodavca.</b>`:"";
  const iv=root.querySelector("#lblInfo");if(iv)iv.innerHTML=`${n} ${n===1?"nalepnica":"nalepnice"} · ${LBL_W} mm široka, visina ${C.same?lblH+" mm":"prema sadržaju ("+lblHs.join(", ")+" mm)"} · jedna po grupi naloga${w}`;
}
/* Pregled: nalepnice se prikažu na ekranu u pravoj srazmeri; iz pregleda se štampa ili zatvara. */
function lblOpen(o,S){
  if(!lblBuild(o)){if(S)S.textContent="Nalepnice se prave samo za grupu „Trapezni lim“, a ovaj nalog je nema (ili nema stavki).";return}
  lblClose();lblSt={o,S,opt:lblOpts(o)};const opt=lblSt.opt;
  const root=document.createElement("div");root.id="lblRoot";root.className=lblCfg().prev?"pv":"lblhid";
  root.innerHTML=`<div class="lpvbar"><b>Pregled nalepnica</b><span style="flex:1"></span><button class="p" data-a="print">Štampaj</button><button data-a="close">Zatvori</button><span id="lblInfo" class="lpvinfo"></span>
<div class="lpvopt"><label>Izgled <select id="lblTip"><option value="">Naša</option><option value="prep">Za preprodavca</option></select></label><span id="lblPf" class="${opt.prep?"":"hide"}"><input id="lblN" placeholder="Naziv na nalepnici" value="${esc(opt.naziv)}"><input id="lblT" placeholder="Telefon" value="${esc(opt.tel)}" style="width:140px"></span></div></div><div class="lpvbody"></div>`;
  root.querySelector("#lblTip").value=opt.prep?"prep":"";
  root.addEventListener("click",ev=>{const a=ev.target.dataset&&ev.target.dataset.a;if(a==="close")lblClose();else if(a==="print")lblDoPrint(S)});
  root.addEventListener("change",ev=>{if(ev.target.id==="lblTip"){opt.prep=ev.target.value==="prep";root.querySelector("#lblPf").classList.toggle("hide",!opt.prep);lblDraw();if(opt.prep&&!opt.naziv)root.querySelector("#lblN").focus()}});
  root.addEventListener("input",ev=>{if(ev.target.id==="lblN"){opt.naziv=ev.target.value.trim();lblDraw()}else if(ev.target.id==="lblT"){opt.tel=ev.target.value.trim();lblDraw()}});
  document.body.appendChild(root);lblDraw();if(!lblCfg().prev)lblDoPrint(S);
}
/* Direktna štampa: ako je u podešavanjima izabran štampač, svaka nalepnica ide kao zaseban posao tačno zadate veličine (bez prozora za štampu). */
async function lblDirect(S,printer){
  const root=document.getElementById("lblRoot"),say=t=>{const i=root&&root.querySelector("#lblInfo");if(i)i.innerHTML=t;if(S)S.textContent=t.replace(/<[^>]+>/g,"")};
  let app=null;try{app=await claude.use("app")}catch(e){}
  if(!app||!app.printLabels)return false;
  const css=[...document.styleSheets].map(ss=>{try{return[...ss.cssRules]}catch(e){return[]}}).flat().filter(r=>r.cssText.includes("lblRoot")&&!/^@media/.test(r.cssText)).map(r=>r.cssText).join("\n");
  const labels=[...root.querySelectorAll(".lpvbody .lbl")].map((l,i)=>({html:l.outerHTML,h:lblHs[i],w:LBL_W}));
  say("Šaljem na štampač „"+esc(printer)+"“…");
  try{const r=await app.printLabels({printer,css,labels});say("✓ Poslato na štampač: "+r.n+" "+(r.n===1?"nalepnica":"nalepnice"));if(typeof saveToast==="function")saveToast("✓ Poslato na štampač");
    if(!root.classList.contains("pv"))root.remove()}
  catch(e){say('<b style="color:#c0392b">Direktna štampa nije uspela: '+esc(e.message||e)+'.</b> Ako se ponavlja, u Podešavanja → Nalepnice izaberi „Otvori prozor za štampu“.');}
  return true;
}
async function lblDoPrint(S){
  const root=document.getElementById("lblRoot");if(!root)return;
  const pr=lblCfg().printer;if(pr&&await lblDirect(S,pr))return;
  document.getElementById("lblStyle")?.remove();
  const rot=lblCfg().rot,bd=root.querySelector(".lpvbody"),orig=bd.innerHTML;
  /* Okretanje: neki drajveri (npr. Brother QL) štampaju stranicu uspravno kao ležeću. Tada se stranica šalje ležeća, a nalepnica se okrene u njoj. */
  if(rot!=="0"){bd.innerHTML=[...bd.querySelectorAll(".lbl")].map((l,i)=>{const h=lblHs[i];
    return `<div class="lrw" style="width:${h}mm;height:${LBL_W}mm"><div class="lrin" style="width:${LBL_W}mm;height:${h}mm;transform:${rot==="90"?`translateX(${h}mm) rotate(90deg)`:`translateY(${LBL_W}mm) rotate(-90deg)`}">${l.outerHTML}</div></div>`}).join("")}
  const st=document.createElement("style");st.id="lblStyle";
  const pg=lblHs.map((h,i)=>rot==="0"?`@page lp${i}{size:${LBL_W}mm ${h}mm;margin:0}#lblRoot .lpvbody>:nth-child(${i+1}){page:lp${i};height:${h}mm}`:`@page lp${i}{size:${h}mm ${LBL_W}mm;margin:0}#lblRoot .lpvbody>:nth-child(${i+1}){page:lp${i}}`).join("");
  const first=rot==="0"?`${LBL_W}mm ${lblHs[0]||lblH}mm`:`${lblHs[0]||lblH}mm ${LBL_W}mm`;
  st.textContent=`@media print{@page{size:${first};margin:0}${pg}body.prtL{background:#fff}body.prtL>*:not(#lblRoot){display:none!important}body.prtL #lblRoot{display:block!important;visibility:visible!important;position:static!important;background:none!important;padding:0!important}#lblRoot .lpvbody{display:block!important;zoom:1!important}#lblRoot .lrw{position:relative;overflow:hidden;break-inside:avoid}#lblRoot .lrin{position:absolute;left:0;top:0;transform-origin:0 0}#lblRoot .lrin .lbl{height:100%!important}.lpvbar{display:none!important}}`;
  document.head.appendChild(st);document.body.classList.add("prtL");
  const done=()=>{document.body.classList.remove("prtL");st.remove();window.removeEventListener("afterprint",done);if(!root.classList.contains("pv"))root.remove();else if(rot!=="0")bd.innerHTML=orig};
  window.addEventListener("afterprint",done);
  setTimeout(()=>{try{window.print()}catch(e){done();if(S)S.textContent="Štampa nije dostupna u ovom prikazu."}},80);
}
(function(){const b=$("btnLbl");if(b)b.onclick=()=>{syncHead();lblOpen(cur,$("status"))}})();
