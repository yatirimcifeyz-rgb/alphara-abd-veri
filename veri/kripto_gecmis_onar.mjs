// Kripto geçmişindeki bilinen kopuklukların tabloları ve hesapları (kripto.mjs kullanır; ağa çıkmaz). Satır biçimi: [gün, kapanış, dolar hacmi]
const GUN = 864e5, G = d => Date.parse(d) / GUN, med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];

// Aynı sembollü birden çok coin olduğunda Yahoo koda numara ekler. Yanlış numara zarar vermez: fiyatı tutmayan kaynak kullanılmaz.
export const YAHOO_KOD = { AERO: "AERO29270", APT: "APT21794", ARB: "ARB11841", ASTER: "ASTER36341", BTT: "BTT16086", CC: "CC37263", GRAM: "TON11419", GRASS: "GRASS32956", HYPE: "HYPE32196",
  JUP: "JUP29210", MNT: "MNT27075", MORPHO: "MORPHO34104", PEPE: "PEPE24478", PI: "PI35697", PUMP: "PUMP36507", SKY: "SKY33038", SPX: "SPX28081", STRK: "STRK22691", STX: "STX4847",
  SUI: "SUI20947", TAO: "TAO22974", TIA: "TIA22861", UNI: "UNI7083", VVV: "VVV35509", ZRO: "ZRO26997" };
// Kod değiştiren coinler: Binance'teki eski kod, eski 1 coin = kaç yeni coin
// Binance'te başka kodla işlem gören coinler
export const BINANCE_KOD = { BEAM: "BEAMX" };
export const ONCUL = { POL: ["MATIC", 1], RENDER: ["RNDR", 1], SKY: ["MKR", 24000], GRAM: ["TON", 1] };
// Kodu el değiştiren coinler: bu günden önceki fiyat başka bir coinindir
export const BASLANGIC = { BEAM: G("2023-12-02") };
// Birim değişikliği (bölünme): bu günden önceki fiyat bölünür.
export const BIRIM = { SUN: [[G("2021-06-18"), 1000]] };
export function birimDuzelt(s, B) {
  for (const [g, k] of BIRIM[s] || []) {
    const i = B.findIndex(b => b[0] >= g); if (i < 1) continue;
    // Kaynak kendisi düzeltmişse (sıçrama yok) dokunulmaz
    const r = B[i - 1][1] / B[i][1]; if (r < k / 3 || r > k * 3) continue;
    B = B.map(b => b[0] < g ? [b[0], Number((b[1] / k).toPrecision(6)), b[2]] : b);
  }
  return B;
}
// CoinGecko günlük noktası gece yarısındaki (00:00 UTC) fiyattır: biten günün kapanışı. Son nokta "şu an"dır, bitmemiş gün sayılır ve atılır.
export function cgOku(j, bugun, r = x => x) {
  const g = t => Math.floor((t - 6e5) / GUN), m = new Map(), hv = new Map((j.total_volumes || []).map(v => [g(v[0]), v[1]]));
  for (const [t, p] of j.prices) if (g(t) < bugun && p != null) m.set(g(t), [g(t), r(p), Math.round(hv.get(g(t)) || 0)]);
  return [...m.values()].sort((a, b) => a[0] - b[0]);
}
// Arşiv dosyası; eski sürümde CoinGecko günleri bir gün ileri yazılmıştı, okurken düzeltilir
export const eskiOku = E => !E?.t?.length ? null : E.k == "coingecko" && !E.gd ? { ...E, gd: 1, t: E.t.map(t => t - 1) } : E;
// Fiyatı kaba yuvarlanmış kaynak (HTX Yahoo'da 0,000001'in katları): son bir yılda günlerin %20'sinden çoğunda kapanış hiç değişmiyorsa kullanılmaz
export function kaba(B) { const L = B.slice(-365); if (L.length < 30) return false; let n = 0; for (let i = 1; i < L.length; i++) if (L[i][1] === L[i - 1][1]) n++; return n > L.length * 0.2; }
// O'nun A'dan önceki günlerini A'nın başına ekler. Koşul: en az 15 ortak günde fiyat farkının ortancası %2'nin altında ve günlerin %90'ı %8 içinde.
// Hiç ortak gün yoksa (kod değişikliği) iki seri en çok 15 gün arayla ve %35 içinde devam etmeli. Hacim, ortak dönemdeki orana göre A'nın ölçeğine getirilir.
export function onceEkle(A, O) {
  // Listelenmeden önceki sahte dönem (vaat kâğıdı, aynı adlı başka token: MON, NIGHT, WLD) atılır: son hacimsiz gün, bir haftadan uzun son boşluk
  // ya da 1 milyon dolardan az hacimle 8 kattan büyük son sıçramadan öncesi kullanılmaz
  let bas = 0; for (let i = 0; i < O.length && O[i][0] < A[0][0]; i++) { const r = i ? O[i][1] / O[i - 1][1] : 1; if (!(O[i][2] > 0)) bas = i + 1; else if (i && (O[i][0] - O[i - 1][0] > 7 || ((r > 8 || r < 1 / 8) && O[i][2] < 1e6))) bas = i; }
  O = O.slice(bas);
  const once = O.filter(b => b[0] < A[0][0] && b[1] > 0); if (once.length < 7) return null;
  const M = new Map(A.map(b => [b[0], b])), ort = O.filter(b => M.has(b[0])).slice(0, 200).map(b => [b, M.get(b[0])]);
  let kv = 1;
  if (ort.length >= 15) {
    const F = ort.map(([o, a]) => Math.abs(o[1] / a[1] - 1)); if (med(F) > 0.02 || F.filter(f => f < 0.08).length < F.length * 0.9) return null;
    const V = ort.filter(([o, a]) => o[2] > 0 && a[2] > 0).map(([o, a]) => a[2] / o[2]); if (V.length >= 10) kv = med(V);
  } else { const s = once.at(-1); if (A[0][0] - s[0] > 15 || Math.abs(s[1] / A[0][1] - 1) > 0.35) return null; }
  return [...once.map(b => [b[0], b[1], Math.round(b[2] * kv)]), ...A];
}
