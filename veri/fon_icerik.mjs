// Fonların içeriği: KAP "Portföy Dağılım Raporu" PDF'leri → data/fon/icerik/KOD.json {h:[{d:rapor tarihi, ix:KAP no, k:[[kıymet,sınıf,%]], v:[[vadeli,±%]], t:toplam}]} (yeniden eskiye, en çok 4)
// ve data/fon/ters.json {s:{HİSSE:[[fon,%,önceki %]]}}: bir hisseyi hangi fonlar tutuyor. Aylık rapor esastır; son raporu 20 günden eski fonda haftalık rapor da okunur.
import fs from "node:fs"; import { execFile } from "node:child_process"; import { promisify } from "node:util";
import { KOK, oku, yaz, bekle, bugun, gun, gs } from "./fon_ortak.mjs"; import { pdrAyir } from "./fon_pdr.mjs";
const ex = promisify(execFile), K = "https://www.kap.org.tr/tr/", H = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36", Accept: "*/*", "Accept-Language": "tr-TR,tr;q=0.9", Origin: "https://www.kap.org.tr", Referer: "https://www.kap.org.tr/tr/bildirim-sorgu" };
async function al(u, b) { for (let i = 0; i < 4; i++) { try { const r = await fetch(u, { method: b ? "POST" : "GET", headers: b ? { ...H, "Content-Type": "application/json" } : H, body: b && JSON.stringify(b), signal: AbortSignal.timeout(40000) }); if (r.ok) return Buffer.from(await r.arrayBuffer()); if (r.status == 404) return null; } catch (e) { } await bekle(4000 * (i + 1)); } return null; }
const ID = KOK + "icerik/"; fs.mkdirSync(ID, { recursive: true }); fs.mkdirSync("/tmp/pdr", { recursive: true });
const D = oku("pdr_durum.json", { son: null, no: {} }), bg = bugun(), T = oku("liste.json", null);
// Rapor dönemi → gün. Aylık: ayın son günü; haftalık: o ISO haftasının cuması
function donem(x) { if (/Ay/.test(x.ruleType || "")) { const a = +String(x.ruleType).match(/\d+/)?.[0] || +x.period; return [Math.round(Date.UTC(x.year, a, 0) / 864e5), 1]; }
  const h = +x.period, o4 = new Date(Date.UTC(x.year, 0, 4)), pzt = Math.round(+o4 / 864e5) - ((o4.getUTCDay() + 6) % 7); return [pzt + (h - 1) * 7 + 4, 0]; }
const bas = +process.env.GUN ? bg - process.env.GUN : D.son ? D.son - 3 : bg - 62, A = new Map(); let liste = 0, hataGun = 0;
for (let g = bas; g <= bg; g++) { const s = gs(g), b = await al(K + "api/disclosure/funds/byCriteria", { fromDate: s, toDate: s }); let L = null; try { L = JSON.parse(b); } catch (e) { } if (!Array.isArray(L)) { hataGun++; continue; }
  for (const x of L) { if (!/Portföy Dağılım/.test(x.subject || "") || !/^\w{2,6}$/.test(x.fundCode || "")) continue; liste++; const [d, ay] = donem(x); if (!(d > 15000) || d > bg + 1) continue; (A.get(x.fundCode) || A.set(x.fundCode, []).get(x.fundCode)).push({ d, ay, ix: x.disclosureIndex }); } await bekle(150); }
// Fon başına gerekenler: aylıklar (aynı dönemin düzeltmesi sonuncusu) + aylığı 20 günden eskiyse en yeni haftalık
const is = []; for (const [k, L] of A) { const e = oku("icerik/" + k + ".json", { h: [] }), M = new Map(); for (const x of L.sort((a, b) => a.ix - b.ix)) M.set(x.d + "|" + x.ay, x); const ay = [...M.values()].filter(x => x.ay).sort((a, b) => b.d - a.d).slice(0, 3), sonAy = Math.max(ay[0]?.d || 0, e.h[0]?.d || 0), hf = [...M.values()].filter(x => !x.ay && x.d > sonAy + 20).sort((a, b) => b.d - a.d)[0];
  for (const x of [...ay, ...(hf ? [hf] : [])]) if (!e.h.some(y => y.ix == x.ix) && !D.no[x.ix]) is.push({ k, ...x }); }
console.log(liste, "rapor,", A.size, "fon, okunacak", is.length, "listelenemeyen gün", hataGun); let i = 0, tam = 0, kot = 0; const yeni = new Map(), sebep = {};
await Promise.all([1, 2, 3, 4].map(async () => { while (i < is.length) { const x = is[i++]; if (i % 400 == 0) console.log(i, tam, kot); const say = s => { sebep[s] = (sebep[s] || 0) + 1; kot++; D.no[x.ix] = s; if (process.env.AYR) console.log(x.k, x.ix, s); };
  const h = (await al(K + "Bildirim/" + x.ix))?.toString("utf8") || "", ids = [...new Set([...h.matchAll(/file\/download\/([0-9a-f]{32})/g)].map(m => m[1]))]; if (!h) { kot++; continue; } if (!ids.length) { say("ek yok"); continue; }
  let en = null, neden = "pdf değil"; for (const [j, id] of ids.slice(0, 3).entries()) { const f = await al(K + "api/file/download/" + id), b = f ? f.indexOf("%PDF") : -1; if (b < 0) continue; const p = `/tmp/pdr/${x.k}_${x.ix}_${j}`; fs.writeFileSync(p + ".pdf", f.subarray(b));
    try { await ex("pdftotext", ["-layout", p + ".pdf", p + ".txt"], { timeout: 60000 }); const r = pdrAyir(fs.readFileSync(p + ".txt", "utf8")); if (r.k?.length && r.top >= 90 && r.top <= 110 && (!en || Math.abs(r.top - 100) < Math.abs(en.top - 100))) en = r; else neden = r.hata || "toplam tutmadı"; } catch (e) { neden = "pdf bozuk"; } fs.rmSync(p + ".pdf", { force: true }); if (!process.env.SAKLA) fs.rmSync(p + ".txt", { force: true }); if (en) break; }
  if (!en) { say(neden); continue; } tam++; (yeni.get(x.k) || yeni.set(x.k, []).get(x.k)).push({ d: x.d, ay: x.ay, ix: x.ix, t: en.top, k: en.k, ...(en.v.length ? { v: en.v } : {}) }); } }));
for (const [k, L] of yeni) { const e = oku("icerik/" + k + ".json", { h: [] }), M = new Map(e.h.map(x => [x.d, x])); for (const x of L.sort((a, b) => a.ix - b.ix)) M.set(x.d, x); let h = [...M.values()].sort((a, b) => b.d - a.d); h = h.filter((x, j) => j == 0 || x.ay).slice(0, 4); yaz("icerik/" + k + ".json", { h }); }
if (hataGun < 3) D.son = bg; const nk = Object.keys(D.no).sort((a, b) => b - a).slice(0, 4000); D.no = Object.fromEntries(nk.map(x => [x, D.no[x]])); yaz("pdr_durum.json", D);
console.log("okundu", tam, "okunamadı", kot, JSON.stringify(sebep));
if (is.length > 200 && tam < is.length * .5) throw new Error("raporların çoğu okunamadı");
// Ters dizin: son raporu 70 günden yeni fonlar
const S = {}; let nf = 0; for (const f of fs.readdirSync(ID)) { const k = f.slice(0, -5), { h } = oku("icerik/" + f, { h: [] }), a = h[0]; if (!a || a.d < bg - 70) continue; nf++; const o = h.find(x => x.d <= a.d - 20), P = new Map((o?.k || []).filter(x => /hisse/.test(x[1])).map(x => [x[1] + x[0], x[2]]));
  for (const [s, c, w] of a.k) if (/hisse/.test(c) && s && w > 0) { const t = c == "yhisse" ? s.replace(/ (US|UN|UW|UQ).*$/, " US") : s; (S[t] ??= []).push([k, w, o ? P.get(c + s) || 0 : null]); P.delete(c + s); }
  for (const [s, w] of P) if (w > 0) { const t = s.replace(/^y?hisse/, ""); (S[t] ??= []).push([k, 0, w]); } }
for (const s in S) S[s].sort((a, b) => b[1] - a[1]); yaz("ters.json", { g: bg, n: nf, s: S }); console.log("ters.json", nf, "fon", Object.keys(S).length, "kıymet");
