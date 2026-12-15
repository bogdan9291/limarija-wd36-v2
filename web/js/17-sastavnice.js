/* ---------- Magacin › Sastavnice: koji se materijal troši za koju stavku iz cenovnika ----------
   Dokument u kolekciji "sastavnice" ima isti id kao stavka cenovnika (prices).
   lines:[{artikal, kol}] – kol je količina materijala po JEDNOJ jedinici proizvoda (jedinica iz cenovnika).
   Boja materijala se ne čuva ovde: uzima se sa naloga (za artikle koji se vode po bojama). */
let sacur=null,sadirty=false;
const saOf=pid=>magSast.find(x=>x.id===pid);
const saUnit=p=>p.jm||"";
function renderSast(){
  if(!$("saTb"))return;
  const toks=fold($("saQ").value).split(/\s+/).filter(Boolean),only=$("saOnly").checked;
  const gk=[...Object.keys(TIPOVI),...new Set(prices.map(p=>p.grupa||"trapez").filter(g=>!TIPOVI[g]))];
  let n=0;
  $("saTb").innerHTML=gk.map(g=>{
    const rows=prices.filter(p=>(p.grupa||"trapez")===g&&(!toks.length||toks.every(t=>fold(p.naziv).includes(t)))&&(!only||saOf(p.id))).sort((x,y)=>String(x.naziv).localeCompare(String(y.naziv),"sr-Latn"));
    if(!rows.length)return"";n+=rows.length;
    return `<tr class="gh"><td colspan="3" style="font-weight:700;background:var(--bg2,#f1f3f6)">${esc(TIPOVI[g]||g)}</td></tr>`+rows.map(p=>{const s=saOf(p.id),c=s&&(s.lines||[]).length;
      return `<tr class="cl" data-sp="${esc(p.id)}"><td>${esc(p.naziv)}</td><td>${esc(saUnit(p))}</td><td>${c?c+" materijal"+(c===1?"":"a"):'<span style="color:var(--mu)">—</span>'}</td></tr>`}).join("")}).join("");
  $("saEmpty").textContent=prices.length?(n?"":"Nema stavki za izabrani filter."):"Cenovnik je prazan – prvo dodaj stavke u Cenovniku.";
}
function saLineRow(l){
  const g=magGroupsAll().map(x=>x.k),as=magSorted();
  const o=`<option value="">— izaberi materijal —</option>`+g.map(k=>{const L=as.filter(a=>a.grupa===k);return L.length?`<optgroup label="${esc(magGName(k))}">${L.map(a=>`<option value="${esc(a.id)}"${a.id===l.artikal?" selected":""}>${esc(a.naziv)}</option>`).join("")}</optgroup>`:""}).join("");
  const a=magArt.find(x=>x.id===l.artikal);
  return `<tr><td><select data-sf="artikal" style="min-width:260px">${o}</select>${a&&a.poBoji?' <span style="font-size:12px;color:var(--mu)">boja sa naloga</span>':""}</td><td class="n"><input data-sf="kol" inputmode="decimal" value="${l.kol!=null&&l.kol!==""?esc(String(l.kol).replace(".",",")):""}" style="width:110px"></td><td>${a?esc(a.jm):""}</td><td><button data-sx title="Ukloni">✕</button></td></tr>`;
}
function saOpen(pid){
  const p=prices.find(x=>x.id===pid);if(!p)return;const s=saOf(pid);
  sacur={pid,lines:((s&&s.lines)||[]).map(l=>({...l}))};sadirty=false;
  $("saEd").classList.remove("hide");$("saT").textContent=p.naziv+" – "+(TIPOVI[p.grupa||"trapez"]||"");
  $("saJm").textContent="Količine su po 1 "+saUnit(p)+" proizvoda.";$("saDel").classList.toggle("hide",!s);$("saStatus").textContent="";
  saRenderLines();$("saEd").scrollIntoView({block:"nearest"});
}
const saRenderLines=()=>{$("saLines").innerHTML=sacur.lines.map(saLineRow).join("")||`<tr><td colspan="4" style="color:var(--mu)">Nema materijala. Klikni „+ Materijal“.</td></tr>`};
function saSync(){if(!sacur)return;[...$("saLines").querySelectorAll("tr")].forEach((tr,i)=>{const a=tr.querySelector('[data-sf="artikal"]'),k=tr.querySelector('[data-sf="kol"]');if(a&&sacur.lines[i]){sacur.lines[i].artikal=a.value;sacur.lines[i].kol=k.value}})}
(function saInit(){
  if(!$("saTb"))return;
  $("saQ").oninput=renderSast;$("saOnly").onchange=renderSast;
  $("saTb").addEventListener("click",e=>{const r=e.target.closest("tr[data-sp]");if(r)saOpen(r.dataset.sp)});
  $("saClose").onclick=()=>{sacur=null;$("saEd").classList.add("hide")};
  $("saAdd").onclick=()=>{if(!sacur)return;saSync();sacur.lines.push({artikal:"",kol:""});saRenderLines()};
  $("saLines").addEventListener("click",e=>{const b=e.target.closest("[data-sx]");if(!b||!sacur)return;saSync();sacur.lines.splice([...$("saLines").children].indexOf(b.closest("tr")),1);saRenderLines()});
  $("saLines").addEventListener("change",e=>{if(e.target.dataset.sf==="artikal"){saSync();saRenderLines()}});
  $("saSave").onclick=async()=>{
    if(!sacur||!db)return;saSync();const S=$("saStatus"),p=prices.find(x=>x.id===sacur.pid);if(!p)return;
    const L=[];const seen=new Set();
    for(const l of sacur.lines){
      if(!l.artikal&&!String(l.kol).trim())continue;
      if(!l.artikal){S.textContent="Izaberi materijal u svakom redu.";return}
      if(seen.has(l.artikal)){S.textContent="Isti materijal je dodat dva puta – spoj ga u jedan red.";return}
      const q=magNum(l.kol);if(!(q>0)){S.textContent="Unesi količinu veću od nule za svaki materijal.";return}
      seen.add(l.artikal);L.push({artikal:l.artikal,kol:r3(q)});
    }
    try{
      if(!L.length){if(saOf(p.id))await db.collection("sastavnice").doc(p.id).delete();S.textContent="Sastavnica je prazna – uklonjena.";$("saDel").classList.add("hide");return}
      await db.collection("sastavnice").doc(p.id).set({priceId:p.id,naziv:p.naziv,grupa:p.grupa||"trapez",jm:saUnit(p),lines:L,updatedAt:Date.now()});
      S.textContent="Sačuvano ✓";$("saDel").classList.remove("hide");
    }catch(x){S.textContent="Greška pri čuvanju."}
  };
  $("saDel").onclick=async()=>{
    if(!sacur||!db||!saOf(sacur.pid))return;if(!(await ask("Obrisati sastavnicu za ovu stavku?","Obriši")))return;
    try{await db.collection("sastavnice").doc(sacur.pid).delete();sacur.lines=[];saRenderLines();$("saDel").classList.add("hide");$("saStatus").textContent="Sastavnica obrisana."}catch(x){$("saStatus").textContent="Brisanje nije uspelo."}
  };
})();
