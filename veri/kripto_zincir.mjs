// Alphara kripto: vadeli işlem ve zincir üstü veriler (Sürüm 176)
// Üretir: data/kripto/zincir.json
//   guncel : {turev, defi, mvrv} her bölümün en son başarıyla alındığı zaman (ms). Kaynak yanıt vermezse o bölümün eski verisi kalır.
//   turev  : {h:{SEMBOL:[yıllık fonlama %, açık pozisyon mn $]}, top: toplam açık pozisyon mn $, btc:{fon:[[gün, günlük ort. yıllık %]], oi:[[gün, mlr $]], ls:[[gün, oran]]}}
//   defi   : {h:{SEMBOL:[kilitli değer mn $, yıllık ücret mn $, yıllık gelir mn $]}, tvl:[[gün, mlr $]] haftalık}
//   mvrv   : {btc:[[gün, oran]] haftalık, eth:[...], sic: BTC yüzdeliği, alti:{donem, hafta, med, enk, art}, adres:[[gün, bin]] haftalık (BTC, 7 gün ort.)}
// Kaynaklar: OKX açık piyasa verisi (USDT vadeli sözleşmeler), DefiLlama, Coin Metrics Community (CC BY-NC 4.0). Hepsi anahtarsız.
import fs from "node:fs";import path from "node:path";
const CIKTI=process.env.CIKTI||"data/kripto",GUN=864e5;
const oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(CIKTI,f),"utf8"))}catch(e){return null}},bekle=ms=>new Promise(r=>setTimeout(r,ms));
async function getR(url,den=3){let son="";for(let i=0;i<den;i++){try{const r=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(60000)});if(r.ok)return await r.json();son="HTTP "+r.status;if([400,401,403,404,451].includes(r.status))break}catch(e){son=e.message}await bekle(3000*(i+1))}throw new Error(new URL(url).host+": "+son)}
const okx=async p=>{const j=await getR("https://www.okx.com/api/v5/"+p);if(j.code!="0")throw new Error("okx: "+j.msg);return j.data};
const yuv=(v,b=1)=>v==null||!isFinite(v)?null:Math.round(v*10**b)/10**b,gunNo=ms=>Math.floor(+ms/GUN);
const medyan=A=>{const B=[...A].sort((a,b)=>a-b),n=B.length;return n?n%2?B[(n-1)/2]:(B[n/2-1]+B[n/2])/2:null};
const birlestir=(eski,yeni,en=1100)=>[...new Map([...(eski||[]),...yeni])].sort((a,b)=>a[0]-b[0]).slice(-en);
export const haftalik=A=>{const m=new Map();for(const x of A)m.set(Math.floor((x[0]+3)/7),x);return [...m.values()]};
// Fonlama oranı sözleşmeye göre 1, 4 ya da 8 saatte bir ödenir: yıllık yüzdeye çevrilir (bileşiksiz)
export const yillikFon=x=>{const s=(+x.nextFundingTime-+x.fundingTime)/36e5||(+x.fundingTime-+x.prevFundingTime)/36e5;return s>0?+x.fundingRate*(24/s)*365*100:null};

async function turev(meta,oz,eski){const F=new Map((await okx("public/funding-rate?instId=ANY")).map(x=>[x.instId,x])),O=await okx("public/open-interest?instType=SWAP"),h={};let top=0;
  for(const x of O)top+=+x.oiUsd||0;
  for(const c of meta.liste){const o=O.find(x=>x.instId==c.s+"-USDT-SWAP"),f=F.get(c.s+"-USDT-SWAP");if(!o||!f)continue;
    // Aynı kodlu başka coin olmasın: sözleşmenin ima ettiği fiyat bizim fiyatımıza yakın olmalı
    const p=+o.oiUsd/+o.oiCcy,b=oz[c.s]?.[0];if(!(p>0)||!b||Math.abs(p/b-1)>0.25)continue;h[c.s]=[yuv(yillikFon(f)),yuv(+o.oiUsd/1e6,2)]}
  if(Object.keys(h).length<20)throw new Error("okx: az sözleşme "+Object.keys(h).length);
  // Bitcoin geçmişi: kaynak yaklaşık 3-6 ay verir, eskisi dosyada birikir. Bitmemiş gün yazılmaz.
  const bg=gunNo(Date.now()),G=new Map();let son="";for(let i=0;i<4;i++){const L=await okx("public/funding-rate-history?instId=BTC-USDT-SWAP&limit=100"+(son&&"&after="+son));if(!L.length)break;for(const x of L){const g=gunNo(x.fundingTime);if(!G.has(g))G.set(g,[]);G.get(g).push(+(x.realizedRate||x.fundingRate))}son=L.at(-1).fundingTime;await bekle(300)}
  // son sayfanın en eski günü yarım kalmış olabilir: atılır
  const fon=[...G].sort((a,b)=>a[0]-b[0]).slice(1).filter(x=>x[0]<bg).map(([g,r])=>[g,yuv(r.reduce((a,b)=>a+b,0)*365*100,2)]);
  const oi=(await okx("rubik/stat/contracts/open-interest-volume?ccy=BTC&period=1D")).map(x=>[gunNo(x[0]),yuv(x[1]/1e9,3)]).reverse().filter(x=>x[0]<bg);
  const ls=(await okx("rubik/stat/contracts/long-short-account-ratio?ccy=BTC&period=1D")).map(x=>[gunNo(x[0]),yuv(x[1],2)]).reverse().filter(x=>x[0]<bg);
  return {h,top:yuv(top/1e6,0),btc:{fon:birlestir(eski?.btc?.fon,fon),oi:birlestir(eski?.btc?.oi,oi),ls:birlestir(eski?.btc?.ls,ls)}}}

// Kripto ile zincir/uygulama eşleşmesi yalnızca CoinGecko kimliğiyle yapılır (kod benzerliği yanıltır).
const ATLA=new Set(["CEX","Canonical Bridge","Chain","Foundation","Treasury","Meme"]);
async function defi(meta){const L="https://api.llama.fi/",[lite,prot,zin,tvl]=[await getR(L+"lite/protocols2"),await getR(L+"protocols"),await getR(L+"v2/chains"),await getR(L+"v2/historicalChainTvl")];
  const uc=t=>getR(L+"overview/fees?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true"+t),F=(await uc("")).protocols,R=(await uc("&dataType=dailyRevenue")).protocols,h={};
  for(const c of meta.liste){const z=zin.filter(x=>x.gecko_id==c.id).sort((a,b)=>b.tvl-a.tvl)[0],ust=new Set(lite.parentProtocols.filter(p=>p.gecko_id==c.id).map(p=>p.id));
    const P=prot.filter(p=>!ATLA.has(p.category)&&(p.parentProtocol?ust.has(p.parentProtocol):p.gecko_id==c.id)),ad=new Set(P.filter(p=>!p.parentProtocol).map(p=>p.name));
    const pt=P.reduce((a,p)=>a+(+p.tvl||0),0),t=Math.max(z?.tvl||0,pt);// Hem zinciri hem uygulaması olanlarda (HYPE) büyük olan: aynı para iki kez sayılmasın
    const top=A=>{const X=A.filter(p=>p.protocolType=="chain"?z&&p.name==z.name:p.parentProtocol?ust.has(p.parentProtocol):ad.has(p.name)).map(p=>Number(p.total30d)).filter(v=>v>0);return X.length?X.reduce((a,b)=>a+b,0)*365/30:null};
    const f=top(F),r=top(R);if(t<1e6&&!(f>1e5))continue;h[c.s]=[t>=1e6?yuv(t/1e6,1):null,f==null?null:yuv(f/1e6,2),r==null?null:yuv(r/1e6,2)]}
  if(Object.keys(h).length<20)throw new Error("defillama: az eşleşme "+Object.keys(h).length);
  return {h,tvl:haftalik(tvl.map(x=>[Math.floor(x.date/86400),yuv(x.tvl/1e9,2)]).filter(x=>x[1]>=1))}}

async function mvrv(){const al=async(s,m)=>{const j=await getR(`https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=${s}&metrics=${m}&frequency=1d&page_size=10000&start_time=2011-01-01`);if(j.next_page_token)throw new Error("coinmetrics: sayfa taştı");return j.data.map(x=>({g:gunNo(Date.parse(x.time)),m:+x.CapMVRVCur||null,a:+x.AdrActCnt||null}))};
  const B=await al("btc","CapMVRVCur,AdrActCnt"),E=await al("eth","CapMVRVCur");if(B.length<5000||E.length<3000)throw new Error("coinmetrics: kısa geçmiş");
  const w=A=>haftalik(A.filter(x=>x.m).map(x=>[x.g,yuv(x.m,3)])),bw=w(B),son=bw.at(-1)[1],an=oku("analiz.json")?.btc?.h||[];
  // Oran 1'in altındayken (ortalama sahip zararda) alınsaydı: haftalık örnek, sonraki 1 yıl
  const px=new Map(an.map(([g,p])=>[Math.floor((g+3)/7),p])),sonuc=[];let donem=0,once=-1e9;for(const [g,m] of bw){if(m>=1)continue;const k=Math.floor((g+3)/7),a=px.get(k),b=px.get(k+52);if(!a||!b)continue;if(g-once>182)donem++;once=g;sonuc.push(b/a-1)}
  const a7=B.map((x,i)=>{const L=B.slice(Math.max(0,i-6),i+1).map(y=>y.a).filter(Boolean);return [x.g,L.length?Math.round(L.reduce((p,q)=>p+q,0)/L.length/1e3):null]}).filter(x=>x[1]);
  return {btc:bw,eth:w(E),sic:Math.round(bw.filter(x=>x[1]<son).length/bw.length*100),alti:{donem,hafta:sonuc.length,med:yuv(medyan(sonuc)*100,0),enk:sonuc.length?yuv(Math.min(...sonuc)*100,0):null,art:sonuc.length?yuv(sonuc.filter(x=>x>0).length/sonuc.length*100,0):null},adres:haftalik(a7)}}

async function calis(){const meta=oku("meta.json"),oz=oku("ozet.json")?.h||{},eski=oku("zincir.json")||{};if(!meta?.liste?.length){console.error("meta.json yok");process.exit(1)}
  const out={guncel:{...(eski.guncel||{})},turev:eski.turev||null,defi:eski.defi||null,mvrv:eski.mvrv||null,hatalar:[]};
  await Promise.all([["turev",()=>turev(meta,oz,eski.turev)],["defi",()=>defi(meta)],["mvrv",mvrv]].map(async([k,f])=>{try{out[k]=await f();out.guncel[k]=Date.now()}catch(e){out.hatalar.push(k+": "+e.message);console.log("  ! "+k+": "+e.message)}}));
  const s=JSON.stringify(out);fs.writeFileSync(path.join(CIKTI,"zincir.json"),s);console.log(`zincir.json: vadeli ${Object.keys(out.turev?.h||{}).length}, defi ${Object.keys(out.defi?.h||{}).length}, ${(s.length/1024).toFixed(0)} KB, ${out.hatalar.length} hata`)}
if(process.argv[1]&&path.basename(process.argv[1])=="kripto_zincir.mjs")await calis();
