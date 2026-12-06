# Kajian XAUUSD EA Robot

Buka **XAUUSD-Backtest-Explorer.html** daripada pakej Explorer yang dimuat turun dan diekstrak. Halaman itu mengandungi 838 EA bagi ujian 60 bulan, paparan ujian 12 bulan, perbandingan grouped recovery dan tiga versi EA gabungan.

## Replay gabungan dengan carry baki

EA-207, EA-036 dan EA-203 menggunakan satu akaun simulasi jenis hedging bagi setiap versi. Modal US$20 didepositkan sekali pada Jan 2010. Baki diteruskan hingga Okt 2026. Asal dan ulangan bagi setiap versi menggunakan 521,892,284 tick daripada arkib, kelewatan 500 ms dan kos tambahan US$0.10 setiap auns.

| Versi | Baki akhir selepas kos | Untung bersih | Drawdown ekuiti | Bulan untung | Stop-out dalam kedua-dua pusingan |
|---|---:|---:|---:|---:|---:|
| Lama | US$857.94 | US$837.94 | 31.17% | 123/202 | 0 / 0 |
| Baharu | US$907.79 | US$887.79 | 26.53% | 133/202 | 0 / 0 |
| Gandaan | US$6,283.00 | US$6,263.00 | 46.86% | 113/202 | 0 / 0 |

Ujian yang bermula semula dengan US$20 untuk setiap tempoh mencatat stop-out dalam empat daripada enam kes bagi setiap pusingan. Versi Lama terhenti dalam 2019–2020. Ketiga-tiga versi terhenti dalam Apr–Okt 2026. Pakej gabungan menyertakan lejar simulasi, rekod bulanan dan tahunan serta petikan bukti MT5.

## Pakej data

- [Explorer untuk dibuka di Mac](<https://github.com/AymanAziz/EA-robot/releases/download/trade-research-20261206/xauusd-explorer.zip>)
- [Ujian asal dan ulangan gabungan](<https://github.com/AymanAziz/EA-robot/releases/download/trade-research-20261206/xauusd-combined-evidence.zip>)
- [Katalog 838 EA · data 60 bulan](<https://github.com/AymanAziz/EA-robot/releases/download/trade-research-20261206/xauusd-catalogue-60m-structured.zip>)
- [Katalog · data 12 bulan](<https://github.com/AymanAziz/EA-robot/releases/download/trade-research-20261206/xauusd-catalogue-12m-structured.zip>)
- [Grouped recovery](<https://github.com/AymanAziz/EA-robot/releases/download/trade-research-20261206/xauusd-grouped-recovery-structured.zip>)

Salinan awam berisi hasil kajian, data turunan, pautan kod sumber asal dan lejar simulasi terpilih. Resit JSON mengekalkan SHA-256 arkib MT5 asal sebagai rekod provenance. Pakej terbitan menggunakan manifest SHA-256 sendiri.
