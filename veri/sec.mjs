// SEC EDGAR bilançoları (companyfacts XBRL) → data/t/SEMBOL.json
// Biçim BIST'teki t/ dosyalarıyla aynı (uygulamadaki temelPit/oranPit aynen kullanılabilsin diye):
//   q: çeyreklik (gelir/nakit akışı kalemleri tek çeyrek, bilanço kalemleri çeyrek sonu), a: yıllık, anahtar adları Yahoo/İş Yatırım kalıbı
//   f: { dönem sonu: SEC'e ilk gönderim tarihi } → backtest'te sabit gecikme yerine gerçek açıklama günü
//   Giderler İş Yatırım işaretiyle: Capex, Dividends, InterestExpense, TaxProvision negatif.
// Aynı dönem sonradan düzeltilse de İLK açıklanan değer kullanılır (ileriye bakmamak için).
// Ortam: SEC_UA (SEC kuralı: "Ad e-posta" biçiminde tanıtıcı), CIKTI, SEC_SURE (dk)
import fs from "node:fs";import path from "node:path";
const CIKTI=process.env.CIKTI||"data",UA=process.env.SEC_UA||"AlpharaVeri iletisim@example.com";
const T0=Date.now(),SURE=+(process.env.SEC_SURE||25)*60e3,bekle=ms=>new Promise(r=>setTimeout(r,ms)),dk=()=>((Date.now()-T0)/60e3).toFixed(1)+" dk";
const oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(CIKTI,f),"utf8"))}catch(e){return null}};
const yaz=(f,o)=>{const p=path.join(CIKTI,f);fs.mkdirSync(path.dirname(p),{recursive:true});const s=JSON.stringify(o);if(fs.existsSync(p)&&fs.readFileSync(p,"utf8")===s)return false;fs.writeFileSync(p,s);return true};

// Alphara kalemi → SEC us-gaap etiketleri (öncelik sırasıyla; dönem bazında ilk bulunan kullanılır)
export const AKIS={
  TotalRevenue:["Revenues","RevenueFromContractWithCustomerExcludingAssessedTax","RevenueFromContractWithCustomerIncludingAssessedTax","SalesRevenueNet","SalesRevenueGoodsNet","SalesRevenueServicesNet","RevenuesNetOfInterestExpense","RegulatedAndUnregulatedOperatingRevenue","ElectricUtilityRevenue","OperatingLeasesIncomeStatementLeaseRevenue","RealEstateRevenueNet","InterestAndDividendIncomeOperating"],
  CostOfRevenue:["CostOfRevenue","CostOfGoodsAndServicesSold","CostOfGoodsSold","CostOfServices","CostOfGoodsAndServiceExcludingDepreciationDepletionAndAmortization"],
  GrossProfit:["GrossProfit"],
  MarketingExp:["SellingAndMarketingExpense","MarketingAndAdvertisingExpense","AdvertisingExpense"],
  GAExp:["GeneralAndAdministrativeExpense","SellingGeneralAndAdministrativeExpense"],
  EBIT:["OperatingIncomeLoss"],
  InterestExpense:["InterestExpense","InterestExpenseNonoperating","InterestExpenseDebt","InterestAndDebtExpense"],
  PretaxIncome:["IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest","IncomeLossFromContinuingOperationsBeforeIncomeTaxesMinorityInterestAndIncomeLossFromEquityMethodInvestments","IncomeLossFromContinuingOperationsBeforeIncomeTaxesDomestic"],
  TaxProvision:["IncomeTaxExpenseBenefit"],
  NetIncome:["NetIncomeLoss","NetIncomeLossAvailableToCommonStockholdersBasic","ProfitLoss"],
  Depreciation:["DepreciationDepletionAndAmortization","DepreciationAndAmortization","DepreciationAmortizationAndAccretionNet","Depreciation"],
  OperatingCashFlow:["NetCashProvidedByUsedInOperatingActivities","NetCashProvidedByUsedInOperatingActivitiesContinuingOperations"],
  Capex:["PaymentsToAcquirePropertyPlantAndEquipment","PaymentsToAcquireProductiveAssets","PaymentsForCapitalImprovements"],
  Dividends:["PaymentsOfDividendsCommonStock","PaymentsOfDividends"],
  Buyback:["PaymentsForRepurchaseOfCommonStock"],
};
export const STOK={
  CurrentAssets:["AssetsCurrent"],
  CashAndCashEquivalents:["CashAndCashEquivalentsAtCarryingValue","CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents","Cash"],
  ShortTermInvestments:["ShortTermInvestments","MarketableSecuritiesCurrent","AvailableForSaleSecuritiesDebtSecuritiesCurrent"],
  AccountsReceivable:["AccountsReceivableNetCurrent","ReceivablesNetCurrent"],
  Inventory:["InventoryNet"],
  NetPPE:["PropertyPlantAndEquipmentNet","PropertyPlantAndEquipmentAndFinanceLeaseRightOfUseAssetAfterAccumulatedDepreciationAndAmortization"],
  Goodwill:["Goodwill"],IntangiblesExGw:["IntangibleAssetsNetExcludingGoodwill","FiniteLivedIntangibleAssetsNet"],
  TotalAssets:["Assets"],
  CurrentLiabilities:["LiabilitiesCurrent"],
  DebtCurrent:["DebtCurrent"],CurrentDebt:["LongTermDebtCurrent","LongTermDebtAndCapitalLeaseObligationsCurrent"],
  ShortBorrow:["ShortTermBorrowings","CommercialPaper"],
  AccountsPayable:["AccountsPayableCurrent","AccountsPayableAndAccruedLiabilitiesCurrent"],
  LongTermDebt:["LongTermDebtNoncurrent","LongTermDebtAndCapitalLeaseObligations","LongTermDebtAndFinanceLeaseObligationsNoncurrent","OtherLongTermDebtNoncurrent","LongTermDebt"],
  StockholdersEquity:["StockholdersEquity"],
  TotalEquity:["StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest","StockholdersEquity"],
  TotalLiabilitiesNetMinorityInterest:["Liabilities"],
  RetainedEarnings:["RetainedEarningsAccumulatedDeficit"],
  SharesBS:["CommonStockSharesOutstanding"],
};
const GUN=864e5,gun=s=>Date.parse(s)/GUN;
// Bir etiketin USD (pay için shares) birimindeki kayıtları; her (başlangıç,bitiş) için ilk gönderilen değer
function kayitlar(F,etiket,birim){const u=F?.facts?.["us-gaap"]?.[etiket]?.units;if(!u)return [];const L=u[birim]||u[Object.keys(u).find(k=>k.startsWith(birim))]||[];
  const m=new Map();for(const x of L){if(!/^10-[KQ]/.test(x.form||""))continue;const k=(x.start||"")+"|"+x.end,e=m.get(k);if(!e||x.filed<e.filed)m.set(k,x)}return [...m.values()]}
// Akış kalemi: tek çeyrekler (doğrudan ~3 aylık kayıt ya da kümülatiflerin farkı) ve yıllıklar
function akis(F,etiketler){const q=new Map(),a=new Map();
  for(const et of etiketler){const K=kayitlar(F,et,"USD");if(!K.length)continue;const sure=x=>x.start?gun(x.end)-gun(x.start):null;
    const Y=K.filter(x=>{const s=sure(x);return s>=350&&s<=380&&/^10-K/.test(x.form)});for(const x of Y)if(!a.has(x.end))a.set(x.end,[x.val,x.filed]);
    const C=K.filter(x=>{const s=sure(x);return s>=80&&s<=100});for(const x of C)if(!q.has(x.end))q.set(x.end,[x.val,x.filed,x.start]);
    // Kümülatif (6/9/12 ay) − bir önceki kümülatif (aynı başlangıç) = çeyrek
    const bas=new Map();for(const x of K){const s=sure(x);if(s==null||s<80)continue;(bas.get(x.start)||bas.set(x.start,[]).get(x.start)).push(x)}
    for(const L of bas.values()){L.sort((p,r)=>p.end.localeCompare(r.end));for(let i=1;i<L.length;i++){const b=L[i],o=L[i-1],d=gun(b.end)-gun(o.end);if(d<80||d>100||q.has(b.end))continue;
      q.set(b.end,[b.val-o.val,b.filed>o.filed?b.filed:o.filed,o.end])}}}
  return {q,a}}
function stok(F,etiketler,birim="USD"){const m=new Map();for(const et of etiketler)for(const x of kayitlar(F,et,birim)){if(x.start)continue;const f=gun(x.filed)-gun(x.end);if(f<0||f>130)continue;if(!m.has(x.end))m.set(x.end,[x.val,x.filed])}return m}
// Pay sayısı: kapak sayfasındaki (dei) sayı aynı gönderimin dönem sonuna yazılır (birden fazla sınıf varsa toplanır);
// yoksa bilançodaki dolaşımdaki pay, o da yoksa dönemin seyreltilmiş ağırlıklı ortalama pay sayısı
function pay(F){const donem=new Map();for(const v of Object.values(F?.facts?.["us-gaap"]||{}))for(const L of Object.values(v.units||{}))for(const x of L){if(!/^10-[KQ]/.test(x.form||""))continue;const e=donem.get(x.accn);if(!e||x.end>e)donem.set(x.accn,x.end)}
  const g=new Map();for(const L of Object.values(F?.facts?.dei?.EntityCommonStockSharesOutstanding?.units||{}))for(const x of L){if(!/^10-[KQ]/.test(x.form||""))continue;const d=donem.get(x.accn);if(!d)continue;const k=x.accn;(g.get(k)||g.set(k,{d,v:new Map()}).get(k)).v.set(x.end+"|"+x.val,x.val)}
  const t=new Map();for(const {d,v} of g.values())if(!t.has(d))t.set(d,[...v.values()].reduce((p,x)=>p+x,0));
  for(const [d,v] of stok(F,["CommonStockSharesOutstanding"],"shares"))if(!t.has(d))t.set(d,v[0]);
  for(const x of kayitlar(F,"WeightedAverageNumberOfDilutedSharesOutstanding","shares"))if(x.start&&!t.has(x.end))t.set(x.end,x.val);return t}
// Yedek pay sayısı: net kâr ÷ seyreltilmiş hisse başı kâr (sınıflı yapılarda pay sayısı etiketsiz verilmediğinde, ör. Visa, Berkshire)
function payEps(F){const ni=new Map(kayitlar(F,"NetIncomeLoss","USD").filter(x=>x.start).map(x=>[x.start+"|"+x.end,x.val])),t=new Map();
  for(const et of ["EarningsPerShareDiluted","EarningsPerShareBasic"])for(const x of kayitlar(F,et,"USD/shares")){const n=ni.get(x.start+"|"+x.end);if(n&&x.val&&!t.has(x.end)){const v=n/x.val;if(v>0)t.set(x.end,v)}}return t}
const ISARET={Capex:-1,Dividends:-1,InterestExpense:-1,TaxProvision:-1,Buyback:-1};
export function donustur(F,opt={}){const o={a:{},q:{},f:{},kaynak:"SEC",cik:F.cik,ad:F.entityName};
  const qSon=new Set(),aSon=new Set(),put=(tur,k,d,v)=>{if(v==null||!isFinite(v))return;(o[tur][k]=o[tur][k]||[]).push([d,v])};
  for(const [k,et] of Object.entries(AKIS)){const {q,a}=akis(F,et),s=ISARET[k]||1;for(const [d,[v,f]] of q){put("q",k,d,v*s);qSon.add(d);if(!o.f[d]||f<o.f[d])o.f[d]=f}for(const [d,[v,f]] of a){put("a",k,d,v*s);aSon.add(d);if(!o.f[d]||f<o.f[d])o.f[d]=f}}
  const ST={};for(const [k,et] of Object.entries(STOK))ST[k]=stok(F,et,k=="SharesBS"?"shares":"USD");
  for(const d of new Set([...qSon,...aSon])){const tur=[...(qSon.has(d)?["q"]:[]),...(aSon.has(d)?["a"]:[])];const g=k=>ST[k].get(d)?.[0];
    for(const t of tur){for(const k of ["CurrentAssets","CashAndCashEquivalents","ShortTermInvestments","AccountsReceivable","Inventory","NetPPE","TotalAssets","CurrentLiabilities","AccountsPayable","LongTermDebt","StockholdersEquity","TotalEquity","TotalLiabilitiesNetMinorityInterest","RetainedEarnings"])put(t,k,d,g(k));
      const gw=g("Goodwill"),it=g("IntangiblesExGw");if(gw!=null||it!=null)put(t,"Intangibles",d,(gw||0)+(it||0));
      const dc=ST.DebtCurrent.get(d)?.[0],lc=g("CurrentDebt"),sb=g("ShortBorrow");if(dc!=null)put(t,"CurrentDebt",d,dc);else if(lc!=null||sb!=null)put(t,"CurrentDebt",d,(lc||0)+(sb||0));
      if(g("TotalLiabilitiesNetMinorityInterest")==null&&g("TotalAssets")!=null&&g("TotalEquity")!=null)put(t,"TotalLiabilitiesNetMinorityInterest",d,g("TotalAssets")-g("TotalEquity"))}}
  // Sınıflı yapılarda (A/B) fiyatı alınan sınıfın karşılığı: Berkshire'ın hisse başı kârı A sınıfı içindir, 1 A = 1.500 B
  const P=opt.epsCarpan?new Map([...payEps(F)].map(([d,v])=>[d,v*opt.epsCarpan])):pay(F),PE=payEps(F);
  for(const t of ["q","a"])for(const d of (t=="q"?qSon:aSon)){let v=P.get(d);
    // Etiketli pay sayısı bu dönem yoksa ya da 2 yıldan eskiyse kâr/HBK yedeği
    if(!v&&PE.get(d)&&!opt.epsCarpan)v=PE.get(d);if(v)put(t,"OrdinarySharesNumber",d,v)}
  // Brüt kâr yoksa satış − satış maliyeti; serbest nakit akımı = işletme nakit akışı + yatırım harcaması (negatif)
  for(const t of ["q","a"]){const m=k=>new Map((o[t][k]||[]).map(x=>[x[0],x[1]]));const R=m("TotalRevenue"),C=m("CostOfRevenue"),G=m("GrossProfit"),OC=m("OperatingCashFlow"),CX=m("Capex");
    for(const [d,r] of R)if(!G.has(d)&&C.has(d))put(t,"GrossProfit",d,r-C.get(d));for(const [d,v] of OC)if(CX.has(d))put(t,"FreeCashFlow",d,v+CX.get(d));
    for(const k in o[t])o[t][k].sort((x,y)=>x[0].localeCompare(y[0]))}
  delete o.q.Buyback;return o}

// Güncel özet: [piyasa değeri (mlr $), F/K, PD/DD, ROE %, net marj %, satış büyümesi % (son 4 çeyrek, yıllık), kâr büyümesi %, borç/özkaynak, son dönem sonu, açıklama tarihi]
export function temelOzet(t,fiyat,bol){const q=k=>t.q[k]||[],son=k=>q(k).at(-1),gunF=d=>Date.parse(d)/GUN,r=v=>v==null||!isFinite(v)?null:Math.round(v*100)/100;
  const ttm=(k,kay=0)=>{const L=q(k);if(L.length<4+kay)return null;const s=L.slice(L.length-4-kay,L.length-kay);return gunF(s[3][0])-gunF(s[0][0])<300?s.reduce((p,x)=>p+x[1],0):null};
  const ni=ttm("NetIncome"),ni0=ttm("NetIncome",4),rv=ttm("TotalRevenue"),rv0=ttm("TotalRevenue",4),eq=son("StockholdersEquity"),sh=son("OrdinarySharesNumber");
  const carp=sh?bol.filter(b=>b[0]*GUN>Date.parse(sh[0])).reduce((p,b)=>p*b[1]/b[2],1):1,pd=sh&&fiyat?sh[1]*carp*fiyat:null;
  const borc=(son("CurrentDebt")?.[1]||0)+(son("LongTermDebt")?.[1]||0),d=son("NetIncome")?.[0]||eq?.[0];
  const taze=x=>x&&Date.now()-Date.parse(x[0])<550*GUN;if(!taze(eq)&&!taze(son("NetIncome")))return null;
  return [pd?r(pd/1e9):null,ni>0&&pd?r(pd/ni):null,eq?.[1]>0&&pd?r(pd/eq[1]):null,ni!=null&&eq?.[1]>0?r(ni/eq[1]*100):null,ni!=null&&rv>0?r(ni/rv*100):null,
    rv&&rv0>0?r((rv/rv0-1)*100):null,ni!=null&&ni0>0?r((ni/ni0-1)*100):null,eq?.[1]>0?r(borc/eq[1]):null,d||null,d?t.f?.[d]||null:null]}
// ---------- Çalıştırma ----------
if(process.argv[1]&&process.argv[1].endsWith("sec.mjs")){
  const M=oku("meta.json");if(!M?.liste?.length){console.error("meta.json yok");process.exit(1)}
  // Hayatta kalma: endeksten çıkmış ama hâlâ işlem gören hisselerin (meta.cikan) bilançoları da alınır; CIK SEC'in ticker listesinden
  let cikL=[];try{const r=await fetch("https://www.sec.gov/files/company_tickers.json",{headers:{"User-Agent":UA},signal:AbortSignal.timeout(30000)});if(r.ok){const j=await r.json(),C={};for(const x of Object.values(j))C[x.ticker]=x.cik_str;
    const var_=new Set(M.liste.map(h=>h.s));cikL=(M.cikan||[]).filter(s=>!var_.has(s)&&C[s.replace(".","-")]).map(s=>({s,cik:C[s.replace(".","-")]}))}}catch(e){console.log("SEC ticker listesi alınamadı:",e.message)}
  const L=[...M.liste.filter(h=>h.cik),...cikL],hata=[],dosya=s=>s.replace(/[^A-Za-z0-9.-]/g,"_"),durum=oku("sec_durum.json")||{};let n=0,yeni=0,son=0;
  // Sıra: hiç alınmamışlar, sonra en eski alınanlar. Her gün hepsi denenir; süre biterse kalanlar ertesi gün.
  L.sort((x,y)=>(durum[x.s]?.t||"").localeCompare(durum[y.s]?.t||""));
  const tekrar=async u=>{for(let i=0;i<3;i++){try{const r=await fetch(u,{headers:{"User-Agent":UA,"Accept-Encoding":"gzip, deflate"},signal:AbortSignal.timeout(60000)});if(r.ok)return await r.json();if(r.status==404)return null;if(r.status==403)throw new Error("SEC 403 (User-Agent reddedildi)");await bekle(2000*(i+1))}catch(e){if(/403/.test(e.message))throw e;await bekle(2000*(i+1))}}throw new Error("indirilemedi")};
  let i=0;await Promise.all(Array.from({length:3},async()=>{while(i<L.length){const h=L[i++];if(Date.now()-T0>SURE){son++;continue}const t0=Date.now();
    try{const F=await tekrar("https://data.sec.gov/api/xbrl/companyfacts/CIK"+String(h.cik).padStart(10,"0")+".json");if(!F){hata.push(h.s+": SEC'te yok");continue}
      const o=donustur(F,{epsCarpan:{"BRK.B":1500}[h.s]});o.s=h.s;if(yaz("t/"+dosya(h.s)+".json",o))yeni++;n++;durum[h.s]={t:new Date().toISOString(),q:(o.q.NetIncome||[]).length,a:(o.a.NetIncome||[]).length}}catch(e){hata.push(h.s+": "+e.message);if(/403/.test(e.message)){i=L.length}}
    await bekle(Math.max(0,350-(Date.now()-t0)))}}));// 3 paralel × ≥350 ms → saniyede ≤ ~9 istek (SEC sınırı 10)
  yaz("sec_durum.json",durum);
  // Liste ekranı için güncel temel oranlar (son 4 çeyrek; son fiyat ozet.json'dan; pay sayısı sonraki bölünmelere göre düzeltilir)
  const OZ=oku("ozet.json")?.h||{},TM={};
  for(const h of M.liste){const f=dosya(h.s),t=oku("t/"+f+".json"),fy=OZ[f]?.[0];if(!t||!fy)continue;try{TM[h.s]=temelOzet(t,fy,oku("f/"+f+".json")?.b||[])}catch(e){}}
  yaz("temel.json",{guncel:new Date().toISOString(),alan:["pd","fk","pddd","roe","netMarj","satisBuy","karBuy","borcOzk","sonBilanco","acik"],h:TM});
  console.log(`SEC bitti · ${dk()} · ${n}/${L.length} şirket, ${yeni} dosya değişti, süreden kalan ${son}, hata ${hata.length}`);if(hata.length)console.log(hata.slice(0,25).join("\n"));
  const M2=oku("meta.json");M2.sec={guncel:new Date().toISOString(),n,hata:hata.slice(0,40)};yaz("meta.json",M2);
}
