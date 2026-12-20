/* ---------- Popisna lista magacina: PDF / štampa ----------
   Lista stanja po grupama (trenutni filter grupe i pretrage iz taba Stanje), sa praznom kolonom „Prebrojano“
   i opciono artiklima iz cenovnika koji još nisu u magacinu (za početno stanje). */
function popRows(){
  const toks=fold(magQ).split(/\s+/).filter(Boolean);
  const st=Object.values(magBy).filter(s=>magTracked(s.a)&&(!magG||s.a.grupa===magG)&&(!toks.length||toks.every(t=>fold(s.a.naziv+" "+s.boja+" "+debTxt(s.deb)).includes(t))))
    .sort((x,y)=>String(x.a.naziv).localeCompare(String(y.a.naziv),"sr-Latn")||String(x.boja).localeCompare(String(y.boja),"sr-Latn")||(+x.deb||0)-(+y.deb||0))
    .map(s=>({g:s.a.grupa,naziv:s.a.naziv,boja:s.boja,deb:s.deb?magVTxt(s.a,s.deb):"",jm:s.a.jm,st:magQty(s.kol)}));
  const extra=$("popPrice").checked?magPriceMissing().filter(p=>(!magG||magG==="t:"+(p.grupa||"trapez"))&&(!toks.length||toks.every(t=>fold(p.naziv).includes(t))))
    .sort((x,y)=>String(x.naziv).localeCompare(String(y.naziv),"sr-Latn")).map(p=>({g:"t:"+(p.grupa||"trapez"),naziv:p.naziv,boja:"",deb:"",jm:magJmOfPrice(p),st:"—"})):[];
  return [...st,...extra];
}
function popSheet(){
  const R=popRows(),blank=$("popBlank").checked,gs=magGroupsAll().map(g=>g.k);
  [...new Set(R.map(r=>r.g))].forEach(k=>{if(!gs.includes(k))gs.push(k)});
  const nc=blank?5:4;
  let n=0;
  const rows=gs.map(k=>{const L=R.filter(r=>r.g===k);if(!L.length)return"";
    return `<tr class="pgh"><td colspan="${nc}">${esc(magGName(k))}</td></tr>`+L.map(r=>`<tr style="height:${blank?"26px":"auto"}"><td>${++n}.</td><td style="text-align:left">${esc([r.naziv,r.boja,r.deb].filter(Boolean).join(" · "))}</td><td>${esc(r.jm)}</td><td>${esc(r.st)}</td>${blank?"<td></td>":""}</tr>`).join("")}).join("");
  const CG=blank?'<colgroup><col style="width:40px"><col><col style="width:9%"><col style="width:15%"><col style="width:18%"></colgroup>':'<colgroup><col style="width:40px"><col><col style="width:10%"><col style="width:16%"></colgroup>';
  const sg='style="width:42%;border-top:1px solid #444;padding-top:4px;text-align:center;font-size:13px"';
  const gl=magG?magGName(magG):"Sve grupe";
  $("sheet").innerHTML=wf(`<div class="bn"><div><h2>Limarija WD-36</h2><div class="ad"><b>Miloš Spasić PR Kovačka radionica WD-36</b><br>Lole Ribara 40, 25250 Odžaci<br>PIB: 110029026 · MB: 64594940<br>Tekući račun: 325-9500600059441-13</div></div></div><div class="bd">
  <div class="hd"><div style="flex:2"><span>Popisna lista – magacin</span><b class="no">${fmtDate(today())}</b></div><div style="flex:3"><span>Grupa</span><b>${esc(gl)}</b>${magQ?`<span style="margin-top:6px">Pretraga: ${esc(magQ)}</span>`:""}</div></div>
  <div class="sg pl"><table>${CG}<thead><tr><th>#</th><th>Artikal</th><th>Jed.</th><th>Stanje</th>${blank?"<th>Prebrojano</th>":""}</tr></thead><tbody>${rows||`<tr><td colspan="${nc}">Nema artikala.</td></tr>`}</tbody></table></div>
  <div class="sigblock" style="display:flex;justify-content:space-between;margin-top:56px"><div ${sg}>Popis izvršio</div><div ${sg}>Popis overio</div></div></div>`);
}
(function(){
  if(!$("magPopBtn"))return;
  const open=()=>{$("magPop").classList.remove("hide");$("magPopBox").appendChild($("sheetbox"));popSheet();$("magPop").scrollIntoView({behavior:"smooth",block:"start"})};
  $("magPopBtn").onclick=open;
  $("magPopClose").onclick=()=>{$("magPop").classList.add("hide")};
  $("popBlank").onchange=$("popPrice").onchange=popSheet;
  $("popPdf").onclick=()=>{popSheet();pdfOf("Popisna_lista_"+today()+".pdf",$("popStatus"))};
  $("popPrint").onclick=()=>{popSheet();printSheet(null,$("popStatus"))};
  $("magQ").addEventListener("input",()=>{if(!$("magPop").classList.contains("hide"))popSheet()});
  $("magG").addEventListener("change",()=>{if(!$("magPop").classList.contains("hide"))popSheet()});
})();

/* Prazna popisna lista za ručno popunjavanje: svi artikli koji vode stanje (po bojama/debljinama koje već postoje u magacinu), bez knjižnog stanja */
function popBlankSheet(){
  const as=magSorted().filter(magTracked),st=Object.values(magBy),R=[];
  as.forEach(a=>{
    const L=st.filter(s=>s.a.id===a.id).sort((x,y)=>String(x.boja).localeCompare(String(y.boja),"sr-Latn")||(+x.deb||0)-(+y.deb||0));
    if(!L.length&&!a.poBoji&&!a.poDeb)R.push({g:a.grupa,t:a.naziv,jm:a.jm});
    L.forEach(s=>R.push({g:a.grupa,t:[a.naziv,s.boja,s.deb?magVTxt(a,s.deb):""].filter(Boolean).join(" · "),jm:a.jm}));
    if(a.poBoji||a.poDeb)for(let i=0;i<2;i++)R.push({g:a.grupa,t:a.naziv+" · ",jm:a.jm,free:true});
  });
  const gs=magGroupsAll().map(g=>g.k);[...new Set(R.map(r=>r.g))].forEach(k=>{if(!gs.includes(k))gs.push(k)});
  let n=0;
  const rows=gs.map(k=>{const L=R.filter(r=>r.g===k);if(!L.length)return"";
    return `<tr class="pgh"><td colspan="5">${esc(magGName(k))}</td></tr>`+L.map(r=>`<tr style="height:28px"><td>${++n}.</td><td style="text-align:left">${esc(r.t)}${r.free?'<span style="color:#999">'+"…………………………"+"</span>":""}</td><td>${esc(r.jm)}</td><td></td><td></td></tr>`).join("")}).join("");
  const sg='style="width:42%;border-top:1px solid #444;padding-top:4px;text-align:center;font-size:13px"';
  $("sheet").innerHTML=wf(`<div class="bn"><div><h2>Limarija WD-36</h2><div class="ad"><b>Miloš Spasić PR Kovačka radionica WD-36</b><br>Lole Ribara 40, 25250 Odžaci<br>PIB: 110029026 · MB: 64594940<br>Tekući račun: 325-9500600059441-13</div></div></div><div class="bd">
  <div class="hd"><div style="flex:2"><span>Popisna lista – prazna</span><b class="no">Datum: ____________</b></div><div style="flex:3"><span>Magacin</span><b>Svi artikli koji vode stanje</b></div></div>
  <div class="sg pl"><table><colgroup><col style="width:40px"><col><col style="width:9%"><col style="width:18%"><col style="width:22%"></colgroup><thead><tr><th>#</th><th>Artikal</th><th>Jed.</th><th>Prebrojano</th><th>Napomena</th></tr></thead><tbody>${rows||'<tr><td colspan="5">Nema artikala.</td></tr>'}</tbody></table></div>
  <div class="sigblock" style="display:flex;justify-content:space-between;margin-top:56px"><div ${sg}>Popis izvršio</div><div ${sg}>Popis overio</div></div></div>`);
}
(function(){
  if(!$("ppBlank"))return;
  $("ppBlank").onclick=()=>{popBlankSheet();pdfOf("Prazna_popisna_lista_"+today()+".pdf",$("ppBlankSt"))};
})();
