/* Podešavanja: podaci firme (zaglavlje i podnožje dokumenata, logo), tekstovi na dokumentima, početni brojevi dokumenata
   i magacinski prekidači (automatsko skidanje, upozorenje, debljine, prikaz vrednosti). Sve se čuva u settings/main. */
const SX_TEXT=[["potIzd","Otpremnica – levi potpis","Robu izdao"],["potPrim","Otpremnica – desni potpis","Robu primio"],["potPred","Prijemnica – levi potpis","Robu predao"],["potPrimP","Prijemnica – desni potpis","Robu primio"],
  ["potSast","Predračun – potpis","Sastavio"],["potPopI","Popis – levi potpis","Popis izvršio"],["potPopO","Popis – desni potpis","Popis overio"],["potNar","Narudžbenica – levi potpis","Naručio"],["potDob","Narudžbenica – desni potpis","Potvrdio dobavljač"]];
const SX_BR=[["nalog","Radni nalozi",()=>orders.filter(o=>o.year===new Date().getFullYear()).map(o=>o.no)],["predracun","Predračuni",()=>proformas.filter(o=>o.year===new Date().getFullYear()).map(o=>o.no)],
  ["otpremnica","Otpremnice",()=>otpr.filter(o=>o.year===new Date().getFullYear()).map(o=>o.no)],["popis","Popisi (magacin)",()=>{const y=String(new Date().getFullYear());return magPopisi.filter(p=>String(p.datum||"").slice(0,4)===y).map(p=>parseInt(p.broj)||0).filter(x=>x>0)}]];
const sxF=[["brand","Naziv na vrhu dokumenta","Limarija WD-36"],["naziv","Pun naziv firme"],["adresa","Adresa"],["pib","PIB"],["mb","Matični broj"],["racun","Tekući račun"],["tel","Telefon"],["email","E-pošta (neobavezno)"]];
function sxTog(id,t,d,on){return `<div class="setrow"><div><b>${t}</b>${d?`<div style="color:var(--mu);font-size:13px;margin-top:4px">${d}</div>`:""}</div><label class="tgl"><input type="checkbox" id="${id}" ${on?"checked":""} aria-label="${esc(t)}"><i></i></label></div>`}
function renderSetX(){
  const e=$("setX");if(!e)return;
  if(e.contains(document.activeElement)&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&document.activeElement.type!=="checkbox")return;
  const f=firma(),T=SET.tekst||{},y=new Date().getFullYear(),dl=magDebList(),mb=SET.mgDebBoja||MAG_DEF_BOJA;
  const st="margin-top:22px";
  e.innerHTML=`
  <div class="stl" style="${st}">Podaci firme na dokumentima</div>
  <div style="color:var(--mu);font-size:13px;line-height:1.5">Ovi podaci se štampaju u zaglavlju i podnožju svih dokumenata (nalog, predračun, otpremnica, prijemnica, popis, narudžbenica, izveštaji) i u tekstu e-pošte. Promena važi odmah, i za dokumente koji se kasnije ponovo štampaju.</div>
  <div class="row" style="flex-wrap:wrap;gap:10px;margin-top:10px">${sxF.map(([k,l])=>`<div style="flex:1;min-width:${k==="naziv"||k==="adresa"?"260":"170"}px"><label>${l}</label><input data-fk="${k}" value="${esc(f[k]||"")}"></div>`).join("")}</div>
  <div class="row" style="margin-top:10px;align-items:center;gap:10px"><div><label>Logo (neobavezno)</label><input type="file" id="sxLogo" accept="image/png,image/jpeg,image/svg+xml"></div>
   ${f.logo?`<img src="${esc(f.logo)}" alt="" style="max-height:48px;max-width:140px;border:1px solid var(--bd);padding:2px;background:#fff"><button id="sxLogoDel">Ukloni logo</button>`:`<span style="color:var(--mu);font-size:13px">Nema logoa.</span>`}</div>
  <div class="row" style="margin-top:10px"><button class="p" id="sxFirmaSave">Sačuvaj podatke firme</button><button id="sxFirmaDef">Vrati podrazumevane</button><span class="msg" id="sxFirmaSt" style="padding:0 6px"></span></div>

  <div class="stl" style="${st}">Tekstovi na dokumentima</div>
  <div style="color:var(--mu);font-size:13px;line-height:1.5">Napomena se štampa na dnu svakog predračuna (npr. rok važenja ponude, uslovi plaćanja). Natpisi iznad linija za potpis mogu da se promene; prazno polje vraća podrazumevani natpis.</div>
  <div style="margin-top:10px"><label>Napomena na predračunu</label><textarea id="sxPredNap" rows="3" style="width:100%" placeholder="npr. Ponuda važi 15 dana. Plaćanje avansom 50%, ostatak pri preuzimanju.">${esc(T.predNap||"")}</textarea></div>
  <div class="row" style="flex-wrap:wrap;gap:10px;margin-top:10px">${SX_TEXT.map(([k,l,d])=>`<div style="flex:1;min-width:190px"><label>${l}</label><input data-tk="${k}" placeholder="${esc(d)}" value="${esc(T[k]||"")}"></div>`).join("")}</div>
  <div class="row" style="margin-top:10px"><button class="p" id="sxTekstSave">Sačuvaj tekstove</button><span class="msg" id="sxTekstSt" style="padding:0 6px"></span></div>

  <div class="stl" style="${st}">Numeracija dokumenata</div>
  <div style="color:var(--mu);font-size:13px;line-height:1.5">Brojevi počinju iznova svake godine. Ako u ${y}. godini već imaš dokumenata sa papira ili iz drugog programa, upiši broj koji treba da dobije <b style="color:var(--tx)">sledeći</b> dokument. Broj ne može da bude manji od prvog slobodnog.</div>
  <div class="row" style="flex-wrap:wrap;gap:10px;margin-top:10px">${SX_BR.map(([k,l,g])=>{const n=g(),sl=Math.max(...n,0)+1,b=(SET.brojevi||{})[k];const cur=b&&Number(b.god)===y&&Number(b.no)>sl?Number(b.no):sl;return `<div style="min-width:150px"><label>${l}</label><input data-bk="${k}" inputmode="numeric" style="width:110px;text-align:right" value="${cur}" data-min="${sl}"><div style="color:var(--mu);font-size:12px;margin-top:2px">prvi slobodan: ${sl}</div></div>`}).join("")}</div>
  <div class="row" style="margin-top:10px"><button class="p" id="sxBrSave">Sačuvaj brojeve</button><span class="msg" id="sxBrSt" style="padding:0 6px"></span></div>

  <div class="stl" style="${st}">Magacin – automatsko skidanje i upozorenja</div>
  ${sxTog("sxNalog","Automatski skidaj materijal sa radnih naloga","Utrošak sirovina po sastavnici knjiži se kao izlaz iz magacina. Isključivanjem se već knjižena automatska skidanja sa naloga brišu iz knjige; ponovnim uključivanjem se vraćaju.",mgOpt("nalog"))}
  <div class="setrow" style="padding-left:0"><div><b>Kada se materijal skida sa naloga</b><div style="color:var(--mu);font-size:13px;margin-top:4px">Čim je grupa naloga u radu, ili tek kada je završena.</div></div>
   <select id="sxKad"><option value="zavrsen" ${mgOpt("kad")==="zavrsen"?"selected":""}>Kada je grupa završena</option><option value="rad" ${mgOpt("kad")==="rad"?"selected":""}>Čim je nalog u radu</option></select></div>
  ${sxTog("sxOtpr","Automatski skidaj gotovu robu sa otpremnica","Gotova roba koja je povezana sa artiklom u magacinu skida se sa stanja kad se izda otpremnica.",mgOpt("otpr"))}
  ${sxTog("sxWarn","Upozori pri čuvanju naloga ako nema dovoljno materijala","Nalog se uvek sačuva; upozorenje samo prikaže šta nedostaje.",mgOpt("warn"))}
  ${sxTog("sxVred","Vrednosti (cene, prosečna cena) u Stanju prikazane odmah pri otvaranju","Isključeno: u tabu Stanje se vrednosti vide tek kada se uključi kvačica „Prikaži vrednosti“.",!!SET.mgVred)}
  <div class="stl" style="${st}">Magacin – debljine lima</div>
  <div style="color:var(--mu);font-size:13px;line-height:1.5">Debljine koje se nude u prijemnicama, popisima, sastavnicama i nalozima. Debljine koje su već upotrebljene u dokumentima ostaju u izboru i kad ih ovde izbrišeš.</div>
  <div class="row" style="flex-wrap:wrap;gap:10px;margin-top:10px;align-items:flex-end"><div style="flex:1;min-width:260px"><label>Ponuđene debljine (mm), razdvojene tačka-zarezom ili razmakom, npr. 0,4; 0,45; 0,5</label><input id="sxDebs" value="${esc((Array.isArray(SET.mgDebs)&&SET.mgDebs.length?SET.mgDebs.map(debNorm).filter(Boolean):MAG_DEBS_DEF).map(d=>d.replace(".",",")).join("; "))}"></div>
   <div><label>Podrazumevana debljina</label><select id="sxDebDef">${dl.map(d=>`<option value="${d}" ${d===(debNorm(SET.mgDebDef)||"0.5")?"selected":""}>${d.replace(".",",")} mm</option>`).join("")}</select></div></div>
  <div style="color:var(--mu);font-size:13px;margin:12px 0 6px">Izuzeci po boji (kada boja nema podrazumevanu debljinu, važi gornja):</div>
  <div class="row" style="flex-wrap:wrap;gap:8px">${BOJE.map(b=>{const k=Object.keys(mb).find(x=>x.toLowerCase()===b.toLowerCase()),v=k?debNorm(mb[k]):"";return `<div style="min-width:150px"><label>${esc(b)}</label><select data-db="${esc(b)}"><option value="">podrazumevana</option>${dl.map(d=>`<option value="${d}" ${d===v?"selected":""}>${d.replace(".",",")} mm</option>`).join("")}</select></div>`}).join("")}</div>
  <div class="row" style="margin-top:10px"><button class="p" id="sxDebSave">Sačuvaj debljine</button><span class="msg" id="sxDebSt" style="padding:0 6px"></span></div>`;
}
async function sxSave(p,id,okTxt){const s=$(id);try{await saveSet(p);if(s){s.textContent=okTxt||"Sačuvano ✓";setTimeout(()=>{if(s.textContent===(okTxt||"Sačuvano ✓"))s.textContent=""},3000)}}catch(x){if(s)s.textContent="Greška pri čuvanju"}}
function sxLogoFit(file){return new Promise((res,rej)=>{if(file.type==="image/svg+xml"){const r=new FileReader();r.onload=()=>res(String(r.result));r.onerror=rej;r.readAsDataURL(file);return}
  const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,400/img.width,160/img.height),c=document.createElement("canvas");c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL("image/png"))};img.onerror=()=>{URL.revokeObjectURL(u);rej()};img.src=u})}
(function(){
  const e=$("setX");if(!e)return;
  e.addEventListener("click",async ev=>{const id=ev.target.id;
    if(id==="sxFirmaSave"){const o={};e.querySelectorAll("[data-fk]").forEach(i=>{o[i.dataset.fk]=i.value.trim()});if(!o.naziv)o.naziv=FIRMA_DEF.naziv;if(!o.brand)o.brand=o.naziv;await sxSave({firma:{...(SET.firma||{}),...o}},"sxFirmaSt")}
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
    else if(id==="sxNalog"){if(!t.checked&&!(await ask("Isključivanje briše iz knjige sva automatska skidanja materijala sa naloga. Ponovnim uključivanjem se vraćaju. Isključiti?","Isključi"))){t.checked=true;return}
      await saveSet({mgOpt:{...(SET.mgOpt||{}),nalog:t.checked}});magRecInfo=null;magRecSoon()}
    else if(id==="sxOtpr"){if(!t.checked&&!(await ask("Isključivanje briše iz knjige sva automatska skidanja gotove robe sa otpremnica. Ponovnim uključivanjem se vraćaju. Isključiti?","Isključi"))){t.checked=true;return}
      await saveSet({mgOpt:{...(SET.mgOpt||{}),otpr:t.checked}});magRecInfo=null;magRecSoon()}
    else if(id==="sxWarn")await saveSet({mgOpt:{...(SET.mgOpt||{}),warn:t.checked}});
    else if(id==="sxKad"){await saveSet({mgOpt:{...(SET.mgOpt||{}),kad:t.value}});magRecInfo=null;magRecSoon()}
    else if(id==="sxVred"){await saveSet({mgVred:t.checked});magVal=t.checked;if($("magVal"))$("magVal").checked=magVal;try{renderMag()}catch(x){}}});
})();
