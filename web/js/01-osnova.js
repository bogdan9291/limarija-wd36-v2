const VRSTE=["TR 35","TR 35 FILC","TR 18","TR 18 FILC"];
const BOJE_DEF=["Antracit","Crna","Bordo","Braon","Plava","Bela","Zelena","Silver","Drvo Dekor","Pocink."];
const BOJE=[...BOJE_DEF];
const defBoja=()=>BOJE.includes("Braon")?"Braon":(BOJE[0]||"");
const fixB=(a)=>{(a||[]).forEach(x=>{if(x&&x.boja==="Pocinkovano")x.boja="Pocink."});return a};
const fixDoc=d=>{if(d){fixB(d.items);fixB(d.lines);(d.segments||[]).forEach(g=>fixB(g.items))}return d};
const $=id=>document.getElementById(id);
function ask(m,yes){return new Promise(r=>{$("ovm").textContent=m;$("ovy").textContent=yes||"Potvrdi";$("ovy").classList.toggle("dng",!!yes);$("ov").classList.remove("hide");const f=v=>{$("ov").classList.add("hide");$("ovy").onclick=$("ovn").onclick=null;$("ovy").textContent="Potvrdi";$("ovy").classList.remove("dng");r(v)};$("ovy").onclick=()=>f(true);$("ovn").onclick=()=>f(false);$("ovn").focus()})}
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt=n=>(Math.round(n*100)/100).toFixed(2).replace(".",",");
const custLine=(a,t,p)=>{const x=[];if(a&&String(a).trim())x.push(esc(String(a).trim()));if(t&&String(t).trim())x.push("Tel: "+esc(String(t).trim()));if(p&&String(p).trim())x.push("PIB: "+esc(String(p).trim()));return x.map(l=>`<small style="display:block;font-size:12.5px;font-weight:400;color:#000;margin-top:2px">${l}</small>`).join("")};
/* Podaci firme, tekstovi na dokumentima i prekidači (Podešavanja › Dokumenta i firma). Vrednosti iz SET.firma / SET.tekst / SET.mgOpt, sa podrazumevanim. */
const FIRMA_DEF={brand:"Limarija WD-36",naziv:"Miloš Spasić PR Kovačka radionica WD-36",adresa:"Lole Ribara 40, 25250 Odžaci",pib:"110029026",mb:"64594940",racun:"325-9500600059441-13",tel:"069/4567-999",email:"",logo:""};
const firma=()=>{const f={...FIRMA_DEF,...((typeof SET!=="undefined"&&SET&&SET.firma)||{})};return f};
const tx=(k,def)=>{const t=(typeof SET!=="undefined"&&SET&&SET.tekst)||{};const v=t[k];return esc(v==null||String(v).trim()===""?def:v)};
/* Sledeći broj dokumenta: najveći postojeći u godini + 1, ali ne manje od ručno podešenog početnog broja (SET.brojevi[tip] = {god, no}). */
const nextBr=(tip,nums,y)=>{const m=(nums&&nums.length?Math.max(...nums):0)+1;const b=((typeof SET!=="undefined"&&SET&&SET.brojevi)||{})[tip];return b&&Number(b.god)===Number(y)&&Number(b.no)>m?Number(b.no):m};
const MGOPT_DEF={nalog:true,otpr:true,warn:true,kad:"zavrsen"};
const mgOpt=k=>{const o=(typeof SET!=="undefined"&&SET&&SET.mgOpt)||{};return o[k]==null?MGOPT_DEF[k]:o[k]};
/* Zaglavlje i podnožje: koja polja firme se štampaju bira se u Podešavanjima (firma.hdrShow / firma.ftShow), uz dodatni red u podnožju (firma.ftExtra). */
const HS_DEF={adresa:true,pib:true,mb:true,racun:true,tel:false,email:false},FS_DEF={naziv:true,pib:true,adresa:true,tel:true,email:true,racun:true};
const hsOn=(f,k)=>{const s=f.hdrShow||{};return s[k]==null?HS_DEF[k]:!!s[k]},fsOn=(f,k)=>{const s=f.ftShow||{};return s[k]==null?FS_DEF[k]:!!s[k]};
function hdrLines(full,f){f=f||firma();const L=[f.naziv];if(hsOn(f,"adresa")&&f.adresa)L.push(f.adresa);const pm=[hsOn(f,"pib")&&f.pib?"PIB: "+f.pib:"",hsOn(f,"mb")&&f.mb?"MB: "+f.mb:""].filter(Boolean).join(" · ");if(pm)L.push(pm);
  const kt=[hsOn(f,"tel")&&f.tel?"Tel: "+f.tel:"",hsOn(f,"email")&&f.email?f.email:""].filter(Boolean).join(" · ");if(kt)L.push(kt);if(full&&hsOn(f,"racun")&&f.racun)L.push("Tekući račun: "+f.racun);return L}
function ftText(f){f=f||firma();const a=[];if(fsOn(f,"naziv")&&f.naziv)a.push(f.naziv);if(fsOn(f,"pib")&&f.pib)a.push("PIB: "+f.pib);if(fsOn(f,"adresa")&&f.adresa)a.push(f.adresa);if(fsOn(f,"tel")&&f.tel)a.push("Tel: "+f.tel);if(fsOn(f,"email")&&f.email)a.push(f.email);if(fsOn(f,"racun")&&f.racun)a.push("Tekući račun: "+f.racun);return a.join(" · ")}
function fHdr(full){const f=firma();const L=hdrLines(full,f).map((x,i)=>i===0?`<b>${esc(x)}</b>`:esc(x));
  return `<div class="bn"><div style="display:flex;align-items:center;gap:16px">${f.logo?`<img src="${esc(f.logo)}" alt="" style="max-height:64px;max-width:160px;object-fit:contain">`:""}<div><h2>${esc(f.brand)}</h2><div class="ad">${L.join("<br>")}</div></div></div></div>`}
function fFoot(){const f=firma();if(f.noFoot)return"";const L=[];const m=ftText(f);if(m)L.push(`<span class="f1">${esc(f.naziv&&fsOn(f,"naziv")?f.naziv:"")}</span>`+esc(m.slice(fsOn(f,"naziv")&&f.naziv?f.naziv.length:0)));if(String(f.ftExtra||"").trim())L.push(esc(String(f.ftExtra).trim()));
  return L.length?`<div class="sfoot"><hr><div>${L.join("<br>")}</div></div>`:""}
const wf=h=>h+fFoot();
const BHEX={"antracit":"#3b3f44","crna":"#111","bordo":"#6d1a2a","braon":"#6b4226","plava":"#1f4e9c","bela":"#fff","zelena":"#2e6b3a","silver":"#b8bcc2","drvo dekor":"#9a6a3a","pocink.":"#d3d6da"};
const bj=b=>{const t=String(b||"").trim();if(!t)return"–";const h=BHEX[t.toLowerCase()];return esc(t)};
const goodsName=l=>{const v=String(l.vrsta||"").trim(),b=String(l.boja||"").trim(),tz=l.tip==="trapez"||l.seg===TIPOVI.trapez||l.seg==="Trapezni lim"||(!l.tip&&/^tr\s*-?\s*\d+/i.test(v));return(tz&&!/^trapezni/i.test(v)?"Trapezni lim ":"")+v+(b?" - "+b:"")};
const fmtDate=s=>{if(!s)return"";const[y,m,d]=s.split("-");return d+"."+m+"."+y+"."};
// ista formula kao u .ods: TR 18 i TR 18 FILC računaju se sa širinom 1,1 m
const m2=(v,d,k)=>(/tr\s*-?\s*18(?!\d)/i.test(String(v||""))?d*1.1*k:d*k)/1000;

let db=null,orders=[],cur=null,dirty=false;
function blank(l,tip){tip=tip||"trapez";const def="";return{tip,vrsta:(l&&l.tip===tip&&l.vrsta)||def,duzina:"",sirina:"",boja:kindOf(tip)==="srafovska"?((l&&l.tip===tip&&l.boja)||""):((l&&l.tip===tip)?(l.boja||""):((l&&l.boja)||defBoja())),kom:""}}

function newOrder(){
  const y=new Date().getFullYear();
  const nums=orders.filter(o=>o.year===y).map(o=>o.no);
  return{id:null,no:nextBr("nalog",nums,y),year:y,customer:"",addr:"",phone:"",pib:"",date:new Date().toISOString().slice(0,10),status:"u_radu",note:"",segments:[{tip:"trapez",items:[blank(null,"trapez")]}]};
}
const oid=o=>o.year+"_"+o.no;


/* kratka animacija na svaki klik dugmeta – da se vidi da je pritisnuto */
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("button");if(!b||b.disabled)return;
  b.classList.remove("klik");void b.offsetWidth;b.classList.add("klik");
  setTimeout(()=>b.classList.remove("klik"),420);
},true);
