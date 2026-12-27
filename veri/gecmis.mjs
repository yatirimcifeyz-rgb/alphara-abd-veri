// Şirketlerin geçmişindeki kopuklukları gideren tablolar ve hesaplar (abd.mjs ve sec.mjs kullanır; ağa çıkmaz).
const GUN = 864e5, G = d => Date.parse(d) / GUN;

// Endeksten eski koduyla çıkmış ama başka kodla işlem gören şirketler: endeks geçmişindeki kod → Yahoo ve SEC'teki bugünkü kod
export const YENI_KOD = { ADS: "BFH", ARNC: "HWM", DPS: "KDP", DWDP: "DD", FBHS: "FBIN", GPS: "GAP", HFC: "DINO", QRTEA: "QVCGA", WLTW: "WTW", WYN: "TNL" };

// Holding kurduğu ya da birleştiği için SEC numarası (CIK) değişen şirketler: [önceki CIK, yeni numaranın geçerli olduğu gün]
// O günden önceki raporlar önceki numaradan alınır (yeni numaranın o günden önceki kayıtları boş kabuk şirkete ya da başka şirkete aittir), sonrakiler yenisinden.
export const ONCEKI = {
  APA: [[6769, "2021-03-01"]], AVGO: [[1441634, "2016-02-01"], [1649338, "2018-04-04"]], BG: [[1144519, "2023-11-01"]], BLK: [[1364742, "2024-10-01"]],
  HFC: [[48039, "2022-03-14"]], CI: [[701221, "2018-12-20"]], DIS: [[1001039, "2019-03-20"]], FTI: [[1135152, "2017-01-17"]], LIN: [[884905, "2018-10-31"]], MRVL: [[1058057, "2021-04-20"]],
  SKYD: [[813828, "2025-08-07"]], VTRS: [[1623613, "2020-11-16"]], XOM: [[34088, "2026-07-01"]], XRX: [[108772, "2019-07-31"]],
};
// F: yeni numaranın companyfacts kaydı (yerinde değişir) · E: önceki numaraların kayıtları, T sırasıyla
export function birlestir(F, E, T) {
  const sinir = [...T.map(x => x[1]), "9999"], hepsi = [...E, F], out = {};
  hepsi.forEach((X, i) => {
    const bas = i ? sinir[i - 1] : "0000", bit = sinir[i];
    for (const [ns, et] of Object.entries(X?.facts || {})) for (const [k, v] of Object.entries(et)) for (const [b, L] of Object.entries(v.units || {})) {
      const S = L.filter(x => x.filed >= bas && x.filed < bit); if (!S.length) continue;
      const u = ((out[ns] ||= {})[k] ||= { units: {} }).units; (u[b] ||= []).push(...S);
    }
  });
  F.facts = out; return F;
}

// Banka geliri: net faiz geliri + faiz dışı gelir (aynı raporun aynı dönemi). Bankaların bir kısmı toplam gelir etiketi yazmıyor,
// yazanların bir kısmı da brüt faiz gelirini yazıyor; ABD'de banka geliri faiz gideri düşülmüş tutardır.
export function bankaGelir(F) {
  const g = F?.facts?.["us-gaap"], L = k => g?.[k]?.units?.USD || []; if (!g) return 0;
  const N = new Map(L("NoninterestIncome").map(x => [x.accn + "|" + x.start + "|" + x.end, x.val])); if (N.size < 4) return 0;
  const S = L("InterestIncomeExpenseNet").filter(x => N.has(x.accn + "|" + x.start + "|" + x.end)).map(x => ({ ...x, val: x.val + N.get(x.accn + "|" + x.start + "|" + x.end) }));
  if (S.length < 4) return 0; g.AlpharaBankaGeliri = { units: { USD: S } }; return S.length;
}

// Dört çeyreğin toplamı yıllık satışı tutmalı. Tutmuyorsa çeyrekler ile yıllık farklı etiketlerden gelmiştir: aynı dönemin öbür etiketleri denenir,
// toplamı %1 içinde tutan ve en az değer değiştiren seçim kullanılır. Hiçbiri tutmuyorsa (yeniden sınıflama, sonradan düzeltme) dokunulmaz.
// q, a: Map(dönem sonu → [tutar, bildirim, başlangıç, etiket]) yerinde değişir · yq, ya: aynı dönemin öbür etiketleri. Dönüş: değişen yılların dönem sonları
export function satisTutar(q, a, yq, ya) {
  const not = [], D = [...q.keys()].sort();
  for (const y of [...a.keys()].sort()) {
    const c = D.filter(d => d <= y && G(y) - G(d) < 340); if (c.length != 4 || G(y) - G(c[3]) > 5) continue;
    const S = c.map(d => [q.get(d), ...(yq.get(d) || [])].slice(0, 5)), Y = [a.get(y), ...(ya.get(y) || [])].slice(0, 5), top = c.reduce((p, d) => p + q.get(d)[0], 0);
    if (!Y[0][0] || Math.abs(top / Y[0][0] - 1) <= 0.02) continue;
    // Yeni çeyrekler artı olmalı ve birbirinden eskisinden belirgin daha çok sapmamalı (sonradan düzeltilmiş kümülatiflerden çıkan sahte çeyrek seçilmesin: AAP 2024/10)
    const yay = L => Math.min(...L) > 0 ? Math.max(...L) / Math.min(...L) : Infinity, sinir = Math.max(1.5, yay(S.map(s => s[0][0])) * 1.05), uygun = sec => yay(sec.map((k, i) => S[i][k][0])) <= sinir;
    let en = null;
    Y.forEach((yy, yi) => { if (!(yy[0] > 0)) return;
      const gez = (i, t, n, sec) => { if (en && n >= en.n) return; if (i == 4) { if (Math.abs(t / yy[0] - 1) <= 0.01 && uygun(sec)) en = { n, sec: sec.slice(), yi }; return; }
        S[i].forEach((v, k) => { sec[i] = k; gez(i + 1, t + v[0], n + (k ? 1 : 0), sec); }); };
      gez(0, 0, yi ? 1 : 0, []); });
    if (!en) continue;
    en.sec.forEach((k, i) => { if (k) q.set(c[i], S[i][k]); }); if (en.yi) a.set(y, Y[en.yi]); not.push(y);
  }
  return not;
}

// Borsaya gelmeden önceki tezgâh üstü dönem: 20 günde 5'ten çok işlemsiz gün varsa fiyat güvenilmez (SW, FER, FERG, AMCR); o döneme kadar olan kısım atılır.
// B: [[gün, a, y, d, k, hacim]]
export function sifirKirp(B) {
  let s = -1, n = 0; const W = 20; for (let i = 0; i < B.length; i++) { if (!B[i][5]) n++; if (i >= W && !B[i - W][5]) n--; if (n > 5 && !B[i][5]) s = i; }
  return s < 0 || B.length - s < 60 ? B : B.slice(s + 1);
}

// Satış etiketi bazı yıllarda yan bir geliri gösteriyorsa (CPT 2019'dan beri: "Revenues" 13 milyon, kira geliri 1,6 milyar) o yıllarda atlanır:
// aynı yıl başka bir etiketin onda birinden küçük olan etiket. Son yılın kararı, yıllığı henüz çıkmamış yeni çeyrekler için de geçerlidir.
// L: [[etiket, Map(yıl sonu → tutar)]]. Dönüş: (etiket, dönem sonu) → atlansın mı
export function kucukEtiket(L) {
  const S = [...new Set(L.flatMap(x => [...x[1].keys()]))].sort(), at = new Map();
  for (const [e, m] of L) at.set(e, S.filter(d => m.get(d) > 0 && L.some(x => x[0] != e && x[1].get(d) > m.get(d) * 10)));
  return (e, d) => { const y = S.find(x => x >= d) || S.at(-1); return !!y && at.get(e)?.includes(y) || false; };
}
