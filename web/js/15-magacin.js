/* ---------- Magacin: artikli, dobavljači, prijem robe, stanje i vrednost zalihe ----------
   Stanje se NE čuva kao broj: izračunava se iz knjige kretanja (kolekcija "kretanja").
   Stanje se vodi po artiklu i (ako artikal ima „Vodi po bojama“) po boji. Boje su iste kao u Podešavanjima.
   Grupe artikala su grupe iz cenovnika (TIPOVI) plus grupe dodate u magacinu (SET.mgCustom).
   Vrednost izlaza = prosečna ponderisana cena u trenutku izlaza. */
let magArt=[],magKret=[],magDob=[],magPrij=[],magPopisi=[],magSast=[],magVal=false,setInit=0,magSel="",magQ="",magG="",magTab="s",dcur=null;
let magClosed=(()=>{try{return new Set(JSON.parse(localStorage.getItem("magClosed")||"[]"))}catch(e){return new Set()}})();
let magClosedA=(()=>{try{return new Set(JSON.parse(localStorage.getItem("magClosedA")||"[]"))}catch(e){return new Set()}})();
const magSaveClosedA=()=>{try{localStorage.setItem("magClosedA",JSON.stringify([...magClosedA]))}catch(e){}};
const magSaveClosed=()=>{try{localStorage.setItem("magClosed",JSON.stringify([...magClosed]))}catch(e){}};
const MAG_JM=["kg","m","m²","kom","pak","set","sat","km"];
const MAG_T={ulaz:"Ulaz",izlaz:"Izlaz",popis:"Popis",skart:"Škart",korekcija:"Korekcija"};
const magNum=v=>{const n=num(v);return isFinite(n)?n:0};
const r3=n=>Math.round((+n||0)*1000)/1000;
const magQty=n=>(r3(n)).toLocaleString("sr-RS",{minimumFractionDigits:0,maximumFractionDigits:3});
const mR=n=>money(Math.round((+n||0)*100)/100);
const magGroups=()=>[...Object.entries(TIPOVI).map(([k,n])=>({k:"t:"+k,t:n})),...((SET&&Array.isArray(SET.mgCustom))?SET.mgCustom:[]).map(n=>({k:"m:"+n,t:n}))];
const magGroupsAll=()=>{const g=magGroups();magArt.forEach(a=>{if(a.grupa&&!g.some(x=>x.k===a.grupa))g.push({k:a.grupa,t:magGName(a.grupa)})});return g};
const magGName=k=>{const g=magGroups().find(x=>x.k===k);return g?g.t:(String(k||"").startsWith("t:")?"(grupa bez imena)":String(k||"").replace(/^m:/,""))};
const magJmFor=k=>{const u=k&&k.startsWith("t:")?(DEFU[k.slice(2)]||DEFU[kindOf(k.slice(2))]||"komad"):"komad";return u==="m²"?"m²":u==="metar"?"m":"kom"};
const magJmOfPrice=p=>({"m²":"m²","metar":"m","komad":"kom","set":"set","sat":"sat","km":"km"})[p&&p.jm]||"kom";
const PJM={"m²":"m²","m":"metar","kom":"komad","set":"set","sat":"sat","km":"km"}; // jedinica artikla -> jedinica u cenovniku
const magTracked=a=>!!a&&a.zaliha!==false;
const magPriceOf=a=>prices.find(p=>p.artikal===a.id)||prices.find(p=>a.grupa==="t:"+(p.grupa||"trapez")&&nrm(p.naziv)===nrm(a.naziv));
const magArtOfPrice=p=>magArt.find(a=>a.id===p.artikal)||magArt.find(a=>a.grupa==="t:"+(p.grupa||"trapez")&&nrm(a.naziv)===nrm(p.naziv));
const magPriceMissing=()=>prices.filter(p=>String(p.naziv||"").trim()&&!magArtOfPrice(p));
/* uključi/isključi prodaju artikla: stavka u cenovniku se pravi/briše (cena se upisuje u Cenovniku) */
async function magSetProdaje(a,on){
  const p=magPriceOf(a);
  if(on){
    if(!String(a.grupa||"").startsWith("t:"))throw new Error("Za prodaju artikal mora biti u grupi iz cenovnika (npr. Oluk, Šrafovska roba).");
    const pj=PJM[a.jm];if(!pj)throw new Error("Artikal u jedinici „"+a.jm+"“ ne može u cenovnik (koristi m², m, kom, set, sat ili km).");
    if(!p)await db.collection("prices").doc().set({grupa:a.grupa.slice(2),naziv:a.naziv,jm:pj,vele:0,artikal:a.id});
    else if(p.artikal!==a.id)await db.collection("prices").doc(p.id).set({grupa:p.grupa||"trapez",naziv:p.naziv,jm:p.jm,vele:p.vele,artikal:a.id});
  }else if(p)await db.collection("prices").doc(p.id).delete();
}
function mpArtObj(){const v=$("mpArt").value;if(v.startsWith("p:")){const p=prices.find(x=>x.id===v.slice(2));return p?{id:v,virtual:true,price:p,naziv:p.naziv,grupa:"t:"+(p.grupa||"trapez"),jm:magJmOfPrice(p),poBoji:$("mpNewBoj").checked,poDeb:false}:null}return magArt.find(x=>x.id===v)||null}
const magKey=(id,b,d)=>id+"|"+(b||"")+"|"+(d||"");
const magDeb=v=>{const n=magNum(v);return n>0?String(r3(n)):""};
const debTxt=d=>d?String(d).replace(".",","):"";
/* Debljine: lista i podrazumevane vrednosti po boji dolaze iz Podešavanja (SET.mgDebs, SET.mgDebDef, SET.mgDebBoja). */
const MAG_DEBS_DEF=["0.4","0.45","0.5","0.55","0.6","0.7"],MAG_DEF_BOJA={"drvo dekor":"0.4"};
const debNorm=v=>{const n=parseFloat(String(v).replace(",","."));return isFinite(n)&&n>0?String(Math.round(n*1000)/1000):""};
function magDebBase(){return (Array.isArray(SET.mgDebs)&&SET.mgDebs.length?SET.mgDebs.map(debNorm).filter(Boolean):MAG_DEBS_DEF).slice().sort((a,b)=>a-b)}
/* Debljine koje se nude u izboru su ISKLJUČIVO one iz Podešavanja → Magacin → Debljine lima. */
function magDebList(){return magDebBase()}
function magDefDeb(b){const m=SET.mgDebBoja||MAG_DEF_BOJA,t=String(b||"").trim().toLowerCase();if(t){for(const k of Object.keys(m))if(k.toLowerCase()===t&&debNorm(m[k]))return debNorm(m[k])}return debNorm(SET.mgDebDef)||"0.5"}
const magVar=a=>({naz:"Debljina",jed:"mm",opts:magDebList()}); // gramaža filca se ne vodi (uvek 95 g/m²)
const magVTxt=(a,d)=>d?debTxt(d)+" "+magVar(a).jed:"";
/* Lista za izbor = debljine iz podešavanja; samo već izabrana vrednost (ako je ispravna debljina do 10 mm) ostaje prikazana da se ne izgubi. */
const magDebOpts=(extra,art)=>{const a=[...magVar(art).opts];(extra||[]).forEach(x=>{x=magDeb(x);if(x&&Number(x)<=10&&!a.includes(x))a.push(x)});return a.sort((x,y)=>x-y)};
/* Provera neobično velikog ulaza: poredi se sa medijanom ranijih ulaza iste varijante (potrebna bar 3 ranija ulaza). */
function magOddIn(a,boja,deb,q,exceptPrId){
  const p=magKret.filter(k=>k.artikal===a.id&&k.tip==="ulaz"&&magNum(k.kol)>0&&!(exceptPrId&&k.prijemnicaId===exceptPrId)&&(!a.poBoji||(k.boja||"")===boja)&&(!a.poDeb||magDeb(k.deb)===magDeb(deb))).map(k=>magNum(k.kol)).sort((x,y)=>x-y);
  if(p.length<3)return"";const med=p[Math.floor(p.length/2)];
  return med>0&&q>10*med?"„"+a.naziv+(boja?" "+boja:"")+"“: količina "+magQty(q)+" "+a.jm+" je više od 10 puta veća od uobičajene (oko "+magQty(med)+")":"";
}
const magDebOn=a=>!!a&&!!a.poDeb; // debljina se bira samo kod artikala kojima je uključena u listi artikala
const magDebSelHtml=(cur,dis,sty)=>{const v=magDeb(cur);return `<select data-f="deb" style="${sty||"width:84px;padding-left:4px;padding-right:4px"}"${dis?" disabled":""}><option value="">—</option>${magDebOpts([v]).map(d=>`<option value="${d}"${v===d?" selected":""}>${debTxt(d)}</option>`).join("")}</select>`};
const magBoje=(extra)=>{const a=[...BOJE];(extra||[]).forEach(b=>{if(b&&!a.includes(b))a.push(b)});return a};

function magCalc(src){
  const by={};
  const get=(a,b,d)=>{const k=magKey(a.id,b,d);return by[k]||(by[k]={a,boja:b||"",deb:d||"",kol:0,vred:0,avg:0,rows:[]})};
  magArt.forEach(a=>{if(!a.poBoji&&!a.poDeb)get(a,"","")});
  const ks=(src||magKret).slice().sort((x,y)=>String(x.datum).localeCompare(String(y.datum))||(x.ts||0)-(y.ts||0)||String(x.id).localeCompare(String(y.id)));
  for(const k of ks){
    const a=magArt.find(x=>x.id===k.artikal);if(!a)continue;
    const s=get(a,a.poBoji?k.boja:"",a.poDeb?magDeb(k.deb):"");const q=magNum(k.kol);let v;
    if(q>=0)v=(k.tip==="ulaz"&&k.vred!=null&&k.vred!=="")?magNum(k.vred):q*s.avg;else v=q*s.avg;
    s.kol=r3(s.kol+q);s.vred+=v;
    if(s.kol>0.0005)s.avg=s.vred/s.kol;else if(Math.abs(s.kol)<=0.0005)s.vred=0;
    s.rows.push({k,q,v,kol:s.kol,vred:s.vred});
  }
  magArt.forEach(a=>{if((a.poBoji||a.poDeb)&&!Object.values(by).some(s=>s.a.id===a.id))get(a,"","")}); // artikal bez ijednog unosa
  return by;
}
let magBy={};
/* zaliha lima (kg) i filca (m²) iz magacina za Proizvodnju / početnu */
function magMat(t){
  const arts=magArt.filter(a=>magTracked(a)&&(t==="filc"?/filc/i.test(a.naziv):(a.jm==="kg"&&/lim|rolna/i.test(a.naziv))));
  const by=magCalc(),rows=Object.values(by).filter(s=>arts.some(a=>a.id===s.a.id)).sort((x,y)=>String(x.a.naziv).localeCompare(String(y.a.naziv),"sr-Latn")||String(x.boja).localeCompare(String(y.boja),"sr-Latn")||(+x.deb||0)-(+y.deb||0));
  return{arts,rows,kol:r3(rows.reduce((t,s)=>t+s.kol,0)),min:r3(arts.reduce((t,a)=>t+magNum(a.min),0)),jed:arts[0]?arts[0].jm:(t==="filc"?"m²":"kg")};
}
function magStatus(t,bad){const e=$("magStatus");if(e){e.textContent=t||"";e.style.color=bad?"var(--rd,#c0392b)":"var(--mu)"}}
function magTabSet(t){magTab=t;["s","u","p","i","a","d","b","o","x"].forEach(k=>{$("magT_"+k).classList.toggle("hide",k!==t);const b=document.querySelector('#magTabs [data-mt="'+k+'"]');if(b)b.classList.toggle("on",k===t)})}
const magSorted=()=>magArt.slice().sort((a,b)=>String(a.naziv).localeCompare(String(b.naziv),"sr-Latn"));

function renderMag(){
  if(!$("mag"))return;magBy=magCalc();if(typeof renderPor==="function")renderPor();renderHist();if(window.magLockShow)magLockShow();if(typeof renderMx==="function")renderMx();
  const states=Object.values(magBy).filter(s=>magTracked(s.a)).sort((x,y)=>String(x.a.naziv).localeCompare(String(y.a.naziv),"sr-Latn")||String(x.boja).localeCompare(String(y.boja),"sr-Latn")||(+x.deb||0)-(+y.deb||0));
  const toks=fold(magQ).split(/\s+/).filter(Boolean);
  const L=states.filter(s=>(!magG||s.a.grupa===magG)&&(!toks.length||toks.every(t=>fold(s.a.naziv+" "+s.boja+" "+debTxt(s.deb)).includes(t))));
  const tot=states.reduce((t,s)=>t+s.vred,0),neg=states.filter(s=>s.kol<-0.0005),low=states.filter(s=>magNum(s.a.min)>0&&s.kol<magNum(s.a.min)&&s.kol>=-0.0005);
  const kpi=(l,v,c)=>`<div class="kpi"><span>${l}</span><b${c?` style="color:${c}"`:""}>${v}</b></div>`;
  $("magKpi").innerHTML=kpi("Vrednost zalihe",mR(tot)+" RSD")+kpi("Artikala",magArt.filter(magTracked).length)+kpi("Ispod minimuma",low.length,low.length?"var(--rd,#c0392b)":"")+kpi("Negativno stanje",neg.length,neg.length?"var(--rd,#c0392b)":"");
  const nm=s=>esc(s.a.naziv)+(s.boja?" · "+esc(s.boja):"")+(s.deb?" · "+magVTxt(s.a,s.deb):"");
  const autoOff=magSast.length&&!(SET&&SET.mgAutoOd);
  $("magWarn").innerHTML=(autoOff?`<div class="msg" style="color:#b9770e">ℹ Automatsko skidanje materijala sa naloga je isključeno. Uključi ga u tabu Sastavnice (izaberi datum početka).</div>`:"")+(neg.length?`<div class="msg" style="color:var(--rd,#c0392b)">⚠ Negativno stanje: ${neg.map(nm).join(", ")}. Proveri unose ili uradi popis.</div>`:"");
  $("magTh").innerHTML="<tr><th>Artikal</th><th>Jed.</th><th class=\"n\">Količina</th><th class=\"n\">Minimum</th>"+(magVal?"<th class=\"n\">Prosečna cena</th><th class=\"n\">Vrednost (RSD)</th>":"")+"</tr>";
  const NC=magVal?6:4,gl=[...magGroups().map(g=>g.k),...new Set(L.map(s=>s.a.grupa).filter(k=>!magGroups().some(g=>g.k===k)))];
  $("magTb").innerHTML=gl.map(gk=>{const rows=L.filter(s=>s.a.grupa===gk);if(!rows.length)return"";
    const open=toks.length>0||!magClosed.has(gk);
    return `<tr class="gh acc" data-acc="${esc(gk)}" style="cursor:pointer" aria-expanded="${open}"><td colspan="${NC}" style="font-weight:700;background:var(--bg2,#f1f3f6);user-select:none"><span style="display:inline-block;width:18px;transition:transform .15s;transform:rotate(${open?90:0}deg)">▸</span>${esc(magGName(gk))} <span style="font-weight:400;color:var(--mu);font-size:12px">(${rows.length})</span></td></tr>`+(open?rows:[]).map(s=>{const a=s.a,m=magNum(a.min),bad=s.kol<-0.0005,lw=m>0&&s.kol<m&&!bad,key=magKey(a.id,s.boja,s.deb);
    return `<tr class="cl" data-mid="${esc(key)}"><td>${nm(s)}</td><td>${esc(a.jm)}</td><td class="n"${bad?' style="color:var(--rd,#c0392b);font-weight:700"':lw?' style="color:#b9770e;font-weight:700"':""}>${magQty(s.kol)}</td><td class="n">${m?magQty(m):""}</td>`+(magVal?`<td class="n">${s.kol>0.0005?mR(s.avg):"—"}</td><td class="n">${mR(s.vred)}</td>`:"")+`</tr>`}).join("")}).join("");
  $("magEmpty").textContent=magArt.length?(L.length?"":"Nema stavki za izabrani filter."):"Nema artikala. Dodaj prvi artikal u tabu „Artikli“.";
  const gs=magGroups(),gv=$("magG").value;
  $("magG").innerHTML=`<option value="">Sve grupe</option>`+gs.map(g=>`<option value="${esc(g.k)}">${esc(g.t)}</option>`).join("");$("magG").value=gs.some(g=>g.k===gv)?gv:"";
  const gv2=$("maGr").value;$("maGr").innerHTML=gs.map(g=>`<option value="${esc(g.k)}">${esc(g.t)}</option>`).join("");if(gs.some(g=>g.k===gv2))$("maGr").value=gv2;
  if(!$("maJm").dataset.set){$("maJm").dataset.set=1;$("maJm").value=magJmFor($("maGr").value)}
  $("maNGL").textContent=((SET&&SET.mgCustom)||[]).length?"Dodate grupe: "+SET.mgCustom.join(", "):"";
  const pv=$("mpArt").value;$("mpArt").innerHTML=`<option value=""></option>`+magSorted().filter(magTracked).map(a=>`<option value="${esc(a.id)}">${esc(a.naziv)} (${esc(a.jm)})</option>`).join("")+(()=>{const M=magPriceMissing();if(!M.length)return"";const gk=[...Object.keys(TIPOVI),...new Set(M.map(p=>p.grupa||"trapez").filter(g=>!TIPOVI[g]))];return gk.map(g=>{const L=M.filter(p=>(p.grupa||"trapez")===g).sort((x,y)=>String(x.naziv).localeCompare(String(y.naziv),"sr-Latn"));return L.length?`<optgroup label="Iz cenovnika (još nije u magacinu): ${esc(TIPOVI[g]||g)}">${L.map(p=>`<option value="p:${esc(p.id)}">${esc(p.naziv)} (${esc(magJmOfPrice(p))})</option>`).join("")}</optgroup>`:""}).join("")})();if(magArt.some(a=>a.id===pv&&magTracked(a))||(pv.startsWith("p:")&&prices.some(p=>"p:"+p.id===pv)))$("mpArt").value=pv;
  fillMpBoja();
  renderMagCard();renderMagArt();renderDob();renderPrij();if(typeof renderPopisi==="function")renderPopisi();if(typeof renderSast==="function")renderSast();
}
function fillMpBoja(){
  const a0=mpArtObj(),ed=$("mpDeb"),dv=ed.value;$("mpNewBojW").classList.toggle("hide",!(a0&&a0.virtual));
  if(!a0||!a0.poDeb){$("mpDebL").textContent="Debljina";ed.innerHTML=`<option value="">—</option>`;ed.disabled=true}
  else{ed.disabled=false;const have=Object.values(magBy).filter(s=>s.a.id===a0.id&&s.deb).map(s=>s.deb);$("mpDebL").textContent=magVar(a0).naz;ed.innerHTML=`<option value="">— ${magVar(a0).naz.toLowerCase()} —</option>`+magDebOpts([dv],a0).map(d=>`<option value="${d}">${debTxt(d)} ${magVar(a0).jed}</option>`).join("");if(dv)ed.value=dv}
  const a=a0,e=$("mpBoja"),v=e.value;
  if(!a||!a.poBoji){e.innerHTML=`<option value="">—</option>`;e.disabled=true;return}
  e.disabled=false;const have=Object.values(magBy).filter(s=>s.a.id===a.id&&s.boja).map(s=>s.boja);
  e.innerHTML=`<option value="">— boja —</option>`+magBoje(have).map(b=>`<option>${esc(b)}</option>`).join("");if(v)e.value=v;
}

/* ---- artikli ---- */
function renderMagArt(){
  const ROWX_FN=a=>`<tr data-id="${esc(a.id)}"><td><input data-f="naziv" value="${esc(a.naziv)}" style="min-width:200px"></td><td>${esc(a.jm)}</td><td><input type="checkbox" data-f="poBoji" style="width:auto"${a.poBoji?" checked":""}></td><td><input type="checkbox" data-f="var" style="width:auto" title="Debljina se bira na prijemnici i popisu (lim)"${a.poDeb?" checked":""}></td><td><input data-f="min" inputmode="decimal" value="${a.min?esc(String(a.min).replace(".",",")):""}" style="width:90px" placeholder="—"></td><td><input type="checkbox" data-f="prodaje" style="width:auto"${a.prodaje?" checked":""}></td><td><input type="checkbox" data-f="zaliha" style="width:auto"${magTracked(a)?" checked":""}></td><td style="white-space:nowrap"><button data-adup="${esc(a.id)}" title="Napravi kopiju artikla">⧉</button> <button data-adel="${esc(a.id)}" title="Obriši artikal">✕</button></td></tr>`;
  const NC=8,html=[];
  magGroupsAll().forEach(g=>{const L=magSorted().filter(a=>a.grupa===g.k);
    const op=!magClosedA.has(g.k);
    html.push(`<tr class="gh"><td colspan="5" style="background:var(--bg2,#f1f3f6)"><span data-aacc="${esc(g.k)}" role="button" aria-expanded="${op}" title="Otvori / zatvori grupu" style="display:inline-block;cursor:pointer;width:26px;text-align:center;user-select:none;font-size:15px;transition:transform .15s;transform:rotate(${op?90:0}deg)">▸</span><input data-gn="${esc(g.k)}" value="${esc(g.t)}" style="font-weight:700;min-width:220px;max-width:340px" title="Klikni da preimenuješ grupu" aria-label="Naziv grupe"></td><td style="background:var(--bg2,#f1f3f6);text-align:left;line-height:1.2">${L.length?`<label style="font-size:11px;font-weight:600;color:var(--mu);display:block;margin:0 0 2px">Cela grupa<br>se prodaje</label><input type="checkbox" data-gp="${esc(g.k)}" style="width:auto" title="Uključi/isključi „Prodaje se“ za sve artikle u grupi"${L.every(x=>x.prodaje)?" checked":""}${L.some(x=>x.prodaje)&&!L.every(x=>x.prodaje)?' data-mix="1"':""}>`:""}</td><td style="background:var(--bg2,#f1f3f6);text-align:left;line-height:1.2">${L.length?`<label style="font-size:11px;font-weight:600;color:var(--mu);display:block;margin:0 0 2px">Cela grupa<br>vodi stanje</label><input type="checkbox" data-gz="${esc(g.k)}" style="width:auto" title="Uključi/isključi „Vodi stanje“ za sve artikle u grupi"${L.every(magTracked)?" checked":""}${L.some(magTracked)&&!L.every(magTracked)?' data-mix="1"':""}>`:""}</td><td style="background:var(--bg2,#f1f3f6);text-align:right;white-space:nowrap">${(L.length||(g.k.startsWith("t:")&&BASE_T[g.k.slice(2)]))?"":`<button class="d" data-gdel="${esc(g.k)}" title="Ukloni praznu grupu">✕</button> `}<button data-gdup="${esc(g.k)}" title="Napravi kopiju cele grupe sa svim artiklima">⧉ Dupliraj</button></td></tr>`);
    if(!op)return;
    if(!L.length)html.push(`<tr><td colspan="${NC}" style="color:var(--mu);font-size:13px;padding:8px">Nema artikala u ovoj grupi – dodaj ih formom iznad.</td></tr>`);
    L.forEach(a=>html.push(ROWX_FN(a)))});
  $("maTb").innerHTML=html.join("");$("maTb").querySelectorAll("[data-mix]").forEach(c=>{c.indeterminate=true})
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
  const a=s.a;$("magCardT").textContent="Kartica artikla: "+a.naziv+(s.boja?" · "+s.boja:"")+(s.deb?" · "+magVTxt(s.a,s.deb):"");
  $("magCardS").innerHTML=`Stanje: <b>${magQty(s.kol)} ${esc(a.jm)}</b> · Prosečna cena: <b>${s.kol>0.0005?mR(s.avg):"—"}</b> · Vrednost: <b>${mR(s.vred)} RSD</b>`;
  $("magCardTb").innerHTML=s.rows.slice().reverse().map(r=>{const k=r.k;return `<tr><td>${fmtDate(k.datum)}</td><td>${MAG_T[k.tip]||esc(k.tip)}</td><td>${k.popisId?`<a href="#" data-pop="${esc(k.popisId)}" style="color:inherit;font-weight:600">Popis ${esc(k.dok||"")}</a> · `:""}${k.prijemnicaId?`<a href="#" data-prij="${esc(k.prijemnicaId)}" style="color:inherit;font-weight:600">Prijemnica ${esc(k.dok||"")}</a> · `:""}${esc((k.prijemnicaId?[k.dobavljac,k.nap]:[k.dobavljac,k.dok,k.nap]).filter(Boolean).join(" · "))}</td><td class="n" style="color:${r.q<0?"var(--rd,#c0392b)":"inherit"}">${r.q>0?"+":""}${magQty(r.q)}</td><td class="n">${mR(r.v)}</td><td class="n">${magQty(r.kol)}</td><td class="n">${mR(r.vred)}</td><td>${k.prijemnicaId||k.popisId||k.auto?"":`<button data-kdel="${esc(k.id)}" title="Obriši unos">✕</button>`}</td></tr>`}).join("");
}

function magInit(){
  $("magTabs").addEventListener("click",e=>{const b=e.target.closest("button[data-mt]");if(b){magTabSet(b.dataset.mt);magStatus("")}});
  /* izlaz / škart / popis / korekcija */
  $("mpArt").onchange=()=>fillMpBoja();$("mpNewBoj").onchange=()=>fillMpBoja();
  $("mpSave").onclick=async()=>{
    const id=$("mpArt").value,tip=$("mpTip").value,q=magNum($("mpKol").value),nap=$("mpNap").value.trim(),a=mpArtObj();
    if(!a){magStatus("Izaberi artikal.",1);return}
    {const lm=magLockMsg($("mpDat").value||today());if(lm){magStatus(lm,1);return}}
    const boja=a.poBoji?$("mpBoja").value:"";if(a.poBoji&&!boja){magStatus("Izaberi boju.",1);return}
    if($("mpKol").value.trim()===""||(tip!=="popis"&&!(q>0))){magStatus(tip==="popis"?"Upiši prebrojanu količinu.":"Količina mora biti veća od nule.",1);return}
    const deb=a.poDeb?$("mpDeb").value:"";if(a.poDeb&&!deb){magStatus("Izaberi "+magVar(a).naz.toLowerCase()+".",1);return}
    const s=magBy[magKey(id,boja,deb)]||{kol:0};let kol;
    if(tip==="popis")kol=r3(q-s.kol);else if(tip==="korekcija")kol=r3(q);else kol=-r3(q);
    if(tip==="popis"&&Math.abs(kol)<0.0005){magStatus("Stanje se već poklapa sa popisom – nema promene.");return}
    {const ns0=r3(s.kol+kol);if(tip!=="popis"&&kol<0&&ns0<-0.0005&&!(await ask("Stanje „"+a.naziv+"“ će biti negativno ("+magQty(ns0)+" "+a.jm+"). Sačuvati svejedno?")))return}
    let aid=id;
    try{
      if(a.virtual){const ex=magArt.find(x=>x.grupa===a.grupa&&nrm(x.naziv)===nrm(a.naziv));
        if(ex)aid=ex.id;else{aid="a"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);await db.collection("artikli").doc(aid).set({naziv:a.naziv,grupa:a.grupa,jm:a.jm,poBoji:!!a.poBoji,poDeb:false,min:0})}}
      await db.collection("kretanja").doc().set({artikal:aid,boja,deb,datum:$("mpDat").value||today(),tip,kol,nap,ts:Date.now()});
      $("mpKol").value="";$("mpNap").value="";
      const ns=r3(s.kol+kol);magStatus("Sačuvano ✓"+(ns<-0.0005?" – pažnja: stanje je sada negativno ("+magQty(ns)+" "+a.jm+").":""),ns<-0.0005)
    }catch(e){magStatus("Greška pri čuvanju: "+(e.message||e.code||"nepoznata"),1)}
  };
  $("mpTip").onchange=()=>{const t=$("mpTip").value;$("mpKolL").textContent=t==="popis"?"Prebrojano stanje":t==="korekcija"?"Količina (+ dodaje, − oduzima)":"Količina"};
  /* stanje */
  $("magVal").onchange=()=>{magVal=$("magVal").checked;renderMag()};
  $("maOpenAll").onclick=()=>{magClosedA.clear();magSaveClosedA();renderMag()};
  $("maCloseAll").onclick=()=>{magGroupsAll().forEach(g=>magClosedA.add(g.k));magSaveClosedA();renderMag()};
  if($("zOpenMag"))$("zOpenMag").onclick=()=>{goTab("m");magTabSet("s")};
  $("magOpenAll").onclick=()=>{magClosed.clear();magSaveClosed();renderMag()};
  $("magCloseAll").onclick=()=>{magGroups().forEach(g=>magClosed.add(g.k));Object.values(magBy).forEach(s=>magClosed.add(s.a.grupa));magSaveClosed();renderMag()};
  $("magQ").oninput=()=>{magQ=$("magQ").value;renderMag()};
  $("magG").onchange=()=>{magG=$("magG").value;renderMag()};
  $("magTb").addEventListener("click",e=>{const ac=e.target.closest("tr[data-acc]");if(ac){const k=ac.dataset.acc;magClosed.has(k)?magClosed.delete(k):magClosed.add(k);magSaveClosed();renderMag();return}const tr=e.target.closest("tr[data-mid]");if(!tr)return;magSel=tr.dataset.mid;renderMagCard();$("magCard").scrollIntoView({behavior:"smooth",block:"start"})});
  $("magCard").addEventListener("click",async e=>{
    const pq=e.target.closest("[data-pop]");if(pq){e.preventDefault();const p=magPopisi.find(x=>x.id===pq.dataset.pop);if(p)openPopis(p);return}
    const pa=e.target.closest("[data-prij]");if(pa){e.preventDefault();const p=magPrij.find(x=>x.id===pa.dataset.prij);if(p)openPrij(p);return}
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
    const hasCol=/\bral\s*\d{3,4}\b/i.test(naziv)||BOJE.some(b=>b&&fold(naziv).split(/[^a-z0-9]+/).includes(fold(b))),hasDeb=/\b0[.,]\d{1,2}\s*(mm|x)/i.test(naziv);
    if((hasCol&&$("maBoj").checked)||(hasDeb&&$("maVar").value)){if(!(await ask("Naziv artikla sadrži "+(hasCol&&$("maBoj").checked?"boju":"debljinu")+", a artikal se već vodi po "+(hasCol&&$("maBoj").checked?"bojama":"debljini")+". Boja i debljina se ne upisuju u naziv – biraju se na prijemnici, pa jedan artikal (npr. „Rolna 1250 mm“) važi za sve boje i debljine. Ipak dodati ovaj artikal?","Dodaj")))return}
    const prod=$("maProd").checked;
    if(prod){if(!grupa.startsWith("t:")){magStatus("Za prodaju izaberi grupu iz cenovnika (npr. Oluk, Šrafovska roba).",1);return}if(!PJM[jm]){magStatus("Jedinica „"+jm+"“ ne može u cenovnik (koristi m², m, kom, set, sat ili km).",1);return}}
    const id="a"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    try{await db.collection("artikli").doc(id).set({naziv,grupa,jm,poBoji:$("maBoj").checked,poDeb:!!$("maVar").value,varJed:$("maVar").value,prodaje:prod,zaliha:$("maZal").checked,min:magNum($("maMin").value)});
      if(prod)await magSetProdaje({id,naziv,grupa,jm},true);
      $("maNaz").value="";$("maMin").value="";magStatus("Artikal dodat ✓"+(prod?" – cenu upiši u Cenovniku.":""))}
    catch(e){magStatus("Greška pri čuvanju: "+(e.message||e.code||"nepoznata"),1)}
  };
  $("maImport").onclick=async()=>{
    const M=prices.filter(p=>String(p.naziv||"").trim()),todo=M.filter(p=>!p.artikal||!magArt.some(a=>a.id===p.artikal));
    if(!todo.length){magStatus("Sve stavke iz cenovnika su već u magacinu.");return}
    if(!(await ask("Uvoz pravi artikal u magacinu za svaku od "+todo.length+" stavki cenovnika koje još nisu artikli (oznaka „Prodaje se“). Trapezni lim se uvozi bez vođenja stanja, ostalo sa stanjem – to posle menjaš u tabeli. Nastaviti?","Uvezi")))return;
    let n=0;$("maImport").disabled=true;
    try{
      for(const p of todo){
        let a=magArtOfPrice(p);
        if(!a){const id="a"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),g=p.grupa||"trapez";
          a={id,naziv:p.naziv,grupa:"t:"+g,jm:magJmOfPrice(p),poBoji:false,poDeb:false,varJed:"",prodaje:true,zaliha:g!=="trapez",min:0};
          const {id:_i,...d}=a;await db.collection("artikli").doc(id).set(d);magArt.push(a);n++}
        else if(!a.prodaje){const {id:_i,...d}=a;await db.collection("artikli").doc(a.id).set({...d,prodaje:true})}
        await db.collection("prices").doc(p.id).set({grupa:p.grupa||"trapez",naziv:p.naziv,jm:p.jm,vele:p.vele,artikal:a.id});
      }
      magStatus("Uvezeno "+n+" artikala u magacin ✓");
    }catch(x){magStatus("Uvoz nije uspeo: "+(x.message||x.code||"greška"),1)}
    finally{$("maImport").disabled=false}
  };
  $("maNGAdd").onclick=async()=>{
    const n=$("maNG").value.trim();if(!n){magStatus("Upiši naziv nove grupe.",1);return}
    if(magGroupsAll().some(g=>nrm(g.t)===nrm(n))){magStatus("Grupa sa tim imenom već postoji.",1);return}
    const id="g"+Date.now().toString(36);
    try{await saveSet({gCustom:[...(Array.isArray(SET.gCustom)?SET.gCustom:[]),id],gNames:{...(SET.gNames||{}),[id]:n}});applyGrupe();$("maNG").value="";renderMag();magStatus("Grupa „"+n+"“ dodata ✓ – vidi se u tabeli ispod, a biraš je i u formi za novi artikal.");const hr=[...$("maTb").querySelectorAll("tr.gh")].find(r=>r.children[0].textContent===n);if(hr){hr.scrollIntoView({block:"center",behavior:"smooth"});hr.style.outline="2px solid var(--ac)";setTimeout(()=>{hr.style.outline=""},2500)}}catch(e){magStatus("Greška pri čuvanju grupe.",1)}
  };
  $("maTb").addEventListener("change",async e=>{
    const gpk=e.target.dataset.gp;
    if(gpk){const on=e.target.checked,L=magArt.filter(x=>x.grupa===gpk&&!!x.prodaje!==on);let ok=0,bad=0,err="";
      if(!on){const np=L.filter(x=>magPriceOf(x)).length;
        if(np&&!(await ask("Iz cenovnika će biti uklonjeno "+np+" stavki iz grupe „"+magGName(gpk)+"“ (njihove cene se brišu). Nastaviti?","Ukloni"))){renderMag();return}}
      window.magHold=1;
      await Promise.all(L.map(async a=>{try{await magSetProdaje(a,on);const {id:_i,...d}=a;await db.collection("artikli").doc(a.id).set({...d,prodaje:on});ok++}catch(x){bad++;err=x.message||""}}));
      window.magHold=0;renderMag();
      magStatus((on?"Na prodaju: ":"Skinuto sa prodaje: ")+ok+" artikala"+(on&&ok?" – cene upiši u Cenovniku":"")+(bad?". Preskočeno "+bad+": "+err.replace(/\.$/,""):"")+".",bad&&!ok);
      return}
    const gz=e.target.dataset.gz;
    if(gz){const on=e.target.checked,L=magArt.filter(x=>x.grupa===gz);
      if(!on&&Object.values(magBy).some(z=>z.a.grupa===gz&&Math.abs(z.kol)>0.0005)&&!(await ask("Neki artikli u grupi „"+magGName(gz)+"“ imaju stanje. Ako isključiš vođenje stanja, nestaju sa liste stanja i popisa (unosi ostaju u knjizi). Nastaviti?","Isključi"))){renderMag();return}
      try{window.magHold=1;await Promise.all(L.map(a=>{const {id:_i,...d}=a;return db.collection("artikli").doc(a.id).set({...d,zaliha:on})}));window.magHold=0;renderMag();magStatus((on?"Vodi se stanje":"Ne vodi se stanje")+" za celu grupu ✓ ("+L.length+" artikala).")}catch(x){window.magHold=0;renderMag();magStatus("Greška pri čuvanju.",1)}
      return}
    const gk=e.target.dataset.gn;
    if(gk){const name=e.target.value.trim(),old=magGName(gk);
      if(!name){e.target.value=old;magStatus("Naziv grupe ne sme biti prazan.",1);return}
      if(nrm(name)===nrm(old))return;
      if(magGroupsAll().some(x=>x.k!==gk&&nrm(x.t)===nrm(name))){e.target.value=old;magStatus("Grupa sa tim nazivom već postoji.",1);return}
      try{
        if(gk.startsWith("t:")){const id=gk.slice(2),cu=Array.isArray(SET.gCustom)?SET.gCustom:[];
          await saveSet({gNames:{...(SET.gNames||{}),[id]:name},...(!BASE_T[id]&&!cu.includes(id)?{gCustom:[...cu,id]}:{})});applyGrupe()}
        else{const ng="m:"+name;await saveSet({mgCustom:(SET.mgCustom||[]).map(x=>"m:"+x===gk?name:x)});
          for(const a of magArt.filter(x=>x.grupa===gk)){const {id:_i,...d}=a;await db.collection("artikli").doc(a.id).set({...d,grupa:ng})}}
        renderMag();magStatus("Grupa preimenovana ✓")
      }catch(x){e.target.value=old;magStatus("Greška pri čuvanju.",1)}
      return}
    const tr=e.target.closest("tr[data-id]"),f=e.target.dataset.f;if(!tr||!f)return;const a=magArt.find(x=>x.id===tr.dataset.id);if(!a)return;
    const d={naziv:a.naziv,grupa:a.grupa,jm:a.jm,poBoji:!!a.poBoji,poDeb:!!a.poDeb,varJed:a.varJed||"",prodaje:!!a.prodaje,zaliha:a.zaliha!==false,min:magNum(a.min)};
    if(f==="min")d.min=magNum(e.target.value);else if(f==="naziv"){if(!e.target.value.trim()){renderMag();return}d.naziv=e.target.value.trim()}
    else if(f==="prodaje"){
      try{
        if(e.target.checked){await magSetProdaje(a,true);d.prodaje=true;await db.collection("artikli").doc(a.id).set(d);magStatus("Artikal se prodaje ✓ – cenu upiši u Cenovniku.");return}
        const p=magPriceOf(a);
        if(p&&!(await ask("Artikal „"+a.naziv+"“ će biti uklonjen iz cenovnika (cena "+money(p.vele)+" se briše). Nastaviti?","Ukloni"))){renderMag();return}
        await magSetProdaje(a,false);d.prodaje=false;await db.collection("artikli").doc(a.id).set(d);magStatus("Artikal više nije u cenovniku.");return
      }catch(x){renderMag();magStatus(x.message||"Greška pri čuvanju.",1);return}
    }
    else if(f==="zaliha"){
      if(!e.target.checked){const st=Object.values(magBy).filter(z=>z.a.id===a.id&&Math.abs(z.kol)>0.0005);
        if(st.length&&!(await ask("Artikal „"+a.naziv+"“ ima stanje u magacinu. Ako isključiš vođenje stanja, nestaje sa liste stanja i popisa (unosi ostaju u knjizi). Nastaviti?","Isključi"))){renderMag();return}}
      d.zaliha=e.target.checked}
    else if(f==="var"){const on=e.target.checked;
      if(magKret.some(k=>k.artikal===a.id)&&!(await ask("Artikal „"+a.naziv+"“ već ima unose. Postojeće stanje ostaje bez debljine (pod „—“), a novi unosi se vode po debljini. Nastaviti?"))){renderMag();return}
      d.poDeb=on;d.varJed=on?"mm":""}
    else if(f==="poBoji"){if(magKret.some(k=>k.artikal===a.id)){e.target.checked=!!a.poBoji;magStatus("Artikal već ima unose pa se način vođenja po bojama ne može menjati.",1);return}d.poBoji=e.target.checked}
    try{await db.collection("artikli").doc(a.id).set(d);
      if(f==="naziv"){const p=magPriceOf(a);if(p)await db.collection("prices").doc(p.id).set({grupa:p.grupa||"trapez",naziv:d.naziv,jm:p.jm,vele:p.vele,artikal:a.id})}
      magStatus("Sačuvano ✓")}catch(x){magStatus("Greška pri čuvanju.",1)}
  });
  $("maTb").addEventListener("click",async e=>{
    const ag=e.target.closest("[data-aacc]")||(e.target.tagName==="TD"&&e.target.closest("tr.gh")?.querySelector("[data-aacc]"));
    if(ag){const k=ag.dataset.aacc;magClosedA.has(k)?magClosedA.delete(k):magClosedA.add(k);magSaveClosedA();renderMag();return}
    const du=e.target.closest("[data-adup]");
    if(du){const a=magArt.find(x=>x.id===du.dataset.adup);if(!a)return;
      let n=a.naziv+" (kopija)",i=2;while(magArt.some(x=>x.grupa===a.grupa&&nrm(x.naziv)===nrm(n)))n=a.naziv+" (kopija "+(i++)+")";
      try{const {id:_i,...d}=a;await db.collection("artikli").doc().set({...d,naziv:n,prodaje:false});magStatus("Artikal kopiran – promeni naziv kopije.")}catch(x){magStatus("Greška pri kopiranju.",1)}return}
    const gx=e.target.closest("[data-gdel]");
    if(gx){const g=gx.dataset.gdel;
      if(magArt.some(x=>x.grupa===g)){magStatus("Grupa nije prazna.",1);return}
      if(g.startsWith("t:")){const k=g.slice(2);
        if(prices.some(p=>(p.grupa||"trapez")===k)){magStatus("Grupa ima stavke u cenovniku.",1);return}
        if(orders.some(o=>(o.segments||[]).some(sg=>sg.tip===k))||proformas.some(q=>(q.segments||[]).some(sg=>sg.tip===k))){magStatus("Grupa se koristi u nalozima – ne može da se ukloni.",1);return}
        if(BASE_T[k]){magStatus("Osnovne grupe se ne mogu ukloniti.",1);return}}
      if(!(await ask("Ukloniti praznu grupu „"+magGName(g)+"“?","Ukloni")))return;
      try{
        if(g.startsWith("t:")){const k=g.slice(2),gn={...(SET.gNames||{})};delete gn[k];const gk={...(SET.gKind||{})};delete gk[k];
          await saveSet({gCustom:(SET.gCustom||[]).filter(x=>x!==k),gNames:gn,gKind:gk,gOrder:(SET.gOrder||[]).filter(x=>x!==k)});applyGrupe()}
        else await saveSet({mgCustom:(SET.mgCustom||[]).filter(x=>"m:"+x!==g)});
        renderMag();magStatus("Grupa uklonjena.")
      }catch(x){magStatus("Uklanjanje nije uspelo.",1)}return}
    const gd=e.target.closest("[data-gdup]");
    if(gd){const g=gd.dataset.gdup,src=magArt.filter(x=>x.grupa===g),base=magGName(g);gd.disabled=true;
      try{
        let name=base+" (kopija)",i=2;while(magGroupsAll().some(x=>nrm(x.t)===nrm(name)))name=base+" (kopija "+(i++)+")";
        const id="g"+Date.now().toString(36);
        await saveSet({gCustom:[...(Array.isArray(SET.gCustom)?SET.gCustom:[]),id],gNames:{...(SET.gNames||{}),[id]:name},gKind:{...(SET.gKind||{}),[id]:g.startsWith("t:")?kindOf(g.slice(2)):"trapez"}});applyGrupe();
        for(const a of src){const {id:_i,...d}=a;const ref=db.collection("artikli").doc();await ref.set({...d,grupa:"t:"+id,prodaje:!!a.prodaje});
          if(a.prodaje){const p=magPriceOf(a);if(p)await db.collection("prices").doc().set({grupa:id,naziv:a.naziv,jm:p.jm,vele:p.vele,artikal:ref.id})}}
        magStatus("Grupa „"+name+"“ napravljena sa "+src.length+" artikala – preimenuj je u Cenovniku i prilagodi.");
      }catch(x){magStatus("Greška pri dupliranju: "+(x.message||x.code||"nepoznata"),1)}
      finally{gd.disabled=false}return}
    const b=e.target.closest("[data-adel]");if(!b)return;const a=magArt.find(x=>x.id===b.dataset.adel);if(!a)return;
    if(magKret.some(k=>k.artikal===a.id)){magStatus("Artikal ima unete promene pa se ne može obrisati. Po potrebi ga ostavi sa stanjem 0.",1);return}
    if(magPriceOf(a)){magStatus("Artikal je u cenovniku – prvo isključi „Prodaje se“.",1);return}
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
  $("mpDat").value=today();
  $("maJm").innerHTML=MAG_JM.map(j=>`<option>${j}</option>`).join("");
  $("mpTip").innerHTML=`<option value="izlaz">Izlaz (utrošak)</option><option value="skart">Škart / lom</option><option value="korekcija">Korekcija (+/−)</option>`;
  dFill({});
}
magInit();

/* Istorija ručnih unosa (izlaz, škart, korekcija) sa brisanjem */
function renderHist(){
  const tb=$("hiTb");if(!tb)return;const f=$("hiTip").value;
  const L=magKret.filter(k=>!k.auto&&!k.prijemnicaId&&!k.popisId&&(k.tip==="izlaz"||k.tip==="skart"||k.tip==="korekcija")&&(!f||k.tip===f))
    .sort((x,y)=>String(y.datum).localeCompare(String(x.datum))||(y.ts||0)-(x.ts||0));
  $("hiEmpty").textContent=L.length?"":"Nema unosa.";
  tb.innerHTML=L.slice(0,300).map(k=>{const a=magArt.find(x=>x.id===k.artikal);const d=k.deb?magDeb(k.deb):"";
    const nm=a?[a.naziv,k.boja,d?magVTxt(a,d):""].filter(Boolean).join(" · "):"(obrisan artikal)";const q=magNum(k.kol);
    return `<tr><td>${fmtDate(k.datum)}</td><td>${MAG_T[k.tip]||esc(k.tip)}</td><td>${esc(nm)}</td><td class="n" style="${q<0?"color:var(--rd,#c0392b)":""}">${q>0?"+":""}${magQty(q)} ${esc(a?a.jm:"")}</td><td>${esc(k.nap||"")}</td><td><button class="d" data-hidel="${esc(k.id)}" title="Obriši unos">✕</button></td></tr>`}).join("");
}
(function(){
  if(!$("hiTb"))return;
  $("hiTip").onchange=renderHist;
  $("hiTb").addEventListener("click",async e=>{
    const b=e.target.closest("[data-hidel]");if(!b)return;const k=magKret.find(x=>x.id===b.dataset.hidel);if(!k)return;
    {const lm=magLockMsg(k.datum);if(lm){magStatus(lm,1);return}}
    if(!(await ask("Obrisati unos ("+(MAG_T[k.tip]||k.tip).toLowerCase()+" "+fmtDate(k.datum)+")? Stanje artikla će se vratiti na ranije.","Obriši")))return;
    try{await db.collection("kretanja").doc(k.id).delete();magStatus("Unos obrisan ✓")}catch(x){magStatus("Brisanje nije uspelo.",1)}
  });
})();

/* Zaključavanje perioda: prijemnice, popisi i ručni unosi sa datumom do „mgLock“ (uključujući) se ne mogu praviti, menjati ni brisati */
const magLockOf=d=>{const L=String((SET&&SET.mgLock)||"");return L&&d&&String(d)<=L?L:""};
const magLockMsg=(...ds)=>{const L=ds.map(magLockOf).find(Boolean);return L?"Magacin je zaključan do "+fmtDate(L)+" – dokument sa tim datumom se ne može menjati ni brisati. (Podešavanje: Magacin › Sastavnice › Zaključaj magacin.)":""};
(function(){
  if(!$("mlSave"))return;
  const show=()=>{const L=String((SET&&SET.mgLock)||"");if(document.activeElement!==$("mlDo"))$("mlDo").value=L;
    $("mlInfo").textContent=L?"Zaključano do "+fmtDate(L)+" (uključujući). Prazno = bez zaključavanja. Automatski unosi sa naloga i otpremnica se ne zaključavaju.":"Nije zaključano. Posle popisa postavi datum popisa da se stariji dokumenti ne menjaju slučajno. Automatski unosi sa naloga i otpremnica se ne zaključavaju."};
  window.magLockShow=show;
  $("mlSave").onclick=async()=>{const v=$("mlDo").value;
    if(v&&!(await ask("Zaključati magacin do "+fmtDate(v)+"? Prijemnice, popisi i ručni unosi do tog datuma više neće moći da se menjaju ni brisati.")))return;
    try{await saveSet({mgLock:v});show()}catch(x){$("mlInfo").textContent="Čuvanje nije uspelo."}};
  show();
})();
