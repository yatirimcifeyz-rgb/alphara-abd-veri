// SEC EDGAR bilançoları (companyfacts XBRL) → data/t/SEMBOL.json
// Biçim BIST'teki t/ dosyalarıyla aynı (uygulamadaki temelPit/oranPit aynen kullanılabilsin diye):
//   q: çeyreklik (gelir/nakit akışı kalemleri tek çeyrek, bilanço kalemleri çeyrek sonu), a: yıllık, anahtar adları Yahoo/İş Yatırım kalıbı
//   f: { dönem sonu: SEC'e ilk gönderim tarihi } → backtest'te sabit gecikme yerine gerçek açıklama günü
//   Giderler İş Yatırım işaretiyle: Capex, Dividends, InterestExpense, TaxProvision negatif.
// Aynı dönem sonradan düzeltilse de İLK açıklanan değer kullanılır (ileriye bakmamak için).
// Ortam: SEC_UA (SEC kuralı: "Ad e-posta" biçiminde tanıtıcı), CIKTI, SEC_SURE (dk)
import fs from "node:fs";import path from "node:path";import {payOnar,payKaynak,payKoru} from "./pay.mjs";
import {raporTamamla,korunur} from "./belge.mjs";import {ONCEKI,YENI_KOD,birlestir,bankaGelir,satisTutar,kucukEtiket} from "./gecmis.mjs";
const CIKTI=process.env.CIKTI||"data",UA=process.env.SEC_UA||"AlpharaVeri iletisim@example.com";
const DUZELT=process.env.DUZELT!="0";// haftalık onarım (veri.yml, cumartesi): derlemede olmayan raporlar, hisse sayısı ve satış hataları; diğer geceler önceki onarımlar korunur
const T0=Date.now(),SURE=+(process.env.SEC_SURE||25)*60e3,bekle=ms=>new Promise(r=>setTimeout(r,ms)),dk=()=>((Date.now()-T0)/60e3).toFixed(1)+" dk";
const oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(CIKTI,f),"utf8"))}catch(e){return null}};
const yaz=(f,o)=>{const p=path.join(CIKTI,f);fs.mkdirSync(path.dirname(p),{recursive:true});const s=JSON.stringify(o);if(fs.existsSync(p)&&fs.readFileSync(p,"utf8")===s)return false;fs.writeFileSync(p,s);return true};

// Alphara kalemi → SEC us-gaap (yabancı şirketlerde ifrs-full) etiketleri (öncelik sırasıyla; dönem bazında ilk bulunan kullanılır)
export const AKIS={
  TotalRevenue:["AlpharaBankaGeliri","Revenues","RevenueFromContractWithCustomerExcludingAssessedTax","RevenueFromContractWithCustomerIncludingAssessedTax","SalesRevenueNet","SalesRevenueGoodsNet","SalesRevenueServicesNet","RevenuesNetOfInterestExpense","RegulatedAndUnregulatedOperatingRevenue","ElectricUtilityRevenue","OperatingLeasesIncomeStatementLeaseRevenue","OperatingLeaseLeaseIncome","RealEstateRevenueNet","InterestAndDividendIncomeOperating","Revenue"],
  CostOfRevenue:["CostOfRevenue","CostOfGoodsAndServicesSold","CostOfGoodsSold","CostOfServices","CostOfGoodsAndServiceExcludingDepreciationDepletionAndAmortization","CostOfSales"],
  GrossProfit:["GrossProfit"],
  MarketingExp:["SellingAndMarketingExpense","MarketingAndAdvertisingExpense","AdvertisingExpense"],
  GAExp:["GeneralAndAdministrativeExpense","SellingGeneralAndAdministrativeExpense","AdministrativeExpense"],
  EBIT:["OperatingIncomeLoss","ProfitLossFromOperatingActivities"],
  InterestExpense:["InterestExpense","InterestExpenseNonoperating","InterestExpenseDebt","InterestAndDebtExpense","FinanceCosts"],
  PretaxIncome:["IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest","IncomeLossFromContinuingOperationsBeforeIncomeTaxesMinorityInterestAndIncomeLossFromEquityMethodInvestments","IncomeLossFromContinuingOperationsBeforeIncomeTaxesDomestic","ProfitLossBeforeTax"],
  TaxProvision:["IncomeTaxExpenseBenefit","IncomeTaxExpenseContinuingOperations"],
  NetIncome:["NetIncomeLoss","ProfitLossAttributableToOwnersOfParent","NetIncomeLossAvailableToCommonStockholdersBasic","ProfitLoss"],
  Depreciation:["DepreciationDepletionAndAmortization","DepreciationAndAmortization","DepreciationAmortizationAndAccretionNet","Depreciation","DepreciationAndAmortisationExpense"],
  OperatingCashFlow:["NetCashProvidedByUsedInOperatingActivities","NetCashProvidedByUsedInOperatingActivitiesContinuingOperations","CashFlowsFromUsedInOperatingActivities"],
  Capex:["PaymentsToAcquirePropertyPlantAndEquipment","PaymentsToAcquireProductiveAssets","PaymentsForCapitalImprovements","PurchaseOfPropertyPlantAndEquipmentClassifiedAsInvestingActivities"],
  Dividends:["PaymentsOfDividendsCommonStock","PaymentsOfDividends","DividendsPaidClassifiedAsFinancingActivities"],
  Buyback:["PaymentsForRepurchaseOfCommonStock","PaymentsToAcquireOrRedeemEntitysShares"],
};
export const STOK={
  CurrentAssets:["AssetsCurrent","CurrentAssets"],
  CashAndCashEquivalents:["CashAndCashEquivalentsAtCarryingValue","CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents","Cash","CashAndCashEquivalents"],
  ShortTermInvestments:["ShortTermInvestments","MarketableSecuritiesCurrent","AvailableForSaleSecuritiesDebtSecuritiesCurrent"],
  AccountsReceivable:["AccountsReceivableNetCurrent","ReceivablesNetCurrent","TradeAndOtherCurrentReceivables"],
  Inventory:["InventoryNet","Inventories"],
  NetPPE:["PropertyPlantAndEquipmentNet","PropertyPlantAndEquipmentAndFinanceLeaseRightOfUseAssetAfterAccumulatedDepreciationAndAmortization","PropertyPlantAndEquipment"],
  Goodwill:["Goodwill"],IntangiblesExGw:["IntangibleAssetsNetExcludingGoodwill","FiniteLivedIntangibleAssetsNet","IntangibleAssetsOtherThanGoodwill"],
  TotalAssets:["Assets"],
  CurrentLiabilities:["LiabilitiesCurrent","CurrentLiabilities"],
  DebtCurrent:["DebtCurrent"],CurrentDebt:["LongTermDebtCurrent","LongTermDebtAndCapitalLeaseObligationsCurrent","CurrentPortionOfLongtermBorrowings"],
  ShortBorrow:["ShortTermBorrowings","CommercialPaper","ShorttermBorrowings"],
  AccountsPayable:["AccountsPayableCurrent","AccountsPayableAndAccruedLiabilitiesCurrent","TradeAndOtherCurrentPayables"],
  LongTermDebt:["LongTermDebtNoncurrent","LongTermDebtAndCapitalLeaseObligations","LongTermDebtAndFinanceLeaseObligationsNoncurrent","OtherLongTermDebtNoncurrent","LongTermDebt","LongtermBorrowings"],
  StockholdersEquity:["StockholdersEquity","EquityAttributableToOwnersOfParent"],
  TotalEquity:["StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest","StockholdersEquity","Equity"],
  TotalLiabilitiesNetMinorityInterest:["Liabilities"],
  RetainedEarnings:["RetainedEarningsAccumulatedDeficit","RetainedEarnings"],
  SharesBS:["CommonStockSharesOutstanding","NumberOfSharesOutstanding"],
};
const GUN=864e5,gun=s=>Date.parse(s)/GUN;
// Bir etiketin USD (pay için shares) birimindeki kayıtları; her (başlangıç,bitiş) için ilk gönderilen değer
// Yabancı şirketler (ASML, PDD, AstraZeneca…) yalnız yıllık rapor (20-F, 40-F) verir; para birimi dolar değilse F._kur ile dönem sonu kurundan dolara çevrilir
const FORM=/^(10-[KQ]|20-F|40-F)/,YILLIK=/^(10-K|20-F|40-F)/;
// Raporlama birimi: son üç yılın bilançolarında en çok görülen (eşitlikte dolar dışı: Çin şirketleri son yılı kolaylık için ayrıca dolarla da verir)
export function paraBirimi(F){const g={};let son="";for(const ns of ["us-gaap","ifrs-full"])for(const et of ["Assets","StockholdersEquity","Equity"])for(const [b,L] of Object.entries(F?.facts?.[ns]?.[et]?.units||{})){if(!/^[A-Z]{3}$/.test(b))continue;
    for(const x of L)if(FORM.test(x.form||"")){(g[b]=g[b]||new Set()).add(x.end);if(x.end>son)son=x.end}}
  const alt=(+son.slice(0,4)-3)+son.slice(4),n=b=>[...g[b]].filter(d=>d>alt).length;return Object.keys(g).sort((a,b)=>n(b)-n(a)||(a=="USD")-(b=="USD"))[0]||"USD"}
function kayitlar(F,etiket,birim){const u=F?.facts?.["us-gaap"]?.[etiket]?.units||F?.facts?.["ifrs-full"]?.[etiket]?.units;if(!u)return [];const cev=birim=="USD"&&F._para&&F._para!="USD";
  if(cev)return kayitSec(u[F._para]||[]).map(x=>({...x,val:x.val*F._kur(x.end)})).filter(x=>isFinite(x.val));
  return kayitSec(u[birim]||u[Object.keys(u).find(k=>k.startsWith(birim))]||[])}
function kayitSec(L){
  const m=new Map();for(const x of L){if(!FORM.test(x.form||""))continue;const k=(x.start||"")+"|"+x.end,e=m.get(k);if(!e||x.filed<e.filed)m.set(k,x)}return [...m.values()]}
// Akış kalemi: tek çeyrekler (doğrudan ~3 aylık kayıt ya da kümülatiflerin farkı) ve yıllıklar
function akis(F,etiketler,atla){const q=new Map(),a=new Map(),yq=new Map(),ya=new Map(),yedek=(m,d,v)=>(m.get(d)||m.set(d,[]).get(d)).push(v);
  for(const et of etiketler){const K=kayitlar(F,et,"USD").filter(x=>!atla?.(et,x.end));if(!K.length)continue;const sure=x=>x.start?gun(x.end)-gun(x.start):null;
    const Y=K.filter(x=>{const s=sure(x);return s>=350&&s<=380&&YILLIK.test(x.form)});for(const x of Y)if(!a.has(x.end))a.set(x.end,[x.val,x.filed,x.start,et]);else yedek(ya,x.end,[x.val,x.filed,x.start,et]);
    // 120 gün: COST, PEP, KR, AZO, DPZ ve AAP yılda bir çeyreği 16-17 hafta tutar
    const C=K.filter(x=>{const s=sure(x);return s>=80&&s<=120});for(const x of C)if(!q.has(x.end))q.set(x.end,[x.val,x.filed,x.start,et]);else yedek(yq,x.end,[x.val,x.filed,x.start,et]);
    // Kümülatif (6/9/12 ay) − bir önceki kümülatif (aynı başlangıç) = çeyrek
    const bas=new Map();for(const x of K){const s=sure(x);if(s==null||s<80)continue;(bas.get(x.start)||bas.set(x.start,[]).get(x.start)).push(x)}
    for(const L of bas.values()){L.sort((p,r)=>p.end.localeCompare(r.end));for(let i=1;i<L.length;i++){const b=L[i],o=L[i-1],d=gun(b.end)-gun(o.end);if(d<80||d>120)continue;
      const v=[b.val-o.val,b.filed>o.filed?b.filed:o.filed,o.end,et];if(q.has(b.end))yedek(yq,b.end,v);else q.set(b.end,v)}}}
  return {q,a,yq,ya}}
// Satışta tek dönemlik sapma: şirket o dönem genel etiketi başka bir kalem için kullanmışsa (NWS 2018/9: 2,5 milyar yerine 12 milyon) komşu dönemlerle
// uyuşan diğer etiketin değeri alınır. Uyuşan yoksa dokunulmaz.
export function etiketOnar(m,y){const D=[...m.keys()].sort(),not=[];for(let i=1;i<D.length-1;i++){const v=m.get(D[i])[0],o=m.get(D[i-1])[0],s=m.get(D[i+1])[0];if(!(o>0&&s>0)||!(o/s<3&&s/o<3))continue;const r=Math.sqrt(o*s);if(v>r/4&&v<r*4)continue;
    const z=(y.get(D[i])||[]).filter(x=>x[0]>r/2&&x[0]<r*2).sort((a,b)=>Math.abs(Math.log(a[0]/r))-Math.abs(Math.log(b[0]/r)))[0];if(z){not.push([D[i],v,z[0]]);m.set(D[i],z)}}return not}
// Onarımsız geceler: haftalık onarımda düzeltilmiş satış tutarları (not: [[dönem, ham, düzeltilmiş]]) ham tutar değişmediyse yeniden uygulanır.
// arsiv: aynı türün (çeyrek ya da yıllık) arşivdeki satışı; LHX ve ORCL'de aynı güne denk gelen doğru yıllık tutar çeyreğin düzeltmesiyle ezilmesin
export function satisKoru(m,not,arsiv){const A=new Map(arsiv||[]);return (not||[]).filter(([d,ham,v])=>{const x=m.get(d);if(!x||x[0]!==ham||A.get(d)!==v)return false;m.set(d,[v,...x.slice(1)]);return true})}
function stok(F,etiketler,birim="USD"){const m=new Map();for(const et of etiketler)for(const x of kayitlar(F,et,birim)){if(x.start)continue;const f=gun(x.filed)-gun(x.end);if(f<0||f>130)continue;if(!m.has(x.end))m.set(x.end,[x.val,x.filed])}return m}
// Net kâr ÷ seyreltilmiş hisse başı kâr: yalnız Berkshire için (diğerlerinde veri/pay.mjs dört kaynağı karşılaştırır)
function payEps(F){const ni=new Map(kayitlar(F,"NetIncomeLoss","USD").filter(x=>x.start).map(x=>[x.start+"|"+x.end,x.val])),t=new Map();
  for(const et of ["EarningsPerShareDiluted","EarningsPerShareBasic"])for(const x of kayitlar(F,et,"USD/shares")){const n=ni.get(x.start+"|"+x.end);if(n&&x.val&&!t.has(x.end)){const v=n/x.val;if(v>0)t.set(x.end,v)}}return t}
const ISARET={Capex:-1,Dividends:-1,InterestExpense:-1,TaxProvision:-1,Buyback:-1};
// Bir ADS (New York'ta işlem gören makbuz) kaç adi paya denk: [bu tarihe kadar, oran]. Pay sayısı ADS'ye çevrilir ki fiyatla çarpılınca piyasa değeri çıksın.
// (NetEase 2020 ve AstraZeneca 2026 oran değişiklikleri fiyat verisinde bölünme olarak görünür; Baidu ve Trip.com 2021'de payları böldü, ADS aynı kaldı.)
const ADS={PDD:[["9999",4]],JD:[["9999",2]],NTES:[["2020-10-01",25],["9999",5]],BIDU:[["2021-03-01",0.1],["9999",8]],TCOM:[["2021-03-18",0.125],["9999",1]],AZN:[["2026-02-01",0.5],["9999",1]]};
export const adsOran=(s,d)=>(ADS[s]||[]).find(x=>d<x[0])?.[1]||1;
export function donustur(F,opt={}){F._para=opt.kur?paraBirimi(F):"USD";F._kur=d=>opt.kur(F._para,d);if(F._para!="USD"&&!(opt.kur(F._para,new Date().toISOString().slice(0,10))>0))throw new Error("kur yok: "+F._para);
  const o={a:{},q:{},f:{},kaynak:"SEC",cik:F.cik,ad:F.entityName};
  bankaGelir(F);const satisNot=[],qSon=new Set(),aSon=new Set(),put=(tur,k,d,v)=>{if(v==null||!isFinite(v))return;(o[tur][k]=o[tur][k]||[]).push([d,v])};
  const yil=et=>new Map(kayitlar(F,et,"USD").filter(x=>x.start&&YILLIK.test(x.form)&&gun(x.end)-gun(x.start)>=350&&gun(x.end)-gun(x.start)<=380).map(x=>[x.end,x.val])),atla=kucukEtiket(AKIS.TotalRevenue.map(e=>[e,yil(e)]).filter(x=>x[1].size));
  for(const [k,et] of Object.entries(AKIS)){const {q,a,yq,ya}=akis(F,et,k=="TotalRevenue"?atla:null),s=ISARET[k]||1;if(k=="TotalRevenue"){const n=opt.eski?[...satisKoru(q,opt.eski.onarim?.satis,opt.eski.q.TotalRevenue),...satisKoru(a,opt.eski.onarim?.satis,opt.eski.a.TotalRevenue)]:[...etiketOnar(q,yq),...etiketOnar(a,ya)];if(n.length)satisNot.push(...n);const t=satisTutar(q,a,yq,ya);if(t.length)o.satisTutar=t}for(const [d,[v,f]] of q){put("q",k,d,v*s);qSon.add(d);if(!o.f[d]||f<o.f[d])o.f[d]=f}for(const [d,[v,f]] of a){put("a",k,d,v*s);aSon.add(d);if(!o.f[d]||f<o.f[d])o.f[d]=f}}
  const ST={};for(const [k,et] of Object.entries(STOK))ST[k]=stok(F,et,k=="SharesBS"?"shares":"USD");
  for(const d of new Set([...qSon,...aSon])){const tur=[...(qSon.has(d)?["q"]:[]),...(aSon.has(d)?["a"]:[])];const g=k=>ST[k].get(d)?.[0];
    for(const t of tur){for(const k of ["CurrentAssets","CashAndCashEquivalents","ShortTermInvestments","AccountsReceivable","Inventory","NetPPE","TotalAssets","CurrentLiabilities","AccountsPayable","LongTermDebt","StockholdersEquity","TotalEquity","TotalLiabilitiesNetMinorityInterest","RetainedEarnings"])put(t,k,d,g(k));
      const gw=g("Goodwill"),it=g("IntangiblesExGw");if(gw!=null||it!=null)put(t,"Intangibles",d,(gw||0)+(it||0));
      const dc=ST.DebtCurrent.get(d)?.[0],lc=g("CurrentDebt"),sb=g("ShortBorrow");if(dc!=null)put(t,"CurrentDebt",d,dc);else if(lc!=null||sb!=null)put(t,"CurrentDebt",d,(lc||0)+(sb||0));
      if(g("TotalLiabilitiesNetMinorityInterest")==null&&g("TotalAssets")!=null&&g("TotalEquity")!=null)put(t,"TotalLiabilitiesNetMinorityInterest",d,g("TotalAssets")-g("TotalEquity"))}}
  // Sınıflı yapılarda (A/B) fiyatı alınan sınıfın karşılığı: Berkshire'ın hisse başı kârı A sınıfı içindir, 1 A = 1.500 B
  const P=opt.eski&&opt.epsCarpan?payKoru(new Map([...payEps(F)].map(([d,v])=>[d,{eps:[v*opt.epsCarpan]}])),opt.eski,opt.bol||[]):opt.epsCarpan?{pay:new Map([...payEps(F)].map(([d,v])=>[d,v*opt.epsCarpan])),not:[]}:opt.eski?payKoru(payKaynak(F,d=>adsOran(opt.sym,d)),opt.eski,opt.bol||[]):payOnar(payKaynak(F,d=>adsOran(opt.sym,d)),opt.bol||[],opt.guncelPay);
  const son=[...qSon,...aSon].sort().at(-1),sonP=[...P.pay.keys()].sort().at(-1);
  // SEC'te hisse sayısı hiç ya da 400 günden beri yoksa (ERIE, STZ, Visa: sınıf bazında yazıyorlar) son döneme borsanın sayısı konur
  if(!opt.eski&&opt.guncelPay>0&&son&&(!sonP||Date.parse(son)-Date.parse(sonP)>400*GUN)){P.pay.set(son,opt.guncelPay/(opt.bol||[]).filter(b=>b[0]>Date.parse(son)/GUN).reduce((p,b)=>p*b[1]/b[2],1));P.not.push([son,null,Math.round(P.pay.get(son)),"borsa"])}
  for(const t of ["q","a"])for(const d of (t=="q"?qSon:aSon)){const v=P.pay.get(d);if(v)put(t,"OrdinarySharesNumber",d,v)}
  if(P.not.length||satisNot.length)o.onarim={...(P.not.length?{pay:P.not}:{}),...(satisNot.length?{satis:satisNot}:{})};
  // Brüt kâr yoksa satış − satış maliyeti; serbest nakit akımı = işletme nakit akışı + yatırım harcaması (negatif)
  for(const t of ["q","a"]){const m=k=>new Map((o[t][k]||[]).map(x=>[x[0],x[1]]));const R=m("TotalRevenue"),C=m("CostOfRevenue"),G=m("GrossProfit"),OC=m("OperatingCashFlow"),CX=m("Capex");
    for(const [d,r] of R)if(!G.has(d)&&C.has(d))put(t,"GrossProfit",d,r-C.get(d));for(const [d,v] of OC)if(CX.has(d))put(t,"FreeCashFlow",d,v+CX.get(d));
    for(const k in o[t])o[t][k].sort((x,y)=>x[0].localeCompare(y[0]))}
  if(F._para!="USD")o.para=F._para;delete o.q.Buyback;return o}

// Güncel özet: [piyasa değeri (mlr $), F/K, PD/DD, ROE %, net marj %, satış büyümesi % (son 4 çeyrek, yıllık), kâr büyümesi %, borç/özkaynak, son dönem sonu, açıklama tarihi]
export function temelOzet(t,fiyat,bol){const q=k=>t.q[k]||[],son=k=>{const x=q(k).at(-1),y=(t.a[k]||[]).at(-1);return !x||(y&&y[0]>x[0])?y:x},gunF=d=>Date.parse(d)/GUN,r=v=>v==null||!isFinite(v)?null:Math.round(v*100)/100;
  const yillik=!q("NetIncome").length||q("NetIncome").at(-1)[0]<(t.a.NetIncome?.at(-1)?.[0]||"");// sadece yıllık rapor veren yabancı şirketler
  const ttm=(k,kay=0)=>{if(yillik)return (t.a[k]||[]).at(kay?-2:-1)?.[1]??null;const L=q(k);if(L.length<4+kay)return null;const s=L.slice(L.length-4-kay,L.length-kay);return gunF(s[3][0])-gunF(s[0][0])<300?s.reduce((p,x)=>p+x[1],0):null};
  const ni=ttm("NetIncome"),ni0=ttm("NetIncome",4),rv=ttm("TotalRevenue"),rv0=ttm("TotalRevenue",4),eq=son("StockholdersEquity"),sh=son("OrdinarySharesNumber");
  const pg=sh&&t.payGuncel?.[0]>sh[0]?t.payGuncel:null,carp=sh?bol.filter(b=>b[0]*GUN>Date.parse(sh[0])).reduce((p,b)=>p*b[1]/b[2],1):1,pd=sh&&fiyat?sh[1]*carp*fiyat:null;
  const borc=(son("CurrentDebt")?.[1]||0)+(son("LongTermDebt")?.[1]||0),d=son("NetIncome")?.[0]||eq?.[0];
  // Bilançodan sonraki birleşme (veri/pay_guncel.mjs): piyasa değeri yeni sayıyla, oranlar bilançodaki sayıyla
  const pd1=pg&&fiyat?pg[1]*bol.filter(b=>b[0]*GUN>Date.parse(pg[0])).reduce((p,b)=>p*b[1]/b[2],1)*fiyat:pd;const taze=x=>x&&Date.now()-Date.parse(x[0])<550*GUN;if(!taze(eq)&&!taze(son("NetIncome")))return null;
  return [pd1?r(pd1/1e9):null,ni>0&&pd?r(pd/ni):null,eq?.[1]>0&&pd?r(pd/eq[1]):null,ni!=null&&eq?.[1]>0?r(ni/eq[1]*100):null,ni!=null&&rv>0?r(ni/rv*100):null,
    rv&&rv0>0?r((rv/rv0-1)*100):null,ni!=null&&ni0>0?r((ni/ni0-1)*100):null,eq?.[1]>0?r(borc/eq[1]):null,d||null,d?t.f?.[d]||null:null]}
// ---------- Çalıştırma ----------
if(process.argv[1]&&process.argv[1].endsWith("sec.mjs")){
  const M=oku("meta.json");if(!M?.liste?.length){console.error("meta.json yok");process.exit(1)}
  const LISTE=[...M.liste,...(M.ndx?.liste||[]).filter(h=>!M.liste.some(x=>x.s==h.s))];// S&P 500 + yalnız Nasdaq 100'dekiler
  // Bilançosu dolar olmayanlar için kur: 1 birim = ? dolar (dönem sonunda ya da ondan önceki son iş günü)
  const kurlar={};for(const [p,f,ters] of [["EUR","EURUSD",0],["CNY","USDCNY",1]]){const x=oku("f/"+f+".json"),y=oku("son.json")?.h?.[f]||{t:[],c:[]};if(x)kurlar[p]={t:[...x.t,...y.t],c:[...x.c,...y.c],ters}}
  const kur=(p,d)=>{const K=kurlar[p],g=Math.floor(Date.parse(d)/GUN);if(p=="USD")return 1;if(!K)return NaN;let i=K.t.findLastIndex(t=>t<=g);if(i<0)i=0;const c=K.c[i];return K.ters?1/c:c};
  // Hayatta kalma: endeksten çıkmış ama hâlâ işlem gören hisselerin (meta.cikan) bilançoları da alınır; CIK SEC'in ticker listesinden
  let cikL=[];try{const r=await fetch("https://www.sec.gov/files/company_tickers.json",{headers:{"User-Agent":UA},signal:AbortSignal.timeout(30000)});if(r.ok){const j=await r.json(),C={};for(const x of Object.values(j))C[x.ticker]=x.cik_str;
    const var_=new Set(LISTE.map(h=>h.s)),kod=s=>(YENI_KOD[s]||s).replace(".","-");cikL=(M.cikan||[]).filter(s=>!var_.has(s)&&C[kod(s)]).map(s=>({s,cik:C[kod(s)]}))}}catch(e){console.log("SEC ticker listesi alınamadı:",e.message)}
  // Borsadan silinmiş şirketler (veri/cikan_sec.mjs): kodları artık SEC listesinde yok ya da başka şirketin. Raporları değişmediği için bir kez alınır, cumartesi yenilenir
  const CC=oku("cikan_cik.json")||{},varT=s=>fs.existsSync(path.join(CIKTI,"t",s.replace(/[^A-Za-z0-9.-]/g,"_")+".json"));cikL=cikL.filter(h=>!(h.s in CC));for(const [s,x] of Object.entries(CC))if(DUZELT||!varT(s))cikL.push({s,cik:x.cik});
  // Borsanın bugünkü hisse sayısı (Nasdaq'ın bütün hisseler listesi: piyasa değeri ÷ fiyat): son dönemin sayısını doğrulamak ve SEC'te olmayanı tamamlamak için
  const borsa={};try{const r=await fetch("https://api.nasdaq.com/api/screener/stocks?tableonly=true&download=true",{headers:{"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",Accept:"application/json"},signal:AbortSignal.timeout(60000)}),j=await r.json();
    for(const x of j?.data?.rows||[]){const f=+String(x.lastsale||"").replace(/[$,]/g,""),pd=+x.marketCap;if(f>0&&pd>0)borsa[x.symbol.trim().replace("/",".")]=pd/f}}catch(e){console.log("Nasdaq hisse listesi alınamadı:",e.message)}
  console.log("Borsadaki hisse sayısı: "+Object.keys(borsa).length+" şirket");yaz("borsa_pay.json",{guncel:new Date().toISOString(),kaynak:"Nasdaq",h:Object.fromEntries(LISTE.filter(h=>borsa[h.s]).map(h=>[h.s,Math.round(borsa[h.s])]))});
  const L=[...LISTE.filter(h=>h.cik),...cikL],hata=[],dosya=s=>s.replace(/[^A-Za-z0-9.-]/g,"_"),durum=oku("sec_durum.json")||{};let n=0,yeni=0,son=0,korunan=0;const belge=[];
  // Sıra: hiç alınmamışlar, sonra en eski alınanlar. Her gün hepsi denenir; süre biterse kalanlar ertesi gün.
  L.sort((x,y)=>(durum[x.s]?.t||"").localeCompare(durum[y.s]?.t||""));
  const tekrar=async (u,tur="json")=>{for(let i=0;i<3;i++){try{const r=await fetch(u,{headers:{"User-Agent":UA,"Accept-Encoding":"gzip, deflate"},signal:AbortSignal.timeout(60000)});if(r.ok)return await r[tur]();if(r.status==404)return null;if(r.status==403)throw new Error("SEC 403 (User-Agent reddedildi)");await bekle(2000*(i+1))}catch(e){if(/403/.test(e.message))throw e;await bekle(2000*(i+1))}}throw new Error("indirilemedi")};
  let i=0;await Promise.all(Array.from({length:3},async()=>{while(i<L.length){const h=L[i++];if(Date.now()-T0>SURE){son++;continue}const t0=Date.now();
    try{const F=await tekrar("https://data.sec.gov/api/xbrl/companyfacts/CIK"+String(h.cik).padStart(10,"0")+".json");if(!F){hata.push(h.s+": SEC'te yok");continue}
      // Holding kurunca SEC numarası değişen şirketler (XOM, DIS, BLK…): önceki numaranın raporları eklenir; alınamazsa eski dosya kalır
      if(ONCEKI[h.s]){const E=[];for(const [c] of ONCEKI[h.s]){const x=await tekrar("https://data.sec.gov/api/xbrl/companyfacts/CIK"+String(c).padStart(10,"0")+".json");if(!x)throw new Error("önceki SEC numarası alınamadı ("+c+")");E.push(x)}birlestir(F,E,ONCEKI[h.s])}
      let ek=[];if(DUZELT&&!(h.s in CC))try{ek=await raporTamamla(F,h.cik,async(u,t)=>{await bekle(350);return tekrar(u,t)});if(ek.length)belge.push(h.s+" "+ek.join(" "))}catch(e){hata.push(h.s+": rapor belgesi, "+e.message)}
      const eski=oku("t/"+dosya(h.s)+".json");if(korunur(eski,F,ek)){korunan++;n++;durum[h.s]={...durum[h.s],t:new Date().toISOString()};continue}
      const o=donustur(F,{epsCarpan:{"BRK.B":1500}[h.s],sym:h.s,kur,bol:oku("f/"+dosya(h.s)+".json")?.b||[],guncelPay:borsa[h.s],eski:!DUZELT&&eski?.q?eski:null});o.s=h.s;if(ek.length)o.belge=ek;if(yaz("t/"+dosya(h.s)+".json",o))yeni++;n++;durum[h.s]={t:new Date().toISOString(),q:(o.q.NetIncome||[]).length,a:(o.a.NetIncome||[]).length}}catch(e){hata.push(h.s+": "+e.message);if(/403/.test(e.message)){i=L.length}}
    await bekle(Math.max(0,350-(Date.now()-t0)))}}));// 3 paralel × ≥350 ms → saniyede ≤ ~9 istek (SEC sınırı 10)
  yaz("sec_durum.json",durum);
  // Liste ekranı için güncel temel oranlar (son 4 çeyrek; son fiyat ozet.json'dan; pay sayısı sonraki bölünmelere göre düzeltilir)
  const OZ=oku("ozet.json")?.h||{},TM={};
  for(const h of LISTE){const f=dosya(h.s),t=oku("t/"+f+".json"),fy=OZ[f]?.[0];if(!t||!fy)continue;try{TM[h.s]=temelOzet(t,fy,oku("f/"+f+".json")?.b||[])}catch(e){}}
  yaz("temel.json",{guncel:new Date().toISOString(),alan:["pd","fk","pddd","roe","netMarj","satisBuy","karBuy","borcOzk","sonBilanco","acik"],h:TM});
  console.log(`SEC bitti · ${dk()} · ${n}/${L.length} şirket, ${yeni} dosya değişti, süreden kalan ${son}, hata ${hata.length}`);if(hata.length)console.log(hata.slice(0,25).join("\n"));
  if(korunan)console.log("Önceki haftalık onarımı korunan şirket: "+korunan);
  if(belge.length)console.log("Raporun kendi belgesinden tamamlanan: "+belge.join(", "));
  const M2=oku("meta.json");M2.sec={guncel:new Date().toISOString(),n,hata:hata.slice(0,40)};yaz("meta.json",M2);
}
