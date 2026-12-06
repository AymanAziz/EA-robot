# Gabungan 3 EA XAUUSD

Buka [Banding Mudah](XAUUSD-Gabungan-3-EA-Banding-Mudah.html) dalam pelayar. Selepas memuat turun atau mengklon repositori, buka fail HTML itu terus melalui `file://`. Kekalkan folder `combined-207-036-203` di sebelah fail HTML supaya graf dan pautan data berfungsi.

Tiga versi diuji dalam MT5 dari **1 Januari 2010 hingga 31 Oktober 2026 (UTC)**. Tarikh akhir eksklusif ialah 1 November 2026. Setiap versi bermula dengan US$20 pada XAUUSD dengan kelewatan 500 ms. Baki dan untung rugi mengambil kira kos tambahan US$0.10 setiap auns semasa penutupan. Amaun susut nilai dalam ringkasan MT5 dinyatakan dalam sen AS.

- Asal · [Bulanan](combined-207-036-203/runs/shared-usd20-2010/monthly.csv) · [Tahunan](combined-207-036-203/runs/shared-usd20-2010/annual.csv) · [Ringkasan MT5](combined-207-036-203/runs/shared-usd20-2010/summary.json)
- Baharu · [Bulanan](combined-207-036-203/runs/shared-usd20-targeted-growth-2010/monthly.csv) · [Tahunan](combined-207-036-203/runs/shared-usd20-targeted-growth-2010/annual.csv) · [Ringkasan MT5](combined-207-036-203/runs/shared-usd20-targeted-growth-2010/summary.json)
- Gandaan · [Bulanan](combined-207-036-203/runs/shared-usd20-doubling-growth-2010/monthly.csv) · [Tahunan](combined-207-036-203/runs/shared-usd20-doubling-growth-2010/annual.csv) · [Ringkasan MT5](combined-207-036-203/runs/shared-usd20-doubling-growth-2010/summary.json)

Model unjuran menggunakan data bulanan dari November 2021 hingga Oktober 2026 untuk mensimulasikan 12 bulan.

## Ujian semula MT5

Enam ujian berasingan bermula dengan US$20 dalam akaun simulasi hedging. Kelewatan ialah 500 ms. Baki akhir termasuk caj tambahan US$0.10 seauns semasa penutupan.

| Tempoh diminta (UTC) | Versi | Baki akhir | DD ekuiti MT5 | Keputusan |
|---|---|---:|---:|---|
| Jan 2019–Dis 2020 | Lama | −US$1.63 | 100.94% | Stop-out 2019-09-04 |
| Jan 2019–Dis 2020 | Baharu | US$30.58 | 62.38% | Selesai |
| Jan 2019–Dis 2020 | Gandaan | US$30.80 | 62.38% | Selesai |
| Apr–Okt 2026 | Lama | −US$1.09 | 101.30% | Stop-out 2026-05-04 |
| Apr–Okt 2026 | Baharu | −US$0.56 | 99.98% | Stop-out 2026-05-04 |
| Apr–Okt 2026 | Gandaan | −US$0.56 | 99.98% | Stop-out 2026-05-04 |

Stop-out menamatkan ujian lebih awal. Baki dan drawdown bagi baris tersebut merangkumi tempoh sehingga ia terhenti. Ujian ini menggunakan deposit baharu bagi setiap tempoh, sementara replay 2010–2026 membawa baki ke hadapan.

[Muat turun enam keputusan dengan liputan tick (CSV)](combined-207-036-203/retest-results.csv)
