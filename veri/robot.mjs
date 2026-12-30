// Alphara sunucusuna giden isteklerin kimliği (Sürüm 200). GitHub Actions'ta, işin "id-token: write" izni varsa GitHub'dan kısa ömürlü
// bir kimlik jetonu alınır ve bitmeden yenilenir; sunucu (bist-tarama/worker/robot.js) imzasını denetler. Saklanan bir anahtar yoktur.
// Aynı dosya bist-tarama ve alphara-abd-veri depolarında durur; ikisi birlikte değiştirilir.
export const API=process.env.API||"https://lingering-king-1c1d.yatirimcifeyz.workers.dev";
let jeton="",bitis=0,soz=null,uyari=0;
async function al(){const u=process.env.ACTIONS_ID_TOKEN_REQUEST_URL,k=process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;if(!u||!k)throw new Error("işin id-token izni yok");
  const r=await fetch(u+"&audience="+encodeURIComponent(new URL(API).origin),{headers:{Authorization:"Bearer "+k},signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error("HTTP "+r.status);
  const v=(await r.json()).value;bitis=JSON.parse(Buffer.from(v.split(".")[1],"base64url").toString()).exp*1000-60e3;return v}
// Yalnız Alphara adresine giden isteğe eklenir; başka adreste, GitHub dışında ya da jeton alınamazsa boş döner (istek yine denenir)
export async function robotBaslik(url){if(!String(url).startsWith(API+"/"))return {};
  if(Date.now()>bitis)try{jeton=await (soz??=al().finally(()=>{soz=null}))}catch(e){jeton="";if(!uyari++)console.log("Robot kimliği alınamadı: "+e.message)}
  return jeton?{Authorization:"Bearer "+jeton}:{}}
