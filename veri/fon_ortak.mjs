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
// "Dosya" uçları dakikada en çok 6 istek kabul ediyor (ölçüldü); sınırı aşmadan sırayla istenir
const SON = []; async function sira() { for (;;) { while (SON.length && Date.now() - SON[0] > 61500) SON.shift(); if (SON.length < 6) { SON.push(Date.now()); return; } await bekle(SON[0] + 61600 - Date.now()); } }
export async function tefas(yol, govde, { bosOlur = 0, dene = 5 } = {}) {
  for (let i = 0; i < dene; i++) {
    let bek = 1500 * (i + 1); if (/Dosya$/.test(yol)) await sira();
    try {
      const r = await fetch("https://www.tefas.gov.tr/api/funds/" + yol, { method: "POST", headers: { "User-Agent": UA, Accept: "application/json, text/plain, */*", "Accept-Language": "tr-TR,tr;q=0.9", "Content-Type": "application/json", Origin: "https://www.tefas.gov.tr", Referer: "https://www.tefas.gov.tr/" }, body: JSON.stringify(govde), signal: AbortSignal.timeout(60000) });
      if (r.status == 429) bek = Math.min(120, +r.headers.get("retry-after") || 61) * 1000;
      if (!r.ok) throw new Error("HTTP " + r.status);
      const L = (await r.json()).resultList;
      if (L?.length || bosOlur && i >= bosOlur) return L || [];
      if (i >= 2 && L) return [];
    } catch (e) { if (i == dene - 1) throw new Error("TEFAS " + yol + ": " + (e.cause?.code || e.message)); }
    await bekle(bek);
  }
  return [];
}
export const aralik = (tip, a, z) => ({ dil: "TR", fonTipi: tip, sfonTurKod: null, fonKod: null, fonGrup: null, fonTurKod: null, fonUnvanTip: null, kurucuKod: null, basTarih: gs(a).replace(/-/g, ""), bitTarih: gs(z).replace(/-/g, ""), fonTurAciklama: null });

// Günlük kuyruk: gun.json {kes,guncel,t,ad} + gun/HARF.json {KOD:[tip,[fiyat],[pay],[yatırımcı]]} (uygulama yalnız gereken harfi indirir)
export function gunOku() { const G = oku("gun.json", null); if (!G) return null; G.f = {}; for (const x of fs.readdirSync(KOK + "gun")) Object.assign(G.f, oku("gun/" + x, {})); return G; }
export function gunYaz({ f, ...G }) { const H = {}; for (const k in f) (H[k[0]] ??= {})[k] = f[k]; for (const h in H) yaz("gun/" + h + ".json", H[h]); yaz("gun.json", G); }
// Bir fonun bütün fiyat serisi [[gün, fiyat]] ve aylık özeti
export function seri(k, G, E = oku("f/" + k + ".json", null)) {
  const S = []; if (E) { let g = E.g0; E.g.forEach((d, i) => { g += d; S.push([g, E.p[i]]); }); } const q = G.f[k], son = S.at(-1); let r = 1;
  if (q) { const i0 = son ? G.t.indexOf(son[0]) : -1; if (i0 >= 0 && q[1][i0]) r = son[1] / q[1][i0]; let o = null; G.t.forEach((g, i) => { const p = q[1][i]; if (p == null || son && g <= son[0]) { if (p != null) o = [p, q[2][i]]; return; }
    if (o) { const a = p / o[0], b = q[2][i] / o[1]; if ((a < 0.6 || a > 1.67) && b > 0 && a * b > 0.85 && a * b < 1.18) r /= a; } o = [p, q[2][i]]; S.push([g, p * r]); }); }
  return { S, E };
}
