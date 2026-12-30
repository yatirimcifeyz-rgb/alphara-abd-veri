// Alphara ABD borsası veri toplayıcı (GitHub Actions, Node 20+, bağımlılık yok)
// Üretir (data/ altında; uygulama bu dosyaları raw.githubusercontent.com üzerinden okur):
//   meta.json      : güncelleme zamanı, S&P 500 listesi (sektör, CIK, eklenme tarihi), endeks değişiklikleri, hata raporu
//                    ndx: {liste, deg, kaynak} = Nasdaq 100 üyeleri ve değişiklikleri (S&P 500 ile ortak hisseler iki listede de var, dosyası tek)
//   f/SEMBOL.json  : 10 yıllık günlük fiyat (bu aydan önceki kısım) + temettü ve bölünmeler. Ayda bir değişir.
//   son.json       : tüm sembollerin bu ayki günlük fiyatları (her gün değişen dosya)
//   ozet.json      : liste ekranı için hisse başına son fiyat ve getiriler (telefon 500 dosya indirmesin diye)
// Fiyatlar dolar, Yahoo'nun bölünmeye göre düzeltilmiş ham fiyatları (temettü düzeltmesi yok; temettüler d içinde).
// Ortam: YAHOO (adresler, virgülle), API (Yahoo kapalıysa yedek: Alphara worker /chart), CIKTI (çıktı klasörü), SURE_MAKS (dk)
import fs from "node:fs";import path from "node:path";import {YENI_KOD,sifirKirp} from "./gecmis.mjs";import {wikiCoz,degisimCoz as wikiCoz2,tarihCoz,ndxCoz,icbGics} from "./wiki.mjs";
const YAHOO=(process.env.YAHOO||"https://query1.finance.yahoo.com,https://query2.finance.yahoo.com").split(",");
const API=process.env.API||"https://lingering-king-1c1d.yatirimcifeyz.workers.dev";
const CIKTI=process.env.CIKTI||"data";
const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
const WIKI_UA="AlpharaVeri/1.0 (kisisel kullanim; S&P 500 listesi)";
const T0=Date.now(),hatalar=[],bekle=ms=>new Promise(r=>setTimeout(r,ms));
const SURE_MAKS=+(process.env.SURE_MAKS||40)*60e3,dk=()=>((Date.now()-T0)/60e3).toFixed(1)+" dk",butce=o=>Date.now()-T0<SURE_MAKS*o;
const yaz=(f,o)=>{const p=path.join(CIKTI,f);fs.mkdirSync(path.dirname(p),{recursive:true});const s=JSON.stringify(o);if(fs.existsSync(p)&&fs.readFileSync(p,"utf8")===s)return false;fs.writeFileSync(p,s);return true};
const oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(CIKTI,f),"utf8"))}catch(e){return null}};
const say={istek:0,k429:0,hata:0};
async function getR(url,den=3,zs=25000,ua=UA,tur="json"){let son="";for(let i=0;i<den;i++){say.istek++;try{const r=await fetch(url,{headers:{"User-Agent":ua,"Accept":tur=="json"?"application/json":"*/*"},signal:AbortSignal.timeout(zs)});
      if(r.ok)return tur=="json"?await r.json():await r.text();if(r.status==404)return null;son="HTTP "+r.status;if(r.status==429){say.k429++;await bekle(4000*(i+1))}}catch(e){son=e.name=="TimeoutError"?"zaman aşımı":e.message;say.hata++}await bekle(1500*(i+1))}throw new Error("indirilemedi ("+son+")")}
async function havuz(liste,n,f,ad){let i=0,bitti=0,t=Date.now();await Promise.all(Array.from({length:n},async()=>{while(i<liste.length){const x=liste[i++];if(!butce(0.9))continue;
  try{await f(x)}catch(e){hatalar.push(String(x)+": "+e.message)}bitti++;if(Date.now()-t>60e3){t=Date.now();console.log(`  ${ad}: ${bitti}/${liste.length} · ${dk()} · istek ${say.istek}, 429 ${say.k429}`)}}}));console.log(`${ad} bitti: ${bitti}/${liste.length} · ${dk()}`)}

// ---------- 1) S&P 500 listesi ve değişiklik geçmişi (Wikipedia; olmazsa datasets CSV; o da olmazsa eski liste) ----------
function csvCoz(s){const satir=[];let h=[],v="",q=false;for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c=='"'&&s[i+1]=='"'){v+='"';i++}else if(c=='"')q=false;else v+=c}else if(c=='"')q=true;else if(c==","){h.push(v);v=""}else if(c=="\n"){h.push(v);satir.push(h);h=[];v=""}else if(c!="\r")v+=c}if(v||h.length){h.push(v);satir.push(h)}return satir}
const eskiMeta=oku("meta.json");let liste=[],deg=eskiMeta?.deg||[],listeKaynak="",degKaynak="";
try{const j=await getR("https://en.wikipedia.org/w/api.php?action=parse&page=List_of_S%26P_500_companies&prop=text&format=json&formatversion=2",3,30000,WIKI_UA);
  const r=wikiCoz(j?.parse?.text||"");if(r.liste.length>=480){liste=r.liste;listeKaynak="Wikipedia"}else hatalar.push("Wikipedia listesi kısa: "+r.liste.length);if(r.deg.length>=100){deg=r.deg;degKaynak="ana sayfa"}else hatalar.push("Wikipedia değişiklik tablosu kısa: "+r.deg.length+" · tablolar: "+r.tablolar.join(" | "))}catch(e){hatalar.push("Wikipedia: "+e.message)}
// Değişiklik tablosu ana sayfada yoksa: başka sayfalarda ara (Wikipedia tabloyu ayrı maddeye taşıyabiliyor)
// Eski koşul eski liste doluyken aramayı hiç çalıştırmıyordu; ana sayfada tablo yoksa her çalışmada aranır, bulunamazsa eski liste kalır
if(!degKaynak)try{const W="https://en.wikipedia.org/w/api.php?format=json&formatversion=2&";
  const ara=await getR(W+"action=query&list=search&srlimit=8&srsearch="+encodeURIComponent("S&P 500 changes added removed components"),2,30000,WIKI_UA);
  // Arama sonuçlarında S&P 400/600 sayfaları da çıkıyor (onların tabloları da "added/removed"); sadece S&P 500 başlıkları
  const adaylar=[...new Set(["Historical components of the S&P 500","Selected changes to the list of S&P 500 components","List of S&P 500 changes",...(ara?.query?.search||[]).map(x=>x.title).filter(t=>/S&P 500/.test(t)&&!/aristocrat|dividend/i.test(t))])];
  const not=[];for(const ad of adaylar){try{const j=await getR(W+"action=parse&prop=text&page="+encodeURIComponent(ad),1,30000,WIKI_UA);const r=wikiCoz2(j?.parse?.text||"");not.push(ad+"="+r.deg.length);if(r.deg.length>=100){deg=r.deg;degKaynak=ad;for(let i=hatalar.length-1;i>=0;i--)if(hatalar[i].startsWith("Wikipedia değişiklik"))hatalar.splice(i,1);break}}catch(e){not.push(ad+"=yok")}}
  if(!degKaynak)hatalar.push("değişiklik tablosu aranan sayfalar: "+not.join(" | ")+(deg.length?" · önceki liste ("+deg.length+") kullanıldı":""))}catch(e){hatalar.push("değişiklik araması: "+e.message)}
if(liste.length<480)try{const t=await getR("https://raw.githubusercontent.com/datasets/s-and-p-500-companies/main/data/constituents.csv",3,30000,UA,"text");const R=csvCoz(t),b=R[0].map(x=>x.toLowerCase()),ix=a=>b.findIndex(x=>x.includes(a));
  const L=R.slice(1).filter(x=>x[ix("symbol")]).map(x=>({s:x[ix("symbol")],ad:x[ix("security")]||"",sek:x[ix("gics sector")]||"",alt:x[ix("sub-industry")]||"",ek:tarihCoz(x[ix("date added")]),cik:(x[ix("cik")]||"").replace(/\D/g,"")||null}));
  if(L.length>=480){liste=L;listeKaynak="datasets CSV"}}catch(e){hatalar.push("CSV liste: "+e.message)}
if(liste.length<480&&eskiMeta?.liste?.length){liste=eskiMeta.liste;listeKaynak="önceki liste";hatalar.push("liste: önceki çalışmanın listesi kullanıldı")}
if(!liste.length){console.error("S&P 500 listesi alınamadı");process.exit(1)}
console.log(`Liste: ${liste.length} hisse (${listeKaynak}), ${deg.length} değişiklik · ${dk()}`);

const adKisa=a=>a.replace(/\s+(Common Stock|Common Shares|Ordinary Shares?|Class [A-C]\b|American Depositary|New York Registry|Depositary|Capital Stock|Subordinate Voting|\(DE\)|\(The\)).*$/i,"").replace(/[ ,]+$/,"").trim();
// ---------- 1b) Nasdaq 100 listesi (Wikipedia; yoksa Nasdaq'ın kendi listesi; o da yoksa önceki liste + değişiklikler) ve değişiklik geçmişi (Wikipedia) ----------
const ndxEski=eskiMeta?.ndx?.liste||[];let ndx={liste:ndxEski,deg:eskiMeta?.ndx?.deg||[],kaynak:"önceki liste",degKaynak:eskiMeta?.ndx?.degKaynak||""};
// Üye tablosu ya da değişiklik tablosu ana maddeden ayrı bir maddeye taşınabiliyor (S&P 500'de oldu): bulunana kadar ilgili maddeler sırayla denenir
{const W="https://en.wikipedia.org/w/api.php?format=json&formatversion=2&",not=[];let lt=0,dt=0;const bag=new Set(),dene=async ad=>{try{const j=await getR(W+"action=parse&prop=text&redirects=1&page="+encodeURIComponent(ad),2,30000,WIKI_UA),html=j?.parse?.text||"",r=ndxCoz(html);for(const m of html.matchAll(/title="([^":]*nasdaq[- ]?100[^":]*)"/gi))if(/component|compan|list/i.test(m[1]))bag.add(m[1].replace(/&amp;/g,"&"));
    not.push(`${ad}: ${r.liste.length} üye, ${r.deg.length} değişiklik [${r.tablolar.join(" | ")}]`);if(!lt&&r.liste.length>=95&&r.liste.length<=110){ndx.liste=r.liste;ndx.kaynak="Wikipedia: "+ad;lt=1}if(!dt&&r.deg.length>=60){ndx.deg=r.deg;ndx.degKaynak=ad;dt=1}}catch(e){not.push(ad+": "+e.message)}};
  const adlar=["Nasdaq-100","List of Nasdaq-100 companies","Historical components of the Nasdaq-100"];for(const ad of adlar)if(!lt||!dt)await dene(ad);for(const ad of bag)if((!lt||!dt)&&!adlar.includes(ad)){adlar.push(ad);await dene(ad)}
  if(!lt||!dt)try{const ara=await getR(W+"action=query&list=search&srlimit=8&srsearch="+encodeURIComponent("Nasdaq-100 components changes added removed"),2,30000,WIKI_UA);for(const x of ara?.query?.search||[])if((!lt||!dt)&&/nasdaq[- ]?100/i.test(x.title)&&!adlar.includes(x.title))await dene(x.title)}catch(e){not.push("arama: "+e.message)}
  // Nasdaq'ın kendi listesi (api.nasdaq.com): kod ve ad; sektör aşağıda tamamlanır
  if(!lt)try{const j=await getR("https://api.nasdaq.com/api/quote/list-type/nasdaq100",2,30000),L=(j?.data?.data?.rows||[]).filter(x=>/^[A-Z][A-Z./]{0,6}$/.test(x.symbol||"")).map(x=>({s:x.symbol.replace("/","."),ad:adKisa(x.companyName||x.symbol),sek:"",alt:""}));
    if(L.length>=95&&L.length<=110){ndx.liste=L;ndx.kaynak="Nasdaq";lt=1}else not.push("api.nasdaq.com: "+L.length+" hisse")}catch(e){not.push("api.nasdaq.com: "+e.message)}
  // Hiçbiri yoksa önceki liste, o listenin gününden sonraki değişikliklerle ilerletilir
  if(!lt&&ndxEski.length){const g0=(eskiMeta.guncel||"").slice(0,10),bugun=new Date().toISOString().slice(0,10),S=new Map(ndxEski.map(h=>[h.s,h]));for(const x of ndx.deg.filter(x=>x.t>g0&&x.t<=bugun).sort((a,b)=>a.t.localeCompare(b.t))){if(x.cikar)S.delete(x.cikar);if(x.ekle&&!S.has(x.ekle))S.set(x.ekle,{s:x.ekle,ad:x.ekleAd||x.ekle,sek:"",alt:""})}ndx.liste=[...S.values()]}
  if(!lt||!dt)hatalar.push("Nasdaq 100 "+[lt?"":"üye listesi",dt?"":"değişiklikler"].filter(Boolean).join(" ve ")+" bulunamadı, önceki kullanıldı · "+not.join(" · ").slice(0,1500));
  // Tutarlılık: listedeki her hissenin son değişikliği "eklendi" olmalı, listede olmayanınki "çıktı"
  const sonD=new Map();for(const x of ndx.deg.slice().sort((a,b)=>a.t.localeCompare(b.t))){if(x.cikar)sonD.set(x.cikar,0);if(x.ekle)sonD.set(x.ekle,1)}const var_=new Set(ndx.liste.map(h=>h.s)),celiski=[...sonD].filter(([s,v])=>(v==1)!=var_.has(s)).map(([s,v])=>s+(v?" listede yok":" hâlâ listede"));
  if(celiski.length){ndx.celiski=celiski;console.log("Nasdaq 100 liste/değişiklik çelişkisi: "+celiski.join(", "))}}
const spSet=new Map(liste.map(h=>[h.s,h]));
{ // Ortak hisselerde ad, sektör ve CIK S&P listesinden; yalnız Nasdaq'takilerin CIK'i SEC'in kod listesinden (olmazsa önceki meta)
  const eskiCik=Object.fromEntries((eskiMeta?.ndx?.liste||[]).map(h=>[h.s,h.cik]));let C={};
  try{const j=await getR("https://www.sec.gov/files/company_tickers.json",2,30000,process.env.SEC_UA||"AlpharaVeri iletisim@example.com");for(const x of Object.values(j||{}))C[x.ticker]=String(x.cik_str).padStart(10,"0")}catch(e){hatalar.push("SEC kod listesi: "+e.message)}
  ndx.liste=ndx.liste.map(h=>{const p=spSet.get(h.s);return p?{s:h.s,ad:p.ad,sek:p.sek,alt:p.alt,cik:p.cik}:{...h,cik:C[h.s.replace(".","-")]||eskiCik[h.s]||null}});
  // Sektörü bilinmeyen (yalnız Nasdaq'taki) hisseler: önceki meta, sonra Nasdaq'ın şirket özeti (ICB adları GICS'e çevrilir)
  for(const h of ndx.liste)if(!h.sek){const e=ndxEski.find(x=>x.s==h.s&&x.sek);if(e){h.sek=e.sek;h.alt=e.alt;continue}
    try{const j=await getR("https://api.nasdaq.com/api/quote/"+encodeURIComponent(h.s)+"/summary?assetclass=stocks",2,20000),d=j?.data?.summaryData||{};h.sek=icbGics(d.Sector?.value);h.alt=d.Industry?.value||""}catch(e){hatalar.push("Nasdaq sektör "+h.s+": "+e.message)}}}
const ndxTek=ndx.liste.filter(h=>!spSet.has(h.s)),tumListe=[...liste,...ndxTek];
console.log(`Nasdaq 100: ${ndx.liste.length} hisse (${ndx.kaynak}), ${ndxTek.length} tanesi S&P 500'de yok (${ndxTek.map(h=>h.s).join(" ")}), ${ndx.deg.length} değişiklik · ${dk()}`);

// ---------- 2) Fiyatlar ----------
const ys=s=>s.replace(/\./g,"-");// BRK.B → BRK-B
const ENDEKS={GSPC:"^GSPC",NDX:"^NDX",DJI:"^DJI",RUT:"^RUT",VIX:"^VIX",SPY:"SPY",QQQ:"QQQ",RSP:"RSP",QQQE:"QQQE",BIL:"BIL",IEF:"IEF",GLD:"GLD",USDTRY:"USDTRY=X",EURUSD:"EURUSD=X",USDCNY:"CNY=X"};// QQQE: eşit ağırlıklı Nasdaq 100; BIL: 1-3 aylık hazine bonosu (nakit getirisi), IEF: 7-10 yıllık tahvil, GLD: altın; EUR ve CNY: yabancı şirket bilançolarını dolara çevirmek için
// Sektör ETF'leri (SPDR): sektör karşılaştırması için
const SEKTOR_ETF={XLK:"Information Technology",XLF:"Financials",XLV:"Health Care",XLY:"Consumer Discretionary",XLP:"Consumer Staples",XLE:"Energy",XLI:"Industrials",XLB:"Materials",XLU:"Utilities",XLRE:"Real Estate",XLC:"Communication Services"};
const ayBas=(()=>{const d=new Date();return Math.floor(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)/864e5)})();
const ESKI_SON=oku("son.json");
const r4=v=>v==null||!isFinite(v)?null:Math.abs(v)>=1000?Math.round(v*100)/100:Math.round(v*1e4)/1e4;
const haftaSonu=g=>{const w=(g+4)%7;return w==0||w==6};
const son={},seri={},semb={hisse:[],endeks:[],cikan:[]};let yi=0,yArd=0,yKapali=false;
async function fiyat(dosya,ysym,tur,enGec=null){const q="/v8/finance/chart/"+encodeURIComponent(ysym)+"?range=10y&interval=1d&events=div%7Csplit&includeAdjustedClose=false";
  let j=null;if(!yKapali){try{j=await getR(YAHOO[(yi++)%YAHOO.length]+q,2)}catch(e){if(++yArd>=25&&!yKapali){yKapali=true;console.log("Yahoo yanıt vermiyor; kalanlar worker üzerinden · "+dk())}}if(j)yArd=0}
  if(!j?.chart?.result?.[0]?.timestamp)j=await getR(API+"/chart/"+encodeURIComponent(ysym)+"?range=10y&interval=1d&events=div%7Csplit",2,40000);
  const res=j?.chart?.result?.[0];if(!res?.timestamp)throw new Error("veri yok");
  const off=res.meta?.gmtoffset??-18000,Q=res.indicators.quote[0],gun=new Map();
  res.timestamp.forEach((t,i)=>{if(Q.close[i]==null)return;const g=Math.floor((t+off)/86400);if(haftaSonu(g))return;gun.set(g,[g,r4(Q.open[i]),r4(Q.high[i]),r4(Q.low[i]),r4(Q.close[i]),Math.round(Q.volume?.[i]||0)])});
  const B=tur=="endeks"?[...gun.values()].sort((a,b)=>a[0]-b[0]):sifirKirp([...gun.values()].sort((a,b)=>a[0]-b[0]));if(B.length<5)throw new Error("çok az veri");
  // El değiştirmiş kod: şirket endeksten çıktıktan sonra başlayan fiyat başka bir şirketindir (ANSS, APC, SPLS, STI…)
  if(enGec!=null&&B[0][0]>=enGec)throw new Error("kod başka şirkete geçmiş");
  // Yahoo son günü geçmişte bazen vermiyor: önceki son.json'daki daha yeni günler korunur
  const son0=B.at(-1)[0],E=ESKI_SON?.h?.[dosya];if(E?.t)for(let i=0;i<E.t.length;i++)if(E.t[i]>son0&&E.c[i]!=null)B.push([E.t[i],E.o[i],E.h[i],E.l[i],E.c[i],E.v[i]||0]);
  const sut=a=>({t:a.map(x=>x[0]),o:a.map(x=>x[1]),h:a.map(x=>x[2]),l:a.map(x=>x[3]),c:a.map(x=>x[4]),v:a.map(x=>x[5])});
  const ev=res.events||{},d=Object.values(ev.dividends||{}).map(x=>[Math.floor((x.date+off)/86400),r4(x.amount)]).sort((a,b)=>a[0]-b[0]);
  const b=Object.values(ev.splits||{}).map(x=>[Math.floor((x.date+off)/86400),x.numerator,x.denominator]).sort((a,b)=>a[0]-b[0]);
  yaz("f/"+dosya+".json",{s:dosya,...sut(B.filter(x=>x[0]<ayBas)),d,b});son[dosya]=sut(B.filter(x=>x[0]>=ayBas));semb[tur].push(dosya);seri[dosya]={B,d}}
await havuz(Object.entries({...ENDEKS,...Object.fromEntries(Object.keys(SEKTOR_ETF).map(k=>[k,k]))}),2,([f,y])=>fiyat(f,y,"endeks"),"endeksler");
const dosyaAd=s=>s.replace(/[^A-Za-z0-9.-]/g,"_");
await havuz(tumListe.map(h=>h.s),4,s=>fiyat(dosyaAd(s),ys(s),"hisse"),"hisseler");
// Hayatta kalma: son 10 yılda endeksten çıkanlar. Yahoo'da çoğunun (birleşme, iflas) verisi yok; bulunamayanlar 30 gün sonra yeniden denenir.
const listeSet=new Set(tumListe.map(h=>h.s)),g10=new Date(Date.now()-10.2*365.25*864e5).toISOString().slice(0,10);
const eskiYok=eskiMeta?.yokDeneme||{},yokDeneme={},bugunG=Math.floor(Date.now()/864e5);
const cikanlar=[...new Set([...deg,...ndx.deg].filter(x=>x.cikar&&x.t>=g10).map(x=>x.cikar.trim()))].filter(s=>s&&!listeSet.has(s)&&/^[A-Z.]{1,6}$/.test(s));
const cikisGun=s=>Math.max(...[...deg,...ndx.deg].filter(x=>x.cikar?.trim()==s).map(x=>Math.floor(Date.parse(x.t)/864e5)));
// Yahoo'da olmayan şirketlerin SEC'ten kurulan dosyaları (veri/cikan_sec.mjs) olduğu gibi kalır; kodu alan başka şirketin fiyatı üstüne yazılmaz
const secten=new Set(cikanlar.filter(s=>oku("f/"+dosyaAd(s)+".json")?.kaynak=="sec")),denenecek=cikanlar.filter(s=>!secten.has(s)&&!(eskiYok[s]&&bugunG-eskiYok[s]<30&&!(YENI_KOD[s]&&!eskiMeta?.kodSurum)));
await havuz(denenecek,3,async s=>{try{await fiyat(dosyaAd(s),ys(YENI_KOD[s]||s),"cikan",cikisGun(s))}catch(e){if(/başka şirkete/.test(e.message)){if((oku("f/"+dosyaAd(s)+".json")?.t?.[0]??Infinity)<cikisGun(s))return;/* arşivdeki dosya eski şirketin kendi geçmişi */yokDeneme[s]=bugunG;for(const k of ["f/","t/"])fs.rmSync(path.join(CIKTI,k+dosyaAd(s)+".json"),{force:true})}else if(!fs.existsSync(path.join(CIKTI,"f/"+dosyaAd(s)+".json")))yokDeneme[s]=bugunG}},"çıkanlar");
// Denenmeyen ama dosyası olan çıkanlar listede kalsın; bulunamayanların deneme tarihi korunur
for(const s of cikanlar){if(!semb.cikan.includes(s)&&fs.existsSync(path.join(CIKTI,"f/"+dosyaAd(s)+".json"))&&!yokDeneme[s]){semb.cikan.push(s);const E=ESKI_SON?.h?.[dosyaAd(s)];if(E)son[dosyaAd(s)]=E}if(!secten.has(s)&&!yokDeneme[s]&&eskiYok[s]&&!denenecek.includes(s))yokDeneme[s]=eskiYok[s]}
// Bu çalışmada alınamayan liste hisseleri: eski son.json korunur (uygulama dünkü veriyle çalışır)
for(const h of tumListe){const f=dosyaAd(h.s);if(!son[f]&&ESKI_SON?.h?.[f]&&ESKI_SON.ay==new Date().toISOString().slice(0,7))son[f]=ESKI_SON.h[f]}

// ---------- 3) Özet (liste ekranı) ----------
// [son fiyat, son gün, 1g %, 1h %, 1a %, YB %, 1y %, 52h yüksek, 52h düşük, 20 gün ort. işlem hacmi (milyon $), 12 ay temettü verimi %]
const yuzde=(a,b)=>a&&b?Math.round((a/b-1)*1e4)/100:null;
function ozetSatir(B,d){const n=B.length,c=B[n-1][4],g=B[n-1][0],at=gg=>{let i=n-1;while(i>0&&B[i][0]>gg)i--;return B[i][0]<=gg?B[i][4]:null};
  const yb=Math.floor(Date.UTC(new Date(g*864e5).getUTCFullYear(),0,1)/864e5)-1,y1=B.filter(x=>x[0]>g-365);
  const hac=B.slice(-20).reduce((s,x)=>s+(x[4]||0)*(x[5]||0),0)/Math.min(20,n)/1e6,tem=d.filter(x=>x[0]>g-365).reduce((s,x)=>s+x[1],0);
  // Teknik: 50/200 günlük ortalamaya uzaklık %, RSI(14), yıllık oynaklık %
  const C=B.map(x=>x[4]),ort=k=>n>=k?C.slice(-k).reduce((p,x)=>p+x,0)/k:null,uz=k=>{const o=ort(k);return o?Math.round((c/o-1)*1e4)/100:null};
  let rsi=null;if(n>15){let u=0,d=0;for(let i=1;i<n;i++){const df=C[i]-C[i-1],up=df>0?df:0,dn=df<0?-df:0;if(i<=14){u+=up/14;d+=dn/14}else{u=(u*13+up)/14;d=(d*13+dn)/14}}rsi=Math.round((d?100-100/(1+u/d):100)*10)/10}
  const R=[];for(let i=Math.max(1,n-252);i<n;i++)if(C[i-1])R.push(Math.log(C[i]/C[i-1]));const m=R.reduce((p,x)=>p+x,0)/(R.length||1),vol=R.length>50?Math.round(Math.sqrt(R.reduce((p,x)=>p+(x-m)**2,0)/(R.length-1)*252)*1e4)/100:null;
  return [c,g,n>1?yuzde(c,B[n-2][4]):null,yuzde(c,at(g-7)),yuzde(c,at(g-30)),yuzde(c,at(yb)),yuzde(c,at(g-365)),r4(Math.max(...y1.map(x=>x[2]??x[4]))),r4(Math.min(...y1.map(x=>x[3]??x[4]))),Math.round(hac*10)/10,tem?Math.round(tem/c*1e4)/100:0,uz(50),uz(200),rsi,vol]}
const oz={};for(const [k,x] of Object.entries(seri))try{oz[k]=ozetSatir(x.B,x.d)}catch(e){}
for(const h of tumListe){const f=dosyaAd(h.s);if(!oz[f]){const E=oku("ozet.json")?.h?.[f];if(E)oz[f]=E}}
const sonGun=Math.max(...Object.values(oz).map(x=>x[1]));
yaz("son.json",{ay:new Date().toISOString().slice(0,7),h:son});
yaz("ozet.json",{guncel:new Date().toISOString(),sonGun,alan:["fiyat","gun","g1","h1","a1","yb","y1","y52h","y52d","hacim","temettu","sma50Uzak","sma200Uzak","rsi","vol"],h:oz});
const eksik=tumListe.filter(h=>!oz[dosyaAd(h.s)]).map(h=>h.s);
yaz("meta.json",{guncel:new Date().toISOString(),ay:new Date().toISOString().slice(0,7),sure:Math.round((Date.now()-T0)/1000),listeKaynak,degKaynak,
  liste,deg:deg.filter(x=>x.t>=g10),ndx:{...ndx,deg:ndx.deg.filter(x=>x.t>=g10)},endeks:semb.endeks,sektorEtf:SEKTOR_ETF,cikan:semb.cikan.sort(),yokDeneme,eksik,hata:hatalar.slice(0,60),istek:say,kodSurum:1});
console.log(`Bitti · ${dk()} · hisse ${semb.hisse.length}/${tumListe.length}, endeks ${semb.endeks.length}, çıkan bulunan ${semb.cikan.length}/${cikanlar.length}, eksik ${eksik.length}, hata ${hatalar.length}`);
if(hatalar.length)console.log(hatalar.slice(0,20).join("\n"));
if(semb.hisse.length<liste.length*0.5&&!Object.keys(oz).length)process.exit(1);
