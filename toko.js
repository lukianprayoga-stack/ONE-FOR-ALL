/* Daftar toko pengguna OFA Hub (mode multi-toko).
   Setiap toko punya spreadsheet + Apps Script sendiri; data antartoko tidak tercampur.
   Buka toko lain lewat tautan:  …/ONE-FOR-ALL/?toko=<kode site>
   Tambahkan toko baru di DAFTAR setelah spreadsheet dan Apps Script-nya disiapkan,
   lalu naikkan angka ?v= untuk toko.js di index.html, minta/index.html dan sw.js. */
(function () {
  var DAFTAR = {
    '7014': {nama: 'EIGER Store Soekarno Solo Baru', pendek: 'EIGER Solo Baru',
      api: 'https://script.google.com/macros/s/AKfycbz8RsEb4k8Gn-CCwhQ7iWJ__7MoJRCP7y7jrtOfGMerTFef5hY2zZZfSCZ27dugMZ1C/exec'},
    '2423': {nama: 'EIGER Adventure Store Mojosongo Solo', pendek: 'EAS Mojosongo',
      api: 'https://script.google.com/macros/s/AKfycbxtcwOq0_kqmHYFnVcVVvwxQuIteV0BMmMd3PyRE2I8dvsyn-0f8nymqg41AZKM7beZOQ/exec'}
  };
  var UTAMA = '7014', SIMPAN = 'ofa_simpan_', ls = null;
  // Kunci milik satu toko: semua 'ofa_*' + PIN. Yang tetap ikut perangkat: tema, data peminta (halaman minta),
  // dan data aplikasi lain di alamat yang sama (Store Head Kit: bcapp_*, shk*).
  var TETAP = {ofa_toko: 1, ofa_theme: 1, ofa_minta: 1};
  var milikToko = function (k) { return !!k && !TETAP[k] && k.indexOf(SIMPAN) !== 0 && (k.indexOf('ofa_') === 0 || k === 'salesTrackingPin'); };
  try { ls = window.localStorage; } catch (e) {}
  var minta = null;
  try { minta = new URLSearchParams(location.search).get('toko'); } catch (e) {}
  var get = function (k) { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } };
  if (window.OFA_TOKO_BACA) {                                // halaman lain (mis. form minta): hanya baca ?toko=, tanpa pindah data
    var t = minta && DAFTAR[minta] ? minta : UTAMA;
    window.OFA_TOKO_DAFTAR = DAFTAR;
    window.OFA_TOKO = {site: t, nama: DAFTAR[t].nama, pendek: DAFTAR[t].pendek, api: DAFTAR[t].api, utama: t === UTAMA};
    return;
  }
  var dari = get('ofa_toko') || UTAMA;                      // perangkat lama belum punya ofa_toko: datanya milik toko utama
  var ke = minta && DAFTAR[minta] ? minta : (DAFTAR[dari] ? dari : UTAMA);
  // Pindah toko di perangkat yang sama: simpan data lokal toko lama, pulihkan data toko tujuan.
  // Data lokal (sesi masuk, cache, pengaturan, data upah di perangkat) tidak pernah terbawa ke toko lain.
  if (ls && dari !== ke) {
    try {
      var data = {}, k, i;
      for (i = ls.length - 1; i >= 0; i--) { k = ls.key(i); if (milikToko(k)) data[k] = ls.getItem(k); }
      ls.setItem(SIMPAN + dari, JSON.stringify(data));
      for (k in data) ls.removeItem(k);
      var lama = JSON.parse(ls.getItem(SIMPAN + ke) || '{}');
      for (k in lama) if (milikToko(k)) ls.setItem(k, lama[k]);
      ls.removeItem(SIMPAN + ke);
      try { var ss = window.sessionStorage; for (i = ss.length - 1; i >= 0; i--) { k = ss.key(i); if (k && (k.indexOf('ofa_') === 0 || k.indexOf('hx_') === 0)) ss.removeItem(k); } } catch (x) {}
    } catch (e) {
      try { ls.removeItem(SIMPAN + dari); } catch (x) {}
      ke = dari in DAFTAR ? dari : UTAMA;
      window.OFA_TOKO_GAGAL = 'Ruang penyimpanan HP penuh, jadi belum bisa pindah toko. Kosongkan sebagian penyimpanan lalu buka lagi tautannya.';
    }
  }
  try { ls && ls.setItem('ofa_toko', ke); } catch (e) {}
  window.OFA_TOKO_DAFTAR = DAFTAR;
  window.OFA_TOKO = {site: ke, nama: DAFTAR[ke].nama, pendek: DAFTAR[ke].pendek, api: DAFTAR[ke].api, utama: ke === UTAMA};
  window.ofaTokoLabel = function () { return window.OFA_TOKO.nama + ' (' + window.OFA_TOKO.site + ')'; };
})();
