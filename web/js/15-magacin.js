/* ---------- Magacin: artikli, prijem robe, stanje i vrednost zalihe ----------
   Stanje se NE čuva kao broj: izračunava se iz knjige kretanja (kolekcija "kretanja").
   Artikli su u kolekciji "artikli". Vrednost izlaza = prosečna ponderisana cena u trenutku izlaza. */
let magArt=[],magKret=[],magSel="",magQ="",magG="";
const MAG_G={lim_rolna:{t:"Lim u rolni",jm:"kg"},lim_traka:{t:"Slit traka / lim sa folijom",jm:"m"},roba:{t:"Gotova roba",jm:"kom"},pribor:{t:"Šrafovi i pribor",jm:"kom"}};
const MAG_JM=["kg","m","m²","kom","pak"];
const MAG_T={ulaz:"Ulaz",izlaz:"Izlaz",popis:"Popis",skart:"Škart",korekcija:"Korekcija"};
const magNum=v=>{const n=num(v);return isFinite(n)?n:0};
const r3=n=>Math.round((+n||0)*1000)/1000;
const magQty=n=>(r3(n)).toLocaleString("sr-RS",{minimumFractionDigits:0,maximumFractionDigits:3});

/* računa stanje, vrednost i prosečnu cenu po artiklu; redosled: datum pa vreme unosa */
function magCalc(){
  const by={};magArt.forEach(a=>by[a.id]={a,kol:0,vred:0,avg:0,n:0,rows:[]});
  const ks=magKret.slice().sort((x,y)=>String(x.datum).localeCompare(String(y.datum))||(x.ts||0)-(y.ts||0)||String(x.id).localeCompare(String(y.id)));
  for(const k of ks){
    const s=by[k.artikal];if(!s)continue;const q=magNum(k.kol);let v;
    if(q>=0){v=k.tip==="ulaz"&&k.vred!=null&&k.vred!==""?magNum(k.vred):q*s.avg;}
    else{v=q*s.avg} // izlaz po prosečnoj ceni (v je negativno)
    s.kol=r3(s.kol+q);s.vred=s.vred+v;
    if(s.kol>0.0005)s.avg=s.vred/s.kol;else if(Math.abs(s.kol)<=0.0005)s.vred=0; // kad stanje padne na 0, vrednost je 0; prosečna cena ostaje poslednja poznata
    s.rows.push({k,q,v,kol:s.kol,vred:s.vred});s.n++;
  }
  return by;
}
let magBy={};
function magStatus(t,bad){const e=$("magStatus");if(e){e.textContent=t||"";e.style.color=bad?"var(--rd,#c0392b)":"var(--mu)"}}

function renderMag(){
  if(!$("mag"))return;magBy=magCalc();
  const arts=magArt.slice().sort((a,b)=>String(a.naziv).localeCompare(String(b.naziv),"sr-Latn"));
  /* filter + KPI */
  const toks=fold(magQ).split(/\s+/).filter(Boolean);
  const L=arts.filter(a=>(!magG||a.grupa===magG)&&(!toks.length||toks.every(t=>fold(a.naziv+" "+(a.boja||"")).includes(t))));
  const tot=Object.values(magBy).reduce((t,s)=>t+s.vred,0),neg=arts.filter(a=>magBy[a.id].kol<-0.0005),low=arts.filter(a=>magNum(a.min)>0&&magBy[a.id].kol<magNum(a.min)&&magBy[a.id].kol>=-0.0005);
  const kpi=(l,v,c)=>`<div class="kpi"><span>${l}</span><b${c?` style="color:${c}"`:""}>${v}</b></div>`;
  $("magKpi").innerHTML=kpi("Vrednost zalihe",money(Math.round(tot*100)/100)+" RSD")+kpi("Artikala",arts.length)+kpi("Ispod minimuma",low.length,low.length?"var(--rd,#c0392b)":"")+kpi("Negativno stanje",neg.length,neg.length?"var(--rd,#c0392b)":"");
  $("magWarn").innerHTML=neg.length?`<div class="msg" style="color:var(--rd,#c0392b)">⚠ Negativno stanje: ${neg.map(a=>esc(a.naziv)).join(", ")}. Proveri unose ili uradi popis.</div>`:"";
  /* stanje */
  $("magTb").innerHTML=L.map(a=>{const s=magBy[a.id],m=magNum(a.min),bad=s.kol<-0.0005,lw=m>0&&s.kol<m&&!bad;
    return `<tr class="cl" data-mid="${esc(a.id)}"><td>${esc(a.naziv)}${a.boja?` <span style="color:var(--mu)">· ${esc(a.boja)}</span>`:""}</td><td>${esc((MAG_G[a.grupa]||{}).t||"")}</td><td class="n"${bad?' style="color:var(--rd,#c0392b);font-weight:700"':lw?' style="color:#b9770e;font-weight:700"':""}>${magQty(s.kol)} ${esc(a.jm)}</td><td class="n">${s.kol>0.0005?money(Math.round(s.avg*100)/100):"—"}</td><td class="n">${money(Math.round(s.vred*100)/100)}</td><td class="n">${m?magQty(m)+" "+esc(a.jm):""}</td></tr>`}).join("");
  $("magEmpty").textContent=arts.length?(L.length?"":"Nema artikala za izabrani filter."):"Nema artikala. Dodaj prvi artikal ispod („+ Novi artikal“).";
  /* lista artikala za izbore */
  const ao=a=>`<option value="${esc(a.id)}">${esc(a.naziv)}${a.boja?" · "+esc(a.boja):""} (${esc(a.jm)})</option>`;
  ["mkArt","mpArt"].forEach(id=>{const e=$(id);if(!e)return;const v=e.value;e.innerHTML=`<option value="">— izaberi artikal —</option>`+arts.map(ao).join("");if(arts.some(a=>a.id===v))e.value=v});
  renderMagRows();renderMagCard();renderMagArt();
}

/* ---- prijem robe: više stavki sa jednog dokumenta dobavljača ---- */
let magUl=[];
function renderMagRows(){
  if(!magUl.length)magUl=[{art:"",kol:"",vred:""}];
  const arts=magArt.slice().sort((a,b)=>String(a.naziv).localeCompare(String(b.naziv),"sr-Latn"));
  $("muRows").innerHTML=magUl.map((r,i)=>{const a=magArt.find(x=>x.id===r.art),q=magNum(r.kol),v=magNum(r.vred);
    return `<tr data-i="${i}"><td><select data-f="art"><option value="">— artikal —</option>${arts.map(x=>`<option value="${esc(x.id)}"${x.id===r.art?" selected":""}>${esc(x.naziv)}${x.boja?" · "+esc(x.boja):""}</option>`).join("")}</select></td>
    <td><input data-f="kol" inputmode="decimal" value="${esc(r.kol)}" style="width:110px" placeholder="količina"></td><td>${a?esc(a.jm):""}</td>
    <td><input data-f="vred" inputmode="decimal" value="${esc(r.vred)}" style="width:130px" placeholder="vrednost (RSD)"></td>
    <td class="n">${q>0&&v>0?money(Math.round(v/q*100)/100)+" /"+(a?esc(a.jm):""):""}</td><td><button data-del="${i}" title="Ukloni red">✕</button></td></tr>`}).join("");
}
function magInit(){
  $("muRows").addEventListener("input",e=>{const tr=e.target.closest("tr[data-i]"),f=e.target.dataset.f;if(!tr||!f||f==="art")return;magUl[+tr.dataset.i][f]=e.target.value;
    const r=magUl[+tr.dataset.i],a=magArt.find(x=>x.id===r.art),q=magNum(r.kol),v=magNum(r.vred);tr.cells[4].textContent=q>0&&v>0?money(Math.round(v/q*100)/100)+" /"+(a?a.jm:""):""});
  $("muRows").addEventListener("change",e=>{const tr=e.target.closest("tr[data-i]");if(tr&&e.target.dataset.f==="art"){magUl[+tr.dataset.i].art=e.target.value;renderMagRows()}});
  $("muRows").addEventListener("click",e=>{const b=e.target.closest("[data-del]");if(!b)return;magUl.splice(+b.dataset.del,1);renderMagRows()});
  $("muAdd").onclick=()=>{magUl.push({art:"",kol:"",vred:""});renderMagRows()};
  $("muSave").onclick=async()=>{
    const dat=$("muDat").value||today(),dob=$("muDob").value.trim(),dok=$("muDok").value.trim();
    const rows=magUl.filter(r=>r.art||r.kol||r.vred);
    if(!rows.length){magStatus("Dodaj bar jednu stavku.",1);return}
    for(const r of rows){if(!r.art){magStatus("Izaberi artikal u svakom redu.",1);return}if(!(magNum(r.kol)>0)){magStatus("Količina mora biti veća od nule.",1);return}if(r.vred===""||magNum(r.vred)<0){magStatus("Upiši vrednost sa otpremnice/fakture (RSD, bez PDV) – može 0 ako je roba bez naplate.",1);return}}
    try{
      const ts=Date.now();let i=0;
      for(const r of rows)await db.collection("kretanja").doc().set({artikal:r.art,datum:dat,tip:"ulaz",kol:r3(magNum(r.kol)),vred:Math.round(magNum(r.vred)*100)/100,dobavljac:dob,dok,nap:"",ts:ts+(i++)});
      magUl=[];$("muDok").value="";renderMagRows();magStatus("Primljeno na stanje ✓ ("+rows.length+" "+(rows.length===1?"stavka":"stavki")+")");
    }catch(e){magStatus("Greška pri čuvanju: "+(e.message||e.code||"nepoznata"),1)}
  };
  /* ručna promena: izlaz / škart / popis */
  $("mpSave").onclick=async()=>{
    const id=$("mpArt").value,tip=$("mpTip").value,q=magNum($("mpKol").value),nap=$("mpNap").value.trim(),a=magArt.find(x=>x.id===id);
    if(!a){magStatus("Izaberi artikal.",1);return}
    if($("mpKol").value.trim()===""||(tip!=="popis"&&!(q>0))){magStatus(tip==="popis"?"Upiši prebrojanu količinu.":"Količina mora biti veća od nule.",1);return}
    const s=magBy[id]||{kol:0};let kol;
    if(tip==="popis")kol=r3(q-s.kol);else if(tip==="korekcija")kol=r3(q);else kol=-r3(q);
    if(tip==="popis"&&Math.abs(kol)<0.0005){magStatus("Stanje se već poklapa sa popisom – nema promene.");return}
    try{await db.collection("kretanja").doc().set({artikal:id,datum:$("mpDat").value||today(),tip,kol,nap,ts:Date.now()});
      $("mpKol").value="";$("mpNap").value="";
      const ns=r3(s.kol+kol);magStatus("Sačuvano ✓"+(ns<-0.0005?" – pažnja: stanje je sada negativno ("+magQty(ns)+" "+a.jm+").":""),ns<-0.0005)
    }catch(e){magStatus("Greška pri čuvanju: "+(e.message||e.code||"nepoznata"),1)}
  };
  $("mpTip").onchange=()=>{const t=$("mpTip").value;$("mpKolL").textContent=t==="popis"?"Prebrojano stanje":t==="korekcija"?"Količina (+ dodaje, − oduzima)":"Količina"};
  /* filteri i izbor artikla */
  $("magQ").oninput=()=>{magQ=$("magQ").value;renderMag()};
  $("magG").onchange=()=>{magG=$("magG").value;renderMag()};
  $("magTb").addEventListener("click",e=>{const tr=e.target.closest("tr[data-mid]");if(!tr)return;magSel=tr.dataset.mid;renderMagCard();$("magCard").scrollIntoView({behavior:"smooth",block:"start"})});
  /* artikli */
  $("maAdd").onclick=async()=>{
    const naziv=$("maNaz").value.trim();if(!naziv){magStatus("Upiši naziv artikla.",1);return}
    const grupa=$("maGr").value,jm=$("maJm").value,boja=$("maBoja").value.trim();
    if(magArt.some(a=>nrm(a.naziv)===nrm(naziv)&&nrm(a.boja)===nrm(boja)&&a.jm===jm)){magStatus("Artikal sa tim nazivom, bojom i jedinicom već postoji.",1);return}
    try{await db.collection("artikli").doc().set({naziv,grupa,jm,boja,min:magNum($("maMin").value)});$("maNaz").value="";$("maBoja").value="";$("maMin").value="";magStatus("Artikal dodat ✓")}
    catch(e){magStatus("Greška pri čuvanju: "+(e.message||e.code||"nepoznata"),1)}
  };
  $("maGr").onchange=()=>{$("maJm").value=(MAG_G[$("maGr").value]||{}).jm||"kom"};
  $("maTb").addEventListener("change",async e=>{
    const tr=e.target.closest("tr[data-id]"),f=e.target.dataset.f;if(!tr||!f)return;const a=magArt.find(x=>x.id===tr.dataset.id);if(!a)return;
    const d={naziv:a.naziv,grupa:a.grupa,jm:a.jm,boja:a.boja||"",min:magNum(a.min)};
    if(f==="min")d.min=magNum(e.target.value);else if(f==="naziv"){if(!e.target.value.trim()){renderMag();return}d.naziv=e.target.value.trim()}else if(f==="boja")d.boja=e.target.value.trim();
    try{await db.collection("artikli").doc(a.id).set(d);magStatus("Sačuvano ✓")}catch(x){magStatus("Greška pri čuvanju.",1)}
  });
  $("maTb").addEventListener("click",async e=>{
    const b=e.target.closest("[data-adel]");if(!b)return;const a=magArt.find(x=>x.id===b.dataset.adel);if(!a)return;
    if(magKret.some(k=>k.artikal===a.id)){magStatus("Artikal ima unete promene pa se ne može obrisati. Po potrebi ga ostavi sa stanjem 0.",1);return}
    if(!(await ask("Obrisati artikal „"+a.naziv+"“?")))return;
    try{await db.collection("artikli").doc(a.id).delete();magStatus("Artikal obrisan.")}catch(x){magStatus("Brisanje nije uspelo.",1)}
  });
  /* kartica artikla: storniranje unosa */
  $("magCard").addEventListener("click",async e=>{
    const b=e.target.closest("[data-kdel]");if(!b)return;
    if(!(await ask("Obrisati ovaj unos iz knjige kretanja? Stanje i vrednost se preračunavaju.")))return;
    try{await db.collection("kretanja").doc(b.dataset.kdel).delete();magStatus("Unos obrisan.")}catch(x){magStatus("Brisanje nije uspelo.",1)}
  });
  $("magCardClose").onclick=()=>{magSel="";renderMagCard()};
  $("muDat").value=$("mpDat").value=today();
  $("maGr").innerHTML=Object.entries(MAG_G).map(([k,v])=>`<option value="${k}">${v.t}</option>`).join("");
  $("maJm").innerHTML=MAG_JM.map(j=>`<option>${j}</option>`).join("");$("maJm").value="kg";
  $("magG").innerHTML=`<option value="">Sve grupe</option>`+Object.entries(MAG_G).map(([k,v])=>`<option value="${k}">${v.t}</option>`).join("");
  $("mpTip").innerHTML=`<option value="izlaz">Izlaz (utrošak)</option><option value="skart">Škart / lom</option><option value="popis">Popis (stvarno stanje)</option><option value="korekcija">Korekcija (+/−)</option>`;
}
function renderMagCard(){
  const box=$("magCard"),s=magBy[magSel];
  if(!s){box.classList.add("hide");return}box.classList.remove("hide");
  const a=s.a;$("magCardT").textContent="Kartica artikla: "+a.naziv+(a.boja?" · "+a.boja:"");
  $("magCardS").innerHTML=`Stanje: <b>${magQty(s.kol)} ${esc(a.jm)}</b> · Prosečna cena: <b>${s.kol>0.0005?money(Math.round(s.avg*100)/100):"—"}</b> · Vrednost: <b>${money(Math.round(s.vred*100)/100)} RSD</b>`;
  $("magCardTb").innerHTML=s.rows.slice().reverse().map(r=>{const k=r.k;return `<tr><td>${fmtDate(k.datum)}</td><td>${MAG_T[k.tip]||esc(k.tip)}</td><td>${esc([k.dobavljac,k.dok,k.nap].filter(Boolean).join(" · "))}</td><td class="n" style="color:${r.q<0?"var(--rd,#c0392b)":"inherit"}">${r.q>0?"+":""}${magQty(r.q)}</td><td class="n">${money(Math.round(r.v*100)/100)}</td><td class="n">${magQty(r.kol)}</td><td class="n">${money(Math.round(r.vred*100)/100)}</td><td><button data-kdel="${esc(k.id)}" title="Obriši unos">✕</button></td></tr>`}).join("");
}
function renderMagArt(){
  const arts=magArt.slice().sort((a,b)=>String(a.naziv).localeCompare(String(b.naziv),"sr-Latn"));
  $("maTb").innerHTML=arts.map(a=>`<tr data-id="${esc(a.id)}"><td><input data-f="naziv" value="${esc(a.naziv)}" style="min-width:200px"></td><td>${esc((MAG_G[a.grupa]||{}).t||"")}</td><td>${esc(a.jm)}</td><td><input data-f="boja" value="${esc(a.boja||"")}" style="width:110px"></td><td><input data-f="min" inputmode="decimal" value="${a.min?esc(String(a.min).replace(".",",")):""}" style="width:90px" placeholder="—"></td><td><button data-adel="${esc(a.id)}" title="Obriši artikal">✕</button></td></tr>`).join("");
}

magInit();
