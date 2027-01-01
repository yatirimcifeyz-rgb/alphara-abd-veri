// Yatırım fonu işlerinin ortak parçaları: TEFAS istekleri, gün sayısı, dosya yolları.
import fs from "node:fs";
export const KOK = "data/fon/", TIP = ["YAT", "EMK", "BYF"];
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
export const bekle = ms => new Promise(r => setTimeout(r, ms));
export const oku = (f, y) => { try { return JSON.parse(fs.readFileSync(KOK + f, "utf8")); } catch (e) { return y; } };
export const yaz = (f, v) => { fs.mkdirSync((KOK + f).replace(/\/[^/]*$/, ""), { recursive: true }); fs.writeFileSync(KOK + f, typeof v == "string" ? v : JSON.stringify(v)); };
export const gun = s => Math.round(Date.parse(s + "T00:00:00Z") / 864e5), gs = g => new Date(g * 864e5).toISOString().slice(0, 10);
export const bugun = () => Math.floor((Date.now() + 3 * 36e5) / 864e5);
// Anlamlı basamağa yuvarlar (dosyalar küçük kalsın)
export const ab = (v, n = 6) => v == null || !isFinite(v) ? null : +(+v).toPrecision(n);
// TEFAS yoğunlukta boş liste ya da bağlantı hatası döndürebiliyor; boş yanıt da yeniden denenir
export async function tefas(yol, govde, { bosOlur = 0, dene = 5 } = {}) {
  for (let i = 0; i < dene; i++) {
    try {
      const r = await fetch("https://www.tefas.gov.tr/api/funds/" + yol, { method: "POST", headers: { "User-Agent": UA, Accept: "application/json, text/plain, */*", "Accept-Language": "tr-TR,tr;q=0.9", "Content-Type": "application/json", Origin: "https://www.tefas.gov.tr", Referer: "https://www.tefas.gov.tr/" }, body: JSON.stringify(govde), signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const L = (await r.json()).resultList;
      if (L?.length || bosOlur && i >= bosOlur) return L || [];
      if (i >= 2 && L) return [];
    } catch (e) { if (i == dene - 1) throw new Error("TEFAS " + yol + ": " + (e.cause?.code || e.message)); }
    await bekle(1500 * (i + 1));
  }
  return [];
}
export const aralik = (tip, a, z) => ({ dil: "TR", fonTipi: tip, sfonTurKod: null, fonKod: null, fonGrup: null, fonTurKod: null, fonUnvanTip: null, kurucuKod: null, basTarih: gs(a).replace(/-/g, ""), bitTarih: gs(z).replace(/-/g, ""), fonTurAciklama: null });
