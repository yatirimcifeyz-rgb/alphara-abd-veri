import fs from "node:fs";import zlib from "node:zlib";
const UA=process.env.SEC_UA,D="veri/gecici/cikti/";fs.mkdirSync(D,{recursive:true});const bekle=ms=>new Promise(r=>setTimeout(r,ms)),log=[];
const M=JSON.parse(fs.readFileSync("data/meta.json","utf8")),CIK={};
for(const f of fs.readdirSync("data/t")){const t=JSON.parse(fs.readFileSync("data/t/"+f));if(t.cik)CIK[f.replace(".json","")]=t.cik}
const TAG=["EntityCommonStockSharesOutstanding","CommonStockSharesOutstanding","NumberOfSharesOutstanding","WeightedAverageNumberOfDilutedSharesOutstanding","WeightedAverageNumberOfSharesOutstandingBasic","AdjustedWeightedAverageShares","WeightedAverageShares","NetIncomeLoss","EarningsPerShareDiluted","EarningsPerShareBasic","Assets","StockholdersEquity","Equity"];
const O={},L=Object.entries(CIK);let i=0;await Promise.all([0,1,2].map(async()=>{while(i<L.length){const [s,c]=L[i++],t0=Date.now();try{const r=await fetch("https://data.sec.gov/api/xbrl/companyfacts/CIK"+String(c).padStart(10,"0")+".json",{headers:{"User-Agent":UA},signal:AbortSignal.timeout(60000)});if(!r.ok)throw new Error(r.status);const F=await r.json(),o={cik:F.cik,entityName:F.entityName,facts:{}};
  for(const ns in F.facts)for(const t of TAG)if(F.facts[ns][t]){((o.facts[ns]||={})[t]={units:{}});for(const u in F.facts[ns][t].units)o.facts[ns][t].units[u]=F.facts[ns][t].units[u].map(({start,end,val,accn,form,filed})=>({start,end,val,accn,form,filed}))}
  O[s]=o}catch(e){log.push(s+": "+e.message)}await bekle(Math.max(0,350-(Date.now()-t0)))}}));
fs.writeFileSync(D+"pay.json.gz",zlib.gzipSync(JSON.stringify(O),{level:9}));
try{const r=await fetch("https://api.nasdaq.com/api/screener/stocks?tableonly=true&download=true",{headers:{"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36","Accept":"application/json"},signal:AbortSignal.timeout(60000)});const j=await r.json();const R=(j.data?.rows||j.data?.table?.rows||[]).map(x=>[x.symbol,x.lastsale,x.marketCap]);log.push("nasdaq "+r.status+" "+R.length);fs.writeFileSync(D+"nasdaq.json",JSON.stringify(R))}catch(e){log.push("nasdaq "+e.message)}
fs.writeFileSync(D+"log.txt",Object.keys(O).length+"\n"+log.join("\n"));
