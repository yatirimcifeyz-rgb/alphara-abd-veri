import {degisimCoz} from "./wiki.mjs";
const UA={"User-Agent":"AlpharaVeri/1.0 (kisisel kullanim; S&P 500 listesi)"};const W="https://en.wikipedia.org/w/api.php?format=json&formatversion=2&";
const g=async u=>(await fetch(u,{headers:UA})).json();
const ara=await g(W+"action=query&list=search&srlimit=8&srsearch="+encodeURIComponent("S&P 500 changes added removed components"));
const ad=[...new Set(["Selected changes to the list of S&P 500 components","List of S&P 500 changes",...(ara?.query?.search||[]).map(x=>x.title)])];
for(const a of ad){try{const j=await g(W+"action=parse&prop=text&page="+encodeURIComponent(a));const r=degisimCoz(j?.parse?.text||"");console.log("SONUC",a,r.deg.length,JSON.stringify(r.deg.slice(0,2)))}catch(e){console.log("SONUC",a,"yok",e.message)}}
const j=await g("https://en.wikipedia.org/w/api.php?action=parse&page=List_of_S%26P_500_companies&prop=sections&format=json&formatversion=2");console.log("SONUC bolumler",JSON.stringify((j.parse?.sections||[]).map(s=>s.line)));
