/* ---------- Za poručivanje: artikli ispod minimuma, grupisani po dobavljaču + narudžbenica (PDF / štampa) ----------
   Dobavljač artikla = dobavljač sa poslednje prijemnice (ulaza) tog artikla. Predlog količine = minimum − stanje (može se izmeniti). */
const porQ={};let porCur=null;
function porSupplier(a){
  const k=magKret.filter(x=>x.artikal===a.id&&x.tip==="ulaz"&&x.dobavljacId).sort((x,y)=>String(y.datum).localeCompare(String(x.datum))||(y.ts||0)-(x.ts||0))[0];
  return k?k.dobavljacId:"";
}
function porList(){
  const L=Object.values(magBy).filter(s=>magTracked(s.a)&&magNum(s.a.min)>0&&s.kol<magNum(s.a.min)-0.0005);
  const g={};
  L.forEach(s=>{const d=porSupplier(s.a),k=d&&magDob.some(x=>x.id===d)?d:"";const key=magKey(s.a.id,s.boja,s.deb);
    const need=Math.max(0,r3(magNum(s.a.min)-s.kol));
    (g[k]=g[k]||[]).push({s,key,need})});
  const arr=Object.entries(g).map(([k,rows])=>({id:k,name:k?(magDob.find(x=>x.id===k)||{}).name||"Dobavljač":"Bez dobavljača",d:magDob.find(x=>x.id===k)||null,
    rows:rows.sort((x,y)=>String(x.s.a.naziv).localeCompare(String(y.s.a.naziv),"sr-Latn")||String(x.s.boja).localeCompare(String(y.s.boja),"sr-Latn")||(+x.s.deb||0)-(+y.s.deb||0))}));
  return arr.sort((x,y)=>(x.id===""?1:0)-(y.id===""?1:0)||x.name.localeCompare(y.name,"sr-Latn"));
}
const porNm=s=>esc([s.a.naziv,s.boja,s.deb?magVTxt(s.a,s.deb):""].filter(Boolean).join(" · "));
const porQty=r=>porQ[r.key]!==undefined?magNum(porQ[r.key]):Math.ceil(r.need*1000)/1000;
function renderPor(){
  const tb=$("porTb");if(!tb||tb.contains(document.activeElement))return;const G=porList();
  const n=G.reduce((t,g)=>t+g.rows.length,0);
  $("porEmpty").textContent=n?"":"Nema artikala ispod minimuma. (Minimum se upisuje u tabu Artikli.)";
  $("porCnt").textContent=n?n+" stavki ispod minimuma":"";
  tb.innerHTML=G.map(g=>`<tr class="gh"><td colspan="5" style="font-weight:700;background:var(--bg2,#f1f3f6)">${esc(g.name)} <span style="font-weight:400;color:var(--mu)">(${g.rows.length})</span>
    <span style="float:right"><button data-porpdf="${esc(g.id)}">Narudžbenica PDF</button> <button data-porprint="${esc(g.id)}">Štampaj</button> <button data-pormail="${esc(g.id)}">Pošalji mejlom</button></span></td></tr>`
    +g.rows.map(r=>`<tr><td>${porNm(r.s)}</td><td>${esc(r.s.a.jm)}</td><td class="n" style="color:var(--rd,#c0392b)">${magQty(r.s.kol)}</td><td class="n">${magQty(magNum(r.s.a.min))}</td><td class="n"><input data-porq="${esc(r.key)}" inputmode="decimal" value="${esc(String(porQty(r)).replace(".",","))}" style="width:90px;text-align:right"></td></tr>`).join("")).join("");
}
function porSheet(gid){
  const g=porList().find(x=>x.id===gid);if(!g)return false;porCur=g;
  const d=g.d||{},rows=g.rows.map((r,i)=>({r,q:porQty(r)})).filter(x=>x.q>0);
  const rh=rows.map((x,i)=>`<tr><td>${i+1}.</td><td style="text-align:left">${porNm(x.r.s)}</td><td>${esc(x.r.s.a.jm)}</td><td>${magQty(x.q)}</td></tr>`).join("");
  const sg='style="width:42%;border-top:1px solid #444;padding-top:4px;text-align:center;font-size:13px"';
  $("sheet").innerHTML=wf(`${fHdr(true)}<div class="bd">
  <div class="hd"><div style="flex:2"><span>Narudžbenica</span><b class="no">${fmtDate(today())}</b></div><div style="flex:3"><span>Dobavljač</span><b>${esc(g.name)}</b>${d.addr?`<span style="margin-top:6px">${esc(d.addr)}</span>`:""}${d.phone?`<span>Tel: ${esc(d.phone)}</span>`:""}${d.pib?`<span>PIB: ${esc(d.pib)}</span>`:""}</div></div>
  <div class="sg pl"><table><colgroup><col style="width:40px"><col><col style="width:10%"><col style="width:18%"></colgroup><thead><tr><th>#</th><th>Artikal</th><th>Jed.</th><th>Količina</th></tr></thead><tbody>${rh||'<tr><td colspan="4">Nema količina za poručivanje.</td></tr>'}</tbody></table></div>
  <div class="sigblock" style="display:flex;justify-content:space-between;margin-top:56px"><div ${sg}>${tx("potNar","Naručio")}</div><div ${sg}>${tx("potDob","Potvrdio dobavljač")}</div></div></div>`);
  $("porBox").appendChild($("sheetbox"));return true;
}
(function(){
  if(!$("porTb"))return;
  $("porTb").addEventListener("input",e=>{const k=e.target.dataset.porq;if(k!==undefined)porQ[k]=e.target.value.replace(",",".")});
  $("porTb").addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.porpdf!==undefined){if(porSheet(b.dataset.porpdf))pdfOf("Narudzbenica_"+String(porCur.name).replace(/[^A-Za-z0-9]+/g,"_")+"_"+today()+".pdf",$("porStatus"))}
    else if(b.dataset.porprint!==undefined){if(porSheet(b.dataset.porprint))printSheet(null,$("porStatus"))}
    else if(b.dataset.pormail!==undefined){(async()=>{
      if(!porSheet(b.dataset.pormail))return;const S=$("porStatus"),d=porCur.d||{};
      await pdfOf("Narudzbenica_"+String(porCur.name).replace(/[^A-Za-z0-9]+/g,"_")+"_"+today()+".pdf",S);if(!/sačuvan/.test(S.textContent))return;
      const to=d.email||"",subj="Narudžbenica "+fmtDate(today())+" – Limarija WD-36";
      const body="Poštovani,\n\nu prilogu se nalazi narudžbenica od "+fmtDate(today())+".\n\nSrdačan pozdrav,\n"+(firma().brand||"")+"\n"+(firma().tel?"Tel: "+firma().tel:"");
      const url="mailto:"+encodeURIComponent(to).replace(/%40/g,"@")+"?subject="+encodeURIComponent(subj)+"&body="+encodeURIComponent(body);
      S.innerHTML='PDF sačuvan ✓ – priloži ga u mejl. <a href="'+url.replace(/&/g,"&amp;")+'" target="_blank" rel="noopener" style="color:var(--tx);font-weight:600">Otvori mejl →</a>'+(to?"":" (dobavljač nema e-adresu u Magacin › Dobavljači)");
      try{const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener";document.body.appendChild(a);a.click();a.remove()}catch(e){}
    })()}
  });
})();
