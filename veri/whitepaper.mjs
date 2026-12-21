// Alphara kripto whitepaper toplayıcı ve Türkçe çeviri (Sürüm 154; GitHub Actions, Node 20+, poppler-utils)
// Üretir (data/kripto/ altında):
//   bilgi.json    : coin başına künye (whitepaper bağlantısı, site, çıkış tarihi, algoritma, kategoriler, Türkçe tanım, elle yazılmış özet)
//   wp/SEMBOL.json: whitepaper metninin Türkçe makine çevirisi, paragraf paragraf ({p:[["b"|"p", metin]], url, tur, sayfa, kesildi})
// Kaynaklar: CoinGecko /coins/{id} (künye ve whitepaper bağlantısı), veri/kripto_wp.txt (elle doğrulanmış bağlantılar, önce denenir),
// veri/kripto_ozet.txt (elle yazılmış Türkçe özet), Google Translate gtx ucu (anahtarsız). PDF ilk 40 sayfa, metin en fazla ~60 bin karakter.
import fs from "node:fs";import path from "node:path";import {execFileSync} from "node:child_process";import os from "node:os";
const CIKTI=process.env.CIKTI||"data/kripto",SINIR=+(process.env.SINIR||100),SADECE_CEVIR=!!process.env.SADECE_CEVIR,ZORLA=process.env.ZORLA||"";
const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
const T0=Date.now(),hatalar=[],bekle=ms=>new Promise(r=>setTimeout(r,ms)),dk=()=>((Date.now()-T0)/60e3).toFixed(1)+" dk",SURE=+(process.env.SURE||40)*60e3;
const oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(CIKTI,f),"utf8"))}catch(e){return null}};
const yaz=(f,o)=>{const p=path.join(CIKTI,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(o))};
const txt=f=>{try{return fs.readFileSync(path.join("veri",f),"utf8").split("\n").map(l=>l.trim()).filter(l=>l&&!l.startsWith("#"))}catch(e){return []}};
const ELLE=Object.fromEntries(txt("kripto_wp.txt").map(l=>l.split("|").map(x=>x.trim())));
const OZ_ALAN=["yil","kurucu","amac","isleyis","token","arz"];
const OZET=Object.fromEntries(txt("kripto_ozet.txt").map(l=>{const [s,...a]=l.split("|").map(x=>x.trim());return [s,Object.fromEntries(OZ_ALAN.map((k,i)=>[k,a[i]&&a[i]!="—"?a[i]:null]).filter(x=>x[1]))]}));

async function getJ(url,den=3){let son="";for(let i=0;i<den;i++){try{const r=await fetch(url,{headers:{"User-Agent":UA,"Accept":"application/json"},signal:AbortSignal.timeout(30000)});
  if(r.ok)return await r.json();if(r.status==404)return null;son="HTTP "+r.status;if(r.status==429)await bekle(20000*(i+1))}catch(e){son=e.message}await bekle(3000*(i+1))}throw new Error(son)}
// ---------- Çeviri ----------
// Kota: Google 429 verirse bir kez beklenir, yine 429 ise bu çalışmada çeviri bırakılır (kalanlar sonraki çalışmada)
let KOTA=false,cevSay=0;
async function cevir1(q){if(KOTA)throw new Error("çeviri kotası doldu");if(Date.now()-T0>SURE)throw new Error("süre doldu");let k429=0;for(let i=0;i<3;i++){try{cevSay++;const r=await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=tr&dt=t",{method:"POST",
  headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8","User-Agent":UA},body:"q="+encodeURIComponent(q),signal:AbortSignal.timeout(30000)});
  if(r.ok){const j=await r.json();return (j?.[0]||[]).map(x=>x?.[0]||"").join("")}if(r.status==429){if(++k429>=2){KOTA=true;throw new Error("çeviri kotası doldu (429)")}await bekle(20000)}else console.log("    çeviri HTTP "+r.status)}catch(e){if(KOTA)throw e;console.log("    çeviri: "+e.message)}await bekle(2000*(i+1))}throw new Error("çeviri olmadı")}
// Özel adlar çevrilmesin ("Cosmos" → "Evren", "Tendermint" → "Nane" olmasın): çeviriden önce yer tutucuya çevrilir, sonra geri konur
const SABIT_AD=["Bitcoin","Ethereum","Cosmos","Tendermint","Solana","Polkadot","Cardano","Ouroboros","Avalanche","Chainlink","Uniswap","Aave","Filecoin","Monero","Zcash","Stellar","Ripple","Tezos","Celestia","Kaspa","Curve","Sui","Aptos","Move","Hedera","Hashgraph","Polygon","Arbitrum","Optimism","Starknet","Near","Nightshade","Gas","Ether","Lightning","Substrate","Parachain","Relay Chain","Merkle","Byzantine","Proof of Stake","Proof of Work","Proof of History","Sealevel","Tower BFT","Turbine","Gulf Stream","IBC","ABCI","DAG","GHOSTDAG","PHANTOM","Satoshi","Nakamoto","Bittensor","Yuma","Hyperliquid","TON","Telegram","Toncoin","Ledger","XRP","Interledger","Internet Computer","Canister","Chain Key","Stacks","Clarity","Algorand","Injective","Render","Sei","Monad","Ethena","Pyth","Jupiter","Raydium","LayerZero","Midnight","Canton","Daml","Dogecoin","Litecoin","Shiba Inu","Pepe","Tron","TRON"];
let KORU=[];const koruAyarla=(...ek)=>{KORU=[...new Set([...ek.filter(x=>x&&x.length>=3),...SABIT_AD])].sort((a,b)=>b.length-a.length)};
const rxKac=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const koru=t=>{let i=0;for(const w of KORU){t=t.replace(new RegExp("(^|[^A-Za-z0-9])("+rxKac(w)+")(?=[^A-Za-z0-9]|$)","g"),(m,a)=>a+"QZX"+KORU.indexOf(w)+"Q")}return t};
const coz=t=>t.replace(/QZX(\d+)Q/gi,(m,n)=>KORU[+n]??m);
// Paragrafları satır satır birleştirip ~4500 karakterlik paketlerle çevirir; satır yapısı korunur
async function cevirListe(L){const out=[];let paket=[];const gonder=async()=>{if(!paket.length)return;const t=coz(await cevir1(paket.map(koru).join("\n")));let p=t.split("\n");
    if(p.length!=paket.length){p=[];for(const x of paket){p.push(coz(await cevir1(koru(x))));await bekle(400)}}out.push(...p);paket=[];await bekle(300)};
  for(const x of L){if(paket.join("\n").length+x.length>4500)await gonder();paket.push(x.length>4500?x.slice(0,4500):x)}await gonder();return out}
// ---------- Metin çıkarma ----------
const varlik=s=>s.replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;|&rsquo;|&lsquo;/g,"'").replace(/&ldquo;|&rdquo;/g,'"').replace(/&mdash;/g,"—").replace(/&ndash;/g,"–").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));
function htmlMetin(h){h=h.replace(/<(script|style|noscript|svg|nav|footer|header|form|button)[\s\S]*?<\/\1>/gi," ").replace(/<!--[\s\S]*?-->/g," ");
  const m=h.match(/<(article|main)[\s\S]*<\/\1>/i);if(m&&m[0].length>3000)h=m[0];
  h=h.replace(/<h[1-6][^>]*>/gi,"\n\n§§").replace(/<\/h[1-6]>/gi,"\n\n").replace(/<(p|div|li|tr|br|section|blockquote|pre|table)[^>]*>/gi,"\n\n").replace(/<[^>]+>/g," ");
  return varlik(h).replace(/[ \t]+/g," ").replace(/\n /g,"\n")}
function mdMetin(h){return h.replace(/```[\s\S]*?```/g,"\n").replace(/!\[[^\]]*\]\([^)]*\)/g,"").replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/^#{1,6}\s*(.+)$/gm,"\n\n§§$1\n\n").replace(/^\s*[-*]\s+/gm,"\n\n• ").replace(/[*_`]{1,3}/g,"").replace(/<[^>]+>/g," ")}
function paragraflar(metin,pdf){
  let bl=metin.replace(/\r/g,"").replace(/\f/g,"\n\n").split(/\n\s*\n/);const P=[];
  for(let b of bl){let satir=b.split("\n").map(s=>s.trim()).filter(Boolean);if(!satir.length)continue;
    let t="";for(const s of satir){t=t?(t.endsWith("-")&&/^[a-z]/.test(s)?t.slice(0,-1)+s:t+" "+s):s}t=t.replace(/\s+/g," ").trim();
    const bas=t.startsWith("§§");if(bas)t=t.slice(2).trim();if(!t)continue;
    const harf=(t.match(/[A-Za-zÀ-ž]/g)||[]).length;if(harf<t.length*0.5||harf<3)continue;// formüller, tablolar, sayfa numaraları
    if(/^(page )?\d+( of \d+)?$/i.test(t))continue;
    const baslik=bas||t.length<90&&!/[.,;:]$/.test(t)&&/^([0-9]+(\.[0-9]+)*\.?\s+)?[A-Z]/.test(t)&&t.split(" ").length<=12&&satir.length<=2;
    P.push([baslik?"b":"p",t])}
  // PDF'te şekil/tablo etiketleri art arda kısa "başlıklar" olarak gelir: 3+ ardışık başlıktan numarasız olanlar atılır
  if(pdf){const num=t=>/^(\d+(\.\d+)*\.?\s+\S|[IVX]+\.\s)/.test(t);for(let i=0;i<P.length;){if(P[i][0]!="b"){i++;continue}let j=i;while(j<P.length&&P[j][0]=="b")j++;if(j-i>=3)for(let k=i;k<j;k++)if(!num(P[k][1]))P[k][0]="x";i=j}
    for(let i=P.length-1;i>=0;i--)if(P[i][0]=="x")P.splice(i,1)}
  // PDF'te bir cümle sayfa sonunda bölünür: küçük harfle başlayan paragrafı öncekine ekle
  const Q=[];for(const x of P){const o=Q.at(-1);if(pdf&&o&&o[0]=="p"&&x[0]=="p"&&/^[a-z(]/.test(x[1])&&!/[.!?:]$/.test(o[1]))o[1]+=" "+x[1];else Q.push(x)}
  // tekrar eden üst/alt bilgileri at (aynı satır 3+ kez)
  const say={};for(const x of Q)if(x[1].length<80)say[x[1]]=(say[x[1]]||0)+1;return Q.filter(x=>!(x[1].length<80&&say[x[1]]>=3))}
async function indir(url){const r=await fetch(url,{headers:{"User-Agent":UA,"Accept":"application/pdf,text/html,text/markdown,*/*"},redirect:"follow",signal:AbortSignal.timeout(60000)});
  if(!r.ok)throw new Error("HTTP "+r.status);const b=Buffer.from(await r.arrayBuffer());if(b.length>30e6)throw new Error("çok büyük");return {b,tip:r.headers.get("content-type")||"",son:r.url}}
// Bilinen barındırıcıları doğrudan indirilebilir bağlantıya çevir
function duzelt(u){u=u.trim();let m=u.match(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/(.+)$/);if(m)return `https://raw.githubusercontent.com/${m[1]}/${m[2]}`;
  m=u.match(/drive\.google\.com\/file\/d\/([^/]+)/);if(m)return `https://drive.google.com/uc?export=download&id=${m[1]}`;
  m=u.match(/docs\.google\.com\/document\/d\/([^/]+)/);if(m)return `https://docs.google.com/document/d/${m[1]}/export?format=txt`;return u}
async function wpCek(url){const {b,tip,son}=await indir(duzelt(url));let P,tur,sayfa=null;
  if(b.slice(0,5).toString()=="%PDF-"||/pdf/i.test(tip)){const f=path.join(os.tmpdir(),"wp.pdf");fs.writeFileSync(f,b);
    try{sayfa=+(execFileSync("pdfinfo",[f],{timeout:20000}).toString().match(/Pages:\s+(\d+)/)?.[1]||0)||null}catch(e){}
    const t=execFileSync("pdftotext",["-enc","UTF-8","-l","40",f,"-"],{maxBuffer:64e6,timeout:60000}).toString();P=paragraflar(t,true);tur="pdf"}
  else{const h=b.toString("utf8");const md=/markdown|text\/plain/.test(tip)||/\.(md|txt)(\?|$)/i.test(son)||/format=txt/.test(son);
    P=paragraflar(md?mdMetin(h):htmlMetin(h),false);tur=md?"metin":"html"}
  let n=0,kesildi=false;const Q=[];for(const x of P){if(n>60000){kesildi=true;break}Q.push(x);n+=x[1].length}
  if(sayfa>40)kesildi=true;
  const toplam=Q.filter(x=>x[0]=="p").reduce((a,x)=>a+x[1].length,0);if(toplam<1500)throw new Error("okunabilir metin yok ("+toplam+" karakter)");
  return {P:Q,tur,sayfa,kesildi,kar:n}}

// ---------- Ana akış ----------
// Deneme: TEST_URL=... node veri/whitepaper.mjs (sadece metni çıkarır, çevirmez)
if(process.env.TEST_URL){koruAyarla(...(process.env.TEST_KORU||"").split(","));const r=await wpCek(process.env.TEST_URL);if(process.env.TEST_CEVIR){const t0=Date.now(),tr=await cevirListe(r.P.map(p=>p[1]));console.log("çeviri",tr.length,"/",r.P.length,((Date.now()-t0)/1000).toFixed(0)+" sn",cevSay+" istek");tr.slice(0,8).forEach(x=>console.log(" > "+x.slice(0,140)))}console.log(r.tur,r.sayfa,r.kesildi,r.kar,r.P.length);r.P.slice(0,+(process.env.TEST_N||25)).forEach(p=>console.log(p[0]+" | "+p[1].slice(0,160)));process.exit(0)}
const meta=oku("meta.json");if(!meta?.liste?.length){console.error("meta.json yok");process.exit(1)}
const B=oku("bilgi.json")?.h||{},EN=oku("wp/_en.json")||{};for(const [s,t] of Object.entries(EN))if(B[s])B[s].enTanim=t;
const simdi=Date.now(),zorla=new Set(ZORLA.split(",").filter(Boolean));
let cg=0,wpYeni=0;
const kaydetB=()=>{yaz("bilgi.json",{guncel:new Date().toISOString(),h:Object.fromEntries(Object.entries(B).map(([s,{enTanim,...o}])=>[s,{...o,oz:OZET[s]||null}]))});
  yaz("wp/_en.json",Object.fromEntries(Object.entries(B).filter(x=>x[1].enTanim).map(([s,o])=>[s,o.enTanim])))};
const sira=(SADECE_CEVIR?meta.liste.filter(x=>B[x.s]):meta.liste).slice().sort((a,b)=>((B[a.s]?.t||0)-(B[b.s]?.t||0)));// en eski/eksik önce
for(const x of sira){if(Date.now()-T0>SURE){hatalar.push("süre doldu, kalanlar sonraki çalışmada");break}
  const o=B[x.s]||{};o.id=x.id;o.ad=x.ad;koruAyarla(x.ad,x.s.length>=3?x.s:null,...x.ad.split(/\s+/).filter(w=>/^[A-Z][a-z]{3,}/.test(w)));
  // 1) künye (30 günde bir)
  if(!SADECE_CEVIR&&(!o.t||simdi-o.t>30*864e5||zorla.has(x.s)||!o.enTanim&&!o.tanim&&!o.tanimYok)){if(cg>=SINIR)continue;
    try{const j=await getJ(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(x.id)}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false&sparkline=false`);cg++;
      if(j){const L=j.links||{};o.cgWp=(L.whitepaper||"").trim()||null;o.site=(L.homepage||[]).find(Boolean)||null;o.gen=j.genesis_date||null;o.algo=j.hashing_algorithm||null;
        o.kat=(j.categories||[]).filter(Boolean).slice(0,6);o.kaynak=(L.repos_url?.github||[]).find(Boolean)||null;
        const en=(j.description?.en||"").replace(/<[^>]+>/g,"").replace(/\r/g,"").trim();o.tanimYok=en?undefined:1;
        if(en&&en!=o.enTanim){o.tanim=null;o.enTanim=en}if(en&&!o.tanim&&!KOTA){try{o.tanim=(await cevirListe(en.split(/\n\s*\n/).map(s=>s.replace(/\s+/g," ").trim()).filter(Boolean).slice(0,12))).join("\n\n");o.enTanim=en}catch(e){hatalar.push(x.s+" tanım çevirisi: "+e.message)}}
        o.t=simdi}}catch(e){hatalar.push(x.s+" CoinGecko: "+e.message)}
    await bekle(9000)}
  // 2) whitepaper: önce elle doğrulanmış bağlantı, sonra CoinGecko'nunki
  const adaylar=[...new Set([ELLE[x.s],o.cgWp].filter(u=>u&&/^https?:\/\//.test(u)))];o.wp=adaylar[0]||null;
  // İki adım: (a) metni çıkar → wp_en/SEMBOL.json (İngilizce, her zaman), (b) Türkçeye çevir → wp/SEMBOL.json.
  // Google çevirisi GitHub Actions IP'lerinde çabuk kotaya takılıyor; çeviri kalırsa sonraki çalışmada (ya da SADECE_CEVIR=1 ile başka bir makinede) tamamlanır.
  let W=oku("wp/"+x.s+".json"),E=oku("wp_en/"+x.s+".json");const hataYeni=o.wpHata&&simdi-o.wpHataT<14*864e5&&o.wpDen==adaylar.join(" ");
  if(!SADECE_CEVIR&&adaylar.length&&(zorla.has(x.s)||!hataYeni&&!adaylar.includes((E||W)?.url))){
    let ok=false,son="";for(const u of adaylar){try{const r=await wpCek(u);E={s:x.s,ad:x.ad,url:u,tur:r.tur,sayfa:r.sayfa,kesildi:r.kesildi,t:simdi,p:r.P};yaz("wp_en/"+x.s+".json",E);
        o.wp=u;o.wpKar=r.kar;delete o.wpHata;ok=true;console.log(`  ${x.s}: ${r.tur} ${r.sayfa||""} ${r.P.length} paragraf, ${r.kar} karakter · ${dk()}`);break}catch(e){son=u+": "+e.message}}
    // geçici hatalar (429, 5xx, zaman aşımı) bir sonraki çalışmada yeniden denenir; kalıcı hatalar 14 gün beklenir
    if(!ok){o.wpHata=son;o.wpHataT=/HTTP (429|5\d\d)|aborted|timeout|fetch failed|zaman/i.test(son)?0:simdi;o.wpDen=adaylar.join(" ");hatalar.push(x.s+" whitepaper: "+son)}}
  if(E&&(!W||W.url!=E.url||W.t<E.t)&&!KOTA){try{const tr=await cevirListe(E.p.map(p=>p[1]));W={...E,p:E.p.map((p,i)=>[p[0],tr[i]||p[1]]),tc:Date.now()};yaz("wp/"+x.s+".json",W);wpYeni++;console.log(`  ${x.s}: çevrildi · ${dk()}`)}catch(e){if(!KOTA)hatalar.push(x.s+" çeviri: "+e.message)}}
  if(SADECE_CEVIR&&o.enTanim&&!o.tanim&&!KOTA){try{o.tanim=(await cevirListe(o.enTanim.split(/\n\s*\n/).map(s=>s.replace(/\s+/g," ").trim()).filter(Boolean).slice(0,12))).join("\n\n")}catch(e){}}
  if(W)o.wp=W.url;o.wpDurum=W?"tr":adaylar.length||E?"link":"yok";o.wpEn=E&&!W?1:undefined;
  o.oz=OZET[x.s]||null;B[x.s]=o;kaydetB()}
// Listeden çıkanların künyesi kalsın (takip listesinde olabilir); elle özeti güncelle
for(const [s,o] of Object.entries(B))o.oz=OZET[s]||null;
kaydetB();if(KOTA)hatalar.unshift("Google çeviri kotası doldu; kalan whitepaperlar sonraki çalışmada");
const d={tr:0,link:0,yok:0};for(const o of Object.values(B))d[o.wpDurum||"yok"]=(d[o.wpDurum||"yok"]||0)+1;
console.log(`Bitti · CoinGecko ${cg} istek · ${wpYeni} yeni whitepaper · Türkçe ${d.tr}, sadece bağlantı ${d.link}, yok ${d.yok} · ${dk()}`);hatalar.slice(0,60).forEach(h=>console.log("  ! "+h));
