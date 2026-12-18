// Tanı: verilen CIK'lerin companyfacts'inde en son dönemi olan etiketleri ve formları yazdırır
const UA=process.env.SEC_UA||"AlpharaVeri iletisim@example.com";
for(const c of (process.env.CIKLER||"").split(",").filter(Boolean)){const r=await fetch("https://data.sec.gov/api/xbrl/companyfacts/CIK"+c.padStart(10,"0")+".json",{headers:{"User-Agent":UA}});const F=await r.json();
  const L=[];for(const [ns,o] of Object.entries(F.facts))for(const [et,v] of Object.entries(o))for(const [u,A] of Object.entries(v.units)){const s=A.reduce((p,x)=>x.end>p.end?x:p,A[0]);L.push([s.end,ns+":"+et,u,s.form,s.filed,s.fp,s.start||""])}
  L.sort((a,b)=>b[0].localeCompare(a[0]));console.log("== "+c+" "+F.entityName);console.log(L.slice(0,25).map(x=>x.join(" ")).join("\n"));
  const S=await (await fetch("https://data.sec.gov/submissions/CIK"+c.padStart(10,"0")+".json",{headers:{"User-Agent":UA}})).json();const R=S.filings.recent;console.log("son başvurular:",R.form.slice(0,12).map((f,i)=>f+"@"+R.filingDate[i]+"("+R.reportDate[i]+")").join(" "))}
