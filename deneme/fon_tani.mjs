import fs from "node:fs";import {execFileSync} from "node:child_process";
const U="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
const bek=ms=>new Promise(r=>setTimeout(r,ms));
async function p(url,b,h={}){const t=Date.now();try{const o=new URL(url).origin;const r=await fetch(url,{method:b?"POST":"GET",headers:{"User-Agent":U,Accept:"application/json, text/plain, */*","Accept-Language":"tr-TR,tr;q=0.9",Origin:o,Referer:o+"/",...(b?{"Content-Type":"application/json"}:{}),...h},body:b?JSON.stringify(b):undefined,signal:AbortSignal.timeout(60000)});const x=Buffer.from(await r.arrayBuffer());return{s:r.status,ms:Date.now()-t,ct:r.headers.get("content-type"),n:x.length,x}}catch(e){return{s:0,ms:Date.now()-t,x:Buffer.from(String(e.cause||e)),n:0}}}
const J=r=>{try{return JSON.parse(r.x.toString("utf8"))}catch(e){return {}}};
const g=(ft,a,z,ek={})=>({dil:"TR",fonTipi:ft,sfonTurKod:null,fonKod:null,fonGrup:null,fonTurKod:null,fonUnvanTip:null,kurucuKod:null,basTarih:a,bitTarih:z,fonTurAciklama:null,...ek});
const T="https://www.tefas.gov.tr/api/funds/";
fs.mkdirSync("deneme/cikti",{recursive:true});
// ücret tablosu
for(const t of ["YAT","EMK","BYF"]){const r=await p(T+"fonYonetimBazliBilgiGetir",g(t,"20261201","20261228")),L=J(r).resultList||[];console.log("ücret",t,r.s,L.length,"tefas",L.filter(x=>x.tefasDurum).length,JSON.stringify(L[0]));const C={};for(const x of L)C[x.fonTurAciklama+"|"+x.fonTurKod]=(C[x.fonTurAciklama+"|"+x.fonTurKod]||0)+1;console.log(JSON.stringify(C));await bek(800)}
// dağılım kodları
const S={};for(const t of ["YAT","EMK","BYF"]){const L=J(await p(T+"dagilimSiraliGetirDosya",g(t,"20261230","20261230"))).resultList||[];for(const x of L)for(const k in x)if(typeof x[k]=="number"){const o=S[k]??={n:0,ör:[]};o.n++;if(o.ör.length<4&&x[k]>20)o.ör.push(x.fonKodu+" "+x.fonUnvan.slice(0,50)+" "+x[k])}console.log("dağılım",t,L.length);await bek(800)}console.log(JSON.stringify(S,null,1));
// geçmiş hız: art arda 6 parça
for(const [a,z] of [["20220201","20220228"],["20230201","20230228"],["20240201","20240228"],["20250201","20250228"],["20260201","20260228"],["20261201","20261230"],["20200601","20200626"]]){const r=await p(T+"fonGnlBlgSiraliGetirDosya",g("YAT",a,z)),L=J(r).resultList||[];console.log(a,r.s,r.ms,L.length,new Set(L.map(x=>x.fonKodu)).size,new Set(L.map(x=>x.tarih)).size)}
// profil hız
let t0=Date.now(),ok=0;for(const k of ["AFT","MAC","TTE","IPB","YAY","TCD","NNF","GSP","HAI","ZPX30","GLDTR","AAJ"]){const r=await p(T+"fonProfilBilgiGetir",{fonKodu:k,dil:"TR"}),q=await p(T+"fonBilgiGetir",{fonKodu:k,dil:"TR"});ok++;const a=J(r).resultList?.[0]||{},b=J(q).resultList?.[0]||{};console.log(k,b.fonKategori,b.kategoriFonSay,a.tefasDurum,a.riskDegeri,a.fonSatisValor,a.fonGeriAlisValor,a.faizIcerigi,a.girisKomisyonu,a.cikisKomisyonu)}console.log("profil ms",Date.now()-t0);
// KAP PDR
const K="https://www.kap.org.tr/tr/",KH={Origin:"https://www.kap.org.tr",Referer:"https://www.kap.org.tr/tr/bildirim-sorgu"};
const M=new Map(),say={};for(let d=1;d<=16;d++){const s="2026-12-"+String(d).padStart(2,"0"),L=J(await p(K+"api/disclosure/funds/byCriteria",{fromDate:s,toDate:s},KH));if(!Array.isArray(L)){console.log(s,"yok");continue}let n=0;for(const x of L)if(/Portföy Dağılım/.test(x.subject||"")){n++;M.set(x.disclosureIndex,x)}console.log(s,L.length,n);await bek(400)}
const P=[...M.values()];console.log("PDR",P.length,"fon",new Set(P.map(x=>x.fundCode)).size);fs.writeFileSync("deneme/cikti/pdr.json",JSON.stringify(P.map(x=>[x.fundCode,x.disclosureIndex,x.year,x.period,x.publishDate,x.summary])));
const ist=["AFT","MAC","TTE","IPB","YAY","TCD","NNF","GSP","HAI","ZPX30","GLDTR","TI2","AFA","GUM","YAS","KRC","ICF","DBH","HVS","OBP","AAL","PHE","TLY","BIO","IJC"];
let i=0;for(const k of ist){const x=P.find(y=>y.fundCode==k);if(!x){console.log(k,"PDR yok");continue}
 const h=await p(K+"Bildirim/"+x.disclosureIndex,null,{...KH,Accept:"text/html"}),H=h.x.toString("utf8"),ids=[...new Set([...H.matchAll(/file\/download\/([0-9a-f]{32})/g)].map(m=>m[1]))],ids2=[...new Set([...H.matchAll(/objId\\?"\s*:\s*\\?"([0-9a-f]{32})/g)].map(m=>m[1]))];
 if(!i){fs.writeFileSync("deneme/cikti/bildirim.html.txt",H.slice(0,400000))}i++;
 const id=ids[0]||ids2[0];if(!id){console.log(k,x.disclosureIndex,h.s,h.n,h.ms,"dosya kimliği yok",H.match(/.{80}attachment.{200}/i)?.[0]);continue}
 const f=await p(K+"api/file/download/"+id,null,KH),b=f.x.indexOf("%PDF");console.log(k,x.disclosureIndex,h.ms,ids.length,ids2.length,f.s,f.n,f.ms,"pdf@",b,f.x.slice(0,12).toString("latin1").replace(/[^ -~]/g,"."));
 if(b<0)continue;fs.writeFileSync("/tmp/a.pdf",f.x.subarray(b));try{execFileSync("pdftotext",["-layout","/tmp/a.pdf","deneme/cikti/"+k+".txt"])}catch(e){console.log("pdftotext",e.message.slice(0,200))}}
