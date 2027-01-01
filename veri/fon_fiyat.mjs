// Yatırım fonlarının günlük fiyatı, pay sayısı, yatırımcı sayısı ve varlık dağılımı (TEFAS).
// data/fon/f/KOD.json : {t:tip, g0:ilk gün, g:[gün farkları], p:[fiyat], a:[[yyyymm, büyüklük mn TL, yatırımcı, o ayki net giriş mn TL]], d:[[yyyymm,{varlık kodu:%}]]}
// data/fon/gun.json + gun/HARF.json : f dosyalarının bittiği günden sonrası (bkz. fon_ortak gunOku).
// f dosyaları ayda bir (gun.json 55 günü geçince) yenilenir; böylece depo her gün binlerce dosya değiştirmez.
import fs from "node:fs";
import { KOK, TIP, gunOku, gunYaz, bekle, oku, yaz, gun, gs, bugun, ab, tefas, aralik } from "./fon_ortak.mjs";
const YIL = +process.env.YIL || 5, FD = KOK + "f/", bg = bugun(), ayNo = g => +gs(g).slice(0, 7).replace("-", "");
let G = gunOku();
const ilk = !G, bas = ilk ? Math.round(bg - YIL * 365.25) : (G.t.at(-1) ?? G.kes) - 6;
// 1) Eksik günler
const H = new Map(), adlar = G?.ad || {}, hata = [];// KOD → Map(gün → [fiyat, pay, kişi])
if (G) for (const [k, [t, p, a, y]] of Object.entries(G.f)) { const m = new Map(); G.t.forEach((g, i) => { if (p[i] != null) m.set(g, [p[i], a[i], y[i]]); }); H.set(k, { t, m }); }
for (const tip of TIP) for (let a = bas; a <= bg; a += 28) {
  let L; try { L = await tefas("fonGnlBlgSiraliGetirDosya", aralik(tip, a, Math.min(bg, a + 27))); } catch (e) { hata.push(tip + " " + gs(a) + " " + e.message); continue; }
  for (const x of L) { const k = x.fonKodu, p = +x.fiyat; if (!k || !(p > 0) || !/^\w+$/.test(k)) continue; let h = H.get(k); if (!h) H.set(k, h = { t: tip, m: new Map() }); h.t = tip; h.m.set(gun(x.tarih), [ab(p, 8), Math.round(x.tedPaySayisi || 0), x.kisiSayisi ?? null]); adlar[k] = x.fonUnvan; }
  if (ilk) console.log(tip, gs(a), L.length); await bekle(ilk ? 700 : 400);
}
if (hata.length) { console.log("HATA", hata.join(" | ")); if (ilk) throw new Error("ilk kurulumda eksik dönem"); }
const gunler = new Set(); for (const h of H.values()) for (const g of h.m.keys()) gunler.add(g);
const T = [...gunler].sort((a, b) => a - b).filter(g => { const d = new Date(g * 864e5).getUTCDay(); return d != 0 && d != 6; });
const kes = G?.kes ?? null, yeniKes = ilk || T.length > 55 ? T.at(-27) : kes;
// 2) Fiyat düzeltmeleri: pay bölünmesi (fiyat ve pay sayısı ters yönde aynı oranda değişir) ve bir günlük hatalı fiyat
export function duzelt(D) { // D: [[gün, fiyat, pay, kişi]]
  const o = D.filter(x => x[1] > 0.00011); let n = 0;
  for (let i = 1; i < o.length; i++) {
    const r = o[i][1] / o[i - 1][1]; if (r > 0.6 && r < 1.67) continue;
    const q = o[i][2] / o[i - 1][2], s = o[i + 1] ? o[i + 1][1] / o[i - 1][1] : 1;
    if (o[i + 1] && s > 0.85 && s < 1.18) { o.splice(i--, 1); n++; continue; }
    if (q > 0 && r * q > 0.85 && r * q < 1.18) { for (let j = 0; j < i; j++) { o[j][1] = o[j][1] * r; o[j][2] = o[j][2] / r; } n++; }
  }
  return { o, n };
}
// 3) Uzun geçmiş dosyaları (ilk kurulum ve ayda bir)
if (yeniKes != kes) {
  let n = 0, duz = 0;
  for (const [k, h] of H) {
    const e = ilk ? null : oku("f/" + k + ".json", null); let D = [...h.m].filter(x => x[0] <= yeniKes).sort((a, b) => a[0] - b[0]).map(x => [x[0], ...x[1]]);
    if (!D.length) continue;
    const esk = []; if (e) { let g = e.g0; e.g.forEach((d, i) => { g += d; esk.push([g, e.p[i]]); }); }
    const son = esk.at(-1)?.[0] ?? 0, ort = esk.length ? D.find(x => x[0] == son) : null, yeni = D.filter(x => x[0] > son);
    let A = e?.a || [];
    if (esk.length && ort && Math.abs(ort[1] / esk.at(-1)[1] - 1) > 0.02) { const r = ort[1] / esk.at(-1)[1]; esk.forEach(x => x[1] *= r); }
    const z = duzelt(D); duz += z.n; D = z.o; if (!D.length) continue;
    const ilkF = D[0], r0 = D.find(x => x[0] == son); if (esk.length && r0) { const r = r0[1] / esk.at(-1)[1]; if (Math.abs(r - 1) > 1e-6) esk.forEach(x => x[1] *= r); }
    // Aylık özet: büyüklük, kişi, net giriş (pay sayısındaki değişim × fiyat)
    const M = new Map(A.map(x => [x[0], x])); let oc = null; const akis = new Map();
    for (const x of D) { if (oc && x[0] > son) { const a = ayNo(x[0]); akis.set(a, (akis.get(a) || 0) + (x[2] - oc[2]) * x[1]); } oc = x; }
    for (const x of D) if (x[0] > son) { const a = ayNo(x[0]), o = M.get(a); M.set(a, [a, ab(x[1] * x[2] / 1e6, 5), x[3], o && akis.get(a) != null && o._ != 1 ? ab((o[3] || 0) + akis.get(a) / 1e6, 4) : ab((akis.get(a) || 0) / 1e6, 4)]); const q = M.get(a); Object.defineProperty(q, "_", { value: 1, enumerable: false }); }
    let P = [...esk, ...D.filter(x => x[0] > son).map(x => [x[0], x[1]])];
    for (let i = P.length - 1; i > 0; i--) if (P[i][0] - P[i - 1][0] > 75) { P = P.slice(i); break; }// kapanıp yeniden kullanılan kod
    const g0 = P[0][0], dm = new Map(e?.d || []);
    yaz("f/" + k + ".json", { t: h.t, g0, g: P.map((x, i) => i ? x[0] - P[i - 1][0] : 0), p: P.map(x => ab(x[1])), a: [...M.values()].filter(x => x[0] >= ayNo(g0)).sort((a, b) => a[0] - b[0]), d: [...dm].sort((a, b) => a[0] - b[0]) }); n++;
  }
  console.log("f dosyası", n, "düzeltme", duz);
}
// 4) gun.json: kesim gününden (o gün dahil, zincir bağlansın) sonrası
const T2 = T.filter(g => g >= yeniKes), F = {};
for (const [k, h] of [...H].sort((a, b) => a[0] < b[0] ? -1 : 1)) { if (!T2.some(g => h.m.has(g))) continue; const al = i => T2.map(g => h.m.get(g)?.[i] ?? null); F[k] = [h.t, al(0), al(1), al(2)]; }
const son = T2.at(-1), dn = {}; // bugünkü varlık dağılımı: en yeni dolu gün
for (const tip of TIP) for (const g of T2.slice(-4).reverse()) { const L = await tefas("dagilimSiraliGetirDosya", aralik(tip, g, g)).catch(() => []); await bekle(400); let n = 0;
  for (const x of L) { const o = {}; for (const k in x) if (typeof x[k] == "number" && x[k] && k != "bilFiyat") o[k] = +x[k].toFixed(2); if (Object.keys(o).length) { dn[x.fonKodu] = o; n++; } } if (n > (tip == "BYF" ? 15 : 200)) break; }
if (!T2.length || Object.keys(F).length < 1500) throw new Error("fon sayısı az: " + Object.keys(F).length);
for (const k in adlar) if (!F[k] && !fs.existsSync(FD + k + ".json")) delete adlar[k];
gunYaz({ kes: yeniKes, guncel: new Date().toISOString(), t: T2, ad: adlar, f: F, dm: G?.dm || [] }); yaz("dagilim.json", { t: son, f: dn });
console.log("gun.json", T2.length, "gün", gs(son), Object.keys(F).length, "fon; dağılım", Object.keys(dn).length);
// 5) Ay sonu varlık dağılımları: eksik aylar yeniden eskiye tamamlanır (son 12 ay her ay, öncesi üç ayda bir). Her çalışmada en çok DAG ay.
{ let ref = []; for (const x of fs.readdirSync(FD)) { const e = oku("f/" + x, null); if (e && e.g.length > ref.length) { let g = e.g0; ref = e.g.map(d => g += d); } }
  const dm = new Set(G?.dm || []), aySon = new Map(); for (const g of [...ref, ...T2].sort((a, b) => a - b)) aySon.set(ayNo(g), g);
  const ay = [...aySon].filter(([a]) => a < ayNo(bg)).reverse().filter(([a], i) => !dm.has(a) && (i < 12 || a % 100 % 3 == 0)).slice(0, +process.env.DAG || 2), S = new Map();
  for (const [a, g] of ay) { let tam = 1; for (const tip of TIP) try {
    for (const x of await tefas("dagilimSiraliGetirDosya", aralik(tip, g, g))) { const o = {}; for (const k in x) if (typeof x[k] == "number" && x[k] && k != "bilFiyat") o[k] = +x[k].toFixed(1); if (!Object.keys(o).length) continue; let s = S.get(x.fonKodu); if (!s) S.set(x.fonKodu, s = []); s.push([a, o]); }
  } catch (e) { tam = 0; console.log("dağılım", a, tip, e.message); } if (tam) dm.add(a); }
  for (const [k, d] of S) { const e = oku("f/" + k + ".json", null); if (!e) continue; e.d = [...new Map([...(e.d || []), ...d])].sort((a, b) => a[0] - b[0]); yaz("f/" + k + ".json", e); }
  const g = oku("gun.json", null); g.dm = [...dm].sort(); yaz("gun.json", g); console.log("dağılım ayları", ay.map(x => x[0]).join(), "fon", S.size); }
