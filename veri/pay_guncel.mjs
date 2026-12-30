// Piyasa değeri, borsanınkinden (Nasdaq) %30'dan çok sapan şirketlerde son bilançodan sonraki gerçek hisse sayısı (veri.yml: sec.mjs'ten hemen sonra).
// Borsanın sayısı tek başına yeterli değildir (WMB ve FOX'ta yanlış); yalnız ikinci bir belgeyle doğrulanırsa kullanılır:
//  "sinif"    : son 10-Q/10-K kapağındaki pay sınıflarının toplamı borsanınkini tutuyor ve en büyük sınıf tek başına bile bizim sayımızdan çok büyük (SKYD).
//               Son dönemin sayısı düzeltilir; bütün oranlar bunu kullanır.
//  "birlesme" : rapordan sonra tamamlanan ve endeks değişiklik notunda adı geçen satın alma (KMB, Kenvue). Yalnız piyasa değeri düzeltilir; F/K gibi oranlar
//               satın alınan şirketin kârı henüz tabloda olmadığı için eski sayıyla kalır. t/KOD.json payGuncel: [gün, sayı].
// Üretir: data/pay_guncel.json {KOD:{tur,d,v,neden}} · t/KOD.json ve temel.json yerinde değişir
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { temelOzet } from "./sec.mjs";
const GUN = 864e5, uy = (a, b, k) => a > 0 && b > 0 && a / b < k && b / a < k, ad = s => s.replace(/[^A-Za-z0-9.-]/g, "_");
// Rapor kapağındaki hisse sayıları, sınıf sınıf: {gun, sinif: [sayı]} (aynı sınıf iki kez yazılmışsa bir kez sayılır)
export function kapakSinif(xml) {
  const C = new Map(); for (const m of xml.matchAll(/<(?:\w+:)?context\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/(?:\w+:)?context>/g)) C.set(m[1], { b: [...m[2].matchAll(/<(?:\w+:)?explicitMember\b[^>]*>\s*([^<\s]+)/g)].map(x => x[1]).sort().join("|"), g: m[2].match(/<(?:\w+:)?(?:instant|endDate)>\s*(\d{4}-\d\d-\d\d)/)?.[1] || "" });
  const S = new Map(); let gun = ""; for (const m of xml.matchAll(/<dei:EntityCommonStockSharesOutstanding\b([^>]*)>\s*([\d.eE+]+)\s*</g)) { const c = C.get(m[1].match(/contextRef="([^"]+)"/)?.[1]); if (!c || !(+m[2] > 0)) continue; S.set(c.b, +m[2]); if (c.g > gun) gun = c.g; }
  // Boyutsuz toplam satırı varsa sınıflarla birlikte iki kez sayılmaz
  if (S.size > 1) S.delete(""); return { gun, sinif: [...S.values()] };
}
export const sinifUygun = (K, bizim, borsa) => { const t = K.sinif.reduce((p, x) => p + x, 0); return uy(t, borsa, 1.03) && Math.max(...K.sinif) > bizim * 1.3 ? Math.round(t) : null; };
// "[S&P 500 constituent] Kimberly-Clark acquired Kenvue." gibi, son rapordan sonraki endeks değişikliği. Ad tam eşleşmeli: "Merck KGaA acquired…" Merck & Co. değildir
export function birlesme(h, deg, sonBilanco) {
  const kis = s => s.replace(/&amp;/g, "&").replace(/[.,]/g, "").replace(/\s+(&\s*)?(Co|Inc|Corp|Corporation|Company|plc|Ltd|Holdings?|Group)\b/gi, "").replace(/\s+/g, " ").trim().toLowerCase(), a = kis(h.ad); if (a.length < 3) return null;
  return deg.find(x => { const m = x.t > sonBilanco && x.cikar && (x.neden || "").match(/^(?:the )?(?:S&(?:amp;)?P \d+ constituent )?(.+?) (?:has )?(?:acquired|completed (?:its |the )?acquisition of) /i); return m && kis(m[1]) == a; }) || null;
}

if (process.argv[1] && import.meta.url == pathToFileURL(process.argv[1]).href) {
  const D = process.env.CIKTI || "data", oku = f => { try { return JSON.parse(fs.readFileSync(path.join(D, f), "utf8")); } catch (e) { return null; } }, yaz = (f, o) => fs.writeFileSync(path.join(D, f), JSON.stringify(o)), UA = process.env.SEC_UA || "AlpharaVeri iletisim@example.com";
  const al = async (u, t = "json") => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(60000) }); if (r.ok) return await r[t](); if (r.status == 404) return null; } catch (e) { } await new Promise(z => setTimeout(z, 1500 * (i + 1))); } return null; };
  const M = oku("meta.json"), B = oku("borsa_pay.json")?.h || {}, OZ = oku("ozet.json").h, TM = oku("temel.json"), eski = oku("pay_guncel.json") || {}, yeni = {}, L = [...new Map([...M.liste, ...(M.ndx?.liste || [])].map(h => [h.s, h])).values()], deg = [...M.deg, ...(M.ndx?.deg || [])];
  for (const h of L) {
    const f = ad(h.s), t = oku("t/" + f + ".json"), x = t && [...(t.a.OrdinarySharesNumber || []), ...(t.q.OrdinarySharesNumber || [])].sort((a, b) => a[0].localeCompare(b[0])).at(-1); if (!x || !(B[h.s] > 0) || !h.cik) continue;
    const bol = oku("f/" + f + ".json")?.b || [], c = bol.filter(b => b[0] * GUN > Date.parse(x[0])).reduce((p, b) => p * b[1] / b[2], 1), biz = x[1] * c, tut = (tur, d, v, neden) => {
      if (tur == "sinif") for (const k of ["q", "a"]) for (const z of t[k].OrdinarySharesNumber || []) if (z[0] == x[0]) z[1] = v / c;
      if (tur == "birlesme") t.payGuncel = [d, v];
      yaz("t/" + f + ".json", t); yeni[h.s] = { tur, d, v, neden, donem: x[0], eski: Math.round(eski[h.s]?.donem == x[0] ? eski[h.s].eski : biz) }; const z = temelOzet(t, OZ[f]?.[0], bol); if (z) TM.h[h.s] = z; console.log(`${h.s}: ${(biz / 1e6).toFixed(0)} → ${(v / 1e6).toFixed(0)} mn hisse (${tur}, ${neden})`); };
    // Önceki gecelerde doğrulanan sayı, aynı dönem sürdükçe geçerlidir (borsanın listesi o gece alınamasa da)
    const e = eski[h.s]; if (e && e.donem == x[0] && uy(e.v, B[h.s], 1.1) && (e.tur == "sinif" || !uy(biz, B[h.s], 1.3))) { tut(e.tur, e.d, e.v, e.neden); continue; }
    if (uy(biz, B[h.s], 1.3)) continue;
    const b = birlesme(h, deg, t.f?.[x[0]] || x[0]); if (b) { tut("birlesme", b.t, B[h.s], b.neden); continue; }
    const J = await al("https://data.sec.gov/submissions/CIK" + String(h.cik).padStart(10, "0") + ".json"), R = J?.filings?.recent, i = R?.form?.findIndex(z => z == "10-Q" || z == "10-K") ?? -1; if (i < 0) { console.log(h.s + ": rapor listesi yok"); continue; }
    const kok = "https://www.sec.gov/Archives/edgar/data/" + +h.cik + "/" + R.accessionNumber[i].replace(/-/g, "") + "/"; let s = await al(kok + R.primaryDocument[i].replace(/\.htm$/, "_htm.xml"), "text"); if (!s) { const n = (await al(kok + "index.json"))?.directory?.item?.map(z => z.name).find(n => /_htm\.xml$/.test(n)); if (n) s = await al(kok + n, "text"); }
    const K = s ? kapakSinif(s) : { sinif: [] }, v = K.sinif.length && R.reportDate[i] >= x[0].slice(0, 8) ? sinifUygun(K, biz, B[h.s]) : null;
    if (v) tut("sinif", K.gun, v, "rapor kapağı " + K.sinif.length + " pay sınıfı"); else console.log(`${h.s}: değişmedi · bizim ${(biz / 1e6).toFixed(0)}, borsa ${(B[h.s] / 1e6).toFixed(0)}, kapak ${K.sinif.map(z => (z / 1e6).toFixed(0)).join("+")} mn`);
  }
  yaz("pay_guncel.json", yeni); yaz("temel.json", TM);
}
