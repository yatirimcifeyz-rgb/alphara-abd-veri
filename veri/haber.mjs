// SEC EDGAR şirket bildirimleri (submissions) → data/haber.json
//   haber : son GUN günün 8-K (önemli olay), 10-Q (çeyrek raporu) ve 10-K (yıllık rapor) bildirimleri
//           [sembol, gün (1970'ten beri), form, 8-K madde kodları ("2.02,9.01"), erişim no, ana belge, kabul zamanı ms]
//   kazanc: { sembol: [son 12 kâr açıklaması günü] } — 8-K madde 2.02 ("Results of Operations"); yoksa 10-Q/10-K günleri
//           Uygulama bunlardan bir sonraki bilanço gününü TAHMİN eder (geçen yılın aynı çeyreği + 52 hafta).
// Ortam: SEC_UA, CIKTI, HABER_GUN (varsayılan 60), SEC_SURE (dk)
import fs from "node:fs";import path from "node:path";
const CIKTI=process.env.CIKTI||"data",UA=process.env.SEC_UA||"AlpharaVeri iletisim@example.com",GUN=+(process.env.HABER_GUN||60);
const T0=Date.now(),SURE=+(process.env.SEC_SURE||10)*60e3,bekle=ms=>new Promise(r=>setTimeout(r,ms));
const oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(CIKTI,f),"utf8"))}catch(e){return null}};
const yaz=(f,o)=>{const p=path.join(CIKTI,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(o))};
const gunNo=t=>Math.floor(Date.parse(t)/864e5);
export const FORMLAR=new Set(["8-K","8-K/A","10-Q","10-K","10-Q/A","10-K/A"]);
// Bir şirketin submissions JSON'undan satırlar (saf fonksiyon; test edilebilir)
export function ayikla(s,J,bugun,gun=GUN){const R=J?.filings?.recent;if(!R?.form)return {haber:[],kazanc:[]};const haber=[],k202=[],rap=[];
  for(let i=0;i<R.form.length;i++){const f=R.form[i],g=gunNo(R.filingDate[i]);if(!FORMLAR.has(f)||!(g>0))continue;const it=R.items?.[i]||"";
    if(f=="8-K"&&/\b2\.02\b/.test(it))k202.push(g);if(f=="10-Q"||f=="10-K")rap.push(g);
    if(bugun-g<=gun)haber.push([s,g,f,it,R.accessionNumber[i],R.primaryDocument?.[i]||"",Date.parse(R.acceptanceDateTime?.[i]||"")||g*864e5])}
  const k=(k202.length>=4?k202:rap).sort((a,b)=>b-a);const kaz=[];for(const g of k)if(!kaz.length||kaz.at(-1)-g>20)kaz.push(g);// aynı dönemin tekrarları (8-K/A, ek bildirim) atılır
  return {haber,kazanc:kaz.slice(0,12)}}
if(process.argv[1]&&process.argv[1].endsWith("haber.mjs")){
  const M=oku("meta.json");if(!M?.liste?.length){console.error("meta.json yok");process.exit(1)}
  const LISTE=[...M.liste,...(M.ndx?.liste||[]).filter(h=>!M.liste.some(x=>x.s==h.s))];// S&P 500 + yalnız Nasdaq 100'dekiler
  const L=LISTE.filter(h=>h.cik),bugun=Math.floor(Date.now()/864e5),eski=oku("haber.json")||{},haber=[],kazanc={},hata=[];let n=0;
  const al=async u=>{for(let i=0;i<3;i++){try{const r=await fetch(u,{headers:{"User-Agent":UA,"Accept-Encoding":"gzip, deflate"},signal:AbortSignal.timeout(30000)});if(r.ok)return await r.json();if(r.status==404)return null;if(r.status==403)throw new Error("SEC 403");await bekle(1500*(i+1))}catch(e){if(/403/.test(e.message))throw e;await bekle(1500*(i+1))}}throw new Error("indirilemedi")};
  let i=0,dur=0;await Promise.all(Array.from({length:3},async()=>{while(i<L.length){const h=L[i++];if(dur||Date.now()-T0>SURE){if(eski.kazanc?.[h.s])kazanc[h.s]=eski.kazanc[h.s];haber.push(...(eski.haber||[]).filter(x=>x[0]==h.s&&bugun-x[1]<=GUN));continue}const t0=Date.now();
    try{const J=await al("https://data.sec.gov/submissions/CIK"+String(h.cik).padStart(10,"0")+".json");if(J){const o=ayikla(h.s,J,bugun);haber.push(...o.haber);if(o.kazanc.length)kazanc[h.s]=o.kazanc;n++}else hata.push(h.s+": yok")}
    catch(e){hata.push(h.s+": "+e.message);if(/403/.test(e.message))dur=1}
    await bekle(Math.max(0,350-(Date.now()-t0)))}}));
  haber.sort((a,b)=>b[6]-a[6]);
  if(n<L.length*0.5&&eski.haber?.length){console.log(`SEC bildirimleri: yalnızca ${n}/${L.length} alındı, eski dosya korunuyor`);process.exit(0)}
  yaz("haber.json",{guncel:new Date().toISOString(),gun:GUN,alan:["s","gun","form","madde","erisim","belge","ms"],haber,kazanc,hata:hata.slice(0,30)});
  console.log(`SEC bildirimleri: ${n}/${L.length} şirket, ${haber.length} bildirim, kâr takvimi ${Object.keys(kazanc).length} şirket, hata ${hata.length}`);
}
