/* ---------- Popisi: svaki popis je zaseban dokument (kolekcija "popisi") ----------
   Pri čuvanju se prebrojane količine upisuju u knjigu kretanja kao „Popis“ (razlika prema knjižnom stanju na dan popisa).
   Dokument se čuva sa datumom, može da se pretražuje i izvozi kao PDF, Excel i štampa. */
let qcur=null,qdirty=false,qBase="";
const qSnap=()=>qcur?JSON.stringify([String(qcur.broj||"").trim(),qcur.datum||"",String(qcur.note||"").trim(),(qcur.lines||[]).map(l=>[l.art||"",l.boja||"",magDeb(l.deb),String(l.kol??"").trim()]).filter(x=>x.some(Boolean))]):"";
const qIsDirty=()=>!!qcur&&qdirty&&qSnap()!==qBase;
const qId=()=>"q"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const qNewLine=()=>({art:"",boja:"",deb:"",kol:""});
/* knjižno stanje na dan popisa (bez kretanja samog dokumenta) */
function qPre(l,datum,ts,exceptId){
  const a=magArt.find(x=>x.id===l.art);if(!a)return 0;
  const b=a.poBoji?l.boja||"":"",d=a.poDeb?magDeb(l.deb):"";let s=0;
  for(const k of magKret){
    if(k.artikal!==a.id||k.popisId&&k.popisId===exceptId)continue;
    if((a.poBoji?k.boja||"":"")!==b||(a.poDeb?magDeb(k.deb):"")!==d)continue;
    if(String(k.datum)<String(datum)||(String(k.datum)===String(datum)&&(k.ts||0)<=ts))s+=magNum(k.kol);
  }
  return r3(s);
}
const qTs=()=>qcur&&qcur.createdAt?(Date.parse(qcur.createdAt)||Date.now()):Date.now();
const qLineOK=l=>{const a=magArt.find(x=>x.id===l.art);return a&&(!a.poBoji||l.boja)&&(!a.poDeb||magNum(l.deb)>0)};
function qNextNo(datum){const y=String(datum||today()).slice(0,4);const n=magPopisi.filter(p=>String(p.datum||"").slice(0,4)===y).map(p=>parseInt(p.broj)||0);return nextBr("popis",n.filter(x=>x>0),Number(y))+"/"+y}

function renderPopisi(){
  if(!$("pptb"))return;
  const q=fold($("ppq").value),fil=fillYM($("ppfy"),$("ppfm"),magPopisi);
  const r=magPopisi.filter(p=>fil(p)&&(!q||q.split(/\s+/).filter(Boolean).every(t=>fold([p.broj,p.note,fmtDate(p.datum),(p.lines||[]).map(l=>l.naziv+" "+l.boja+" "+debTxt(l.deb)).join(" ")].join(" ")).includes(t))))
    .sort((a,b)=>String(b.datum).localeCompare(String(a.datum))||String(b.createdAt).localeCompare(String(a.createdAt)));
  $("pptb").innerHTML=r.map(p=>{const L=p.lines||[],c=L.filter(l=>l.brojano!=null).length;
    return `<tr class="cl" data-id="${esc(p.id)}"><td>${esc(p.broj)}</td><td>${fmtDate(p.datum)}</td><td class="n">${L.length}</td><td class="n">${c}${c<L.length?` <span style="color:#b9770e">(nepotpun)</span>`:""}</td><td>${esc(p.note||"")}</td><td style="white-space:nowrap"><button data-xls title="Preuzmi Excel">XLS</button> <button class="d" data-delp title="Obriši popis">✕</button></td></tr>`}).join("");
  $("ppempty").textContent=r.length?"":(magPopisi.length?"Nema popisa za izabranu pretragu.":"Nema popisa. Klikni „+ Novi popis“.");
  $("ppcnt").textContent=r.length+" popisa";
}
function openPopis(p){
  qcur=JSON.parse(JSON.stringify(p));qdirty=false;cur=null;dirty=false;pcur=null;pdirty=false;ocur=null;odirty=false;if(typeof mcur!=="undefined"){mcur=null;mdirty=false}
  qcur.lines=(qcur.lines||[]).map(l=>l.art!==undefined?l:{art:l.artikal,boja:l.boja||"",deb:l.deb||"",debMan:l.deb?1:0,kol:l.brojano==null?"":String(l.brojano)});
  if(!qcur.lines.length)qcur.lines=[qNewLine()];
  $("ppview").appendChild($("sheetbox"));
  $("ppNo").value=qcur.broj||"";$("ppDate").value=qcur.datum||today();$("ppNote").value=qcur.note||"";
  $("ppDel").classList.toggle("hide",!!qcur._new);$("ppStatus").textContent="";
  const gs=magGroupsAll().filter(g=>magArt.some(a=>a.grupa===g.k&&magTracked(a)));
  $("ppGrp").innerHTML=`<option value="">Sve grupe</option>`+gs.map(g=>`<option value="${esc(g.k)}">${esc(g.t)}</option>`).join("");
  show("pp");renderPopisEd();qBase=qSnap();window.scrollTo(0,0);
}
function qLine(l,i){
  const a=magArt.find(x=>x.id===l.art),ok=qLineOK(l),pre=ok?qPre(l,qcur.datum||today(),qTs(),qcur.id):null,has=String(l.kol??"").trim()!=="",raz=ok&&has?r3(magNum(l.kol)-pre):null;
  return `<tr data-i="${i}"><td><select data-f="art"><option value=""></option>${magGroupsAll().map(g=>{const L=magSorted().filter(x=>x.grupa===g.k&&(magTracked(x)||x.id===l.art));return L.length?`<optgroup label="${esc(g.t)}">${L.map(x=>`<option value="${esc(x.id)}"${x.id===l.art?" selected":""}>${esc(x.naziv)}</option>`).join("")}</optgroup>`:""}).join("")}</select></td>
  <td><select data-f="boja"${a&&a.poBoji?"":" disabled"}>${a&&a.poBoji?`<option value="">— boja —</option>`+magBoje([l.boja]).map(b=>`<option${b===l.boja?" selected":""}>${esc(b)}</option>`).join(""):`<option value="">—</option>`}</select></td>
  <td style="white-space:nowrap">${magDebSelHtml(l.deb,!magDebOn(a))} <span style="font-size:12px;color:var(--mu)">${a&&a.poDeb?magVar(a).jed:""}</span></td>
  <td>${a?esc(a.jm):""}</td><td class="n" data-pre>${ok?magQty(pre):""}</td>
  <td><input data-f="kol" inputmode="decimal" value="${esc(l.kol??"")}" style="width:100px"></td>
  <td class="n" data-raz>${raz==null?"":(raz>0?"+":"")+magQty(raz)}</td><td><button data-del="${i}" title="Ukloni stavku">✕</button></td></tr>`;
}
function renderPopisEd(){$("ppLines").innerHTML=qcur.lines.map(qLine).join("");popisSheet()}
function qUpdRow(tr){const l=qcur.lines[+tr.dataset.i],ok=qLineOK(l),has=String(l.kol??"").trim()!=="";
  tr.querySelector("[data-pre]").textContent=ok?magQty(qPre(l,qcur.datum||today(),qTs(),qcur.id)):"";
  const raz=ok&&has?r3(magNum(l.kol)-qPre(l,qcur.datum||today(),qTs(),qcur.id)):null;tr.querySelector("[data-raz]").textContent=raz==null?"":(raz>0?"+":"")+magQty(raz)}
/* stavke dokumenta za prikaz / izvoz */
function qRows(){
  return qcur.lines.filter(l=>l.art).map(l=>{const a=magArt.find(x=>x.id===l.art)||{naziv:"?",jm:"",grupa:""},ok=qLineOK(l),has=String(l.kol??"").trim()!=="";
    const pre=ok?qPre(l,qcur.datum||today(),qTs(),qcur.id):null;
    return{g:a.grupa,naziv:a.naziv,boja:a.poBoji?l.boja:"",dtxt:a.poDeb?magVTxt(a,magDeb(l.deb)):"",jm:a.jm,pre,bro:has?magNum(l.kol):null}});
}
function qRowsDoc(p){ // iz sačuvanog dokumenta (lista, Excel iz liste)
  return (p.lines||[]).map(l=>{const a=magArt.find(x=>x.id===l.artikal)||{};return{g:l.grupa||a.grupa||"",naziv:l.naziv,boja:l.boja||"",dtxt:l.deb?(a.id?magVTxt(a,l.deb):debTxt(l.deb)):"",jm:l.jm,pre:l.pre==null?null:l.pre,bro:l.brojano==null?null:l.brojano}});
}
function popisSheetHtml(d,R){
  const gs=magGroupsAll().map(g=>g.k);[...new Set(R.map(r=>r.g))].forEach(k=>{if(!gs.includes(k))gs.push(k)});
  let n=0;
  const rows=gs.map(k=>{const L=R.filter(r=>r.g===k);if(!L.length)return"";
    return `<tr class="pgh"><td colspan="6">${esc(magGName(k))}</td></tr>`+L.map(r=>{const raz=r.pre!=null&&r.bro!=null?r3(r.bro-r.pre):null;
      return `<tr style="height:24px"><td>${++n}.</td><td style="text-align:left">${esc([r.naziv,r.boja,r.dtxt].filter(Boolean).join(" · "))}</td><td>${esc(r.jm)}</td><td>${r.pre==null?"":magQty(r.pre)}</td><td>${r.bro==null?"":magQty(r.bro)}</td><td>${raz==null?"":(raz>0?"+":"")+magQty(raz)}</td></tr>`}).join("")}).join("");
  const CG='<colgroup><col style="width:40px"><col><col style="width:9%"><col style="width:15%"><col style="width:15%"><col style="width:12%"></colgroup>';
  const sg='style="width:42%;border-top:1px solid #444;padding-top:4px;text-align:center;font-size:13px"';
  return wf(`${fHdr(true)}<div class="bd">
  <div class="hd"><div style="flex:2"><span>Popisna lista – magacin</span><b class="no">${esc(d.broj||"")}</b></div><div style="flex:3"><span>Datum popisa</span><b>${fmtDate(d.datum)}</b></div></div>
  <div class="sg pl"><table>${CG}<thead><tr><th>#</th><th>Artikal</th><th>Jed.</th><th>Knjižno stanje</th><th>Prebrojano</th><th>Razlika</th></tr></thead><tbody>${rows||`<tr><td colspan="8">Nema stavki.</td></tr>`}</tbody></table></div>
  ${d.note?`<div class="nt">${esc(d.note)}</div>`:""}
  <div class="sigblock" style="display:flex;justify-content:space-between;margin-top:56px"><div ${sg}>${tx("potPopI","Popis izvršio")}</div><div ${sg}>${tx("potPopO","Popis overio")}</div></div></div>`);
}
function popisSheet(){$("sheet").innerHTML=popisSheetHtml(qcur,qRows())}

/* ---------- Excel (.xlsx) bez biblioteka: ZIP bez kompresije + osnovni SpreadsheetML ---------- */
const XCRC=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function xCrc(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=XCRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function xZip(files){
  const enc=new TextEncoder(),parts=[],cen=[];let off=0;
  const u16=n=>[n&255,(n>>>8)&255],u32=n=>[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];
  for(const f of files){
    const nm=enc.encode(f.name),d=enc.encode(f.data),crc=xCrc(d);
    const lh=new Uint8Array([0x50,0x4b,3,4,...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0)]);
    parts.push(lh,nm,d);
    cen.push(new Uint8Array([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);
    off+=lh.length+nm.length+d.length;
  }
  let cs=0;cen.forEach(c=>cs+=c.length);
  const end=new Uint8Array([0x50,0x4b,5,6,...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cs),...u32(off),...u16(0)]);
  const all=[...parts,...cen,end],out=new Uint8Array(all.reduce((t,x)=>t+x.length,0));let p=0;all.forEach(x=>{out.set(x,p);p+=x.length});return out;
}
const xEsc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"");
const xCol=i=>{let s="";i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
/* rows: niz redova; ćelija je string, broj, ili {v, b:true} za podebljano */
function xlsxBuild(rows,widths,sheetName){
  const sd=rows.map((r,ri)=>`<row r="${ri+1}">`+r.map((c,ci)=>{
    if(c===null||c===undefined||c==="")return"";const o=(typeof c==="object"&&c!==null)?c:{v:c},ref=xCol(ci)+(ri+1),s=o.b?' s="1"':"";
    return typeof o.v==="number"&&isFinite(o.v)?`<c r="${ref}"${s}><v>${o.v}</v></c>`:`<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xEsc(o.v)}</t></is></c>`}).join("")+`</row>`).join("");
  const cols=(widths||[]).map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("");
  const X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  return xZip([
    {name:"[Content_Types].xml",data:X+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'},
    {name:"_rels/.rels",data:X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
    {name:"xl/workbook.xml",data:X+`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xEsc(String(sheetName||"Popis").replace(/[\\\/?*\[\]:]/g,"").slice(0,31)||"Popis")}" sheetId="1" r:id="rId1"/></sheets></workbook>`},
    {name:"xl/_rels/workbook.xml.rels",data:X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
    {name:"xl/styles.xml",data:X+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'},
    {name:"xl/worksheets/sheet1.xml",data:X+`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${cols}</cols><sheetData>${sd}</sheetData></worksheet>`}
  ]);
}
function popisXlsRows(d,R){
  const B=v=>({v,b:true}),out=[[B("Limarija WD-36 – Popisna lista")],["Broj popisa",d.broj||""],["Datum popisa",fmtDate(d.datum)]];
  if(d.note)out.push(["Napomena",d.note]);
  out.push([],[B("#"),B("Grupa"),B("Artikal"),B("Boja"),B("Debljina"),B("Jed."),B("Knjižno stanje"),B("Prebrojano"),B("Razlika")]);
  const gs=magGroupsAll().map(g=>g.k);[...new Set(R.map(r=>r.g))].forEach(k=>{if(!gs.includes(k))gs.push(k)});let n=0;
  gs.forEach(k=>R.filter(r=>r.g===k).forEach(r=>{out.push([++n,magGName(k),r.naziv,r.boja,r.dtxt,r.jm,r.pre==null?"":r.pre,r.bro==null?"":r.bro,r.pre!=null&&r.bro!=null?r3(r.bro-r.pre):""])}));
  return out;
}
async function popisXls(d,R,S){
  try{
    const dl=await claude.use("downloads");if(!dl){S.textContent="Preuzimanje nije dostupno u ovom prikazu.";return}
    const u=xlsxBuild(popisXlsRows(d,R),[5,22,34,16,18,7,15,13,10],"Popis "+String(d.broj||"").replace(/\//g,"-"));
    await dl.save({filename:"Popis_"+String(d.broj||"").replace(/[^\w.-]+/g,"-")+"_"+(d.datum||today())+".xlsx",data:u.buffer});
    S.textContent="Excel sačuvan.";
  }catch(e){S.textContent="Excel nije uspeo: "+(e.message||e)}
}

async function popisDelete(p){
  for(const k of magKret.filter(k=>k.popisId===p.id))await db.collection("kretanja").doc(k.id).delete();
  await db.collection("popisi").doc(p.id).delete();
}
async function popisSave(){
  const S=$("ppStatus");if(!db)return;
  const broj=String(qcur.broj||"").trim();
  if(!broj){S.textContent="Unesi broj popisa.";return}
  if(!qcur.datum){S.textContent="Unesi datum popisa.";return}
  {const lm=magLockMsg(qcur.datum,(magPopisi.find(x=>x.id===qcur.id)||{}).datum);if(lm){S.textContent=lm;return}}
  if(magPopisi.some(x=>x.id!==qcur.id&&nrm(x.broj)===nrm(broj))){S.textContent="Popis sa brojem "+broj+" već postoji.";return}
  const used=qcur.lines.filter(l=>l.art||String(l.kol??"").trim()!=="");
  if(!used.length){S.textContent="Dodaj bar jednu stavku.";return}
  const seen=new Set();
  for(const l of used){const a=magArt.find(x=>x.id===l.art);
    if(!a){S.textContent="Izaberi artikal u svakoj stavci.";return}
    if(a.poBoji&&!l.boja){S.textContent="Izaberi boju za „"+a.naziv+"“.";return}
    if(a.poDeb&&!(magNum(l.deb)>0)){S.textContent="Upiši "+magVar(a).naz.toLowerCase()+" za „"+a.naziv+"“.";return}
    const k=magKey(a.id,a.poBoji?l.boja:"",a.poDeb?magDeb(l.deb):"");if(seen.has(k)){S.textContent="„"+a.naziv+(l.boja?" · "+l.boja:"")+"“ je u popisu više puta.";return}seen.add(k);
    const t=String(l.kol??"").trim();if(t!==""&&(!isFinite(num(t))||magNum(t)<0)){S.textContent="Prebrojana količina za „"+a.naziv+"“ ne može biti negativna.";return}}
  {const warn=[],ts0=Date.parse(qcur.createdAt||"")||Date.now();
    for(const l of used){const t=String(l.kol??"").trim();if(t==="")continue;const a=magArt.find(x=>x.id===l.art),pre=qPre(l,qcur.datum,ts0,qcur.id),bro=magNum(t);
      if(pre>0&&Math.abs(bro-pre)>0.5*pre&&Math.abs(bro-pre)>=1)warn.push("„"+a.naziv+(l.boja?" "+l.boja:"")+"“: prebrojano "+magQty(bro)+", knjižno "+magQty(pre)+" "+a.jm)}
    if(warn.length&&!(await ask("Veliko odstupanje od knjižnog stanja (više od 50%): "+warn.slice(0,6).join("; ")+(warn.length>6?" i još "+(warn.length-6):"")+". Proveri brojanje. Sačuvati svejedno?")))return}
  const now=new Date().toISOString(),id=qcur.id||qId(),old=magPopisi.find(x=>x.id===id),createdAt=old?old.createdAt:now,ts=Date.parse(createdAt)||Date.now();
  qcur.createdAt=createdAt;
  const lines=used.map(l=>{const a=magArt.find(x=>x.id===l.art),has=String(l.kol??"").trim()!=="",bro=has?r3(magNum(l.kol)):null,
      pre=qPre(l,qcur.datum,ts,id);
    return{artikal:a.id,naziv:a.naziv,grupa:a.grupa,boja:a.poBoji?l.boja:"",deb:a.poDeb?magDeb(l.deb):"",jm:a.jm,pre,brojano:bro,razlika:bro==null?null:r3(bro-pre)}});
  const doc={broj,datum:qcur.datum,date:qcur.datum,year:+String(qcur.datum).slice(0,4),note:(qcur.note||"").trim(),lines,createdAt,updatedAt:now};
  S.textContent="Čuvam…";
  try{
    await db.collection("popisi").doc(id).set(doc);
    const keep=new Set();
    for(let i=0;i<lines.length;i++){const l=lines[i];if(l.brojano==null||Math.abs(l.razlika)<0.0005)continue;const kid=id+"_"+i;keep.add(kid);
      await db.collection("kretanja").doc(kid).set({artikal:l.artikal,boja:l.boja,deb:l.deb||"",datum:doc.datum,tip:"popis",kol:l.razlika,nap:"Popis "+broj,dok:broj,popisId:id,ts:ts+i})}
    for(const k of magKret.filter(k=>k.popisId===id&&!keep.has(k.id)))await db.collection("kretanja").doc(k.id).delete();
    qcur.id=id;qcur._new=false;qdirty=false;qBase=qSnap();$("ppDel").classList.remove("hide");
    const c=lines.filter(l=>l.brojano!=null).length;
    S.textContent="Sačuvano ✓ – popis je zabeležen"+(c?", stanje magacina ažurirano za "+keep.size+" stavki.":" (bez prebrojanih količina – stanje nije menjano).");
  }catch(e){S.textContent="Greška pri čuvanju: "+(e.message||e.code||"nepoznata")}
}
function popisInit(){
  new MutationObserver(()=>{const e=$("ppStatus"),t=e.textContent,bad=t&&!/^(Sačuvano|Čuvam|Excel sačuvan|PDF sačuvan|Pravim|Dodato|Nema novih)/.test(t);e.style.color=bad?"var(--rd,#c0392b)":"var(--mu)";e.style.fontWeight=bad?"700":"";if(bad)e.scrollIntoView({block:"nearest"})}).observe($("ppStatus"),{childList:true,characterData:true,subtree:true});
  $("ppq").oninput=$("ppfy").onchange=$("ppfm").onchange=renderPopisi;
  $("ppNew").onclick=()=>openPopis({_new:true,broj:qNextNo(today()),datum:today(),lines:[]});
  $("pptb").addEventListener("click",async e=>{
    const tr=e.target.closest("tr[data-id]");const p=tr&&magPopisi.find(x=>x.id===tr.dataset.id);if(!p)return;
    if(e.target.dataset.xls!==undefined){popisXls(p,qRowsDoc(p),$("ppempty"));return}
    if(e.target.dataset.delp!==undefined){
      if(!(await ask("Obrisati popis "+p.broj+"? Količine upisane tim popisom se uklanjaju iz stanja. Brisanje se ne može poništiti.","Obriši")))return;
      try{await popisDelete(p)}catch(x){$("ppempty").textContent="Brisanje nije uspelo."}return;
    }
    openPopis(p);
  });
  $("ppNo").oninput=()=>{qcur.broj=$("ppNo").value;qdirty=true;popisSheet()};
  $("ppDate").onchange=()=>{qcur.datum=$("ppDate").value;qdirty=true;renderPopisEd()};
  $("ppNote").oninput=()=>{qcur.note=$("ppNote").value;qdirty=true;popisSheet()};
  $("ppLines").addEventListener("input",e=>{const tr=e.target.closest("tr[data-i]"),f=e.target.dataset.f;if(!tr||(f!=="kol"&&f!=="deb"))return;
    const l=qcur.lines[+tr.dataset.i];l[f]=f==="deb"?magDeb(e.target.value):e.target.value;if(f==="deb")l.debMan=1;qdirty=true;qUpdRow(tr);popisSheet()});
  $("ppLines").addEventListener("change",e=>{const tr=e.target.closest("tr[data-i]"),f=e.target.dataset.f;if(!tr)return;const l=qcur.lines[+tr.dataset.i],a0=magArt.find(x=>x.id===l.art);qdirty=true;
    if(f==="art"){l.art=e.target.value;l.boja="";l.debMan=0;const a=magArt.find(x=>x.id===l.art);l.deb=a&&a.poDeb?magDefDeb(""):"";renderPopisEd()}
    else if(f==="boja"){l.boja=e.target.value;const a=magArt.find(x=>x.id===l.art);if(a&&a.poDeb&&magVar(a).jed==="mm"&&!l.debMan)l.deb=magDefDeb(l.boja);renderPopisEd()}});
  $("ppLines").addEventListener("click",e=>{const b=e.target.closest("[data-del]");if(!b)return;qcur.lines.splice(+b.dataset.del,1);if(!qcur.lines.length)qcur.lines=[qNewLine()];qdirty=true;renderPopisEd()});
  $("ppAdd").onclick=()=>{qcur.lines.push(qNewLine());qdirty=true;renderPopisEd()};
  $("ppAddAll").onclick=()=>{
    const g=$("ppGrp").value,have=new Set(qcur.lines.filter(l=>l.art).map(l=>magKey(l.art,l.boja,magDeb(l.deb))));let n=0;
    qcur.lines=qcur.lines.filter(l=>l.art||String(l.kol??"").trim()!=="");
    magGroupsAll().filter(x=>!g||x.k===g).forEach(gr=>magSorted().filter(a=>a.grupa===gr.k&&magTracked(a)).forEach(a=>{
      const vs=(a.poBoji||a.poDeb)?Object.values(magBy).filter(s=>s.a.id===a.id&&(s.boja||s.deb)):[];
      const add=(b,d)=>{const k=magKey(a.id,b,d);if(have.has(k))return;have.add(k);qcur.lines.push({art:a.id,boja:b,deb:d,debMan:d?1:0,kol:""});n++};
      if(vs.length)vs.sort((x,y)=>String(x.boja).localeCompare(String(y.boja),"sr-Latn")||(+x.deb||0)-(+y.deb||0)).forEach(s=>add(s.boja,s.deb));
      else if(!(a.poBoji||a.poDeb))add("","");
      else if(!qcur.lines.some(l=>l.art===a.id))qcur.lines.push({art:a.id,boja:"",deb:a.poDeb?magDefDeb(""):"",kol:""}),n++;
    }));
    if(!qcur.lines.length)qcur.lines=[qNewLine()];qdirty=true;renderPopisEd();$("ppStatus").textContent=n?"Dodato "+n+" stavki – upiši prebrojane količine.":"Nema novih artikala za dodavanje.";
  };
  $("ppSave").onclick=popisSave;
  $("ppDel").onclick=async()=>{
    {const lm=magLockMsg(qcur.datum,(magPopisi.find(x=>x.id===qcur.id)||{}).datum);if(lm){$("ppStatus").textContent=lm;return}}
    if(!(await ask("Obrisati popis "+qcur.broj+"? Količine upisane tim popisom se uklanjaju iz stanja. Brisanje se ne može poništiti.","Obriši")))return;
    try{await popisDelete(qcur);qdirty=false;magTabSet("p");goTab("m")}catch(e){$("ppStatus").textContent="Brisanje nije uspelo."}
  };
  $("ppBack").onclick=()=>{magTabSet("p");goTab("m")};
  $("ppPrint").onclick=()=>{popisSheet();printSheet(null,$("ppStatus"))};
  $("ppPdf").onclick=()=>{popisSheet();pdfOf("Popis_"+String(qcur.broj||"").replace(/[^\w.-]+/g,"-")+"_"+(qcur.datum||today())+".pdf",$("ppStatus"))};
  $("ppXls").onclick=()=>popisXls(qcur,qRows(),$("ppStatus"));
}
popisInit();
