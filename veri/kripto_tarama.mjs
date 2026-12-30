// Sürüm 186: kripto taramasının günlük ölçüleri → data/kripto/tarama.txt (biçim data/tarama.txt ile aynı: başlık satırı, sonra "ölçü<TAB>[değerler]").
// Teknik ölçüler BIST ve ABD ile aynı fonksiyonla hesaplanır (olcu_cekirdek.mjs); yalnız gün sayısıyla tanımlı olanlar alınır
// (borsa yılı 252 gün, kriptoda 365: yıl ve ay ölçülerini uygulama haftalık veriden kendisi hesaplar).
// Günlük mumlar Binance'ten (data-api.binance.vision). Paritesi olmayan ya da fiyatı bizimkine uymayan coinde yalnız kapanışa dayalı ölçüler yazılır.
// Piyasa değeri, arz, zirve: CoinGecko (meta/ozet); fonlama, açık pozisyon: OKX; TVL, ücret, gelir: DefiLlama (zincir.json, 7 günden eskiyse yazılmaz).
import fs from "node:fs";import path from "node:path";import {pathToFileURL} from "node:url";import * as C from "./olcu_cekirdek.mjs";
const GUN=864e5,CIKTI=process.env.CIKTI||"data/kripto",API="https://data-api.binance.vision/api/v3/",oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(CIKTI,f),"utf8"))}catch(e){return null}},bekle=ms=>new Promise(r=>setTimeout(r,ms));
const KAPANIS="rsi rsi2 rsi7 macd stochRsi bbYuzde bbGenislik roc12 cmo trix vidyaUzak kamaUzak linregEgim ulcer sma20Uzak sma50Uzak sma100Uzak sma150Uzak sma200Uzak ema20Uzak ema50Uzak sma20_50 sma50_200 sma50Egim sma200Egim kesisim ortDizi hacimOran hacimTrend hacimZ yukHacim obvEgim artisSeri artiGun maxGun minGun".split(" "),
  MUM="stochK adx adxYon keltYuzde donchYuzde atrYuzde cci mfi willR ultimate vortexFark chop ao aroonOsc cmf psarYon superYon superUzak ichiBulut tenkanKijun alligator chandelierUzak elderGuc vwapUzak gunKonum gunAralik aralik20 zirveKac dipKac direncUzak destekUzak formasyon kirilim mumSinyal amihud".split(" ");
export function teknik(B,mum){const T=C.technicals(B.slice(-300)),r={};for(const k of [...KAPANIS,...(mum?MUM:[])])if(T[k]!=null)r[k]=T[k];return r}
export function piyasa(m,o,z,an,son){const f=o?.[0],mc=m.mc>0?m.mc:null,r={};if(!f)return r;r.g1=o[2];if(mc){r.mcMn=mc/1e6;if(o[9]>0)r.devir=o[9]*1e6/mc*100;const top=m.maxArz>0?m.maxArz:null;if(top&&m.arz>0){r.arzOran=Math.min(100,m.arz/top*100);r.fdvMn=f*top/1e6}}
  if(o[9]>0)r.hacim24=o[9];if(m.ath>0)r.athUzak=Math.min(0,(f/m.ath-1)*100);if(m.athT)r.athGun=Math.max(0,son-Math.floor(Date.parse(m.athT)/GUN));if(m.r)r.mcSira=m.r;if(an?.gunN)r.gunN=an.gunN;
  const taze=k=>z?.guncel?.[k]&&Date.now()-z.guncel[k]<7*GUN,t=taze("turev")?z.turev?.h?.[m.s]:null,d=taze("defi")?z.defi?.h?.[m.s]:null;
  if(t){r.fonlama=t[0];r.acikPoz=t[1];if(mc&&t[1]!=null)r.acikPozMc=t[1]*1e6/mc*100}
  if(d){const [tvl,uc,ge]=d;r.tvl=tvl;r.ucret=uc;r.gelir=ge;if(mc){if(tvl>0)r.mcTvl=mc/1e6/tvl;if(uc>0)r.mcUcret=mc/1e6/uc;if(ge>0)r.mcGelir=mc/1e6/ge}}return r}
async function mumlar(s,f){let son="";for(let i=0;i<3;i++){try{const r=await fetch(`${API}klines?symbol=${s}USDT&interval=1d&limit=320`,{signal:AbortSignal.timeout(20000)});if(r.status==400||r.status==404)return null;if(!r.ok){son="HTTP "+r.status;await bekle(5000*(i+1));continue}
    const bg=Math.floor(Date.now()/GUN),B=(await r.json()).filter(k=>Math.floor(k[0]/GUN)<bg&&+k[4]>0).map(k=>({t:+k[0],o:+k[1],h:+k[2],l:+k[3],c:+k[4],v:+k[5]}));if(!B.length||bg-Math.floor(B.at(-1).t/GUN)>3)return null;return Math.abs(B.at(-1).c/f-1)<0.25?B:null}catch(e){son=e.message;await bekle(1500*(i+1))}}throw new Error(s+": "+son)}
async function calis(){const M=oku("meta.json"),O=oku("ozet.json")?.h||{},S=oku("son.json")?.h||{},Z=oku("zincir.json"),A=oku("analiz.json");if(!M?.liste?.length)throw new Error("meta.json yok");C.MAKRO.xu=null;const R=[],hata=[];let mumlu=0,i=0;
  await Promise.all(Array.from({length:4},async()=>{while(i<M.liste.length){const m=M.liste[i++],o=O[m.s];if(!o)continue;let B=null;if(process.env.AG!="0")try{B=await mumlar(m.s,o[0])}catch(e){hata.push(e.message)}const mum=!!B;
    if(!B){const x=oku("f/"+m.s.replace(/[^A-Za-z0-9.-]/g,"_")+".json"),K=new Map();for(const z of [x,S[m.s]])(z?.t||[]).forEach((t,k)=>{if(z.c[k]>0)K.set(t,[z.c[k],z.v?.[k]||0])});B=[...K].sort((a,b)=>a[0]-b[0]).map(([t,[c,v]])=>({t:t*GUN,o:c,h:c,l:c,c,v:v/c}))}else mumlu++;
    const r={s:m.s,...piyasa(m,o,Z,A?.h?.[m.s]&&{gunN:A.h[m.s][A.alan.indexOf("gunN")]},o[1])};if(B.length>=60)Object.assign(r,teknik(B,mum));R.push(r)}}));
  R.sort((a,b)=>(a.mcSira||999)-(b.mcSira||999));if(R.length<M.liste.length*0.8)throw new Error("eksik: "+R.length);
  const m=[...new Set(R.flatMap(r=>Object.keys(r)))].filter(k=>k!="s"&&R.filter(r=>r[k]!=null&&isFinite(r[k])).length>=8).sort(),bas={v:1,guncel:new Date().toISOString(),mum:mumlu,s:R.map(r=>r.s)};
  const s=JSON.stringify(bas)+"\n"+m.map(k=>k+"\t["+R.map(r=>r[k]==null||!isFinite(r[k])?"":+r[k].toPrecision(5)).join(",")+"]").join("\n")+"\n";fs.writeFileSync(path.join(CIKTI,"tarama.txt"),s);
  console.log(`kripto/tarama.txt: ${R.length} coin (${mumlu} tanesi günlük mumla), ${m.length} ölçü, ${(s.length/1024).toFixed(0)} KB, ${hata.length} hata`);hata.slice(0,5).forEach(x=>console.log("  ! "+x))}
if(process.argv[1]&&import.meta.url==pathToFileURL(process.argv[1]).href)await calis();
