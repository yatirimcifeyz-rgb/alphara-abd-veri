"""Skill sinyallerinin geçmiş sınaması → data/firsat_test.json (elle çalıştırılır, gece işinde yoktur).

Her 10 işlem gününde bir, o günkü endeks üyeleri ve yalnız o güne kadarki fiyatlarla skill betikleri aynen çalıştırılır.
Alım ertesi günün açılışından; getiri 20 ve 60 işlem günü sonraki kapanışa göre, aynı günkü üyelerin ortalamasından farkıdır.
Maliyet ve temettü yok. Yahoo'da verisi kalmayan eski üyeler eksik olduğundan mutlak getiriler iyimserdir; fark daha güvenilirdir.

Kullanım: python gecmis_test.py <data klasörü> [süreç sayısı]
"""
import bisect
import contextlib
import datetime as dt
import glob
import io
import json
import math
import os
import sys
import tempfile
from multiprocessing import Pool
from pathlib import Path

BURASI = Path(__file__).resolve().parent
sys.path.insert(0, str(BURASI))
import fmp_yerel as fy  # noqa: E402

T = BURASI / "trading"
VERI = sys.argv[1] if len(sys.argv) > 1 else "data"
ADIM, UFUK, ILK = 10, (20, 60), "2018-01-02"


class GecmisDepo(fy.Depo):
    """Yalnız `kesim` gününe kadar olan fiyatları ve o günkü üyeleri gösterir."""

    def kur(self):
        self.deg = [(x["t"], x.get("ekle"), x.get("cikar"), a) for a, L in
                    (("sp", self.meta["deg"]), ("nd", self.meta["ndx"]["deg"])) for x in L]
        self.simdi = {"sp": {h["s"] for h in self.meta["liste"]}, "nd": {h["s"] for h in self.meta["ndx"]["liste"]}}
        self.eski = {}
        for s in set().union(*self.simdi.values(), {y for x in self.deg for y in x[1:3] if y}, {"SPY"}):
            B = list(reversed(super().barlar(s)))
            if B:
                self.eski[s] = (B, [b["date"] for b in B])
        self.tumuye = dict(self.uye)

    def git(self, gun):
        self.kesim = gun
        U = {k: set(v) for k, v in self.simdi.items()}
        for t, ekle, cikar, a in sorted(self.deg, key=lambda x: x[0], reverse=True):
            if t <= gun:
                break
            U[a].discard(ekle)
            if cikar:
                U[a].add(cikar)
        S = {s for s in U["sp"] | U["nd"] if s in self.eski and self.eski[s][1][0] <= gun <= self.eski[s][1][-1]}
        self.uye = {s: self.tumuye.get(s, {"s": s, "ad": s, "sek": "", "alt": ""}) for s in sorted(S)}
        self.beklenen = len(U["sp"] | U["nd"])
        self._kes = {}

    def barlar(self, s):
        s = fy.dosya_ad(s)
        if s not in self._kes:
            B, G = self.eski.get(s, ([], []))
            i = bisect.bisect_right(G, self.kesim)
            self._kes[s] = B[max(0, i - 300):i][::-1]
        return self._kes[s]

    def gecmis(self, s, bas, bit):  # istemci aralığı bugüne göre kurar; geçmiş güne göre kesilmiş seri verilir
        return [{"symbol": s, **b} for b in self.barlar(s)]


def ileri(depo, s, gun, n):
    B, G = depo.eski[s]
    i = bisect.bisect_right(G, gun)
    j = i + n - 1
    if i >= len(B) or not B[i]["open"]:
        return None
    # Bu arada borsadan çıkan hissede son fiyat kullanılır
    return (B[min(j, len(B) - 1)]["close"] / B[i]["open"] - 1) * 100


def gun_calis(gun):
    import requests

    global D
    D.git(gun)
    requests.Session.get = lambda self, url, params=None, **k: fy.yanitla(D, url, params)
    fy.time.sleep = lambda s: None
    sin = {}
    with tempfile.TemporaryDirectory() as td, contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        sys.argv = ["screen_vcp.py", "--full-sp500", "--top", "2000", "--output-dir", td]
        VCP.main()
        R = json.loads(Path(glob.glob(td + "/vcp_*.json")[0]).read_text())["results"]
    al = lambda k: [fy.dosya_ad(r["symbol"]) for r in R if k(r)]
    sin["trend"] = al(lambda r: True)
    sin["vcp"] = al(lambda r: r["valid_vcp"] and r["execution_state"] in ("Pre-breakout", "Breakout"))
    sin["kurulum"] = al(lambda r: r["setup_candidate"]["candidate"])
    sin["odak"] = al(lambda r: r["setup_candidate"]["candidate"] and r["setup_candidate"].get("focus"))
    sin["kirilim"] = al(lambda r: r["breakout_today"]["triggered_today"] or r["early_entry"]["triggered_today"])
    S = list(D.uye)
    snap = {"schema_version": 1, "as_of": gun, "benchmark": "SPY", "price_basis": "split_adjusted", "data_source": "yerel",
            "universe": {"name": "SP500+NDX", "symbols": [fy.fmp_kod(s) for s in S], "membership_as_of": gun,
                         "point_in_time": True, "complete": True},
            "prices": {fy.fmp_kod(s): D.barlar(s)[::-1] for s in ["SPY", *S]}, "metadata": {}, "fetch_errors": []}
    rk = RS.rank_snapshot(snap, top=20)
    sin["guc"] = [fy.dosya_ad(r["symbol"]) for r in rk["selected"]]
    o = {"gun": gun, "uye": len(S), "beklenen": D.beklenen, "s": {}}
    for n in UFUK:
        H = {s: ileri(D, s, gun, n) for s in S}
        v = [x for x in H.values() if x is not None]
        ort = sum(v) / len(v)
        o["s"][n] = {"ort": ort, "spy": ileri(D, "SPY", gun, n),
                     **{k: [H[s] for s in L if H.get(s) is not None] for k, L in sin.items()}}
    return o


def baslat():
    global D, VCP, RS
    os.environ["FMP_API_KEY"] = "yerel"
    sys.path.insert(0, str(T / "relative-strength-ranker/scripts"))
    import rank_rs as RS_

    sys.path.insert(0, str(T / "vcp-screener/scripts"))
    import screen_vcp as VCP_

    VCP, RS = VCP_, RS_
    D = GecmisDepo(VERI)
    D.kur()


def ozetle(R, n, k):
    """Eşit ağırlıklı sepet: önce günün ortalama farkı, sonra günlerin ortalaması. t: 20 günde örtüşme azdır, 60'ta seyreltilir."""
    F = [(x["gun"], sum(L) / len(L) - x["s"][n]["ort"], len(L), sum(L) / len(L)) for x in R if (L := x["s"][n][k])]
    if len(F) < 8:
        return {"gun": len(F), "sinyal": sum(f[2] for f in F)}
    m = sum(f[1] for f in F) / len(F)
    G = F[:: max(1, n // ADIM)]
    mg = sum(f[1] for f in G) / len(G)
    sd = math.sqrt(sum((f[1] - mg) ** 2 for f in G) / (len(G) - 1))
    yar = lambda a: round(sum(f[1] for f in a) / len(a), 2) if len(a) > 4 else None
    return {"gun": len(F), "sinyal": sum(f[2] for f in F), "getiri": round(sum(f[3] for f in F) / len(F), 2), "fark": round(m, 2),
            "t": round(mg / (sd / math.sqrt(len(G))), 2), "kazanan": round(100 * sum(f[1] > 0 for f in F) / len(F)),
            "ilk": yar([f for f in F if f[0] < "2023"]), "son": yar([f for f in F if f[0] >= "2023"])}


def main():
    spy = json.loads((Path(VERI) / "f/SPY.json").read_text())
    gunler = [fy.gun_yaz(g) for g in spy["t"]]
    gunler = [g for g in gunler if g >= ILK]
    gunler = gunler[: len(gunler) - max(UFUK) - 1][::ADIM]
    with Pool(int(sys.argv[2]) if len(sys.argv) > 2 else 4, initializer=baslat) as p:
        R = p.map(gun_calis, gunler, chunksize=4)
    K = ["trend", "vcp", "kurulum", "odak", "kirilim", "guc"]
    o = {"yapildi": dt.date.today().isoformat(), "ilk": gunler[0], "son": gunler[-1], "adim": ADIM, "gun": len(R),
         "kapsam": round(100 * sum(x["uye"] for x in R) / sum(x["beklenen"] for x in R), 1),
         "evren": {n: {"ort": round(sum(x["s"][n]["ort"] for x in R) / len(R), 2), "spy": round(sum(x["s"][n]["spy"] for x in R) / len(R), 2)} for n in UFUK},
         "s": {k: {n: ozetle(R, n, k) for n in UFUK} for k in K}}
    (Path(VERI) / "firsat_test.json").write_text(json.dumps(o, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(json.dumps(o, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
