# 🧾 Teklif & Fatura Oluşturucu

Tarayıcıda çalışan, kurulum gerektirmeyen teklif / fatura / proforma fatura hazırlama aracı. Sol tarafta formu doldurursunuz, sağda A4 önizleme canlı güncellenir; **PDF / Yazdır** ile PDF çıktısı alırsınız.

Sunucu yok, hesap yok: tüm veriler yalnızca tarayıcınızda (localStorage) tutulur.

> ⚠️ Bu araç bilgi amaçlı teklif/fatura **taslağı** üretir. Resmi e-Fatura / e-Arşiv belgesi yerine geçmez; resmi fatura için GİB portalı veya özel entegratör kullanın.

## Özellikler
- Teklif, Fatura ve Proforma Fatura
- Otomatik belge numarası (`TKF-2026-001`, `FTR-2026-001`, `PRF-2026-001`)
- Sınırsız kalem; kalem bazında KDV (%0, %1, %10, %20)
- Yüzdesel iskonto, KDV oran bazında ayrı gösterilir
- **Yazıyla tutar** ("Yalnız bin iki yüz otuz dört Türk Lirası elli altı Kuruş")
- TRY, USD, EUR, GBP
- Logo yükleme, IBAN ve not alanı, imza/kaşe alanı
- Firma bilgileriniz hatırlanır
- Belgeleri kaydetme, açma, **kopyalama** (tekliften faturaya geçiş için), silme
- JSON yedek alma / yükleme (başka bilgisayara taşımak için)
- Kuruş hatalarına karşı yuvarlamalı hesap, birim testleri ile doğrulanmış

## Kullanım
Canlı sürüm: https://buurakosee.github.io/invoice-generator/

Yerelde çalıştırmak için:
```bash
python3 -m http.server 8000
# http://localhost:8000
```

PDF için: **PDF / Yazdır** → hedef olarak "PDF olarak kaydet" seçin. Arka plan renklerinin çıkması için tarayıcıda "Arka plan grafikleri" seçeneğini açın. Dosya adı otomatik olarak belge numarası olur.

## Testler
```bash
node test/calc.test.js
```

## Geliştirici
Burak Köse · Plate Medya Prodüksiyon · [@buurakosee](https://github.com/buurakosee)

## Lisans
MIT
