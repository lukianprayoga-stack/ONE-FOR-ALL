/* Daftar toko pengguna OFA Hub (mode multi-toko).
   Setiap toko punya spreadsheet + Apps Script sendiri; data antartoko tidak tercampur.
   Buka toko lain lewat tautan:  …/ONE-FOR-ALL/?toko=<kode site>
   Tambahkan toko baru di DAFTAR setelah spreadsheet dan Apps Script-nya disiapkan,
   lalu naikkan angka ?v= untuk toko.js di index.html, minta/index.html dan sw.js. */
(function () {
  var DAFTAR = {
    '7014': {nama: 'EIGER Store Soekarno Solo Baru', pendek: 'EIGER Solo Baru',
      api: 'https://script.google.com/macros/s/AKfycbz8RsEb4k8Gn-CCwhQ7iWJ__7MoJRCP7y7jrtOfGMerTFef5hY2zZZfSCZ27dugMZ1C/exec'},
    // dulu EAS Mojosongo (2423). kunci: nama penyimpanan lokal lama tetap dipakai agar data & login di perangkat tidak hilang
    '7071': {nama: 'EIGER Store Mojosongo Surakarta', pendek: 'EIGER Mojosongo', kunci: '2423',
      api: 'https://script.google.com/macros/s/AKfycbxtcwOq0_kqmHYFnVcVVvwxQuIteV0BMmMd3PyRE2I8dvsyn-0f8nymqg41AZKM7beZOQ/exec'}
  };
  // kode site lama → kode baru (tautan ?toko= lama dan perangkat lama tetap masuk ke toko yang benar)
  var LAMA = {'2423': '7071'};
  var al = function (s) { return s && LAMA[s] ? LAMA[s] : s; };
  var ns = function (s) { return DAFTAR[s] && DAFTAR[s].kunci ? DAFTAR[s].kunci : s; };
  var UTAMA = '7014', SIMPAN = 'ofa_simpan_', ls = null;
  // Kunci milik satu toko: semua 'ofa_*' + PIN. Yang tetap ikut perangkat: tema, data peminta (halaman minta),
  // dan data aplikasi lain di alamat yang sama (Store Head Kit: bcapp_*, shk*).
  var TETAP = {ofa_toko: 1, ofa_theme: 1, ofa_minta: 1};
  var milikToko = function (k) { return !!k && !TETAP[k] && k.indexOf(SIMPAN) !== 0 && (k.indexOf('ofa_') === 0 || k === 'salesTrackingPin'); };
  try { ls = window.localStorage; } catch (e) {}
  var minta = null;
  try { minta = al(new URLSearchParams(location.search).get('toko')); } catch (e) {}
  var get = function (k) { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } };
  if (window.OFA_TOKO_BACA) {                                // halaman lain (mis. form minta): hanya baca ?toko=, tanpa pindah data
    var t = minta && DAFTAR[minta] ? minta : UTAMA;
    window.OFA_TOKO_DAFTAR = DAFTAR;
    window.OFA_TOKO = {site: t, nama: DAFTAR[t].nama, pendek: DAFTAR[t].pendek, api: DAFTAR[t].api, utama: t === UTAMA, kunci: ns(t)};
    return;
  }
  var dari = al(get('ofa_toko')) || UTAMA;                      // perangkat lama belum punya ofa_toko: datanya milik toko utama
  var ke = minta && DAFTAR[minta] ? minta : (DAFTAR[dari] ? dari : UTAMA);
  // Pindah toko di perangkat yang sama: data lokal toko lama disimpan sebagai ofa_simpan_<site>|<kunci>,
  // data toko tujuan dipulihkan. Tiap nilai DIPINDAH (hapus lalu tulis), bukan digandakan, jadi tidak butuh
  // ruang tambahan walaupun data Hub di perangkat besar. Data lokal tidak pernah terbawa ke toko lain.
  var SEP = '|';
  var pindah = function (a, b) {               // pindahkan satu nilai dari kunci a ke kunci b
    var v = ls.getItem(a);
    if (v === null) return false;
    ls.removeItem(a);
    try { ls.setItem(b, v); } catch (e) { ls.setItem(a, v); throw e; }   // ruang a baru saja kosong: pasti muat
    return true;
  };
  var kunci = function (cek) { var out = [], i, k; for (i = 0; i < ls.length; i++) { k = ls.key(i); if (cek(k)) out.push(k); } return out; };
  // Salinan data server (diunduh ulang otomatis saat halaman dibuka), bukan data yang hanya ada di perangkat.
  // SEMENTARA: punya batas umur (menit), tidak perlu ikut disimpan saat pindah toko.
  // BESAR: tanpa batas umur; tetap dipindah, tetapi dihapus bila ruang browser penuh.
  var SEMENTARA = ['ofa_week', 'ofa_video', 'ofa_sys', 'ofa_sk', 'ofa_sdr', 'ofa_rqt', 'ofa_restock', 'ofa_rapor2', 'ofa_pusat', 'ofa_pa', 'ofa_mt',
    'ofa_month', 'ofa_masuk', 'ofa_lost', 'ofa_co', 'ofa_bdv', 'ofa_bcu', 'ofa_bcj', 'ofa_arus', 'ofa_kt_ov', 'ofa_kt_prod'];
  var BESAR = ['ofa_stok', 'ofa_sales_cache', 'ofa_inv', 'ofa_shk_namadb', 'ofa_shk_namadb_v', 'ofa_shk_promo', 'ofa_shk_na'];
  var asal = function (k) { return k.indexOf(SIMPAN) === 0 && k.indexOf(SEP) > 0 ? k.slice(k.indexOf(SEP) + 1) : k; };
  var buang = function (L) {   // hapus salinan data server di toko aktif & semua toko tersimpan
    kunci(function (k) { return !!k && L.indexOf(asal(k)) >= 0 && (k.indexOf(SIMPAN) === 0 || milikToko(k)); }).forEach(function (k) { try { ls.removeItem(k); } catch (x) {} });
  };
  // ringkasan isi penyimpanan per aplikasi (tanpa isi data), untuk pesan bila tetap penuh
  var isi = function () {
    var G = {}, tot = 0, i, k, v, n, g;
    for (i = 0; i < ls.length; i++) {
      k = ls.key(i); v = ls.getItem(k) || ''; n = (k.length + v.length) * 2; tot += n;
      g = k.indexOf(SIMPAN) === 0 ? 'OFA Hub toko ' + (k.slice(SIMPAN.length).split(SEP)[0] || '?') + ' (tersimpan)' :
        (k.indexOf('bcapp_') === 0 || k.indexOf('shk') === 0) ? 'Store Head Kit' : (k.indexOf('bazar') === 0 || k.indexOf('bz') === 0) ? 'Bazar Kit' :
        (k.indexOf('ofa_') === 0 || k === 'salesTrackingPin') ? 'OFA Hub toko yang sedang dibuka' : 'Lainnya';
      G[g] = (G[g] || 0) + n;
    }
    return {total: tot, per: Object.keys(G).map(function (x) { return [x, G[x]]; }).sort(function (a, b) { return b[1] - a[1]; })};
  };
  if (ls && dari !== ke) {
    var simpanDari = SIMPAN + ns(dari) + SEP, simpanKe = SIMPAN + ns(ke) + SEP, j;
    var jalan = function () {
      var pergi = [], balik = [];
      try {
        kunci(milikToko).forEach(function (k) { if (pindah(k, simpanDari + k)) pergi.push(k); });
        // format lama (satu blok JSON per toko), bila ada
        var lama = null; try { lama = JSON.parse(ls.getItem(SIMPAN + ns(ke)) || 'null'); } catch (x) { lama = null; }
        if (lama) { for (var lk in lama) if (milikToko(lk)) ls.setItem(simpanKe + lk, lama[lk]); ls.removeItem(SIMPAN + ns(ke)); }
        kunci(function (k) { return !!k && k.indexOf(simpanKe) === 0; }).forEach(function (k) {
          var asli = k.slice(simpanKe.length);
          if (milikToko(asli) && pindah(k, asli)) balik.push(asli); else ls.removeItem(k);
        });
      } catch (e) {
        // batalkan: kembalikan semuanya seperti semula
        try { balik.forEach(function (k) { pindah(k, simpanKe + k); }); } catch (x) {}
        try { pergi.forEach(function (k) { pindah(simpanDari + k, k); }); } catch (x) {}
        throw e;
      }
    };
    try { buang(SEMENTARA); } catch (x) {}
    try { jalan(); }
    catch (e1) {
      try { buang(BESAR); jalan(); window.OFA_TOKO_BERSIH = 1; }   // ruang penuh: salinan data server besar dihapus, lalu coba lagi
      catch (e2) {
        ke = DAFTAR[dari] ? dari : UTAMA;
        window.OFA_TOKO_GAGAL = 'Ruang penyimpanan browser penuh, jadi belum bisa pindah toko. Data toko ini tetap aman.';
        try { window.OFA_TOKO_PENUH = isi(); } catch (x) {}
      }
    }
    if (ke !== dari) { try { var ss = window.sessionStorage; for (j = ss.length - 1; j >= 0; j--) { var sk = ss.key(j); if (sk && (sk.indexOf('ofa_') === 0 || sk.indexOf('hx_') === 0)) ss.removeItem(sk); } } catch (x) {} }
  }
  try { ls && ls.setItem('ofa_toko', ke); } catch (e) {}
  window.OFA_TOKO_DAFTAR = DAFTAR;
  window.OFA_TOKO = {site: ke, nama: DAFTAR[ke].nama, pendek: DAFTAR[ke].pendek, api: DAFTAR[ke].api, utama: ke === UTAMA, kunci: ns(ke)};
  window.ofaTokoLabel = function () { return window.OFA_TOKO.nama + ' (' + window.OFA_TOKO.site + ')'; };
  // toko yang punya sesi PEMILIK di perangkat ini (aktif atau tersimpan): pindah toko hanya untuk pemilik
  var pemilikDi = [];
  var cekSesi = function (raw, site) {
    try { var x = JSON.parse(raw || 'null'); if (x && x.token && x.akun && x.akun.peran === 'pemilik' && !(x.exp && x.exp < Date.now())) pemilikDi.push(site); } catch (e) {}
  };
  cekSesi(get('ofa_sesi'), ke);
  for (var sd in DAFTAR) if (sd !== ke) cekSesi(get(SIMPAN + ns(sd) + '|ofa_sesi'), sd);
  window.OFA_TOKO_PEMILIK = pemilikDi;
})();
