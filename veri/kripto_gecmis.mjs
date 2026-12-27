// Alphara kripto geçmiş evreni: Binance'te USDT paritesi açılmış bütün coinlerin (borsadan silinenler dahil) haftalık kapanışı ve dolar hacmi
// Üretir: data/kripto/gecmis.json {t:[hafta başı günleri, pazartesi], h:{SEMBOL:{i:ilk hafta sırası, c:[kapanış], v:[haftalık hacim, mn $], son?:1 (işlem görmüyor)}}, ad, kesik}
// Neden: hafta.json yalnızca bugün ilk 100'de olan coinleri tutar; batanlar (LUNA, FTT...) olmayınca model portföy testi olduğundan iyi görünür.
// Burada seçim o haftanın işlem gören coinlerinden yapılabilir; coin silinince son fiyatından satılmış sayılır.
// Kaynak: data-api.binance.vision (1w mumlar, pazartesi açılış, UTC). BTC'nin Ağustos 2017 öncesi Yahoo Finance'tan.
import fs from "node:fs";import path from "node:path";
const CIKTI=process.env.CIKTI||"data/kripto",UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36",API="https://data-api.binance.vision/api/v3/";
const bekle=ms=>new Promise(r=>setTimeout(r,ms));
async function getR(url,den=4,uzun=20000){let son="";for(let i=0;i<den;i++){try{const r=await fetch(url,{headers:{"User-Agent":UA,Accept:"application/json"},signal:AbortSignal.timeout(30000)});if(r.ok)return await r.json();if(r.status==400||r.status==404)return null;son="HTTP "+r.status;if(r.status==429||r.status==418)await bekle(uzun*(i+1))}catch(e){son=e.message}await bekle(1500*(i+1))}throw new Error(url.slice(0,90)+" ("+son+")")}
// Kripto para olmayanlar: sabit coinler, itibari paralar, altın tokenleri, başka coinin sarılmış hali
const HARIC=new Set("USDC BUSD TUSD USDP PAX USDS USDSB FDUSD DAI UST USTC SUSD EUR EURI AEUR GBP AUD TRY BRL RUB UAH BIDR IDRT NGN ZAR BKRW BVND VAI USD1 XUSD USDE BFUSD RLUSD RWUSD FRAX USDD U KRW PAXG XAUT WBTC WBETH BETH WETH STETH BNSOL WNXM BTCST LDUSDT".split(" "));
const kaldiracli=s=>/^(.{2,}|)(UP|DOWN|BULL|BEAR)$/.test(s)&&!["JUP","SUP","SYRUP","PUMPUP"].includes(s);
// Fiyatın birimi değişen coinler (token bölünmesi: bir haftada büyük düşüş gibi görünür ama kayıp değildir). [sembol, yeni birimin ilk haftası, eski fiyatın böleni]
const BIRIM=[["SUN","2021-06-14",1000],["QUICK","2023-07-17",1000],["BNX","2023-02-20",100],["STRAX","2024-03-25",10],["VIDT","2022-11-07",10],["COCOS","2021-01-18",1/1000],["DREP","2021-03-29",1/100]].map(([s,g,k])=>[s,Math.floor((Date.parse(g)/864e5+3)/7),k]);
// Tokenleştirilmiş hisse ve fonlar (AAPLB, TSLAB, SPYB...): 2025 ortasından sonra açılan, B ile biten pariteler; kripto para değildir
const hisseTokeni=(s,ilk)=>/^[A-Z0-9]{2,}B$/.test(s)&&!["YB"].includes(s)&&ilk>=Math.floor((Date.parse("2025-06-01")/864e5+3)/7);
const r6=v=>v>=1000?Math.round(v*100)/100:v>=1?Math.round(v*1e4)/1e4:Number(v.toPrecision(6));
const bugun=Math.floor(Date.now()/864e5),hf=g=>Math.floor((g+3)/7);
const bilgi=await getR(API+"exchangeInfo?permissions=SPOT&showPermissionSets=false").catch(()=>null)||await getR(API+"exchangeInfo");
const L=(bilgi?.symbols||[]).filter(x=>x.quoteAsset=="USDT").map(x=>({s:x.baseAsset,d:x.status})).filter(x=>!HARIC.has(x.s)&&!kaldiracli(x.s)&&/^[A-Z0-9]+$/.test(x.s));
if(L.length<300){console.error("Binance listesi eksik: "+L.length);process.exit(1)}
const W={},hata=[],not=[],kesik={};let i=0;
await Promise.all(Array.from({length:6},async()=>{while(i<L.length){const x=L[i++];try{const j=await getR(`${API}klines?symbol=${x.s}USDT&interval=1w&limit=1000`);if(!j?.length)continue;
  // Son mum bitmemiş olabilir; uygulama bitmeyen haftayı kullanmaz
  W[x.s]={d:x.d,A:j.filter(k=>+k[4]>0&&+k[7]>0).map(k=>[hf(Math.floor(k[0]/864e5)),+k[4],+k[7]/1e6])}}catch(e){hata.push(x.s+": "+e.message)}}}));
if(hata.length>L.length*0.05){console.error("Çok hata: "+hata.length,hata.slice(0,3));process.exit(1)}
// BTC'nin Binance öncesi (Yahoo günlük, haftalığa çevrilir)
let eski=null;try{eski=JSON.parse(fs.readFileSync(path.join(CIKTI,"gecmis.json"),"utf8"))}catch(e){}
if(W.BTC?.A.length){const w0=W.BTC.A[0][0],E=eski?.h?.BTC;let on=E?E.c.map((c,k)=>[hf(eski.t[E.i+k]),c,E.v[k]]).filter(x=>x[0]<w0):[];
  // Bu kısım değişmez: bir kez alınınca önceki dosyadan taşınır
  if(on.length<100)for(const u of ["https://query1.finance.yahoo.com/v8/finance/chart/BTC-USD?period1=1410825600&period2=1503014400&interval=1d","https://query2.finance.yahoo.com/v8/finance/chart/BTC-USD?period1=1410825600&period2=1503014400&interval=1d","https://lingering-king-1c1d.yatirimcifeyz.workers.dev/chart/BTC-USD?range=10y&interval=1d"]){try{const j=await getR(u,2,3000),R=j?.chart?.result?.[0],Q=R?.indicators.quote[0],m=new Map();
    R?.timestamp.forEach((t,k)=>{if(Q.close[k]==null||t>=1503014400)return;const w=hf(Math.floor(t/86400)),o=m.get(w)||[w,0,0];o[1]=Q.close[k];o[2]+=(Q.volume[k]||0)/1e6;m.set(w,o)});
    on=[...m.values()].filter(x=>x[0]<w0).sort((a,b)=>a[0]-b[0]);if(on.length)break}catch(e){hata.push("BTC Yahoo: "+e.message)}}
  W.BTC.A=[...on,...W.BTC.A]}
// Aynı sembolde yeni token (LUNA 2.0) ya da birleştirme (1000 eski = 1 yeni): fiyat bir haftada 20 kattan çok artarsa ya da 3 haftadan uzun ara varsa seri kesilir;
// eski parça SEMBOL~1 adıyla kendi son fiyatında biter, yeni parça yeni coin sayılır.
const P={};for(const [s,x] of Object.entries(W)){if(!x.A.length||hisseTokeni(s,x.A[0][0]))continue;for(const [b,w,f] of BIRIM)if(b==s)x.A.forEach(a=>{if(a[0]<w)a[1]/=f});
  let par=[[x.A[0]]];for(let k=1;k<x.A.length;k++){const a=x.A[k-1],b=x.A[k],kat=b[1]/a[1];
    if(kat<1/8)not.push(`${s} ${new Date((b[0]*7-3)*864e5).toISOString().slice(0,10)} ${a[1]} → ${b[1]} (hacim ${b[2].toFixed(1)} mn)`);
    if(s!="BTC"&&(kat>20&&k>3||b[0]-a[0]>4)){par.push([]);not.push(`KESİK ${s} ${new Date((b[0]*7-3)*864e5).toISOString().slice(0,10)} ${a[1]} → ${b[1]}, ara ${b[0]-a[0]} hafta`)}par.at(-1).push(b)}
  par=par.filter(p=>p.length);par.forEach((p,k)=>{const yeni=k==par.length-1,ad=yeni?s:s+"~"+(k+1);P[ad]={A:p,son:!yeni||x.d!="TRADING"};if(!yeni)kesik[ad]=s})}
// Dosya küçük kalsın: herhangi bir haftada 12 haftalık ortalama hacimle ilk 60'a hiç girmemiş coin yazılmaz (model portföy ilk 30'a bakar)
const D={};let w0=Infinity,w1=0;for(const [s,x] of Object.entries(P)){const m=new Map(x.A.map(a=>[a[0],a])),b=x.A[0][0],e=x.A.at(-1)[0],c=[],v=[];for(let w=b;w<=e;w++){const a=m.get(w);c.push(a?a[1]:c.at(-1));v.push(a?a[2]:0)}D[s]={b,c,v,son:x.son};w0=Math.min(w0,b);w1=Math.max(w1,e)}
const tut=new Set(["BTC","ETH"]);for(let w=w0+12;w<=w1;w++)Object.entries(D).map(([s,x])=>{const k=w-x.b;if(k<11||k>=x.c.length)return [s,0];let t=0;for(let q=k-11;q<=k;q++)t+=x.v[q];return [s,t]}).filter(a=>a[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,60).forEach(a=>tut.add(a[0]));
const h={};for(const s of [...tut].sort()){const x=D[s];h[s]={i:x.b-w0,c:x.c.map(r6),v:x.v.map(y=>Math.round(y*100)/100),...(x.son?{son:1}:{})}}
const t=[];for(let w=w0;w<=w1;w++)t.push(w*7-3);
let meta=null;try{meta=JSON.parse(fs.readFileSync(path.join(CIKTI,"meta.json"),"utf8"))}catch(e){}
const ad={};for(const x of meta?.liste||[])if(h[x.s])ad[x.s]=x.ad;
const s=JSON.stringify({guncel:new Date().toISOString(),toplam:Object.keys(P).length,silinen:Object.values(P).filter(x=>x.son).length,t,h,ad,kesik});
fs.writeFileSync(path.join(CIKTI,"gecmis.json"),s);
console.log(`gecmis.json: ${Object.keys(P).length} coinden ${Object.keys(h).length} yazıldı (${Object.values(h).filter(x=>x.son).length} artık işlem görmüyor), ${t.length} hafta, ${(s.length/1024).toFixed(0)} KB, ${hata.length} hata`);
hata.slice(0,10).forEach(x=>console.log("  ! "+x));not.forEach(x=>console.log("  · "+x));
