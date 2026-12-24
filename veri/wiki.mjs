// Wikipedia "List of S&P 500 companies" sayfasının HTML tablolarını çözer
const temiz=h=>h.replace(/<sup[\s\S]*?<\/sup>/g,"").replace(/<br\s*\/?>/g," ").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&#160;|&nbsp;/g," ").replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g," ").trim();
const AYLAR={january:1,february:2,march:3,april:4,may:5,june:6,july:7,august:8,september:9,october:10,november:11,december:12};
export function tarihCoz(s){s=(s||"").trim();let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return `${m[1]}-${m[2]}-${m[3]}`;
  m=s.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);if(m&&AYLAR[m[1].toLowerCase()])return `${m[3]}-${String(AYLAR[m[1].toLowerCase()]).padStart(2,"0")}-${m[2].padStart(2,"0")}`;
  m=s.match(/^(\d{4})$/);if(m)return m[1]+"-01-01";return null}
// HTML tablosunu satır/hücre dizisine çevirir; rowspan'li hücreler alt satırlara kopyalanır
export function tabloCoz(html){const satir=[],bekleyen=[];for(const tr of html.match(/<tr[\s\S]*?<\/tr>/g)||[]){const hucre=[];let k=0;const re=/<t([dh])([^>]*)>([\s\S]*?)<\/t[dh]>/g;let m;const ham=[];while((m=re.exec(tr)))ham.push(m);
    let j=0;const yerlestir=()=>{while(bekleyen[k]&&bekleyen[k].n>0){hucre[k]=bekleyen[k].v;bekleyen[k].n--;k++}};
    for(const m of ham){yerlestir();const rs=+(m[2].match(/rowspan="?(\d+)/)?.[1]||1),cs=+(m[2].match(/colspan="?(\d+)/)?.[1]||1),v=temiz(m[3]);
      for(let c=0;c<cs;c++){hucre[k]=v;if(rs>1)bekleyen[k]={v,n:rs-1};k++}j++}yerlestir();satir.push({th:ham.length&&ham.every(x=>x[1]=="h"),h:hucre})}return satir}
export function wikiCoz(html){const T=(html.match(/<table[\s\S]*?<\/table>/g)||[]).map(t=>({id:(t.match(/<table[^>]*id="([^"]+)"/)||[])[1]||"",S:tabloCoz(t)}));
  const bas=S=>S.filter(x=>x.th).map(x=>x.h.join(" ").toLowerCase()).join(" ");
  const C=(T.find(t=>t.id=="constituents")||T.find(t=>/symbol/.test(bas(t.S))&&/gics sector/.test(bas(t.S))))?.S;if(!C)throw new Error("constituents tablosu yok ("+T.map(t=>t.id||"?").join(",")+")");
  const b0=C.find(x=>x.th)?.h.map(x=>x.toLowerCase())||[];
  const ix=ad=>b0.findIndex(x=>x.includes(ad)),iS=ix("symbol"),iA=ix("security"),iSek=ix("gics sector"),iAlt=ix("sub-industry"),iT=ix("date added"),iC=ix("cik");
  const liste=C.filter(x=>!x.th&&x.h[iS]).map(x=>({s:x.h[iS].trim(),ad:x.h[iA]||"",sek:x.h[iSek]||"",alt:x.h[iAlt]||"",ek:tarihCoz(x.h[iT]),cik:(x.h[iC]||"").replace(/\D/g,"")||null}));
  const D=(T.find(t=>t.id=="changes")||T.find(t=>t.S!==C&&/added/.test(bas(t.S))&&/removed/.test(bas(t.S))))?.S||[],deg=[];
  for(const x of D){const h=x.h;const t=tarihCoz(h[0]);if(!t||x.th)continue;deg.push({t,ekle:h[1]||null,ekleAd:h[2]||null,cikar:h[3]||null,cikarAd:h[4]||null,neden:h[5]||null})}
  return {liste,deg,tablolar:T.map(t=>t.id+":"+t.S.length+":"+bas(t.S).slice(0,80))}}
// Sadece değişiklik tablosu (başlığında "added" ve "removed" geçen herhangi bir tablo)
export function degisimCoz(html){const T=(html.match(/<table[\s\S]*?<\/table>/g)||[]).map(t=>tabloCoz(t)),bas=S=>S.filter(x=>x.th).map(x=>x.h.join(" ").toLowerCase()).join(" ");const deg=[];
  for(const S of T){if(!(/added/.test(bas(S))&&/removed/.test(bas(S))))continue;for(const x of S){const h=x.h,t=tarihCoz(h[0]);if(!t||x.th)continue;deg.push({t,ekle:h[1]||null,ekleAd:h[2]||null,cikar:h[3]||null,cikarAd:h[4]||null,neden:h[5]||null})}}
  return {deg:deg.sort((a,b)=>b.t.localeCompare(a.t))}}

// Nasdaq 100 (Wikipedia "Nasdaq-100"): üye tablosunda sektörler ICB sınıflamasıyla; uygulama GICS kullandığı için adlar çevrilir
const ICB_GICS={"technology":"Information Technology","telecommunications":"Communication Services","health care":"Health Care","financials":"Financials","finance":"Financials","real estate":"Real Estate","consumer discretionary":"Consumer Discretionary","consumer staples":"Consumer Staples","industrials":"Industrials","basic materials":"Materials","energy":"Energy","utilities":"Utilities"};
export const icbGics=k=>ICB_GICS[(k||"").trim().toLowerCase()]||(k||"").trim();
// Şirket aynı, kod değişmiş: çıkış satırındaki eski kod, fiyatı bulunan bugünkü koda çevrilir
export const NDX_AD={NLOK:"GEN",MYL:"VTRS",DISCA:"WBD",CTRP:"TCOM",FI:"FISV",FB:"META",PCLN:"BKNG"};
export function ndxCoz(html){const T=(html.match(/<table[\s\S]*?<\/table>/g)||[]).map(tabloCoz),bas=S=>(S.find(x=>x.th)?.h||S[0]?.h||[]).map(x=>(x||"").toLowerCase());
  const uygun=S=>{const b=bas(S);return b.some(x=>/ticker|symbol/.test(x))&&b.some(x=>/company|security/.test(x))&&b.some(x=>/icb|gics|industry|sector/.test(x))},C=T.find(uygun)||[];
  const b=bas(C),ix=r=>b.findIndex(x=>r.test(x)),iS=ix(/ticker|symbol/),iA=ix(/company|security/),iSek=ix(/industry|gics sector/),iAlt=ix(/subsector|sub-industry/);
  const liste=C.filter(x=>/^[A-Z][A-Z.]{0,5}$/.test((x.h[iS]||"").trim())).map(x=>{return {s:x.h[iS].trim(),ad:x.h[iA]||"",sek:icbGics(x.h[iSek]),alt:x.h[iAlt]||""}});
  const kod=s=>{s=(s||"").trim();return NDX_AD[s]||s||null};
  return {liste,tablolar:T.map(S=>S.length+":"+bas(S).join(",").slice(0,70)),deg:degisimCoz(html).deg.map(x=>({...x,ekle:kod(x.ekle),cikar:kod(x.cikar)}))}}
