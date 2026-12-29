// Sürüm 182: sektör analizi hesabı (BIST ve ABD ortak). Bu dosyanın aynısı alphara-abd-veri/veri/ altında da durur; birini değiştirince ötekini de değiştir.
// Girdi: şirket listesi {s, sek, alt, fin, K:Map(çeyrek no → kesit), G:[gün], C:[kapanış], pay:(gün)=>adet, ff: halka açık oran}
//   kesit: {gel, fav, net, ozk, nb, fcf, capex, amr (son 12 ay ya da dönem sonu), pr (akış fiyat düzeyi), ps (dönem sonu fiyat düzeyi), acik (açıklanma günü)}
// Büyümeler hep aynı şirketlerin bir yıl (ya da 3-5 yıl) önceki tutarıyla, enflasyondan arındırılarak ölçülür: yeni halka arzlar sektörü büyümüş göstermez.
export const GUN=864e5,gunNo=d=>Math.floor(Date.parse(d)/GUN);
// Dönem sonunu en yakın takvim çeyreğine bağlar (ocak sonu biten mali yıl → 4. çeyrek)
export const ceyNo=d=>{const x=new Date(Date.parse(d)-45*GUN);return x.getUTCFullYear()*4+Math.floor(x.getUTCMonth()/3)};
export const ceyAd=n=>Math.floor(n/4)+"/"+(n%4*3+3),ceySon=n=>Date.UTC(Math.floor(n/4),n%4*3+3,0)/GUN;
const ok=v=>v!=null&&isFinite(v),top=(L,f)=>L.reduce((a,x)=>a+f(x),0),r=(v,k=1)=>ok(v)?Math.round(v*10**k)/10**k:null;
export const medyan=L=>{const v=L.filter(ok).sort((a,b)=>a-b),n=v.length;return n?(n%2?v[(n-1)/2]:(v[n/2-1]+v[n/2])/2):null};
export function fiyatAt(c,g){const G=c.G;let lo=0,hi=G.length;while(lo<hi){const m=lo+hi>>1;if(G[m]<=g)lo=m+1;else hi=m}return lo&&g-G[lo-1]<=20?c.C[lo-1]:null}
const pdAt=(c,g)=>{const f=fiyatAt(c,g),p=f?c.pay(g):null;return f&&p>0?f*p:null};
// O gün açıklanmış son kesit (400 günden eski değilse)
const sonKesit=(c,g)=>{let b=null;for(const k of c.K.keys())if((b==null||k>b)&&c.K.get(k).acik<=g&&g-ceySon(k)<400)b=k;return b};
// Aynı şirketlerin y yıllık reel büyümesi (yıllık %): toplam, ortanca, büyüyen oranı. Tek şirketin 6 kattan fazla değişmesi (birleşme, birim hatası, sıfırdan başlama) dışarıda kalır
function buyume(L,g,alan,y,stok){const P=[];for(const c of L){const k=sonKesit(c,g);if(k==null)continue;const a=c.K.get(k),b=c.K.get(k-4*y);if(!b||!ok(a[alan])||!ok(b[alan]))continue;
    const e=stok?a.ps/b.ps:a.pr/b.pr;P.push([a[alan],b[alan]*e])}
  const Q=P.filter(([a,b])=>a>0&&b>0&&a/b<6**y&&b/a<6**y);if(Q.length<Math.min(3,L.length)||!Q.length)return null;
  const yil=q=>((q)**(1/y)-1)*100;return {top:yil(top(Q,x=>x[0])/top(Q,x=>x[1])),med:yil(medyan(Q.map(x=>x[0]/x[1]))),gen:Q.filter(x=>x[0]>x[1]).length/Q.length*100,n:Q.length}}
// Kâr gibi eksiye düşebilen tutarların toplam değişimi
function karDeg(L,g,alan){let a=0,b=0,n=0;for(const c of L){const k=sonKesit(c,g);if(k==null)continue;const x=c.K.get(k),y=c.K.get(k-4);if(!y||!ok(x[alan])||!ok(y[alan]))continue;a+=x[alan];b+=y[alan]*x.pr/y.pr;n++}
  if(n<Math.min(3,L.length)||!n)return null;return {a,b,n,yz:b>0?(a/b-1)*100:null,art:a>b}}
function carpan(L,g){let p=0,net=0,p2=0,oz=0,n=0,pay=0;for(const c of L){const k=sonKesit(c,g),pd=pdAt(c,g);if(k==null||!pd)continue;const x=c.K.get(k),e=1;n++;pay+=pd;if(ok(x.net)){p+=pd;net+=x.net*e}if(ok(x.ozk)){p2+=pd;oz+=x.ozk}}
  return {n,pd:pay,fk:net>0&&p?p/net:null,pddd:oz>0&&p2?p2/oz:null}}
// Sektör endeksi: ay başındaki piyasa değeriyle ağırlıklı, BIST'te halka açık kısmıyla; bir şirket en çok yarısı; fiyat getirisi (temettü hariç)
export function endeks(L,T){const o=[];let v=100,W=null,ay=null;for(let i=0;i<T.length;i++){const g=T[i],a=new Date(g*GUN).toISOString().slice(0,7);
    if(i&&W){let s=0,w=0;for(const [c,x,f0] of W){const f=fiyatAt(c,g);if(!f)continue;s+=x*f/f0;w+=x}if(w>0){const yeni=v*s/w;if(a!=ay){v=yeni;W=null}o.push([g,yeni])}else{o.push([g,v]);W=null}}else o.push([g,v]);
    if(!W){ay=a;let P=L.map(c=>[c,(pdAt(c,g)||0)*(c.ff??1),fiyatAt(c,g)]).filter(x=>x[1]>0);const t=top(P,x=>x[1]);if(P.length){const sin=Math.max(.5,1.0001/P.length);let w=P.map(x=>x[1]/t);for(let k=0;k<20;k++){const f=w.reduce((s,x)=>s+Math.max(0,x-sin),0);if(f<1e-6)break;const alt=w.reduce((s,x)=>s+(x<sin?x:0),0);w=w.map(x=>x>=sin?sin:x+f*x/(alt||1))}
      W=P.map((x,i)=>[x[0],w[i],x[2]])}}}return o}
const at=(E,g)=>{let v=null;for(const x of E){if(x[0]>g)break;v=x[1]}return v};
export const getiri=(E,g,n)=>{const a=at(E,g),b=E[0][0]<=g-n?at(E,g-n):null;return a&&b?(a/b-1)*100:null};
// Bir sektörün g günündeki ölçüleri. ctx: {hepsi (tüm şirketler), ref: kıyas endeksi, E: sektör endeksi, carp: çarpan geçmişi önbelleği}
export function olcu(L,g,ctx){const b1=buyume(L,g,"gel",1),b3=buyume(L,g,"gel",3),b5=buyume(L,g,"gel",5),oz=buyume(L,g,"ozk",1,1),fin=L.filter(c=>c.fin).length>L.length/2,
    kar=karDeg(L,g,fin?"net":"fav")||karDeg(L,g,"net"),net=karDeg(L,g,"net"),K=L.map(c=>{const k=sonKesit(c,g);return k==null?null:{c,k,x:c.K.get(k),y:c.K.get(k-4),z:c.K.get(k-12)}}).filter(Boolean);
  const oran=(A,p,q)=>{const Z=A.filter(z=>z&&ok(z[p])&&z[q]>0);return Z.length>=Math.min(3,L.length)&&Z.length?top(Z,z=>z[p])/top(Z,z=>z[q])*100:null},X=K.map(z=>z.x);
  const S=carpan(L,g),M=ctx.piy(g),bag=[],simdi=[S.fk&&M.fk?S.fk/M.fk:null,S.pddd&&M.pddd?S.pddd/M.pddd:null];
  // Piyasaya göre göreli çarpan, kendi son 5 yılının ortancasına göre: enflasyon ve genel piyasa düzeyi iki tarafta da olduğu için sadeleşir
  const gec=[[],[]];for(let i=1;i<=20;i++){const h=g-i*91,a=carpan(L,h),m=ctx.piy(h);if(a.n<Math.max(1,L.length*.35))continue;if(a.fk&&m.fk)gec[0].push(a.fk/m.fk);if(a.pddd&&m.pddd)gec[1].push(a.pddd/m.pddd)}
  simdi.forEach((v,i)=>{if(v&&gec[i].length>=8)bag.push((v/medyan(gec[i])-1)*100)});
  const nbL=X.filter(z=>ok(z.nb)&&ok(z.fav)),nb=!fin&&nbL.length&&top(nbL,z=>z.fav)>0?top(nbL,z=>z.nb)/top(nbL,z=>z.fav):null,E=ctx.E;
  const g6=getiri(E,g,182),g12=getiri(E,g,365),m6=getiri(ctx.ref,g,182),m12=getiri(ctx.ref,g,365),o200=(()=>{const v=E.filter(x=>x[0]<=g&&x[0]>g-290).map(x=>x[1]);return v.length>30?(at(E,g)/(v.reduce((a,b)=>a+b,0)/v.length)-1)*100:null})();
  return {n:L.length,nb1:b1?.n??0,fin:fin?1:0,pd:S.pd,b1:r(b1?.top),b1m:r(b1?.med),gen:r(b1?.gen,0),b3:r(b3?.top),b3m:r(b3?.med),b5:r(b5?.top),b5m:r(b5?.med),oz:r(oz?.top),kar:r(kar?.yz),karArt:kar?(kar.art?1:0):null,netZ:net?(net.a<0?1:0):null,
    fm:r(oran(X,"fav","gel")),fm3:r(oran(K.map(z=>z.z),"fav","gel")),nm:r(oran(X,"net","gel")),roe:r(oran(X,"net","ozk")),roem:r(medyan(X.map(z=>ok(z.net)&&z.ozk>0?z.net/z.ozk*100:null))),karli:r(X.filter(z=>ok(z.net)).length?X.filter(z=>z.net>0).length/X.filter(z=>ok(z.net)).length*100:null,0),
    nbf:r(nb,2),fcf:fin?null:r(oran(X,"fcf","gel")),yat:fin?null:r((()=>{const Z=X.filter(z=>ok(z.capex)&&z.amr>0);return Z.length?top(Z,z=>z.capex)/top(Z,z=>z.amr):null})(),2),
    fk:r(S.fk),pddd:r(S.pddd,2),bag:r(bag.length?bag.reduce((a,b)=>a+b,0)/bag.length:null,0),g6:r(g6),g12:r(g12),f6:r(g6!=null&&m6!=null?((1+g6/100)/(1+m6/100)-1)*100:null),f12:r(g12!=null&&m12!=null?((1+g12/100)/(1+m12/100)-1)*100:null),o200:r(o200)}}
const ort=(a,b)=>ok(a)&&ok(b)?(a+b)/2:ok(a)?a:b;
// Büyüyor mu? Toplam ile ortancanın ortalaması kullanılır: tek dev şirket sonucu belirlemesin
export function buyumeKarar(o){const b1=ort(o.b1,o.b1m),b3=ort(o.b3,o.b3m);if(!ok(b1))return null;
  const k=b1<-3?(b3>3?"yavas":"kuc"):b1<3?"yatay":ok(b3)&&b3<-1?"topar":"buyu";return {k,b1:r(b1),b3:r(b3)}}
// Yatırım için kontrol listesi: [anahtar, geçti mi]. Ölçülemeyen madde listeye girmez
export function kontroller(o,P){const b=buyumeKarar(o),A=[],e=(k,v,s)=>{if(ok(v))A.push([k,s?1:0])};
  e("buyume",b?.b1,b?.b1>0);e("kar",o.karArt,o.karArt==1);e("genis",o.gen,o.gen>=50);e("roe",ok(P.roe)?o.roe:null,o.roe>=P.roe);
  if(!o.fin){e("borc",o.nbf,o.nbf<2.5);e("nakit",o.fcf,o.fcf>0)}
  e("ucuz",o.bag,o.bag<=0);e("guc",o.f12,o.f12>0);e("trend",o.o200,o.o200>0);return A}
export const puan=A=>A.length>=5?Math.round(A.reduce((a,x)=>a+x[1],0)/A.length*100):null;
// Çeyreklik geçmiş: reel yıllık büyüme ve marj (grafik için)
export function gecmis(L,g,n=24){const o=[];const son=Math.max(...L.map(c=>sonKesit(c,g)??0));if(!son)return o;
  for(let q=son-n+1;q<=son;q++){let a=0,b=0,k=0,f=0,h=0;for(const c of L){const x=c.K.get(q),y=c.K.get(q-4);if(x&&x.acik<=g&&y&&x.gel>0&&y.gel>0&&x.gel/y.gel*y.pr/x.pr<6&&y.gel*x.pr/y.pr/x.gel<6){a+=x.gel;b+=y.gel*x.pr/y.pr;k++;if(ok(x.fav)){f+=x.fav;h+=x.gel}}}
    if(k>=Math.max(1,L.length*.35))o.push([ceyAd(q),r((a/b-1)*100),h>a*.5?r(f/h*100):null,k])}return o}
// Tüm sektörler. {hafta}: haftalık grafik günleri; sina: geçmiş sınaması da yapılsın
export function analiz(C,ref,opt={}){const g0=ref.at(-1)[0],G={};for(const c of C)(G[c.sek]=G[c.sek]||[]).push(c);
  const mem=new Map(),piy=g=>{if(!mem.has(g))mem.set(g,carpan(C,g));return mem.get(g)};
  const T=ref.map(x=>x[0]).filter((x,i,A)=>i==A.length-1||Math.floor((x+3)/7)!=Math.floor((A[i+1]+3)/7)),refH=T.map(g=>[g,at2(ref,g)]),S={},EN={};
  for(const k in G)EN[k]=endeks(G[k],T);const PO=g=>{const X=C.map(c=>{const k=sonKesit(c,g);return k==null?null:c.K.get(k)}).filter(z=>z&&ok(z.net)&&z.ozk>0);return {roe:top(X,z=>z.net)/top(X,z=>z.ozk)*100}},P=PO(g0);
  const isle=(L,E,g,p)=>{const o=olcu(L,g,{piy,ref:refH,E}),k=kontroller(o,p);return {o,k,p:puan(k)}};
  for(const k in G){const L=G[k],E=EN[k],x=isle(L,E,g0,P);S[k]={...x.o,k:x.k,puan:x.p,b:buyumeKarar(x.o),g:gecmis(L,g0),
      e:E.filter(z=>z[0]>=g0-1830).map(z=>[z[0],r(z[1],2)]),uye:L.map(c=>[c.s,Math.round((pdAt(c,g0)||0)/1e6)]).sort((a,b)=>b[1]-a[1]).map(z=>z[0])};
    if(opt.alt){const A={};for(const c of L)(A[c.alt]=A[c.alt]||[]).push(c);S[k].alt=Object.entries(A).filter(([,z])=>z.length>=opt.alt).map(([ad,z])=>{const o=olcu(z,g0,{piy,ref:refH,E:endeks(z,T)}),kk=kontroller(o,P);return {ad,n:z.length,b:buyumeKarar(o),kar:o.kar,roe:o.roe,fk:o.fk,f12:o.f12,g12:o.g12,puan:puan(kk),uye:z.map(c=>c.s)}}).sort((a,b)=>(b.b?.b1??-99)-(a.b?.b1??-99))}}
  const R={gun:g0,piy:{roe:r(P.roe),fk:r(piy(g0).fk),pddd:r(piy(g0).pddd,2),g12:r(getiri(refH,g0,365))},s:S,e:refH.filter(z=>z[0]>=g0-1830)};
  if(opt.sina)R.sinama=sinama(G,EN,refH,isle,PO,opt);return R}
const at2=(E,g)=>{let lo=0,hi=E.length;while(lo<hi){const m=lo+hi>>1;if(E[m][0]<=g)lo=m+1;else hi=m}return lo?E[lo-1][1]:null};
// Geçmiş sınaması: her çeyrek (15 mart, haziran, eylül, aralık) o gün bilinen verilerle puan; sonraki 12 ayda endekse göre fark
export function sinama(G,EN,ref,isle,PO,opt){const son=ref.at(-1)[0],sek=Object.keys(G).filter(k=>G[k].length>=(opt.enAz||4)),H=[],ham=[];
  for(let y=opt.bas||2018;;y++){let bit=0;for(const m of [2,5,8,11]){const g=Date.UTC(y,m,15)/GUN;if(g>son-365){bit=1;break}if(g-ref[0][0]<400)continue;const p=PO(g),A=[];
      for(const k of sek){const x=isle(G[k],EN[k],g,p);if(x.p==null||x.o.nb1<3)continue;const a=at2(EN[k],g),b=at2(EN[k],g+365),c=at2(ref,g),d=at2(ref,g+365);if(!(a&&b&&c&&d))continue;A.push({s:k,p:x.p,b:buyumeKarar(x.o),f:((b/a)/(d/c)-1)*100,k:x.k});}
      if(A.length>=6){H.push([g,A]);ham.push(...A.map(z=>({...z,g})))}}if(bit)break}
  const o3=L=>L.length?r(L.reduce((a,x)=>a+x.f,0)/L.length):null,grup=f=>{const Z=ham.filter(f);return {n:Z.length,ort:o3(Z),med:r(medyan(Z.map(x=>x.f))),kaz:Z.length?Math.round(Z.filter(x=>x.f>0).length/Z.length*100):null}};
  const ic=H.map(([,A])=>{const s=f=>{const z=A.map(f);return z.map(v=>z.filter(w=>w<v).length+(z.filter(w=>w==v).length-1)/2)},x=s(a=>a.p),y=s(a=>a.f),m=(A.length-1)/2;let q=0,u=0,w=0;for(let i=0;i<A.length;i++){q+=(x[i]-m)*(y[i]-m);u+=(x[i]-m)**2;w+=(y[i]-m)**2}return u&&w?q/Math.sqrt(u*w):0});
  const uc=[];for(const [,A] of H){const z=[...A].sort((a,b)=>b.p-a.p),n=Math.max(2,Math.round(z.length/3));uc.push([o3(z.slice(0,n)),o3(z.slice(-n))])}
  const mk={};for(const x of ham)for(const [k,v] of x.k)(mk[k]=mk[k]||[[],[]])[v].push(x.f);const ortL=L=>L.length?L.reduce((a,b)=>a+b,0)/L.length:null;
  return {donem:H.length,bas:H[0]?.[0],bit:H.at(-1)?.[0],sektor:sek.length,ust:r(ortL(uc.map(x=>x[0]))),alt:r(ortL(uc.map(x=>x[1]))),kazan:uc.length?Math.round(uc.filter(x=>x[0]>x[1]).length/uc.length*100):null,ic:r(ortL(ic),2),yuksek:grup(x=>x.p>=65),dusuk:grup(x=>x.p<45),buyuyen:grup(x=>["buyu","topar"].includes(x.b?.k)),kuculen:grup(x=>x.b?.k=="kuc"),
    madde:Object.fromEntries(Object.entries(mk).map(([k,[h,e]])=>[k,r(ortL(e)-ortL(h))]))}}
