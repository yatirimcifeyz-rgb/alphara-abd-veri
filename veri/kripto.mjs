// Alphara kripto veri toplayıcı (GitHub Actions, Node 20+, bağımlılık yok)
// Üretir (data/kripto/ altında; uygulama bu dosyaları raw.githubusercontent.com üzerinden okur):
//   meta.json      : güncelleme zamanı, piyasa değerine göre ilk 100 kripto (sabit coinler ve "wrapped/staked" türevler hariç), küresel piyasa özeti, hata raporu
//   f/SEMBOL.json  : günlük kapanış ve hacim geçmişi (bu aydan önceki kısım). Ayda bir değişir.
//   son.json       : tüm coinlerin bu ayki günlük kapanışları (her çalışmada değişen küçük dosya)
//   ozet.json      : liste ekranı için coin başına son fiyat ve getiriler (telefon 100 dosya indirmesin diye)
//   fng.json       : Korku ve açgözlülük endeksi geçmişi (alternative.me)
// Kaynaklar: liste ve piyasa değeri CoinGecko (anahtarsız genel API), fiyat geçmişi Binance genel piyasa verisi
// (data-api.binance.vision, USDT paritesi ≈ dolar), Binance'te olmayanlar için Yahoo Finance (SEMBOL-USD).
// Günler UTC; bugünün henüz kapanmamış mumu dosyalara yazılmaz, güncel fiyat ozet.json'da.
import fs from "node:fs";import path from "node:path";
import {YAHOO_KOD,BINANCE_KOD,ONCUL,BASLANGIC,birimDuzelt,cgOku,eskiOku,kaba,onceEkle} from "./kripto_gecmis_onar.mjs";
const CIKTI=process.env.CIKTI||"data/kripto",ADET=+(process.env.ADET||100);
const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
const T0=Date.now(),hatalar=[],bekle=ms=>new Promise(r=>setTimeout(r,ms)),dk=()=>((Date.now()-T0)/60e3).toFixed(1)+" dk";
const yaz=(f,o)=>{const p=path.join(CIKTI,f);fs.mkdirSync(path.dirname(p),{recursive:true});const s=JSON.stringify(o);if(fs.existsSync(p)&&fs.readFileSync(p,"utf8")===s)return false;fs.writeFileSync(p,s);return true};
const oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(CIKTI,f),"utf8"))}catch(e){return null}};
async function getR(url,den=3,zs=25000){let son="";for(let i=0;i<den;i++){try{const r=await fetch(url,{headers:{"User-Agent":UA,"Accept":"application/json"},signal:AbortSignal.timeout(zs)});
      if(r.ok)return await r.json();if(r.status==400||r.status==404)return null;son="HTTP "+r.status;if(r.status==429)await bekle(15000*(i+1))}catch(e){son=e.name=="TimeoutError"?"zaman aşımı":e.message}await bekle(2000*(i+1))}throw new Error("indirilemedi ("+son+")")}
const r6=v=>v==null||!isFinite(v)?null:v>=1000?Math.round(v*100)/100:v>=1?Math.round(v*1e4)/1e4:Number(v.toPrecision(6));
const bugun=Math.floor(Date.now()/864e5),ayBas=(()=>{const d=new Date();return Math.floor(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)/864e5)})();

// ---------- 1) Liste: CoinGecko piyasa değeri sıralaması ----------
// Sabit coinler (dolara ya da altına bağlı) ve başka bir coinin sarılmış/stake edilmiş hali yatırım kararı için ayrı varlık sayılmaz
const HARIC=new Set(["tether","usd-coin","dai","first-digital-usd","ethena-usde","usds","paypal-usd","true-usd","frax","usdd","tether-gold","pax-gold","binance-usd","paxos-standard","gemini-dollar","ripple-usd","usd1-wlfi","falcon-finance","global-dollar","blackrock-usd-institutional-digital-liquidity-fund","ondo-us-dollar-yield","usual-usd","resolv-usr","eurc","stasis-eurs","bfusd","susds","sky-dollar","agora-dollar","lift-dollar","usdtb","ethena-staked-usde","syrupusdc","usdx-money-usdx"]);
const turev=c=>/^(wrapped|staked|bridged|restaked|liquid staked|coinbase wrapped|binance staked|mantle staked|jito staked|marinade staked|rocket pool eth|kelp dao|ether\.fi staked|lido staked|renzo restaked|binance-peg|l2 standard bridged)/i.test(c.name)||/(^|-)(wrapped|staked|bridged|restaked)(-|$)/.test(c.id)||/^(w|st|cb|ws|we|r|m|j|b|sw|ez|rs|os|eth)?(eth|btc|sol)$/i.test(c.symbol)&&!["eth","btc","sol"].includes(c.symbol.toLowerCase());
// Tokenleştirilmiş fonlar, tahvil ve altın tokenleri de hariç (kripto para değil)
const fonMu=c=>/\b(fund|t-bills?|treasury|securities|bond|heloc|reinsurance|money market|clo|yield|gold|silver|tokenized|stables?)\b|usd/i.test(c.name);
const FON_SEMBOL=new Set(["usyc","ustb","buidl","ousg","jaaa","jtrsy","eutbl","safo","onyc","usdy","benji","kau","kag","xaut","paxg","syrupusdc","usdtb","usd0","usdg","rlusd","pyusd","fdusd","usde","usds"]);
const sabit=c=>FON_SEMBOL.has((c.symbol||"").toLowerCase())||fonMu(c)||Math.abs((c.current_price||0)-1)<0.02&&Math.abs(c.price_change_percentage_24h||0)<0.6||/usd|eur|gbp|try|xau|gold/i.test(c.symbol)&&c.current_price>0.5&&c.current_price<1.5||/usd|eur/i.test(c.symbol)&&Math.abs((c.current_price||0)-1)<0.03||/\bdollar\b|stablecoin/i.test(c.name);
const eskiMeta=oku("meta.json");let ham=[],listeKaynak="";
try{for(const p of [1,2]){const j=await getR("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page="+p+"&price_change_percentage=24h,7d,30d,1y",4,30000);if(Array.isArray(j))ham=ham.concat(j);if(ham.length>=250&&ham.filter(c=>!HARIC.has(c.id)&&!turev(c)&&!sabit(c)).length>=ADET+10)break;await bekle(6000)}listeKaynak="CoinGecko"}catch(e){hatalar.push("CoinGecko liste: "+e.message)}
let liste=[];const gorulen=new Set();
for(const c of ham){if(!c?.symbol||!c.market_cap||HARIC.has(c.id)||turev(c)||sabit(c))continue;const s=c.symbol.toUpperCase().replace(/[^A-Z0-9]/g,"");if(!s||gorulen.has(s))continue;gorulen.add(s);
  liste.push({s,id:c.id,ad:c.name,r:c.market_cap_rank,img:(c.image||"").replace("/large/","/small/"),mc:c.market_cap,arz:c.circulating_supply,maxArz:c.max_supply,ath:c.ath,athT:(c.ath_date||"").slice(0,10),
    _p:c.current_price,_g1:c.price_change_percentage_24h_in_currency??c.price_change_percentage_24h,_h:c.total_volume});if(liste.length>=ADET)break}
if(liste.length<ADET*0.8&&eskiMeta?.liste?.length){hatalar.push("liste: CoinGecko yetersiz ("+liste.length+"), önceki liste kullanıldı");liste=eskiMeta.liste.map(x=>({...x}));listeKaynak="önceki liste"}
if(!liste.length){console.error("Kripto listesi alınamadı");process.exit(1)}
console.log(`Liste: ${liste.length} coin (${listeKaynak}) · ${dk()}`);
// Küresel piyasa
let kuresel=eskiMeta?.kuresel||null;
try{const g=(await getR("https://api.coingecko.com/api/v3/global",3))?.data;if(g?.total_market_cap?.usd)kuresel={mc:g.total_market_cap.usd,hacim:g.total_volume?.usd,mcDeg:g.market_cap_change_percentage_24h_usd,dom:{btc:g.market_cap_percentage?.btc,eth:g.market_cap_percentage?.eth},coin:g.active_cryptocurrencies,t:Date.now()}}catch(e){hatalar.push("CoinGecko küresel: "+e.message)}

// ---------- 2) Fiyat geçmişi ----------
// Dosya alanları: k kaynak, t gün, c kapanış, v dolar hacmi; sr veri sürümü (değişince geçmiş baştan alınır); gd:1 CoinGecko günleri düzeltilmiş;
// on: [kaynak, gün]: bu günden öncesi başka kaynaktan (Binance'te listelenmeden önceki dönem) eklendi
const SR=3,ESKI_SON=oku("son.json"),son={},kay={binance:0,yahoo:0,yok:0};
// Binance: günlük mumlar [açılış zamanı, açılış, yüksek, düşük, kapanış, hacim, kapanış zamanı, dolar hacmi, ...]
async function binance(s,baslangic){const out=[];let st=baslangic*864e5;for(let i=0;i<8;i++){const j=await getR(`https://data-api.binance.vision/api/v3/klines?symbol=${BINANCE_KOD[s]||s}USDT&interval=1d&limit=1000&startTime=${st}`,3);if(!j)return out.length?out:null;
    for(const k of j){const g=Math.floor(k[0]/864e5);if(g<bugun)out.push([g,r6(+k[4]),Math.round(+k[7])])}if(j.length<1000)break;st=j.at(-1)[0]+864e5}return out}
async function yahoo(s,range){const j=await getR(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent((YAHOO_KOD[s]||s)+"-USD")}?range=${range}&interval=1d`,2);const res=j?.chart?.result?.[0];if(!res?.timestamp)return null;
  const Q=res.indicators.quote[0],m=new Map();res.timestamp.forEach((t,i)=>{const g=Math.floor(t/86400);if(Q.close[i]==null||g>=bugun)return;m.set(g,[g,r6(Q.close[i]),Math.round((Q.volume?.[i]||0))])});return [...m.values()].sort((a,b)=>a[0]-b[0])}
async function coingecko(id,gun){const j=await getR(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=${gun}&interval=daily`,3,30000);return j?.prices?.length?cgOku(j,bugun,r6):null}
// Kaynağın gerçekten aynı coin olduğunu doğrula: son kapanış CoinGecko fiyatına yakın olmalı (aynı sembollü başka coin olmasın)
const tutar=(B,p)=>!p||!B?.length||Math.abs(B.at(-1)[1]/p-1)<0.25;
const SONRA=[];// Binance ve Yahoo'da olmayanlar: CoinGecko (anahtarsız en fazla 365 gün; dakikada birkaç istek)
async function coin(x){const eski=eskiOku(oku("f/"+x.s+".json")),tam=!eski||eski.sr!==SR||eski.t.at(-1)<ayBas-1,bas=tam?0:ayBas-5;let B=null,k=null;
  if(tam||eski.k=="binance"){try{B=await binance(x.s,bas);if(B?.length&&tutar(B,x._p))k="binance";else B=null}catch(e){hatalar.push(x.s+" binance: "+e.message);if(eski?.k=="binance")return koru(x)}}
  if(!B&&(tam||eski.k=="yahoo")){try{B=await yahoo(x.s,tam?"10y":"3mo");if(B?.length&&tutar(B,x._p)&&!kaba(B))k="yahoo";else B=null}catch(e){hatalar.push(x.s+" yahoo: "+e.message);if(eski?.k=="yahoo")return koru(x)}}
  if(!B){if(x.id)SONRA.push(x);else koru(x);return}
  await kaydet(x,k,B,tam?null:eski)}
// Alınamayan coinde eski dosyalar ve bu ayın eski kapanışları korunur
function koru(x){kay.yok++;const S=ESKI_SON?.h?.[x.s];x.k=oku("f/"+x.s+".json")?.k||null;if(S&&ESKI_SON.ay==ayBas)son[x.s]=x.k=="coingecko"&&!S.gd?{...S,gd:1,t:S.t.map(t=>t-1)}:S}
async function kaydet(x,k,B,eski){let A=B,on=eski?.on;
  if(eski){const m=new Map(eski.t.map((t,i)=>[t,[t,eski.c[i],eski.v?.[i]??0]]));for(const b of B)m.set(b[0],b);A=[...m.values()].sort((a,b)=>a[0]-b[0])}
  else{A=birimDuzelt(x.s,A);
    // Listelenmeden önceki dönem: önce Binance'teki eski kod (MATIC → POL), sonra Yahoo, son olarak arşivdeki eski dosya; ortak günlerde fiyat tutmuyorsa eklenmez
    const ad=[];if(k=="binance"&&ONCUL[x.s])ad.push([ONCUL[x.s][0],async()=>(await binance(ONCUL[x.s][0],0))?.map(b=>[b[0],r6(b[1]/ONCUL[x.s][1]),b[2]])]);if(k!="yahoo")ad.push(["yahoo",()=>yahoo(x.s,"10y")]);
    const E=eskiOku(oku("f/"+x.s+".json"));if(E&&!BASLANGIC[x.s])ad.push(["arsiv",async()=>birimDuzelt(x.s,E.t.map((t,i)=>[t,E.c[i],E.v?.[i]??0]))]);
    for(const [n,al] of ad)try{const O=await al(),g=A[0][0],Z=O?.length?onceEkle(A,birimDuzelt(x.s,O)):null;if(Z){A=Z;on=[n,g]}}catch(e){hatalar.push(x.s+" önceki dönem ("+n+"): "+e.message)}
    if(BASLANGIC[x.s])A=A.filter(b=>b[0]>=BASLANGIC[x.s])}
  kay[k]=(kay[k]||0)+1;x.k=k;const once=A.filter(b=>b[0]<ayBas),bu=A.filter(b=>b[0]>=ayBas),ek={...(k=="coingecko"?{gd:1}:{}),sr:SR,...(on?{on}:{})};
  if(once.length)yaz("f/"+x.s+".json",{s:x.s,k,...ek,t:once.map(b=>b[0]),c:once.map(b=>b[1]),v:once.map(b=>b[2])});
  son[x.s]={...(k=="coingecko"?{gd:1}:{}),t:bu.map(b=>b[0]),c:bu.map(b=>b[1]),v:bu.map(b=>b[2])};x._A=A}
async function cgCoin(x){const eski=eskiOku(oku("f/"+x.s+".json")),tam=!eski||eski.sr!==SR||eski.k!="coingecko"||eski.t.at(-1)<ayBas-1,B=await coingecko(x.id,tam?365:45);if(!B?.length||!tutar(B,x._p))return false;await kaydet(x,"coingecko",B,tam?null:eski);return true}
// Listeden düşen coinler de güncellenir (model portföy testinde yok olmuş sayılmasınlar); fon ve emtia tokenleri hariç
const LISTEDE=new Set(liste.map(x=>x.s)),dusen=fs.existsSync(path.join(CIKTI,"f"))?fs.readdirSync(path.join(CIKTI,"f")).map(f=>f.slice(0,-5)).filter(s=>!LISTEDE.has(s)&&!["USYC","USTB","BUIDL","USDY","WTIC"].includes(s)).map(s=>({s,dusen:1})):[];
const hepsi=[...liste,...dusen];
let i=0;await Promise.all(Array.from({length:4},async()=>{while(i<hepsi.length){const x=hepsi[i++];try{await coin(x)}catch(e){hatalar.push(x.s+": "+e.message)}}}));
// CoinGecko sık sorguda 429 veriyor: alınamayanlar sonda bir tur daha denenir
{let kalan=SONRA;for(const tur of [1,2]){const L=kalan;kalan=[];for(const x of L){let ok=false,not="kayıt yok ya da fiyat uyuşmuyor";try{ok=await cgCoin(x)}catch(e){not=e.message;kalan.push(x)}if(!ok&&(tur==2||!kalan.includes(x))){hatalar.push(x.s+" coingecko: "+not);koru(x)}await bekle(9000)}if(!kalan.length)break;if(tur==1)await bekle(45000)}}
console.log(`Fiyatlar: Binance ${kay.binance}, Yahoo ${kay.yahoo}, CoinGecko ${kay.coingecko||0}, bulunamadı ${kay.yok}, listeden düşen ${dusen.length} · ${dk()}`);
yaz("son.json",{ay:ayBas,h:son});

// ---------- 3) Özet ----------
// [fiyat, son gün, 1G %, 1H %, 1A %, YB %, 1Y %, 52h yüksek, 52h düşük, 30 gün ort. hacim (mn $), piyasa değeri (mlr $), zirveden uzaklık %, 30 gün yıllık oynaklık %, sıra]
const yb0=Math.floor(Date.UTC(new Date().getUTCFullYear(),0,1)/864e5)-1;
const oz={};
for(const x of liste){const A=x._A||(()=>{const f=oku("f/"+x.s+".json"),S=son[x.s];if(!f&&!S)return null;return (f?f.t.map((g,j)=>[g,f.c[j],f.v?.[j]??0]):[]).concat(S?S.t.map((g,j)=>[g,S.c[j],S.v?.[j]??0]):[])})();
  const p=x._p??A?.at(-1)?.[1];if(p==null)continue;
  const bul=g=>{if(!A?.length||g<A[0][0])return null;let lo=0,hi=A.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(A[m][0]<=g)lo=m;else hi=m-1}return A[lo][1]};
  const d=g=>{const v=bul(g);return v?Math.round((p/v-1)*1e4)/100:null};
  const y=A?A.filter(b=>b[0]>=bugun-365).map(b=>b[1]):[],h30=A?A.filter(b=>b[0]>=bugun-30):[];
  let oyn=null;if(h30.length>20){const r=[];for(let j=1;j<h30.length;j++)r.push(Math.log(h30[j][1]/h30[j-1][1]));const m=r.reduce((a,b)=>a+b,0)/r.length;oyn=Math.round(Math.sqrt(r.reduce((a,b)=>a+(b-m)**2,0)/(r.length-1)*365)*1000)/10}
  const ath=Math.max(x.ath||0,...y,p);
  oz[x.s]=[r6(p),A?.at(-1)?.[0]??bugun-1,x._g1!=null?Math.round(x._g1*100)/100:d(bugun-1),d(bugun-7),d(bugun-30),d(yb0),d(bugun-365),r6(Math.max(p,...y)),r6(Math.min(p,...y)),
    h30.length?Math.round(h30.reduce((a,b)=>a+b[2],0)/h30.length/1e4)/100:(x._h?Math.round(x._h/1e4)/100:null),x.mc?Math.round(x.mc/1e7)/100:null,Math.round((p/ath-1)*1e4)/100,oyn,x.r??null]}
yaz("ozet.json",{t:Date.now(),h:oz});

// ---------- 4) Korku ve açgözlülük endeksi ----------
try{const j=await getR("https://api.alternative.me/fng/?limit=0&format=json",3);const L=(j?.data||[]).map(x=>[Math.floor(+x.timestamp/86400),+x.value]).filter(x=>isFinite(x[1])).sort((a,b)=>a[0]-b[0]);if(L.length>100)yaz("fng.json",{t:L.map(x=>x[0]),v:L.map(x=>x[1])});else hatalar.push("korku endeksi: kısa yanıt")}catch(e){hatalar.push("korku endeksi: "+e.message)}

yaz("meta.json",{guncel:new Date().toISOString(),kaynak:{liste:listeKaynak,...kay},kuresel,liste:liste.map(({_p,_g1,_h,_A,...x})=>x),hatalar:hatalar.slice(0,60)});
console.log(`Bitti · ${dk()} · ${hatalar.length} uyarı`);hatalar.slice(0,30).forEach(h=>console.log("  ! "+h));
