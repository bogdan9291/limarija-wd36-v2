/* ---------- Magacin: artikli, dobavljači, prijem robe, stanje i vrednost zalihe ----------
   Stanje se NE čuva kao broj: izračunava se iz knjige kretanja (kolekcija "kretanja").
   Stanje se vodi po artiklu i (ako artikal ima „Vodi po bojama“) po boji. Boje su iste kao u Podešavanjima.
   Grupe artikala su grupe iz cenovnika (TIPOVI) plus grupe dodate u magacinu (SET.mgCustom).
   Vrednost izlaza = prosečna ponderisana cena u trenutku izlaza. */
let magArt=[],magKret=[],magDob=[],magSel="",magQ="",magG="",magTab="s",dcur=null;
const MAG_JM=["kg","m","m²","kom","pak"];
const MAG_T={ulaz:"Ulaz",izlaz:"Izlaz",popis:"Popis",skart:"Škart",korekcija:"Korekcija"};
const magNum=v=>{const n=num(v);return isFinite(n)?n:0};
const r3=n=>Math.round((+n||0)*1000)/1000;
const magQty=n=>(r3(n)).toLocaleString("sr-RS",{minimumFractionDigits:0,maximumFractionDigits:3});
const mR=n=>money(Math.round((+n||0)*100)/100);
const magGroups=()=>[...Object.entries(TIPOVI).map(([k,n])=>({k:"t:"+k,t:n})),...((SET&&Array.isArray(SET.mgCustom))?SET.mgCustom:[]).map(n=>({k:"m:"+n,t:n}))];
const magGName=k=>{const g=magGroups().find(x=>x.k===k);return g?g.t:(String(k||"").replace(/^[tm]:/,"")||"")};
const magJmFor=k=>{const u=k&&k.startsWith("t:")?(DEFU[k.slice(2)]||DEFU[kindOf(k.slice(2))]||"komad"):"komad";return u==="m²"?"m²":u==="metar"?"m":"kom"};
const magKey=(id,b)=>id+"|"+(b||"");
const magBoje=(extra)=>{const a=[...BOJE];(extra||[]).forEach(b=>{if(b&&!a.includes(b))a.push(b)});return a};

function magCalc(){
  const by={};
  const get=(a,b)=>{const k=magKey(a.id,b);return by[k]||(by[k]={a,boja:b||"",kol:0,vred:0,avg:0,rows:[]})};
  magArt.forEach(a=>{if(!a.poBoji)get(a,"")});
  const ks=magKret.slice().sort((x,y)=>String(x.datum).localeCompare(String(y.datum))||(x.ts||0)-(y.ts||0)||String(x.id).localeCompare(String(y.id)));
  for(const k of ks){
    const a=magArt.find(x=>x.id===k.artikal);if(!a)continue;
    const s=get(a,a.poBoji?k.boja:"");const q=magNum(k.kol);let v;
    if(q>=0)v=(k.tip==="ulaz"&&k.vred!=null&&k.vred!=="")?magNum(k.vred):q*s.avg;else v=q*s.avg;
    s.kol=r3(s.kol+q);s.vred+=v;
    if(s.kol>0.0005)s.avg=s.vred/s.kol;else if(Math.abs(s.kol)<=0.0005)s.vred=0;
    s.rows.push({k,q,v,kol:s.kol,vred:s.vred});
  }
  magArt.forEach(a=>{if(a.poBoji&&!Object.values(by).some(s=>s.a.id===a.id))get(a,"")}); // artikal bez ijednog unosa
  return by;
}
let magBy={};
function magStatus(t,bad){const e=$("magStatus");if(e){e.textContent=t||"";e.style.color=bad?"var(--rd,#c0392b)":"var(--mu)"}}
function magTabSet(t){magTab=t;["s","u","i","a","d"].forEach(k=>{$("magT_"+k).classList.toggle("hide",k!==t);const b=document.querySelector('#magTabs [data-mt="'+k+'"]');if(b)b.classList.toggle("on",k===t)})}
const magSorted=()=>magArt.slice().sort((a,b)=>String(a.naziv).localeCompare(String(b.naziv),"sr-Latn"));

function renderMag(){
  if(!$("mag"))return;magBy=magCalc();
  const states=Object.values(magBy).sort((x,y)=>String(x.a.naziv).localeCompare(String(y.a.naziv),"sr-Latn")||String(x.boja).localeCompare(String(y.boja),"sr-Latn"));
  const toks=fold(magQ).split(/\s+/).filter(Boolean);
  const L=states.filter(s=>(!magG||s.a.grupa===magG)&&(!toks.length||toks.every(t=>fold(s.a.naziv+" "+s.boja).includes(t))));
  const tot=states.reduce((t,s)=>t+s.vred,0),neg=states.filter(s=>s.kol<-0.0005),low=states.filter(s=>magNum(s.a.min)>0&&s.kol<magNum(s.a.min)&&s.kol>=-0.0005);
  const kpi=(l,v,c)=>`<div class="kpi"><span>${l}</span><b${c?` style="color:${c}"`:""}>${v}</b></div>`;
  $("magKpi").innerHTML=kpi("Vrednost zalihe",mR(tot)+" RSD")+kpi("Artikala",magArt.length)+kpi("Ispod minimuma",low.length,low.length?"var(--rd,#c0392b)":"")+kpi("Negativno stanje",neg.length,neg.length?"var(--rd,#c0392b)":"");
  const nm=s=>esc(s.a.naziv)+(s.boja?" · "+esc(s.boja):"");
  $("magWarn").innerHTML=neg.length?`<div class="msg" style="color:var(--rd,#c0392b)">⚠ Negativno stanje: ${neg.map(nm).join(", ")}. Proveri unose ili uradi popis.</div>`:"";
  $("magTb").innerHTML=L.map(s=>{const a=s.a,m=magNum(a.min),bad=s.kol<-0.0005,lw=m>0&&s.kol<m&&!bad,key=magKey(a.id,s.boja);
    return `<tr class="cl" data-mid="${esc(key)}"><td>${esc(a.naziv)}</td><td>${esc(s.boja)||(a.poBoji?'<span style="color:var(--mu)">—</span>':"")}</td><td>${esc(magGName(a.grupa))}</td><td class="n"${bad?' style="color:var(--rd,#c0392b);font-weight:700"':lw?' style="color:#b9770e;font-weight:700"':""}>${magQty(s.kol)} ${esc(a.jm)}</td><td class="n">${s.kol>0.0005?mR(s.avg):"—"}</td><td class="n">${mR(s.vred)}</td><td class="n">${m?magQty(m)+" "+esc(a.jm):""}</td></tr>`}).join("");
  $("magEmpty").textContent=magArt.length?(L.length?"":"Nema stavki za izabrani filter."):"Nema artikala. Dodaj prvi artikal u tabu „Artikli“.";
  const gs=magGroups(),gv=$("magG").value;
  $("magG").innerHTML=`<option value="">Sve grupe</option>`+gs.map(g=>`<option value="${esc(g.k)}">${esc(g.t)}</option>`).join("");$("magG").value=gs.some(g=>g.k===gv)?gv:"";
  const gv2=$("maGr").value;$("maGr").innerHTML=gs.map(g=>`<option value="${esc(g.k)}">${esc(g.t)}</option>`).join("");if(gs.some(g=>g.k===gv2))$("maGr").value=gv2;
  if(!$("maJm").dataset.set){$("maJm").dataset.set=1;$("maJm").value=magJmFor($("maGr").value)}
  $("maNGL").textContent=((SET&&SET.mgCustom)||[]).length?"Dodate grupe: "+SET.mgCustom.join(", "):"";
  const pv=$("mpArt").value;$("mpArt").innerHTML=`<option value="">— izaberi artikal —</option>`+magSorted().map(a=>`<option value="${esc(a.id)}">${esc(a.naziv)} (${esc(a.jm)})</option>`).join("");if(magArt.some(a=>a.id===pv))$("mpArt").value=pv;
  fillMpBoja();
  const dv=$("muDob").value;$("muDob").innerHTML=`<option value="">${magDob.length?"— izaberi dobavljača —":"— nema dobavljača: dodaj ga u tabu Dobavljači —"}</option>`+magDob.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),"sr-Latn")).map(d=>`<option value="${esc(d.id)}">${esc(d.name)}</option>`).join("");if(magDob.some(d=>d.id===dv))$("muDob").value=dv;
  renderMagRows();renderMagCard();renderMagArt();renderDob();
}
function fillMpBoja(){
  const a=magArt.find(x=>x.id===$("mpArt").value),e=$("mpBoja"),v=e.value;
  if(!a||!a.poBoji){e.innerHTML=`<option value="">—</option>`;e.disabled=true;return}
  e.disabled=false;const have=Object.values(magBy).filter(s=>s.a.id===a.id&&s.boja).map(s=>s.boja);
  e.innerHTML=`<option value="">— boja —</option>`+magBoje(have).map(b=>`<option>${esc(b)}</option>`).join("");if(v)e.value=v;
}

/* ---- prijem robe: više stavki sa jednog dokumenta dobavljača ---- */
let magUl=[];
const ulCell=(r,i)=>{const a=magArt.find(x=>x.id===r.art),q=magNum(r.kol),v=magNum(r.vred);
  return `<tr data-i="${i}"><td><select data-f="art"><option value="">— artikal —</option>${magSorted().map(x=>`<option value="${esc(x.id)}"${x.id===r.art?" selected":""}>${esc(x.naziv)}</option>`).join("")}</select></td>
  <td><select data-f="boja"${a&&a.poBoji?"":" disabled"}>${a&&a.poBoji?`<option value="">— boja —</option>`+magBoje([r.boja]).map(b=>`<option${b===r.boja?" selected":""}>${esc(b)}</option>`).join(""):`<option value="">—</option>`}</select></td>
  <td><input data-f="kol" inputmode="decimal" value="${esc(r.kol)}" style="width:110px" placeholder="količina"></td><td>${a?esc(a.jm):""}</td>
  <td><input data-f="vred" inputmode="decimal" value="${esc(r.vred)}" style="width:130px" placeholder="vrednost (RSD)"></td>
  <td class="n" data-up>${q>0&&v>0?mR(v/q)+" /"+(a?esc(a.jm):""):""}</td><td><button data-del="${i}" title="Ukloni red">✕</button></td></tr>`};
function renderMagRows(){if(!magUl.length)magUl=[{art:"",boja:"",kol:"",vred:""}];$("muRows").innerHTML=magUl.map(ulCell).join("")}

/* ---- artikli ---- */
function renderMagArt(){
  $("maTb").innerHTML=magSorted().map(a=>`<tr data-id="${esc(a.id)}"><td><input data-f="naziv" value="${esc(a.naziv)}" style="min-width:200px"></td><td>${esc(magGName(a.grupa))}</td><td>${esc(a.jm)}</td><td><input type="checkbox" data-f="poBoji" style="width:auto"${a.poBoji?" checked":""}></td><td><input data-f="min" inputmode="decimal" value="${a.min?esc(String(a.min).replace(".",",")):""}" style="width:90px" placeholder="—"></td><td><button data-adel="${esc(a.id)}" title="Obriši artikal">✕</button></td></tr>`).join("");
}
/* ---- dobavljači ---- */
function dFill(d){dcur=d;$("dbName").value=d.name||"";$("dbAddr").value=d.addr||"";$("dbPhone").value=d.phone||"";$("dbPib").value=d.pib||"";$("dbMail").value=d.email||"";$("dbNap").value=d.nap||"";$("dbDel").classList.toggle("hide",!d.id);$("dbStatus").textContent=""}
function renderDob(){
  const L=magDob.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),"sr-Latn"));
  $("dbTb").innerHTML=L.map(d=>`<tr class="cl" data-did="${esc(d.id)}"><td>${esc(d.name)}</td><td>${esc(d.addr||"")}</td><td>${esc(d.phone||"")}</td><td>${esc(d.pib||"")}</td><td>${esc(d.email||"")}</td></tr>`).join("");
  $("dbEmpty").textContent=L.length?"":"Nema dobavljača. Upiši podatke iznad i klikni „Sačuvaj dobavljača“.";
}
function renderMagCard(){
  const box=$("magCard"),s=magBy[magSel];
  if(!s){box.classList.add("hide");return}box.classList.remove("hide");
  const a=s.a;$("magCardT").textContent="Kartica artikla: "+a.naziv+(s.boja?" · "+s.boja:"");
  $("magCardS").innerHTML=`Stanje: <b>${magQty(s.kol)} ${esc(a.jm)}</b> · Prosečna cena: <b>${s.kol>0.0005?mR(s.avg):"—"}</b> · Vrednost: <b>${mR(s.vred)} RSD</b>`;
  $("magCardTb").innerHTML=s.rows.slice().reverse().map(r=>{const k=r.k;return `<tr><td>${fmtDate(k.datum)}</td><td>${MAG_T[k.tip]||esc(k.tip)}</td><td>${esc([k.dobavljac,k.dok,k.nap].filter(Boolean).join(" · "))}</td><td class="n" style="color:${r.q<0?"var(--rd,#c0392b)":"inherit"}">${r.q>0?"+":""}${magQty(r.q)}</td><td class="n">${mR(r.v)}</td><td class="n">${magQty(r.kol)}</td><td class="n">${mR(r.vred)}</td><td><button data-kdel="${esc(k.id)}" title="Obriši unos">✕</button></td></tr>`}).join("");
}

function magInit(){
  $("magTabs").addEventListener("click",e=>{const b=e.target.closest("button[data-mt]");if(b){magTabSet(b.dataset.mt);magStatus("")}});
  /* prijem */
  $("muRows").addEventListener("input",e=>{const tr=e.target.closest("tr[data-i]"),f=e.target.dataset.f;if(!tr||(f!=="kol"&&f!=="vred"))return;const r=magUl[+tr.dataset.i];r[f]=e.target.value;
    const a=magArt.find(x=>x.id===r.art),q=magNum(r.kol),v=magNum(r.vred);tr.querySelector("[data-up]").textContent=q>0&&v>0?mR(v/q)+" /"+(a?a.jm:""):""});
  $("muRows").addEventListener("change",e=>{const tr=e.target.closest("tr[data-i]"),f=e.target.dataset.f;if(!tr)return;const r=magUl[+tr.dataset.i];
    if(f==="art"){r.art=e.target.value;r.boja="";renderMagRows()}else if(f==="boja")r.boja=e.target.value});
  $("muRows").addEventListener("click",e=>{const b=e.target.closest("[data-del]");if(!b)return;magUl.splice(+b.dataset.del,1);renderMagRows()});
  $("muAdd").onclick=()=>{magUl.push({art:"",boja:"",kol:"",vred:""});renderMagRows()};
  $("muSave").onclick=async()=>{
    const dat=$("muDat").value||today(),dobId=$("muDob").value,dob=magDob.find(d=>d.id===dobId),dok=$("muDok").value.trim();
    const rows=magUl.filter(r=>r.art||r.kol||r.vred);
    if(!dob){magStatus("Izaberi dobavljača iz liste (nove dodaj u tabu Dobavljači).",1);return}
    if(!rows.length){magStatus("Dodaj bar jednu stavku.",1);return}
    for(const r of rows){const a=magArt.find(x=>x.id===r.art);
      if(!a){magStatus("Izaberi artikal u svakom redu.",1);return}
      if(a.poBoji&&!r.boja){magStatus("Izaberi boju za „"+a.naziv+"“.",1);return}
      if(!(magNum(r.kol)>0)){magStatus("Količina mora biti veća od nule.",1);return}
      if(r.vred===""||magNum(r.vred)<0){magStatus("Upiši vrednost sa otpremnice/fakture (RSD, bez PDV) – može 0 ako je roba bez naplate.",1);return}}
    try{
      const ts=Date.now();let i=0;
      for(const r of rows){const a=magArt.find(x=>x.id===r.art);await db.collection("kretanja").doc().set({artikal:r.art,boja:a.poBoji?r.boja:"",datum:dat,tip:"ulaz",kol:r3(magNum(r.kol)),vred:Math.round(magNum(r.vred)*100)/100,dobavljacId:dob.id,dobavljac:dob.name,dok,nap:"",ts:ts+(i++)})}
      magUl=[];$("muDok").value="";renderMagRows();magStatus("Primljeno na stanje ✓ ("+rows.length+" "+(rows.length===1?"stavka":"stavki")+")");
    }catch(e){magStatus("Greška pri čuvanju: "+(e.message||e.code||"nepoznata"),1)}
  };
  /* izlaz / škart / popis / korekcija */
  $("mpArt").onchange=()=>fillMpBoja();
  $("mpSave").onclick=async()=>{
    const id=$("mpArt").value,tip=$("mpTip").value,q=magNum($("mpKol").value),nap=$("mpNap").value.trim(),a=magArt.find(x=>x.id===id);
    if(!a){magStatus("Izaberi artikal.",1);return}
    const boja=a.poBoji?$("mpBoja").value:"";if(a.poBoji&&!boja){magStatus("Izaberi boju.",1);return}
    if($("mpKol").value.trim()===""||(tip!=="popis"&&!(q>0))){magStatus(tip==="popis"?"Upiši prebrojanu količinu.":"Količina mora biti veća od nule.",1);return}
    const s=magBy[magKey(id,boja)]||{kol:0};let kol;
    if(tip==="popis")kol=r3(q-s.kol);else if(tip==="korekcija")kol=r3(q);else kol=-r3(q);
    if(tip==="popis"&&Math.abs(kol)<0.0005){magStatus("Stanje se već poklapa sa popisom – nema promene.");return}
    try{await db.collection("kretanja").doc().set({artikal:id,boja,datum:$("mpDat").value||today(),tip,kol,nap,ts:Date.now()});
      $("mpKol").value="";$("mpNap").value="";
      const ns=r3(s.kol+kol);magStatus("Sačuvano ✓"+(ns<-0.0005?" – pažnja: stanje je sada negativno ("+magQty(ns)+" "+a.jm+").":""),ns<-0.0005)
    }catch(e){magStatus("Greška pri čuvanju: "+(e.message||e.code||"nepoznata"),1)}
  };
  $("mpTip").onchange=()=>{const t=$("mpTip").value;$("mpKolL").textContent=t==="popis"?"Prebrojano stanje":t==="korekcija"?"Količina (+ dodaje, − oduzima)":"Količina"};
  /* stanje */
  $("magQ").oninput=()=>{magQ=$("magQ").value;renderMag()};
  $("magG").onchange=()=>{magG=$("magG").value;renderMag()};
  $("magTb").addEventListener("click",e=>{const tr=e.target.closest("tr[data-mid]");if(!tr)return;magSel=tr.dataset.mid;renderMagCard();$("magCard").scrollIntoView({behavior:"smooth",block:"start"})});
  $("magCard").addEventListener("click",async e=>{
    const b=e.target.closest("[data-kdel]");if(!b)return;
    if(!(await ask("Obrisati ovaj unos iz knjige kretanja? Stanje i vrednost se preračunavaju.")))return;
    try{await db.collection("kretanja").doc(b.dataset.kdel).delete();magStatus("Unos obrisan.")}catch(x){magStatus("Brisanje nije uspelo.",1)}
  });
  $("magCardClose").onclick=()=>{magSel="";renderMagCard()};
  /* artikli */
  $("maGr").onchange=()=>{$("maJm").value=magJmFor($("maGr").value)};
  $("maAdd").onclick=async()=>{
    const naziv=$("maNaz").value.trim();if(!naziv){magStatus("Upiši naziv artikla.",1);return}
    const grupa=$("maGr").value,jm=$("maJm").value;if(!grupa){magStatus("Izaberi grupu.",1);return}
    if(magArt.some(a=>nrm(a.naziv)===nrm(naziv)&&a.grupa===grupa&&a.jm===jm)){magStatus("Artikal sa tim nazivom, grupom i jedinicom već postoji.",1);return}
    try{await db.collection("artikli").doc().set({naziv,grupa,jm,poBoji:$("maBoj").checked,min:magNum($("maMin").value)});$("maNaz").value="";$("maMin").value="";magStatus("Artikal dodat ✓")}
    catch(e){magStatus("Greška pri čuvanju: "+(e.message||e.code||"nepoznata"),1)}
  };
  $("maNGAdd").onclick=async()=>{
    const n=$("maNG").value.trim();if(!n)return;
    if(magGroups().some(g=>nrm(g.t)===nrm(n))){magStatus("Grupa sa tim imenom već postoji.",1);return}
    try{await saveSet({mgCustom:[...(((SET&&SET.mgCustom)||[])),n]});$("maNG").value="";magStatus("Grupa dodata ✓")}catch(e){magStatus("Greška pri čuvanju grupe.",1)}
  };
  $("maTb").addEventListener("change",async e=>{
    const tr=e.target.closest("tr[data-id]"),f=e.target.dataset.f;if(!tr||!f)return;const a=magArt.find(x=>x.id===tr.dataset.id);if(!a)return;
    const d={naziv:a.naziv,grupa:a.grupa,jm:a.jm,poBoji:!!a.poBoji,min:magNum(a.min)};
    if(f==="min")d.min=magNum(e.target.value);else if(f==="naziv"){if(!e.target.value.trim()){renderMag();return}d.naziv=e.target.value.trim()}
    else if(f==="poBoji"){if(magKret.some(k=>k.artikal===a.id)){e.target.checked=!!a.poBoji;magStatus("Artikal već ima unose pa se način vođenja po bojama ne može menjati.",1);return}d.poBoji=e.target.checked}
    try{await db.collection("artikli").doc(a.id).set(d);magStatus("Sačuvano ✓")}catch(x){magStatus("Greška pri čuvanju.",1)}
  });
  $("maTb").addEventListener("click",async e=>{
    const b=e.target.closest("[data-adel]");if(!b)return;const a=magArt.find(x=>x.id===b.dataset.adel);if(!a)return;
    if(magKret.some(k=>k.artikal===a.id)){magStatus("Artikal ima unete promene pa se ne može obrisati. Po potrebi ga ostavi sa stanjem 0.",1);return}
    if(!(await ask("Obrisati artikal „"+a.naziv+"“?")))return;
    try{await db.collection("artikli").doc(a.id).delete();magStatus("Artikal obrisan.")}catch(x){magStatus("Brisanje nije uspelo.",1)}
  });
  /* dobavljači */
  $("dbTb").addEventListener("click",e=>{const tr=e.target.closest("tr[data-did]");if(!tr)return;const d=magDob.find(x=>x.id===tr.dataset.did);if(d)dFill(d)});
  $("dbNew").onclick=()=>dFill({});
  $("dbSave").onclick=async()=>{
    const S=$("dbStatus"),name=$("dbName").value.trim();if(!name){S.textContent="Unesi naziv dobavljača.";return}
    const d={name,addr:$("dbAddr").value.trim(),phone:$("dbPhone").value.trim(),pib:$("dbPib").value.trim(),email:$("dbMail").value.trim(),nap:$("dbNap").value.trim()};
    if(magDob.some(x=>nrm(x.name)===nrm(name)&&x.id!==(dcur&&dcur.id))){S.textContent="Dobavljač sa tim nazivom već postoji.";return}
    try{const ref=dcur&&dcur.id?db.collection("dobavljaci").doc(dcur.id):db.collection("dobavljaci").doc();await ref.set(d);dFill({});S.textContent="Sačuvano ✓"}
    catch(e){S.textContent="Greška pri čuvanju: "+(e.message||e.code||"nepoznata")}
  };
  $("dbDel").onclick=async()=>{
    if(!dcur||!dcur.id)return;
    if(!(await ask("Obrisati dobavljača „"+dcur.name+"“ iz adresara? Prethodni prijemi zadržavaju njegov naziv.")))return;
    try{await db.collection("dobavljaci").doc(dcur.id).delete();dFill({})}catch(e){$("dbStatus").textContent="Brisanje nije uspelo."}
  };
  /* početne vrednosti */
  $("muDat").value=$("mpDat").value=today();
  $("maJm").innerHTML=MAG_JM.map(j=>`<option>${j}</option>`).join("");
  $("mpTip").innerHTML=`<option value="izlaz">Izlaz (utrošak)</option><option value="skart">Škart / lom</option><option value="popis">Popis (stvarno stanje)</option><option value="korekcija">Korekcija (+/−)</option>`;
  dFill({});
}
magInit();
