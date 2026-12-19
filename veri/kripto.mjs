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
const ESKI_SON=oku("son.json"),son={},kay={binance:0,yahoo:0,yok:0};
// Binance: günlük mumlar [açılış zamanı, açılış, yüksek, düşük, kapanış, hacim, kapanış zamanı, dolar hacmi, ...]
async function binance(s,baslangic){const out=[];let st=baslangic*864e5;for(let i=0;i<8;i++){const j=await getR(`https://data-api.binance.vision/api/v3/klines?symbol=${s}USDT&interval=1d&limit=1000&startTime=${st}`,3);if(!j)return out.length?out:null;
    for(const k of j){const g=Math.floor(k[0]/864e5);if(g<bugun)out.push([g,r6(+k[4]),Math.round(+k[7])])}if(j.length<1000)break;st=j.at(-1)[0]+864e5}return out}
async function yahoo(s,range){const j=await getR(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s+"-USD")}?range=${range}&interval=1d`,2);const res=j?.chart?.result?.[0];if(!res?.timestamp)return null;
  const Q=res.indicators.quote[0],m=new Map();res.timestamp.forEach((t,i)=>{const g=Math.floor(t/86400);if(Q.close[i]==null||g>=bugun)return;m.set(g,[g,r6(Q.close[i]),Math.round((Q.volume?.[i]||0))])});return [...m.values()].sort((a,b)=>a[0]-b[0])}
// Kaynağın gerçekten aynı coin olduğunu doğrula: son kapanış CoinGecko fiyatına yakın olmalı (aynı sembollü başka coin olmasın)
const tutar=(B,p)=>!p||!B?.length||Math.abs(B.at(-1)[1]/p-1)<0.25;
async function coin(x){const eski=oku("f/"+x.s+".json"),tam=!eski||!eski.t?.length||eski.t.at(-1)<ayBas-1||eski.k!=null&&eski.k!==x.k&&x.k;
  const bas=tam?0:ayBas-5;let B=null,k=null;
  if(eski?.k!="yahoo"&&eski?.k!="coingecko"){try{B=await binance(x.s,bas);if(B?.length&&tutar(B,x._p))k="binance";else B=null}catch(e){hatalar.push(x.s+" binance: "+e.message)}}
  if(!B&&eski?.k!="coingecko"){try{B=await yahoo(x.s,tam?"10y":"3mo");if(B?.length&&tutar(B,x._p))k="yahoo";else B=null}catch(e){hatalar.push(x.s+" yahoo: "+e.message)}}
  if(!B){kay.yok++;x.k=null;// geçmiş yoksa eski dosyalar korunur
    const S=ESKI_SON?.h?.[x.s];if(S&&ESKI_SON.ay==ayBas)son[x.s]=S;return}
  kay[k]++;x.k=k;
  let A=B;if(!tam){const m=new Map();for(let i=0;i<eski.t.length;i++)m.set(eski.t[i],[eski.t[i],eski.c[i],eski.v?.[i]??0]);for(const b of B)m.set(b[0],b);A=[...m.values()].sort((a,b)=>a[0]-b[0])}
  const once=A.filter(b=>b[0]<ayBas),bu=A.filter(b=>b[0]>=ayBas);
  if(once.length)yaz("f/"+x.s+".json",{s:x.s,k,t:once.map(b=>b[0]),c:once.map(b=>b[1]),v:once.map(b=>b[2])});
  son[x.s]={t:bu.map(b=>b[0]),c:bu.map(b=>b[1]),v:bu.map(b=>b[2])};x._A=A}
// Binance ve Yahoo'da olmayanlar: CoinGecko günlük geçmişi (anahtarsız en fazla 365 gün; dakikada birkaç istek)
async function cgGecmis(x){const eski=oku("f/"+x.s+".json"),tam=!eski||!eski.t?.length||eski.t.at(-1)<ayBas-1;
  const j=await getR(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(x.id)}/market_chart?vs_currency=usd&days=${tam?365:45}&interval=daily`,3,30000);if(!j?.prices?.length)return false;
  const m=new Map(),hv=new Map((j.total_volumes||[]).map(v=>[Math.floor(v[0]/864e5),v[1]]));for(const [t,p] of j.prices){const g=Math.floor(t/864e5);if(g<bugun&&p!=null)m.set(g,[g,r6(p),Math.round(hv.get(g)||0)])}
  let A=[...m.values()].sort((a,b)=>a[0]-b[0]);if(!A.length||!tutar(A,x._p))return false;
  if(!tam){const M=new Map();for(let i=0;i<eski.t.length;i++)M.set(eski.t[i],[eski.t[i],eski.c[i],eski.v?.[i]??0]);for(const b of A)M.set(b[0],b);A=[...M.values()].sort((a,b)=>a[0]-b[0])}
  const once=A.filter(b=>b[0]<ayBas),bu=A.filter(b=>b[0]>=ayBas);if(once.length)yaz("f/"+x.s+".json",{s:x.s,k:"coingecko",t:once.map(b=>b[0]),c:once.map(b=>b[1]),v:once.map(b=>b[2])});
  son[x.s]={t:bu.map(b=>b[0]),c:bu.map(b=>b[1]),v:bu.map(b=>b[2])};x._A=A;x.k="coingecko";kay.coingecko=(kay.coingecko||0)+1;kay.yok--;return true}
let i=0;await Promise.all(Array.from({length:4},async()=>{while(i<liste.length){const x=liste[i++];try{await coin(x)}catch(e){hatalar.push(x.s+": "+e.message)}}}));
for(const x of liste.filter(x=>!x.k&&x.id)){try{await cgGecmis(x)}catch(e){hatalar.push(x.s+" coingecko: "+e.message)}await bekle(9000)}
console.log(`Fiyatlar: Binance ${kay.binance}, Yahoo ${kay.yahoo}, CoinGecko ${kay.coingecko||0}, bulunamadı ${kay.yok} · ${dk()}`);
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
