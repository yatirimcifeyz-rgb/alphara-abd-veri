"""ABD Fırsatlar ekranının verisi → data/firsat.json (her gece, fiyat ve bilanço adımlarından sonra).

Hesapları claude-trading-skills betikleri (trading/ altında, değiştirilmemiş) yapar; bu dosya onları depodaki veriyle
çalıştırır ve sonuçlarını küçük bir dosyada toplar. Bir skill hata verirse diğerleri yine yazılır, hata `hata` alanına girer.

Kullanım: python firsat.py [data klasörü]
"""
import datetime as dt
import glob
import json
import os
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

BURASI = Path(__file__).resolve().parent
sys.path.insert(0, str(BURASI))
from fmp_yerel import Depo, dosya_ad, fmp_kod  # noqa: E402

T = BURASI / "trading"
r2 = lambda v, n=2: None if v is None else round(float(v), n)


def calistir(veri, ad, betik, *arg, cikis, desen, yerel=True):
    komut = [sys.executable, *([str(BURASI / "fmp_yerel.py"), str(veri)] if yerel else []), str(T / ad / "scripts" / betik), *arg, "--output-dir", str(cikis)]
    r = subprocess.run(komut, capture_output=True, text=True, timeout=600, env={**os.environ, "FMP_API_KEY": "yerel"})
    L = sorted(glob.glob(str(Path(cikis) / desen)))
    if r.returncode or not L:
        raise RuntimeError(f"{ad}: çıkış {r.returncode} · {(r.stderr or r.stdout).strip()[-300:]}")
    return json.loads(Path(L[-1]).read_text(encoding="utf-8"))


def dagitim(veri, td):
    j = calistir(veri, "ibd-distribution-day-monitor", "ibd_monitor.py", "--symbols", "QQQ,SPY", "--instrument", "QQQ", cikis=td, desen="ibd_*.json")["market_distribution_state"]
    return {"risk": j["overall_risk_level"], "gun": j["as_of"], "L": [
        {"s": x["symbol"], "d5": x["d5_count"], "d15": x["d15_count"], "d25": x["d25_count"],
         "gunler": [[d["date"], r2(d["pct_change"] * 100)] for d in x["active_distribution_days"]]} for x in j["index_results"]]}


def dip(veri, td):
    j = calistir(veri, "ftd-detector", "ftd_detector.py", "--nasdaq-symbol", "QQQ", cikis=td, desen="ftd_*.json")

    def tek(x):
        sl, ra, f = x.get("swing_low") or {}, x.get("rally_attempt") or {}, x.get("ftd") or {}
        return {"durum": x["state"], "dipGun": sl.get("date"), "dusus": r2(sl.get("decline_pct")), "sayac": ra.get("current_day_count"),
                "sinir": ra.get("reference_low"), "onayGun": f.get("ftd_date"), "onayYuzde": r2(f.get("gain_pct"))}
    return {"durum": j["market_state"]["combined_state"], "sp": tek(j["sp500"]), "nq": tek(j["nasdaq"]), "kalite": j["quality_score"]["total_score"]}


def kirilim(veri, td):
    R = calistir(veri, "vcp-screener", "screen_vcp.py", "--full-sp500", "--top", "2000", cikis=td, desen="vcp_*.json")
    o = []
    for r in R["results"]:
        k, bt, ee = r["setup_candidate"], r["breakout_today"], r["early_entry"]
        tam = r["valid_vcp"] and r["execution_state"] in ("Pre-breakout", "Breakout")
        kir = bool(bt["triggered_today"] or ee["triggered_today"])
        if not (tam or k["candidate"] or kir):
            continue
        # Giriş seviyesi ve zarar kes: kurulum varsa tabanın kendi derinliği, yoksa skill'in VCP zarar kes seviyesi
        if k["candidate"]:
            pivot, tur, der = k["pivot_price"], k["setup_type"], k.get("base_depth_pct")
            stop = pivot * (1 - der / 100) if der else None
        elif tam:
            pivot, tur, stop = r["pivot_proximity"]["pivot_price"], "vcp", r["pivot_proximity"].get("stop_loss_price")
        else:
            pivot, tur, stop = (bt["pivot_price"], bt["setup_type"] or "vcp", None) if bt["triggered_today"] else (ee["pause_high"], "erken", None)
        o.append({"s": dosya_ad(r["symbol"]), "tur": tur, "pivot": r2(pivot), "fiyat": r2(r["price"]), "uzak": r2((r["price"] / pivot - 1) * 100) if pivot else None,
                  "stop": r2(stop), "tam": int(tam), "odak": int(bool(k.get("focus"))), "kir": int(kir), "sira": k.get("rank")})
    o.sort(key=lambda x: (-x["kir"], -x["tam"], -x["odak"], x["sira"] or 999))
    c = R["evaluation_coverage"]
    return {"L": o, "bakilan": c["evaluated"], "evren": c["universe_size"], "trend": len(R["results"])}


def guc(veri, td, depo):
    S = [fmp_kod(s) for s in depo.uye]
    spy = depo.barlar("SPY")
    gun = spy[0]["date"]
    snap = {"schema_version": 1, "as_of": gun, "benchmark": "SPY", "price_basis": "split_adjusted", "data_source": "Yahoo Finance (alphara-abd-veri)",
            "universe": {"name": "S&P 500 + Nasdaq 100", "symbols": S, "membership_as_of": gun, "point_in_time": True, "complete": True},
            "prices": {s: depo.barlar(s)[:300][::-1] for s in ["SPY", *S]}, "metadata": {}, "fetch_errors": []}
    f = Path(td) / "girdi.json"
    f.write_text(json.dumps(snap), encoding="utf-8")
    j = calistir(veri, "relative-strength-ranker", "rank_rs.py", "--input", str(f), "--top", "20", cikis=Path(td) / "rs", desen="rs_ranking.json", yerel=False)
    p = lambda x, k: r2(x["periods"][k]["return_pct"], 1)
    return {"gun": gun, "sirali": j["coverage"]["ranked"], "L": [
        {"s": dosya_ad(x["symbol"]), "sira": x["rank"], "puan": r2(x["rs_percentile"], 1), "a3": p(x, "3m"), "a6": p(x, "6m"), "a12": p(x, "12m"),
         "zirve": r2(x["diagnostics"]["pct_below_52w_high_close"], 1)} for x in j["selected"]]}


def bilanco(veri, td):
    R = calistir(veri, "pead-screener", "screen_pead.py", "--lookback-days", "40", "--max-api-calls", "5000", "--top", "500", cikis=td, desen="pead_*.json")["results"]
    L = [x for x in R if x["stage"] in ("BREAKOUT", "SIGNAL_READY")]
    L.sort(key=lambda x: (x["stage"] != "BREAKOUT", -x["composite_score"]))
    return {"L": [{"s": dosya_ad(x["symbol"]), "gun": x["earnings_date"], "bosluk": r2(x["gap_pct"], 1), "asama": x["stage"], "seviye": r2((x["red_candle"] or {}).get("high")),
                   "stop": r2(x["stop_price"]), "fiyat": r2(x["current_price"]), "puan": r2(x["composite_score"], 0)} for x in L[:30]], "toplam": len(R)}


def main():
    veri = Path(sys.argv[1] if len(sys.argv) > 1 else "data").resolve()
    depo = Depo(veri)
    o = {"guncel": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), "gun": depo.barlar("SPY")[0]["date"], "hata": []}
    isler = {"dagitim": dagitim, "dip": dip, "kirilim": kirilim, "bilanco": bilanco, "guc": lambda v, t: guc(v, t, depo)}

    def tek(ad):
        t0 = time.time()
        with tempfile.TemporaryDirectory() as td:
            try:
                return ad, isler[ad](veri, td), None, time.time() - t0
            except Exception as e:  # biri bozulursa diğerleri yazılır
                return ad, None, f"{ad}: {type(e).__name__}: {e}"[:400], time.time() - t0

    # Her skill ayrı süreçte çalışır, birbirinden bağımsızdır
    with ThreadPoolExecutor(4) as h:
        for ad, sonuc, hata, sn in h.map(tek, isler):
            print(f"  {ad}: {sn:.1f} sn")
            if hata:
                o["hata"].append(hata)
            else:
                o[ad] = sonuc
    (veri / "firsat.json").write_text(json.dumps(o, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Fırsatlar {o['gun']}: " + ", ".join(f"{k} {len(o[k]['L'])}" for k in ("guc", "kirilim", "bilanco") if k in o) + f" · hata {len(o['hata'])}")
    for h in o["hata"]:
        print("  " + h)
    if len(o["hata"]) == 5:
        sys.exit(1)


if __name__ == "__main__":
    main()
