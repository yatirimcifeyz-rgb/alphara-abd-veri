"""Trading skill betiklerini değiştirmeden, ücretli FMP verisi yerine bu deponun data/ klasörüyle çalıştırır.

Kullanım: python fmp_yerel.py <data klasörü> <skill betiği> [betiğin argümanları]

requests.Session.get yerine geçer: betiklerin istediği FMP uçlarını (fiyat geçmişi, anlık fiyat, endeks üyeleri,
bilanço takvimi, şirket profili) yerel dosyalardan aynı biçimde yanıtlar. Ağa çıkmaz; tanımadığı adrese 404 döner.
"""
import datetime as dt
import json
import runpy
import sys
import time
from pathlib import Path
from urllib.parse import unquote, urlparse
from zoneinfo import ZoneInfo

EPOK = dt.date(1970, 1, 1)
NY = ZoneInfo("America/New_York")


def gun_yaz(g):
    return (EPOK + dt.timedelta(days=g)).isoformat()


def dosya_ad(s):
    """FMP kodu (BRK-B, ^GSPC) → depodaki dosya adı (BRK.B, GSPC)."""
    return s.lstrip("^").replace("-", ".")


def fmp_kod(s):
    return s.replace(".", "-")


class Depo:
    def __init__(self, kok):
        self.kok = Path(kok)
        self.meta = self.oku("meta.json")
        self.ozet = self.oku("ozet.json")["h"]
        self.son = self.oku("son.json")["h"]
        self.temel = (self.oku("temel.json", {}) or {}).get("h", {})
        self.haber = self.oku("haber.json", {}) or {}
        self.uye = {h["s"]: h for h in [*self.meta.get("ndx", {}).get("liste", []), *self.meta["liste"]]}
        self._bar = {}

    def oku(self, ad, yoksa=None):
        p = self.kok / ad
        if not p.exists():
            if yoksa is None:
                raise FileNotFoundError(p)
            return yoksa
        return json.loads(p.read_text(encoding="utf-8"))

    def barlar(self, s):
        """Yeniden eskiye günlük barlar (FMP sırası)."""
        f = dosya_ad(s)
        if f in self._bar:
            return self._bar[f]
        x = self.oku(f"f/{f}.json", {}) or {}
        y = self.son.get(f, {})
        o, son = [], -1
        for k in (x, y):
            for i, g in enumerate(k.get("t", [])):
                if g <= son or k["c"][i] is None:
                    continue
                son = g
                o.append({"date": gun_yaz(g), "open": k["o"][i], "high": k["h"][i], "low": k["l"][i],
                          "close": k["c"][i], "volume": k["v"][i]})
        o.reverse()
        self._bar[f] = o
        return o

    def gecmis(self, s, bas, bit):
        return [{"symbol": s, **b} for b in self.barlar(s) if bas <= b["date"] <= bit]

    def pd(self, s):
        v = self.temel.get(dosya_ad(s))
        return v[0] * 1e9 if v and v[0] else None

    def profil(self, s):
        h = self.uye.get(dosya_ad(s), {})
        return {"symbol": s, "companyName": h.get("ad", s), "name": h.get("ad", s), "sector": h.get("sek", ""),
                "industry": h.get("alt", ""), "exchange": "NASDAQ", "exchangeShortName": "NASDAQ", "country": "US",
                "marketCap": self.pd(s), "isActivelyTrading": True, "isEtf": False, "isFund": False}

    def fiyat(self, s):
        B = self.barlar(s)
        if not B:
            return None
        yil = B[:252]
        h50 = [b["volume"] for b in B[:50] if b["volume"] is not None]
        p = self.profil(s)
        return {**p, "price": B[0]["close"], "date": B[0]["date"], "volume": B[0]["volume"],
                "avgVolume": sum(h50) / len(h50) if h50 else None, "previousClose": B[1]["close"] if len(B) > 1 else None,
                "yearHigh": max(b["high"] for b in yil if b["high"]), "yearLow": min(b["low"] for b in yil if b["low"])}

    def bilancolar(self, bas, bit):
        """Bilanço açıklamaları. Saat, SEC kabul anından: 09:30'dan önce bmo, 16:00'dan sonra amc.

        SEC akşam 17:30'dan sonraki bildirimleri ertesi günün tarihiyle kaydeder; bu yüzden gün de kabul anından alınır.
        """
        if not hasattr(self, "_kz"):
            an = {}
            for x in self.haber.get("haber", []):
                if x[2] == "8-K" and "2.02" in (x[3] or "") and len(x) > 6 and x[6]:
                    an[(x[0], x[1])] = dt.datetime.fromtimestamp(x[6] / 1000, NY)
            self._kz = []
            for s, L in self.haber.get("kazanc", {}).items():
                if s not in self.uye:
                    continue
                for g in L[:3]:
                    t = an.get((s, g))
                    saat = None
                    gun = gun_yaz(g)
                    if t:
                        gun = t.date().isoformat()
                        d = t.hour * 60 + t.minute
                        saat = "bmo" if d < 570 else "amc" if d >= 960 else None
                    self._kz.append({"symbol": fmp_kod(s), "date": gun, "time": saat, "eps": None, "epsEstimated": None,
                                     "revenue": None, "revenueEstimated": None})
        return [x for x in self._kz if bas <= x["date"] <= bit]


class Yanit:
    def __init__(self, veri, kod=200):
        self.status_code = kod
        self._veri = veri
        self.text = "" if kod == 200 else "yerel veri yok"
        self.headers = {}
        self.ok = kod == 200

    def json(self):
        return self._veri


def yanitla(depo, url, params):
    p = dict(params or {})
    yol = urlparse(url).path.rstrip("/")
    if urlparse(url).hostname != "financialmodelingprep.com":
        return Yanit(None, 404)
    uc = yol.replace("/stable/", "").replace("/api/v3/", "")
    sym = unquote(p.get("symbol") or p.get("symbols") or "")
    if uc == "historical-price-eod/full":
        r = depo.gecmis(sym, p.get("from", "0000"), p.get("to", "9999"))
    elif uc in ("quote", "batch-quote"):
        r = [q for q in (depo.fiyat(s) for s in sym.split(",")) if q]
    elif uc.startswith("quote/"):
        r = [q for q in (depo.fiyat(s) for s in unquote(uc[6:]).split(",")) if q]
    elif uc in ("sp500-constituent", "sp500_constituent"):
        r = [{"symbol": fmp_kod(h["s"]), "name": h["ad"], "sector": h["sek"], "subSector": h["alt"]} for h in depo.uye.values()]
    elif uc in ("earnings-calendar", "earning_calendar"):
        r = depo.bilancolar(p.get("from", "0000"), p.get("to", "9999"))
        return Yanit(r)
    elif uc == "company-screener":
        r = [depo.profil(fmp_kod(s)) for s in depo.uye if (depo.pd(s) or 0) >= float(p.get("marketCapMoreThan", 0))]
    elif uc == "profile":
        r = [depo.profil(sym)]
    else:
        return Yanit(None, 404)
    return Yanit(r) if r else Yanit(None, 404)


def takvim_hizlandir():
    """Borsa takvimi kütüphanesi tatil listesini her gün sorgusunda baştan kurar (FTD için ~1 dk).

    Sorgulanan gün, yıllık bir takvimden kesilir; sonuç aynıdır.
    """
    try:
        from pandas_market_calendars.market_calendar import MarketCalendar
    except ImportError:
        return
    asil, bellek = MarketCalendar.schedule, {}

    def schedule(self, start_date, end_date, tz="UTC", market_times=None, **k):
        if k or not isinstance(start_date, dt.date) or not isinstance(end_date, dt.date) or start_date.year != end_date.year:
            return asil(self, start_date, end_date, tz=tz, **({"market_times": market_times} if market_times else {}), **k)
        a = (self.name, start_date.year, str(tz), str(market_times))
        if a not in bellek:
            y = start_date.year
            bellek[a] = asil(self, dt.date(y, 1, 1), dt.date(y, 12, 31), tz=tz, **({"market_times": market_times} if market_times else {}))
        return bellek[a].loc[str(start_date):str(end_date)]

    MarketCalendar.schedule = schedule


def main():
    veri, betik, *arg = sys.argv[1:]
    import requests

    depo = Depo(veri)
    requests.Session.get = lambda self, url, params=None, **k: yanitla(depo, url, params)
    requests.get = lambda url, params=None, **k: yanitla(depo, url, params)
    time.sleep = lambda s: None  # istek aralığı beklemesi yerel veride gereksiz
    betik = Path(betik).resolve()
    takvim_hizlandir()
    sys.path[0] = str(betik.parent)
    sys.argv = [str(betik), *arg]
    runpy.run_path(str(betik), run_name="__main__")


if __name__ == "__main__":
    main()
