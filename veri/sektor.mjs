// Sektör analizi → data/sektor.json (uygulamanın ABD › Sektör analizi ekranı). 11 GICS sektörü ve en az 3 şirketli alt sektörler; S&P 500 üyeleri.
// Hesap veri/sektor_cekirdek.mjs'de (uygulama deposundaki veri/sektor_cekirdek.mjs ile aynı dosya). Tutarlar ABD TÜFE'si (BLS) ile enflasyondan arındırılır.
import fs from "node:fs";import path from "node:path";import {pathToFileURL} from "node:url";import {analiz,ceyNo,gunNo} from "./sektor_cekirdek.mjs";
const GUN=864e5,oku=p=>{try{return JSON.parse(fs.readFileSync(p,"utf8"))}catch(e){return null}},ad=s=>s.replace(/[^A-Za-z0-9.-]/g,"_"),ok=v=>v!=null&&isFinite(v);
// ABD TÜFE endeksi (CUUR0000SA0): 2024 öncesi yıl sonu değerleri sabit, sonrası BLS'ten; alınamazsa son dosyadaki değerler kullanılır
async function tufe(eski){const y=new Date().getUTCFullYear(),M=new Map(eski||[]);try{const j=await (await fetch(`https://api.bls.gov/publicAPI/v1/timeseries/data/CUUR0000SA0?startyear=${y-2}&endyear=${y}`,{signal:AbortSignal.timeout(20000)})).json();
    for(const d of j?.Results?.series?.[0]?.data||[]){const m=/^M(\d\d)$/.exec(d.period),v=parseFloat(d.value);if(m&&+m[1]<=12&&v>200)M.set(Date.UTC(+d.year,+m[1]-1,1)/GUN,v)}}catch(e){console.log("BLS TÜFE alınamadı, eski değerler kullanılıyor: "+e.message)}
  return [...M].sort((a,b)=>a[0]-b[0])}
const tufeAt=(T,g)=>{const n=T.length;if(g<=T[0][0])return T[0][1];if(g>=T[n-1][0]){const b=T.findLast(x=>x[0]<=T[n-1][0]-360)||T[0],y=(T[n-1][1]/b[1])**(365/(T[n-1][0]-b[0]));return T[n-1][1]*y**((g-T[n-1][0])/365)}const i=T.findIndex(x=>x[0]>g),[a,b]=[T[i-1],T[i]];return a[1]+(b[1]-a[1])*(g-a[0])/(b[0]-a[0])};
// Son 12 ay toplamları: dört ardışık çeyrek; çeyrek yoksa (20-F) yıllık
function son12(t,k,mutlak){const M=new Map(),q=t.q[k]||[],f=v=>mutlak?Math.abs(v):v;for(const [d,v] of t.a[k]||[])M.set(ceyNo(d),f(v));
  for(let i=3;i<q.length;i++){const s=(Date.parse(q[i][0])-Date.parse(q[i-3][0]))/GUN;if(s>255&&s<295)M.set(ceyNo(q[i][0]),q.slice(i-3,i+1).reduce((a,x)=>a+f(x[1]),0))}return M}
function stok(t,k){const M=new Map();for(const g of ["a","q"])for(const [d,v] of t[g][k]||[])M.set(ceyNo(d),v);return M}
export function sirket(h,t,f,T){const A={gel:son12(t,"TotalRevenue"),ebit:son12(t,"EBIT"),pre:son12(t,"PretaxIncome"),faiz:son12(t,"InterestExpense",1),amr:son12(t,"Depreciation",1),net:son12(t,"NetIncome"),cfo:son12(t,"OperatingCashFlow"),capex:son12(t,"Capex",1),
    ozk:stok(t,"StockholdersEquity"),cd:stok(t,"CurrentDebt"),ld:stok(t,"LongTermDebt"),nk:stok(t,"CashAndCashEquivalents"),kv:stok(t,"ShortTermInvestments")},fin=h.sek=="Financials",K=new Map(),D=new Map();
  for(const g of ["a","q"])for(const k of ["NetIncome","TotalRevenue","TotalAssets"])for(const [d] of t[g][k]||[])D.set(ceyNo(d),d);
  for(const [q,d] of D){const v=k=>A[k].get(q)??null,eb=v("ebit")??(v("pre")!=null?v("pre")+(v("faiz")||0):null),b=v("cd")!=null||v("ld")!=null?(v("cd")||0)+(v("ld")||0):null,g=gunNo(d);let s=0;for(let i=0;i<12;i++)s+=tufeAt(T,g-15-i*30.4);
    const x={gel:v("gel"),fav:!fin&&eb!=null&&v("amr")!=null?eb+v("amr"):null,net:v("net"),ozk:v("ozk"),nb:b!=null?b-(v("nk")||0)-(v("kv")||0):null,fcf:v("cfo")!=null&&v("capex")!=null?v("cfo")-v("capex"):null,capex:v("capex"),amr:v("amr"),ps:tufeAt(T,g),pr:s/12,acik:t.f?.[d]?gunNo(t.f[d]):g+(t.q.NetIncome?.length?50:110)};
    if(ok(x.gel)||ok(x.net))K.set(q,x)}
  // Bilançodaki hisse sayısı o günkü; fiyatlar bugünkü bölünme ölçeğinde. Sonraki bölünmelerle çarpılır
  const P=[...(t.a.OrdinarySharesNumber||[]),...(t.q.OrdinarySharesNumber||[])].concat(t.payGuncel?[t.payGuncel]:[]).map(([d,v])=>[gunNo(d),v]).sort((a,b)=>a[0]-b[0]).map(([g,v])=>[g,(f.b||[]).reduce((a,[bg,n,z])=>bg>g?a*n/z:a,v)]);
  return {s:h.s,sek:h.sek,alt:h.alt,fin,K,G:f.G,C:f.C,pay:g=>{let v=P[0]?.[1]??null;for(const x of P){if(x[0]>g)break;v=x[1]}return v}}}
export async function sektorYaz(D="data"){const M=oku(path.join(D,"meta.json")),son=oku(path.join(D,"son.json")).h,eski=oku(path.join(D,"sektor.json")),T=await tufe(eski?.tufe||oku(new URL("abd_tufe.json",import.meta.url).pathname)),C=[];
  const seri=s=>{const x=oku(path.join(D,"f",ad(s)+".json")),y=son[ad(s)]||{t:[],c:[]};if(!x)return null;const o={G:[],C:[],b:x.b||[]};for(const z of [x,y])z.t.forEach((g,i)=>{if(z.c[i]>0&&(!o.G.length||g>o.G.at(-1))){o.G.push(g);o.C.push(z.c[i])}});return o};
  for(const h of M.liste){if(["GOOG","FOX","NWS"].includes(h.s))continue;const t=oku(path.join(D,"t",ad(h.s)+".json")),f=seri(h.s);if(t?.q&&t?.a&&f)C.push(sirket(h,t,f,T))} // ikinci hisse sınıfları iki kez sayılmaz
  const X=seri("GSPC"),R=analiz(C,X.G.map((g,i)=>[g,X.C[i]]),{sina:1,bas:2018,enAz:10,alt:3});if(Object.keys(R.s).length<11)throw new Error("sektör eksik");
  fs.writeFileSync(path.join(D,"sektor.json"),JSON.stringify({guncel:new Date().toISOString(),kaynak:"SEC bilançoları, Yahoo fiyatları, BLS TÜFE",...R,tufe:T}));return R}
if(process.argv[1]&&import.meta.url==pathToFileURL(process.argv[1]).href){const R=await sektorYaz(process.argv[2]);console.log("Sektör analizi: "+Object.keys(R.s).length+" sektör");if(process.env.AYRINTI)console.log(JSON.stringify(R.sinama),"\n"+Object.entries(R.s).map(([k,x])=>[k.padEnd(24),x.n,x.puan,x.b?.k,x.b?.b1,x.b?.b3,"b5",x.b5,x.b5m,"gen",x.gen,"kar",x.kar,"fm",x.fm,x.fm3,"roe",x.roe,"nbf",x.nbf,"fcf",x.fcf,"yat",x.yat,"fk",x.fk,x.pddd,"bag",x.bag,"f12",x.f12,"g12",x.g12].join(" ")+"\n     "+x.alt.map(a=>a.ad+" "+a.b?.b1+"/"+a.puan).join(", ")).join("\n"))}
