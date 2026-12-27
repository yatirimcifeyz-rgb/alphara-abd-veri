// ABD verisinin denetimi (her gece) ve otomatik düzeltmesi (haftada bir, cumartesi; DUZELT=0 iken yalnız denetim) (veri.yml, son adım). Ayrıntı: README.
//  1) Son işlem günü ya da aradaki bir günü eksik hisse → Nasdaq'ın günlük geçmişinden tamamlanır (son.json, ozet.json).
//  2) Hisse sayısı, satış gibi bilanço hataları → veri/pay.mjs ve veri/sec.mjs haftalık çalışmada onarır; burada sayılır.
//  3) Yine de düzelmeyenler meta.json'a yazılır: denetim {t, sorun:[], bilgi:[], duzeltme:[]}; uygulama "Veri sağlığı" kartında gösterir.
// Tek başına: node veri/denetim.mjs (AG=0: ağa çıkmadan yalnız denetim)
import fs from "node:fs";import path from "node:path";import {pathToFileURL} from "node:url";
const GUN=864e5,g2=g=>new Date(g*GUN).toISOString().slice(0,10),ad=s=>s.replace(/[^A-Za-z0-9.-]/g,"_"),oku=(C,f)=>{try{return JSON.parse(fs.readFileSync(path.join(C,f),"utf8"))}catch(e){return null}};
const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",say=v=>{const n=+String(v??"").replace(/[$,]/g,"");return isFinite(n)&&n>0?n:null};
const seri=(C,S,f)=>{const x=oku(C,"f/"+f+".json"),y=S.h?.[f];if(!x&&!y)return null;const o={b:x?.b||[]};for(const k of ["t","o","h","l","c","v"])o[k]=[...(x?.[k]||[]),...(y?.[k]||[])];return o};
// Nasdaq günlük geçmişi yanıtı → [[gün,a,y,d,k,hacim]]
export function nasdaqOku(j){return (j?.data?.tradesTable?.rows||[]).map(r=>{const m=String(r.date).match(/(\d\d)\/(\d\d)\/(\d{4})/);return m?[Date.UTC(+m[3],m[1]-1,+m[2])/GUN,say(r.open),say(r.high),say(r.low),say(r.close),say(r.volume)||0]:null}).filter(r=>r&&r[4])}
// Eksik günleri ekler. Yalnız ortak günlerde iki kaynak aynı ölçekteyse (%1 içinde, en az 3 gün); dönüş: eklenen günler
export function gunEkle(y,gecmis,N,takvim){const M=new Map(y.t.map((t,i)=>[t,y.c[i]])),H=new Map([...gecmis,...M]),ort=N.filter(r=>H.get(r[0])>0);if(ort.length<3||ort.filter(r=>Math.abs(r[4]/H.get(r[0])-1)<0.01).length<ort.length*0.8)return [];
  const ek=N.filter(r=>takvim.has(r[0])&&!H.has(r[0]));for(const r of ek){let i=y.t.findIndex(t=>t>r[0]);if(i<0)i=y.t.length;["t","o","h","l","c","v"].forEach((k,n)=>y[k].splice(i,0,r[n]))}return ek.map(r=>r[0])}
export function denetle(C="data",duzeltme=[]){const sorun=[],bilgi=[],M=oku(C,"meta.json"),S=oku(C,"son.json")||{h:{}},T=oku(C,"temel.json")?.h||{},B=oku(C,"borsa_pay.json")?.h||{},L=[...new Map([...M.liste,...(M.ndx?.liste||[])].map(h=>[h.s,h])).values()],
    ekle=(a,A,sinir)=>{if(A.length>sinir)sorun.push(a+": "+A.length+" ("+A.slice(0,6).join(", ")+(A.length>6?"…":"")+")");else if(A.length)bilgi.push(a+": "+A.join(", "))};
  const ref=seri(C,S,"SPY"),son=ref.t.at(-1),geri=[],bos=[],bicim=[],sic=[],bilYok=[],eski=[],belge=[],payYok=[],fark=[],onar=[];let satis=0;
  for(const h of L){const f=ad(h.s),x=seri(C,S,f);if(!x?.t.length){geri.push(h.s+" yok");continue}const V=new Set(x.t);if(x.t.at(-1)<son)geri.push(h.s);const n=ref.t.filter(g=>g>x.t[0]&&g<x.t.at(-1)&&!V.has(g)).length;if(n)bos.push(h.s+" "+n);
    let k=0;for(let i=0;i<x.t.length;i++){if(!(x.c[i]>0)||(i&&x.t[i]<=x.t[i-1])||(x.h[i]!=null&&x.h[i]<x.c[i]*0.995)||(x.l[i]!=null&&x.l[i]>x.c[i]*1.005))k++;
      // Bölünme oranına (2:1, 3:1, 1:10…) çok yakın bir günlük değişim ve kayıtlı bölünme yoksa: uygulanmamış bölünme
      if(i&&x.t[i]>son-400){const r=x.c[i]/x.c[i-1],q=r>1?r:1/r,t=Math.round(q);if(t>=2&&Math.abs(q/t-1)<0.03&&!x.b.some(b=>Math.abs(b[0]-x.t[i])<6))sic.push(h.s+" "+g2(x.t[i]))}}if(k)bicim.push(h.s+" "+k);
    const t=oku(C,"t/"+f+".json");if(!t?.q){if(h.cik)bilYok.push(h.s);continue}const d=[t.q.NetIncome?.at(-1)?.[0],t.a.NetIncome?.at(-1)?.[0],t.q.TotalAssets?.at(-1)?.[0]].filter(Boolean).sort().at(-1),yillik=!t.q.NetIncome?.length||t.q.NetIncome.at(-1)[0]<(t.a.NetIncome?.at(-1)?.[0]||"");
    if(!d)bilYok.push(h.s);else if(Date.now()-Date.parse(d)>(yillik?550:200)*GUN)eski.push(h.s+" "+d);if(t.onarim?.pay?.some(z=>z[0]>="2016"&&z[2]))onar.push(h.s);if(t.onarim?.satis)satis++;if(t.belge)belge.push(h.s);
    const pd=T[h.s]?.[0];if(d&&!(pd>0))payYok.push(h.s);else if(pd>0&&B[h.s]>0){const r=pd*1e9/(B[h.s]*x.c.at(-1));if(r>1.3||r<1/1.3)fark.push(h.s+" "+Math.round(r*100)+"%")}}
  ekle("Son işlem gününün fiyatı olmayan hisse",geri,3);ekle("Arada işlem günü eksik hisse",bos,3);ekle("Biçimi bozuk fiyat dosyası",bicim,0);ekle("Uygulanmamış bölünme olabilecek fiyat sıçraması",sic,0);
  ekle("Bilançosu olmayan hisse",bilYok,5);ekle("Bilançosu 200 günden eski hisse",eski,L.length*0.03);ekle("Piyasa değeri hesaplanamayan hisse",payYok,5);
  // Birleşme, sınıflı hisse ya da son bilançodan sonraki sermaye değişikliği yüzünden olabilir; bilanço yayımlanınca kendiliğinden düzelir
  ekle("Piyasa değeri Nasdaq'tan %30'dan çok farklı hisse",fark,L.length*0.03);
  // Haftalık ikinci kaynak karşılaştırması (veri/capraz.mjs). Tek tük gün farkı iki kaynağın yuvarlamasıdır; bir hissede günlerin %3'ünden çoğu tutmuyorsa sorundur
  const Z=oku(C,"capraz.json");if(Z?.hisse){const z=Z.fark.filter(f=>f[1]>Z.gun/Z.hisse*0.03).map(f=>f[0]+" "+f[1]);ekle("Fiyatı Nasdaq ile tutmayan hisse",z,3);
    bilgi.push(`Nasdaq ile karşılaştırma (${Z.t.slice(0,10)}, ${Z.yil} yıl): ${Z.hisse} hissenin ${Z.gun.toLocaleString("tr-TR")} gününden ${Z.farkGun.toLocaleString("tr-TR")} tanesi farklı; ${Z.bilSay.toLocaleString("tr-TR")} bilanço tutarından ${(Z.satis.length+Z.kar.length).toLocaleString("tr-TR")} tanesi farklı (çoğu bankalarda gelir tanımı ve sonradan düzeltilmiş yıllar)`)}
  if(M.eksik?.length)ekle("Fiyatı alınamayan hisse",M.eksik,3);
  if(onar.length)duzeltme=[...duzeltme,"Hisse sayısı hatası onarılan şirket: "+onar.length+" ("+onar.slice(0,8).join(", ")+(onar.length>8?"…":"")+")"];if(belge.length)duzeltme=[...duzeltme,"SEC derlemesinde olmayan bilançosu raporun kendisinden tamamlanan şirket: "+belge.length+" ("+belge.slice(0,8).join(", ")+(belge.length>8?"…":"")+")"];if(satis)duzeltme=[...duzeltme,"Satış tutarı onarılan şirket: "+satis];
  return {t:new Date().toISOString(),sorun,bilgi,duzeltme,hisse:L.length,sonGun:g2(son)}}
// Eksik günleri Nasdaq'tan tamamla (en fazla 40 hisse; daha çoğu genel bir kesintidir, ertesi gün Yahoo tamamlar)
export async function tamamla(C="data"){const M=oku(C,"meta.json"),S=oku(C,"son.json"),O=oku(C,"ozet.json"),ref=seri(C,S,"SPY"),ay=Math.floor(Date.parse(S.ay+"-01")/GUN),tak=new Set(ref.t.filter(g=>g>=ay)),son=ref.t.at(-1),not=[];
  const L=[...new Set([...M.liste,...(M.ndx?.liste||[])].map(h=>h.s))].filter(s=>{const x=seri(C,S,ad(s));if(!x?.t.length)return false;const V=new Set(x.t);return [...tak].some(g=>g>x.t[0]&&!V.has(g))});
  for(const s of L.slice(0,40)){const f=ad(s);try{const u="https://api.nasdaq.com/api/quote/"+encodeURIComponent(s)+"/historical?assetclass=stocks&limit=60&fromdate="+g2(ay-20)+"&todate="+g2(son+1),r=await fetch(u,{headers:{"User-Agent":UA,Accept:"application/json"},signal:AbortSignal.timeout(25000)}),N=nasdaqOku(await r.json());
      const y=S.h[f]||={t:[],o:[],h:[],l:[],c:[],v:[]},x=oku(C,"f/"+f+".json"),ek=gunEkle(y,(x?.t||[]).map((t,i)=>[t,x.c[i]]).slice(-30),N,tak);if(!ek.length)continue;not.push(s+" "+ek.map(g2).join(" "));
      const z=O?.h?.[f],c=y.c.at(-1),k=[...(x?.c||[]),...y.c];if(z&&y.t.at(-1)>z[1]){z[0]=c;z[1]=y.t.at(-1);z[2]=Math.round((c/k.at(-2)-1)*1e4)/100}}catch(e){console.log(s+": Nasdaq geçmişi alınamadı ("+e.message+")")}await new Promise(r=>setTimeout(r,400))}
  if(not.length){fs.writeFileSync(path.join(C,"son.json"),JSON.stringify(S));if(O)fs.writeFileSync(path.join(C,"ozet.json"),JSON.stringify(O))}
  return not.length?["Nasdaq'tan tamamlanan fiyat: "+not.join(", ")]:[]}
if(process.argv[1]&&import.meta.url==pathToFileURL(process.argv[1]).href){const C=process.env.CIKTI||"data";let d=[];if(process.env.AG!="0"&&process.env.DUZELT!="0")try{d=await tamamla(C)}catch(e){console.log("tamamlama: "+e.message)}
  const R=denetle(C,d);for(const [k,A] of [["SORUN",R.sorun],["bilgi",R.bilgi],["düzeltildi",R.duzeltme]])for(const x of A)console.log(k+" · "+x);const m=oku(C,"meta.json");m.denetim=R;fs.writeFileSync(path.join(C,"meta.json"),JSON.stringify(m))}
