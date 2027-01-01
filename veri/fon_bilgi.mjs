// Fonların künyesi (TEFAS): şemsiye tür, kategori, kurucu, ücretler, risk değeri, valör, alım satım durumu → data/fon/bilgi.json
// Ücret ve TEFAS'ta açık olup olmadığı her gün toplu yanıttan; risk, valör, kategori gibi fon başına istenen alanlar haftada bir (HEPSI=1) ya da yeni fonda.
import { gunOku, oku, yaz, bekle, bugun, gs, tefas, aralik } from "./fon_ortak.mjs";
const E = oku("bilgi.json", { f: {} }), G = gunOku(), bg = bugun(), HEP = process.env.HEPSI == "1" || !Object.keys(E.f).length, F = {};
const s2 = v => { if (v == null || v === "") return null; const x = +String(v).replace(/\./g, "").replace(",", "."); return isFinite(x) ? x : null; };
const KUR = new Map(); for (const t of ["YAT", "EMK", "BYF"]) for (const x of await tefas("fonKurucuGetir", { dil: "TR", fonTipi: t }).catch(() => [])) KUR.set(x.kurucuKodu, x.kurucuUnvan);
const Y = {}; for (const t of ["YAT", "EMK", "BYF"]) { let L = []; for (let i = 0; i < 7 && L.length < (t == "BYF" ? 10 : 200); i++) L = await tefas("fonYonetimBazliBilgiGetir", aralik(t, bg - i, bg - i)).catch(() => []); console.log(t, "yönetim", L.length); for (const x of L) Y[x.fonKodu] = x; await bekle(400); }
const kod = Object.keys(G.f); let n = 0, h = 0;
for (const k of kod) { const y = Y[k], e = E.f[k] || {}, o = F[k] = { ...e }; if (y) { o.sem = y.fonTurAciklama ?? o.sem; o.tf = y.tefasDurum ? 1 : 0; o.kur = KUR.get(y.kurucuKod) ?? o.kur; o.uc = s2(y.uygulananYu1Y) ?? o.uc; o.ucT = s2(y.fonIcTuzukYu1G) ?? o.ucT; o.gid = s2(y.fonTopGiderKesoran) ?? o.gid; } }
const I = kod.filter(k => G.f[k][0] != "BYF" && (HEP || F[k].kat === undefined)); let i = 0;
await Promise.all([1, 2, 3].map(async () => { while (i < I.length) { const k = I[i++], o = F[k]; try {
  const [p] = await tefas("fonProfilBilgiGetir", { fonKodu: k, dil: "TR" }, { dene: 4 }), [b] = await tefas("fonBilgiGetir", { fonKodu: k, dil: "TR" }, { dene: 4 });
  if (p) { const c = v => v == null || v === "" ? undefined : v; Object.assign(o, { isin: c(p.isinKodu), dur: c(p.tefasDurum), risk: +p.riskDegeri || undefined, vs: c(p.fonSatisValor), va: c(p.fonGeriAlisValor), kap: c(p.kapLink), fi: c(p.faizIcerigi), gk: c(p.girisKomisyonu), ck: c(p.cikisKomisyonu), s0: c(p.basIsSaat), s1: c(p.sonIsSaat) }); }
  if (b) Object.assign(o, { kat: b.fonKategori || null, kd: b.kategoriDerece ?? undefined, kn: b.kategoriFonSay ?? undefined }); else if (o.kat === undefined) o.kat = null; n++;
} catch (e) { h++; if (h < 5) console.log(k, e.message); } await bekle(60); if (i % 300 == 0) console.log(i, "/", I.length); } }));
if (I.length > 50 && h > I.length * .2) throw new Error("künye isteklerinin çoğu başarısız: " + h);
if (process.env.ORNEK) for (const k of ["TTE", "AFT", "MAC", "AAL", "NNF", "AVR", "GLDTR", "ZPX30"]) console.log(k, JSON.stringify(F[k]));
yaz("bilgi.json", { guncel: new Date().toISOString(), tam: HEP ? gs(bg) : E.tam, f: F }); console.log("bilgi.json", Object.keys(F).length, "fon, künye", n, "hata", h);
