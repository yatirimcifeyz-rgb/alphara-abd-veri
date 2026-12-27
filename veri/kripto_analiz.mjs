// Alphara kripto analiz (Sürüm 172): kripto.mjs'nin yazdığı günlük geçmişten teknik, risk, korelasyon ve döngü ölçüleri.
// İnternete çıkmaz; yalnızca data/kripto içindeki dosyaları okur. Telefon 100 dosya indirmesin diye hesap burada yapılır.
// Üretir: data/kripto/analiz.json
//   alan   : h dizilerindeki sütunların adı
//   h      : {SEMBOL:[...]} coin başına ölçüler
//   grup   : {SEMBOL: grup kodu}
//   kor    : {s:[semboller], m:[üst üçgen, satır satır, -100..100]} son 90 günün günlük getiri korelasyonu
//   seri   : {t0, alt, g50, g200} günlük: Bitcoin'i 90 günde geçenlerin ve ortalamasının üstünde olanların yüzdesi
//   btc    : {h:[[gün, fiyat]] haftalık (2011'den), a:[[YYYYAA, ay sonu]], gos:{...}, gecmis:[...]}
//   ethA   : [[YYYYAA, ay sonu]]
// Günler UTC gün sayısıdır (1970-01-01 = 0).
import fs from "node:fs";import path from "node:path";
const CIKTI=process.env.CIKTI||"data/kripto";
const oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(CIKTI,f),"utf8"))}catch(e){return null}};
const yuv=(v,b=1)=>v==null||!isFinite(v)?null:Math.round(v*10**b)/10**b;
const ort=A=>A.reduce((a,b)=>a+b,0)/A.length;
export const std=A=>{const m=ort(A);return Math.sqrt(A.reduce((a,b)=>a+(b-m)**2,0)/(A.length-1))};
// Wilder RSI: ilk n değişimin düz ortalaması, sonrası üstel
export function rsi(C,n=14){if(C.length<n*3)return null;let y=0,d=0;for(let i=1;i<=n;i++){const f=C[i]-C[i-1];if(f>0)y+=f;else d-=f}y/=n;d/=n;
  for(let i=n+1;i<C.length;i++){const f=C[i]-C[i-1];y=(y*(n-1)+Math.max(f,0))/n;d=(d*(n-1)+Math.max(-f,0))/n}return d==0?(y==0?50:100):100-100/(1+y/d)}
export function korBeta(X,Y){const n=X.length;if(n<30)return [null,null];const mx=ort(X),my=ort(Y);let xy=0,xx=0,yy=0;for(let i=0;i<n;i++){xy+=(X[i]-mx)*(Y[i]-my);xx+=(X[i]-mx)**2;yy+=(Y[i]-my)**2}return xx&&yy?[xy/Math.sqrt(xx*yy),xy/yy]:[null,null]}
export const yuzdelik=(A,p)=>{const B=[...A].sort((a,b)=>a-b),i=(B.length-1)*p,k=Math.floor(i);return B[k]+(B[Math.min(k+1,B.length-1)]-B[k])*(i-k)};
// Eksik günleri önceki kapanışla dolduran sık dizi: {g0, c:[...]}
export function sik(M){const G=[...M.keys()].sort((a,b)=>a-b);if(!G.length)return null;const g0=G[0],c=[];let s=null;for(let g=g0;g<=G.at(-1);g++){const v=M.get(g);if(v>0)s=v;c.push(s)}return {g0,c}}
const GRUP=[["meme",/^Meme$|Meme/],["gizli",/Privacy/],["borsa",/Centralized Exchange \(CEX\) Token/],["ai",/Artificial Intelligence|^AI /],["l2",/Layer 2/],["l1",/Layer 1/],["altyapi",/Oracle|DePIN|Storage|Infrastructure/],["rwa",/Real World Assets/],["defi",/DeFi|DEX|Lending|Perpetuals|Yield/],["l1",/Smart Contract Platform|Proof of|Bitcoin Fork/]];
const GRUP_EL={BTC:"l1",ETH:"l1",BNB:"l1",XRP:"l1",SOL:"l1",HYPE:"defi",LINK:"altyapi",ZEC:"gizli",XMR:"gizli",DASH:"gizli",UNI:"defi",AAVE:"defi",TAO:"ai",ONDO:"rwa",WLD:"ai",LTC:"l1",BCH:"l1",BSV:"l1",XLM:"l1"};
export const grupBul=(s,kat)=>{if(GRUP_EL[s])return GRUP_EL[s];for(const [k,r] of GRUP)if((kat||[]).some(x=>r.test(x)))return k;return "diger"};

function calis(){const meta=oku("meta.json"),son=oku("son.json")?.h||{},bilgi=oku("bilgi.json")?.h||{},D={};
  if(!meta?.liste?.length){console.error("meta.json yok");process.exit(1)}
  for(const x of meta.liste){const f=oku("f/"+x.s+".json"),S=son[x.s],m=new Map(),v=new Map();
    // CoinGecko'nun günlük noktası 00:00 UTC fiyatıdır, yani bir önceki günün kapanışı. Düzeltildiği yazmayan kayıt (gd yok) burada bir gün geri alınır; f ve son.json ayrı ayrı bakılır.
    const cg=(f?.k||x.k)=="coingecko",kay=cg&&!f?.gd?1:0,kayS=cg&&!S?.gd?1:0;
    if(f)f.t.forEach((g,i)=>{m.set(g-kay,f.c[i]);v.set(g-kay,f.v?.[i]||0)});if(S)S.t.forEach((g,i)=>{m.set(g-kayS,S.c[i]);v.set(g-kayS,S.v?.[i]||0)});const d=sik(m);if(d){d.v=v;D[x.s]=d}}
  const B=D.BTC;if(!B){console.error("Bitcoin geçmişi yok");process.exit(1)}const sonG=B.g0+B.c.length-1;
  const al=(d,g)=>g<d.g0||g-d.g0>=d.c.length?null:d.c[g-d.g0],sma=(d,g,n)=>{if(g-n+1<d.g0||g-d.g0>=d.c.length)return null;let t=0;for(let i=g-n+1;i<=g;i++)t+=d.c[i-d.g0];return t/n};
  const getiri=(d,g,n)=>{const a=al(d,g-n),b=al(d,g);return a&&b?b/a-1:null},log=(d,g,n)=>{if(g-n<d.g0||g-d.g0>=d.c.length)return null;const r=[];for(let i=g-n+1;i<=g;i++)r.push(Math.log(d.c[i-d.g0]/d.c[i-1-d.g0]));return r};
  const alan=["rsi","s50","s200","kes","g90","g180","btc90","rs","kor","beta","oyn90","md1y","var95","sharpe","hacimT","gunN","dip90"],h={},grup={},ham={};
  for(const x of meta.liste){const d=D[x.s];grup[x.s]=grupBul(x.s,bilgi[x.s]?.kat);if(!d||sonG-(d.g0+d.c.length-1)>3)continue;// 3 günden eski veri analiz edilmez
    const g=d.g0+d.c.length-1,p=al(d,g),a50=sma(d,g,50),a200=sma(d,g,200),r90=log(d,g,90),b90=log(B,g,90),r1y=log(d,g,365);
    const [kor,beta]=r90&&b90?korBeta(r90,b90):[null,null];let md=null;const son1y=d.c.slice(-366);if(d.c.length>=180){let t=0;md=0;for(const c of son1y){t=Math.max(t,c);md=Math.min(md,c/t-1)}}
    const hv=n=>{let t=0;for(let i=g-n+1;i<=g;i++)t+=d.v.get(i)||0;return t/n},h7=hv(7),h30=hv(30);
    // Altın/ölüm kesişimi: 50 günlük ortalama 200 günlüğün üstüne/altına son 30 günde geçtiyse +1/−1
    let kes=0;if(a50&&a200){const o50=sma(d,g-30,50),o200=sma(d,g-30,200);if(o50&&o200){if(a50>a200&&o50<=o200)kes=1;if(a50<a200&&o50>=o200)kes=-1}}
    const g30=getiri(d,g,30),g90=getiri(d,g,90),g180=getiri(d,g,180),bg=getiri(B,g,90);
    ham[x.s]=g90==null?null:g180==null?(g30+g90)/2:0.3*g30+0.4*g90+0.3*g180;
    const o={rsi:yuv(rsi(d.c.slice(-250)),0),s50:a50&&yuv((p/a50-1)*100),s200:a200&&yuv((p/a200-1)*100),kes,g90:yuv(g90*100),g180:g180==null?null:yuv(g180*100),btc90:g90==null?null:yuv((g90-bg)*100),kor:yuv(kor,2),beta:yuv(beta,2),
      oyn90:r90&&yuv(std(r90)*Math.sqrt(365)*100,0),md1y:md==null?null:yuv(md*100),var95:r1y&&yuv((Math.exp(yuzdelik(r1y,0.05))-1)*100),sharpe:r1y&&yuv(ort(r1y)*365/(std(r1y)*Math.sqrt(365)),2),hacimT:h30>0?yuv(h7/h30,2):null,gunN:d.c.length,
      dip90:d.c.length>=90?yuv((p/Math.min(...d.c.slice(-90))-1)*100):null};
    if(g90==null)o.g90=null;h[x.s]=o}
  const sir=Object.entries(ham).filter(x=>x[1]!=null).sort((a,b)=>a[1]-b[1]);sir.forEach(([s],i)=>h[s].rs=Math.round(1+i/(sir.length-1)*98));
  const H={};for(const s in h)H[s]=alan.map(k=>h[s][k]??null);

  // Korelasyon: piyasa değerine göre ilk 40, 90 günlük geçmişi olanlar
  const kg=sonG-1,KS=meta.liste.map(x=>x.s).filter(s=>D[s]&&log(D[s],kg,90)).slice(0,40),KR=KS.map(s=>log(D[s],kg,90)),m=[];for(let i=0;i<KS.length;i++)for(let j=i+1;j<KS.length;j++)m.push(Math.round((korBeta(KR[i],KR[j])[0]??0)*100));

  // Altcoin sezonu ve piyasa genişliği: bugünkü ilk 50 (Bitcoin hariç); geçmiş günlerde o gün verisi olanlar
  const E=meta.liste.map(x=>x.s).filter(s=>s!="BTC"&&D[s]).slice(0,50),t0=sonG-730,alt=[],g50=[],g200=[];
  for(let g=t0;g<=sonG;g++){const bg=getiri(B,g,90);const y=(f)=>{const L=E.map(s=>f(D[s])).filter(x=>x!=null);return L.length<15?null:Math.round(L.filter(Boolean).length/L.length*100)};
    const ust=n=>y(d=>{const a=sma(d,g,n);return a==null?null:al(d,g)>a});
    alt.push(y(d=>{const r=getiri(d,g,90);return r==null?null:r>bg}));g50.push(ust(50));g200.push(ust(200))}

  // ---------- Bitcoin döngüsü ----------
  const eski=JSON.parse(fs.readFileSync(new URL("./btc_eski.json",import.meta.url),"utf8")),U={g0:eski.t0,c:eski.c.slice(0,B.g0-eski.t0).concat(B.c)};
  if(U.c.length!=sonG-U.g0+1)throw new Error("Bitcoin geçmişi birleşmedi");
  const N=U.c.length,kay=[0];for(const c of U.c)kay.push(kay.at(-1)+c);const S=(i,n)=>i+1<n?null:(kay[i+1]-kay[i+1-n])/n;
  let zir=0;const G=U.c.map((c,i)=>{zir=Math.max(zir,c);const a200=S(i,200),w200=S(i,1400),a111=S(i,111),a350=S(i,350);
    return {mayer:a200&&c/a200,w200:w200&&c/w200,pi:a350&&a111/(2*a350),zirve:c/zir}});
  // Her ölçünün "sıcaklığı": o güne kadarki kendi geçmişinde kaçıncı yüzdelikte (geleceğe bakılmaz; en az 3 yıl geçmiş). Haftalık örnek.
  const OL=["mayer","w200","pi","zirve"],W=[];for(let i=N-1;i>=0;i-=7)W.unshift(i);const gec=Object.fromEntries(OL.map(k=>[k,[]])),sic=[];
  for(const i of W){const o={g:U.g0+i,i};for(const k of OL){const v=G[i][k];if(v==null)continue;const A=gec[k];if(A.length>=156)o[k]=A.filter(x=>x<v).length/A.length*100;A.push(v)}
    const L=OL.map(k=>o[k]).filter(x=>x!=null);o.s=L.length==OL.length?ort(L):null;sic.push(o)}
  const ss=sic.at(-1),bolge=s=>s<20?0:s<40?1:s<60?2:s<80?3:4;
  const dag=[0,1,2,3,4].map(b=>{const L=sic.filter(x=>x.s!=null&&bolge(x.s)==b),R=L.filter(x=>x.i+365<N).map(x=>U.c[x.i+365]/U.c[x.i]-1);
    // ayrı dönem sayısı: arada 26 haftadan uzun boşluk varsa yeni dönem sayılır
    let donem=0,o=-1e9;for(const x of L.filter(x=>x.i+365<N)){if(x.g-o>182)donem++;o=x.g}
    return {n:R.length,donem,med:R.length?Math.round(yuzdelik(R,0.5)*100):null,enk:R.length?Math.round(Math.min(...R)*100):null,art:R.length?Math.round(R.filter(x=>x>0).length/R.length*100):null}});
  const g=G.at(-1),i0=N-1,ay=(d)=>{const M=new Map();d.c.forEach((c,i)=>{const t=new Date((d.g0+i)*864e5);M.set(t.getUTCFullYear()*100+t.getUTCMonth()+1,c)});return [...M]};
  const r5=v=>v>=1000?Math.round(v):Number(v.toPrecision(5));
  const btc={h:W.map(i=>[U.g0+i,r5(U.c[i])]),a:ay(U).map(([a,c])=>[a,r5(c)]),gos:{fiyat:U.c[i0],a200:r5(S(i0,200)),w200a:r5(S(i0,1400)),a111:r5(S(i0,111)),a350x2:r5(2*S(i0,350)),zirve:zir,mayer:yuv(g.mayer,2),w200:yuv(g.w200,2),pi:yuv(g.pi,2),zirveU:yuv((g.zirve-1)*100)},
    sic:Object.fromEntries([...OL,"s"].map(k=>[k,yuv(ss[k],0)])),sicSeri:sic.filter(x=>x.s!=null).map(x=>[x.g,Math.round(x.s)]),dag,toplamHafta:sic.filter(x=>x.s!=null).length};
  const out={guncel:new Date().toISOString(),gun:sonG,alan,h:H,grup,kor:{s:KS,m},seri:{t0,alt,g50,g200},btc,ethA:D.ETH?ay(D.ETH).map(([a,c])=>[a,r5(c)]):[]};
  const s=JSON.stringify(out);fs.writeFileSync(path.join(CIKTI,"analiz.json"),s);console.log(`analiz.json: ${Object.keys(H).length} coin, korelasyon ${KS.length}, ${(s.length/1024).toFixed(0)} KB`);return out}
if(process.argv[1]&&path.basename(process.argv[1])=="kripto_analiz.mjs")calis();
