/* ---------- Magacin › Sastavnice: koji se materijal troši za koju stavku iz cenovnika ----------
   Dokument u kolekciji "sastavnice" ima isti id kao stavka cenovnika (prices).
   lines:[{artikal, kol}] – kol je količina materijala po JEDNOJ jedinici proizvoda (jedinica iz cenovnika).
   Boja materijala se ne čuva ovde: uzima se sa naloga (za artikle koji se vode po bojama). */
let sacur=null,sadirty=false;
const saOf=pid=>magSast.find(x=>x.id===pid);
const saUnit=p=>p.jm||"";
const STEEL=7.85; // kg po m² za 1 mm debljine
const saKor=n=>{const m=/\b18\b/.test(n||"")?"1100":/\b35\b/.test(n||"")?"1000":"";return m};
const saKg=(l,deb)=>{const r=magNum(l.razv),k=magNum(l.kor)||r;return r>0?STEEL*magNum(deb)*r/k:0};
function renderSast(){
  if(!$("saTb"))return;
  if(typeof magRecShow==="function")magRecShow();
  const toks=fold($("saQ").value).split(/\s+/).filter(Boolean);
  const gk=[...Object.keys(TIPOVI),...new Set(prices.map(p=>p.grupa||"trapez").filter(g=>!TIPOVI[g]))];
  let n=0;
  $("saTb").innerHTML=gk.map(g=>{
    const rows=prices.filter(p=>(p.grupa||"trapez")===g&&saOf(p.id)&&(!toks.length||toks.every(t=>fold(p.naziv).includes(t)))).sort((x,y)=>String(x.naziv).localeCompare(String(y.naziv),"sr-Latn"));
    if(!rows.length)return"";n+=rows.length;
    return `<tr class="gh"><td colspan="3" style="font-weight:700;background:var(--bg2,#f1f3f6)">${esc(TIPOVI[g]||g)}</td></tr>`+rows.map(p=>{const s=saOf(p.id),c=(s.lines||[]).length;
      return `<tr class="cl" data-sp="${esc(p.id)}"><td>${esc(p.naziv)}</td><td>${esc(saUnit(p))}</td><td>${c?c+" materijal"+(c===1?"":"a"):'<span style="color:var(--mu)">prazna</span>'}</td></tr>`}).join("")}).join("");
  const have=new Set(magSast.map(x=>x.id)),v=$("saNew").value;
  $("saNew").innerHTML=`<option value="">— izaberi proizvod —</option>`+gk.map(g=>{const L=prices.filter(p=>(p.grupa||"trapez")===g&&!have.has(p.id)).sort((x,y)=>String(x.naziv).localeCompare(String(y.naziv),"sr-Latn"));return L.length?`<optgroup label="${esc(TIPOVI[g]||g)}">${L.map(p=>`<option value="${esc(p.id)}">${esc(p.naziv)} (${esc(saUnit(p))})</option>`).join("")}</optgroup>`:""}).join("");
  if(v&&!have.has(v))$("saNew").value=v;
  $("saEmpty").textContent=prices.length?(n?"":(magSast.length?"Nema proizvoda za izabranu pretragu.":"Još nema proizvoda sa sastavnicom. Izaberi proizvod iznad i klikni „+ Dodaj proizvod“.")):"Cenovnik je prazan – prvo dodaj stavke u Cenovniku.";
}
function saLineRow(l){
  const g=magGroupsAll().map(x=>x.k),as=magSorted();
  const o=`<option value="">— izaberi materijal —</option>`+g.map(k=>{const L=as.filter(a=>a.grupa===k);return L.length?`<optgroup label="${esc(magGName(k))}">${L.map(a=>`<option value="${esc(a.id)}"${a.id===l.artikal?" selected":""}>${esc(a.naziv)}</option>`).join("")}</optgroup>`:""}).join("");
  const a=magArt.find(x=>x.id===l.artikal),dm=a&&a.poDeb&&a.jm==="kg"&&l.mod==="deb";
  const modSel=a&&a.poDeb&&a.jm==="kg"?`<select data-sf="mod" style="width:190px;margin-top:6px"><option value="fix"${dm?"":" selected"}>Fiksna količina</option><option value="deb"${dm?" selected":""}>Po debljini lima</option></select>`:"";
  const vs=a&&a.poDeb&&!dm?`<div style="margin-top:8px"><label>${magVar(a).naz} (${magVar(a).jed})</label><select data-sf="deb" style="width:130px"><option value="">— izaberi —</option>${magDebOpts([l.deb],a).map(d=>`<option value="${d}"${magDeb(l.deb)===d?" selected":""}>${debTxt(d)} ${magVar(a).jed}</option>`).join("")}</select></div>`:"";
  const qty=dm?`<div style="display:flex;gap:14px;flex-wrap:wrap"><div><label>Razvijena širina (mm)</label><input data-sf="razv" inputmode="decimal" value="${esc(l.razv||"")}" style="width:110px"></div><div><label>Korisna širina (mm)</label><input data-sf="kor" inputmode="decimal" value="${esc(l.kor||"")}" style="width:110px"></div></div><div style="font-size:12px;color:var(--mu);margin-top:6px">${saKg(l,0.5)?`0,5 mm → ${magQty(saKg(l,0.5))} kg po jedinici<br>0,4 mm → ${magQty(saKg(l,0.4))} kg po jedinici`:"Upiši razvijenu širinu trake."}</div>`:`<input data-sf="kol" inputmode="decimal" value="${l.kol!=null&&l.kol!==""?esc(String(l.kol).replace(".",",")):""}" style="width:110px">${vs}`;
  const note=[a&&a.poBoji?"boja sa naloga":"",a&&a.poDeb?(dm?"debljina sa naloga (0,4 drvo dekor, inače 0,5)":"uvek ova "+magVar(a).naz.toLowerCase()):""].filter(Boolean).join(" · ");
  return `<tr><td style="vertical-align:top;min-width:280px"><select data-sf="artikal" style="width:100%;max-width:380px">${o}</select>${note?`<div style="font-size:12px;color:var(--mu);margin-top:4px">${note}</div>`:""}<div>${modSel}</div></td><td style="vertical-align:top;text-align:left;min-width:250px">${qty}</td><td style="vertical-align:top;padding-top:14px">${a?esc(a.jm):""}</td><td style="vertical-align:top"><button data-sx title="Ukloni">✕</button></td></tr>`;
}
function saOpen(pid){
  const p=prices.find(x=>x.id===pid);if(!p)return;const s=saOf(pid);
  sacur={pid,lines:((s&&s.lines)||[]).map(l=>({...l,mod:l.mod||"fix"}))};sadirty=false;
  $("saEd").classList.remove("hide");$("saT").textContent=p.naziv+" – "+(TIPOVI[p.grupa||"trapez"]||"");
  $("saJm").textContent="Količine su po 1 "+saUnit(p)+" proizvoda.";$("saDel").classList.toggle("hide",!s);$("saDel").textContent="Ukloni proizvod iz liste";$("saStatus").textContent="";
  saRenderLines();$("saEd").scrollIntoView({block:"nearest"});
}
const saRenderLines=()=>{$("saLines").innerHTML=sacur.lines.map(saLineRow).join("")||`<tr><td colspan="4" style="color:var(--mu)">Nema materijala. Klikni „+ Materijal“.</td></tr>`};
function saSync(){if(!sacur)return;[...$("saLines").querySelectorAll("tr")].forEach((tr,i)=>{const l=sacur.lines[i],a=tr.querySelector('[data-sf="artikal"]');if(!a||!l)return;l.artikal=a.value;
  ["kol","razv","kor","mod","deb"].forEach(f=>{const e=tr.querySelector('[data-sf="'+f+'"]');if(e)l[f]=e.value})})}
(function saInit(){
  if(!$("saTb"))return;
  $("saQ").oninput=renderSast;
  $("saNewBtn").onclick=async()=>{const id=$("saNew").value,p=prices.find(x=>x.id===id);if(!p||!db)return;
    try{await db.collection("sastavnice").doc(p.id).set({priceId:p.id,naziv:p.naziv,grupa:p.grupa||"trapez",jm:saUnit(p),lines:[],updatedAt:Date.now()});
      if(!magSast.some(x=>x.id===id))magSast.push({id,priceId:p.id,naziv:p.naziv,grupa:p.grupa||"trapez",jm:saUnit(p),lines:[]});
      renderSast();saOpen(id)}catch(x){$("saStatus").textContent="Dodavanje nije uspelo."}};
  $("saTb").addEventListener("click",e=>{const r=e.target.closest("tr[data-sp]");if(r)saOpen(r.dataset.sp)});
  $("saClose").onclick=()=>{sacur=null;$("saEd").classList.add("hide")};
  $("saAdd").onclick=()=>{if(!sacur)return;saSync();sacur.lines.push({artikal:"",kol:""});saRenderLines()};
  $("saLines").addEventListener("click",e=>{const b=e.target.closest("[data-sx]");if(!b||!sacur)return;saSync();sacur.lines.splice([...$("saLines").children].indexOf(b.closest("tr")),1);saRenderLines()});
  $("saLines").addEventListener("change",e=>{const f=e.target.dataset.sf;if(f==="artikal"||f==="mod"){const i=[...$("saLines").children].indexOf(e.target.closest("tr"));saSync();const l=sacur.lines[i],a=magArt.find(x=>x.id===l.artikal),p=prices.find(x=>x.id===sacur.pid);
      if(f==="artikal"){l.mod=a&&a.poDeb&&a.jm==="kg"?"deb":"fix";l.deb=a&&a.poDeb&&l.mod==="fix"?(magVar(a).jed==="mm"?"0.5":"95"):"";if(l.mod==="deb"){l.razv=l.razv||"1250";l.kor=l.kor||saKor(p&&p.naziv)}}
      else if(l.mod==="deb"){l.razv=l.razv||"1250";l.kor=l.kor||saKor(p&&p.naziv)}
      saRenderLines()}else if(f==="razv"||f==="kor"){saSync();saRenderLines()}});
  $("saSave").onclick=async()=>{
    if(!sacur||!db)return;saSync();const S=$("saStatus"),p=prices.find(x=>x.id===sacur.pid);if(!p)return;
    const L=[];const seen=new Set();
    for(const l of sacur.lines){
      if(!l.artikal&&!String(l.kol).trim())continue;
      if(!l.artikal){S.textContent="Izaberi materijal u svakom redu.";return}
      if(seen.has(l.artikal)){S.textContent="Isti materijal je dodat dva puta – spoj ga u jedan red.";return}
      if(l.mod==="deb"){if(!(magNum(l.razv)>0)){S.textContent="Upiši razvijenu širinu trake (mm).";return}
        if(magNum(l.kor)>0&&magNum(l.kor)>magNum(l.razv)){S.textContent="Korisna širina ne može biti veća od razvijene.";return}
        seen.add(l.artikal);L.push({artikal:l.artikal,mod:"deb",razv:magNum(l.razv),kor:magNum(l.kor)||magNum(l.razv)});continue}
      const q=magNum(l.kol);if(!(q>0)){S.textContent="Unesi količinu veću od nule za svaki materijal.";return}
      const art=magArt.find(x=>x.id===l.artikal);let dv="";
      if(art&&art.poDeb){dv=magDeb(l.deb);if(!dv){S.textContent="Izaberi "+magVar(art).naz.toLowerCase()+" za „"+art.naziv+"“.";return}}
      seen.add(l.artikal);L.push(dv?{artikal:l.artikal,kol:r3(q),deb:dv}:{artikal:l.artikal,kol:r3(q)});
    }
    try{
      await db.collection("sastavnice").doc(p.id).set({priceId:p.id,naziv:p.naziv,grupa:p.grupa||"trapez",jm:saUnit(p),lines:L,updatedAt:Date.now()});
      S.textContent="Sačuvano ✓";$("saDel").classList.remove("hide");
    }catch(x){S.textContent="Greška pri čuvanju."}
  };
  $("saDel").onclick=async()=>{
    if(!sacur||!db||!saOf(sacur.pid))return;if(!(await ask("Ukloniti proizvod i njegovu sastavnicu iz liste?","Ukloni")))return;
    try{await db.collection("sastavnice").doc(sacur.pid).delete();sacur=null;$("saEd").classList.add("hide");renderSast()}catch(x){$("saStatus").textContent="Brisanje nije uspelo."}
  };
})();
