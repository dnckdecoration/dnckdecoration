# DNCK DECORATION — Situs Klien & Panel Admin

Frontend statis (GitHub Pages) untuk DNCK DECORATION: galeri dekorasi, kalender ketersediaan
(maks. 3 pemasangan/hari), pemesanan online, dan panel admin (pesanan, biaya kru, laporan laba).

- Backend: Google Apps Script REST API (URL diatur di `js/config.js`).
- Panel admin: buka `https://USERNAME.github.io/NAMA-REPO/#admin`.

## Struktur

```
index.html
favicon.svg
.nojekyll
css/style.css
js/config.js   ← isi GAS_URL (URL Web App /exec)
js/app.js
```

## Memperbarui situs

```bash
git add .
git commit -m "Deskripsi perubahan"
git push
```
