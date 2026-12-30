// Sürüm 189: filtre bildirimi için kripto ölçüleri → data/kripto/filtre.txt (biçim data/tarama.txt ile aynı; başlıkta sek/sk = grup).
// Evren ve ölçüler uygulamanın tarama ekranıyla aynıdır (son tamamlanan haftada en çok işlem gören 100 coin; hesap: olcu_cekirdek.mjs kcFKural).
// Haftalık ölçüler gecmis.json'dan, "yalnız bugün" ölçüleri tarama.txt'den gelir. İnternete çıkmaz.
import fs from "node:fs";import path from "node:path";import {pathToFileURL} from "node:url";import * as C from "./olcu_cekirdek.mjs";
const CIKTI=process.env.CIKTI||"data/kripto",oku=f=>JSON.parse(fs.readFileSync(path.join(CIKTI,f),"utf8"));
export function coz(t){const L=t.trimEnd().split("\n"),b=JSON.parse(L[0]),V={};for(const l of L.slice(1)){const j=l.indexOf("\t");V[l.slice(0,j)]=l.slice(j+2,-1).split(",").map(x=>x===""?null:+x)}return {b,V}}
export function uret(H,an,gunluk,bugun){C.KCV.an=an;C.KCV.gunluk=gunluk&&{...gunluk,i:new Map(gunluk.b.s.map((s,i)=>[s,i]))};
  // Günlük ölçüler: tarama.txt'deki adlar (uygulamada g1 = "son gün", haftalık g1 ile karışmasın diye gunluk1); 4 = yalnız bugün
  for(const k in C.KC_F_M)delete C.KC_F_M[k];for(const k in gunluk?.V||{})C.KC_F_M[k=="g1"?"gunluk1":k]=[k,1,"T","",1];
  const j=C.ksKrHafta(H,bugun)-1,T=[...C.KC_T_K],L=C.kcFKural(H,j,[["g8",">=",0],...Object.keys(C.KC_F_M).map(m=>[m,">=",0]),...T.map(m=>["_t",m,">=",0]),["_y","g12",">=",0,"sektor"]],[]);
  const sek=[...new Set(L.map(d=>d.sektor).filter(Boolean))].sort(),V={};for(const k of new Set(L.flatMap(d=>Object.keys(d)))){if(["s","sektor"].includes(k)||k.startsWith("_y|"))continue;const v=L.map(d=>typeof d[k]=="number"&&isFinite(d[k])?d[k]:null);if(v.some(x=>x!=null))V[k.startsWith("_t|")?k.slice(3)+"@t":k]=v}
  return {b:{v:1,hafta:H.t[j],s:L.map(d=>d.s),sek,sk:L.map(d=>sek.indexOf(d.sektor))},V}}
if(process.argv[1]&&import.meta.url==pathToFileURL(process.argv[1]).href){let g=null;try{g=coz(fs.readFileSync(path.join(CIKTI,"tarama.txt"),"utf8"));if(Date.now()-Date.parse(g.b.guncel)>4*864e5)g=null}catch(e){}
  const {b,V}=uret(oku("gecmis.json"),oku("analiz.json"),g),n=Object.keys(V).length;if(b.s.length<60||n<85)throw new Error("eksik: "+b.s.length+" coin, "+n+" ölçü");
  const s=JSON.stringify({...b,guncel:new Date().toISOString()})+"\n"+Object.keys(V).sort().map(k=>k+"\t["+V[k].map(v=>v==null||!isFinite(v)?"":+v.toPrecision(6)).join(",")+"]").join("\n")+"\n";fs.writeFileSync(path.join(CIKTI,"filtre.txt"),s);console.log(`kripto/filtre.txt: ${b.s.length} coin, ${n} ölçü, ${(s.length/1024).toFixed(0)} KB`)}
