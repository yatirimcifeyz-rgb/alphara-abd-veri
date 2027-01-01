const U="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
const bek=ms=>new Promise(r=>setTimeout(r,ms));
async function p(url,b,h={}){const t=Date.now();try{const o=new URL(url).origin;const r=await fetch(url,{method:b?"POST":"GET",headers:{"User-Agent":U,Accept:"application/json, text/plain, */*","Accept-Language":"tr-TR,tr;q=0.9",Origin:o,Referer:o+"/",...(b?{"Content-Type":"application/json"}:{}),...h},body:b?JSON.stringify(b):undefined,signal:AbortSignal.timeout(60000)});const x=Buffer.from(await r.arrayBuffer());return{s:r.status,ms:Date.now()-t,ct:r.headers.get("content-type"),n:x.length,x}}catch(e){return{s:0,ms:Date.now()-t,x:Buffer.from(String(e.cause||e)),n:0}}}
const yaz=(ad,r,k=900)=>console.log(`\n### ${ad} → ${r.s} ${r.ct} ${r.n}b ${r.ms}ms\n`+r.x.toString("utf8").slice(0,k));
const g=(ft,a,z,ek={})=>({dil:"TR",fonTipi:ft,sfonTurKod:null,fonKod:null,fonGrup:null,fonTurKod:null,fonUnvanTip:null,kurucuKod:null,basTarih:a,bitTarih:z,fonTurAciklama:null,...ek});
const T="https://www.tefas.gov.tr/api/funds/",F="https://fonturkey.com.tr/api/funds/";
for(const H of [T,F]){for(const m of ["fonGnlBlgSiraliGetir","fonGnlBlgSiraliGetirDosya","dagilimSiraliGetirT","dagilimSiraliGetirDosya"]){yaz(H+m,await p(H+m,g("YAT","20261230","20261230")),1300);await bek(2000)}}
yaz("aralık 28 gün",await p(T+"fonGnlBlgSiraliGetirDosya",g("YAT","20261201","20261228")),300);await bek(2000);
yaz("5 yıl önce",await p(T+"fonGnlBlgSiraliGetirDosya",g("YAT","20220103","20220128")),400);await bek(2000);
for(const t of ["EMK","BYF","GYF","GSYF"]){yaz("tip "+t,await p(T+"fonGnlBlgSiraliGetirDosya",g(t,"20261230","20261230")),300);await bek(2000)}
for(const [m,b] of [["fonBilgiGetir",{fonKodu:"AAL",dil:"TR"}],["fonProfilBilgiGetir",{fonKodu:"AAL",dil:"TR"}],["fonFiyatBilgiGetir",{fonKodu:"AAL",dil:"TR",periyod:60}],["fonTurGetir",{dil:"TR",fonTipi:"YAT"}],["fonGrupGetir",{dil:"TR",fonTipi:"YAT"}],["fonKurucuGetir",{dil:"TR",fonTipi:"YAT"}],["fonGetir",{dil:"TR",fonTipi:"YAT"}],["fonTipiGetir",{fonKodu:"AAL",dil:"TR"}],["fonYonetimBazliBilgiGetir",g("YAT","20261201","20261228")],["fonGetiriBazliBilgiGetir",g("YAT","20261201","20261228")]]){yaz(m,await p(T+m,b),2500);await bek(1500)}
yaz("export",await p("https://www.tefas.gov.tr/api/fund-returns/export",{filters:{islem:1,fonTipi:"YAT"},dil:"TR"}),1500);
yaz("export2",await p("https://www.tefas.gov.tr/api/fund-returns/export",{type:"YAT",filters:{islem:1}}),800);
const K="https://www.kap.org.tr/tr/api/",KH={Origin:"https://www.kap.org.tr",Referer:"https://www.kap.org.tr/tr/bildirim-sorgu"};
const kb={fromDate:"2026-12-08",toDate:"2026-12-10",fundTypeList:["YF"],mkkMemberOidList:[],fundOidList:[],passiveFundOidList:[],disclosureClass:"",subjectList:[],isLate:"",year:"",term:"",period:"",ruleType:"",fromSrc:false,srcCategory:"",discIndex:[]};
const k1=await p(K+"disclosure/funds/byCriteria",kb,KH);yaz("kap fon",k1,2500);
yaz("kap fon yalın",await p(K+"disclosure/funds/byCriteria",{fromDate:"2026-12-08",toDate:"2026-12-08"},KH),1500);
