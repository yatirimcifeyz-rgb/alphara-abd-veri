// Kripto veri kaynakları tanısı (bir kez çalıştırılır): hangi açık API GitHub Actions'tan yanıt veriyor
const U=[
 ["coingecko markets","https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1&price_change_percentage=1h,24h,7d,30d,1y"],
 ["coingecko global","https://api.coingecko.com/api/v3/global"],
 ["binance vision klines","https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=1000&startTime=1500000000000"],
 ["binance vision 24hr","https://data-api.binance.vision/api/v3/ticker/24hr?type=MINI"],
 ["binance api","https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=5"],
 ["yahoo BTC","https://query1.finance.yahoo.com/v8/finance/chart/BTC-USD?range=max&interval=1d"],
 ["fear greed","https://api.alternative.me/fng/?limit=0&format=json"],
 ["cryptocompare","https://min-api.cryptocompare.com/data/v2/histoday?fsym=BTC&tsym=USD&limit=2000"],
 ["coinpaprika","https://api.coinpaprika.com/v1/tickers?limit=5"],
 ["coincap","https://api.coincap.io/v2/assets?limit=5"],
 ["kraken","https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=1440"],
 ["coinbase","https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=86400"],
];
for(const [ad,u] of U){try{const r=await fetch(u,{headers:{"User-Agent":"Mozilla/5.0 AlpharaVeri","Accept":"application/json"},signal:AbortSignal.timeout(20000)});const t=await r.text();
  let ek="";try{const j=JSON.parse(t);ek=Array.isArray(j)?"dizi "+j.length:Object.keys(j).slice(0,6).join(",");if(ad=="binance vision klines")ek+=" ilk "+new Date(j[0][0]).toISOString().slice(0,10);if(ad=="coingecko markets")ek+=" örn "+JSON.stringify(j[0]).slice(0,600);if(ad=="fear greed")ek+=" n="+j.data?.length}catch(e){ek=t.slice(0,150)}
  console.log(ad,"→",r.status,t.length,"B",ek)}catch(e){console.log(ad,"→ HATA",e.message)}}
