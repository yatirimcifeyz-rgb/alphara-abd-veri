// Strateji testi (backtest) için aylık özet: data/bt.json
// Her ayın son işlem günü (SPY takvimi) bir dengeleme noktasıdır. İşlem o günün kapanışından yapılır;
// teknik ölçüler ve fiyat bir önceki işlem gününe göredir (karar günü), böylece test o kapanışı önceden bilmiş olmaz.
// Satır: [toplamGetiriEndeksi (işlem günü), kararFiyatı, 50g ort. uzaklık %, 200g ort. uzaklık %, RSI14, yıllık oynaklık %,
//         1 ay %, 3 ay %, 6 ay %, 1 yıl %, 52h zirveye uzaklık %, 12 ay temettü verimi %, 20 gün ort. işlem (mn $)]
// Satır sadece [tr] ise hisse o ay işlem görmüyor (endeksten/borsadan çıkmış): elde tutulan son fiyattan satılmış sayılır.
import fs from "node:fs";import path from "node:path";import {EK_SERI} from "./cikan_sec.mjs";
const D=path.resolve(process.argv[2]||"data"),oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(D,f),"utf8"))}catch(e){return null}};
const M=oku("meta.json"),SON=oku("son.json")?.h||{};if(!M){console.error("meta.json yok");process.exit(1)}
function seri(f){const a=oku("f/"+f+".json");if(!a)return null;const s=SON[f]||{t:[]},B=[];
  for(const x of [a,s])for(let i=0;i<(x.t||[]).length;i++)if(x.c[i]!=null&&(!B.length||x.t[i]>B.at(-1)[0]))B.push([x.t[i],x.c[i],x.h[i]??x.c[i],x.v[i]||0]);return {B,d:a.d||[],b:a.b||[]}}
const SPY=seri("SPY");if(!SPY?.B.length){console.error("SPY yok");process.exit(1)}
// Ay sonları (son işlem günü) + en son gün
const G=SPY.B.map(x=>x[0]),aylar=[];for(let i=0;i<G.length;i++){const a=new Date(G[i]*864e5).toISOString().slice(0,7),b=i+1<G.length?new Date(G[i+1]*864e5).toISOString().slice(0,7):null;if(a!=b)aylar.push(G[i])}
const r=(v,k=2)=>v==null||!isFinite(v)?null:Math.round(v*10**k)/10**k,yz=(a,b)=>a&&b?r((a/b-1)*100):null;
function satirlar(S){const {B,d}=S,n=B.length;if(n<30)return null;const H=B.map(x=>x[1]),T=B.map(x=>x[0]),tr=new Array(n),D=new Map(d.map(x=>[x[0],x[1]]));tr[0]=1;
  // Fiyatın %10'undan büyük özel temettü (KDP 2018, GEN 2020, BKR 2017) teknik ölçülerde sahte düşüş yaratmasın: önceki fiyatlar o oranda küçültülür
  const K=new Array(n).fill(1);for(let i=n-1;i>0;i--){const t=D.get(T[i])||0;K[i-1]=K[i]*(t>0.1*H[i-1]&&H[i]>0?H[i]/(H[i]+t):1)}const C=H.map((x,i)=>x*K[i]),ZR=B.map((x,i)=>x[2]*K[i]);
  for(let i=1;i<n;i++)tr[i]=tr[i-1]*(H[i]+(D.get(T[i])||0))/H[i-1];
  const P=[0];for(let i=0;i<n;i++)P.push(P[i]+C[i]);const L=[0],L2=[0];for(let i=0;i<n;i++){const l=i?Math.log(C[i]/C[i-1]):0;L.push(L[i]+l);L2.push(L2[i]+l*l)}
  const rsi=new Array(n).fill(null);{let u=0,w=0;for(let i=1;i<n;i++){const df=C[i]-C[i-1],up=df>0?df:0,dn=df<0?-df:0;if(i<=14){u+=up/14;w+=dn/14}else{u=(u*13+up)/14;w=(w*13+dn)/14}if(i>=14)rsi[i]=r(w?100-100/(1+u/w):100,1)}}
  const ort=(i,k)=>i+1>=k?(P[i+1]-P[i+1-k])/k:null,uz=(i,k)=>{const o=ort(i,k);return o?r((C[i]/o-1)*100):null};
  const out=new Array(aylar.length).fill(null);let j=0;
  for(let m=0;m<aylar.length;m++){const g=aylar[m];while(j+1<n&&T[j+1]<=g)j++;if(T[j]>g)continue;
    if(g-T[j]>6){if(m>0&&out[m-1]&&T[j]>aylar[m-1])out[m]=[r(tr[j],6)];continue}
    const k=j>0?j-1:j,ger=x=>k-x>=0?yz(C[k],C[k-x]):null,N=Math.min(252,k),vol=N>50?r(Math.sqrt(((L2[k+1]-L2[k+1-N])-(L[k+1]-L[k+1-N])**2/N)/(N-1)*252)*100):null;
    let mx=0;for(let q=Math.max(0,k-251);q<=k;q++)if(ZR[q]>mx)mx=ZR[q];let tm=0;for(const [dg,a] of d)if(dg>T[k]-365&&dg<=T[k])tm+=a;let hc=0,hn=0;for(let q=Math.max(0,k-19);q<=k;q++){hc+=H[q]*B[q][3];hn++}
    out[m]=[r(tr[j],6),r(H[k],4),uz(k,50),uz(k,200),rsi[k],vol,ger(21),ger(63),ger(126),ger(252),mx?r((C[k]/mx-1)*100):null,r(tm/H[k]*100),hc?r(hc/hn/1e6,1):null]}
  return out}
const dosya=s=>s.replace(/[^A-Za-z0-9.-]/g,"_"),sembol=[...new Set([...M.liste.map(h=>dosya(h.s)),...(M.ndx?.liste||[]).map(h=>dosya(h.s)),...(M.cikan||[]).map(dosya),"SPY","RSP","QQQ","QQQE","BIL","IEF","GLD"])],h={},b={};let n=0;
for(const f of sembol){const S=seri(f);if(!S)continue;const o=satirlar(S);if(!o)continue;h[f]=o;if(S.b.length)b[f]=S.b;n++}
// Kodu sonradan başka şirkete geçenler (SW: önce WestRock, DOW: önce eski Dow Chemical): o koda önceki şirketin ayları yazılır
for(const [s,[f,,son]] of Object.entries(EK_SERI)){const S=seri(f),o=S&&satirlar(S);if(!o)continue;const g1=Date.parse(son)/864e5,H=h[s]||new Array(aylar.length).fill(null),i=H.findIndex(x=>x),k=o.findLastIndex((x,m)=>x&&aylar[m]<=g1+31&&(i<0||m<i));if(k<0)continue;
  // Yeni şirket hemen ertesi ay başlıyorsa getiri endeksi kesintisiz sürer; arada boşluk varsa elde tutan son fiyattan satmış sayılır ([tr])
  const kat=i>k&&i-k<=2&&H[i]?o[k][0]/H[i][0]:1;h[s]=H.map((x,m)=>m<=k?o[m]:x&&kat!=1?[r(x[0]*kat,6),...x.slice(1)]:x);if(i-k>2&&o[k].length>1)h[s][k+1]??=[o[k][0]]}
// SEC bilançosu olan semboller (uygulama sadece bunları indirir)
const tset=fs.existsSync(path.join(D,"t"))?fs.readdirSync(path.join(D,"t")).filter(x=>x.endsWith(".json")).map(x=>x.slice(0,-5)):[];
const s=JSON.stringify({guncel:new Date().toISOString(),aylar,alan:["tr","fiyat","sma50Uzak","sma200Uzak","rsi","vol","a1","a3","a6","y1","zirveUzak","temettu","hacim"],h,b,t:tset});
fs.writeFileSync(path.join(D,"bt.json"),s);console.log(`bt.json: ${n} sembol, ${aylar.length} ay, ${(s.length/1e6).toFixed(1)} MB`);
