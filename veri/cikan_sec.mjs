// Borsadan çıkmış S&P 500 / Nasdaq 100 üyelerinin fiyat geçmişi (Yahoo bu şirketleri sildiği için). Ayda bir ya da yeni çıkan olunca çalışır.
// Kaynak: SEC "fails-to-deliver" dosyaları (kamu malı). Her satır: takas günü | CUSIP | kod | adet | ad | bir önceki günün KAPANIŞ fiyatı.
// Teslim edilemeyen payı olmayan günün satırı yoktur (günlerin %30-75'i vardır); aradaki günlere son bilinen kapanış yazılır, gerçek gün sayısı n alanındadır.
// Temettüler SEC bilançosundaki hisse başı temettüden, çeyreğin ortasına yazılır (gerçek hak kullanım günü değil). İşlem hacmi yoktur.
// Üretir: data/f/KOD.json {s,t,o,h,l,c,v,d,b,kaynak:"sec",n,ad,cusip} · data/cikan_cik.json {KOD:{cik,ad}} (sec.mjs bilançoyu bununla alır)
// Ortam: CIKTI, SEC_UA, SADECE (virgülle kodlar), SINAMA=1 (Yahoo'da fiyatı olan hisselerle doğruluk ölçümü; dosya yazmaz)
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { pathToFileURL } from "node:url";
const GUN = 864e5, G = d => Math.floor(Date.parse(d) / GUN), g2 = g => new Date(g * GUN).toISOString().slice(0, 10), ad = s => s.replace(/[^A-Za-z0-9.-]/g, "_");
const UA = process.env.SEC_UA || "AlpharaVeri iletisim@example.com", bekle = ms => new Promise(r => setTimeout(r, ms));
// Dönem içinde kodu değişenler: [önceki kod, yeni kodun ilk günü]. CUSIP de değiştiği için ayrıca izlenir.
export const ESKI_KOD = { ANDV: ["TSO", "2017-08-01"], TFCF: ["FOX", "2019-03-19"], TFCFA: ["FOXA", "2019-03-19"], CTRA: ["COG", "2021-10-04"], DAY: ["CDAY", "2024-02-01"], WBD: ["DISCA", "2022-04-11"] };
// Bugün başka şirketin kullandığı kodlar: endeks geçmişindeki kod → [dosya adı, o dönemki kod, bittiği gün]
export const EK_SERI = { SW: ["WRK", "WRK", "2024-07-05"], DOW: ["DOW-ESKI", "DOW", "2017-08-31"], FOX: ["TFCF", "FOX", "2019-03-18"], FOXA: ["TFCFA", "FOXA", "2019-03-18"], WBD: ["DISCA", "DISCA", "2022-04-08"] };
// Nakit dışı bölünme (spin-off) ve bilançoda hisse başı temettü olarak görünmeyen büyük dağıtımlar: [gün, hisse başı dolar]
export const EK_TEMETTU = { K: [["2023-10-02", 3.5]], TGNA: [["2017-06-01", 8.2]] };
// Dosyalarda bölünmeye göre düzeltme yoktur: [ilk yeni fiyatlı gün, yeni pay, eski pay]
export const BOLUNME = { TECH: [["2022-11-30", 4, 1]] };
// Batan bankalar: borsa işlemi durdurdu, tezgâh üstünde yeniden açıldığı günün yaklaşık fiyatı (dosyalarda bu günler yok)
export const SON_FIYAT = { SIVB: ["2023-03-28", 0.4], SBNY: ["2023-03-28", 0.2] };
// Adla bulunamayan ya da adı başka şirketle karışan SEC numaraları. null: SEC'e bilanço vermiyor (bankalar FDIC'e verir)
export const CIK_ELLE = { FRC: null, SBNY: null, DISCA: 1437107, DISCK: 1437107, BHI: 808362, CHK: 895126, LVLT: 794323, GGP: 1496048, MNK: 1567892, TFCF: 1308161, TFCFA: 1308161, QRTEA: null };

export function zipAc(B) { let e = B.length - 22; while (e >= 0 && B.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error("zip değil"); const p = B.readUInt32LE(e + 16), yon = B.readUInt16LE(p + 10), cs = B.readUInt32LE(p + 20), lo = B.readUInt32LE(p + 42), v = lo + 30 + B.readUInt16LE(lo + 26) + B.readUInt16LE(lo + 28), k = B.subarray(v, v + cs); return (yon === 8 ? zlib.inflateRawSync(k) : k).toString("latin1"); }
// Satırlar → fonksiyona [takas günü, cusip, kod, ad, fiyat]
export function satirOku(t, f) { for (const s of t.split("\n")) { const x = s.trim().split("|"); if (x.length < 6 || !/^\d{8}$/.test(x[0])) continue; const p = +x[x.length - 1]; if (!(p > 0)) continue; f(G(x[0].slice(0, 4) + "-" + x[0].slice(4, 6) + "-" + x[0].slice(6)), x[1], x[2].trim(), x.slice(4, -1).join("|").trim(), p); } }
// Bir şirketin satırlarını seç: çıkış gününe yakın satırların CUSIP'i; öncesi yoksa aynı kodun (ya da eski kodunun) önceki CUSIP'i, fiyat sürekliliği varsa
// K: Map(kod → Map(cusip → [[gün, fiyat, ad]])) , C: Map(cusip → [[gün, fiyat, ad]])
export function seriSec(K, C, s, cikis, bas, eski) {
  const P = [...(K.get(s) || (eski && K.get(eski)) || new Map())].map(([c, L]) => ({ c, n: L.filter(x => x[0] <= cikis + 10 && x[0] > cikis - 200).length })).filter(x => x.n).sort((a, b) => b.n - a.n); if (!P.length) return null;
  const cus = [P[0].c]; let S = C.get(P[0].c).filter(x => x[0] <= cikis + 45).sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < 4 && S[0][0] > bas + 20; i++) {
    const g0 = S[0][0], adaylar = [s, ...(eski ? [eski] : [])].flatMap(k => [...(K.get(k) || new Map())]).filter(([c]) => !cus.includes(c)).map(([c]) => { const L = C.get(c).filter(x => x[0] <= g0).sort((a, b) => a[0] - b[0]); return { c, L, u: L.at(-1) }; }).filter(x => x.u && g0 - x.u[0] < 30 && Math.abs(Math.log(x.u[1] / S[0][1])) < 0.2).sort((a, b) => b.u[0] - a.u[0]);
    if (!adaylar.length) break; cus.push(adaylar[0].c); S = [...adaylar[0].L, ...S];
  }
  return { cus, S: S.filter(x => x[0] >= bas), ad: S.at(-1)[2] };
}
// Takas günü satırı bir önceki işlem gününün kapanışıdır. takvim: SPY işlem günleri. Tek günlük bozuk değerler (iki komşusundan da %35+ sapan) atılır.
// İlk günlerdeki 0,01 ve 1 gibi yer tutucu fiyatlar da atılır.
export function gunluk(S, takvim) { const M = new Map(); for (const [g, p] of S) { let i = takvim.findLastIndex(x => x < g); if (i >= 0) M.set(takvim[i], p); } const D = [...M].sort((a, b) => a[0] - b[0]);
  for (let i = Math.min(3, D.length - 1); i > 0; i--) if (Math.abs(Math.log(D[i][1] / D[i - 1][1])) > 1) { D.splice(0, i); break; }
  return D.filter((x, i) => { const a = D[i - 1]?.[1], b = D[i + 1]?.[1], u = v => v && Math.abs(Math.log(x[1] / v)) > 0.3; return !(u(a) && u(b) && Math.abs(Math.log(a / b)) < 0.15); }); }
// Her işlem gününe son bilinen kapanış
export const doldur = (D, takvim) => { let i = 0; return takvim.filter(g => g >= D[0][0] && g <= D.at(-1)[0]).map(g => { while (i + 1 < D.length && D[i + 1][0] <= g) i++; return [g, D[i][1]]; }); };
// Kayıtsız bölünme: tam kat ya da 1/tam kat sıçrama
export const sicra = D => D.flatMap((x, i) => { if (!i) return []; const r = D[i - 1][1] / x[1], q = r > 1 ? r : 1 / r, t = Math.round(q * 2) / 2; return t >= 1.5 && Math.abs(q / t - 1) < 0.03 && x[0] - D[i - 1][0] < 8 ? [[x[0], +r.toFixed(3)]] : []; });
// Hisse başı temettüler: [[gün, tutar]] (çeyreklik; 4. çeyrek = yıllık − üç çeyrek). Gün: çeyreğin sonundan 40 gün öncesi
export function temettuler(F) { let en = []; for (const et of ["CommonStockDividendsPerShareDeclared", "CommonStockDividendsPerShareCashPaid", "CommonStockDividendsPerShareDeclaredAndPaid"]) {
    const L = (F?.facts?.["us-gaap"]?.[et]?.units?.["USD/shares"] || []).filter(x => x.start && /^10-[KQ]/.test(x.form || "")).sort((a, b) => a.filed.localeCompare(b.filed)), C = new Map(), Y = new Map();
    for (const x of L) { const n = (Date.parse(x.end) - Date.parse(x.start)) / GUN; if (n > 75 && n < 105 && !C.has(x.end)) C.set(x.end, x.val); if (n > 340 && n < 380 && !Y.has(x.end)) Y.set(x.end, x.val); }
    for (const [e, v] of Y) { if (C.has(e)) continue; const u = [...C].filter(([d]) => d < e && Date.parse(e) - Date.parse(d) < 340 * GUN); if (u.length == 3) { const k = v - u.reduce((p, x) => p + x[1], 0); if (k > 0) C.set(e, Math.round(k * 1e4) / 1e4); } else if (!u.length && v > 0) for (let i = 0; i < 4; i++) C.set(g2(G(e) - i * 91), v / 4); }
    const o = [...C].filter(x => x[1] > 0).sort((a, b) => a[0] < b[0] ? -1 : 1); if (o.length > en.length) en = o; }
  return en.map(([d, v]) => [G(d) - 40, v]); }
const adDuz = s => " " + String(s || "").toUpperCase().replace(/&AMP;/g, "&").replace(/\/[A-Z]{2,3}\/?/g, " ").replace(/[^A-Z0-9& ]/g, " ").replace(/\b(INC|INCORPORATED|CORP|CORPORATION|CO|COMPANY|COMPANIES|LTD|PLC|LLC|LP|HOLDINGS?|GROUP|THE|NEW|DE|CLASS|COMMON|STOCK|COM|A|B)\b/g, " ").replace(/\s+/g, " ").trim() + " ";

if (process.argv[1] && import.meta.url == pathToFileURL(process.argv[1]).href) {
  const D = process.env.CIKTI || "data", oku = f => { try { return JSON.parse(fs.readFileSync(path.join(D, f), "utf8")); } catch (e) { return null; } }, yaz = (f, o) => fs.writeFileSync(path.join(D, f), JSON.stringify(o));
  const al = async (u, tur) => { for (let i = 0; i < 4; i++) { try { const r = await fetch(u, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(60000) }); if (r.ok) return tur == "buf" ? Buffer.from(await r.arrayBuffer()) : await r[tur || "json"](); if (r.status == 404) return null; if (r.status == 403) throw new Error("SEC 403"); } catch (e) { if (i == 3) throw e; } await bekle(1500 * (i + 1)); } throw new Error("indirilemedi " + u); };
  const M = oku("meta.json"), SINA = process.env.SINAMA == "1", sadece = (process.env.SADECE || "").split(",").filter(Boolean), SPY = oku("f/SPY.json"), takvim = [...SPY.t, ...(oku("son.json")?.h?.SPY?.t || [])], bas = takvim[0];
  const deg = [...M.deg, ...M.ndx.deg], guncel = new Set([...M.liste, ...M.ndx.liste].map(h => h.s)), cik = oku("cikan_cik.json") || {};
  const cikis = s => { const L = deg.filter(x => x.cikar?.trim() == s).map(x => G(x.t)); return L.length ? Math.max(...L) : null; }, adi = s => deg.find(x => x.cikar?.trim() == s && x.cikarAd)?.cikarAd || "";
  let H = [...new Set(deg.map(x => x.cikar?.trim()).filter(Boolean))].filter(s => /^[A-Z.]{1,6}$/.test(s) && !guncel.has(s) && !fs.existsSync(path.join(D, "f", ad(s) + ".json"))).map(s => ({ s, dosya: ad(s), kod: s, bit: cikis(s), ad: adi(s) }));
  for (const [s, [dosya, kod, son]] of Object.entries(EK_SERI)) if (!fs.existsSync(path.join(D, "f", dosya + ".json")) && !H.some(h => h.s == dosya)) H.push({ s: dosya, dosya, kod, bit: G(son), ad: dosya == "WRK" ? "WestRock" : "Dow Chemical" });
  if (SINA) H = ["AAL", "KSS", "PVH", "MAT", "XRX", "LNC", "UNM", "WU", "HP", "NOV", "VNO", "MAC", "CPB", "AAP"].map(s => ({ s, dosya: ad(s), kod: s, bit: takvim.at(-1), ad: "" }));
  if (sadece.length) H = H.filter(h => sadece.includes(h.s)); H = H.filter(h => h.bit > bas);
  console.log("Aranan şirket: " + H.length); if (!H.length) process.exit(0);
  // 1) Dosya listesi: SEC sayfasındaki bağlantılar (adları her yıl biraz değişebiliyor)
  let html = ""; for (const u of ["https://www.sec.gov/data-research/sec-markets-data/fails-deliver-data", "https://www.sec.gov/data/foiadocsfailsdatahtm", "https://www.sec.gov/foia/docs/failsdata.htm"]) { html = await al(u, "text").catch(() => "") || ""; if (/cnsfails\d{6}/.test(html)) break; }
  const url = new Map(); for (const m of html.matchAll(/href="([^"]*cnsfails(\d{6})([ab])[^"]*\.zip)"/g)) if (!url.has(m[2] + m[3])) url.set(m[2] + m[3], new URL(m[1], "https://www.sec.gov").href);
  const a0 = g2(Math.max(bas - 5, 0)).slice(0, 7).replace("-", ""), a1 = g2(Math.max(...H.map(h => h.bit)) + 50).slice(0, 7).replace("-", ""), U = [...url].filter(([k]) => k.slice(0, 6) >= a0 && k.slice(0, 6) <= a1).sort();
  console.log("SEC dosyası: " + U.length + " (" + U[0]?.[0] + " → " + U.at(-1)?.[0] + ")"); if (U.length < 5) throw new Error("dosya listesi okunamadı");
  const kodlar = new Set(H.flatMap(h => [h.kod, ESKI_KOD[h.kod]?.[0]].filter(Boolean))), K = new Map(), C = new Map(), ham = new Map(), hata = [];
  // 2) İndir: önce ilgili kodların CUSIP'leri, sonra o CUSIP'lerin bütün satırları (iflas sonrası tezgâh üstü kodu değişse de aynı CUSIP sürer)
  await (async () => { let i = 0; await Promise.all(Array.from({ length: 3 }, async () => { while (i < U.length) { const [k, u] = U[i++]; try { const b = await al(u, "buf"); if (b) ham.set(k, zipAc(b)); else hata.push(k + " yok"); } catch (e) { hata.push(k + ": " + e.message); } await bekle(250); } })); })();
  const cset = new Set(); for (const t of ham.values()) satirOku(t, (g, c, s) => { if (kodlar.has(s)) cset.add(c); });
  for (const t of ham.values()) satirOku(t, (g, c, s, a, p) => { if (!cset.has(c)) return; const x = [g, p, a]; (C.get(c) || C.set(c, []).get(c)).push(x); if (kodlar.has(s)) { const m = K.get(s) || K.set(s, new Map()).get(s); (m.get(c) || m.set(c, []).get(c)).push(x); } });
  console.log("Okunan dosya " + ham.size + ", ilgili CUSIP " + cset.size + (hata.length ? ", hata: " + hata.slice(0, 8).join("; ") : ""));
  // 3) CIK: bilançosu SEC'in çeyrek tablolarında (frames) olan şirketlerin adıyla
  const adlar = new Map(); if (!SINA) for (const y of [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]) for (const q of [1, 3]) { const j = await al(`https://data.sec.gov/api/xbrl/frames/us-gaap/Assets/USD/CY${y}Q${q}I.json`).catch(() => null); for (const x of j?.data || []) { const o = adlar.get(x.cik) || { ad: x.entityName, v: 0, y: 0 }; if (x.val > o.v) o.v = x.val; o.y = y + q / 10; o.ad = x.entityName; adlar.set(x.cik, o); } await bekle(150); }
  const tablo = []; for (const h of H) {
    const r = seriSec(K, C, h.kod, h.bit, bas, ESKI_KOD[h.kod]?.[0]); if (!r) { console.log("YOK · " + h.s + " " + h.ad); continue; }
    const X = gunluk(r.S, takvim), uye = takvim.filter(g => g >= X[0][0] && g <= Math.min(h.bit, X.at(-1)[0])).length, S = sicra(X);
    if (SINA) { const f = oku("f/" + h.dosya + ".json"), y = new Map(f.t.map((t, i) => [t, f.c[i]])), b = f.b || [], F = g => b.filter(z => z[0] > g).reduce((p, z) => p * z[1] / z[2], 1), O = X.filter(x => y.has(x[0])), fark = O.map(x => Math.abs(x[1] / F(x[0]) / y.get(x[0]) - 1)), AY = takvim.filter((g, i) => i + 1 < takvim.length && g2(g).slice(0, 7) != g2(takvim[i + 1]).slice(0, 7)), ayS = AY.filter(g => X.some(x => x[0] <= g && g - x[0] <= 6)).length;
      console.log(`SINAMA · ${h.s}: ${X.length} gün (günlerin %${Math.round(X.length / uye * 100)}'i), ay sonu ${ayS}/${AY.length}, %0,5 içinde ${(fark.filter(z => z < 0.005).length / fark.length * 100).toFixed(1)}%, %2 dışında ${fark.filter(z => z > 0.02).length} gün, bölünme ${JSON.stringify(b)}`); continue; }
    if (h.s in CIK_ELLE) { if (CIK_ELLE[h.s]) cik[h.s] = { cik: CIK_ELLE[h.s], ad: h.ad }; else delete cik[h.s]; } else if (!cik[h.s]) { const n = adDuz(h.ad), n2 = adDuz(r.ad), son = +g2(h.bit).slice(0, 4), L = [...adlar].map(([c, o]) => { const m = adDuz(o.ad); let p = 0; if (m == n) p = 3; else if (m == n2) p = 2.5; else if (n.length > 5 && (m.startsWith(n) || n.startsWith(m) && m.length > 5)) p = 2; else if (m.split(" ")[1] == n.split(" ")[1] && n.split(" ")[1]?.length > 3) p = 1; return { c, ...o, p, u: o.y >= son - 1.2 && o.y <= son + 1.9 ? 1 : 0 }; }).filter(x => x.p).sort((a, b) => b.p + b.u - a.p - a.u || b.v - a.v); h.aday = L.slice(0, 3); if (L[0] && L[0].p >= 2) cik[h.s] = { cik: L[0].c, ad: L[0].ad, oto: 1 }; }
    let d = []; if (cik[h.s]) try { const F = await al("https://data.sec.gov/api/xbrl/companyfacts/CIK" + String(cik[h.s].cik).padStart(10, "0") + ".json"); if (h.s in CIK_ELLE) cik[h.s].ad = F?.entityName || "BULUNAMADI"; d = temettuler(F).filter(x => x[0] >= bas && x[0] <= h.bit); await bekle(150); } catch (e) { console.log(h.s + " temettü: " + e.message); }
    for (const [g, v] of EK_TEMETTU[h.s] || []) d.push([G(g), v]); const b = (BOLUNME[h.s] || []).map(x => [G(x[0]), x[1], x[2]]), F2 = g => b.filter(z => g < z[0]).reduce((p, z) => p * z[1] / z[2], 1), yuv = v => Math.round(v * 1e4) / 1e4;
    if (SON_FIYAT[h.s]) X.push([G(SON_FIYAT[h.s][0]), SON_FIYAT[h.s][1]]);
    const W = doldur(X, takvim), T = W.map(x => x[0]), c = W.map(x => yuv(x[1] / F2(x[0])));
    // Fiyatın %20'sini geçen temettü birim hatasıdır (AES'te toplam tutar yazılmış); gerçek büyük dağıtımlar EK_TEMETTU'dedir
    d = d.map(([g, v]) => { const i = T.findIndex(t => t >= g); return i < 0 ? null : [T[i], yuv(v / F2(g)), c[i], (EK_TEMETTU[h.s] || []).some(x => x[1] == v)]; }).filter(x => x && (x[3] || x[1] < 0.2 * x[2])).map(x => x.slice(0, 2)).sort((a, b) => a[0] - b[0]);
    yaz("f/" + h.dosya + ".json", { s: h.dosya, t: T, o: c, h: c, l: c, c, v: c.map(() => 0), d, b, kaynak: "sec", n: X.length, ad: h.ad, cusip: r.cus });
    tablo.push([h.s, h.ad, r.ad, r.cus.join("+"), X.length, "%" + Math.round(X.length / uye * 100), g2(T[0]), g2(T.at(-1)), c[0], c.at(-1), "tem " + d.length + "/" + d.reduce((p, x) => p + x[1], 0).toFixed(2), cik[h.s] ? cik[h.s].cik + " " + cik[h.s].ad : "CIK? " + (h.aday || []).map(x => x.c + " " + x.ad).join(" | "), S.length ? "SIÇRAMA " + S.map(x => g2(x[0]) + " " + x[1]).join(",") : ""].join(" · ")); }
  if (!SINA) yaz("cikan_cik.json", cik); console.log(tablo.join("\n")); console.log("Yazılan: " + tablo.length + "/" + H.length);
}
