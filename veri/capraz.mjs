// ABD verisinin ikinci bağımsız kaynakla karşılaştırması (haftada bir, cumartesi; veri.yml). Veriyi değiştirmez, data/capraz.json yazar; denetim.mjs sonucu gösterir.
//  1) Fiyat: Yahoo kapanışı ↔ Nasdaq günlük geçmişi (bölünmeye göre düzeltilmiş). İki kaynak şirket bölünmelerini (spin-off) farklı düzeltir; bu fark günler boyunca
//     sabit bir orandır ve "sabit oran" diye ayrı sayılır. Geri kalan, tek tek günlerde %1'den büyük farklar uyumsuzluktur.
//  2) Temettü: son 12 ayın toplamı, Yahoo ↔ Nasdaq.
//  3) Bilanço: son 4 yılın satışı ve net kârı, SEC ↔ Nasdaq'ın finansal tabloları.
// Ortam: CIKTI, CAPRAZ_YIL (kaç yıllık fiyat; varsayılan 1), CAPRAZ_SURE (dk), CAPRAZ_SEM (virgülle, yalnız bu hisseler)
import fs from "node:fs";import path from "node:path";import {pathToFileURL} from "node:url";import {nasdaqOku} from "./denetim.mjs";
const C=process.env.CIKTI||"data",GUN=864e5,YIL=+(process.env.CAPRAZ_YIL||1),SURE=+(process.env.CAPRAZ_SURE||20)*60e3,T0=Date.now(),bekle=ms=>new Promise(r=>setTimeout(r,ms));
const oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(C,f),"utf8"))}catch(e){return null}},ad=s=>s.replace(/[^A-Za-z0-9.-]/g,"_"),g2=g=>new Date(g*GUN).toISOString().slice(0,10),med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
async function al(u){let son="";for(let i=0;i<3;i++){try{const r=await fetch(u,{headers:{"User-Agent":UA,Accept:"application/json"},signal:AbortSignal.timeout(30000)});if(r.ok)return await r.json();son="HTTP "+r.status}catch(e){son=e.message}await bekle(2000*(i+1))}throw new Error(son)}
// A: [[gün, kapanış]] bizim · N: Nasdaq satırları. Dönüş: {n: ortak gün, fark: [[gün, bizim, nasdaq, oran]] tek günlük uyumsuzluklar, oran: [[başlangıç günü, oran]] sabit oranlı dönemler}
export function fiyatKarsi(A,N){const M=new Map(A),O=N.filter(r=>M.get(r[0])>0&&r[4]>0).sort((a,b)=>a[0]-b[0]).map(r=>[r[0],M.get(r[0]),r[4],M.get(r[0])/r[4]]),fark=[],oran=[];
  // Düzey: çevredeki 21 günün ortanca oranı. Gün, düzeyinden %1'den çok saparsa uyumsuz
  O.forEach((x,i)=>{const d=med(O.slice(Math.max(0,i-10),i+11).map(z=>z[3]));if(Math.abs(x[3]/d-1)>0.01)fark.push([x[0],x[1],x[2],Math.round(x[3]/d*1e4)/1e4]);
    const son=oran.at(-1);if(!son||Math.abs(d/son[1]-1)>0.012)oran.push([x[0],Math.round(d*1e4)/1e4])});
  return {n:O.length,fark,oran:oran.filter(x=>Math.abs(x[1]-1)>0.012)}}
const say=v=>{const s=String(v??""),n=+s.replace(/[$,()\s-]/g,"");return !s||s=="--"||!isFinite(n)?null:(/^\(|^-/.test(s.trim())?-n:n)};
// Nasdaq finansal tablosu (tutarlar bin dolar) → Map("yıl-ay" → {satis, kar})
export function tabloOku(j){const t=j?.data?.incomeStatementTable,h=t?.headers||{},m=new Map(),bul=re=>t?.rows?.find(r=>re.test(r.value1||""));const S=bul(/^total revenue/i),K=bul(/^net income$/i)||bul(/^net income applicable/i);
  for(const k of ["value2","value3","value4","value5"]){const d=String(h[k]||"").match(/(\d+)\/(\d+)\/(\d{4})/);if(d)m.set(d[3]+"-"+d[1].padStart(2,"0"),{satis:say(S?.[k])==null?null:say(S[k])*1e3,kar:say(K?.[k])==null?null:say(K[k])*1e3})}return m}
export function temettuTop(j,bas,son){const L=j?.data?.dividends?.rows||[];let t=0;for(const r of L){const m=String(r.exOrEffDate).match(/(\d+)\/(\d+)\/(\d{4})/);if(!m)continue;const g=Date.UTC(+m[3],m[1]-1,+m[2])/GUN;if(g>bas&&g<=son)t+=say(r.amount)||0}return t}
if(process.argv[1]&&import.meta.url==pathToFileURL(process.argv[1]).href){
  const M=oku("meta.json"),S=oku("son.json").h,sec=process.env.CAPRAZ_SEM?.split(","),L=[...new Set([...M.liste,...(M.ndx?.liste||[])].map(h=>h.s))].filter(s=>!sec||sec.includes(s));
  const R={t:new Date().toISOString(),yil:YIL,hisse:0,gun:0,farkGun:0,fark:[],oran:[],bilSay:0,satis:[],kar:[],temSay:0,temettu:[],hata:[]};let i=0;
  await Promise.all(Array.from({length:4},async()=>{while(i<L.length&&Date.now()-T0<SURE){const s=L[i++],k=encodeURIComponent(s),x=oku("f/"+ad(s)+".json"),y=S[ad(s)]||{t:[],c:[]};if(!x)continue;const A=[...x.t.map((t,j)=>[t,x.c[j]]),...y.t.map((t,j)=>[t,y.c[j]])],son=A.at(-1)[0],bas=son-Math.round(YIL*365.25);
    try{const N=nasdaqOku(await al(`https://api.nasdaq.com/api/quote/${k}/historical?assetclass=stocks&limit=9999&fromdate=${g2(bas)}&todate=${g2(son)}`)),z=fiyatKarsi(A,N);if(!z.n)R.hata.push(s+": Nasdaq fiyatı boş");else{R.hisse++;R.gun+=z.n;R.farkGun+=z.fark.length;if(z.fark.length)R.fark.push([s,z.fark.length,...z.fark.slice(0,4).map(f=>[g2(f[0]),f[1],f[2]])]);if(z.oran.length)R.oran.push([s,...z.oran.slice(0,6).map(o=>[g2(o[0]),o[1]])])}}catch(e){R.hata.push(s+" fiyat: "+e.message)}
    try{const n=temettuTop(await al(`https://api.nasdaq.com/api/quote/${k}/dividends?assetclass=stocks`),son-365,son),b=x.d.filter(d=>d[0]>son-365&&d[0]<=son).reduce((p,d)=>p+d[1],0);if(n>0&&!x.b.some(z=>z[0]>son-400)){R.temSay++;// Nasdaq yalnız kendi borsasındakileri veriyor ve bölünmeye göre düzeltmiyor
      if(Math.abs(n-b)>Math.max(0.02,b*0.05))R.temettu.push([s,Math.round(b*1e3)/1e3,Math.round(n*1e3)/1e3])}}catch(e){R.hata.push(s+" temettü: "+e.message)}
    const t=oku("t/"+ad(s)+".json");if(t?.a)try{const T=tabloOku(await al(`https://api.nasdaq.com/api/company/${k}/financials?frequency=1`));for(const [d,v] of T)for(const [a,kl] of [["satis","TotalRevenue"],["kar","NetIncome"]]){const b=(t.a[kl]||[]).find(z=>z[0].slice(0,7)==d||Math.abs(Date.parse(z[0])-Date.parse(d+"-28"))<12*GUN)?.[1];if(b==null||v[a]==null)continue;R.bilSay++;if(Math.abs(b-v[a])>Math.max(2e6,Math.abs(v[a])*0.05))R[a].push([s,d,Math.round(b/1e6),Math.round(v[a]/1e6)])}}catch(e){R.hata.push(s+" bilanço: "+e.message)}
    await bekle(250)}}));
  for(const k of ["fark","oran","satis","kar","temettu"])R[k].sort((a,b)=>a[0]<b[0]?-1:1);R.hataSay=R.hata.length;R.hata=R.hata.slice(0,30);fs.writeFileSync(path.join(C,"capraz.json"),JSON.stringify(R));
  console.log(`Çapraz kontrol: ${R.hisse}/${L.length} hisse, ${R.gun} gün, uyumsuz ${R.farkGun} gün (${R.fark.length} hisse) · bilanço ${R.bilSay} tutar, satış farkı ${R.satis.length}, kâr farkı ${R.kar.length} · temettü ${R.temSay}, fark ${R.temettu.length} · hata ${R.hataSay} · ${((Date.now()-T0)/60e3).toFixed(1)} dk`)}
