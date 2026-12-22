/* Podešavanja: podaci firme (zaglavlje i podnožje dokumenata, logo), tekstovi na dokumentima, početni brojevi dokumenata
   i magacinski prekidači (automatsko skidanje, upozorenje, debljine, prikaz vrednosti). Sve se čuva u settings/main. */
const SX_TEXT=[["potIzd","Otpremnica – levi potpis","Robu izdao"],["potPrim","Otpremnica – desni potpis","Robu primio"],["potPred","Prijemnica – levi potpis","Robu predao"],["potPrimP","Prijemnica – desni potpis","Robu primio"],
  ["potSast","Predračun – potpis","Sastavio"],["potPopI","Popis – levi potpis","Popis izvršio"],["potPopO","Popis – desni potpis","Popis overio"],["potNar","Narudžbenica – levi potpis","Naručio"],["potDob","Narudžbenica – desni potpis","Potvrdio dobavljač"]];
const SX_BR=[["nalog","Radni nalozi",()=>orders.filter(o=>o.year===new Date().getFullYear()).map(o=>o.no)],["predracun","Predračuni",()=>proformas.filter(o=>o.year===new Date().getFullYear()).map(o=>o.no)],
  ["otpremnica","Otpremnice",()=>otpr.filter(o=>o.year===new Date().getFullYear()).map(o=>o.no)],["popis","Popisi (magacin)",()=>{const y=String(new Date().getFullYear());return magPopisi.filter(p=>String(p.datum||"").slice(0,4)===y).map(p=>parseInt(p.broj)||0).filter(x=>x>0)}]];
const HS_L=[["adresa","Adresa"],["pib","PIB"],["mb","Matični broj"],["racun","Tekući račun"],["tel","Telefon"],["email","E-pošta"]],FS_L=[["naziv","Naziv firme"],["pib","PIB"],["adresa","Adresa"],["tel","Telefon"],["email","E-pošta"],["racun","Tekući račun"]];
function sxPrev(){const h=$("sxPrevH"),f=$("sxPrevF");if(h)h.innerHTML=`<div style="font-size:12px;color:var(--mu);margin-bottom:4px">Pregled</div><div style="background:#fff;color:#000;padding:8px 12px;border:1px solid var(--bd)">${fHdr(true)}</div>`;if(f)f.innerHTML=`<div style="font-size:12px;color:var(--mu);margin-bottom:4px">Pregled</div><div style="background:#fff;color:#000;padding:8px 12px;border:1px solid var(--bd)">${fFoot()||"<i style=\"color:#777\">Bez podnožja</i>"}</div>`}
const sxF=[["brand","Naziv na vrhu dokumenta","Limarija WD-36"],["naziv","Pun naziv firme"],["adresa","Adresa"],["pib","PIB"],["mb","Matični broj"],["racun","Tekući račun"],["tel","Telefon"],["email","E-pošta (neobavezno)"]];
function sxTog(id,t,d,on){return `<div class="setrow"><div><b>${t}</b>${d?`<div style="color:var(--mu);font-size:13px;margin-top:4px">${d}</div>`:""}</div><label class="tgl"><input type="checkbox" id="${id}" ${on?"checked":""} aria-label="${esc(t)}"><i></i></label></div>`}
/* Spisak štampača (samo u instaliranom programu); učitava se jednom, pa se podešavanja ponovo iscrtaju. */
let LBL_PRN=null;
async function lblLoadPrinters(){if(LBL_PRN!==null)return;LBL_PRN=[];try{const a=await claude.use("app");if(a&&a.printers){LBL_PRN=await a.printers();renderSetX()}}catch(e){}}
function renderSetX(){
  const e=$("setX");if(!e)return;
  if(e.contains(document.activeElement)&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&document.activeElement.type!=="checkbox")return;
  const f=firma(),T=SET.tekst||{},y=new Date().getFullYear(),dl=magDebBase(),mb=SET.mgDebBoja||MAG_DEF_BOJA;
  const G=(n,d)=>`<div class="sgrp">${n}</div>${d?`<div class="sdesc">${d}</div>`:""}`,S=n=>`<div class="stl ssub">${n}</div>`;
  const TI=k=>{const r=SX_TEXT.find(x=>x[0]===k);return `<div style="flex:1;min-width:210px"><label>${r[1]}</label><input data-tk="${k}" placeholder="${esc(r[2])}" value="${esc(T[k]||"")}"></div>`};
  e.innerHTML=`
  ${G("Podaci firme","Ovi podaci se štampaju u zaglavlju i podnožju svih dokumenata (nalog, predračun, otpremnica, prijemnica, popis, narudžbenica, izveštaji) i u tekstu e-pošte. Promena važi odmah.")}
  ${S("Naziv, adresa i kontakt")}
  <div class="row" style="flex-wrap:wrap;gap:10px;margin-top:6px">${sxF.map(([k,l])=>`<div style="flex:1;min-width:${k==="naziv"||k==="adresa"?"260":"170"}px"><label>${l}</label><input data-fk="${k}" value="${esc(f[k]||"")}"></div>`).join("")}</div>
  ${S("Logo")}
  <div class="row" style="margin-top:6px;align-items:center;gap:10px"><div><input type="file" id="sxLogo" accept="image/png,image/jpeg,image/svg+xml"></div>
   ${f.logo?`<img src="${esc(f.logo)}" alt="" style="max-height:48px;max-width:140px;border:1px solid var(--bd);padding:2px;background:#fff"><button id="sxLogoDel">Ukloni logo</button>`:`<span style="color:var(--mu);font-size:13px">Nema logoa.</span>`}</div>
  <div class="row sxsave"><button class="p" id="sxFirmaSave">Sačuvaj podatke firme</button><button id="sxFirmaDef">Vrati podrazumevane</button><span class="msg sxst" id="sxFirmaSt"></span></div>

  ${G("Zaglavlje i podnožje dokumenata","Izaberi koja polja iz podataka firme se štampaju. Naziv i logo su uvek u zaglavlju. Izmene se čuvaju odmah, a ispod je pregled.")}
  ${S("Zaglavlje")}
  <div class="row" style="flex-wrap:wrap;gap:6px 18px;margin-top:6px">${HS_L.map(([k,l])=>`<label class="sxchk"><input type="checkbox" data-hs="${k}" ${hsOn(f,k)?"checked":""}> ${l}${f[k]?"":` <i class="sxno">nije upisano u podacima firme</i>`}</label>`).join("")}</div>
  <div class="sxprev" id="sxPrevH"></div>
  ${S("Podnožje")}
  ${sxTog("sxFoot","Prikaži podnožje na dokumentima","Isključeno: na dnu dokumenata nema linije sa podacima firme.",!f.noFoot)}
  <div class="row" style="flex-wrap:wrap;gap:6px 18px;margin-top:6px">${FS_L.map(([k,l])=>`<label class="sxchk"><input type="checkbox" data-fs="${k}" ${fsOn(f,k)?"checked":""}> ${l}${f[k]?"":` <i class="sxno">nije upisano u podacima firme</i>`}</label>`).join("")}</div>
  <div style="margin-top:10px"><label>Dodatni red u podnožju (neobavezno)</label><input id="sxFtX" style="width:100%" placeholder="npr. Hvala na poverenju · www.primer.rs" value="${esc(f.ftExtra||"")}"></div>
  <div class="row sxsave"><button class="p" id="sxFtXSave">Sačuvaj dodatni red</button><span class="msg sxst" id="sxHfSt"></span></div>
  <div class="sxprev" id="sxPrevF"></div>

  ${G("Tekstovi na dokumentima","Natpisi iznad linija za potpis i napomena na predračunu. Prazno polje vraća podrazumevani natpis (prikazan sivo).")}
  ${S("Predračuni")}
  <div style="margin-top:6px"><label>Napomena na dnu predračuna</label><textarea id="sxPredNap" rows="3" style="width:100%" placeholder="npr. Ponuda važi 15 dana. Plaćanje avansom 50%, ostatak pri preuzimanju.">${esc(T.predNap||"")}</textarea></div>
  <div class="row" style="flex-wrap:wrap;gap:10px;margin-top:8px">${TI("potSast")}</div>
  ${S("Otpremnice")}<div class="row" style="flex-wrap:wrap;gap:10px;margin-top:6px">${TI("potIzd")}${TI("potPrim")}</div>
  ${S("Prijemnice")}<div class="row" style="flex-wrap:wrap;gap:10px;margin-top:6px">${TI("potPred")}${TI("potPrimP")}</div>
  ${S("Popisi")}<div class="row" style="flex-wrap:wrap;gap:10px;margin-top:6px">${TI("potPopI")}${TI("potPopO")}</div>
  ${S("Narudžbenice")}<div class="row" style="flex-wrap:wrap;gap:10px;margin-top:6px">${TI("potNar")}${TI("potDob")}</div>
  <div class="row sxsave"><button class="p" id="sxTekstSave">Sačuvaj tekstove</button><span class="msg sxst" id="sxTekstSt"></span></div>

  ${G("Numeracija dokumenata","Brojevi počinju iznova svake godine. Ako u "+y+". godini već imaš dokumenata sa papira ili iz drugog programa, upiši broj koji treba da dobije <b style='color:var(--tx)'>sledeći</b> dokument. Broj ne može da bude manji od prvog slobodnog.")}
  ${S("Sledeći broj u "+y+". godini")}
  <div class="row" style="flex-wrap:wrap;gap:10px;margin-top:6px">${SX_BR.map(([k,l,g])=>{const n=g(),sl=Math.max(...n,0)+1,b=(SET.brojevi||{})[k];const cur=b&&Number(b.god)===y&&Number(b.no)>sl?Number(b.no):sl;return `<div style="min-width:150px"><label>${l}</label><input data-bk="${k}" inputmode="numeric" style="width:110px;text-align:right" value="${cur}" data-min="${sl}"><div style="color:var(--mu);font-size:12px;margin-top:2px">prvi slobodan: ${sl}</div></div>`}).join("")}</div>
  <div class="row sxsave"><button class="p" id="sxBrSave">Sačuvaj brojeve</button><span class="msg sxst" id="sxBrSt"></span></div>

  ${G("Nalepnice","Štampa nalepnica za trapezni lim (dugme „Štampaj nalepnice“ na nalogu). Izmene se čuvaju odmah.")}
  ${S("Izgled")}
  <div class="setrow"><div><b>Veličina teksta</b><div style="color:var(--mu);font-size:13px;margin-top:4px">Uvećava ili smanjuje sav tekst na nalepnici. Tekst koji ne stane u jedan red se i dalje sam skuplja.</div></div>
   <select id="sxLbSize" style="width:auto">${[["m","Manje"],["n","Normalno"],["v","Veće"]].map(([k,l])=>`<option value="${k}" ${lblCfg().size===k?"selected":""}>${l}</option>`).join("")}</select></div>
  <div class="setrow"><div><b>Font</b><div style="color:var(--mu);font-size:13px;margin-top:4px">Ako izabrani font nije instaliran na računaru, koristi se sledeći sličan.</div></div>
   <select id="sxLbFont" style="width:auto">${[["bahn","Bahnschrift (uska, podebljana)"],["narrow","Arial Narrow"],["arial","Arial"]].map(([k,l])=>`<option value="${k}" ${lblCfg().font===k?"selected":""}>${l}</option>`).join("")}</select></div>
  ${sxTog("sxLbSame","Sve nalepnice istih dimenzija","Isključeno: svaka nalepnica je visoka koliko joj treba sadržaj (manje trake se troši). Uključeno: sve su visine najviše nalepnice u nalogu.",lblCfg().same)}
  <div class="setrow"><div><b>Štampač za nalepnice</b><div style="color:var(--mu);font-size:13px;margin-top:4px">Kad izabereš štampač, klik na „Štampaj“ šalje svaku nalepnicu odmah, tačne veličine (62 mm × visina), uspravno i bez prozora za štampu. Ako nešto ne radi, vrati na „Otvori prozor za štampu“.</div></div>
   <select id="sxLbPrn" style="width:auto;max-width:280px"><option value="">Otvori prozor za štampu</option>${(LBL_PRN||[]).map(x=>`<option value="${esc(x.name)}" ${lblCfg().printer===x.name?"selected":""}>${esc(x.name)}</option>`).join("")}${lblCfg().printer&&!(LBL_PRN||[]).some(x=>x.name===lblCfg().printer)?`<option value="${esc(lblCfg().printer)}" selected>${esc(lblCfg().printer)}</option>`:""}</select></div>
  <div class="setrow"><div><b>Okretanje pri štampi</b><div style="color:var(--mu);font-size:13px;margin-top:4px">Ako štampač štampa nalepnicu ležeće umesto uspravno, probaj 90° udesno, a ako je okrenuta naopako, 90° ulevo. Pregled na ekranu ostaje isti.</div></div>
   <select id="sxLbRot" style="width:auto">${[["0","Bez okretanja"],["90","90° udesno"],["270","90° ulevo"]].map(([k,l])=>`<option value="${k}" ${lblCfg().rot===k?"selected":""}>${l}</option>`).join("")}</select></div>
  ${S("Šta se štampa na vrhu")}
  ${sxTog("sxLbBrand","Naziv firme (ili preprodavca)","",lblCfg().brand)}
  ${sxTog("sxLbTel","Telefon","",lblCfg().tel)}
  ${sxTog("sxLbDate","Datum naloga (uz broj naloga)","Broj naloga se uvek štampa.",lblCfg().date)}
  ${S("Štampa")}
  ${sxTog("sxLbPrev","Prikaži pregled pre štampe","Isključeno: klik na „Štampaj nalepnice“ odmah otvara prozor za štampu.",lblCfg().prev)}

  ${G("Magacin","Prekidači se čuvaju odmah, čim ih promeniš.")}
  ${S("Automatsko skidanje sa stanja")}
  ${sxTog("sxNalog","Skidaj materijal sa radnih naloga","Utrošak sirovina po sastavnici knjiži se kao izlaz iz magacina. Isključivanjem se već knjižena skidanja sa naloga brišu iz knjige; ponovnim uključivanjem se vraćaju.",mgOpt("nalog"))}
  <div class="setrow"><div><b>Kada se materijal skida sa naloga</b><div style="color:var(--mu);font-size:13px;margin-top:4px">Čim je grupa naloga u radu, ili tek kada je završena.</div></div>
   <select id="sxKad" style="width:auto"><option value="zavrsen" ${mgOpt("kad")==="zavrsen"?"selected":""}>Kada je grupa završena</option><option value="rad" ${mgOpt("kad")==="rad"?"selected":""}>Čim je nalog u radu</option></select></div>
  ${sxTog("sxOtpr","Skidaj gotovu robu sa otpremnica","Gotova roba povezana sa artiklom u magacinu skida se sa stanja kad se izda otpremnica.",mgOpt("otpr"))}
  ${S("Upozorenja")}
  ${sxTog("sxWarn","Upozori pri čuvanju naloga ako nema dovoljno materijala","Nalog se uvek sačuva; upozorenje samo prikaže šta nedostaje.",mgOpt("warn"))}
  ${S("Prikaz")}
  ${sxTog("sxVred","Prikaži vrednosti (cene) u tabu Stanje odmah pri otvaranju","Isključeno: vrednosti se vide tek kada se uključi kvačica „Prikaži vrednosti“.",!!SET.mgVred)}
  ${S("Debljine lima")}
  <div style="color:var(--mu);font-size:13px;line-height:1.5">Samo ove debljine se nude u izboru u celoj aplikaciji (prijemnice, popisi, sastavnice, nalozi, magacin). Ako izbrišeš debljinu koja je već upotrebljena u nekom dokumentu, u tom dokumentu ostaje prikazana dok je ne promeniš.</div>
  <div class="row" style="flex-wrap:wrap;gap:10px;margin-top:10px;align-items:flex-end"><div style="flex:1;min-width:260px"><label>Ponuđene debljine (mm), razdvojene tačka-zarezom ili razmakom, npr. 0,4; 0,45; 0,5</label><input id="sxDebs" value="${esc((Array.isArray(SET.mgDebs)&&SET.mgDebs.length?SET.mgDebs.map(debNorm).filter(Boolean):MAG_DEBS_DEF).map(d=>d.replace(".",",")).join("; "))}"></div>
   <div><label>Podrazumevana debljina</label><select id="sxDebDef">${dl.map(d=>`<option value="${d}" ${d===(debNorm(SET.mgDebDef)||"0.5")?"selected":""}>${d.replace(".",",")} mm</option>`).join("")}</select></div></div>
  <div style="color:var(--mu);font-size:13px;margin:12px 0 6px">Izuzeci po boji (kada boja nema svoju debljinu, važi podrazumevana):</div>
  <div class="row" style="flex-wrap:wrap;gap:8px">${BOJE.map(b=>{const k=Object.keys(mb).find(x=>x.toLowerCase()===b.toLowerCase()),v=k?debNorm(mb[k]):"";return `<div style="min-width:150px"><label>${esc(b)}</label><select data-db="${esc(b)}"><option value="">podrazumevana</option>${dl.map(d=>`<option value="${d}" ${d===v?"selected":""}>${d.replace(".",",")} mm</option>`).join("")}</select></div>`}).join("")}</div>
  <div class="row sxsave"><button class="p" id="sxDebSave">Sačuvaj debljine</button><span class="msg sxst" id="sxDebSt"></span></div>`;
  setNavBuild();lblLoadPrinters();sxMsgShow();sxPrev();
}
const SXMSG={};
function sxMsgShow(){const n=Date.now();for(const id of Object.keys(SXMSG)){const s=$(id);if(!s)continue;if(n-SXMSG[id].t>6000){s.textContent="";s.classList.remove("ok");delete SXMSG[id]}else{s.textContent=SXMSG[id].m;s.classList.toggle("ok",!SXMSG[id].err)}}}
async function sxSave(p,id,okTxt){const ok=okTxt||"✓ Sačuvano";
  try{await saveSet(p);SXMSG[id]={m:ok,t:Date.now()};sxMsgShow();setTimeout(sxMsgShow,6100);return true}
  catch(x){SXMSG[id]={m:"Greška pri čuvanju",t:Date.now(),err:1};sxMsgShow();return false}}
/* Brza navigacija na vrhu Podešavanja: dugme po grupi */
/* Podešavanja su podeljena na tabove. Svaki naslov grupe (.sgrp) pripada jednom tabu; ostale grupe se sakrivaju. */
const SX_TABS=[["opste","Opšta pravila",["Opšta pravila","Boje"]],["firma","Firma",["Podaci firme","Zaglavlje i podnožje dokumenata"]],["dok","Dokumenti",["Tekstovi na dokumentima","Numeracija dokumenata"]],["nalep","Nalepnice",["Nalepnice"]],["mag","Magacin",["Magacin"]],["kor","Korisnici i pristup",["Korisnici i pristup"]],["bk","Kopija i podaci",["Rezervna kopija i podaci","Opasna zona"]]];
let sxTab="opste";try{sxTab=localStorage.getItem("wdSetTab")||"opste"}catch(e){}
function setNavBuild(){const n=$("setNav"),card=n&&n.parentNode;if(!n)return;
  if(!SX_TABS.some(x=>x[0]===sxTab))sxTab="opste";
  n.className="sxtabs";n.innerHTML=SX_TABS.map(([k,l])=>`<button data-stab="${k}" class="${k===sxTab?"on":""}">${l}</button>`).join("");
  const map={};SX_TABS.forEach(([k,l,gs])=>gs.forEach(g=>map[g]=k));
  const nodes=[];[...card.children].forEach(c=>{if(c===n)return;if(c.id==="setX")nodes.push(...c.children);else nodes.push(c)});
  let cur="opste",first=null;
  nodes.forEach(c=>{if(c.classList.contains("sgrp")){cur=map[c.textContent.trim()]||cur}
    const on=cur===sxTab;c.classList.toggle("sgx",!on);
    if(on&&c.classList.contains("sgrp")){c.classList.remove("sgfirst");if(!first){first=c;c.classList.add("sgfirst")}}});
}
function saveToast(msg,err){let t=$("sxToast");if(!t){t=document.createElement("div");t.id="sxToast";document.body.appendChild(t)}
  t.textContent=msg||"✓ Sačuvano";t.className=err?"err on":"on";clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("on"),2600)}
function sxLogoFit(file){return new Promise((res,rej)=>{if(file.type==="image/svg+xml"){const r=new FileReader();r.onload=()=>res(String(r.result));r.onerror=rej;r.readAsDataURL(file);return}
  const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,400/img.width,160/img.height),c=document.createElement("canvas");c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL("image/png"))};img.onerror=()=>{URL.revokeObjectURL(u);rej()};img.src=u})}
(function(){
  const nv=$("setNav");if(nv)nv.addEventListener("click",ev=>{const k=ev.target.dataset&&ev.target.dataset.stab;if(k){sxTab=k;try{localStorage.setItem("wdSetTab",k)}catch(e){}setNavBuild();window.scrollTo(0,0)}});
  const e=$("setX");if(!e)return;
  e.addEventListener("click",async ev=>{const id=ev.target.id;
    if(id==="sxFirmaSave"){const o={};e.querySelectorAll("[data-fk]").forEach(i=>{o[i.dataset.fk]=i.value.trim()});if(!o.naziv)o.naziv=FIRMA_DEF.naziv;if(!o.brand)o.brand=o.naziv;await sxSave({firma:{...(SET.firma||{}),...o}},"sxFirmaSt")}
    else if(id==="sxFtXSave"){await sxSave({firma:{...(SET.firma||{}),ftExtra:$("sxFtX").value.trim()}},"sxHfSt");sxPrev()}
    else if(id==="sxFirmaDef"){if(await ask("Vratiti podatke firme na podrazumevane (uključujući brisanje logoa)?","Vrati")){await sxSave({firma:{}},"sxFirmaSt");renderSetX()}}
    else if(id==="sxLogoDel"){await sxSave({firma:{...(SET.firma||{}),logo:""}},"sxFirmaSt");renderSetX()}
    else if(id==="sxTekstSave"){const o={predNap:$("sxPredNap").value.trim()};e.querySelectorAll("[data-tk]").forEach(i=>{o[i.dataset.tk]=i.value.trim()});await sxSave({tekst:o},"sxTekstSt")}
    else if(id==="sxBrSave"){const y=new Date().getFullYear(),b={...(SET.brojevi||{})};let bad="";e.querySelectorAll("[data-bk]").forEach(i=>{const v=Math.round(num(i.value)),mn=Number(i.dataset.min);if(!(v>=1)){bad="Broj mora biti 1 ili veći.";return}if(v<mn){bad="Broj ne može biti manji od prvog slobodnog ("+mn+").";return}if(v>mn)b[i.dataset.bk]={god:y,no:v};else delete b[i.dataset.bk]});
      if(bad){$("sxBrSt").textContent=bad;return}await sxSave({brojevi:b},"sxBrSt");renderSetX()}
    else if(id==="sxDebSave"){const l=[...new Set(String($("sxDebs").value).split(/[;\s]+/).map(debNorm).filter(Boolean))].sort((a,b)=>a-b);if(!l.length){$("sxDebSt").textContent="Upiši bar jednu debljinu, npr. 0,5.";return}
      const m={};e.querySelectorAll("[data-db]").forEach(s=>{if(s.value)m[s.dataset.db]=s.value});const dd=debNorm($("sxDebDef").value)||"0.5";
      await sxSave({mgDebs:l,mgDebDef:dd,mgDebBoja:m},"sxDebSt");renderSetX()}});
  e.addEventListener("change",async ev=>{const t=ev.target,id=t.id;
    if(id==="sxLogo"&&t.files&&t.files[0]){try{const d=await sxLogoFit(t.files[0]);await sxSave({firma:{...(SET.firma||{}),logo:d}},"sxFirmaSt");renderSetX()}catch(x){$("sxFirmaSt").textContent="Slika se ne može učitati."}}
    else if(t.dataset&&(t.dataset.hs||t.dataset.fs)){const k=t.dataset.hs?"hdrShow":"ftShow",a=t.dataset.hs?"data-hs":"data-fs",o={};e.querySelectorAll("["+a+"]").forEach(c=>{o[c.getAttribute(a)]=c.checked});await saveSet({firma:{...(SET.firma||{}),[k]:o}});sxPrev()}
    else if(id==="sxFoot"){await saveSet({firma:{...(SET.firma||{}),noFoot:!t.checked}})}
    else if(id==="sxNalog"){if(!t.checked&&!(await ask("Isključivanje briše iz knjige sva automatska skidanja materijala sa naloga. Ponovnim uključivanjem se vraćaju. Isključiti?","Isključi"))){t.checked=true;return}
      await saveSet({mgOpt:{...(SET.mgOpt||{}),nalog:t.checked}});magRecInfo=null;magRecSoon()}
    else if(id==="sxOtpr"){if(!t.checked&&!(await ask("Isključivanje briše iz knjige sva automatska skidanja gotove robe sa otpremnica. Ponovnim uključivanjem se vraćaju. Isključiti?","Isključi"))){t.checked=true;return}
      await saveSet({mgOpt:{...(SET.mgOpt||{}),otpr:t.checked}});magRecInfo=null;magRecSoon()}
    else if(id==="sxWarn")await saveSet({mgOpt:{...(SET.mgOpt||{}),warn:t.checked}});
    else if(id==="sxKad"){await saveSet({mgOpt:{...(SET.mgOpt||{}),kad:t.value}});magRecInfo=null;magRecSoon()}
    else if(id==="sxLbSize"||id==="sxLbFont"||id==="sxLbRot"||id==="sxLbPrn"){await saveSet({lbl:{...(SET.lbl||{}),[id==="sxLbSize"?"size":id==="sxLbFont"?"font":id==="sxLbPrn"?"printer":"rot"]:t.value}})}
    else if(id==="sxLbSame"||id==="sxLbBrand"||id==="sxLbTel"||id==="sxLbDate"||id==="sxLbPrev"){const k={sxLbSame:"same",sxLbBrand:"brand",sxLbTel:"tel",sxLbDate:"date",sxLbPrev:"prev"}[id];await saveSet({lbl:{...(SET.lbl||{}),[k]:t.checked}})}
    else if(id==="sxVred"){await saveSet({mgVred:t.checked});magVal=t.checked;if($("magVal"))$("magVal").checked=magVal;try{renderMag()}catch(x){}}});
})();
