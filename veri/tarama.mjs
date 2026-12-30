// Sürüm 186: ABD taramasının ölçüleri (her gece). Hesaplar uygulamadaki fonksiyonların aynısıdır (olcu_cekirdek.mjs, bist-tarama/veri/cekirdek.mjs ile üretilir).
//  data/tarama.txt : bugünkü bütün ölçüler. 1. satır başlık (JSON: s = semboller, tufe = [[gün, endeks]] ABD enflasyonu); sonraki satırlar "ölçü<TAB>[değerler]" (sıra s ile aynı).
//                    "ölçü@t" = değerin hissenin kendi 5 yıllık ortancasından farkı (%). Uygulama 25 MB bilanço yerine bunu indirir.
//  data/gm/        : geçmişte sınama için aylık teknik ölçüler. dizin.json {aylar, s, m}; <ölçü>.txt her satır bir ay (değerler virgülle, sıra s ile aynı).
//                    Ay bitince bir satır eklenir, eski satırlar değişmez; süren ay yazılmaz. Karar günü bt.json ile aynıdır: ayın son işlem gününden bir önceki gün.
import fs from "node:fs";import path from "node:path";import {pathToFileURL} from "node:url";import {Worker,isMainThread,parentPort,workerData} from "node:worker_threads";import os from "node:os";
import * as C from "./olcu_cekirdek.mjs";
const GUN=864e5,dosya=s=>s.replace(/[^A-Za-z0-9.-]/g,"_"),FON=new Set(["SPY","RSP","QQQ","QQQE","BIL","IEF","GLD"]);
let D="data";const oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(D,f),"utf8"))}catch(e){return null}};
export const sig=(v,n=5)=>v==null||typeof v!="number"||!isFinite(v)?null:+v.toPrecision(n);
let SON=null;export function barlar(f){SON??=oku("son.json")?.h||{};const a=oku("f/"+f+".json");if(!a)return null;const B=[];
  for(const z of [a,SON[f]])for(let i=0;i<(z?.t||[]).length;i++)if(z.c[i]!=null&&(!B.length||z.t[i]>B.at(-1).g)){const c=z.c[i];B.push({g:z.t[i],t:z.t[i]*GUN+7*36e5,o:z.o?.[i]??c,h:z.h?.[i]??c,l:z.l?.[i]??c,c,v:z.v?.[i]||0})}
  return B.length?{B,d:a.d||[],b:a.b||[]}:null}
// Uygulamada aynı ölçü başka adla zaten varsa yazılmaz (gunluk = g1, ay = a1, yil1 = y1, islemHacmi = hacim, mom12 = mom121, oyn1y = vol; bt.json'da uc = a3, alti = a6)
const AYNI=new Set(["gunluk","ay","islemHacmi","_veri","mom12","oyn1y"]),BT_AYNI=new Set([...AYNI,"uc","alti","yil1","rsi","sma50Uzak","sma200Uzak","zirveUzak"]);
export function endeks(){const X=barlar("SPY");C.MAKRO.xu={t:X.B.map(x=>x.t),c:X.B.map(x=>x.c)};return X}
export function enflasyon(){let T=null;try{T=JSON.parse(fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname),"abd_tufe.json"),"utf8"))}catch(e){}return T}
const tufeF=T=>t=>{const g=t/GUN;if(!T?.length||g<=T[0][0])return T?.[0]?.[1]||1;let i=T.length-1;while(i>0&&T[i][0]>g)i--;const a=T[i],b=T[i+1];return b?a[1]+(b[1]-a[1])*(g-a[0])/(b[0]-a[0]):a[1]};
// Bir hissenin bugünkü ölçüleri. o: ozet.json satırı, kz: bilanço bildirim günleri (yeniden eskiye), SPY: endeks günleri
export function hisse(h,X,ham,o,kz,SB,T,simdi=Date.now()){const {B}=X,n=B.length,fiyat=B.at(-1).c,raw=ham?C.abRaw(ham,h.s):null;C.ARSIV.ev["$"+h.s]={d:X.d,b:X.b,z:[]};
  const r={...C.technicals(B.slice(-300)),...C.uzunHesap(C.uzunTaban(B.map(x=>x.c)),fiyat)};for(const k of AYNI)delete r[k];let P=null;
  if(raw){if(T)raw._tufe=tufeF(T);P=C.temelPit(raw,simdi,fiyat);if(P._veri!==false){Object.assign(r,P,C.trendPit(C.abAyUydur(raw),simdi));for(const k of Object.keys(P))if(!k.startsWith("k_")&&!["pd","hbk","temettu","_veri"].includes(k)){const f=C.tarihselFark(h.s,k,simdi,P[k],B,raw,null);if(f!=null)r[k+"@t"]=f}
    // Hisse geri alımı: son 4 çeyrek (yoksa son yıl) nakit akışından
    const G=raw.q?.Buyback||[],Y=raw.a?.Buyback||[],q4=G.slice(-4),ga=q4.length==4&&(Date.parse(q4[3][0])-Date.parse(q4[0][0]))/GUN<300?q4.reduce((a,x)=>a+Math.abs(x[1]),0):Y.length&&simdi-Date.parse(Y.at(-1)[0])<500*GUN?Math.abs(Y.at(-1)[1]):null;
    if(ga!=null&&P.pd>0){r.geriAlim=ga/1e6/P.pd*100;r.toplamDonus=r.geriAlim+(o?.[10]||0)}const m=raw.q?.Intangibles?.at(-1),v=raw.q?.TotalAssets?.at(-1);if(m&&v&&m[0]==v[0]&&v[1]>0)r.maddiOlmayan=m[1]/v[1]*100}
    r.pd=P?.pd!=null?P.pd/1e3:null}
  // Temettü geçmişi: kaç takvim yılıdır artıyor, 5 yıllık yıllık ortalama artış
  const Yt={};for(const [g,a] of X.d){const y=new Date(g*GUN).getUTCFullYear();Yt[y]=(Yt[y]||0)+a}const y0=new Date(simdi).getUTCFullYear()-1,ilk=new Date(B[0].t).getUTCFullYear();
  if(X.d.length&&Yt[y0]){let k=0;while(Yt[y0-k]>Yt[y0-k-1]*1.001&&y0-k-1>ilk)k++;r.temettuArtis=k;let s=0;while(Yt[y0-s])s++;r.temettuYil=s;if(Yt[y0-5]>0)r.temettuBuy5=((Yt[y0]/Yt[y0-5])**0.2-1)*100}else{r.temettuArtis=0;r.temettuYil=0}
  // Bilanço bildirimi: üzerinden geçen gün ve o iki günde endekse göre fiyat tepkisi
  const kg=(kz||[]).find(g=>g<=B.at(-1).g);if(kg!=null){r.bilGecen=B.at(-1).g-kg;const i=B.findIndex(x=>x.g>=kg);if(i>0&&i+1<n){const a=B[i-1],b=B[i+1],s0=SB.get(a.g),s1=SB.get(b.g);if(s0&&s1)r.bilTepki=((b.c/a.c)/(s1/s0)-1)*100}}
  if(o){const [f,,g1,,a1,yb,y1,y52h,,hac,tem,s50,s200,rsi,vol]=o;Object.assign(r,{g1,a1,yb,y1,sma50Uzak:s50,sma200Uzak:s200,rsi,vol,zirveUzak:y52h?(f/y52h-1)*100:null,hacim:hac,temettu:tem,fiyat:f});if(y1!=null&&a1!=null)r.mom121=((100+y1)/(100+a1)-1)*100}
  if(r.temettu>0&&r.temettuArtis==null)r.temettuArtis=0;return r}
// Bildirim taraması (bist-tarama/worker) için: sektör adları, hissenin sektör sırası ve endeks üyeliği (1 S&P 500, 2 Nasdaq 100, 3 ikisi, 0 aynı şirketin ikinci pay sınıfı)
export function uyelik(M,R){const sp=new Set(M.liste.map(h=>h.s)),nd=new Set((M.ndx?.liste||[]).map(h=>h.s)),sek=[...new Set(R.map(r=>r.sektor).filter(Boolean))].sort();return {sek,sk:R.map(r=>sek.indexOf(r.sektor)),uye:R.map(r=>C.AB_IKINCI.has(r.s)?0:(sp.has(r.s)?1:0)+(nd.has(r.s)?2:0))}}
export function bugun(){const M=oku("meta.json"),O=oku("ozet.json").h,K=oku("haber.json")?.kazanc||{},T=enflasyon(),SB=new Map(endeks().B.map(x=>[x.g,x.c])),L=[...new Map([...M.liste,...(M.ndx?.liste||[])].map(h=>[h.s,h])).values()],R=[],hata=[];
  for(const h of L){const f=dosya(h.s),X=barlar(f);if(!X||X.B.length<30){hata.push(h.s+": fiyat yok");continue}try{const r=hisse(h,X,oku("t/"+f+".json"),O[f],K[h.s],SB,T);r.s=h.s;r.sektor=h.sek||null;R.push(r)}catch(e){hata.push(h.s+": "+e.message)}}
  C.ekListe(R.map(r=>Object.assign(r,{islemHacmi:r.hacim})));for(const r of R)r.hacimPd=r.hacim!=null&&r.pd>0?r.hacim/r.pd/10:null;
  const A=new Set();for(const r of R)for(const k in r)if(!["s","sektor","islemHacmi","yil1","_veri"].includes(k))A.add(k);const m=[...A].filter(k=>R.filter(r=>r[k]!=null&&isFinite(r[k])).length>=(k.endsWith("@t")?20:Math.max(20,R.length*0.05))).sort();
  if(R.length<L.length*0.9||m.length<250)throw new Error("eksik sonuç: "+R.length+" hisse, "+m.length+" ölçü. "+hata.slice(0,5).join("; "));
  const bas={v:1,guncel:new Date().toISOString(),sonGun:oku("ozet.json").sonGun,s:R.map(r=>r.s),...uyelik(M,R),tufe:(T||[]).filter(x=>x[0]>15300)};
  const s=JSON.stringify(bas)+"\n"+m.map(k=>k+"\t["+R.map(r=>{const v=sig(r[k],k.endsWith("@t")?3:4);return v==null?"":v}).join(",")+"]").join("\n")+"\n";fs.writeFileSync(path.join(D,"tarama.txt"),s);
  console.log(`tarama.txt: ${R.length} hisse, ${m.filter(k=>!k.includes("@")).length} ölçü + ${m.filter(k=>k.includes("@")).length} kendi geçmişi, ${(s.length/1e6).toFixed(2)} MB, ${hata.length} hata`);hata.slice(0,10).forEach(x=>console.log("  ! "+x))}
// ---- Aylık geçmiş ----
// Karar günlerinin sırası: bt.json ile aynı kural (ayın son işlem gününden bir önceki gün; 6 günden eskiyse o ay işlem yok)
export function aylikOlcu(X,gunler){const T=X.B,out=[];let j=0,H=T.map(x=>x.c);for(const g of gunler){while(j+1<T.length&&T[j+1].g<=g)j++;if(T[j].g>g||g-T[j].g>6||j<30){out.push(null);continue}const k=j-1,r={...C.technicals(T.slice(Math.max(0,k-299),k+1)),...C.uzunHesap(C.uzunTaban(H,k),H[k])};for(const a of BT_AYNI)delete r[a];out.push(r)}return out}
async function gecmis(){const J=oku("bt.json"),aylar=J.aylar.slice(0,-1),S=Object.keys(J.h).filter(f=>!FON.has(f)),K=path.join(D,"gm");let Z=null;try{Z=JSON.parse(fs.readFileSync(path.join(K,"dizin.json"),"utf8"))}catch(e){}
  if(Z&&(Z.v!=1||aylar[0]!=Z.aylar[0]&&!aylar.includes(Z.aylar[0])||process.env.BASTAN=="1"))Z=null;
  const s=[...new Set([...(Z?.s||[]),...S])],eskiS=new Set(Z?.s||[]),eskiA=new Set(Z?.aylar||[]),is=S.map(f=>[f,aylar.filter(g=>!eskiS.has(f)||!eskiA.has(g))]).filter(x=>x[1].length);
  if(!is.length)return console.log("gm: yeni ay yok ("+aylar.length+" ay)");
  const M=new Map();if(Z)for(const m of Z.m){const L=fs.readFileSync(path.join(K,m+".txt"),"utf8").trimEnd().split("\n");Z.aylar.forEach((g,i)=>L[i]?.split(",").forEach((v,x)=>{if(v!=="")(M.get(m)||M.set(m,new Map()).get(m)).set(g+"|"+Z.s[x],v)}))}
  const N=Math.max(1,Math.min(os.cpus().length,8));let i=0,tam=0;const hata=[];
  await Promise.all(Array.from({length:N},()=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:{D}}),ver=()=>{if(i<is.length)w.postMessage(is[i++]);else{w.terminate();ok()}};w.on("message",x=>{if(x.hata)hata.push(x.hata);for(const [g,m,v] of x.o||[])(M.get(m)||M.set(m,new Map()).get(m)).set(g+"|"+x.f,v);tam++;ver()});w.on("error",no);ver()})));
  const ay=[...new Set([...(Z?.aylar||[]),...aylar])].sort((a,b)=>a-b),m=[...M.keys()].sort();fs.mkdirSync(K,{recursive:true});let top=0;
  for(const k of m){const X=M.get(k),t=ay.map(g=>s.map(f=>X.get(g+"|"+f)??"").join(",")).join("\n")+"\n";top+=t.length;fs.writeFileSync(path.join(K,k+".txt"),t)}
  fs.writeFileSync(path.join(K,"dizin.json"),JSON.stringify({v:1,aylar:ay,s,m}));console.log(`gm: ${tam} hisse, ${ay.length} ay, ${m.length} ölçü, ${(top/1e6).toFixed(1)} MB, ${hata.length} hata`);hata.slice(0,10).forEach(x=>console.log("  ! "+x))}
if(!isMainThread&&workerData?.D){D=workerData.D;endeks();parentPort.on("message",([f,gunler])=>{try{const X=barlar(f);if(!X)return parentPort.postMessage({f,hata:f+": fiyat yok"});const o=[];aylikOlcu(X,gunler).forEach((r,i)=>{if(r)for(const k in r){const v=sig(r[k],3);if(v!=null)o.push([gunler[i],k,String(v)])}});parentPort.postMessage({f,o})}catch(e){parentPort.postMessage({f,hata:f+": "+e.message})}})}
else if(process.argv[1]&&import.meta.url==pathToFileURL(process.argv[1]).href){D=process.env.CIKTI||"data";if(process.argv[2]!="gm")bugun();if(process.argv[2]!="bugun")await gecmis()}
export const kok=d=>{D=d;SON=null};
