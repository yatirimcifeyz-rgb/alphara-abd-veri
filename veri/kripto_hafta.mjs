// Alphara kripto model portföy verisi (Sürüm 154): tüm coinlerin haftalık kapanışı ve haftalık dolar hacmi tek dosyada
// Üretir: data/kripto/hafta.json {t:[hafta başı günleri (UTC gün sayısı, pazartesi)], h:{SEMBOL:{i:ilk hafta sırası, c:[kapanış], v:[hacim, mn $]}}}
// Telefon model portföy testi için 100 ayrı dosya indirmesin diye. Girdi: kripto.mjs'nin yazdığı f/*.json ve son.json.
import fs from "node:fs";import path from "node:path";
const CIKTI=process.env.CIKTI||"data/kripto";
const oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(CIKTI,f),"utf8"))}catch(e){return null}};
const HARIC=new Set(["USYC","USTB","BUIDL","USDY","WTIC"]);// fonlar ve emtia tokenleri (kripto para değil)
const bugun=Math.floor(Date.now()/864e5),hf=g=>Math.floor((g+3)/7);// 1970-01-01 perşembe: (g+3)/7 pazartesiden başlayan hafta
const son=oku("son.json")?.h||{},meta=oku("meta.json"),seriler={};
const dosyalar=fs.readdirSync(path.join(CIKTI,"f")).filter(f=>f.endsWith(".json")).map(f=>f.slice(0,-5));
for(const s of new Set([...dosyalar,...Object.keys(son)])){if(HARIC.has(s))continue;const f=oku("f/"+s+".json"),S=son[s],m=new Map();
  if(f)f.t.forEach((g,i)=>m.set(g,[f.c[i],f.v?.[i]||0]));if(S)S.t.forEach((g,i)=>m.set(g,[S.c[i],S.v?.[i]||0]));
  const G=[...m.keys()].filter(g=>g<bugun).sort((a,b)=>a-b);if(G.length<20)continue;
  const W=new Map();for(const g of G){const w=hf(g),[c,v]=m.get(g);if(!(c>0))continue;const o=W.get(w)||{c:null,v:0,n:0};o.c=c;o.v+=v;o.n++;W.set(w,o)}
  seriler[s]=W}
// Son hafta henüz bitmediyse de yazılır (son kapanış o haftanın son günü); uygulama son haftayı "devam ediyor" sayar
let w0=Infinity,w1=-Infinity;for(const W of Object.values(seriler))for(const w of W.keys()){if(w<w0)w0=w;if(w>w1)w1=w}
const h={};for(const [s,W] of Object.entries(seriler)){const ks=[...W.keys()].sort((a,b)=>a-b),i=ks[0]-w0,c=[],v=[];
  for(let w=ks[0];w<=ks.at(-1);w++){const o=W.get(w);c.push(o?.c??null);v.push(o?Math.round(o.v/1e4)/100:0)}
  // eksik haftaları bir önceki kapanışla doldur (veri boşluğu getiri sıfır sayılır)
  for(let j=1;j<c.length;j++)if(c[j]==null)c[j]=c[j-1];
  h[s]={i,c,v}}
const t=[];for(let w=w0;w<=w1;w++)t.push(w*7-3);
const ad={};for(const x of meta?.liste||[])ad[x.s]=x.ad;
const out={guncel:new Date().toISOString(),t,h,ad};
const p=path.join(CIKTI,"hafta.json"),s=JSON.stringify(out);fs.writeFileSync(p,s);
console.log(`hafta.json: ${Object.keys(h).length} coin, ${t.length} hafta, ${(s.length/1024).toFixed(0)} KB`);
