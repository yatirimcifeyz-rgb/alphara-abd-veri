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
export function wikiCoz(html){const tablo=id=>{const m=html.match(new RegExp('<table[^>]*id="'+id+'"[\\s\\S]*?</table>'));return m?tabloCoz(m[0]):null};
  const C=tablo("constituents");if(!C)throw new Error("constituents tablosu yok");const bas=C.find(x=>x.th)?.h.map(x=>x.toLowerCase())||[];
  const ix=ad=>bas.findIndex(x=>x.includes(ad)),iS=ix("symbol"),iA=ix("security"),iSek=ix("gics sector"),iAlt=ix("sub-industry"),iT=ix("date added"),iC=ix("cik");
  const liste=C.filter(x=>!x.th&&x.h[iS]).map(x=>({s:x.h[iS].trim(),ad:x.h[iA]||"",sek:x.h[iSek]||"",alt:x.h[iAlt]||"",ek:tarihCoz(x.h[iT]),cik:(x.h[iC]||"").replace(/\D/g,"")||null}));
  const D=tablo("changes")||[],deg=[];
  for(const x of D){if(x.th)continue;const h=x.h;const t=tarihCoz(h[0]);if(!t)continue;deg.push({t,ekle:h[1]||null,ekleAd:h[2]||null,cikar:h[3]||null,cikarAd:h[4]||null,neden:h[5]||null})}
  return {liste,deg}}
