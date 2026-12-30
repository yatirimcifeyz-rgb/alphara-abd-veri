// Geçici: kaynakların yanıt süresi (yalnız süre yazılır, veri yazılmaz)
const S="AKBNK GARAN THYAO ASELS EREGL KCHOL SAHOL TUPRS BIMAS SISE FROTO TOASO PETKM ARCLK TCELL TTKOM PGSUS EKGYO KRDMD ENKAI HEKTS SASA GUBRF ALARK VESTL MGROS ULKER DOHOL OYAKC CIMSA AEFES TAVHL ODAS SOKMA AKSEN ISCTR YKBNK HALKB VAKBN TSKB OTKAR LOGO AYGAZ BRISA DOAS ALBRK SKBNK ZOREN KARSN GOZDE".split(" ");
const UA={"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",Accept:"application/json"};
const d=t=>{const x=new Date(t);return String(x.getUTCDate()).padStart(2,"0")+"-"+String(x.getUTCMonth()+1).padStart(2,"0")+"-"+x.getUTCFullYear()};
const isy=s=>`https://www.isyatirim.com.tr/_layouts/15/Isyatirim.Website/Common/Data.aspx/HisseTekil?hisse=${s}&startdate=${d(Date.now()-45*864e5)}&enddate=${d(Date.now())}`;
const yah=s=>`https://query1.finance.yahoo.com/v8/finance/chart/${s}.IS?range=1y&interval=1d&events=div%7Csplit&includeAdjustedClose=false`;
async function tur(ad,u,n){const L=[],K={};let i=0;const t0=Date.now();await Promise.all(Array.from({length:n},async()=>{while(i<S.length){const s=S[i++],t=Date.now();try{const r=await fetch(u(s),{headers:UA,signal:AbortSignal.timeout(40000)});await r.arrayBuffer();K[r.status]=(K[r.status]||0)+1}catch(e){K[e.name]=(K[e.name]||0)+1}L.push(Date.now()-t)}}));
L.sort((a,b)=>a-b);console.log(ad,"es",n,"toplam sn",((Date.now()-t0)/1e3).toFixed(1),"p50",L[L.length>>1],"p90",L[Math.floor(L.length*.9)],"maks",L.at(-1),JSON.stringify(K))}
console.log(new Date().toISOString());
for(const n of [6,12,24])await tur("isy",isy,n);for(const n of [6,24])await tur("yahoo",yah,n);await tur("isy tekrar",isy,6);
