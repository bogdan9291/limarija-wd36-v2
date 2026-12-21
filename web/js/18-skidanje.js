/* ---------- Automatsko skidanje materijala sa naloga (po sastavnicama) ----------
   Za svaku grupu naloga u statusu „Završena“ (nalog od datuma SET.mgAutoOd) računa se potrošnja materijala
   iz sastavnice stavke cenovnika. Rezultat su redovi izlaza u knjizi kretanja (auto:"nalog", deterministički id),
   pa se usklađivanje može ponavljati: izmena naloga, vraćanje u rad ili brisanje samo ispravlja stanje.
   Boja = boja stavke naloga. Debljina lima = 0,4 mm za drvo dekor, inače 0,5 mm. */
const magLoad={};let magRecT=null,magRecBusy=false,magRecAgain=false,magRecInfo=null;
const MAG_NEED=["orders","prices","artikli","sastavnice","kretanja","settings","otpremnice"];
function magRecSoon(){clearTimeout(magRecT);magRecT=setTimeout(magReconcile,1500)}
const magHash=s=>{let h=5381;for(const c of String(s))h=((h<<5)+h+c.charCodeAt(0))>>>0;return h.toString(36)};
function magWanted(list,anyStatus,force){
  const from=String((SET&&SET.mgAutoOd)||"");const want={},prob=[],noBom=new Set();let used=0;
  if(!from||(!force&&!mgOpt("nalog")))return{want,prob,noBom,used};
  if(mgOpt("kad")==="rad")anyStatus=true;
  for(const o of (list||orders)){
    if(String(o.date||"")<from)continue;
    const segs=(o.segments&&o.segments.length)?o.segments:[{tip:"trapez",items:o.items||[]}];
    for(const sg of segs){
      const st=sg.status||(o.status==="u_radu"?"u_radu":"zavrsen");if(!anyStatus&&st!=="zavrsen")continue;
      for(const it of (sg.items||[])){
        if(!it||!String(it.vrsta||"").trim())continue;
        const tip=it.tip||sg.tip||"trapez",p=prices.find(x=>nrm(x.naziv)===nrm(it.vrsta)&&(x.grupa||"trapez")===(sg.tip||tip))||prices.find(x=>nrm(x.naziv)===nrm(it.vrsta));
        const bom=p&&magSast.find(x=>x.id===p.id);
        if(!bom||!(bom.lines||[]).length){noBom.add(String(it.vrsta).trim());continue}
        let q=Number.isFinite(Number(it.m2))&&it.m2!==""&&it.m2!=null?num(it.m2):rowM2({...it,tip});
        if(!(q>0))continue;
        for(const l of bom.lines){
          const a=magArt.find(x=>x.id===l.artikal);if(!a){prob.push("Sastavnica „"+bom.naziv+"“ koristi obrisan artikal.");continue}
          const boja=a.poBoji?String(it.boja||"").trim():"";
          if(a.poBoji&&!boja){prob.push("Nalog "+o.no+"/"+o.year+": stavka „"+it.vrsta+"“ nema boju.");continue}
          const deb=a.poDeb?(l.mod==="deb"?(it.deb?magDeb(it.deb):magDefDeb(it.boja)):magDeb(l.deb)):"";
          if(a.poDeb&&!deb){prob.push("Sastavnica „"+bom.naziv+"“: za materijal „"+a.naziv+"“ nije izabrana "+magVar(a).naz.toLowerCase()+".");continue}
          const per=l.mod==="deb"?(STEEL*magNum(deb)*magNum(l.razv)/(magNum(l.kor)||magNum(l.razv))):magNum(l.kol);
          const kol=q*per;if(!(kol>0))continue;
          const id="nl_"+oid(o)+"_"+a.id+"_"+magHash(boja+"|"+deb);
          const w=want[id]||(want[id]={id,artikal:a.id,boja,deb,kol:0,datum:String(o.date||today()),nalogId:oid(o),nap:"Nalog "+o.no+"/"+o.year+" – automatski ("+(o.customer||"")+")"});
          w.kol+=kol;used++;
        }
      }
    }
  }
  Object.values(want).forEach(w=>w.kol=r3(w.kol));
  return{want,prob:[...new Set(prob)],noBom,used};
}
/* Gotova roba / trgovačka roba: stavke otpremnica koje su u cenovniku povezane sa artiklom koji vodi stanje skidaju se sa magacina.
   Artikli koji nastaju iz naloga (trapezni lim, sastavnice) se ne skidaju ponovo – oni nemaju stanje (zaliha:false). */
const OJM={"komad":"kom","metar":"m","m²":"m²","set":"set","kg":"kg","pak":"pak"};
function magWantedOtp(){
  const from=String((SET&&SET.mgAutoOd)||"");const want={},prob=[];
  if(!from||!mgOpt("otpr"))return{want,prob};
  for(const x of otpr){
    if(String(x.date||"")<from)continue;
    for(const l of (x.lines||[])){
      const nm=String(l.vrsta||"").trim();if(!nm)continue;
      const p=prices.find(z=>nrm(z.naziv)===nm.toLowerCase()||nrm(z.naziv)===nrm(nm));
      const a=p&&p.artikal?magArt.find(z=>z.id===p.artikal):null;
      if(!a||!magTracked(a))continue;
      const q=num(l.kolicina);if(!(q>0))continue;
      const ju=OJM[l.jm||"m²"]||l.jm;
      if(ju!==a.jm){prob.push("Otpremnica "+x.no+"/"+x.year+": „"+nm+"“ je u jedinici „"+(l.jm||"")+"“, a artikal u Magacinu vodi "+a.jm+" – nije skinuto.");continue}
      const boja=a.poBoji?String(l.boja||"").trim():"";
      if(a.poBoji&&!boja){prob.push("Otpremnica "+x.no+"/"+x.year+": stavka „"+nm+"“ nema boju – nije skinuto.");continue}
      const id="ot_"+x.year+"_"+x.no+"_"+a.id+"_"+magHash(boja);
      const w=want[id]||(want[id]={id,artikal:a.id,boja,deb:"",kol:0,datum:x.date,otpId:x.year+"_"+x.no,nap:"Otpremnica "+x.no+"/"+x.year+" – automatski ("+(x.customer||"")+")"});
      w.kol+=q;
    }
  }
  Object.values(want).forEach(w=>w.kol=r3(w.kol));
  return{want,prob:[...new Set(prob)]};
}
async function magReconcile(){
  if(!db||ROLE!=="vlasnik"||!MAG_NEED.every(k=>magLoad[k]))return;
  if(magRecBusy){magRecAgain=true;return}
  magRecBusy=true;
  try{
    const W=magWanted(),ex=magKret.filter(k=>k.auto==="nalog");let n=0;
    if(!orders.length&&ex.length){magRecInfo={...W,msg:"Nalozi nisu učitani – preskačem usklađivanje."};return}
    for(const w of Object.values(W.want)){
      const e=ex.find(k=>k.id===w.id);
      if(!e){await db.collection("kretanja").doc(w.id).set({artikal:w.artikal,boja:w.boja,deb:w.deb,datum:w.datum,tip:"izlaz",kol:-w.kol,nap:w.nap,auto:"nalog",nalogId:w.nalogId,ts:Date.now()});n++}
      else if(Math.abs(magNum(e.kol)+w.kol)>0.0005||e.nap!==w.nap||e.datum!==w.datum){await db.collection("kretanja").doc(w.id).set({...stripId(e),kol:-w.kol,nap:w.nap,datum:w.datum});n++}
    }
    for(const e of ex){if(!W.want[e.id]){await db.collection("kretanja").doc(e.id).delete();n++}}
    const O=magWantedOtp(),eo=magKret.filter(k=>k.auto==="otpremnica");
    for(const w of Object.values(O.want)){
      const e=eo.find(k=>k.id===w.id);
      if(!e){await db.collection("kretanja").doc(w.id).set({artikal:w.artikal,boja:w.boja,deb:"",datum:w.datum,tip:"izlaz",kol:-w.kol,nap:w.nap,auto:"otpremnica",otpremnicaId:w.otpId,ts:Date.now()});n++}
      else if(Math.abs(magNum(e.kol)+w.kol)>0.0005||e.nap!==w.nap||e.datum!==w.datum){await db.collection("kretanja").doc(w.id).set({...stripId(e),kol:-w.kol,nap:w.nap,datum:w.datum});n++}
    }
    for(const e of eo){if(!O.want[e.id]){await db.collection("kretanja").doc(e.id).delete();n++}}
    magRecInfo={...W,prob:[...W.prob,...O.prob],changed:n};
  }catch(x){magRecInfo={want:{},prob:[],noBom:new Set(),used:0,msg:"Usklađivanje nije uspelo: "+(x.message||x.code||"greška")}}
  finally{magRecBusy=false;magRecShow();if(magRecAgain){magRecAgain=false;magRecSoon()}}
}
const stripId=({id,...d})=>d;
function magRecShow(){
  const e=$("saInfo");if(!e)return;const from=String((SET&&SET.mgAutoOd)||"");
  if(document.activeElement!==$("saAutoOd"))$("saAutoOd").value=from;
  if(!from){e.innerHTML='<span style="color:var(--mu)">Automatsko skidanje je isključeno.</span>';return}
  const I=magRecInfo;if(!I){e.textContent="Usklađivanje…";return}
  const cnt=magKret.filter(k=>k.auto==="nalog"||k.auto==="otpremnica").length;
  e.innerHTML=`Automatsko skidanje je uključeno od ${fmtDate(from)} Skinuto: <b>${cnt}</b> redova izlaza.`+(I.msg?` <span style="color:var(--rd,#c0392b)">${esc(I.msg)}</span>`:"")
   +(I.noBom&&I.noBom.size?`<div style="color:#b9770e">⚠ Završene stavke bez sastavnice (ništa se ne skida): ${[...I.noBom].map(esc).join(", ")}.</div>`:"")
   +(I.prob&&I.prob.length?`<div style="color:var(--rd,#c0392b)">⚠ ${I.prob.map(esc).join("<br>⚠ ")}</div>`:"");
}
(function(){
  if(!$("saAutoSave"))return;
  $("saAutoSave").onclick=async()=>{
    const v=$("saAutoOd").value;
    if(v&&!(await ask("Od datuma "+fmtDate(v)+" program će automatski skidati materijal sa završenih grupa naloga i sa otpremnica (gotova roba). Nastaviti?")))return;
    try{await saveSet({mgAutoOd:v});magRecInfo=null;magRecShow();magRecSoon()}catch(x){$("saInfo").textContent="Čuvanje nije uspelo."}
  };
})();

/* Provera pri čuvanju naloga: da li ima dovoljno materijala (po boji i debljini) za ceo nalog.
   Slobodno stanje = trenutno stanje + materijal koji je ovaj nalog već skinuo. Samo upozorenje. */
function magStockWarn(o){
  if(!(SET&&SET.mgAutoOd)||!magArt.length||!mgOpt("warn"))return[];
  const W=magWanted([o],true,true),id=oid(o),by=magCalc(),out=[];
  for(const w of Object.values(W.want)){
    const a=magArt.find(x=>x.id===w.artikal);if(!a)continue;
    const own=magKret.filter(k=>k.auto==="nalog"&&k.nalogId===id&&k.artikal===w.artikal&&(k.boja||"")===w.boja&&(a.poDeb?magDeb(k.deb)===magDeb(w.deb):true)).reduce((t,k)=>t-magNum(k.kol),0);
    const s=by[magKey(a.id,w.boja,a.poDeb?magDeb(w.deb):"")],free=r3((s?s.kol:0)+own);
    if(w.kol>free+0.0005)out.push(a.naziv+(w.boja?" "+w.boja:"")+(w.deb?" "+debTxt(w.deb)+" "+magVar(a).jed:"")+": treba "+fmt(w.kol)+" "+a.jm+", na stanju "+fmt(Math.max(0,free))+" "+a.jm);
  }
  return out;
}

/* Trošak materijala jedne stavke naloga: količine iz sastavnice × prosečna nabavna cena iz Magacina (trenutna).
   Vraća {cost, miss} – miss: lista razloga zbog kojih trošak nije potpun (nema sastavnice, nema nabavne cene…). */
function magItemCost(it,tip,by){
  const p=prices.find(x=>nrm(x.naziv)===nrm(it.vrsta)&&(x.grupa||"trapez")===tip)||prices.find(x=>nrm(x.naziv)===nrm(it.vrsta));
  const bom=p&&magSast.find(x=>x.id===p.id);
  if(!bom||!(bom.lines||[]).length)return{cost:0,miss:["sastavnica"]};
  let q=Number.isFinite(Number(it.m2))&&it.m2!==""&&it.m2!=null?num(it.m2):rowM2({...it,tip});
  if(!(q>0))return{cost:0,miss:[]};
  let cost=0;const miss=[];
  for(const l of bom.lines){
    const a=magArt.find(x=>x.id===l.artikal);if(!a)continue;
    const boja=a.poBoji?String(it.boja||"").trim():"";
    const deb=a.poDeb?(l.mod==="deb"?(it.deb?magDeb(it.deb):magDefDeb(it.boja)):magDeb(l.deb)):"";
    const per=l.mod==="deb"?(STEEL*magNum(deb)*magNum(l.razv)/(magNum(l.kor)||magNum(l.razv))):magNum(l.kol);
    const st=by[magKey(a.id,boja,deb)];
    if(!st||!(st.avg>0)){miss.push("nabavna cena: "+a.naziv+(boja?" "+boja:""));continue}
    cost+=q*per*st.avg;
  }
  return{cost,miss};
}

/* da li proizvod ima u sastavnici materijal „po debljini lima“ (tada se na stavci naloga može izabrati debljina) */
function bomHasDeb(vrsta,tip){
  const p=prices.find(x=>nrm(x.naziv)===nrm(vrsta)&&(x.grupa||"trapez")===tip)||prices.find(x=>nrm(x.naziv)===nrm(vrsta));
  const b=p&&magSast.find(x=>x.id===p.id);return !!(b&&(b.lines||[]).some(l=>l.mod==="deb"));
}
