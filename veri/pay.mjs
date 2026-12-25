// SEC bilançolarındaki hisse sayısı hatalarını onarır (veri/sec.mjs haftalık onarımda, cumartesi kullanır; ağa çıkmaz). Diğer geceler payKoru.
// Şirketlerin beyanlarında sık görülen hatalar: bin/milyon hatası (YUM 2016/9 bir milyon kat, GRMN 2016 bin kat), kuruluş dönemi yer tutucuları (1, 100, 1000 hisse),
// eksik yazılan kapak (WFC 2023/6) ve dönem sonu ile bildirim günü arasındaki bölünme (GOOG 2022/6, WMT 2024/1: sayı bölünmüş hâliyle yazılır, dönem sonu ise öncesidir).
// Yöntem: aynı dönem için dört ayrı sayı vardır (kapak, bilanço, ortalama hisse, net kâr ÷ hisse başı kâr). Hepsi bugünkü bölünme ölçeğine getirilir;
// önceki ve sonraki dönemlerin ortancasıyla uyuşan ilk sayı kullanılır. Hiçbiri uymuyorsa ama aynı dönemin iki kaynağı birbirini tutuyorsa değişim gerçektir (birleşme, halka arz).
const GUN = 864e5, SIRA = ["kapak", "bilanco", "ortalama", "eps"], med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
const uy = (a, b, k = 1.35) => a > 0 && b > 0 && a / b < k && b / a < k;
// K: Map(dönem sonu → {kapak:[sayı, bildirim günü], bilanco, ortalama, eps}) · bol: [[gün, pay, payda]] bölünmeler
// guncel: borsanın bugünkü hisse sayısı (Nasdaq: piyasa değeri ÷ fiyat); son 400 günün dönemlerinde sonraki komşu sayılır
// Dönüş: {pay: Map(dönem → sayı, dönem sonundaki ölçekte), not: [[dönem, eski, yeni, neden]], supheli: [[dönem, sayı]]}
export function payOnar(K, bol = [], guncel = null) {
  const D = [...K.keys()].sort(), B = bol.filter(b => b[1] > 0 && b[2] > 0 && !uy(b[1], b[2], 1.02)), G = d => Date.parse(d) / GUN;
  const F = d => B.filter(b => b[0] > G(d)).reduce((p, b) => p * b[1] / b[2], 1);
  // Bir sayının olası doğru hâlleri (bugünkü ölçekte): yazıldığı gibi; dönem sonu ile bildirim arasında (±45 gün) bölünme varsa ona göre; 1000'in katları
  const hal = (d, v, bil) => { const f = F(d), g = G(d), s = (bil ? G(bil) : g + 60) + 45, o = [1]; let c = 1; for (const b of B) if (b[0] > g - 5 && b[0] <= s) { c *= b[2] / b[1]; o.push(c); }
    const z = [[v * f, ""]]; for (const x of o.slice(1)) z.push([v * f * x, "bölünme"]); for (const k of [1e-3, 1e-6, 1e3, 1e6]) for (const x of o) z.push([v * f * k * x, "birim"]); return z.filter(x => x[0] >= 1e5 && x[0] < 2e11); };
  const S = D.map(d => { const o = {}; for (const t of SIRA) { const x = K.get(d)[t]; if (x && x[0] > 0) o[t] = hal(d, x[0], x[1]); } return o; });
  // Seviye: komşu dönemlerdeki bütün kaynakların (yazıldığı hâliyle) ortancası; dönemin kendi değeri sayılmaz
  const yan = (i, yon, n = 3) => { const L = []; let k = 0; for (let j = i + yon; j >= 0 && j < D.length && k < n; j += yon) { if (Math.abs(G(D[j]) - G(D[i])) > 800) break; const v = SIRA.map(t => S[j][t]?.find(z => !z[1])?.[0]).filter(v => v >= 1e5); if (v.length) { L.push(...v); k++; } } return L; };
  const pay = new Map(), not = [], supheli = [], bos = [];
  D.forEach((d, i) => {
    const f = F(d), once = med(yan(i, -1)), sonra = med(yan(i, 1)) ?? (guncel > 0 && Date.now() / GUN - G(d) < 400 ? guncel : null), tut = z => uy(z, once) || uy(z, sonra), ham = SIRA.map(t => K.get(d)[t]?.[0]).find(v => v > 0);
    const yaz = (z, neden) => { pay.set(d, z / f); if (neden) not.push([d, ham, Math.round(z / f), neden]); };
    if (!once && !sonra) { const z = SIRA.map(t => S[i][t]?.[0]?.[0]).find(v => v); if (z) yaz(z); return; }
    const ilk = SIRA.find(t => S[i][t] || K.get(d)[t]?.[0] > 0);
    // Yazıldığı gibi uyan, sonra ölçeği düzelince uyan ilk kaynak
    for (const duz of [0, 1]) for (const t of SIRA) { const z = S[i][t]?.filter(z => !!z[1] == !!duz && tut(z[0])).sort((a, b) => Math.min(...[once, sonra].filter(Boolean).map(r => Math.abs(Math.log(a[0] / r)))) - Math.min(...[once, sonra].filter(Boolean).map(r => Math.abs(Math.log(b[0] / r)))))[0];
      // Kapak ölçek düzeltmesiyle tutuyorsa, başka kaynağın sayısı yerine düzeltilmiş kapak tercih edilir
      if (z) { const kz = duz || t == ilk ? null : S[i][ilk]?.find(q => q[1] && uy(q[0], z[0], 1.1)); if (kz) return yaz(kz[0], kz[1]); return yaz(z[0], z[1] || (t == ilk ? "" : t)); } }
    // Hiçbiri komşulara uymuyor: iki kaynak birbirini tutuyorsa gerçek değişim
    const L = SIRA.map(t => S[i][t]?.find(z => !z[1])?.[0]).filter(Boolean); for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) if (uy(L[a], L[b], 1.25)) return yaz(L[a]);
    bos.push([d, ham]);
  });
  // Son dönemin sayısı borsanınkiyle uyuşmuyor ama bir önceki uyuşuyorsa önceki sayı sürer (TKO 2026/6: ortalama hisse o çeyrekte B sınıfını saymıyor)
  if (guncel > 0) for (let i = 1; i < D.length; i++) { const d = D[i], v = pay.get(d) * F(d), o = pay.get(D[i - 1]) * F(D[i - 1]); if (Date.now() / GUN - G(d) < 400 && v > 0 && !uy(v, guncel) && uy(o, guncel, 1.15)) { pay.set(d, o / F(d)); not.push([d, Math.round(v / F(d)), Math.round(o / F(d)), "önceki dönem"]); } }
  // Hiçbir kaynakla doğrulanamayan dönem yazılmaz (uygulama bir önceki dönemin sayısını kullanır)
  for (const [d, v] of bos) { not.push([d, v, null, "çıkarıldı"]); supheli.push([d, v]); }
  return { pay, not, supheli };
}

// Onarımsız geceler: arşivdeki dönemlerin (haftalık onarımdan geçmiş) sayısı aynen kalır, çıkarılmış olanlar geri gelmez. Yeni dönemin beyan edilen sayısı
// yalnız bir önceki dönemle uyumluysa yazılır; değilse hafta sonu onarımına kadar boş kalır (uygulama önceki dönemin sayısını kullanır).
export function payKoru(K, eski, bol = []) {
  const pay = new Map([...(eski.a?.OrdinarySharesNumber || []), ...(eski.q?.OrdinarySharesNumber || [])].map(x => [x[0], x[1]])), var_ = new Set(["q", "a"].flatMap(t => Object.values(eski[t] || {}).flatMap(L => L.map(x => x[0])))), bekleyen = [];
  const F = d => bol.filter(b => b[1] > 0 && b[2] > 0 && !uy(b[1], b[2], 1.02) && b[0] > Date.parse(d) / GUN).reduce((p, b) => p * b[1] / b[2], 1);
  for (const d of [...K.keys()].sort()) { if (var_.has(d) || pay.has(d)) continue; const v = SIRA.map(t => K.get(d)[t]?.[0]).find(v => v > 0), o = [...pay.keys()].filter(x => x < d).sort().at(-1); if (!v) continue;
    if (!o || uy(v * F(d), pay.get(o) * F(o))) pay.set(d, v); else bekleyen.push([d, v]); }
  return { pay, not: eski.onarim?.pay || [], bekleyen };
}

// SEC companyfacts → payOnar'ın beklediği kaynak tablosu. Aynı dönemin ilk gönderilen değeri kullanılır; kapakta birden fazla gün varsa en sonuncusu
// (eski yöntem bu günleri topluyordu ve DVA, PRU, ELV gibi şirketlerde sayı iki katına çıkıyordu). oran(d): makbuz (ADS) oranı, sayılar buna bölünür.
const FORM = /^(10-[KQ]|20-F|40-F)/;
export function payKaynak(F, oran = () => 1) {
  const K = new Map(), koy = (d, t, v, f) => { if (!(v > 0)) return; const o = K.get(d) || K.set(d, {}).get(d); if (!o[t]) o[t] = [v / oran(d), f]; };
  const L = (et, birim) => ["us-gaap", "ifrs-full"].flatMap(n => F?.facts?.[n]?.[et]?.units?.[birim] || []).filter(x => FORM.test(x.form || "")).sort((a, b) => a.filed.localeCompare(b.filed));
  // Kapak sayısı, bildirimin dönem sonuna yazılır
  const don = new Map(); for (const n of ["us-gaap", "ifrs-full"]) for (const v of Object.values(F?.facts?.[n] || {})) for (const l of Object.values(v.units || {})) for (const x of l) if (FORM.test(x.form || "") && !(don.get(x.accn) > x.end)) don.set(x.accn, x.end);
  const kap = new Map(); for (const l of Object.values(F?.facts?.dei?.EntityCommonStockSharesOutstanding?.units || {})) for (const x of l) { if (!FORM.test(x.form || "") || !don.get(x.accn)) continue; const e = kap.get(x.accn); if (!e || x.end > e.end) kap.set(x.accn, x); }
  for (const x of [...kap.values()].sort((a, b) => a.filed.localeCompare(b.filed))) koy(don.get(x.accn), "kapak", x.val, x.filed);
  const gec = (x, n) => G(x.filed) - G(x.end) <= n, G = d => Date.parse(d) / GUN, sure = x => x.start ? G(x.end) - G(x.start) : 0;
  for (const et of ["CommonStockSharesOutstanding", "NumberOfSharesOutstanding"]) for (const x of L(et, "shares")) if (!x.start && gec(x, 130)) koy(x.end, "bilanco", x.val, x.filed);
  // Ortalama hisse: önce o dönemin kendi bildirimi, yoksa sonraki yılın karşılaştırma sütunu
  for (const et of ["WeightedAverageNumberOfDilutedSharesOutstanding", "AdjustedWeightedAverageShares", "WeightedAverageNumberOfSharesOutstandingBasic", "WeightedAverageShares"]) { const T = L(et, "shares");
    for (const n of [130, 500]) for (const uzun of [0, 1]) for (const x of T) if (gec(x, n) && (uzun ? sure(x) > 100 : sure(x) >= 80 && sure(x) <= 100)) koy(x.end, "ortalama", x.val, x.filed); }
  const ni = new Map(L("NetIncomeLoss", "USD").map(x => [x.start + "|" + x.end, x.val]));
  for (const et of ["EarningsPerShareDiluted", "EarningsPerShareBasic"]) for (const x of L(et, "USD/shares")) { const k = ni.get(x.start + "|" + x.end); if (k && gec(x, 130) && Math.abs(x.val) >= 0.1) koy(x.end, "eps", k / x.val, x.filed); }
  return K;
}
