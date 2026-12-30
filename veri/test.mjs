// Hesap testleri (ağa çıkmaz): node veri/test.mjs
import assert from "node:assert/strict";import {birlestir,bankaGelir,satisTutar,sifirKirp,kucukEtiket} from "./gecmis.mjs";import {birimDuzelt,cgOku,eskiOku,kaba,onceEkle} from "./kripto_gecmis_onar.mjs";import {fiyatKarsi,tabloOku} from "./capraz.mjs";import {iliski} from "./kripto_denetim.mjs";
import {donustur} from "./sec.mjs";import * as CK from "./olcu_cekirdek.mjs";import {aylikOlcu,hisse,sig,uyelik} from "./tarama.mjs";import {uret} from "./kripto_filtre.mjs";import {piyasa,teknik} from "./kripto_tarama.mjs";
const k=(end,val,filed,start)=>({end,val,filed,form:"10-Q",accn:"a"+filed,...(start?{start}:{})}),paket=(e,L)=>({facts:{"us-gaap":{[e]:{units:{USD:L}}}}});
{const F=birlestir(paket("Assets",[k("2018-12-31",1,"2019-02-01"),k("2019-06-30",20,"2019-08-01")]),[paket("Assets",[k("2018-12-31",10,"2019-02-02"),k("2019-06-30",99,"2019-08-02")])],[[1,"2019-03-20"]]);
  assert.deepEqual(F.facts["us-gaap"].Assets.units.USD.map(x=>x.val),[10,20])}
{const q=new Map([["2020-03-31",[10,"","","A"]],["2020-06-30",[10,"","","A"]],["2020-09-30",[10,"","","A"]],["2020-12-31",[10,"","","A"]]]),a=new Map([["2020-12-31",[24,"","","B"]]]),yq=new Map([...q.keys()].map(d=>[d,[[6,"","","B"]]]));
  assert.deepEqual(satisTutar(q,a,yq,new Map()),["2020-12-31"]);assert.equal([...q.values()].reduce((p,x)=>p+x[0],0),24);
  const q2=new Map([...q].map(([d])=>[d,[10,"","","A"]]));assert.deepEqual(satisTutar(q2,new Map(a),new Map(),new Map()),[]);assert.equal(q2.get("2020-03-31")[0],10)}
{const y=(a,b)=>new Map([["2018-12-31",a],["2020-12-31",b]]),z=kucukEtiket([["A",y(900,13)],["B",y(0,1600)]]);assert.equal(z("A","2018-09-30"),false);assert.equal(z("A","2020-06-30"),true);assert.equal(z("A","2021-03-31"),true);assert.equal(z("B","2020-12-31"),false)}
// Toplamı tutan ama çeyrekleri bozan seçim yapılmaz
{const q=new Map(["03-31","06-30","09-30","12-31"].map(d=>["2024-"+d,[10,"","","A"]])),yq=new Map([["2024-09-30",[[1,"","","A"]]]]);assert.deepEqual(satisTutar(q,new Map([["2024-12-31",[31,"","","A"]]]),yq,new Map()),[])}
{const L=[1,2,3,4].map(i=>k(`2020-0${i}-28`,i,"x"+i,`2020-0${i}-01`)),F={facts:{"us-gaap":{InterestIncomeExpenseNet:{units:{USD:L}},NoninterestIncome:{units:{USD:L}}}}};assert.equal(bankaGelir(F),4);assert.equal(F.facts["us-gaap"].AlpharaBankaGeliri.units.USD[3].val,8)}
// 16 haftalık dördüncü çeyrek (COST): yıllık − 36 hafta
{const s="2023-09-04",y=(e,v,f,form="10-Q")=>({start:s,end:e,val:v,filed:f,form,accn:f}),F={cik:1,entityName:"T",facts:{"us-gaap":{NetIncomeLoss:{units:{USD:[y("2023-11-26",10,"2023-12-20"),y("2024-02-18",22,"2024-03-13"),y("2024-05-12",35,"2024-06-06"),y("2024-09-01",55,"2024-10-09","10-K")]}}}}};
  assert.deepEqual(donustur(F).q.NetIncome.map(x=>x[1]),[10,12,13,20])}
{const B=Array.from({length:200},(_,i)=>[i,1,1,1,1,i<100?(i%3?0:5):9]);assert.equal(sifirKirp(B)[0][0],99+0);assert.equal(sifirKirp(B.slice(120)).length,80)}
{const j={prices:[[864e5*10,5],[864e5*11,6],[864e5*11+12e5,7]],total_volumes:[[864e5*10,50],[864e5*11,60]]};assert.deepEqual(cgOku(j,11),[[9,5,50],[10,6,60]])}
assert.deepEqual(eskiOku({k:"coingecko",t:[5],c:[1]}).t,[4]);assert.deepEqual(eskiOku({k:"coingecko",gd:1,t:[5],c:[1]}).t,[5]);
{const g=Date.parse("2021-06-18")/864e5;assert.equal(birimDuzelt("SUN",[[g-4,27.572,1],[g,0.03305,1]])[0][1],0.027572);assert.equal(birimDuzelt("SUN",[[g-4,0.0276,1],[g,0.033,1]])[0][1],0.0276)}
{const A=Array.from({length:40},(_,i)=>[100+i,10+i%3,20]),O=Array.from({length:60},(_,i)=>[60+i,i<40?9:10+(i-40)%3,100]),z=onceEkle(A,O);assert.equal(z.length,80);assert.equal(z[0][2],20);assert.equal(onceEkle(A,O.map(b=>[b[0],b[1]*2,b[2]])),null)}
{const A=Array.from({length:40},(_,i)=>[100+i,10,20]),O=Array.from({length:80},(_,i)=>[40+i,i<30?500:10,i<30?0:9]);assert.equal(onceEkle(A,O)[0][0],70)}
assert.equal(kaba(Array.from({length:100},(_,i)=>[i,1+(i>>2)])),true);
{const A=Array.from({length:60},(_,i)=>[i,i<30?90:100]),N=A.map(([g],i)=>[g,0,0,0,i==45?104:100]);const z=fiyatKarsi(A,N);assert.deepEqual(z.fark.map(f=>f[0]),[45]);assert.equal(z.oran.length,1)}
assert.deepEqual(tabloOku({data:{incomeStatementTable:{headers:{value2:"9/27/2025"},rows:[{value1:"Total Revenue",value2:"$416,161,000"},{value1:"Net Income",value2:"-$5"}]}}}).get("2025-09"),{satis:416161e6,kar:-5e3});
{const b=new Map(Array.from({length:200},(_,i)=>[i,Math.sin(i*7)])),a=new Map([...b].map(([t,v])=>[t+1,v]));assert.ok(iliski(a,b,-1,0)>0.99)}
// Tarama ölçüleri: düzenli artan seri; aylık karar günü ay sonundan bir önceki gündür ve sonraki günleri görmez
{const B=Array.from({length:700},(_,i)=>({g:18000+i,t:(18000+i)*864e5+7*36e5,o:100+i,h:101+i,l:99+i,c:100+i,v:1e6+i}));CK.MAKRO.xu={t:B.map(b=>b.t),c:B.map(()=>100)};
  const [a]=aylikOlcu({B},[18599]),[b]=aylikOlcu({B:B.slice(0,600)},[18599]);assert.deepEqual(a,b);assert.equal(a.zirveKac,252);assert.equal(a.rsi2,100);assert.ok(Math.abs(a.yil2-(698/194-1)*100)<8);assert.equal(a.rsi,undefined);assert.equal(aylikOlcu({B},[18710])[0],null);
  const d=[1,2,3,4].map(i=>[Math.floor(Date.UTC(2021+i,5,1)/864e5),i]),X={B:B.map((b,i)=>({...b,g:i?19990+i:18000,t:(i?19990+i:18000)*864e5+7*36e5})),d,b:[]},r=hisse({s:"T"},X,null,[799,20689,0.1,1,5,10,20,799,100,50,1,2,3,60,10],[20680],new Map(X.B.map(x=>[x.g,100])),null,Date.UTC(2026,7,1));
  assert.equal(r.bilGecen,9);assert.ok(r.bilTepki>0&&r.bilTepki<1);assert.equal(r.temettuArtis,3);assert.equal(r.temettuYil,4);assert.equal(r.zirveUzak,0);assert.equal(sig(r.mom121,4),14.29);assert.equal(r.gunluk,undefined);
  assert.equal(teknik(B,false).adx,undefined);assert.ok(teknik(B,true).adx>50)}
{const r=piyasa({s:"X",mc:2e9,arz:5e8,maxArz:1e9,ath:8,athT:"2021-01-01",r:7},[4,20000,1,0,0,0,0,0,0,100],{guncel:{turev:Date.now(),defi:0},turev:{h:{X:[12,40]}},defi:{h:{X:[1,1,1]}}},null,20000);
  assert.equal(r.devir,5);assert.equal(r.arzOran,50);assert.equal(r.fdvMn,4000);assert.equal(r.athUzak,-50);assert.equal(r.acikPozMc,2);assert.equal(r.tvl,undefined)}
// Bildirim dosyaları: endeks üyeliği ve kripto ölçüleri (günlük ve haftalık aynı adlı ölçü karışmaz)
{const u=uyelik({liste:[{s:"A"},{s:"B"},{s:"GOOG"}],ndx:{liste:[{s:"B"},{s:"C"}]}},[{s:"A",sektor:"X"},{s:"B",sektor:"Y"},{s:"C",sektor:null},{s:"GOOG",sektor:"X"}]);assert.deepEqual(u,{sek:["X","Y"],sk:[0,1,-1,0],uye:[1,3,2,0]})}
{const n=130,h={};["BTC","ETH","SOL","ADA","XRP"].forEach((c,q)=>h[c]={i:0,c:Array.from({length:n},(_,i)=>100*1.004**i*(1+0.1*Math.sin(i/(4+q)))),v:Array.from({length:n},(_,i)=>1e6*(5-q)*(2+Math.sin(i/3)))});const H={t:Array.from({length:n},(_,i)=>19000+7*i),h},R=uret(H,{grup:{BTC:"l1",ETH:"l1"}},{b:{s:["ETH","BTC"]},V:{g1:[1.5,2.5],rsi:[40,60]}},19000+7*n);
  assert.deepEqual(R.b.s,["BTC","ETH","SOL","ADA","XRP"]);assert.deepEqual(R.b.sk,[0,0,-1,-1,-1]);assert.equal(R.V.gunluk1[0],2.5);assert.equal(R.V.rsi[1],40);const c=h.BTC.c;assert.ok(Math.abs(R.V.g1[0]-(c[n-1]/c[n-2]-1)*100)<1e-9);assert.ok(R.V["oyn@t"][0]!=null)}
console.log("Hesap testleri geçti");
