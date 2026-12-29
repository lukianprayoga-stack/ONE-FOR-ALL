# Modul bersama

File di folder ini dipakai oleh **OFA Hub** (`index.html`) dan **Store Head Kit** (`blind-counting/index.html`):
BA Blind Counting, Rekap Kas, Rekap Budget, Produk Promo, Kalkulator Lembur, New Arrival, dan Bukti Iklan.
`harga.js` (Cek Kenaikan Harga) saat ini hanya dipasang di Store Head Kit.

Setiap file mendaftarkan `SHKMOD.<nama>(ST, BIG, stSave, H)`. Aplikasi memanggilnya dengan objek host `SHKHOST`
yang berisi perbedaan antar-aplikasi: nama aplikasi di cetakan, tempat penyimpanan data, koneksi server, PIN, dan catatan aktivitas.

Setelah mengubah file di sini, naikkan angka `?v=` di kedua `index.html` dan di kedua `sw.js` (beserta versi cache) agar HP mengambil versi baru.
