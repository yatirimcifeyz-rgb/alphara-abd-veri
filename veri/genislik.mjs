// Piyasa genişliği (yerel dosyalardan, ağ yok) → data/genislik.json
//   Her işlem günü (son ~3 yıl): bugünkü S&P 500 üyelerinin kaçı 50 ve 200 günlük ortalamasının üstünde,
//   kaçı 52 haftalık zirvesinde / dibinde (%1 yakınında). Bugünkü üyelerle hesaplandığı için eski günlerde hafif hayatta kalma yanlılığı vardır.
import fs from "node:fs";import path from "node:path";
const CIKTI=process.env.CIKTI||"data",oku=f=>{try{return JSON.parse(fs.readFileSync(path.join(CIKTI,f),"utf8"))}catch(e){return null}};
export function genislik(seriler,gunSay=780){const G=new Map();
  for(const {t,c} of seriler){let s50=0,s200=0;const n=c.length;
    for(let i=0;i<n;i++){s50+=c[i];s200+=c[i];if(i>=50)s50-=c[i-50];if(i>=200)s200-=c[i-200];if(i<200)continue;
      let hi=-Infinity,lo=Infinity;for(let j=Math.max(0,i-251);j<=i;j++){if(c[j]>hi)hi=c[j];if(c[j]<lo)lo=c[j]}
      const v=G.get(t[i])||[0,0,0,0,0];v[0]+=c[i]>s50/50;v[1]+=c[i]>s200/200;v[2]+=c[i]>=hi*0.99;v[3]+=c[i]<=lo*1.01;v[4]++;G.set(t[i],v)}}
  const K=[...G.keys()].sort((a,b)=>a-b),mx=Math.max(...K.map(k=>G.get(k)[4]));
  return K.filter(k=>G.get(k)[4]>=mx*0.6).slice(-gunSay).map(k=>{const v=G.get(k);return [k,Math.round(v[0]/v[4]*1000)/10,Math.round(v[1]/v[4]*1000)/10,v[2],v[3],v[4]]})}
if(process.argv[1]&&process.argv[1].endsWith("genislik.mjs")){
  const M=oku("meta.json"),S=oku("son.json")?.h||{},dos=s=>s.replace(/[^A-Za-z0-9.-]/g,"_");if(!M?.liste){console.error("meta.json yok");process.exit(1)}
  const L=[];for(const h of M.liste){const f=dos(h.s),x=oku("f/"+f+".json");if(!x?.t)continue;const y=S[f]||{t:[],c:[]},t=x.t.concat(y.t),c=x.c.concat(y.c),T=[],C=[];
    for(let i=0;i<t.length;i++)if(c[i]!=null&&(!T.length||t[i]>T.at(-1))){T.push(t[i]);C.push(c[i])}if(C.length>210)L.push({t:T.slice(-1100),c:C.slice(-1100)})}
  const g=genislik(L);fs.writeFileSync(path.join(CIKTI,"genislik.json"),JSON.stringify({guncel:new Date().toISOString(),alan:["gun","ust50","ust200","zirve","dip","n"],g}));
  console.log(`Genişlik: ${L.length} hisse, ${g.length} gün, son: ${JSON.stringify(g.at(-1))}`)}
