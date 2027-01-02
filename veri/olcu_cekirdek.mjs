// KENDİLİĞİNDEN ÜRETİLDİ (bist-tarama: node veri/cekirdek.mjs). Elle değiştirme: hesaplar uygulamadaki fonksiyonların aynısıdır.
const USD_FAIZ=[[24168,0.07],[24191,0.24],[24199,0.4],[24204,0.66],[24207,0.89],[24209,1.04],[24215,1.3],[24218,1.52],[24219,1.69],[24222,1.91],[24225,2.19],[24228,2.4],[24235,2.13],[24237,1.83],[24238,1.56],[24242,0.61],[24243,0.05],[24266,0.21],[24268,0.83],[24269,1.21],[24270,1.73],[24271,2.33],[24272,2.63],[24273,3.08],[24274,3.83],[24275,4.13],[24276,4.33],[24277,4.58],[24279,4.83],[24280,5.08],[24283,5.33],[24296,5.08],[24297,4.83],[24298,4.63],[24299,4.46],[24308,4.21],[24309,4.05],[24310,3.88],[24312,3.64],[24321,3.88],[24323,4.06]],MAKRO={usd:null,xu:null,faiz:t=>{const d=new Date(t),k=d.getUTCFullYear()*12+d.getUTCMonth();let f=USD_FAIZ[0][1];for(const [a,y] of USD_FAIZ){if(a>k)break;f=y}return f}},ARSIV={ev:{},meta:null},DATA=[],METRICS={},OZEL=[],BT_CACHE={};
let ENF=()=>1;const tufeT=t=>ENF(t),tufeAyar=f=>{ENF=f},ls=(k,d)=>d,ozelIndSon=()=>({}),taEnf=undefined,sinifAl=()=>null,$=()=>null,KCV={},KC_F_M={};
const sma=(a,n)=>a.length<n?null:a.slice(-n).reduce((x,y)=>x+y,0)/n;
function emaSeries(a,n){const k=2/(n+1);let e=a[0];return a.map((v,i)=>i?(e=v*k+e*(1-k)):e)}
function rsi(c,n=14){if(c.length<=n)return null;let g=0,l=0;
  for(let i=1;i<=n;i++){const d=c[i]-c[i-1];d>0?g+=d:l-=d}g/=n;l/=n;
  for(let i=n+1;i<c.length;i++){const d=c[i]-c[i-1];g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n}
  return l===0?100:100-100/(1+g/l)}
function macdHist(c){if(c.length<35)return null;const e12=emaSeries(c,12),e26=emaSeries(c,26);const m=e12.map((v,i)=>v-e26[i]);const s=emaSeries(m,9);return m.at(-1)-s.at(-1)}
const pct=(a,b)=>b?((a-b)/b)*100:null;
function technicals(bars){
  if(!bars||bars.length<30)return {};
  const c=bars.map(b=>b.c),v=bars.map(b=>b.v),last=c.at(-1),y=bars.slice(-252);
  const hi52=Math.max(...y.map(b=>b.h??b.c)),lo52=Math.min(...y.map(b=>b.l??b.c));
  return {fiyat:last,gunluk:pct(last,c.at(-2)),hafta:pct(last,c.at(-6)),ay:pct(last,c.at(-22)),uc:pct(last,c.at(-64)),
    rsi:rsi(c),macd:macdHist(c),sma20Uzak:pct(last,sma(c,20)),sma50Uzak:pct(last,sma(c,50)),sma200Uzak:pct(last,sma(c,200)),
    zirveUzak:pct(last,hi52),dipUzak:pct(last,lo52),hacimOran:sma(v,20)?v.at(-1)/sma(v,20):null,
    islemHacmi:sma(v.slice(-20).map((x,i)=>x*c.slice(-20)[i]),20)/1e6,...ekTeknik(bars)};
}
function ekTeknik(bars){if(bars.length<60)return {};const b=bars.map(x=>({...x,h:x.h??x.c,l:x.l??x.c})),c=b.map(x=>x.c),L=c.length-1,st=stochS(b),ad=adxS(b),bb=bbS(c),e20=emaS(c,20),s20=sma(c,20),s50=sma(c,50);
  return {stochK:st.K[L],adx:ad.A[L],adxYon:ad.P[L]!=null&&ad.M[L]!=null?ad.P[L]-ad.M[L]:null,bbYuzde:bb.u[L]!=null&&bb.u[L]>bb.d[L]?(c[L]-bb.d[L])/(bb.u[L]-bb.d[L])*100:null,ema20Uzak:pct(c[L],e20[L]),sma20_50:s20&&s50?pct(s20,s50):null,...riskMom(c),...(typeof yeniFaktor=="function"?yeniFaktor(bars):{}),...(typeof ekOlcu=="function"?ekOlcu(bars):{}),...(bars.length>=120?teknikMetrik(bars):{}),...ekInd(bars),...ekInd2(bars),...(typeof ozelIndSon=="function"?ozelIndSon(bars):{})}}
function riskMom(c){const L=c.length-1,o={alti:L>=126?pct(c[L],c[L-126]):null,mom12:L>=230?pct(c[L-21],c[Math.max(0,L-252)]):null};
  if(L>=60){const r=[];for(let i=L-59;i<=L;i++)r.push(c[i]/c[i-1]-1);const m=r.reduce((a,x)=>a+x,0)/r.length;o.oyn=Math.sqrt(r.reduce((a,x)=>a+(x-m)**2,0)/(r.length-1))*Math.sqrt(252)*100}
  let pk=0,dd=0;for(let i=Math.max(0,L-251);i<=L;i++){pk=Math.max(pk,c[i]);dd=Math.min(dd,c[i]/pk-1)}o.dd1y=dd*100;return o}
const FX=(()=>{
  const TR={"ve":"&&","veya":"||","değil":"!","degil":"!"};
  function tokenize(src){
    const re=/\s*(\d+(?:[.,]\d+)?|[A-Za-zğüşıöçĞÜŞİÖÇ_][\wğüşıöçĞÜŞİÖÇ]*|<=|>=|!=|==|&&|\|\||≤|≥|[-+*\/^()<>=!;])/y,out=[];let m;
    re.lastIndex=0;
    while(re.lastIndex<src.length){const at=re.lastIndex;m=re.exec(src);
      if(!m){if(/^\s*$/.test(src.slice(at)))break;throw new Error("Anlaşılmayan karakter: \""+src.slice(at).trim()[0]+"\"")}
      let t=m[1];if(TR[t.toLocaleLowerCase("tr-TR")])t=TR[t.toLocaleLowerCase("tr-TR")];if(t=="≤")t="<=";if(t=="≥")t=">=";if(t=="==")t="=";out.push(t)}
    return out}
  const num=v=>v==null||!isFinite(v)?null:v;
  // Sürüm 92: sektor(fk), piyasa(pddd) gibi ortancalarda F/K, PD/DD gibi oranların negatif/sıfır değerleri (zarar eden şirketler) dışarıda kalır
  const pozSar=f=>f._k&&typeof POZ_SART!="undefined"&&POZ_SART.has(f._k)?((d,c)=>{const v=f(d,c);return v>0?v:null}):f;
  const med=a=>{a=a.filter(v=>v!=null&&isFinite(v)).sort((x,y)=>x-y);if(!a.length)return null;const i=a.length>>1;return a.length%2?a[i]:(a[i-1]+a[i])/2};
  function compile(src,vars){
    const T=tokenize(src);let p=0;const peek=()=>T[p],eat=t=>{if(T[p]!==t)throw new Error(t?"\""+t+"\" bekleniyordu":"Beklenmeyen ifade");p++};
    const bin=(a,b,f)=>(d,c)=>{const x=a(d,c),y=b(d,c);return x==null||y==null?null:num(f(x,y))};
    function or(){let a=and();while(peek()=="||"){p++;const l=a,r=and();a=(d,c)=>(l(d,c)>0||r(d,c)>0)?1:0}return a}
    function and(){let a=not();while(peek()=="&&"){p++;const l=a,r=not();a=(d,c)=>(l(d,c)>0&&r(d,c)>0)?1:0}return a}
    function not(){if(peek()=="!"){p++;const a=not();return (d,c)=>a(d,c)>0?0:1}return cmp()}
    function cmp(){const a=add(),op=peek();const F={"<":(x,y)=>x<y,">":(x,y)=>x>y,"<=":(x,y)=>x<=y,">=":(x,y)=>x>=y,"=":(x,y)=>Math.abs(x-y)<1e-9,"!=":(x,y)=>Math.abs(x-y)>=1e-9}[op];
      if(!F)return a;p++;const b=add();return (d,c)=>{const x=a(d,c),y=b(d,c);return x==null||y==null?0:(F(x,y)?1:0)}}
    function add(){let a=mul();while(peek()=="+"||peek()=="-"){const o=T[p++],b=mul();a=bin(a,b,o=="+"?(x,y)=>x+y:(x,y)=>x-y)}return a}
    function mul(){let a=pow();while(peek()=="*"||peek()=="/"){const o=T[p++],b=pow();a=bin(a,b,o=="*"?(x,y)=>x*y:(x,y)=>y===0?null:x/y)}return a}
    function pow(){const a=unary();if(peek()=="^"){p++;const b=unary();return bin(a,b,(x,y)=>Math.pow(x,y))}return a}
    function unary(){if(peek()=="-"){p++;const a=unary();return (d,c)=>{const v=a(d,c);return v==null?null:-v}}if(peek()=="+"){p++;return unary()}return primary()}
    function args(){eat("(");const a=[or()];while(peek()==";"){p++;a.push(or())}eat(")");return a}
    function primary(){const t=peek();if(t==null)throw new Error("Formül yarım kaldı");
      if(t=="("){p++;const a=or();eat(")");return a}
      if(/^\d/.test(t)){p++;const v=parseFloat(t.replace(",","."));return ()=>v}
      if(/^[A-Za-zğüşıöçĞÜŞİÖÇ_]/.test(t)){p++;const k=t.toLocaleLowerCase("tr-TR");
        if(peek()=="("){const a=args(),one=()=>{if(a.length!=1)throw new Error(t+"() tek değer alır")};
          switch(k){
            case "sektor":case "sektör":{one();const g=pozSar(a[0]);return (d,c)=>{const m=c.grupOrt(g,x=>x.sektor||"?");return m[d.sektor||"?"]??null}}
            case "piyasa":{one();const g=pozSar(a[0]);return (d,c)=>c.grupOrt(g,()=>"*")["*"]??null}
            case "abs":one();return (d,c)=>{const v=a[0](d,c);return v==null?null:Math.abs(v)};
            case "log":one();return (d,c)=>{const v=a[0](d,c);return v>0?Math.log10(v):null};
            case "karekok":case "karekök":one();return (d,c)=>{const v=a[0](d,c);return v>=0?Math.sqrt(v):null};
            case "min":return (d,c)=>{const v=a.map(f=>f(d,c));return v.includes(null)?null:Math.min(...v)};
            case "max":return (d,c)=>{const v=a.map(f=>f(d,c));return v.includes(null)?null:Math.max(...v)};
            default:throw new Error("Bilinmeyen fonksiyon: "+t+"()")}}
        const key=vars[k];if(!key)throw new Error("Bilinmeyen değişken: "+t);
        const fv=d=>num(d[key]);fv._k=key;return fv}
      throw new Error("Beklenmeyen: \""+t+"\"")}
    if(!T.length)throw new Error("Formül boş");
    const f=or();if(p<T.length)throw new Error("Fazladan ifade: \""+T[p]+"\"");return f}
  // Tarama bağlamı: sektör/piyasa medyanlarını bir kez hesaplar
  function context(rows){const cache=new Map();return {grupOrt(fn,grp){const key=fn;if(!cache.has(key)){const g={};
      for(const r of rows){const v=fn(r,this);if(v==null)continue;(g[grp(r)]=g[grp(r)]||[]).push(v)}const m={};for(const k in g)m[k]=med(g[k]);
      if(grp(rows[0]||{})=="*"&&!m["*"])m["*"]=null;cache.set(key,m)}return cache.get(key)}}}
  return {compile,context,tokenize};
})();
const POZ_SART=new Set(["fk","pddd","fdFavok","fdSatis","fdEbit","pdSatis","pdFcf","pdNakit","peg"]);
const mr=v=>v>=1000?n1(v/1000,1)+" mr":n1(v,0)+" mn";
const medyan=a=>{a=a.filter(v=>v!=null&&isFinite(v)).sort((x,y)=>x-y);if(!a.length)return null;const i=a.length>>1;return a.length%2?a[i]:(a[i-1]+a[i])/2};
const taOk=v=>v!=null&&isFinite(v),taBol=(a,b)=>taOk(a)&&taOk(b)&&b!==0?a/b:null,taYz=v=>taOk(v)?v*100:null,taF=(v,n=1,y)=>arF(taOk(v)&&Math.abs(v)<0.5*Math.pow(10,-n)?0:v,n,y),taAb=v=>taOk(v)?Math.abs(v):null;
function ekSon12(raw,k,d){const E=raw?._ek;if(!E||!d)return null;if(d.slice(5,7)=="12")return E[d]?.[k]??null;const o=(+d.slice(0,4)-1)+"-12-31",p=(+d.slice(0,4)-1)+d.slice(4),a=E[d]?.[k],b=E[o]?.[k],c=E[p]?.[k],e=(x,y)=>raw._tms&&x>="2023"?taEnf(x,y):1;
  return taOk(a)&&taOk(b)&&taOk(c)?a+(b-c*e(p,o))*e(o,d):null}
const ceyK=(raw,d0,d1)=>raw?._tms&&d0>="2023-01"&&d0!=d1&&raw._e?.[d0]>0&&raw._e[d1]>0?raw._e[d1]/raw._e[d0]:1;
const son12T=(raw,q,i)=>{if(i<3||Date.parse(q[i][0])-Date.parse(q[i-3][0])>=300*864e5)return null;let s=0;for(let j=i-3;j<=i;j++)s+=q[j][1]*ceyK(raw,q[j][0],q[i][0]);return s};
const bilAcik=(raw,d,gun,t)=>{const f=raw?.f?.[d];return (f?Date.parse(f):Date.parse(d)+gun*864e5)<=t};
const dovizOran=(fx,ozk,va)=>fx&&isFinite(fx)&&ozk>0&&va>0&&Math.abs(fx)<=va?fx/ozk*100:null;
const disPay=(ic,dis)=>ic>=0&&dis>=0&&ic!=null&&dis!=null&&ic+dis>0?dis/(ic+dis)*100:null;
const taAz=(top,ana)=>top!=null&&ana!=null&&isFinite(top)&&isFinite(ana)?Math.max(0,top-ana):null;
const QS_FAK={qsDeger:[["fk",-1,1],["pddd",-1,1],["fdFavok",-1,1],["fcfVerim",1],["karVerim",1]],
  qsKalite:[["roe",1],["roic",1],["netMarj",1],["piotroski",1],["altman",1],["karKalite",1],["borcOzk",-1]],
  qsBuyume:[["yillikSatis",1],["yillikKar",1],["ceyrekSatis",1],["ceyrekKar",1],["satisCagr3",1]],
  qsMomentum:[["mom12",1],["alti",1],["sma200Uzak",1]],qsRisk:[["oyn",-1],["dd1y",1]]};
function qsAgirlik(){return {qsDeger:1,qsKalite:1,qsBuyume:1,qsMomentum:1,qsRisk:1,...ls("qsAgirlik",{})}}
function bilesikPuan(L){if(!L||!L.length)return;const W=qsAgirlik(),grup={};for(const d of L)(grup[d.sektor||"?"]=grup[d.sektor||"?"]||[]).push(d);
  const kume=d=>{const g=grup[d.sektor||"?"];return g&&g.length>=8?g:L};const sira={};
  const sirala=(arr,k,yon,poz)=>{const key=arr===L?"*":(arr[0].sektor||"?");const id=key+"|"+k;if(sira[id])return sira[id];
    const v=arr.map(d=>{let x=d[k];if(x==null||!isFinite(x))return null;if(poz&&x<=0)return -Infinity;return yon>0?x:-x}).map((x,i)=>[x,i]).filter(z=>z[0]!=null).sort((a,b)=>a[0]-b[0]);
    const m=new Map();v.forEach(([,i],r)=>m.set(arr[i],v.length>1?r/(v.length-1)*100:50));return sira[id]=m};
  for(const d of L){let top=0,wt=0,n=0;
    for(const [alt,F] of Object.entries(QS_FAK)){const ar=kume(d),p=F.map(([k,yon,poz])=>sirala(ar,k,yon,poz).get(d)).filter(x=>x!=null);
      d[alt]=p.length?p.reduce((a,x)=>a+x,0)/p.length:null;if(d[alt]!=null&&W[alt]>0){top+=d[alt]*W[alt];wt+=W[alt];n++}}
    d.qsPuan=n>=3&&wt?top/wt:null}}
function lastIdx(bars,ms){let lo=0,hi=bars.length-1,r=-1;while(lo<=hi){const m=(lo+hi)>>1;if(bars[m].t<=ms){r=m;lo=m+1}else hi=m-1}return r}
const PAY_C=new Map();
function payListe(sym){const ev=ARSIV.ev[sym],key=sym+(ev?"#e":"");if(PAY_C.has(key))return PAY_C.get(key);const L=[];
  // Sürüm 164 arşivi (y:2, veri/fiyat.mjs): b = bedelsiz/bölünme, z = bedelli ve azaltımın fiyat çarpanı. İkisi de fiyatı geriye dönük ölçekler;
  // lot sayısını (pfCarpan) sadece b değiştirir. Temettü de fiyatla aynı ölçekte durur.
  if(ev?.y==2){for(const x of ev.b||[])L.push([x[0],x[1]/x[2],true,false]);for(const x of ev.z||[])L.push([x[0],1/x[1],false,true]);PAY_C.set(key,L);return L}
  for(const x of ev?.b||[])if(x[1]>0&&x[2]>0&&x[1]!=x[2])L.push([x[0],x[1]/x[2],true,false]);
  let z=ev?.z;if(!z){z=[];for(const y of ARSIV.meta?.duzeltme||[]){const m=/^(\S+) (\d{4}-\d\d-\d\d) ×([\d.]+)/.exec(y);if(m&&m[1]==sym)z.push([Math.round(Date.parse(m[2])/864e5),+m[3]])}}
  // Aynı olay hem Yahoo bölünmesi hem motor düzeltmesi olarak görünebilir (Yahoo bölünme tarihini geç yazınca): ±30 gün içinde ve aynı oranlıysa bir kez sayılır
  const bS=L.slice();for(const [g,f] of z){if(!(f>0))continue;const buyuk=f<0.8||f>1.25;if(buyuk&&bS.some(x=>Math.abs(x[0]-g)<=30&&Math.abs(Math.log(x[1]*f))<0.15))continue;L.push([g,1/f,buyuk,true])}
  PAY_C.set(key,L);return L}
function nomCarpan(sym,t){if(!sym)return 1;const tG=t/864e5;let f=1;for(const [g,m] of payListe(sym))if(g>tG)f*=m;return f}
function payCarpan(sym,dStr,t){if(!sym)return 1;const L=payListe(sym);if(!L.length)return 1;const dG=Date.parse(dStr)/864e5,tG=t/864e5,y2=ARSIV.ev[sym]?.y==2;let f=1;
  for(const [g,m,b] of L)if(b||y2?g>dG:g>tG)f*=m;return f}
function payGun(sym,t){const p=sym&&ARSIV.ev[sym]?.p;if(!p||!p.length)return null;const tG=t/864e5;if(tG<p[0][0]-1)return null;let s=p[0][1];for(const x of p){if(x[0]>tG)break;s=x[1]}return s>0?s*nomCarpan(sym,t):null}
function temettuPit(sym,t,fiyat){const ev=sym&&ARSIV.ev[sym];if(!ev||!fiyat)return null;const tG=t/864e5,L=payListe(sym);let top=0;
  if(ev.y==2){for(const [g,a] of ev.d||[])if(g>tG-365&&g<=tG)top+=a;return top/fiyat*100}
  for(const [g,a] of ev.d||[])if(g>tG-365&&g<=tG){let x=a;for(const [h,m,b,z] of L)if(z&&b&&h>g&&h<=tG)x/=m;top+=x}
  let P=fiyat;for(const [h,m,,z] of L)if(z&&h>tG)P*=m;return top/P*100}
function temelPit(raw,t,fiyat,yedekPay,hafif,ek){if(!raw)return {};
  const gec=(d,lag)=>bilAcik(raw,d,lag,t),A=k=>(raw.a[k]||[]).filter(x=>gec(x[0],100)),Q=k=>(raw.q?.[k]||[]).filter(x=>gec(x[0],70));
  const sonA=(k,i=1)=>{const a=A(k);return a.length>=i?a[a.length-i][1]:null};
  const enYeni=k=>{const a=A(k).at(-1),q=Q(k).at(-1);return !a?q:!q?a:(q[0]>=a[0]?q:a)};
  const taze=x=>x&&t-Date.parse(x[0])<550*864e5;
  const C=k=>(raw.c?.[k]||[]).filter(x=>gec(x[0],70));
  // Kümülatif (yıl başından) tutar: 3 ay = 1. çeyrek; 6/9 ay = İş Yatırım kümülatifi ya da çeyreklerin toplamı
  const kum=(k,d)=>{const q=Q(k),b=x=>(q.find(z=>z[0]==x)||[])[1];if(d.endsWith("-03-31"))return b(d)??null;const c=C(k).find(z=>z[0]==d);if(c)return c[1];const y=d.slice(0,4),n=+d.slice(5,7)/3,v=["03-31","06-30","09-30"].slice(0,n).map(s=>b(y+"-"+s));return v.every(x=>x!=null)?["03-31","06-30","09-30"].slice(0,n).reduce((p,s,i)=>p+v[i]*ceyK(raw,y+"-"+s,d),0):null};
  // Son 12 ay: son 4 çeyreğin toplamı; çeyrek eksikse (ör. yarıyıllık raporlayan şirketler) yıllık + bu yılın kümülatifi − geçen yılın aynı dönemi
  const ttm=k=>{const q=Q(k),a=A(k).at(-1);if(q.length>=4){const s=son12T(raw,q,q.length-1);if(s!=null&&(!a||q.at(-1)[0]>=a[0]))return [q.at(-1)[0],s]}
    if(a){const y=+a[0].slice(0,4)+1;for(const md of ["09-30","06-30","03-31"]){const c1=kum(k,y+"-"+md);if(c1==null)continue;const c0=kum(k,(y-1)+"-"+md);if(c0!=null)return [y+"-"+md,c1+(a[1]-c0*ceyK(raw,(y-1)+"-"+md,a[0]))*ceyK(raw,a[0],y+"-"+md)]}}
    return a||null};
  const ni=ttm("NetIncome"),eq=enYeni("StockholdersEquity"),shX=enYeni("OrdinarySharesNumber");
  if(!taze(ni)&&!taze(eq))return {_veri:false};
  // Fiyat arşivi bölünme/bedelsize göre geriye dönük düzeltilmiş; bilançodaki pay sayısı ise o günkü. Aynı ölçeğe getirmek için
  // bilanço tarihinden sonraki bölünme çarpanlarıyla çarpılır (yoksa piyasa değeri sonradan bedelsiz yapanlarda düşük çıkar).
  const sh=payGun(raw._s,t)??(shX?shX[1]*payCarpan(raw._s,shX[0],t):yedekPay),NI=taze(ni)?ni[1]:null,EQ=taze(eq)?eq[1]:null,pdTL=sh&&fiyat?fiyat*sh:null;
  const o={_veri:true,pd:pdTL!=null?pdTL/1e6:null,fk:NI>0&&pdTL?pdTL/NI:null,pddd:EQ>0&&pdTL?pdTL/EQ:null,roe:NI!=null&&EQ>0?NI/EQ*100:null,
    hbk:NI!=null&&sh?NI/sh:null,defter:EQ!=null&&sh?EQ/sh:null};
  // ABD: son bilançodan sonra tamamlanan birleşmede piyasa değeri yeni pay sayısıyla (veri deposu, payGuncel); oranlar bilançodaki sayıyla kalır
  if(raw.payGuncel&&fiyat&&shX&&raw.payGuncel[0]>shX[0]&&t>=Date.parse(raw.payGuncel[0]))o.pd=raw.payGuncel[1]*fiyat/1e6;
  o.graham=o.hbk>0&&o.defter>0&&fiyat?(Math.sqrt(22.5*o.hbk*o.defter)-fiyat)/fiyat*100:null;
  o.temettu=temettuPit(raw._s,t,fiyat);{const c=raw._s&&sinifAl(raw._s);o.nadIskonto=(c=="gyo"||c=="holding")&&o.pddd>0?(1-o.pddd)*100:null}
  // Piotroski, Altman, büyüme, marj (sunucudaki hesabın aynısı, o tarihte açıklanmış yıllık bilançolarla)
  const div=(a,b)=>a==null||b==null||b===0?null:a/b,ok=v=>v!=null&&isFinite(v);
  const ta0=sonA("TotalAssets"),ta1=sonA("TotalAssets",2),ni0=sonA("NetIncome"),ni1=sonA("NetIncome",2),cfo0=sonA("OperatingCashFlow");
  const roa0=div(ni0,ta0),roa1=div(ni1,ta1),ltdYok=sonA("LongTermDebt")==null&&sonA("LongTermDebt",2)==null,lev0=ltdYok?null:div(sonA("LongTermDebt")??0,ta0),lev1=ltdYok?null:div(sonA("LongTermDebt",2)??0,ta1); // Sürüm 111: borç kalemi hiç yoksa test sayılmaz
  const cr0=div(sonA("CurrentAssets"),sonA("CurrentLiabilities")),cr1=div(sonA("CurrentAssets",2),sonA("CurrentLiabilities",2));
  const sh0=sonA("OrdinarySharesNumber"),sh1=sonA("OrdinarySharesNumber",2),gm0=div(sonA("GrossProfit"),sonA("TotalRevenue")),gm1=div(sonA("GrossProfit",2),sonA("TotalRevenue",2));
  const at0=div(sonA("TotalRevenue"),ta0),at1=div(sonA("TotalRevenue",2),ta1);
  const tests=[ok(roa0)?roa0>0:null,ok(cfo0)?cfo0>0:null,ok(roa0)&&ok(roa1)?roa0>roa1:null,ok(cfo0)&&ok(ni0)?cfo0>ni0:null,ok(lev0)&&ok(lev1)?lev0<=lev1:null,
    ok(cr0)&&ok(cr1)?cr0>cr1:null,ok(sh0)&&ok(sh1)?sh0<=sh1*1.001:null,ok(gm0)&&ok(gm1)?gm0>gm1:null,ok(at0)&&ok(at1)?at0>at1:null].filter(x=>x!=null);
  const wc=sonA("WorkingCapital")??(sonA("CurrentAssets")!=null&&sonA("CurrentLiabilities")!=null?sonA("CurrentAssets")-sonA("CurrentLiabilities"):null);
  const zP=ok(ta0)&&ta0>0&&wc!=null&&sonA("RetainedEarnings")!=null&&sonA("EBIT")!=null&&sonA("TotalRevenue")!=null?1.2*wc/ta0+1.4*sonA("RetainedEarnings")/ta0+3.3*sonA("EBIT")/ta0+sonA("TotalRevenue")/ta0:null;
  const yoy=k=>{const q=Q(k);if(q.length<5)return null;const a=q.at(-1)[1],b=q.at(-5)[1];return b&&b>0?(a-b)/b*100:null};
  const yil=k=>{const a=sonA(k),b=sonA(k,2);return a!=null&&b&&b>0?(a-b)/b*100:null};
  const tb=sonA("TotalLiabilitiesNetMinorityInterest");
  Object.assign(o,{piotroski:tests.length>=6?tests.filter(Boolean).length:null,altman:zP!=null&&o.pd!=null&&tb>0?zP+0.6*pdTL/tb:null,
    ceyrekSatis:yoy("TotalRevenue"),ceyrekKar:yoy("NetIncome"),yillikSatis:yil("TotalRevenue"),yillikKar:yil("NetIncome"),
    brutMarj:gm0!=null?gm0*100:null,cariOran:cr0,roa:roa0!=null?roa0*100:null});
  if(ek)Object.assign(ek,{pay:sh??null,netT:NI,ozkT:EQ,zParca:zP,toplamBorc:tb,sonBilanco:A("TotalAssets").at(-1)?.[0]||null,sonCeyrek:ni?.[0]||null});
  if(!hafif){Object.assign(o,oranPit({A,Q,sonA,ttm,taze,raw,t},pdTL,ek));o.peg=o.fk>0&&o.karCagr3>0?o.fk/o.karCagr3:null;o.grahamSayi=o.hbk>0&&o.defter>0?Math.sqrt(22.5*o.hbk*o.defter):null;o.lynch=lynchOran(o)}
  // hafif=2 (ABD strateji testi): oranPit'in tamamı yerine sadece net marj, borç/özkaynak ve serbest nakit verimi (aynı formüller, ~8 kat hızlı)
  else if(hafif==2){const T=k=>{const x=ttm(k);return taze(x)?x[1]:null},son=k=>{const a=A(k).at(-1),q=Q(k).at(-1),x=!a?q:!q?a:(q[0]>=a[0]?q:a);return taze(x)?x[1]:null};
    const sat=T("TotalRevenue"),net=T("NetIncome"),cfo=T("OperatingCashFlow"),cx=T("Capex"),fcf=T("FreeCashFlow")??(cfo!=null&&cx!=null?cfo-Math.abs(cx):null),oz=son("StockholdersEquity"),cd=son("CurrentDebt"),ld=son("LongTermFinDebt");
    o.netMarj=net!=null&&sat?net/sat*100:null;o.borcOzk=(cd!=null||ld!=null)&&oz?((cd||0)+(ld||0))/oz:null;o.fcfVerim=fcf!=null&&pdTL?fcf/pdTL*100:null}
  return o}
function oranPit(F,P,ek){const {A,Q,sonA,ttm,taze,raw,t}=F,ok=v=>v!=null&&isFinite(v),dv=(a,b)=>ok(a)&&ok(b)&&b!==0?a/b:null,yz=v=>ok(v)?v*100:null,ab=v=>ok(v)?Math.abs(v):null;
  const son=k=>{const a=A(k).at(-1),q=Q(k).at(-1),x=!a?q:!q?a:(q[0]>=a[0]?q:a);return taze(x)?x:null};
  const bs=k=>{const x=son(k);return x?x[1]:null};
  const bs1=k=>{const x=son(k);if(!x)return null;const h=Date.parse(x[0])-365*864e5,l=[...Q(k),...A(k)].filter(z=>Math.abs(Date.parse(z[0])-h)<45*864e5);return l.length?l[0][1]:null};
  const ort=k=>{const a=bs(k),b=bs1(k);return ok(a)&&ok(b)?(a+b)/2:a};
  const T=k=>{const x=ttm(k);return taze(x)?x[1]:null};
  const satis=T("TotalRevenue"),smm=ab(T("CostOfRevenue")),brut=T("GrossProfit")??(ok(satis)&&ok(smm)?satis-smm:null),ebit=T("EBIT"),net=T("NetIncome"),vo=T("PretaxIncome"),vergi=ab(T("TaxProvision"));
  const amort=ab(T("Depreciation")),favok=ok(ebit)&&ok(amort)?ebit+amort:null,cfo=T("OperatingCashFlow"),capex=ab(T("Capex")),sd=son("TotalAssets")?.[0],faiz=ekSon12(raw,"fin",sd)??ab(T("InterestExpense")),kira=ekSon12(raw,"kira",sd),fis=ekSon12(raw,"fis",sd);
  const fcf=T("FreeCashFlow")??(ok(cfo)&&ok(capex)?cfo-capex:null),tem=ab(T("Dividends")),gyg=ok(T("MarketingExp"))||ok(T("GAExp"))?(ab(T("MarketingExp"))||0)+(ab(T("GAExp"))||0):null;
  const varlik=bs("TotalAssets"),donen=bs("CurrentAssets"),kv=bs("CurrentLiabilities"),nakit=ok(bs("CashAndCashEquivalents"))?bs("CashAndCashEquivalents")+(bs("ShortTermInvestments")||0):null;
  const stok=bs("Inventory"),ozk=bs("StockholdersEquity"),yuk=ok(varlik)&&ok(bs("TotalEquity"))?varlik-bs("TotalEquity"):null,finBorc=ok(bs("CurrentDebt"))||ok(bs("LongTermFinDebt"))?(bs("CurrentDebt")||0)+(bs("LongTermFinDebt")||0):null;
  const netBorc=ok(finBorc)?finBorc-(nakit||0):null,mdv=bs("NetPPE"),seref=bs("Intangibles"),isSer=ok(donen)&&ok(kv)?donen-kv:null;
  const vOran=dv(vergi,vo),nopat=ok(ebit)?ebit*(1-(ok(vOran)&&vOran>0&&vOran<0.6?vOran:0.25)):null,az=taAz(bs("TotalEquity"),ozk),yat=ok(ozk)?ozk+(netBorc||0)+(az||0):null;
  const yil=k=>{const a=sonA(k),b=sonA(k,2);return ok(a)&&ok(b)&&b>0?(a-b)/b*100:null};
  const cagr=(k,n)=>{const a=A(k);if(a.length<n+1)return null;const x=a.at(-1)[1],y=a.at(-1-n)[1];return x>0&&y>0?(Math.pow(x/y,1/n)-1)*100:null};
  const yoyB=k=>{const a=bs(k),b=bs1(k);return ok(a)&&ok(b)&&b>0?(a-b)/b*100:null};
  // Yıllık FAVÖK (FVÖK + amortisman) büyümesi; amortisman yoksa FVÖK
  const favokA=i=>{const e=sonA("EBIT",i);if(!ok(e))return null;const d=sonA("Depreciation",i);return e+(ok(d)?Math.abs(d):0)};
  const favokYil=()=>{const a=favokA(1),b=favokA(2);return ok(a)&&ok(b)&&b>0?(a-b)/b*100:null};
  // Hisse başı kâr büyümesi: her yılın pay sayısı, sonraki bölünme/bedelsizlerle bugünkü ölçeğe getirilir (bedelli seyrelmesi kalır)
  const hbkYil=()=>{const n=A("NetIncome"),sh=A("OrdinarySharesNumber");if(n.length<2||!sh.length)return null;
    const h=x=>{const s=sh.filter(y=>y[0]<=x[0]).at(-1)||sh[0];return s&&s[1]>0?x[1]/(s[1]*payCarpan(raw?._s,s[0],t)):null};
    const a=h(n.at(-1)),b=h(n.at(-2));return ok(a)&&ok(b)&&b>0?(a-b)/b*100:null};
  // Beneish M-skoru: son iki yıllık bilançodan (sunucudaki hesabın aynısı; GYG = pazarlama + genel yönetim)
  const beneishPit=()=>{const y=(k,i)=>sonA(k,i),s0=y("TotalRevenue",1),s1=y("TotalRevenue",2),r0=y("AccountsReceivable",1),r1=y("AccountsReceivable",2);
    const g0=y("GrossProfit",1)??(ok(s0)&&ok(y("CostOfRevenue",1))?s0-Math.abs(y("CostOfRevenue",1)):null),g1=y("GrossProfit",2)??(ok(s1)&&ok(y("CostOfRevenue",2))?s1-Math.abs(y("CostOfRevenue",2)):null);
    const ca0=y("CurrentAssets",1),ca1=y("CurrentAssets",2),p0=y("NetPPE",1),p1=y("NetPPE",2),ta0=y("TotalAssets",1),ta1=y("TotalAssets",2);
    const d0=ab(y("Depreciation",1)),d1=ab(y("Depreciation",2)),gy=i=>ok(y("MarketingExp",i))||ok(y("GAExp",i))?(ab(y("MarketingExp",i))||0)+(ab(y("GAExp",i))||0):null,sg0=gy(1),sg1=gy(2);
    const l0=(y("CurrentLiabilities",1)??0)+(y("LongTermDebt",1)??0),l1=(y("CurrentLiabilities",2)??0)+(y("LongTermDebt",2)??0),ni0=y("NetIncome",1),cf0=y("OperatingCashFlow",1);
    const dsri=dv(dv(r0,s0),dv(r1,s1)),gmi=dv(dv(g1,s1),dv(g0,s0)),aqi=dv(1-dv((ca0??0)+(p0??0),ta0),1-dv((ca1??0)+(p1??0),ta1));
    const sgi=dv(s0,s1),depi=ok(d0)&&ok(d1)?dv(dv(d1,d1+(p1??0)),dv(d0,d0+(p0??0))):null,sgai=dv(dv(sg0,s0),dv(sg1,s1)),lvgi=dv(dv(l0,ta0),dv(l1,ta1)),tata=dv(ok(ni0)&&ok(cf0)?ni0-cf0:null,ta0);
    if(![dsri,gmi,aqi,sgi,tata].every(ok))return null;return -4.84+0.92*dsri+0.528*gmi+0.404*aqi+0.892*sgi+0.115*(ok(depi)?depi:1)-0.172*(ok(sgai)?sgai:1)+4.679*tata-0.327*(ok(lvgi)?lvgi:1)};
  const sG=dv(365,dv(smm,ort("Inventory"))),aG=dv(365,dv(satis,ort("AccountsReceivable"))),bG=dv(365,dv(smm,ort("AccountsPayable")));
  const o={favokMarj:yz(dv(favok,satis)),esasMarj:yz(dv(ebit,satis)),ebitMarj:yz(dv(ebit,satis)),netMarj:yz(dv(net,satis)),voMarj:yz(dv(vo,satis)),
    roeOrt:yz(dv(net,ort("StockholdersEquity"))),roaOrt:yz(dv(net,ort("TotalAssets"))),roic:yz(dv(nopat,yat>0?yat:null)),roce:yz(dv(ebit,ok(varlik)&&ok(kv)?varlik-kv:null)),vergiOran:yz(vOran),gygSatis:yz(dv(gyg,satis)),
    asitTest:dv(ok(donen)?donen-(stok||0):null,kv),nakitOran:dv(nakit,kv),isSerVarlik:yz(dv(isSer,varlik)),nakitAkisOran:dv(cfo,kv),
    borcOzk:dv(finBorc,ozk),netBorcOzk:dv(netBorc,ozk),netBorcFavok:dv(netBorc,favok),kaldirac:yz(dv(yuk,varlik)),ozkCarpan:dv(varlik,ozk),faizKarsilama:dv(ebit,faiz),
    finBorcVarlik:yz(dv(finBorc,varlik)),kvBorcPay:yz(dv(kv,yuk)),serefOzk:yz(dv(seref,ozk)),
    aktifDevir:dv(satis,ort("TotalAssets")),ozkDevir:dv(satis,ort("StockholdersEquity")),mdvDevir:dv(satis,ort("NetPPE")),stokDevir:dv(smm,ort("Inventory")),alacakDevir:dv(satis,ort("AccountsReceivable")),
    stokGun:sG,alacakGun:aG,borcGun:bG,nakitDongu:ok(aG)&&ok(bG)?(sG||0)+aG-bG:null,
    fcfMarj:yz(dv(fcf,satis)),karKalite:dv(cfo,net>0?net:null),capexSatis:yz(dv(capex,satis)),capexAmort:dv(capex,amort),dagitimOran:yz(dv(tem,net>0?net:null)),tahakkuk:yz(dv(ok(net)&&ok(cfo)?net-cfo:null,varlik)),
    yillikFavok:favokYil(),yillikFaal:yil("EBIT"),ozkBuyume:yoyB("StockholdersEquity"),varlikBuyume:yoyB("TotalAssets"),hbkBuyume:hbkYil(),beneish:beneishPit(),
    satisCagr3:cagr("TotalRevenue",3),karCagr3:cagr("NetIncome",3),ozkCagr3:cagr("StockholdersEquity",3),
    springate:varlik>0&&ok(isSer)&&ok(ebit)&&ok(vo)&&kv>0&&ok(satis)?1.03*isSer/varlik+3.07*ebit/varlik+0.66*vo/kv+0.4*satis/varlik:null,
    zmijewski:ok(net)&&varlik>0&&ok(yuk)&&ok(donen)&&kv>0?-4.336-4.513*net/varlik+5.679*yuk/varlik+0.004*donen/kv:null,
    sihirliRoc:yz(dv(ebit,(isSer||0)+(mdv||0)>0?(isSer||0)+(mdv||0):null))};
  const reel=!!raw?._tms&&Q("TotalAssets").at(-1)?.[0]>="2022-12";
  if(ek)Object.assign(ek,{satisT:satis,favokT:favok,ebitT:ebit,netT:net,fcfT:fcf,cfoT:cfo,nakitT:nakit,finBorcT:finBorc,netBorcT:netBorc,varlikT:varlik,azT:az,kiraT:kira,fisT:fis,reelB:reel?1:null});
  // Sürüm 214: enflasyon muhasebesi uygulayan şirketin ROE'si enflasyondan arındırılmıştır, bankanınki (tutarlar nominal) değildir. roeReel ikisini aynı ölçeğe getirir
  if(raw?.grup&&ok(net)&&ozk>0)o.roeReel=reel?net/ozk*100:((1+net/ozk)/(tufeT(t)/tufeT(t-365*864e5))-1)*100;
  const fd=ok(P)?P+(netBorc||0)+(az||0):null,ek2=ek||{};Object.assign(o,oranEk({A,Q,bs,bs1,T,dv,yz,ab,ok,raw,t,taze,net,satis,brut,ebit,cfo,fcf,varlik,nakit,finBorc,yuk,ozk,seref,donen,isSer,yat,mdv,faiz,tem,yoyB},ek2));if(ok(P))Object.assign(o,oranEkPd({...ek2,cfoT:cfo,fcfT:fcf},P,fd));
  Object.assign(o,{fdMn:ok(fd)?fd/1e6:null,fdFavok:favok>0?dv(fd,favok):null,fdSatis:satis>0?dv(fd,satis):null,fdEbit:ebit>0?dv(fd,ebit):null,pdSatis:satis>0?dv(P,satis):null,
    pdFcf:fcf>0?dv(P,fcf):null,fcfVerim:yz(dv(fcf,P)),karVerim:yz(dv(net,P)),ebitVerim:fd>0?yz(dv(ebit,fd)):null,pdNakit:nakit>0?dv(P,nakit):null,netBorcPd:yz(dv(netBorc,P)),
    tobinQ:varlik>0&&ok(P)?(P+(finBorc||0)+(az||0))/varlik:null,dupont:ok(o.netMarj)&&ok(o.aktifDevir)&&ok(o.ozkCarpan)?o.netMarj*o.aktifDevir*o.ozkCarpan:null});
  return o}
const tl=(v,f=0)=>v==null||!isFinite(v)?"–":v.toLocaleString("tr-TR",{minimumFractionDigits:f,maximumFractionDigits:f})+" ₺";
function pivotlar(b,k){const P=[];for(let i=k;i<b.length-k;i++){let hi=true,lo=true;for(let j=i-k;j<=i+k&&(hi||lo);j++){if(j==i)continue;if(b[j].h>b[i].h)hi=false;if(b[j].l<b[i].l)lo=false}if(hi)P.push({i,tip:"T",v:b[i].h});if(lo)P.push({i,tip:"D",v:b[i].l})}return P}
function atrSon(b,n=14){if(b.length<n+1)return (b.at(-1).h-b.at(-1).l)||b.at(-1).c*0.02;let t=0;for(let i=b.length-n;i<b.length;i++)t+=Math.max(b[i].h-b[i].l,Math.abs(b[i].h-b[i-1].c),Math.abs(b[i].l-b[i-1].c));return t/n}
function mumBul(b,i){if(i<3)return null;const x=b[i],p=b[i-1],q=b[i-2],gv=v=>Math.abs(v.c-v.o),ar=v=>v.h-v.l||1e-9,ust=v=>v.h-Math.max(v.o,v.c),alt=v=>Math.min(v.o,v.c)-v.l,yes=v=>v.c>v.o,kir=v=>v.c<v.o;
  const dus=b[Math.max(0,i-6)].c>p.c*1.02,yuk=b[Math.max(0,i-6)].c<p.c*0.98,G=gv(x),R=ar(x);let ort=0;for(let j=Math.max(1,i-10);j<i;j++)ort+=gv(b[j]);ort/=Math.min(10,i-1)||1;
  if(yes(q)&&yes(p)&&yes(x)&&p.c>q.c&&x.c>p.c&&[q,p,x].every(v=>gv(v)>ar(v)*0.55)&&dus===false&&gv(x)>ort*0.8&&b[Math.max(0,i-8)].c<=q.o*1.03)return {k:"ucasker",y:1};
  if(kir(q)&&kir(p)&&kir(x)&&p.c<q.c&&x.c<p.c&&[q,p,x].every(v=>gv(v)>ar(v)*0.55)&&gv(x)>ort*0.8&&b[Math.max(0,i-8)].c>=q.o*0.97)return {k:"ucKarga",y:-1};
  if(dus&&kir(q)&&gv(q)>ort*1.1&&gv(p)<gv(q)*0.35&&yes(x)&&x.c>(q.o+q.c)/2)return {k:"sabahYildizi",y:1};
  if(yuk&&yes(q)&&gv(q)>ort*1.1&&gv(p)<gv(q)*0.35&&kir(x)&&x.c<(q.o+q.c)/2)return {k:"aksamYildizi",y:-1};
  if(dus&&kir(p)&&yes(x)&&x.o<=p.c*1.002&&x.c>=p.o&&G>gv(p)*1.05&&G>ort*0.7)return {k:"yutanBoga",y:1};
  if(yuk&&yes(p)&&kir(x)&&x.o>=p.c*0.998&&x.c<=p.o&&G>gv(p)*1.05&&G>ort*0.7)return {k:"yutanAyi",y:-1};
  if(G>0&&alt(x)>=2*G&&ust(x)<=Math.max(G*0.4,R*0.1)){if(dus)return {k:"cekic",y:1};if(yuk)return {k:"asiliAdam",y:-1}}
  if(G>0&&ust(x)>=2*G&&alt(x)<=Math.max(G*0.4,R*0.1)){if(yuk)return {k:"kayanYildiz",y:-1};if(dus)return {k:"tersCekic",y:1}}
  if(R>0&&G<=R*0.08&&R>atrSon(b.slice(0,i+1))*0.6&&(dus||yuk))return {k:"doji",y:0};
  return null}
function teknikAnaliz(bars,o={}){const b=bars.map((x,i)=>({t:x.t,v:x.v||0,c:x.c,o:x.o??(i?bars[i-1].c:x.c),h:x.h??x.c,l:x.l??x.c}));const n=b.length;if(n<40)return null;
  const L=n-1,c=b[L].c,atr=atrSon(b),tol=Math.max(atr*0.6,c*0.012),k=o.k||(n>300?5:4),P=pivotlar(b,k);
  // destek / direnç: pivotları fiyat yakınlığına göre kümele
  const lv=[];for(const p of P){const m=lv.find(x=>Math.abs(x.v-p.v)<=tol);if(m){m.v=(m.v*m.n+p.v)/(m.n+1);m.n++;m.son=Math.max(m.son,p.i)}else lv.push({v:p.v,n:1,son:p.i,ilk:p.i})}
  const sec=a=>{const g=a.filter(x=>x.n>=2);return (g.length?g:a).slice(0,3)};
  const direnc=sec(lv.filter(x=>x.v>c+tol*0.25).sort((a,z)=>a.v-z.v)),destek=sec(lv.filter(x=>x.v<c-tol*0.25).sort((a,z)=>z.v-a.v));
  const F=[],ek=(tur,yon,durum,hedef,nok,boyun)=>F.push({tur,yon,durum,hedef,nok,boyun});
  const T=P.filter(p=>p.tip=="T"),D=P.filter(p=>p.tip=="D"),son=i=>i>=L-45,minL=(a,z)=>{let m=Infinity;for(let i=a;i<=z;i++)m=Math.min(m,b[i].l);return m},maxH=(a,z)=>{let m=-Infinity;for(let i=a;i<=z;i++)m=Math.max(m,b[i].h);return m};
  // ikili tepe / dip
  if(T.length>=2){const [t1,t2]=T.slice(-2),tp=Math.max(t1.v,t2.v),boy=minL(t1.i,t2.i);if(t2.i>=L-30&&t2.i-t1.i>=10&&Math.abs(t1.v-t2.v)/tp<=0.02&&(tp-boy)/tp>=Math.max(0.06,3*atr/c)&&tp>=maxH(Math.max(0,t1.i-30),L)*0.995&&c<tp*1.01){const tey=c<boy;ek("ikiliTepe",-1,tey?"teyit edildi":"oluşuyor",tey?boy-(tp-boy):null,[t1,{i:b.slice(t1.i,t2.i+1).findIndex(x=>x.l==boy)+t1.i,v:boy},t2],boy)}}
  if(D.length>=2){const [d1,d2]=D.slice(-2),dp=Math.min(d1.v,d2.v),boy=maxH(d1.i,d2.i);if(d2.i>=L-30&&d2.i-d1.i>=10&&Math.abs(d1.v-d2.v)/dp<=0.02&&(boy-dp)/dp>=Math.max(0.06,3*atr/c)&&dp<=minL(Math.max(0,d1.i-30),L)*1.005&&c>dp*0.99){const tey=c>boy;ek("ikiliDip",1,tey?"teyit edildi":"oluşuyor",tey?boy+(boy-dp):null,[d1,{i:b.slice(d1.i,d2.i+1).findIndex(x=>x.h==boy)+d1.i,v:boy},d2],boy)}}
  {const it=F.findIndex(x=>x.tur=="ikiliTepe"),id=F.findIndex(x=>x.tur=="ikiliDip");if(it>=0&&id>=0)F.splice(F[it].nok[2].i>F[id].nok[2].i?id:it,1)}
  // omuz-baş-omuz
  if(T.length>=3){const [h1,h2,h3]=T.slice(-3);if(son(h3.i)&&h2.v>h1.v*1.03&&h2.v>h3.v*1.03&&Math.abs(h1.v-h3.v)/h2.v<=0.04&&c<h2.v){const n1=minL(h1.i,h2.i),n2=minL(h2.i,h3.i),boy=(n1+n2)/2;if((h2.v-boy)/h2.v>=0.05){const tey=c<Math.min(n1,n2);ek("obo",-1,tey?"teyit edildi":"oluşuyor",tey?boy-(h2.v-boy):null,[h1,h2,h3],boy)}}}
  if(D.length>=3){const [l1,l2,l3]=D.slice(-3);if(son(l3.i)&&l2.v<l1.v*0.97&&l2.v<l3.v*0.97&&Math.abs(l1.v-l3.v)/l2.v<=0.04&&c>l2.v){const n1=maxH(l1.i,l2.i),n2=maxH(l2.i,l3.i),boy=(n1+n2)/2;if((boy-l2.v)/l2.v>=0.05){const tey=c>Math.max(n1,n2);ek("tobo",1,tey?"teyit edildi":"oluşuyor",tey?boy+(boy-l2.v):null,[l1,l2,l3],boy)}}}
  // üçgenler (son 60 mum)
  const W=Math.max(0,L-60),Tw=T.filter(p=>p.i>=W),Dw=D.filter(p=>p.i>=W);
  if(Tw.length>=2&&Dw.length>=2){const eg=a=>(a.at(-1).v-a[0].v)/(a.at(-1).i-a[0].i)/c,sh=eg(Tw),sl=eg(Dw),duz=0.0006,
      ust=i=>Tw[0].v+sh*c*(i-Tw[0].i),alt=i=>Dw[0].v+sl*c*(i-Dw[0].i),bas=Math.min(Tw[0].i,Dw[0].i),gen0=ust(bas)-alt(bas),gen1=ust(L)-alt(L);
    if(gen1>0&&gen1<gen0*0.75){let tur=null,yon=0;if(Math.abs(sh)<duz&&sl>duz){tur="yukselenUcgen";yon=1}else if(sh<-duz&&Math.abs(sl)<duz){tur="alcalanUcgen";yon=-1}else if(sh<-duz&&sl>duz){tur="simetrikUcgen";yon=0}
      if(tur){const kir=c>ust(L)+tol*0.3?1:c<alt(L)-tol*0.3?-1:0;ek(tur,kir||yon,kir>0?"yukarı kırıldı":kir<0?"aşağı kırıldı":"oluşuyor",kir>0?c+gen0:kir<0?c-gen0:null,[{i:Tw[0].i,v:Tw[0].v},{i:L,v:ust(L)}],null);F.at(-1).alt=[{i:Dw[0].i,v:Dw[0].v},{i:L,v:alt(L)}]}}}
  // bayrak
  for(let j=L-3;j>=L-12&&j>20;j--){let dip=Infinity,di=j;for(let q=j-20;q<=j-5;q++)if(b[q].l<dip){dip=b[q].l;di=q}const direk=b[j].h-dip;
    if(direk/dip>=0.12&&b[j].h>=maxH(di,j)){const yk=maxH(j,L),dk=minL(j+1,L);if((yk-dk)<=direk*0.5&&dk>dip+direk*0.5&&yk<=b[j].h*1.01){ek("bayrak",1,c>yk*0.995?"yukarı kırıldı":"oluşuyor",b[j].h+direk,[{i:di,v:dip},{i:j,v:b[j].h},{i:L,v:c}],null)}break}}
  // destek / direnç kırılımı (son 3 gün)
  const hacim20=b.slice(-21,-1).reduce((a,x)=>a+x.v,0)/20,gucluLv=lv.filter(x=>x.n>=2&&x.son<L-3);
  for(let i=L;i>=L-2&&i>0;i--){const r=gucluLv.filter(x=>b[i-1].c<=x.v&&b[i].c>x.v+tol*0.3&&c>x.v).sort((a,z)=>z.n-a.n)[0];if(r){ek("direncKirilim",1,`${r.v.toLocaleString("tr-TR",{maximumFractionDigits:2})} kırıldı (${r.n} kez test edilmişti)`+(hacim20&&b[i].v>hacim20*1.5?", hacimli":""),null,[{i:r.ilk,v:r.v},{i,v:r.v}],null);break}
    const s=gucluLv.filter(x=>b[i-1].c>=x.v&&b[i].c<x.v-tol*0.3&&c<x.v).sort((a,z)=>z.n-a.n)[0];if(s){ek("destekKirilim",-1,`${s.v.toLocaleString("tr-TR",{maximumFractionDigits:2})} kırıldı (${s.n} kez test edilmişti)`,null,[{i:s.ilk,v:s.v},{i,v:s.v}],null);break}}
  // mum formasyonları
  const M=[];for(let i=Math.max(3,L-(o.mumGun??4));i<=L;i++){const m=mumBul(b,i);if(m)M.push({i,...m})}
  const R={b,c,tol,atr,direnc,destek,F,M,P};
  if(o.tam){// trend çizgileri
    const tr=(tip)=>{const S=P.filter(p=>p.tip==tip).slice(-10);let best=null;
      for(let x=0;x<S.length;x++)for(let y=x+1;y<S.length;y++){const a=S[x],z=S[y];if(z.i-a.i<8)continue;const m=(z.v-a.v)/(z.i-a.i);if(tip=="D"?m<=0:m>=0)continue;if(Math.abs(m*(L-a.i))>c*1.2)continue;
        let kir=null;for(let i=a.i+1;i<=L;i++){const lv=a.v+m*(i-a.i);if(tip=="D"?b[i].c<lv-tol*0.5:b[i].c>lv+tol*0.5){kir=i;break}}if(kir!=null&&kir<L-4)continue;
        const tem=S.filter(p=>p.i>=a.i&&Math.abs(p.v-(a.v+m*(p.i-a.i)))<=tol*0.6).length,sk=tem*1000+z.i;if(!best||sk>best.sk)best={a,z,m,sk,tem,kir,simdi:a.v+m*(L-a.i)}}return best};
    R.trendD=tr("D");R.trendT=tr("T");
    const Mt=[];for(let i=Math.max(3,L-120);i<=L;i++){const m=mumBul(b,i);if(m&&m.k!="doji")Mt.push({i,...m})}R.Mtum=Mt}
  return R}
function teknikMetrik(bars){const A=teknikAnaliz(bars,{mumGun:0});if(!A)return {};const c=A.c,f=A.F.filter(x=>!/kırıldı|teyit/.test(x.durum)||true);
  return {direncUzak:A.direnc[0]?(A.direnc[0].v/c-1)*100:null,destekUzak:A.destek[0]?(1-A.destek[0].v/c)*100:null,
    formasyon:A.F.filter(x=>!["direncKirilim","destekKirilim"].includes(x.tur)).reduce((a,x)=>a+Math.sign(x.yon),0),
    kirilim:A.F.some(x=>x.tur=="direncKirilim")?1:A.F.some(x=>x.tur=="destekKirilim")?-1:0,mumSinyal:A.M.length?A.M.at(-1).y:0}}
function hlc(bars){return bars.map(x=>({c:x.c,h:x.h??x.c,l:x.l??x.c,v:x.v||0,o:x.o??x.c}))}
function smmaS(a,n){const o=new Array(a.length).fill(null);let s=0,k=0,p=null;for(let i=0;i<a.length;i++){const x=a[i];if(x==null)continue;if(p==null){s+=x;k++;if(k==n){p=s/n;o[i]=p}}else{p=(p*(n-1)+x)/n;o[i]=p}}return o}
function atrS(b,n=14){const tr=b.map((x,i)=>i?Math.max(x.h-x.l,Math.abs(x.h-b[i-1].c),Math.abs(x.l-b[i-1].c)):x.h-x.l);return smmaS(tr,n)}
function enYuk(b,i,n){let h=-Infinity;for(let j=Math.max(0,i-n+1);j<=i;j++)if(b[j].h>h)h=b[j].h;return h}
function enDus(b,i,n){let l=Infinity;for(let j=Math.max(0,i-n+1);j<=i;j++)if(b[j].l<l)l=b[j].l;return l}
function cciS(b,n=20){const tp=b.map(x=>(x.h+x.l+x.c)/3),m=smaS(tp,n);return tp.map((x,i)=>{if(m[i]==null)return null;let md=0;for(let j=i-n+1;j<=i;j++)md+=Math.abs(tp[j]-m[i]);md/=n;return md?(x-m[i])/(0.015*md):0})}
function mfiS(b,n=14){const tp=b.map(x=>(x.h+x.l+x.c)/3),o=new Array(b.length).fill(null);for(let i=n;i<b.length;i++){let p=0,q=0;for(let j=i-n+1;j<=i;j++){const f=tp[j]*b[j].v;if(tp[j]>tp[j-1])p+=f;else if(tp[j]<tp[j-1])q+=f}o[i]=q?100-100/(1+p/q):p?100:50}return o}
function willrS(b,n=14){return b.map((x,i)=>{if(i<n-1)return null;const h=enYuk(b,i,n),l=enDus(b,i,n);return h>l?(h-x.c)/(h-l)*-100:-50})}
function psarS(b,adim=0.02,maks=0.2){const n=b.length,v=new Array(n).fill(null),yon=new Array(n).fill(null);if(n<3)return {v,yon};
  let up=b[1].c>=b[0].c,sar=up?b[0].l:b[0].h,ep=up?b[1].h:b[1].l,af=adim;
  for(let i=1;i<n;i++){sar=sar+af*(ep-sar);if(up){sar=Math.min(sar,b[i-1].l,b[Math.max(0,i-2)].l);if(b[i].l<sar){up=false;sar=ep;ep=b[i].l;af=adim}else if(b[i].h>ep){ep=b[i].h;af=Math.min(maks,af+adim)}}
    else{sar=Math.max(sar,b[i-1].h,b[Math.max(0,i-2)].h);if(b[i].h>sar){up=true;sar=ep;ep=b[i].h;af=adim}else if(b[i].l<ep){ep=b[i].l;af=Math.min(maks,af+adim)}}
    v[i]=sar;yon[i]=up?1:-1}return {v,yon}}
function superS(b,n=10,m=3){const a=atrS(b,n),L=b.length,v=new Array(L).fill(null),yon=new Array(L).fill(null);let ub=null,lb=null,up=true;
  for(let i=0;i<L;i++){if(a[i]==null)continue;const hl=(b[i].h+b[i].l)/2,u=hl+m*a[i],d=hl-m*a[i];
    ub=ub==null||u<ub||b[i-1].c>ub?u:ub;lb=lb==null||d>lb||b[i-1].c<lb?d:lb;
    if(v[i-1]==null)up=b[i].c>=hl;else if(up&&b[i].c<lb)up=false;else if(!up&&b[i].c>ub)up=true;
    v[i]=up?lb:ub;yon[i]=up?1:-1}return {v,yon}}
function donchS(b,n=20){const u=b.map((x,i)=>i<n-1?null:enYuk(b,i,n)),d=b.map((x,i)=>i<n-1?null:enDus(b,i,n));return {u,d,m:u.map((x,i)=>x!=null?(x+d[i])/2:null)}}
function keltS(b,n=20,an=10,k=2){const m=emaS(b.map(x=>x.c),n),a=atrS(b,an);return {m,u:m.map((x,i)=>x!=null&&a[i]!=null?x+k*a[i]:null),d:m.map((x,i)=>x!=null&&a[i]!=null?x-k*a[i]:null)}}
function aroonS(b,n=25){const up=new Array(b.length).fill(null),dn=new Array(b.length).fill(null);for(let i=n;i<b.length;i++){let hi=i,lo=i;for(let j=i-n;j<=i;j++){if(b[j].h>=b[hi].h)hi=j;if(b[j].l<=b[lo].l)lo=j}up[i]=(n-(i-hi))/n*100;dn[i]=(n-(i-lo))/n*100}return {up,dn}}
function cmfS(b,n=20){const mf=b.map(x=>x.h>x.l?((x.c-x.l)-(x.h-x.c))/(x.h-x.l)*x.v:0),o=new Array(b.length).fill(null);for(let i=n-1;i<b.length;i++){let a=0,v=0;for(let j=i-n+1;j<=i;j++){a+=mf[j];v+=b[j].v}o[i]=v?a/v:0}return o}
function trixS(c,n=15){const k=2/(n+1),f=a=>{const o=[];let e=null;for(const x of a){if(x==null){o.push(null);continue}e=e==null?x:x*k+e*(1-k);o.push(e)}return o};
  const t3=f(f(f(c)));return t3.map((x,i)=>i>=3*n&&t3[i-1]?(x/t3[i-1]-1)*100:null)}
function vidyaS(c,n=14,cn=9){const o=new Array(c.length).fill(null),k=2/(n+1);let v=null;for(let i=cn;i<c.length;i++){let u=0,d=0;for(let j=i-cn+1;j<=i;j++){const x=c[j]-c[j-1];x>0?u+=x:d-=x}const cmo=u+d?Math.abs(u-d)/(u+d):0;v=v==null?c[i]:c[i]*k*cmo+v*(1-k*cmo);if(i>=n)o[i]=v}return o}
function alliS(b){const hl=b.map(x=>(x.h+x.l)/2),kay=(a,s)=>a.map((_,i)=>i>=s?a[i-s]:null);return {jaw:kay(smmaS(hl,13),8),teeth:kay(smmaS(hl,8),5),lips:kay(smmaS(hl,5),3)}}
function ekInd(bars){const L=bars.length;if(L<60)return {};const b=hlc(bars.length>300?bars.slice(-300):bars),n=b.length,c=b.map(x=>x.c),x=c[n-1],son=(f,k)=>f(b.slice(-k)).at(-1),yuz=(a,y)=>a!=null&&y?((a/y)-1)*100:null;
  const ps=psarS(b),su=superS(b),kt=keltS(b),vd=vidyaS(c),tr=trixS(c),al=alliS(b),dc=donchS(b.slice(-20)),ar=aroonS(b.slice(-26)),j=n-27;
  const orta=(i,w)=>i<w-1?null:(enYuk(b,i,w)+enDus(b,i,w))/2,tn=orta(n-1,9),kj=orta(n-1,26),A=j>=0&&orta(j,9)!=null&&orta(j,26)!=null?(orta(j,9)+orta(j,26))/2:null,B=j>=0?orta(j,52):null;
  let v20=0,ob=0;for(let i=n-20;i<n;i++){v20+=b[i].v;ob+=b[i].c>b[i-1].c?b[i].v:b[i].c<b[i-1].c?-b[i].v:0}
  const ja=al.jaw[n-1],te=al.teeth[n-1],li=al.lips[n-1];
  return {cci:son(cciS,20),mfi:son(mfiS,15),willR:son(willrS,14),obvEgim:v20?ob/v20*100:null,psarYon:ps.yon[n-1],superYon:su.yon[n-1],superUzak:yuz(x,su.v[n-1]),
    donchYuzde:dc.u.at(-1)>dc.d.at(-1)?(x-dc.d.at(-1))/(dc.u.at(-1)-dc.d.at(-1))*100:null,ichiBulut:A!=null&&B!=null?(x>Math.max(A,B)?1:x<Math.min(A,B)?-1:0):null,tenkanKijun:yuz(tn,kj),
    aroonOsc:ar.up.at(-1)!=null?ar.up.at(-1)-ar.dn.at(-1):null,cmf:son(cmfS,20),trix:tr[n-1],vidyaUzak:yuz(x,vd[n-1]),
    alligator:ja!=null&&te!=null&&li!=null?(li>te&&te>ja?1:li<te&&te<ja?-1:0):null,keltYuzde:kt.u[n-1]!=null&&kt.u[n-1]>kt.d[n-1]?(x-kt.d[n-1])/(kt.u[n-1]-kt.d[n-1])*100:null}}
function kamaS(c,n=10,f=2,s=30){const o=new Array(c.length).fill(null),fa=2/(f+1),sa=2/(s+1);let k=null;for(let i=n;i<c.length;i++){let v=0;for(let j=i-n+1;j<=i;j++)v+=Math.abs(c[j]-c[j-1]);const er=v?Math.abs(c[i]-c[i-n])/v:0,sc=(er*(fa-sa)+sa)**2;k=k==null?c[i-1]:k;k=k+sc*(c[i]-k);o[i]=k}return o}
function stochRsiS(c,n=14,m=14){const r=rsiS(c,n);return r.map((x,i)=>{if(x==null||i<n+m-1)return null;let lo=Infinity,hi=-Infinity;for(let j=i-m+1;j<=i;j++){if(r[j]==null)return null;lo=Math.min(lo,r[j]);hi=Math.max(hi,r[j])}return hi>lo?(x-lo)/(hi-lo)*100:50})}
function rocS(c,n=12){return c.map((x,i)=>i>=n&&c[i-n]?(x/c[i-n]-1)*100:null)}
function cmoS(c,n=14){return c.map((_,i)=>{if(i<n)return null;let u=0,d=0;for(let j=i-n+1;j<=i;j++){const x=c[j]-c[j-1];x>0?u+=x:d-=x}return u+d?(u-d)/(u+d)*100:0})}
function ultS(b){const bp=b.map((x,i)=>i?x.c-Math.min(x.l,b[i-1].c):0),tr=b.map((x,i)=>i?Math.max(x.h,b[i-1].c)-Math.min(x.l,b[i-1].c):x.h-x.l),
  ort=(i,n)=>{let a=0,t=0;for(let j=i-n+1;j<=i;j++){a+=bp[j];t+=tr[j]}return t?a/t:0};return b.map((_,i)=>i<28?null:100*(4*ort(i,7)+2*ort(i,14)+ort(i,28))/7)}
function vortexS(b,n=14){const p=[],m=[];for(let i=0;i<b.length;i++){if(i<n){p.push(null);m.push(null);continue}let vp=0,vm=0,tr=0;for(let j=i-n+1;j<=i;j++){vp+=Math.abs(b[j].h-b[j-1].l);vm+=Math.abs(b[j].l-b[j-1].h);tr+=Math.max(b[j].h,b[j-1].c)-Math.min(b[j].l,b[j-1].c)}p.push(tr?vp/tr:null);m.push(tr?vm/tr:null)}return {p,m}}
function elderS(b,n=13){const e=emaS(b.map(x=>x.c),n);return {bull:b.map((x,i)=>e[i]!=null?x.h-e[i]:null),bear:b.map((x,i)=>e[i]!=null?x.l-e[i]:null)}}
function chopS(b,n=14){return b.map((_,i)=>{if(i<n)return null;let tr=0;for(let j=i-n+1;j<=i;j++)tr+=Math.max(b[j].h,b[j-1].c)-Math.min(b[j].l,b[j-1].c);const h=enYuk(b,i,n),l=enDus(b,i,n);return h>l?100*Math.log10(tr/(h-l))/Math.log10(n):null})}
function ulcerS(c,n=14){return c.map((_,i)=>{if(i<2*n)return null;let s=0;for(let j=i-n+1;j<=i;j++){let m=-Infinity;for(let k=j-n+1;k<=j;k++)m=Math.max(m,c[k]);const d=(c[j]/m-1)*100;s+=d*d}return Math.sqrt(s/n)})}
function aoS(b){const hl=b.map(x=>(x.h+x.l)/2),a=smaS(hl,5),z=smaS(hl,34);return hl.map((_,i)=>a[i]!=null&&z[i]!=null?a[i]-z[i]:null)}
function bbwS(c){const b=bbS(c);return c.map((_,i)=>b.m[i]?(b.u[i]-b.d[i])/b.m[i]*100:null)}
function chandS(b,n=22,k=3){const a=atrS(b,n);return b.map((_,i)=>a[i]!=null&&i>=n-1?enYuk(b,i,n)-k*a[i]:null)}
function linregS(c,n=100){const L=c.length,m=new Array(L).fill(null),u=m.slice(),d=m.slice();if(L<n)return {m,u,d,egim:null};const y=c.slice(-n);let sx=0,sy=0,sxy=0,sxx=0;
  for(let i=0;i<n;i++){sx+=i;sy+=y[i];sxy+=i*y[i];sxx+=i*i}const eg=(n*sxy-sx*sy)/(n*sxx-sx*sx),ks=(sy-eg*sx)/n;let e=0;for(let i=0;i<n;i++)e+=(y[i]-(ks+eg*i))**2;const sd=Math.sqrt(e/n);
  for(let i=0;i<n;i++){const v=ks+eg*i;m[L-n+i]=v;u[L-n+i]=v+2*sd;d[L-n+i]=v-2*sd}return {m,u,d,egim:eg/(ks+eg*(n-1))*100}}
function ekInd2(bars){if(bars.length<60)return {};const b=hlc(bars.slice(-160)),c=b.map(x=>x.c),n=b.length,x=c[n-1],son=a=>a.at(-1)??null,yuz=(a,y)=>a!=null&&y?((a/y)-1)*100:null;
  const k=b.slice(-40),vx=vortexS(b.slice(-16)),bw=bbwS(c.slice(-20)),lr=linregS(c,100),at=atrS(b.slice(-100),14);
  return {stochRsi:son(stochRsiS(c.slice(-120))),atrYuzde:at.at(-1)&&x?at.at(-1)/x*100:null,roc12:son(rocS(c.slice(-13),12)),cmo:son(cmoS(c.slice(-15),14)),ultimate:son(ultS(b.slice(-30))),
    vortexFark:vx.p.at(-1)!=null?vx.p.at(-1)-vx.m.at(-1):null,chop:son(chopS(b.slice(-15),14)),ulcer:son(ulcerS(c.slice(-30),14)),ao:(()=>{const a=son(aoS(k));return a!=null&&x?a/x*100:null})(),
    bbGenislik:son(bw),kamaUzak:yuz(x,son(kamaS(c.slice(-120)))),linregEgim:lr.egim,chandelierUzak:yuz(x,son(chandS(b.slice(-100)))),elderGuc:(()=>{const e=elderS(b.slice(-60));return x&&e.bull.at(-1)!=null?(e.bull.at(-1)+e.bear.at(-1))/x*100:null})()}}
function smaS(c,n){const o=[];let s=0;for(let i=0;i<c.length;i++){s+=c[i];if(i>=n)s-=c[i-n];o.push(i>=n-1?s/n:null)}return o}
function emaS(c,n){const k=2/(n+1),o=[];let e=null;for(let i=0;i<c.length;i++){e=e==null?c[i]:c[i]*k+e*(1-k);o.push(i>=n-1?e:null)}return o}
function rsiS(c,n=14){const o=new Array(c.length).fill(null);if(c.length<=n)return o;let g=0,l=0;
  for(let i=1;i<=n;i++){const d=c[i]-c[i-1];d>0?g+=d:l-=d}g/=n;l/=n;o[n]=l===0?100:100-100/(1+g/l);
  for(let i=n+1;i<c.length;i++){const d=c[i]-c[i-1];g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;o[i]=l===0?100:100-100/(1+g/l)}return o}
function bbS(c,n=20,k=2){const m=smaS(c,n),u=[],d=[];for(let i=0;i<c.length;i++){if(m[i]==null){u.push(null);d.push(null);continue}let v=0;for(let j=i-n+1;j<=i;j++)v+=(c[j]-m[i])**2;const sd=Math.sqrt(v/n);u.push(m[i]+k*sd);d.push(m[i]-k*sd)}return {m,u,d}}
function stochS(bars,n=14,k=3,dd=3){const raw=bars.map((b,i)=>{if(i<n-1)return null;let hi=-Infinity,lo=Infinity;for(let j=i-n+1;j<=i;j++){hi=Math.max(hi,bars[j].h);lo=Math.min(lo,bars[j].l)}return hi>lo?(b.c-lo)/(hi-lo)*100:50});
  const sm=(a,m)=>a.map((_,i)=>{if(i<m-1)return null;const w=a.slice(i-m+1,i+1);return w.includes(null)?null:w.reduce((x,y)=>x+y,0)/m});const K=sm(raw,k);return {K,D:sm(K,dd)}}
function adxS(bars,n=14){const L=bars.length,pdm=[0],mdm=[0],tr=[0];for(let i=1;i<L;i++){const u=bars[i].h-bars[i-1].h,d=bars[i-1].l-bars[i].l;pdm.push(u>d&&u>0?u:0);mdm.push(d>u&&d>0?d:0);
    tr.push(Math.max(bars[i].h-bars[i].l,Math.abs(bars[i].h-bars[i-1].c),Math.abs(bars[i].l-bars[i-1].c)))}
  const P=new Array(L).fill(null),M=new Array(L).fill(null),A=new Array(L).fill(null);if(L<=2*n)return {P,M,A};
  let st=0,sp=0,sm=0;for(let i=1;i<=n;i++){st+=tr[i];sp+=pdm[i];sm+=mdm[i]}const dx=[];
  for(let i=n;i<L;i++){if(i>n){st=st-st/n+tr[i];sp=sp-sp/n+pdm[i];sm=sm-sm/n+mdm[i]}const p=st?sp/st*100:0,m=st?sm/st*100:0;P[i]=p;M[i]=m;dx.push(p+m?Math.abs(p-m)/(p+m)*100:0);
    if(dx.length==n)A[i]=dx.reduce((x,y)=>x+y,0)/n;else if(dx.length>n)A[i]=(A[i-1]*(n-1)+dx.at(-1))/n}return {P,M,A}}
const yKey=r=>"_y|"+r[1]+"|"+(r[4]||"sektor"),tKey=r=>"_t|"+r[1];
function yuzdelikEkle(L,R){for(const r of R){const k=r[1],kap=r[4]||"sektor",ad=yKey(r),G={};
  for(const d of L){d[ad]=null;const v=d[k];if(v==null||!isFinite(v)||(POZ_SART.has(k)&&v<=0))continue;const g=kap=="piyasa"?"*":(d.sektor||null);if(g)(G[g]=G[g]||[]).push(d)}
  if(kap!="piyasa")for(const g of Object.keys(G))if(G[g].length<5){for(const d of G[g]){const a=d.anaSektor?"Ana: "+d.anaSektor:null;if(a&&a!==g)(G[a]=G[a]||[]).push(d)}delete G[g]}
  for(const g in G){const v=G[g],n=v.length;if(n<4)continue;v.sort((a,b)=>a[k]-b[k]);let i=0;while(i<n){let j=i;while(j+1<n&&v[j+1][k]==v[i][k])j++;const p=((i+j)/2)/(n-1)*100;for(let x=i;x<=j;x++)v[x][ad]=Math.round(p*10)/10;i=j+1}}}}
const TG_CACHE=new WeakMap();
function ceyrekSonlari(t,n=20){const d=new Date(t),out=[];let y=d.getUTCFullYear(),q=Math.floor(d.getUTCMonth()/3);for(let i=0;i<n;i++){q--;if(q<0){q=3;y--}out.push(Date.UTC(y,q*3+3,0,15))}return out}
function tarihselFark(s,k,t,cur,bars,raw,yedekPay){if(cur==null||!isFinite(cur)||!raw||!bars)return null;const vals=[];
  let C=TG_CACHE.get(bars);if(!C){C={};TG_CACHE.set(bars,C)}for(const q of ceyrekSonlari(t)){const key=q;let p=C[key];if(p===undefined){const i=lastIdx(bars,q+12*3600e3);p=C[key]=i>=0&&q-bars[i].t<10*864e5?temelPit(raw,bars[i].t,bars[i].c,yedekPay):null}
    const v=p?.[k];if(v!=null&&isFinite(v)&&!(POZ_SART.has(k)&&v<=0))vals.push(v)}
  if(vals.length<8)return null;vals.sort((a,b)=>a-b);const m=vals.length%2?vals[vals.length>>1]:(vals[vals.length/2-1]+vals[vals.length/2])/2;
  if(!(m>0)||(POZ_SART.has(k)&&cur<=0))return null;return Math.round((cur/m-1)*1000)/10}
function trendPit(raw,t){if(!raw||!raw.q)return {};const o={},gun=864e5;
  const Q=k=>(raw.q[k]||[]).filter(x=>bilAcik(raw,x[0],70,t)),A=k=>(raw.a?.[k]||[]).filter(x=>bilAcik(raw,x[0],100,t));
  const taze=a=>a.length&&t-Date.parse(a.at(-1)[0])<300*gun,ay=d=>d.slice(0,7),onceki=d=>(+d.slice(0,4)-1)+d.slice(4,7);
  const tuf=raw._tufe||tufeT,reel=(d0,d1)=>tuf(Date.parse(d1))/tuf(Date.parse(d0)); // ABD şirketlerinde ABD enflasyonu (_tufe)
  const seri=k=>{const q=Q(k);if(!taze(q))return null;const m=new Map(q.map(x=>[ay(x[0]),x]));let n=0;
    for(let i=q.length-1;i>=0&&n<12;i--){const p=m.get(onceki(q[i][0]));if(!p)break;if(q[i][1]>0&&q[i][1]>Math.max(0,p[1])*reel(p[0],q[i][0]))n++;else break}return n};
  o.karArtisSeri=seri("NetIncome");o.satisArtisSeri=seri("TotalRevenue");
  const ttm=(q,i)=>son12T(raw,q,i);
  const marjDeg=(pay)=>{const p=Q(pay),r=Q("TotalRevenue");if(!taze(p)||!taze(r))return null;const rm=new Map(r.map((x,i)=>[x[0],i])),n=p.length-1;
    const m=i=>{const j=rm.get(p[i][0]);if(j==null)return null;const a=ttm(p,i),b=ttm(r,j);return a!=null&&b>0?a/b*100:null};const x=m(n),y=n>=4?m(n-4):null;return x!=null&&y!=null?Math.round((x-y)*10)/10:null};
  o.netMarjDeg=marjDeg("NetIncome");o.brutMarjDeg=marjDeg("GrossProfit");
  const bo=i=>{const e=Q("StockholdersEquity"),c=new Map(Q("CurrentDebt").map(x=>[x[0],x[1]])),l=new Map(Q("LongTermFinDebt").map(x=>[x[0],x[1]]));const x=e[i];if(!x||!(x[1]>0))return null;const d=(c.get(x[0])||0)+(l.get(x[0])||0);return d/x[1]};
  {const e=Q("StockholdersEquity");if(taze(e)&&e.length>=5){const a=bo(e.length-1),b=bo(e.length-5);o.borcOzkDeg=a!=null&&b!=null?Math.round((a-b)*100)/100:null}}
  const ni=A("NetIncome"),eq=A("StockholdersEquity");
  if(ni.length>=3&&t-Date.parse(ni.at(-1)[0])<500*gun){const s=ni.slice(-5);o.karPozYil=s.filter(x=>x[1]>0).length+(5-s.length>0?0:0);if(s.length<5)o.karPozYil=null;
    const em=new Map(eq.map(x=>[x[0].slice(0,4),x[1]])),roe=s.map(x=>{const y=+x[0].slice(0,4),e1=em.get(String(y)),e0=em.get(String(y-1));const e=e1&&e0?(e1+e0)/2:e1;return e>0?x[1]/e*100:null}).filter(v=>v!=null);
    if(roe.length>=3){o.roeMin5=Math.round(Math.min(...roe)*10)/10;o.roeOrt5=Math.round(roe.reduce((a,b)=>a+b,0)/roe.length*10)/10}}
  const cagr=k=>{const a=A(k);if(a.length<6||t-Date.parse(a.at(-1)[0])>500*gun)return null;const x1=a.at(-1),x0=a.find(x=>+x[0].slice(0,4)==+x1[0].slice(0,4)-5);if(!x0||!(x0[1]>0)||!(x1[1]>0))return null;
    return Math.round((Math.pow(x1[1]/x0[1]/reel(x0[0],x1[0]),1/5)-1)*1000)/10};
  o.satisCagr5=cagr("TotalRevenue");o.karCagr5=cagr("NetIncome");o.karSurpriz=karSurpriz(raw,t);if(typeof trendEk=="function")Object.assign(o,trendEk(raw,t,{Q,A,taze,seri,cagr,reel}));if(typeof kalemPit=="function")Object.assign(o,kalemPit(raw,t));if(typeof bankaPit=="function")Object.assign(o,bankaPit(raw,t));
  {const d=A("Dividends").map(x=>[x[0],Math.abs(x[1]||0)]);if(d.length>=2&&t-Date.parse(d.at(-1)[0])<500*gun){let n=0;for(let i=d.length-1;i>0;i--){if(d[i][1]>0&&d[i][1]>d[i-1][1])n++;else break}o.temettuArtisSeri=n}}
  return o}
const MT_KALEM=[
  ["k_satis","TotalRevenue","a","Satış gelirleri","Hasılat. Şirketin ana faaliyetinden elde ettiği toplam satış tutarı (bankalarda net faiz ve ücret gelirleri)."],
  ["k_smm","CostOfRevenue","a","Satışların maliyeti","Satılan mal ve hizmetin doğrudan maliyeti (pozitif tutar)."],
  ["k_brut","GrossProfit","a","Brüt kâr","Satışlar eksi satışların maliyeti."],
  ["k_pazarlama","MarketingExp","a","Pazarlama giderleri","Pazarlama, satış ve dağıtım giderleri (pozitif tutar)."],
  ["k_gyg","GAExp","a","Genel yönetim giderleri","Genel yönetim giderleri (pozitif tutar)."],
  ["k_faal","EBIT","a","Esas faaliyet kârı","Ana faaliyetlerden elde edilen kâr (FVÖK'e yakın)."],
  ["k_amort","Depreciation","a","Amortisman","Amortisman ve itfa giderleri (nakit akış tablosundan). FAVÖK = k_faal + k_amort."],
  ["k_finGider","InterestExpense","a","Finansman giderleri","Faiz ve kur farkı gibi finansman giderleri (pozitif tutar)."],
  ["k_vok","PretaxIncome","a","Vergi öncesi kâr","Sürdürülen faaliyetler vergi öncesi kârı."],
  ["k_vergi","TaxProvision","a","Vergi gideri","Dönemin vergi gideri (pozitif tutar)."],
  ["k_net","NetIncome","a","Net kâr (ana ortaklık)","Ana ortaklık paylarına düşen net dönem kârı."],
  ["k_iNakit","OperatingCashFlow","a","İşletme faaliyetlerinden nakit","Esas faaliyetlerin ürettiği nakit."],
  ["k_capex","Capex","a","Yatırım harcamaları","Maddi ve maddi olmayan duran varlık alımları (pozitif tutar)."],
  ["k_snak","FreeCashFlow","a","Serbest nakit akışı","İşletme nakdi eksi yatırım harcamaları (varlık satışları düşülmüş)."],
  ["k_temettu","Dividends","a","Ödenen temettü","Dönemde ödenen nakit temettü (pozitif tutar)."],
  ["k_donen","CurrentAssets","b","Dönen varlıklar","Bir yıl içinde nakde dönmesi beklenen varlıklar."],
  ["k_nakit","CashAndCashEquivalents","b","Nakit ve nakit benzerleri","Kasa, banka ve 3 aydan kısa vadeli mevduat."],
  ["k_kvYatirim","ShortTermInvestments","b","Kısa vadeli finansal yatırımlar","Bir yıldan kısa vadeli menkul kıymet ve mevduatlar."],
  ["k_alacak","AccountsReceivable","b","Ticari alacaklar","Müşterilerden henüz tahsil edilmemiş satışlar."],
  ["k_stok","Inventory","b","Stoklar","Hammadde, yarı mamul ve mamul stokları."],
  ["k_mdv","NetPPE","b","Maddi duran varlıklar","Arsa, bina, makine gibi üretim varlıkları (net)."],
  ["k_mdov","Intangibles","b","Maddi olmayan duran varlıklar","Şerefiye, lisans, yazılım gibi varlıklar."],
  ["k_varlik","TotalAssets","b","Toplam varlıklar","Bilançonun aktif toplamı."],
  ["k_kvYuk","CurrentLiabilities","b","Kısa vadeli yükümlülükler","Bir yıl içinde ödenecek tüm borçlar."],
  ["k_ticBorc","AccountsPayable","b","Ticari borçlar","Tedarikçilere olan borçlar."],
  ["k_kvBorc","CurrentDebt","b","Kısa vadeli finansal borçlar","Bir yıl içinde ödenecek banka kredisi ve tahviller."],
  ["k_uvBorc","LongTermFinDebt","b","Uzun vadeli finansal borçlar","Bir yıldan uzun vadeli banka kredisi ve tahviller. Toplam finansal borç = k_kvBorc + k_uvBorc."],
  ["k_uvYuk","LongTermDebt","b","Uzun vadeli yükümlülükler","Bir yıldan uzun vadeli tüm yükümlülükler."],
  ["k_yuk","TotalLiabilitiesNetMinorityInterest","b","Toplam yükümlülükler","Kısa ve uzun vadeli tüm borçlar."],
  ["k_ozk","StockholdersEquity","b","Özkaynaklar (ana ortaklık)","Ana ortaklığa ait özkaynaklar."],
  ["k_topOzk","TotalEquity","b","Toplam özkaynaklar","Azınlık payları dahil özkaynaklar."],
  ["k_gecmisKar","RetainedEarnings","b","Geçmiş yıllar kârları","Dağıtılmayıp şirkette bırakılan birikmiş kârlar."],
  ["k_kredi","Loans","b","Krediler (banka)","Bankanın verdiği krediler (net). Sadece bankalarda."],["k_mevduat","Deposits","b","Mevduat / toplanan fonlar (banka)","Bankada toplanan mevduat; katılım bankalarında toplanan fonlar."],
  ["k_netFaiz","NetInterestIncome","a","Net faiz geliri (banka)","Faiz (katılımda kâr payı) gelirleri eksi giderleri. Bankanın ana kazancı."],["k_komisyon","NetFeeIncome","a","Net ücret ve komisyon geliri (banka)","Alınan eksi verilen ücret ve komisyonlar."],
  ["k_karsilik","LoanLossProv","a","Kredi karşılık gideri (banka)","Kredi ve diğer alacaklar için ayrılan değer düşüş karşılığı (pozitif tutar)."],["k_prim","EarnedPremiums","a","Kazanılmış primler (sigorta)","Reasürör payı düşülmüş kazanılmış primler. Sadece sigorta şirketleri."],
  ["k_hasar","Claims","a","Gerçekleşen hasarlar (sigorta)","Reasürör payı düşülmüş gerçekleşen hasarlar (pozitif tutar)."]];
const KALEM_SET=new Set(),KALEM_MUTLAK=new Set(["LoanLossProv","Claims","CostOfRevenue","MarketingExp","GAExp","Depreciation","InterestExpense","TaxProvision","Capex","Dividends"]);
function kalemPit(raw,t){const o={};if(!raw||!raw.a)return o;const gun=864e5,taze=x=>x&&t-Date.parse(x[0])<550*gun;
  const Q=k=>(raw.q?.[k]||[]).filter(x=>bilAcik(raw,x[0],70,t)),A=k=>(raw.a[k]||[]).filter(x=>bilAcik(raw,x[0],100,t));
  const yakin=(L,d)=>{const h=Date.parse(d)-365*gun;return L.find(z=>Math.abs(Date.parse(z[0])-h)<45*gun)};
  for(const [k,it,tur] of MT_KALEM){let s=null,g=null;
    if(tur=="b"){const a=A(it).at(-1),q=Q(it).at(-1),x=!a?q:!q?a:(q[0]>=a[0]?q:a);if(taze(x)){s=x[1];const y=yakin([...Q(it),...A(it)],x[0]);g=y?y[1]:null}}
    else{const q=Q(it),a=A(it),ttm=i=>son12T(raw,q,i),n=q.length-1;
      if(n>=3&&ttm(n)!=null&&(!a.length||q[n][0]>=a.at(-1)[0])&&taze(q[n])){s=ttm(n);g=n>=7?ttm(n-4):(yakin(a,q[n][0])||[])[1]??null}
      else if(taze(a.at(-1))){s=a.at(-1)[1];g=a.length>1?a.at(-2)[1]:null}}
    const m=KALEM_MUTLAK.has(it)?Math.abs:x=>x;o[k]=s!=null&&isFinite(s)?m(s)/1e6:null;o[k+"_gy"]=g!=null&&isFinite(g)?m(g)/1e6:null}
  return o}
var BETA_C=new WeakMap();
function yeniFaktor(bars){const c=bars.map(x=>x.c),L=c.length-1,o={};if(L<60)return o;
  if(L>=130)o.mom6=pct(c[L-21],c[L-126]);
  if(L>=230){const m=pct(c[L-21],c[Math.max(0,L-252)]),r=[];for(let i=L-59;i<=L;i++)r.push(c[i]/c[i-1]-1);const ort=r.reduce((a,x)=>a+x,0)/r.length,v=Math.sqrt(r.reduce((a,x)=>a+(x-ort)**2,0)/(r.length-1))*Math.sqrt(252)*100;if(v>0)o.momRisk=Math.round(m/v*100)/100}
  let mx=-1;for(let i=Math.max(1,L-20);i<=L;i++)mx=Math.max(mx,c[i]/c[i-1]-1);o.maxGun=Math.round(mx*1000)/10;
  if(L>=200&&bars[0].v!=null){const tl=i=>bars[i].c*(bars[i].v||0);let a=0,b=0;for(let i=L-20;i<=L;i++)a+=tl(i);for(let i=Math.max(0,L-249);i<=L;i++)b+=tl(i);a/=21;b/=Math.min(250,L+1);if(b>0)o.likArtis=Math.round((a/b-1)*100)}
  const X=MAKRO.xu;if(X&&L>=120){let m=BETA_C.get(X);if(!m){m=new Map(X.t.map((t,i)=>[Math.floor((t+3*36e5)/864e5),X.c[i]]));BETA_C.set(X,m)}
    const rs=[],rx=[];for(let i=Math.max(1,L-249);i<=L;i++){const g1=Math.floor((bars[i].t+3*36e5)/864e5),g0=Math.floor((bars[i-1].t+3*36e5)/864e5),x1=m.get(g1),x0=m.get(g0);if(x1&&x0){rs.push(c[i]/c[i-1]-1);rx.push(x1/x0-1)}}
    if(rs.length>=100){const ms=rs.reduce((a,x)=>a+x,0)/rs.length,mx2=rx.reduce((a,x)=>a+x,0)/rx.length;let cv=0,vx=0;for(let i=0;i<rs.length;i++){cv+=(rs[i]-ms)*(rx[i]-mx2);vx+=(rx[i]-mx2)**2}if(vx>0)o.beta1y=Math.round(cv/vx*100)/100}}
  return o}
function karSurpriz(raw,t){const q=(raw?.q?.NetIncome||[]).filter(x=>bilAcik(raw,x[0],70,t));if(q.length<13||t-Date.parse(q.at(-1)[0])>300*864e5)return null;
  const m=new Map(q.map(x=>[x[0].slice(0,7),x[1]])),d=[];for(let i=q.length-1;i>=0&&d.length<9;i--){const p=m.get((+q[i][0].slice(0,4)-1)+q[i][0].slice(4,7));if(p==null)break;d.push(q[i][1]-p)}
  if(d.length<9)return null;const h=d.slice(1),ort=h.reduce((a,x)=>a+x,0)/h.length,s=Math.sqrt(h.reduce((a,x)=>a+(x-ort)**2,0)/(h.length-1));return s>0?Math.round(d[0]/s*100)/100:null}
function ekOlcu(bars){const c=bars.map(x=>x.c),L=c.length-1,o={};if(L<60)return o;const yv=(v,k=1)=>v==null||!isFinite(v)?null:Math.round(v*10**k)/10**k,g=n=>L>=n?yv(pct(c[L],c[L-n])):null,son=c[L];
  const P=[0];for(const x of c)P.push(P.at(-1)+x);const ort=(n,i=L)=>i+1>=n?(P[i+1]-P[i+1-n])/n:null,uz=n=>{const a=ort(n);return a?yv(pct(son,a)):null};
  o.g3=g(3);o.g10=g(10);o.ay9=g(189);o.yil1=L>=250?yv(pct(son,c[Math.max(0,L-252)])):null;
  {const y=new Date(bars[L].t+108e5).getUTCFullYear();let i=L;while(i>=0&&new Date(bars[i].t+108e5).getUTCFullYear()==y)i--;o.yb=i>=0?yv(pct(son,c[i])):null}
  const b=bars[L],p=bars[L-1];o.bosluk=b.o!=null&&b.o!==b.c?yv(pct(b.o,p.c),2):null;
  const n1=Math.max(0,L-251);let mx=-1,mn=Infinity,ix=0,in_=0,hh=-1,ll=Infinity;for(let i=n1;i<=L;i++){if(c[i]>=mx){mx=c[i];ix=i}if(c[i]<=mn){mn=c[i];in_=i}hh=Math.max(hh,bars[i].h??c[i]);ll=Math.min(ll,bars[i].l??c[i])}
  if(L>=200){o.y1Konum=hh>ll?yv((son-ll)/(hh-ll)*100,0):null;o.zirveGun=L-ix;o.dipGun=L-in_}
  let k=1;while(k<=Math.min(L,252)&&c[L-k]<son)k++;o.zirveKac=k-1;k=1;while(k<=Math.min(L,252)&&c[L-k]>son)k++;o.dipKac=k-1;
  {let H=-1,D=Infinity,t=0,dd=0;for(let i=Math.max(0,L-62);i<=L;i++){H=Math.max(H,bars[i].h??c[i]);D=Math.min(D,bars[i].l??c[i]);t=Math.max(t,c[i]);dd=Math.min(dd,c[i]/t-1)}o.zirve3a=yv(pct(son,H));o.dip3a=yv(pct(son,D));o.dd3a=yv(dd*100)}
  if(L>=252){let n=0;for(let a=0;a<12;a++)if(c[L-a*21]>c[L-(a+1)*21])n++;o.pozAy=n}
  o.sma100Uzak=uz(100);o.sma150Uzak=uz(150);o.ema50Uzak=yv(pct(son,emaSeries(c.slice(-200),50).at(-1)));
  const s20=ort(20),s50=ort(50),s100=ort(100),s150=ort(150),s200=ort(200),s200e=ort(200,L-20),s50e=ort(50,L-20);
  o.sma50_200=s50&&s200?yv(pct(s50,s200)):null;o.sma50Egim=s50e?yv(pct(s50,s50e)):null;o.sma200Egim=s200e?yv(pct(s200,s200e),2):null;
  if(s200){let z=0;for(let i=L;i>L-30&&i>=200;i--){const a=ort(50,i)>ort(200,i),e=ort(50,i-1)>ort(200,i-1);if(a!=e){z=a?1:-1;break}}o.kesisim=z;o.ortDizi=[son>s20,s20>s50,s50>s100,s100>s200].filter(Boolean).length;
    if(s200e)o.minervini=[son>s150&&son>s200,s150>s200,s200>s200e,s50>s150&&s50>s200,son>s50,son>=ll*1.3,son>=hh*0.75].filter(Boolean).length}
  if(L>=89){let sx=0,sy=0,xy=0,xx=0,yy=0;const n=90;for(let i=0;i<n;i++){const y=Math.log(c[L-n+1+i]);sx+=i;sy+=y;xy+=i*y;xx+=i*i;yy+=y*y}const cx=n*xy-sx*sy,vx=n*xx-sx*sx,vy=n*yy-sy*sy,r2=vy>0?cx*cx/(vx*vy):0;o.trendUyum=yv(r2*100,0);o.trendKalite=yv((Math.exp(cx/vx*252)-1)*100*r2,0)}
  o.rsi2=yv(rsi(c,2));o.rsi7=yv(rsi(c,7));{const h=[];let a=null;bars.forEach((x,i)=>{const w=Math.floor((x.t/864e5+3)/7);if(w===a)h[h.length-1]=c[i];else{h.push(c[i]);a=w}});o.rsiHafta=h.length>=30?yv(rsi(h,14)):null}
  {const yon=Math.sign(son-c[L-1]);let n=0;if(yon)for(let i=L;i>0&&Math.sign(c[i]-c[i-1])==yon;i--)n++;o.artisSeri=n*yon;let a=0;for(let i=L-59;i<=L;i++)if(c[i]>c[i-1])a++;o.artiGun=yv(a/60*100,0)}
  if(b.h!=null&&b.l!=null&&b.h>b.l){o.gunKonum=yv((son-b.l)/(b.h-b.l)*100,0);o.gunAralik=yv((b.h-b.l)/son*100)}
  {let H=-1,D=Infinity;for(let i=L-19;i<=L;i++){H=Math.max(H,bars[i].h??c[i]);D=Math.min(D,bars[i].l??c[i])}o.aralik20=yv((H/D-1)*100)}
  if(bars[L].v!=null){const v=bars.map(x=>x.v||0),t=(a,z,f)=>{let s=0;for(let i=a;i<=z;i++)s+=f(i);return s},h60=t(L-59,L,i=>v[i])/60,h20=t(L-19,L,i=>v[i])/20;if(h60>0){o.hacimTrend=yv(h20/h60,2);const s=Math.sqrt(t(L-59,L,i=>(v[i]-h60)**2)/59);o.hacimZ=s>0?yv((v[L]-h60)/s):null}
    if(h20>0)o.vwapUzak=yv(pct(son,t(L-19,L,i=>v[i]*((bars[i].h??c[i])+(bars[i].l??c[i])+c[i])/3)/(h20*20)));
    const u=t(L-49,L,i=>c[i]>c[i-1]?v[i]:0),d=t(L-49,L,i=>c[i]<c[i-1]?v[i]:0);o.yukHacim=d>0?yv(u/d,2):null;let a=0,n=0;for(let i=L-59;i<=L;i++){const m=v[i]*c[i]/1e8;if(m>0){a+=Math.abs(c[i]/c[i-1]-1)*100/m;n++}}o.amihud=n>=30?+(a/n).toPrecision(3):null}
  const R=[];for(let i=Math.max(1,L-251);i<=L;i++)R.push(c[i]/c[i-1]-1);const sd=A=>{const m=A.reduce((a,x)=>a+x,0)/A.length;return Math.sqrt(A.reduce((a,x)=>a+(x-m)**2,0)/(A.length-1))},Y=Math.sqrt(252);
  const o20=sd(R.slice(-20))*Y*100;o.oyn20=yv(o20);o.minGun=yv(Math.min(...R.slice(-21))*100);
  if(R.length>=200){const m=R.reduce((a,x)=>a+x,0)/R.length,s=sd(R),as=Math.sqrt(R.reduce((a,x)=>a+Math.min(x,0)**2,0)/R.length);o.oyn1y=yv(s*Y*100);o.oynOran=s>0?yv(o20/(s*Y*100),2):null;o.asagiOyn=yv(as*Y*100);
    // Sürüm 214: risksiz faiz düşülür (önceden düşülmüyordu; faizin yüksek olduğu dönemde faizin gerisinde kalan hisse de artı görünüyordu)
    let fz=0,fn=0;for(let i=L;i>L-R.length&&i>=0;i-=21){fz+=MAKRO.faiz(bars[i].t);fn++}const rg=Math.pow(1+fz/fn/100,1/252)-1,ax=Math.sqrt(R.reduce((a,x)=>a+Math.min(x-rg,0)**2,0)/R.length);
    o.sharpe1y=s>0?yv((m-rg)/s*Y,2):null;o.sortino1y=ax>0?yv((m-rg)/ax*Y,2):null;
    let t=0,dd=0;for(let i=Math.max(0,L-252);i<=L;i++){t=Math.max(t,c[i]);dd=Math.min(dd,c[i]/t-1)}o.calmar1y=dd<0&&o.yil1!=null?yv(o.yil1/(-dd*100),2):null;
    const S=[...R].sort((a,x)=>a-x),q=Math.floor(S.length*0.05);o.var95=yv(S[q]*100,2);o.cvar95=yv(S.slice(0,q+1).reduce((a,x)=>a+x,0)/(q+1)*100,2);
    if(s>0){o.carpiklik=yv(R.reduce((a,x)=>a+((x-m)/s)**3,0)/R.length,2);o.basiklik=yv(R.reduce((a,x)=>a+((x-m)/s)**4,0)/R.length-3)}}
  return Object.assign(o,ekEndeks(bars))}
function uzunTaban(c,L=c.length-1){const al=n=>L>=n?c[L-n]:null,k=v=>v==null?null:+v.toPrecision(6);let z3=null,d3=null,za=0,dd=null;
  for(let i=0;i<=L;i++)if(c[i]>za)za=c[i];if(L>=756){z3=0;d3=Infinity;for(let i=L-755;i<=L;i++){if(c[i]>z3)z3=c[i];if(c[i]<d3)d3=c[i]}}
  if(L>=1260){let t=0;dd=0;for(let i=L-1260;i<=L;i++){if(c[i]>t)t=c[i];const x=c[i]/t-1;if(x<dd)dd=x}}
  return [k(al(504)),k(al(756)),k(al(1260)),k(z3),k(d3),k(za),dd==null?null:Math.round(dd*1e3)/10,Math.round(L/25.2)/10]}
function uzunHesap(T,f){if(!T||!(f>0))return {};const y=v=>v>0?Math.round((f/v-1)*1e3)/10:null,z=v=>v>0?Math.min(0,y(v)):null;return {yil2:y(T[0]),yil3:y(T[1]),yil5:y(T[2]),zirve3y:z(T[3]),dip3y:T[4]>0?Math.max(0,y(T[4])):null,zirveTum:z(T[5]),dd5y:T[6],borsaYil:T[7]}}
var ENDEKS_C=new WeakMap();
function ekEndeks(bars){const X=MAKRO.xu,o={},L=bars.length-1;if(!X||L<120)return o;let m=ENDEKS_C.get(X);if(!m){m=new Map(X.t.map((t,i)=>[Math.floor((t+3*36e5)/864e5),X.c[i]]));ENDEKS_C.set(X,m)}
  const yv=(v,k=1)=>v==null||!isFinite(v)?null:Math.round(v*10**k)/10**k,n0=Math.max(0,L-252),x=[];for(let i=n0;i<=L;i++){let g=Math.floor((bars[i].t+3*36e5)/864e5),v=null;for(let k=0;k<5&&v==null;k++)v=m.get(g-k)??null;x.push(v)}const N=x.length-1,c=i=>bars[n0+i].c;
  for(const [k,n] of [["rg1a",21],["rg3a",63],["rg6a",126],["rg12a",252]]){const i=n==252&&N>=250?0:N-n;if(i>=0&&x[N]&&x[i])o[k]=yv(((c(N)/c(i))/(x[N]/x[i])-1)*100)}
  if(N>=200){let mx=0;for(let i=0;i<=N;i++)if(x[i])mx=Math.max(mx,c(i)/x[i]);if(mx>0&&x[N])o.rgZirve=yv((c(N)/x[N]/mx-1)*100)}
  const A=[],B=[];for(let i=1;i<=N;i++)if(x[i]&&x[i-1]){A.push(c(i)/c(i-1)-1);B.push(x[i]/x[i-1]-1)}if(A.length<100)return o;
  const es=(A,B)=>{const n=A.length,ma=A.reduce((a,v)=>a+v,0)/n,mb=B.reduce((a,v)=>a+v,0)/n;let ab=0,aa=0,bb=0;for(let i=0;i<n;i++){ab+=(A[i]-ma)*(B[i]-mb);aa+=(A[i]-ma)**2;bb+=(B[i]-mb)**2}return {n,ma,mb,ab,aa,bb}},e=es(A,B);
  if(e.aa>0&&e.bb>0){const bt=e.ab/e.bb;o.korel1y=yv(e.ab/Math.sqrt(e.aa*e.bb),2);o.alfa1y=yv((e.ma-bt*e.mb)*252*100);o.ozgulOyn=yv(Math.sqrt(Math.max(0,e.aa-bt*e.ab)/(e.n-2))*Math.sqrt(252)*100);
    const i=B.map((v,j)=>v<0?j:-1).filter(j=>j>=0);if(i.length>=30){const d=es(i.map(j=>A[j]),i.map(j=>B[j]));if(d.bb>0)o.asagiBeta=yv(d.ab/d.bb,2)}}
  return o}
function ekListe(L){const V=[];for(const d of L){d.hacimPd=d.islemHacmi!=null&&d.pd>0?Math.round(d.islemHacmi/d.pd*1e4)/100:null;d.gucSira=null;const a=[d.uc,d.uc,d.alti,d.ay9,d.yil1].filter(v=>v!=null&&isFinite(v));if(a.length>=3)V.push([d,a.reduce((p,x)=>p+x,0)/a.length])}
  V.sort((a,b)=>a[1]-b[1]);V.forEach(([d],i)=>d.gucSira=V.length>1?Math.round(1+i/(V.length-1)*98):50);return L}
function oranEk(h,ek){const {A,Q,bs,bs1,T,dv,yz,ab,ok,raw,t,taze,net,satis,brut,ebit,cfo,fcf,varlik,nakit,finBorc,yuk,ozk,seref,donen,isSer,yat,mdv,faiz,tem,yoyB}=h;
  const gun=864e5,mutYil=(k)=>{const a=A(k);if(a.length<2)return null;const x=Math.abs(a.at(-1)[1]),y=Math.abs(a.at(-2)[1]);return y>0?(x/y-1)*100:null},yil=k=>{const a=A(k);if(a.length<2)return null;const x=a.at(-1)[1],y=a.at(-2)[1];return y>0?(x-y)/y*100:null};
  const cey=(k,g)=>{const q=Q(k);if(q.length<g+1||!taze(q.at(-1)))return null;const a=q.at(-1),b=q.at(-1-g),f=(Date.parse(a[0])-Date.parse(b[0]))/gun;return b[1]>0&&Math.abs(f-g*91.3)<50?(a[1]/(b[1]*ceyK(raw,b[0],a[0]))-1)*100:null};
  const tg=k=>{const q=Q(k),n=q.length-1;if(n<7||!taze(q[n]))return null;const a=son12T(raw,q,n),b=son12T(raw,q,n-4);return a!=null&&b>0?(a/(b*ceyK(raw,q[n-4][0],q[n][0]))-1)*100:null};
  const mc=k=>{const q=Q(k).at(-1),s=Q("TotalRevenue").at(-1);return q&&s&&q[0]==s[0]&&s[1]>0&&taze(q)?q[1]/s[1]*100:null};
  const st=tg("TotalRevenue"),sb=yoyB("Inventory"),alb=yoyB("AccountsReceivable"),dag=net>0&&ok(tem)?Math.min(1,tem/net):0,geri=ab(T("Buyback"));
  const payD=()=>{const s=[...A("OrdinarySharesNumber"),...Q("OrdinarySharesNumber")].filter(x=>x[1]>0).sort((a,b)=>a[0]<b[0]?-1:1),x=s.at(-1);if(!x)return null;const y=s.filter(z=>Math.abs(Date.parse(z[0])-Date.parse(x[0])+365*gun)<50*gun).at(-1);if(!y)return null;const v=(x[1]*payCarpan(raw._s,x[0],t)/(y[1]*payCarpan(raw._s,y[0],t))-1)*100;return Math.abs(v)<400?v:null};
  if(ek)Object.assign(ek,{brutT:brut,maddiT:ok(ozk)?ozk-(seref||0):null,ncavT:ok(donen)&&ok(yuk)?donen-yuk:null,dagitT:ok(tem)||ok(geri)?(tem||0)+(geri||0):null,ort5T:(()=>{const a=A("NetIncome").slice(-5);return a.length>=4?a.reduce((p,x)=>p+x[1],0)/a.length:null})()});
  // Sürüm 211: dipnot kalemleri (yalnız BIST sanayi tablosu); oran, pozisyonun kendi tarihindeki özkaynakla hesaplanır
  const dvz=()=>{if(raw?.grup!="XI_29")return {};const x=Q("FxNet").filter(z=>z[1]).at(-1),al=(k,d)=>Q(k).find(z=>z[0]==d)?.[1],D=Q("DomSales").filter(z=>z[1]||al("ExpSales",z[0])).at(-1),r={};
    if(x&&taze(x)){const z=al("StockholdersEquity",x[0]),v=al("TotalAssets",x[0]);r.dovizPozOzk=dovizOran(x[1],z,v);r.dovizPozHedge=dovizOran(al("FxNetHedge",x[0])||x[1],z,v)}
    if(D&&taze(D))r.disSatisPay=disPay(D[1],al("ExpSales",D[0]));return r};
  return {...dvz(),brutVarlik:yz(dv(brut,varlik)),netMarjC:mc("NetIncome"),faalMarjC:mc("EBIT"),brutMarjC:mc("GrossProfit"),surdBuyume:ok(net)&&ozk>0?net/ozk*(1-dag)*100:null,
    satisTtm:st,karTtm:tg("NetIncome"),faalTtm:tg("EBIT"),ceyrekFaal:cey("EBIT",4),ceyrekBrut:cey("GrossProfit",4),satisQoq:cey("TotalRevenue",1),karQoq:cey("NetIncome",1),
    cfoBuyume:yil("OperatingCashFlow"),fcfBuyume:yil("FreeCashFlow"),capexBuyume:mutYil("Capex"),payDeg1:payD(),
    cfoMarj:yz(dv(cfo,satis)),cfoVarlik:yz(dv(cfo,varlik)),croic:yz(dv(fcf,yat>0?yat:null)),borcFcf:fcf>0?dv(finBorc,fcf):null,cfoBorc:finBorc>0?yz(dv(cfo,finBorc)):null,nakitKvBorc:bs("CurrentDebt")>0?dv(nakit,bs("CurrentDebt")):null,uvBorcOzk:ozk>0?dv(bs("LongTermFinDebt"),ozk):null,
    faizSatis:satis>0?yz(dv(faiz,satis)):null,nakitVarlik:yz(dv(nakit,varlik)),mdvVarlik:yz(dv(mdv,varlik)),serefVarlik:yz(dv(seref,varlik)),stokBuyume:sb,alacakBuyume:alb,stokSatisFark:ok(sb)&&ok(st)?sb-st:null,alacakSatisFark:ok(alb)&&ok(st)?alb-st:null,
    netIsletVarlik:ok(varlik)&&ok(yuk)?yz(dv(varlik-(nakit||0)-(yuk-(finBorc||0)),varlik)):null,grover:ok(isSer)&&ok(ebit)&&ok(net)&&varlik>0?1.65*isSer/varlik+3.404*ebit/varlik-0.016*net/varlik+0.057:null}}
function oranEkPd(x,P,fd){const ok=v=>v!=null&&isFinite(v),b=(a,p)=>ok(a)&&p>0?a/p:null;if(!ok(P))return {};
  return {pdCfo:b(P,x.cfoT),cfoVerim:ok(x.cfoT)?x.cfoT/P*100:null,fdFcf:b(fd,x.fcfT),fdBrut:b(fd,x.brutT),maddiPddd:b(P,x.maddiT),ncavPd:ok(x.ncavT)?x.ncavT/P*100:null,fk5:b(P,x.ort5T),dagitVerim:ok(x.dagitT)?x.dagitT/P*100:null,fcfKiraVerim:ok(x.fcfT)&&ok(x.kiraT)?(x.fcfT-x.kiraT)/P*100:null}}
const lynchOran=o=>o.fk>0&&o.karCagr3!=null?(o.karCagr3+(o.temettu||0))/o.fk:null;
function trendEk(raw,t,{Q,A,taze,seri,cagr,reel}){const o={},gun=864e5,yv=(v,k=1)=>v==null||!isFinite(v)?null:Math.round(v*10**k)/10**k,yt=a=>a.length&&t-Date.parse(a.at(-1)[0])<500*gun;
  const S=A("TotalRevenue"),sm=new Map(S.map(x=>[x[0],x[1]])),mj=k=>{const a=A(k);if(!yt(a))return null;const m=a.slice(-5).map(x=>sm.get(x[0])>0?x[1]/sm.get(x[0])*100:null).filter(v=>v!=null);return m.length>=4?m:null};
  const n=mj("NetIncome"),f=mj("EBIT"),or=a=>a.reduce((p,x)=>p+x,0)/a.length;if(n){const m=or(n);o.netMarjOrt5=yv(m);o.netMarjStd5=yv(Math.sqrt(n.reduce((p,x)=>p+(x-m)**2,0)/(n.length-1)))}if(f)o.faalMarjOrt5=yv(or(f));
  if(yt(S)&&S.length>=6){let k=0;for(let i=S.length-5;i<S.length;i++)if(S[i][1]>S[i-1][1]*reel(S[i-1][0],S[i][0]))k++;o.satisArtisYil=k}
  for(const [k,it] of [["fcfPozYil","FreeCashFlow"],["cfoPozYil","OperatingCashFlow"]]){const a=A(it);if(yt(a)&&a.length>=5)o[k]=a.slice(-5).filter(x=>x[1]>0).length}
  const q=Q("NetIncome");if(taze(q)&&q.length>=8)o.zararCeyrek=q.slice(-8).filter(x=>x[1]<0).length;
  for(const [k,it] of [["karRekor","NetIncome"],["satisRekor","TotalRevenue"]]){const a=Q(it);if(!taze(a)||a.length<12)continue;const s=a.at(-1);o[k]=s[1]>0&&a.slice(-12,-1).every(x=>x[1]*reel(x[0],s[0])<s[1])?1:0}
  const yoy=(a,i)=>{const p=a[i-4];if(!p||Math.abs(Date.parse(a[i][0])-Date.parse(p[0])-365*gun)>45*gun)return null;return p[1]>0?(a[i][1]/(p[1]*ceyK(raw,p[0],a[i][0]))-1)*100:null};
  for(const [k,it] of [["satisIvme","TotalRevenue"],["karIvme","NetIncome"]]){const a=Q(it),i=a.length-1;if(!taze(a)||i<5)continue;const x=yoy(a,i),y=yoy(a,i-1);if(x!=null&&y!=null)o[k]=yv(x-y)}
  o.faalArtisSeri=seri("EBIT");if(taze(q)&&q.length>=12){const a=q.slice(-12).map(x=>x[1]*reel(x[0],q.at(-1)[0])),m=or(a);if(m>0)o.karOynak=yv(Math.sqrt(a.reduce((p,x)=>p+(x-m)**2,0)/11)/m,2)}
  {const s=A("OrdinarySharesNumber").filter(x=>x[1]>0),x=s.at(-1),y=x&&s.find(z=>+z[0].slice(0,4)==+x[0].slice(0,4)-5);if(y&&t-Date.parse(x[0])<500*gun){const v=(x[1]*payCarpan(raw._s,x[0],t)/(y[1]*payCarpan(raw._s,y[0],t))-1)*100;if(Math.abs(v)<2000)o.payDeg5=yv(v)}}
  o.fcfCagr5=cagr("FreeCashFlow");o.ozkCagr5=cagr("StockholdersEquity");return o}
function ksKrHafta(H,bugunG){const bg=bugunG??Math.floor(Date.now()/864e5);let n=H.t.length;while(n>0&&H.t[n-1]+6>=bg)n--;return n}
const arF=(v,f=1,y)=>v==null||!isFinite(v)?"–":`${y&&v>0?"+":""}${v.toLocaleString("tr-TR",{minimumFractionDigits:f,maximumFractionDigits:f})}`;
const BANKA_M={
  krediMevduat:{ad:"Kredi / mevduat %",f:0,a:"Kredilerin toplanan mevduata (katılım bankalarında toplanan fonlara) oranı. %100'ün üstü bankanın krediyi mevduat dışı, daha pahalı kaynaklarla (tahvil, yurt dışı kredi) fonladığını gösterir; çok düşükse bilanço krediye yeterince dönmüyordur. Türk bankalarında %80-110 olağandır."},
  netFaizMarji:{ad:"Net faiz marjı %",f:2,a:"Son 12 ayın net faiz (katılımda net kâr payı) geliri / ortalama toplam aktif. Bankanın temel kazancının ne kadar güçlü olduğunu gösterir; yükselmesi faiz ortamından iyi yararlandığını gösterir."},
  komisyonPay:{ad:"Komisyon gelirinin payı %",f:0,a:"Net ücret ve komisyon gelirinin, net faiz + net komisyon gelirine oranı. Yüksek pay, faiz dalgalanmalarına karşı daha istikrarlı gelir demektir."},
  riskMaliyeti:{ad:"Risk maliyeti %",f:2,a:"Son 12 ayda ayrılan kredi değer düşüş karşılığı / krediler. Kredilerin ne kadarının batık riskine karşı gidere yazıldığı; yükselmesi aktif kalitesinin bozulduğuna işaret eder. %1-2 olağan, %3 üstü yüksek."},
  maliyetGelir:{ad:"Gider / gelir %",f:0,a:"Faaliyet giderleri / (net faiz + net komisyon geliri). Bankanın verimliliği: düşükse her 100 TL gelirin daha azı giderlere gider. %40'ın altı iyi kabul edilir."},
  ozkKredi:{ad:"Özkaynak / krediler %",f:0,a:"Özkaynakların kredilere oranı. Sermaye tamponunun kaba ölçüsü (resmi sermaye yeterlilik oranı değildir); yüksekse olası kredi kayıplarına karşı daha güçlü."},
  krediBuyume:{ad:"Kredi büyümesi % (yıllık)",f:0,renk:1,a:"Kredilerin bir yıl önceki bilançoya göre artışı. Enflasyonun üstündeyse banka reel olarak büyüyor."},
  mevduatBuyume:{ad:"Mevduat büyümesi % (yıllık)",f:0,renk:1,a:"Mevduatın (katılımda toplanan fonların) bir yıl önceye göre artışı. Ucuz ve istikrarlı fon kaynağının büyümesini gösterir."},
  bilesikOran:{ad:"Bileşik oran % (sigorta)",f:0,a:"Son 12 ay (gerçekleşen hasarlar + faaliyet giderleri) / kazanılmış primler. %100'ün altı sigortacının poliçelerden teknik kâr ettiğini, üstü yatırım gelirine muhtaç olduğunu gösterir. Sadece sigorta şirketleri."},
  hasarPrim:{ad:"Hasar / prim % (sigorta)",f:0,a:"Son 12 ay gerçekleşen hasarlar / kazanılmış primler (reasürör payı düşülmüş). Düşükse fiyatlama ve risk seçimi iyi demektir."},
  primBuyume:{ad:"Prim büyümesi % (sigorta, yıllık)",f:0,renk:1,a:"Son 12 ay kazanılmış primlerin bir önceki 12 aya göre artışı."}};
function bankaPit(raw,t){const o={};if(!raw||!raw.q)return o;const gun=864e5;
  const Q=k=>(raw.q[k]||[]).filter(x=>bilAcik(raw,x[0],70,t));const taze=x=>x&&t-Date.parse(x[0])<550*gun;
  const son=k=>{const x=Q(k).at(-1);return taze(x)?x:null},once=(k,d)=>{const h=Date.parse(d)-365*gun;return Q(k).find(z=>Math.abs(Date.parse(z[0])-h)<45*gun)};
  const ttm=(k,ofs=0)=>{const q=Q(k),n=q.length-1-ofs;if(n<3||!taze(q[q.length-1]))return null;if(Date.parse(q[n][0])-Date.parse(q[n-3][0])>300*gun)return null;return q[n][1]+q[n-1][1]+q[n-2][1]+q[n-3][1]};
  const yz=(a,b)=>a!=null&&b?a/b*100:null,r=v=>v!=null&&isFinite(v)?Math.round(v*100)/100:null;
  const L=son("Loans"),D=son("Deposits"),E=son("StockholdersEquity");
  if(L&&L[1]>0){o.krediMevduat=D&&D[0]==L[0]?yz(L[1],D[1]):null;o.ozkKredi=E&&E[0]==L[0]?yz(E[1],L[1]):null;const g=once("Loans",L[0]);o.krediBuyume=g&&g[1]>0?(L[1]/g[1]-1)*100:null;
    const nii=ttm("NetInterestIncome"),fee=ttm("NetFeeIncome"),llp=ttm("LoanLossProv"),opx=ttm("OtherOpex"),TA=son("TotalAssets"),ta0=TA&&once("TotalAssets",TA[0]);
    o.netFaizMarji=nii!=null&&TA?nii/((TA[1]+(ta0?ta0[1]:TA[1]))/2)*100:null;o.komisyonPay=nii!=null&&fee!=null&&nii+fee>0?fee/(nii+fee)*100:null;
    o.riskMaliyeti=llp!=null?Math.abs(llp)/L[1]*100:null;o.maliyetGelir=opx!=null&&nii!=null&&fee!=null&&nii+fee>0?Math.abs(opx)/(nii+fee)*100:null}
  if(D&&D[1]>0){const g=once("Deposits",D[0]);o.mevduatBuyume=g&&g[1]>0?(D[1]/g[1]-1)*100:null}
  const P=ttm("EarnedPremiums");if(P>0){const C=ttm("Claims"),X=ttm("InsOpex"),P0=ttm("EarnedPremiums",4);o.hasarPrim=C!=null?Math.abs(C)/P*100:null;o.bilesikOran=C!=null&&X!=null?(Math.abs(C)+Math.abs(X))/P*100:null;o.primBuyume=P0>0?(P/P0-1)*100:null}
  for(const k in BANKA_M)o[k]=r(o[k]);return o}
const abRaw=(raw,s)=>{const r={...raw,_s:"$"+s};for(const t of ["a","q"])if(r[t]?.LongTermDebt&&!r[t].LongTermFinDebt)r[t]={...r[t],LongTermFinDebt:r[t].LongTermDebt};return r};
const abAyUydur=raw=>{const C={},g=d=>C[d]??=(()=>{const t=Date.parse(d),x=new Date(t),a=Date.UTC(x.getUTCFullYear(),x.getUTCMonth()+1,0),b=Date.UTC(x.getUTCFullYear(),x.getUTCMonth(),0);return new Date(t-b<=12*864e5?b:a).toISOString().slice(0,10)})(),K=o=>Object.fromEntries(Object.entries(o||{}).map(([k,L])=>[k,L.map(x=>[g(x[0]),x[1]])]));
  return {...raw,a:K(raw.a),q:K(raw.q),f:Object.fromEntries(Object.entries(raw.f||{}).map(([d,v])=>[g(d),v]))}};
const AB_IKINCI=new Set(["GOOG","FOX","NWS","UA","DISCK","LBTYK","LMCK","BATRK"]);
const KC_BORSA=new Set(["BNB","LEO","OKB","CRO","BGB","GT","KCS","WBT","HTX","BTSE","NEXO","FTT","HT"]),KC_MEME=new Set(["DOGE","SHIB","PEPE","TRUMP","SPX","PENGU","APEPE","BONK","WIF","FLOKI","LUNC","BOME","TURBO","NEIRO","PNUT","MEME","1000SATS","PEOPLE","DOGS","ACT"]);
const KC_GRUP={l1:"Ana zincirler",l2:"Katman 2",defi:"Merkeziyetsiz finans",ai:"Yapay zekâ",meme:"Memecoin",borsa:"Borsa tokenleri",gizli:"Gizlilik",altyapi:"Altyapı",rwa:"Gerçek varlıklar",diger:"Diğer"};
const KC_F_O=new WeakMap();
function kcFOlc(H,j,haric){const hr=haric||{meme:1,borsa:1},an=j+"|"+(hr.meme?1:0)+(hr.borsa?1:0);let M=KC_F_O.get(H);if(!M)KC_F_O.set(H,M=new Map());if(M.has(an))return M.get(an);
  const px=(x,q)=>{const k=q-x.i;return k>=0&&k<x.c.length?x.c[k]:null},ort=(x,w)=>{let t=0;for(let q=j-w+1;q<=j;q++){const p=px(x,q);if(!p)return null;t+=p}return t/w},get=(x,w)=>{const a=px(x,j-w),b=px(x,j);return a&&b?(b/a-1)*100:null},hac=(x,w)=>{let t=0;for(let q=j-w+1;q<=j;q++)t+=x.v[q-x.i]||0;return t/w};
  const B=H.h.BTC,b12=B?get(B,12):null,bo=B?ort(B,30):null,piyasa=bo?(px(B,j)/bo-1)*100:null;let L=[];
  for(const s in H.h){if(hr.meme&&KC_MEME.has(s)||hr.borsa&&KC_BORSA.has(s))continue;const x=H.h[s];if(px(x,j)&&px(x,j-26)){const h=hac(x,12);if(h>0)L.push({s,x,h})}}
  L=L.sort((a,b)=>b.h-a.h||(a.s<b.s?-1:1)).slice(0,100).map(({s,x,h},i)=>{const p=px(x,j),r=[];for(let q=j-11;q<=j;q++){const a=px(x,q-1),b=px(x,q);if(a&&b)r.push(Math.log(b/a))}
    const m=r.reduce((a,b)=>a+b,0)/r.length,a10=ort(x,10),a30=ort(x,30),g12=get(x,12);let z=0;for(let q=Math.max(x.i,j-51);q<=j;q++)z=Math.max(z,px(x,q)||0);
    return {s,fiyat:p,sira:i+1,oyn:r.length==12?Math.sqrt(r.reduce((a,b)=>a+(b-m)**2,0)/11*52)*100:null,s10:a10?(p/a10-1)*100:null,s30:a30?(p/a30-1)*100:null,zirve:(p/z-1)*100,g4:get(x,4),g12,g26:get(x,26),btc12:g12!=null&&b12!=null?g12-b12:null,hacimT:hac(x,4)/h,piyasa}});
  M.set(an,L);return L}
const KC_T_K=new Set("oyn o4 o26 o52 aOyn hMn ami hBg beta kor hRsi ulc hacimT".split(" ")),KC_LISTE=new Set(["guc","gFark","pYay","pBtc12","pBtcZ","pBtcO","pAlt"]),KC_TEMEL=new Set("sira oyn s10 s30 zirve g4 g12 g26 btc12 hacimT piyasa".split(" "));
const KC_HO=new WeakMap();
function kcHaftaOlc(H,x,j){let C=KC_HO.get(x);if(!C)KC_HO.set(x,C=new Map());if(C.has(j))return C.get(j);const o={},k=j-x.i,c=x.c,v=x.v,p=c[k],B=H.h.BTC,bk=B?j-B.i:-1;C.set(j,o);if(!(p>0)||k<0)return o;
  const g=(w,s=0)=>k-w>=0&&c[k-w]>0&&c[k-s]>0?(c[k-s]/c[k-w]-1)*100:null,bg=w=>B&&bk>=w?(B.c[bk]/B.c[bk-w]-1)*100:null,so=(w,s=0)=>{const e=k-s;if(e+1<w)return null;let t=0;for(let q=e-w+1;q<=e;q++)t+=c[q];return t/w},uz=a=>a?(p/a-1)*100:null,fark=(a,b)=>a!=null&&b!=null?a-b:null;
  const top=(w,f)=>{const s=Math.max(0,k-w+1);let y=c[s],i=s;for(let q=s;q<=k;q++)if(f(c[q],y)){y=c[q];i=q}return [y,i]},buy=(a,b)=>a>=b,kuc=(a,b)=>a<=b,R=w=>{if(k<w)return null;const r=[];for(let q=k-w+1;q<=k;q++)r.push(Math.log(c[q]/c[q-1]));return r},ort=a=>a.reduce((s,y)=>s+y,0)/a.length,sd=a=>{const m=ort(a);return Math.sqrt(a.reduce((s,y)=>s+(y-m)**2,0)/(a.length-1))},Y=Math.sqrt(52);
  for(const w of [1,2,8,39,52,104,156])o["g"+w]=g(w);const g26=g(26);o.m12=g(12,1);o.m26=g(26,4);o.m52=g(52,4);
  for(const w of [4,20,50,100,200])o["s"+w]=uz(so(w));const a10=so(10),a30=so(30);o.s10_30=a10&&a30?(a10/a30-1)*100:null;const e10=so(10,4),e30=so(30,4);o.e10=a10&&e10?(a10/e10-1)*100:null;o.e30=a30&&e30?(a30/e30-1)*100:null;o.ustO=k>=49?[4,10,20,30,50].filter(w=>p>so(w)).length:null;
  const dd=w=>{let t=0,m=0,s2=0,n=0;for(let q=Math.max(0,k-w+1);q<=k;q++){t=Math.max(t,c[q]);const y=(c[q]/t-1)*100;m=Math.min(m,y);s2+=y*y;n++}return [m,Math.sqrt(s2/n)]};
  if(k>=12){o.z13=uz(top(13,buy)[0]);o.d13=uz(top(13,kuc)[0])}if(k>=25){o.z26=uz(top(26,buy)[0]);o.d26=uz(top(26,kuc)[0]);[o.dd26,o.ulc]=dd(26)}o.zTum=uz(top(k+1,buy)[0]);
  if(k>=51){const [z,zi]=top(52,buy),[d,di]=top(52,kuc);o.d52=uz(d);o.konum=z>d?(p-d)/(z-d)*100:null;o.zHafta=k-zi;o.dHafta=k-di;o.dd52=dd(52)[0]}
  const r4=R(4),r12=R(12),r26=R(26),r52=R(52);if(r4)o.o4=sd(r4)*Y*100;const asagi=r=>Math.sqrt(r.reduce((s,y)=>s+Math.min(0,y)**2,0)/r.length)*Y;let sq=0;while(k-sq-1>=0&&sq<30){const y=c[k-sq]>c[k-sq-1]?1:c[k-sq]<c[k-sq-1]?-1:0;if(!y||sq&&y!=Math.sign(o.seri))break;o.seri=(o.seri||0)+y;sq++}o.seri??=0;
  if(r26){const s=sd(r26);o.o26=s*Y*100;o.aOyn=asagi(r26)*100;o.sh26=s>0?ort(r26)*52/(s*Y):null;o.mRisk=o.o26>0&&g26!=null?g26/o.o26:null;o.artiH=r26.filter(y=>y>0).length/26*100;o.enIyi=(Math.exp(Math.max(...r26))-1)*100;o.enKotu=(Math.exp(Math.min(...r26))-1)*100;
    const n=27,xo=13;let yo=0,xy=0,xx=0,yy=0;for(let q=0;q<n;q++)yo+=Math.log(c[k-26+q])/n;for(let q=0;q<n;q++){const y=Math.log(c[k-26+q])-yo;xy+=(q-xo)*y;xx+=(q-xo)**2;yy+=y*y}const b=xy/xx,r2=yy>0?xy*xy/(xx*yy):0;o.tUyum=r2*100;o.tKal=Math.max(-100,Math.min(1e3,(Math.exp(b*52)-1)*100))*r2}
  if(r52){const s=sd(r52),a=asagi(r52),m=ort(r52);o.o52=s*Y*100;o.sh52=s>0?m*52/(s*Y):null;o.so52=a>0?m*52/a:null;o.ca52=o.dd52<0?o.g52/-o.dd52:null;o.var5=(Math.exp([...r52].sort((x,y)=>x-y)[2])-1)*100;o.carp=s>0?r52.reduce((t,y)=>t+((y-m)/s)**3,0)/52:null;if(r12)o.oOran=s>0?sd(r12)/s:null;
    if(B&&bk>=52&&x!==B){const rb=[];for(let q=bk-51;q<=bk;q++)rb.push(Math.log(B.c[q]/B.c[q-1]));const mb=ort(rb);let cv=0,vb=0;for(let q=0;q<52;q++){cv+=(r52[q]-m)*(rb[q]-mb);vb+=(rb[q]-mb)**2}if(vb>0){o.beta=cv/vb;o.kor=s>0?cv/51/(s*Math.sqrt(vb/51)):null;o.alfa=(m-o.beta*mb)*5200;o.ozO=Math.sqrt(Math.max(0,s*s*(1-(o.kor||0)**2)))*Y*100}let z=0;for(let q=0;q<52;q++)z=Math.max(z,c[k-q]/B.c[bk-q]);o.bZir=(p/B.c[bk]/z-1)*100}}
  o.b4=fark(g(4),bg(4));o.b26=fark(g26,bg(26));o.b52=fark(o.g52,bg(52));o.yas=k+1;
  const h=w=>{if(k+1<w)return null;let t=0;for(let q=k-w+1;q<=k;q++)t+=v[q]||0;return t/w},h12=h(12),h52=h(52);o.hMn=h12;o.h1=h12>0?(v[k]||0)/h12:null;o.h52=h52>0?h12/h52:null;if(k>=25){const V=v.slice(k-25,k+1).map(y=>y||0),s=sd(V);o.hZ=s>0?((v[k]||0)-ort(V))/s:null}
  if(k>=12){let t=0,n=0;for(let q=k-11;q<=k;q++)if(v[q]>0){t+=Math.abs(c[q]/c[q-1]-1)*100/v[q];n++}o.ami=n?t/n:null}
  const rsi=n=>{const s=Math.max(1,k-n*8);if(k-s+1<n*2)return null;let u=0,w=0;for(let q=s;q<=k;q++){const f=c[q]/c[q-1]-1,a=q-s;if(a<n){u+=Math.max(0,f)/n;w+=Math.max(0,-f)/n}else{u=(u*(n-1)+Math.max(0,f))/n;w=(w*(n-1)+Math.max(0,-f))/n}}return w?100-100/(1+u/w):u?100:50};o.hRsi=rsi(14);o.hRsi6=rsi(6);
  if(k>=51){let a=c[k-51],b=a,s=0;for(let q=k-51;q<=k;q++){a+=(c[q]-a)*2/13;b+=(c[q]-b)*2/27;s+=((a-b)-s)*2/10}o.hMacd=((a-b)-s)/p*100}
  if(k>=19){const D=c.slice(k-19,k+1),m=ort(D),s=Math.sqrt(D.reduce((t,y)=>t+(y-m)**2,0)/20);o.hBb=s>0?(p-m+2*s)/(4*s)*100:50;o.hBg=s*4/m*100}o.hRoc=g(10);return o}
function kcFKural(H,j,K,P,haric){const L=kcFOlc(H,j,haric),S=[...feOlculer(K,P,KC_F_M)].filter(k=>!KC_TEMEL.has(k)),gun=S.filter(k=>KC_F_M[k]?.[4]);
  if(S.some(k=>!KC_F_M[k]?.[4])&&!L._ek){L._ek=1;const G=KCV.an?.grup||{},B=H.h.BTC;for(const d of L){Object.assign(d,kcHaftaOlc(H,H.h[d.s],j));d.gFark=null;d.guc=null}
    const A=L.map(d=>[d,[d.g12,d.g12,d.g26,d.g52].filter(v=>v!=null)]).filter(x=>x[1].length>2).map(([d,a])=>[d,a.reduce((s,y)=>s+y,0)/a.length]).sort((a,b)=>a[1]-b[1]);A.forEach(([d],i)=>d.guc=A.length>1?Math.round(1+i/(A.length-1)*98):50);
    const M={};for(const d of L)if(G[d.s]&&d.g12!=null)(M[G[d.s]]??=[]).push(d.g12);for(const d of L){const a=M[G[d.s]];if(a?.length>2&&d.g12!=null)d.gFark=d.g12-medyan(a)}
    const u=L.filter(d=>d.s30!=null),a=L.filter(d=>d.s!="BTC"&&d.btc12!=null).map(d=>d.btc12),b=B?kcHaftaOlc(H,B,j):{},bk=B?j-B.i:0,q=w=>B&&bk>=w?(B.c[bk]/B.c[bk-w]-1)*100:null,z=B?Math.max(...B.c.slice(Math.max(0,bk-51),bk+1)):0,r=[];if(B&&bk>=12)for(let t=bk-11;t<=bk;t++)r.push(Math.log(B.c[t]/B.c[t-1]));const mr=r.reduce((s,y)=>s+y,0)/12;
    for(const d of L){d.pYay=u.length?u.filter(y=>y.s30>0).length/u.length*100:null;d.pBtc12=q(12);d.pBtcZ=z?(B.c[bk]/z-1)*100:null;d.pBtcO=r.length?Math.sqrt(r.reduce((s,y)=>s+(y-mr)**2,0)/11*52)*100:null;d.pAlt=a.length?medyan(a):null}}
  if(gun.length){const T=KCV.gunluk,son=T?.V&&j==ksKrHafta(H)-1;for(const d of L){const i=son?T.i.get(d.s):null;for(const k of gun)d[k]=i==null?null:T.V[k=="gunluk1"?"g1":k]?.[i]??null}}
  if(K.some(r=>r[0]=="_y")){const G=KCV.an?.grup||{};for(const d of L)d.sektor=G[d.s]?KC_GRUP[G[d.s]]||"Diğer":null}
  for(const r of K)if(r[0]=="_t")for(const d of L)d[tKey(r)]=kcFFark(H,d,r[1],j);return L}
function kcFFark(H,d,k,j){const x=H.h[d.s],cur=d[k];if(cur==null||!isFinite(cur))return null;const V=[],al=q=>{if(k!="oyn"&&k!="hacimT")return kcHaftaOlc(H,x,q)[k];const e=q-x.i;if(e<12)return null;if(k=="hacimT"){let a=0,b=0;for(let t=e-11;t<=e;t++){b+=x.v[t]||0;if(t>e-4)a+=x.v[t]||0}return b>0?a/4/(b/12):null}const r=[];for(let t=e-11;t<=e;t++)r.push(Math.log(x.c[t]/x.c[t-1]));const m=r.reduce((s,y)=>s+y,0)/12;return Math.sqrt(r.reduce((s,y)=>s+(y-m)**2,0)/11*52)*100};
  for(let q=j-4;q>=Math.max(x.i,j-104);q-=4){const v=al(q);if(v!=null&&isFinite(v))V.push(v)}if(V.length<13)return null;const m=medyan(V);return m>0?Math.round((cur/m-1)*1000)/10:null}
const feVars=M=>{const v={};for(const k in M)v[k.toLocaleLowerCase("tr-TR")]=k;return v},feOzel=r=>r[0]=="_y"||r[0]=="_t";
function feOlculer(K,P,M){const S=new Set();let v=null;for(const r of K||[]){if(r[0]=="_veya")continue;if(r[0]!="_f"){S.add(feOzel(r)?r[1]:r[0]);continue}v??=feVars(M);try{for(const t of FX.tokenize(r[2]||"")){const k=v[t.toLocaleLowerCase("tr-TR")];if(k)S.add(k)}}catch(e){}}for(const r of P||[])S.add(r[0]);return S}
export {MAKRO,ARSIV,tufeAyar,KCV,KC_F_M,technicals,temelPit,trendPit,bilesikPuan,ekListe,yuzdelikEkle,uzunTaban,uzunHesap,ceyrekSonlari,tarihselFark,abRaw,abAyUydur,kcFKural,ksKrHafta,KC_T_K,KC_GRUP,AB_IKINCI};
