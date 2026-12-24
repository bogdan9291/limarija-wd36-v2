/* ---------- Prijemnice: ulaz robe u magacin (dokument kao otpremnica) ----------
   Svaka prijemnica je zaseban dokument u kolekciji "prijemnice". Broj dokumenta je broj sa dokumenta dobavljača.
   Pri čuvanju se u knjigu kretanja ("kretanja") upisuje po jedan ulaz za svaku stavku (prijemnicaId + redni broj). */
let mcur=null,mdirty=false,mBase="";
const mSnap=()=>mcur?JSON.stringify([mcur.dobavljacId||"",String(mcur.broj||"").trim(),mcur.datum||"",String(mcur.note||"").trim(),(mcur.lines||[]).map(l=>[l.art||"",l.boja||"",magDeb(l.deb),String(l.kol??"").trim(),String(l.cena??"").trim()]).filter(x=>x.some(Boolean))]):"";
const mIsDirty=()=>!!mcur&&mdirty&&mSnap()!==mBase;
const prId=()=>"p"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const prAmt=l=>Math.round(magNum(l.kol)*magNum(l.cena)*100)/100;
const prTotal=()=>mcur.lines.reduce((t,l)=>t+prAmt(l),0);

function prDocTotal(p){return (p.lines||[]).reduce((t,l)=>t+(+l.iznos||0),0)}
function renderPrij(){
  if(!$("prtb"))return;
  const q=fold($("prq").value),fil=fillYM($("prfy"),$("prfm"),magPrij);
  const r=magPrij.filter(p=>fil(p)&&(!q||q.split(/\s+/).filter(Boolean).every(t=>fold([p.broj,p.dobavljac,(p.lines||[]).map(l=>l.naziv+" "+l.boja+" "+debTxt(l.deb)).join(" ")].join(" ")).includes(t))))
    .sort((a,b)=>String(b.datum).localeCompare(String(a.datum))||String(b.createdAt).localeCompare(String(a.createdAt)));
  $("prtb").innerHTML=r.map(p=>`<tr class="cl" data-id="${esc(p.id)}"><td>${esc(p.broj)}</td><td>${fmtDate(p.datum)}</td><td>${esc(p.dobavljac)}</td><td class="n">${(p.lines||[]).length}</td><td class="n">${mR(prDocTotal(p))}</td><td><button class="d" data-delp title="Obriši prijemnicu">✕</button></td></tr>`).join("");
  $("prempty").textContent=r.length?"":(magPrij.length?"Nema prijemnica za izabranu pretragu.":"Nema prijemnica. Klikni „+ Nova prijemnica“ i unesi podatke sa dokumenta dobavljača.");
  $("prcnt").textContent=r.length+" prijemnica";
}
function openPrij(p){
  mcur=JSON.parse(JSON.stringify(p));mdirty=false;cur=null;dirty=false;pcur=null;pdirty=false;ocur=null;odirty=false;
  if(!mcur.lines||!mcur.lines.length)mcur.lines=[];
  mcur.lines=mcur.lines.map(l=>l.art!==undefined?l:{art:l.artikal,boja:l.boja||"",deb:l.deb||"",debMan:l.deb?1:0,kol:l.kolicina,cena:l.cena});
  if(!mcur.lines.length)mcur.lines=[{art:"",boja:"",deb:"",kol:"",cena:""}];
  $("mview").appendChild($("sheetbox"));
  $("mrNo").value=mcur.broj||"";$("mrDate").value=mcur.datum||today();$("mrNote").value=mcur.note||"";
  $("mrDob").innerHTML=`<option value="">${magDob.length?"— izaberi dobavljača —":"— nema dobavljača: dodaj ga u Magacin › Dobavljači —"}</option>`+magDob.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),"sr-Latn")).map(d=>`<option value="${esc(d.id)}">${esc(d.name)}</option>`).join("");
  $("mrDob").value=mcur.dobavljacId||"";if($("mrDob").value!==(mcur.dobavljacId||""))$("mrDob").value="";
  $("mrDel").classList.toggle("hide",!!mcur._new);$("mrStatus").textContent="";
  {const gs=magGroupsAll().filter(g=>magArt.some(a=>a.grupa===g.k&&magTracked(a)));
   $("mrGrp").innerHTML=`<option value="">— izaberi grupu —</option>`+gs.map(g=>`<option value="${esc(g.k)}">${esc(g.t)}</option>`).join("")}
  show("mv");renderPrijEd();mBase=mSnap();window.scrollTo(0,0);
}
function prLine(l,i){
  const a=magArt.find(x=>x.id===l.art),amt=prAmt(l);
  return `<tr data-i="${i}"><td><select data-f="art"><option value=""></option>${magGroupsAll().map(g=>{const L=magSorted().filter(x=>x.grupa===g.k&&(magTracked(x)||x.id===l.art));return L.length?`<optgroup label="${esc(g.t)}">${L.map(x=>`<option value="${esc(x.id)}"${x.id===l.art?" selected":""}>${esc(x.naziv)}</option>`).join("")}</optgroup>`:""}).join("")}</select></td>
  <td><select data-f="boja"${a&&a.poBoji?"":" disabled"}>${a&&a.poBoji?`<option value="">— boja —</option>`+magBoje([l.boja]).map(b=>`<option${b===l.boja?" selected":""}>${esc(b)}</option>`).join(""):`<option value="">—</option>`}</select></td>
  <td style="white-space:nowrap">${magDebSelHtml(l.deb,!magDebOn(a))} <span style="font-size:12px;color:var(--mu)">${a&&a.poDeb?magVar(a).jed:""}</span></td>
  <td>${a?esc(a.jm):""}</td>
  <td><input data-f="kol" inputmode="decimal" value="${esc(l.kol??"")}" style="width:100px"></td>
  <td><input data-f="cena" inputmode="decimal" value="${esc(l.cena??"")}" style="width:110px"></td>
  <td class="n" data-am>${amt?mR(amt):""}</td><td><button data-del="${i}" title="Ukloni stavku">✕</button></td></tr>`;
}
function renderPrijEd(){
  const d=magDob.find(x=>x.id===$("mrDob").value);
  $("mrDobInfo").innerHTML=d?[d.addr,d.phone&&"Tel: "+d.phone,d.pib&&"PIB: "+d.pib].filter(Boolean).map(esc).join(" · "):"";
  $("mrLines").innerHTML=mcur.lines.map(prLine).join("");
  prSheet();
}
function prSheet(){
  const d=magDob.find(x=>x.id===mcur.dobavljacId)||{name:mcur.dobavljac||"",addr:mcur.addr,phone:mcur.phone,pib:mcur.pib};
  const vis=mcur.lines.filter(l=>l.art&&magNum(l.kol)>0).map(l=>{const a=magArt.find(x=>x.id===l.art)||{naziv:"?",jm:""};return{naziv:a.naziv,boja:a.poBoji?l.boja:"",deb:a.poDeb?magDeb(l.deb):"",dtxt:a.poDeb?magVTxt(a,magDeb(l.deb)):"",jm:a.jm,kol:magNum(l.kol),cena:magNum(l.cena),am:prAmt(l)}});
  const fit=t=>{const n=String(t).replace(/<[^>]*>/g,"").length;return `<td style="white-space:nowrap;text-align:center;${n>15?"font-size:11px":n>12?"font-size:12px":""}">${t}</td>`};
  const rows=vis.map((l,i)=>`<tr><td>${i+1}.</td><td>${esc([l.naziv,l.boja,l.dtxt].filter(Boolean).join(" · "))}</td><td>${esc(l.jm)}</td>${fit(magQty(l.kol))}${fit(mR(l.cena))}${fit(mR(l.am))}</tr>`).join("");
  const tot=vis.length?`<tr><td colspan="5" style="text-align:right"><b>Ukupno (bez PDV):</b></td>${fit("<b>"+mR(vis.reduce((t,l)=>t+l.am,0))+"</b>")}</tr>`:"";
  const CG='<colgroup><col style="width:44px"><col><col style="width:7%"><col style="width:14%"><col style="width:18%"><col style="width:20%"></colgroup>';
  const sg='style="width:42%;border-top:1px solid #444;padding-top:4px;text-align:center;font-size:13px"';
  $("sheet").innerHTML=wf(`${fHdr(true)}<div class="bd">
  <div class="hd"><div style="flex:2"><span>Prijemnica – ulaz u magacin</span><b class="no">${esc(mcur.broj||"")}</b><span style="margin-top:10px">Datum</span><b>${fmtDate(mcur.datum)}</b></div><div style="flex:3"><span>Dobavljač</span><b>${esc(d.name||"")}</b>${custLine(d.addr,d.phone,d.pib)}</div></div>
  <div class="sg"><table>${CG}<thead><tr><th>#</th><th>Artikal</th><th>Jed.</th><th>Količina</th><th>Cena bez PDV</th><th>Iznos</th></tr></thead><tbody>${rows}${tot}</tbody></table></div>
  ${mcur.note?`<div class="nt">${esc(mcur.note)}</div>`:""}
  <div class="sigblock" style="display:flex;justify-content:space-between;margin-top:56px"><div ${sg}>${tx("potPred","Robu predao")}</div><div ${sg}>${tx("potPrimP","Robu primio")}</div></div></div>`);
}

function prInit(){
  new MutationObserver(()=>{const e=$("mrStatus"),t=e.textContent;e.style.color=t&&!/^Sačuvano/.test(t)?"var(--rd,#c0392b)":"var(--mu)";e.style.fontWeight=t&&!/^Sačuvano/.test(t)?"700":"";if(t&&!/^Sačuvano/.test(t))e.scrollIntoView({block:"nearest"})}).observe($("mrStatus"),{childList:true,characterData:true,subtree:true});
  $("prq").oninput=$("prfy").onchange=$("prfm").onchange=renderPrij;
  $("prNew").onclick=()=>openPrij({_new:true,datum:today(),lines:[]});
  $("prtb").addEventListener("click",async e=>{
    const tr=e.target.closest("tr[data-id]");const p=tr&&magPrij.find(x=>x.id===tr.dataset.id);if(!p)return;
    if(e.target.dataset.delp!==undefined){
      if(!(await ask("Obrisati prijemnicu "+p.broj+" ("+p.dobavljac+")? Količine se skidaju sa stanja. Brisanje se ne može poništiti.","Obriši")))return;
      try{await prDelete(p)}catch(x){$("prempty").textContent="Brisanje nije uspelo."}return;
    }
    openPrij(p);
  });
  $("mrDob").onchange=()=>{mcur.dobavljacId=$("mrDob").value;mdirty=true;renderPrijEd()};
  $("mrNo").oninput=()=>{mcur.broj=$("mrNo").value;mdirty=true;prSheet()};
  $("mrDate").onchange=()=>{mcur.datum=$("mrDate").value;mdirty=true;prSheet()};
  $("mrNote").oninput=()=>{mcur.note=$("mrNote").value;mdirty=true;prSheet()};
  $("mrLines").addEventListener("input",e=>{const tr=e.target.closest("tr[data-i]"),f=e.target.dataset.f;if(!tr||(f!=="kol"&&f!=="cena"&&f!=="deb"))return;
    const l=mcur.lines[+tr.dataset.i];l[f]=f==="deb"?magDeb(e.target.value):e.target.value;if(f==="deb")l.debMan=1;mdirty=true;const a=prAmt(l);tr.querySelector("[data-am]").textContent=a?mR(a):"";prSheet()});
  $("mrLines").addEventListener("change",e=>{const tr=e.target.closest("tr[data-i]"),f=e.target.dataset.f;if(!tr)return;const l=mcur.lines[+tr.dataset.i];mdirty=true;
    if(f==="art"){l.art=e.target.value;l.boja="";l.debMan=0;const a=magArt.find(x=>x.id===l.art);l.deb=a&&a.poDeb?magDefDeb(""):"";renderPrijEd()}
    else if(f==="deb"){const a0=magArt.find(x=>x.id===l.art);if(a0&&!a0.poDeb){
      if(!l.deb){renderPrijEd();return}
      (async()=>{const ok=await ask("Artikal „"+a0.naziv+"“ se do sada nije vodio po debljini. Uključiti vođenje po debljini (mm)? Postojeće stanje bez debljine ostaje pod „—“.");
        if(!ok){l.deb="";renderPrijEd();return}
        try{const {id:_i,...d}=a0;await db.collection("artikli").doc(a0.id).set({...d,poDeb:true,varJed:"mm"});a0.poDeb=true;a0.varJed="mm"}catch(x){l.deb=""}
        renderPrijEd()})()}}
    else if(f==="boja"){l.boja=e.target.value;const a=magArt.find(x=>x.id===l.art);if(a&&a.poDeb&&magVar(a).jed==="mm"&&!l.debMan){l.deb=magDefDeb(l.boja);renderPrijEd()}else prSheet()}});
  $("mrLines").addEventListener("click",e=>{const b=e.target.closest("[data-del]");if(!b)return;mcur.lines.splice(+b.dataset.del,1);if(!mcur.lines.length)mcur.lines=[{art:"",boja:"",deb:"",kol:"",cena:""}];mdirty=true;renderPrijEd()});
  $("mrAddGrp").onclick=()=>{
    const g=$("mrGrp").value,S=$("mrStatus");if(!g){S.textContent="Izaberi grupu artikala.";return}
    const have=new Set(mcur.lines.filter(l=>l.art).map(l=>magKey(l.art,l.boja,magDeb(l.deb))));let n=0;
    mcur.lines=mcur.lines.filter(l=>l.art||String(l.kol??"").trim()!==""||String(l.cena??"").trim()!=="");
    magSorted().filter(a=>a.grupa===g&&magTracked(a)).forEach(a=>{
      const add=(b,d)=>{const k=magKey(a.id,b,d);if(have.has(k))return;have.add(k);mcur.lines.push({art:a.id,boja:b,deb:d,debMan:d?1:0,kol:"",cena:"",grp:1});n++};
      const vs=(a.poBoji||a.poDeb)?Object.values(magBy).filter(s=>s.a.id===a.id&&(s.boja||s.deb)):[];
      if(vs.length)vs.sort((x,y)=>String(x.boja).localeCompare(String(y.boja),"sr-Latn")||(+x.deb||0)-(+y.deb||0)).forEach(s=>add(s.boja,s.deb));
      else if(!(a.poBoji||a.poDeb))add("","");
      else if(!mcur.lines.some(l=>l.art===a.id))mcur.lines.push({art:a.id,boja:"",deb:a.poDeb?magDefDeb(""):"",kol:"",cena:"",grp:1}),n++;
    });
    if(!mcur.lines.length)mcur.lines=[{art:"",boja:"",deb:"",kol:"",cena:""}];mdirty=true;renderPrijEd();
    S.textContent=n?"Dodato "+n+" stavki – upiši količine i cene. Stavke bez količine se ne čuvaju.":"Nema novih artikala za dodavanje."};
  $("mrAdd").onclick=()=>{mcur.lines.push({art:"",boja:"",deb:"",kol:"",cena:""});mdirty=true;renderPrijEd()};
  $("mrSave").onclick=prSave;
  $("mrDel").onclick=async()=>{
    {const lm=magLockMsg(mcur.datum,(magPrij.find(x=>x.id===mcur.id)||{}).datum);if(lm){$("mrStatus").textContent=lm;return}}
    if(!(await ask("Obrisati prijemnicu "+mcur.broj+" ("+mcur.dobavljac+")? Količine se skidaju sa stanja. Brisanje se ne može poništiti.","Obriši")))return;
    try{await prDelete(mcur);mdirty=false;magTabSet("u");goTab("m")}catch(e){$("mrStatus").textContent="Brisanje nije uspelo."}
  };
  $("mrBack").onclick=()=>{magTabSet("u");goTab("m")};
  const nm=()=>"Prijemnica_"+String(mcur.broj||"").replace(/[^\w.-]+/g,"_")+"_"+String(mcur.dobavljac||(magDob.find(x=>x.id===mcur.dobavljacId)||{}).name||"").trim().replace(/\s+/g,"_")+".pdf";
  $("mrPrint").onclick=()=>printSheet(null,$("mrStatus"));
  $("mrPdf").onclick=()=>pdfOf(nm(),$("mrStatus"));
}
async function prDelete(p){
  for(const k of magKret.filter(k=>k.prijemnicaId===p.id))await db.collection("kretanja").doc(k.id).delete();
  await db.collection("prijemnice").doc(p.id).delete();
}
async function prSave(){
  const S=$("mrStatus");if(!db)return;
  const dob=magDob.find(x=>x.id===mcur.dobavljacId),broj=String(mcur.broj||"").trim();
  if(!dob){S.textContent="Izaberi dobavljača iz liste (nove dodaj u Magacin › Dobavljači).";return}
  if(!broj){S.textContent="Unesi broj dokumenta dobavljača.";return}
  if(!mcur.datum){S.textContent="Unesi datum.";return}
  {const lm=magLockMsg(mcur.datum,(magPrij.find(x=>x.id===mcur.id)||{}).datum);if(lm){S.textContent=lm;return}}
  if(magPrij.some(x=>x.id!==mcur.id&&x.dobavljacId===dob.id&&nrm(x.broj)===nrm(broj))){S.textContent="Prijemnica sa brojem "+broj+" od dobavljača „"+dob.name+"“ već postoji.";return}
  const used=mcur.lines.filter(l=>(l.art||l.kol||l.cena)&&!(l.grp&&!String(l.kol??"").trim()&&!String(l.cena??"").trim()));
  if(!used.length){S.textContent="Dodaj bar jednu stavku.";return}
  for(const l of used){const a=magArt.find(x=>x.id===l.art);
    if(!a){S.textContent="Izaberi artikal u svakoj stavci.";return}
    if(a.poBoji&&!l.boja){S.textContent="Izaberi boju za „"+a.naziv+"“.";return}
    if(a.poDeb&&!(magNum(l.deb)>0)){S.textContent="Upiši "+magVar(a).naz.toLowerCase()+" za „"+a.naziv+"“.";return}
    if(!(magNum(l.kol)>0)){S.textContent="Količina mora biti veća od nule.";return}
    if(l.cena===""||l.cena==null||magNum(l.cena)<0){S.textContent="Upiši cenu za „"+a.naziv+"“ (bez PDV; može 0 ako je roba bez naplate).";return}}
  const now=new Date().toISOString(),id=mcur.id||prId(),old=magPrij.find(x=>x.id===id);
  const lines=used.map(l=>{const a=magArt.find(x=>x.id===l.art),kol=r3(magNum(l.kol)),cena=Math.round(magNum(l.cena)*10000)/10000;
    return{artikal:a.id,naziv:a.naziv,grupa:a.grupa,boja:a.poBoji?l.boja:"",deb:a.poDeb?magDeb(l.deb):"",jm:a.jm,kolicina:kol,cena,iznos:Math.round(kol*cena*100)/100}});
  const doc={dobavljacId:dob.id,dobavljac:dob.name,addr:dob.addr||"",phone:dob.phone||"",pib:dob.pib||"",broj,datum:mcur.datum,year:+String(mcur.datum).slice(0,4),note:(mcur.note||"").trim(),lines,createdAt:old?old.createdAt:now,updatedAt:now};
  try{
    await db.collection("prijemnice").doc(id).set(doc);
    const base=Date.parse(doc.createdAt)||Date.now(),keep=new Set();
    for(let i=0;i<lines.length;i++){const l=lines[i],kid=id+"_"+i;keep.add(kid);
      await db.collection("kretanja").doc(kid).set({artikal:l.artikal,boja:l.boja,deb:l.deb||"",datum:doc.datum,tip:"ulaz",kol:l.kolicina,vred:l.iznos,dobavljacId:dob.id,dobavljac:dob.name,dok:broj,nap:"",prijemnicaId:id,ts:base+i})}
    for(const k of magKret.filter(k=>k.prijemnicaId===id&&!keep.has(k.id)))await db.collection("kretanja").doc(k.id).delete();
    mcur.id=id;mcur._new=false;mdirty=false;mBase=mSnap();mcur.dobavljac=dob.name;$("mrDel").classList.remove("hide");S.textContent="Sačuvano ✓ – stanje magacina je ažurirano.";
  }catch(e){S.textContent="Greška pri čuvanju: "+(e.message||e.code||"nepoznata")}
}
prInit();
