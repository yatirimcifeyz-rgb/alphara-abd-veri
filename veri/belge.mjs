// companyfacts'ta (SEC'in hazır derlemesi) olmayan raporların kendi XBRL belgesinden tamamlanması.
// Bazı şirketlerin raporu (ana ortaklık ile bağlı ortaklıkların ortak verdiği 10-Q/10-K: DUK, NEE, SO, PLD, REG…) derlemeye girmeyebiliyor;
// aynı sayılar raporun XBRL belgesinde (…_htm.xml) var. Belgedeki boyutsuz kayıtlar ana şirketin konsolide tutarlarıdır.
const FORM=/^10-[KQ](\/A)?$/;
// XBRL belgesi → [{ns, etiket, birim, start, end, val}] (yalnız verilen CIK'in boyutsuz sayısal kayıtları)
export function belgeOku(xml,cik){const C=new Map(),B=new Map(),L=[];
  for(const m of xml.matchAll(/<(?:\w+:)?context\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/(?:\w+:)?context>/g)){const g=m[2],id=g.match(/<(?:\w+:)?identifier\b[^>]*>\s*0*(\d+)\s*</);if(/<(?:\w+:)?(?:segment|scenario)\b/.test(g)||!id||+id[1]!=+cik)continue;
    const al=e=>g.match(new RegExp("<(?:\\w+:)?"+e+">\\s*(\\d{4}-\\d\\d-\\d\\d)"))?.[1],end=al("endDate")||al("instant");if(end)C.set(m[1],{start:al("startDate"),end})}
  for(const m of xml.matchAll(/<(?:\w+:)?unit\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/(?:\w+:)?unit>/g))B.set(m[1],[...m[2].matchAll(/<(?:\w+:)?measure>\s*(?:[\w-]+:)?([\w-]+)\s*</g)].map(x=>x[1]).join("/"));
  for(const m of xml.matchAll(/<(us-gaap|dei):(\w+)\b([^>]*)>\s*(-?[\d.]+(?:[eE][-+]?\d+)?)\s*<\/\1:\2>/g)){const c=C.get(m[3].match(/contextRef="([^"]+)"/)?.[1]),b=B.get(m[3].match(/unitRef="([^"]+)"/)?.[1]);if(!c||!b||!isFinite(+m[4]))continue;L.push({ns:m[1],etiket:m[2],birim:b,...(c.start?{start:c.start}:{}),end:c.end,val:+m[4]})}
  return L}
export const sonDonem=F=>{let s="";for(const et of ["Assets","StockholdersEquity"])for(const L of Object.values(F?.facts?.["us-gaap"]?.[et]?.units||{}))for(const x of L)if(x.end>s&&FORM.test(x.form||""))s=x.end;return s};
// submissions yanıtında, derlemenin son döneminden sonraki raporlar (eskiden yeniye)
export function eksikRapor(J,son){const R=J?.filings?.recent,L=[];for(let i=0;i<(R?.form?.length||0);i++)if((R.form[i]=="10-Q"||R.form[i]=="10-K")&&R.reportDate[i]>son)L.push({form:R.form[i],end:R.reportDate[i],filed:R.filingDate[i],accn:R.accessionNumber[i],belge:R.primaryDocument[i]});return L.sort((a,b)=>a.end.localeCompare(b.end))}
export function ekle(F,L,r){let n=0;for(const x of L){const u=((((F.facts[x.ns]||={})[x.etiket]||={units:{}}).units)[x.birim]||=[]);u.push({...(x.start?{start:x.start}:{}),end:x.end,val:x.val,form:r.form,filed:r.filed,accn:r.accn});n++}return n}
// Rapordan tamamlama haftada bir yapılır; aradaki gecelerde derleme hâlâ gerideyse tamamlanmış dosya korunur (yoksa eklenen dönem kaybolurdu)
export const korunur=(eski,F,ek)=>!ek.length&&!!eski?.belge?.length&&[...eski.belge].sort().at(-1)>sonDonem(F);
// F'yi yerinde tamamlar; al(url, "json"|"text") → içerik ya da null. Dönüş: eklenen dönemler
export async function raporTamamla(F,cik,al){const son=sonDonem(F);if(!son||Date.now()-Date.parse(son)<125*864e5||!F.facts["us-gaap"])return [];
  const J=await al("https://data.sec.gov/submissions/CIK"+String(cik).padStart(10,"0")+".json","json"),ek=[];
  for(const r of eksikRapor(J,son).slice(-6)){const kok="https://www.sec.gov/Archives/edgar/data/"+cik+"/"+r.accn.replace(/-/g,"")+"/";let x=await al(kok+r.belge.replace(/\.htm$/,"_htm.xml"),"text");
    if(!x){const d=await al(kok+"index.json","json"),a=d?.directory?.item?.map(i=>i.name).find(n=>/_htm\.xml$/.test(n));if(a)x=await al(kok+a,"text")}
    if(x&&ekle(F,belgeOku(x,cik),r)>50)ek.push(r.end)}
  return ek}
