/* ---------- Magacin: izveštaji (stanje i promet za period), Excel stanja, kartica artikla u Excel/PDF ---------- */
const mxFile=t=>String(t).replace(/[šŠ]/g,"s").replace(/[čćČĆ]/g,"c").replace(/[žŽ]/g,"z").replace(/[đĐ]/g,"dj").replace(/[^\w.-]+/g,"-");
async function xlsSave(rows,widths,sheet,filename,S){
  try{
    const dl=await claude.use("downloads");if(!dl){S.textContent="Preuzimanje nije dostupno u ovom prikazu.";return}
    const u=xlsxBuild(rows,widths,sheet);await dl.save({filename,data:u.buffer});S.textContent="Excel sačuvan.";
  }catch(e){S.textContent="Excel nije uspeo: "+(e.message||e)}
}
const mxName=(a,boja,deb)=>[a.naziv,boja,deb?magVTxt(a,deb):""].filter(Boolean).join(" · ");
/* izveštaj: za svaki artikal/boju/debljinu početno stanje (pre „od“), promet u periodu i završno stanje (do „do“) */
function mxRows(od,doo){
  const all=magKret,K=d=>all.filter(k=>String(k.datum||"")<=d);
  const open=od?magCalc(all.filter(k=>String(k.datum||"")<od)):null,close=magCalc(doo?K(doo):all);
  const inP=all.filter(k=>(!od||String(k.datum||"")>=od)&&(!doo||String(k.datum||"")<=doo));
  const mv={};
  inP.forEach(k=>{const a=magArt.find(x=>x.id===k.artikal);if(!a)return;const key=magKey(a.id,a.poBoji?k.boja:"",a.poDeb?magDeb(k.deb):"");
    const m=mv[key]=mv[key]||{ul:0,iz:0,kor:0},q=magNum(k.kol);
    if(k.tip==="ulaz")m.ul+=q;else if(k.tip==="izlaz"||k.tip==="skart")m.iz+=-q;else m.kor+=q});
  const keys=new Set([...Object.keys(close),...(open?Object.keys(open):[])]);
  const out=[];
  keys.forEach(key=>{const c=close[key]||open[key],a=c.a;if(!magTracked(a))return;
    const o=open?(open[key]?open[key].kol:0):0,m=mv[key]||{ul:0,iz:0,kor:0},e=close[key]?close[key].kol:0,v=close[key]?close[key].vred:0;
    if(!od&&Math.abs(e)<0.0005&&!(mv[key]))return;
    if(od&&Math.abs(o)<0.0005&&Math.abs(e)<0.0005&&!mv[key])return;
    out.push({g:a.grupa,a,boja:c.boja,deb:c.deb,naziv:mxName(a,c.boja,c.deb),jm:a.jm,o:r3(o),ul:r3(m.ul),iz:r3(m.iz),kor:r3(m.kor),e:r3(e),v:Math.round(v*100)/100})});
  return out.sort((x,y)=>String(x.naziv).localeCompare(String(y.naziv),"sr-Latn"));
}
function mxFiltered(){
  const od=$("mxOd").value,doo=$("mxDo").value,g=$("mxG").value,toks=fold($("mxQ").value).split(/\s+/).filter(Boolean);
  return{od,doo,rows:mxRows(od,doo).filter(r=>(!g||r.g===g)&&(!toks.length||toks.every(t=>fold(r.naziv).includes(t))))};
}
function mxGroups(rows){
  const gs=magGroupsAll().map(g=>g.k);[...new Set(rows.map(r=>r.g))].forEach(k=>{if(!gs.includes(k))gs.push(k)});
  return gs.map(k=>({k,t:magGName(k),L:rows.filter(r=>r.g===k)})).filter(x=>x.L.length);
}
function renderMx(){
  const tb=$("mxTb");if(!tb||!$("magT_x")||$("magT_x").classList.contains("hide"))return;
  const gv=$("mxG").value,gs=magGroupsAll();
  $("mxG").innerHTML='<option value="">Sve grupe</option>'+gs.map(g=>`<option value="${esc(g.k)}">${esc(g.t)}</option>`).join("");$("mxG").value=gs.some(g=>g.k===gv)?gv:"";
  const {od,doo,rows}=mxFiltered(),tot=rows.reduce((t,r)=>t+r.v,0);renderOd();
  $("mxKpi").innerHTML=`<div class="kpi"><span>Stavki</span><b>${rows.length}</b></div><div class="kpi"><span>Vrednost na kraju perioda</span><b>${mR(tot)} RSD</b></div>`;
  $("mxEmpty").textContent=rows.length?"":"Nema podataka za izabrani period.";
  tb.innerHTML=mxGroups(rows).map(G=>`<tr class="gh"><td colspan="8" style="font-weight:700;background:var(--bg2,#f1f3f6)">${esc(G.t)}</td></tr>`+G.L.map(r=>`<tr><td>${esc(r.naziv)}</td><td>${esc(r.jm)}</td><td class="n">${od?magQty(r.o):"—"}</td><td class="n">${magQty(r.ul)}</td><td class="n">${magQty(r.iz)}</td><td class="n">${magQty(r.kor)}</td><td class="n"><b>${magQty(r.e)}</b></td><td class="n">${mR(r.v)}</td></tr>`).join("")).join("");
}
function mxTitle(od,doo){return od?("Promet od "+fmtDate(od)+" do "+(doo?fmtDate(doo):fmtDate(today()))):("Stanje na dan "+fmtDate(doo||today()))}
function mxXlsRows(){
  const {od,doo,rows}=mxFiltered(),B=v=>({v,b:true});
  const out=[[B("Limarija WD-36 – Magacin: "+mxTitle(od,doo))],[],[B("Grupa"),B("Artikal"),B("Jed."),B("Početno"),B("Ulaz"),B("Izlaz i škart"),B("Popis / korekcije"),B("Završno"),B("Vrednost (RSD)")]];
  mxGroups(rows).forEach(G=>G.L.forEach(r=>out.push([G.t,r.naziv,r.jm,od?r.o:"",r.ul,r.iz,r.kor,r.e,r.v])));
  out.push([],[B("Ukupna vrednost"),"","","","","","","",B(Math.round(rows.reduce((t,r)=>t+r.v,0)*100)/100)]);
  return out;
}
function mxSheet(){
  const {od,doo,rows}=mxFiltered(),G=mxGroups(rows),tot=rows.reduce((t,r)=>t+r.v,0);
  const body=G.map(g=>`<tr class="pgh"><td colspan="8">${esc(g.t)}</td></tr>`+g.L.map(r=>`<tr><td style="text-align:left">${esc(r.naziv)}</td><td>${esc(r.jm)}</td><td>${od?magQty(r.o):"—"}</td><td>${magQty(r.ul)}</td><td>${magQty(r.iz)}</td><td>${magQty(r.kor)}</td><td><b>${magQty(r.e)}</b></td><td style="white-space:nowrap">${mR(r.v)}</td></tr>`).join("")).join("");
  $("sheet").innerHTML=wf(`<div class="bn"><div><h2>Limarija WD-36</h2><div class="ad"><b>Miloš Spasić PR Kovačka radionica WD-36</b><br>Lole Ribara 40, 25250 Odžaci<br>PIB: 110029026 · MB: 64594940<br>Tekući račun: 325-9500600059441-13</div></div></div><div class="bd">
  <div class="hd"><div style="flex:1"><span>Izveštaj magacina</span><b>${esc(mxTitle(od,doo))}</b></div></div>
  <div class="sg pl" style="font-size:12px"><table><colgroup><col><col style="width:6%"><col style="width:10%"><col style="width:10%"><col style="width:10%"><col style="width:10%"><col style="width:11%"><col style="width:15%"></colgroup><thead><tr><th>Artikal</th><th>Jed.</th><th>Početno</th><th>Ulaz</th><th>Izlaz</th><th>Korekc.</th><th>Završno</th><th>Vrednost</th></tr></thead><tbody>${body||'<tr><td colspan="8">Nema podataka.</td></tr>'}<tr><td colspan="7" style="text-align:right"><b>Ukupna vrednost (RSD):</b></td><td style="white-space:nowrap;text-align:center"><b>${mR(tot)}</b></td></tr></tbody></table></div></div>`);
  $("mxBox").appendChild($("sheetbox"));
}
/* Excel trenutnog stanja (tab Stanje, sa filterom grupe i pretrage) */
function stanjeXls(){
  const toks=fold(magQ).split(/\s+/).filter(Boolean),B=v=>({v,b:true});
  const L=Object.values(magBy).filter(s=>magTracked(s.a)&&(!magG||s.a.grupa===magG)&&(!toks.length||toks.every(t=>fold(s.a.naziv+" "+s.boja+" "+debTxt(s.deb)).includes(t))))
    .sort((x,y)=>String(x.a.naziv).localeCompare(String(y.a.naziv),"sr-Latn")||String(x.boja).localeCompare(String(y.boja),"sr-Latn")||(+x.deb||0)-(+y.deb||0));
  const out=[[B("Limarija WD-36 – Stanje magacina na dan "+fmtDate(today()))],[],[B("Grupa"),B("Artikal"),B("Jed."),B("Količina"),B("Minimum"),B("Prosečna cena"),B("Vrednost (RSD)")]];
  mxGroups(L.map(s=>({g:s.a.grupa,s}))).forEach(G=>G.L.forEach(r=>{const s=r.s;out.push([G.t,mxName(s.a,s.boja,s.deb),s.a.jm,r3(s.kol),magNum(s.a.min)||"",s.kol>0.0005?Math.round(s.avg*100)/100:"",Math.round(s.vred*100)/100])}));
  out.push([],[B("Ukupna vrednost"),"","","","","",B(Math.round(L.reduce((t,s)=>t+s.vred,0)*100)/100)]);
  return out;
}
/* kartica artikla */
function cardRows(){
  const s=magBy[magSel];if(!s)return null;const a=s.a;
  return{s,a,rows:s.rows.map(r=>{const k=r.k;return{datum:k.datum,tip:MAG_T[k.tip]||k.tip,opis:[k.dok,k.nap].filter(Boolean).join(" · "),q:r.q,v:Math.round(r.v*100)/100,kol:r.kol,vred:Math.round(r.vred*100)/100}})};
}
(function(){
  if(!$("mxTb"))return;
  ["mxOd","mxDo","mxG","mxQ"].forEach(i=>{$(i).addEventListener("input",renderMx);$(i).addEventListener("change",renderMx)});
  $("magTabs").addEventListener("click",e=>{if(e.target.closest('button[data-mt="x"]')){if(!$("mxDo").value)$("mxDo").value=today();renderMx()}});
  const fn=()=>{const {od,doo}=mxFiltered();return(od?"Promet_"+od+"_":"Stanje_")+(doo||today())};
  $("mxXls").onclick=()=>xlsSave(mxXlsRows(),[22,38,7,12,12,14,16,12,16],"Magacin",fn()+".xlsx",$("mxStatus"));
  $("mxPdf").onclick=()=>{mxSheet();pdfOf("Magacin_"+fn()+".pdf",$("mxStatus"))};
  $("mxPrint").onclick=()=>{mxSheet();printSheet(null,$("mxStatus"))};
  $("magXls").onclick=()=>xlsSave(stanjeXls(),[22,38,7,12,12,14,16],"Stanje","Stanje_magacina_"+today()+".xlsx",$("popStatus")||$("magStatus"));
  $("mcXls").onclick=()=>{const c=cardRows();if(!c)return;const B=v=>({v,b:true});
    const out=[[B("Kartica artikla: "+mxName(c.a,c.s.boja,c.s.deb))],[],[B("Datum"),B("Vrsta"),B("Dokument / napomena"),B("Količina ("+c.a.jm+")"),B("Vrednost promene"),B("Stanje posle"),B("Vrednost posle")]];
    c.rows.forEach(r=>out.push([fmtDate(r.datum),r.tip,r.opis,r.q,r.v,r.kol,r.vred]));
    xlsSave(out,[12,12,40,14,16,14,16],"Kartica","Kartica_"+mxFile(c.a.naziv)+"_"+today()+".xlsx",$("mcStatus"))};
  $("mcPdf").onclick=()=>{const c=cardRows();if(!c)return;
    const body=c.rows.map(r=>`<tr><td style="white-space:nowrap">${fmtDate(r.datum)}</td><td>${esc(r.tip)}</td><td style="text-align:left">${esc(r.opis)}</td><td>${magQty(r.q)}</td><td>${magQty(r.kol)}</td><td style="white-space:nowrap">${mR(r.vred)}</td></tr>`).join("");
    $("sheet").innerHTML=wf(`<div class="bn"><div><h2>Limarija WD-36</h2><div class="ad"><b>Miloš Spasić PR Kovačka radionica WD-36</b><br>Lole Ribara 40, 25250 Odžaci<br>PIB: 110029026 · MB: 64594940</div></div></div><div class="bd">
    <div class="hd"><div style="flex:1"><span>Kartica artikla</span><b>${esc(mxName(c.a,c.s.boja,c.s.deb))}</b><span style="margin-top:6px">Stanje: ${magQty(c.s.kol)} ${esc(c.a.jm)} · Vrednost: ${mR(c.s.vred)} RSD</span></div></div>
    <div class="sg pl" style="font-size:12px"><table><colgroup><col style="width:14%"><col style="width:11%"><col><col style="width:13%"><col style="width:13%"><col style="width:17%"></colgroup><thead><tr><th>Datum</th><th>Vrsta</th><th>Dokument / napomena</th><th>Količina</th><th>Stanje posle</th><th>Vrednost posle</th></tr></thead><tbody>${body}</tbody></table></div></div>`);
    pdfOf("Kartica_"+mxFile(c.a.naziv)+"_"+today()+".pdf",$("mcStatus"))};
})();

/* ---- Škart i odstupanja ---- */
function odRows(){
  const od=$("mxOd").value,doo=$("mxDo").value,g=$("mxG").value,toks=fold($("mxQ").value).split(/\s+/).filter(Boolean),by=magCalc(),out=[];
  Object.values(by).forEach(s=>{
    if(!magTracked(s.a)||(g&&s.a.grupa!==g))return;
    const nm=mxName(s.a,s.boja,s.deb);if(toks.length&&!toks.every(t=>fold(nm).includes(t)))return;
    const r={g:s.a.grupa,a:s.a,naziv:nm,jm:s.a.jm,ut:0,sk:0,po:0,ko:0,vsk:0,vpo:0,vko:0};
    s.rows.forEach(x=>{const k=x.k,d=String(k.datum||"");if((od&&d<od)||(doo&&d>doo))return;
      if(k.auto==="nalog")r.ut+=-x.q;
      else if(k.tip==="skart"){r.sk+=-x.q;r.vsk+=x.v}
      else if(k.tip==="popis"){r.po+=x.q;r.vpo+=x.v}
      else if(k.tip==="korekcija"){r.ko+=x.q;r.vko+=x.v}});
    if(!(r.sk||r.po||r.ko))return;
    r.v=Math.round((r.vsk+r.vpo+r.vko)*100)/100;["ut","sk","po","ko"].forEach(f=>r[f]=r3(r[f]));
    r.skp=r.ut>0?r.sk/r.ut*100:null;r.pop=r.ut>0?r.po/r.ut*100:null;out.push(r)});
  return out.sort((x,y)=>String(x.naziv).localeCompare(String(y.naziv),"sr-Latn"));
}
const odPct=v=>v==null?"—":(Math.round(v*10)/10).toLocaleString("sr-RS",{minimumFractionDigits:1,maximumFractionDigits:1})+" %";
function renderOd(){
  const tb=$("odTb");if(!tb)return;const R=odRows(),tv=R.reduce((t,r)=>t+r.v,0),tsk=R.reduce((t,r)=>t+r.vsk,0),tpo=R.reduce((t,r)=>t+r.vpo,0);
  $("odKpi").innerHTML=`<div class="kpi"><span>Vrednost škarta</span><b>${mR(tsk)} RSD</b></div><div class="kpi"><span>Vrednost odstupanja po popisu</span><b>${mR(tpo)} RSD</b></div><div class="kpi"><span>Ukupno (škart + popis + korekcije)</span><b>${mR(tv)} RSD</b></div>`;
  $("odEmpty").textContent=R.length?"":"Nema škarta, popisa ni korekcija u izabranom periodu.";
  tb.innerHTML=R.map(r=>`<tr><td>${esc(r.naziv)}</td><td>${esc(r.jm)}</td><td class="n">${magQty(r.ut)}</td><td class="n">${magQty(r.sk)}</td><td class="n">${odPct(r.skp)}</td><td class="n"${r.po<0?' style="color:var(--rd,#c0392b)"':""}>${r.po>0?"+":""}${magQty(r.po)}</td><td class="n">${odPct(r.pop)}</td><td class="n">${r.ko>0?"+":""}${magQty(r.ko)}</td><td class="n"${r.v<0?' style="color:var(--rd,#c0392b)"':""}>${mR(r.v)}</td></tr>`).join("");
}
function odXlsRows(){
  const R=odRows(),B=v=>({v,b:true}),od=$("mxOd").value,doo=$("mxDo").value;
  const out=[[B("Limarija WD-36 – Škart i odstupanja: "+(od?fmtDate(od):"početak")+" – "+fmtDate(doo||today()))],[],[B("Grupa"),B("Artikal"),B("Jed."),B("Utrošak (nalozi)"),B("Škart"),B("Škart %"),B("Popis ±"),B("Popis %"),B("Korekcije ±"),B("Vrednost (RSD)")]];
  R.forEach(r=>out.push([magGName(r.g),r.naziv,r.jm,r.ut,r.sk,r.skp==null?"":Math.round(r.skp*10)/10,r.po,r.pop==null?"":Math.round(r.pop*10)/10,r.ko,r.v]));
  out.push([],[B("Ukupno"),"","","","","","","","",B(Math.round(R.reduce((t,r)=>t+r.v,0)*100)/100)]);return out;
}
(function(){
  if(!$("odTb"))return;
  $("odXls").onclick=()=>xlsSave(odXlsRows(),[22,38,7,16,12,10,12,10,14,16],"Skart i odstupanja","Skart_odstupanja_"+($("mxDo").value||today())+".xlsx",$("odStatus"));
  $("odPdf").onclick=()=>{const R=odRows(),od=$("mxOd").value,doo=$("mxDo").value,tv=R.reduce((t,r)=>t+r.v,0);
    const body=R.map(r=>`<tr><td style="text-align:left">${esc(r.naziv)}</td><td>${esc(r.jm)}</td><td>${magQty(r.ut)}</td><td>${magQty(r.sk)}</td><td>${odPct(r.skp)}</td><td>${r.po>0?"+":""}${magQty(r.po)}</td><td>${odPct(r.pop)}</td><td>${r.ko>0?"+":""}${magQty(r.ko)}</td><td style="white-space:nowrap">${mR(r.v)}</td></tr>`).join("");
    $("sheet").innerHTML=wf(`<div class="bn"><div><h2>Limarija WD-36</h2><div class="ad"><b>Miloš Spasić PR Kovačka radionica WD-36</b><br>Lole Ribara 40, 25250 Odžaci<br>PIB: 110029026 · MB: 64594940</div></div></div><div class="bd">
    <div class="hd"><div style="flex:1"><span>Škart i odstupanja</span><b>${od?fmtDate(od):"Od početka"} – ${fmtDate(doo||today())}</b></div></div>
    <div class="sg pl" style="font-size:11.5px"><table><colgroup><col><col style="width:6%"><col style="width:10%"><col style="width:9%"><col style="width:8%"><col style="width:9%"><col style="width:8%"><col style="width:10%"><col style="width:14%"></colgroup><thead><tr><th>Artikal</th><th>Jed.</th><th>Utrošak</th><th>Škart</th><th>Škart %</th><th>Popis ±</th><th>Popis %</th><th>Korekc. ±</th><th>Vrednost</th></tr></thead><tbody>${body||'<tr><td colspan="9">Nema podataka.</td></tr>'}<tr><td colspan="8" style="text-align:right"><b>Ukupno (RSD):</b></td><td style="white-space:nowrap"><b>${mR(tv)}</b></td></tr></tbody></table></div></div>`);
    pdfOf("Skart_odstupanja_"+(doo||today())+".pdf",$("odStatus"))};
})();
