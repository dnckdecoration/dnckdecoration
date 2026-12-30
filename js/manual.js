/* ============================================================================
   DNCK DECORATION — Pesanan Manual (v1.13), dimuat saat "Tambah Pesanan Manual"
   1. Tempel Form WhatsApp → formulir pesanan terisi otomatis.
   2. Foto model dekorasi (untuk model Custom), nominal DP, dan DP tunai.
   parse() tidak menyentuh halaman, jadi mudah diuji & dikembangkan.
   ========================================================================== */
window.ManualOrder = (function () {
  'use strict';

  // Urutan penting: yang lebih khusus ("Nama di dekor") harus sebelum yang umum ("Nama").
  const LABELS = [
    ['dekor', /^nama\s*(?:di|pada|untuk|utk|buat)?\s*(?:dekor\w*|backdrop|background)/],
    ['panggilan', /^(?:nama\s+)?panggilan/, true],
    ['inisial', /^inisial/, true],
    ['pengantin', /^nama\s+(?:pengantin|mempelai|calon)(?:\s+\w+)?/],
    ['wa', /^(?:(?:no|nomor|nomer)\b\.?\s*)?(?:wa|whats?app|hp|handphone|telp|telepon)\b(?:\s*\/\s*(?:wa|whats?app|hp|telp))?(?:\s+aktif)?/],
    ['nama', /^nama(?:\s+(?:lengkap|klien|pemesan|anda))?/],
    ['maps', /^(?:titik\s+lokasi|link\s+maps?|google\s+maps?|maps?|share\s*lok\w*)/],
    ['lokasi', /^(?:alamat|lokasi|tempat)(?:\s+(?:acara|lengkap|rumah|pemasangan))*/],
    ['tanggal', /^(?:hari\s*(?:[\/,&]|dan)?\s*)?(?:tanggal|tgl)(?:\s+(?:acara|event|pernikahan))?/],
    ['acara', /^(?:jenis\s+)?(?:acara|event)/],
    ['warna', /^(?:warna|tema)(?:\s*\/\s*tema)?(?:\s+(?:bunga|dekor\w*))?/],
    ['ukuran', /^ukuran(?:\s+dekor\w*)?/],
    ['paket', /^paket/],
    ['dp', /^(?:nominal\s+)?(?:dp|uang\s+muka)\b/, true],
    ['cash', /^(?:cash|tunai|kontan)\b/, true],
    ['transfer', /^(?:transfer|tf|trf)\b/, true],
    ['catatan', /^(?:catatan|keterangan|request|note)(?:\s+\w+)?/]
  ];
  const BULAN = ['jan', 'feb|peb', 'mar', 'apr', 'mei|may', 'jun', 'jul', 'agu|ags|agt|aug', 'sep', 'okt|oct', 'nov|nop', 'des|dec'];
  const HARI = [/\b(?:minggu|ahad)\b/, /\bsenin\b/, /\bselasa\b/, /\brabu\b/, /\bkamis\b/, /\bjum'?at\b/, /\bsabtu\b/];
  const ACARA = [   // [kata di form, kategori di Pengaturan]
    [/lamar|tunang|engag|sangjit/, /lamar|tunang|engag/],
    [/ultah|ulang\s*tahun|birth|bday|sweet/, /ulang|birth/],
    [/piton|mitoni|tingk[ae]p|tingkeb|tedak|(?:7|tujuh)\s*bulan/, /piton|bulan/],
    [/pisah|wisuda|kelulusan|purna/, /pisah|wisuda/],
    [/wedding|nikah|kawin|resepsi|akad|manten|unduh|temu/, /wedding|nikah/]
  ];

  const squash = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const pad = (n) => (n < 10 ? '0' : '') + n;

  function makeYmd(y, m, d) {
    const x = new Date(Date.UTC(y, m - 1, d));
    return x.getUTCFullYear() === y && x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? y + '-' + pad(m) + '-' + pad(d) : '';
  }

  /** "Minggu, 12 Januari 2027" · "12-1-27" · "12 jan" (tanpa tahun → yang terdekat ke depan). */
  function parseTanggal(raw, today) {
    const s = squash(raw).toLowerCase().replace(/[’`]/g, "'");
    let y = 0, m = 0, d = 0, range = false, x;
    if ((x = s.match(/\b(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})\b/))) { y = +x[1]; m = +x[2]; d = +x[3]; }
    else if ((x = s.match(/\b(\d{1,2})\s?[-\/. ]\s?(\d{1,2})\s?[-\/. ]\s?(\d{4}|\d{2})(?![\d:])/))) { d = +x[1]; m = +x[2]; y = +x[3]; }
    else {
      for (let i = 0; i < 12 && !m; i++) {
        x = s.match(new RegExp("\\b(\\d{1,2})(\\s*(?:-|–|&|\\+|,|dan|s\\/d|sampai)\\s*\\d{1,2})?[\\s\\-\\/.]*(?:" + BULAN[i] + ")[a-z]*\\.?(?:[\\s,\\-\\/']*(\\d{4}|\\d{2}(?![\\d.:]|\\s*[a-z])))?"));
        if (x) { d = +x[1]; range = !!x[2]; m = i + 1; y = +(x[3] || 0); }
      }
      if (m) {   // "30 Januari - 1 Februari 2027": pakai tanggal yang ditulis lebih dulu
        const all = s.match(new RegExp('\\d{1,2}[\\s\\-\\/.]*(?:' + BULAN.join('|') + ')', 'g')) || [];
        if (all.length > 1) {
          range = true;
          d = parseInt(all[0], 10);
          m = BULAN.findIndex((b) => new RegExp('(?:' + b + ')$').test(all[0])) + 1;
        }
        if (!y) y = +((s.match(/\b(20\d\d)\b/) || [])[1] || 0);
      } else if ((x = s.match(/\b(\d{1,2})\/(\d{1,2})\b/))) { d = +x[1]; m = +x[2]; }
    }
    if (!d || !m) return { ymd: '' };
    if (y && y < 100) y += 2000;
    let guessed = false, ymd;
    if (y) ymd = makeYmd(y, m, d);
    else {
      guessed = true; y = +today.slice(0, 4);
      ymd = makeYmd(y, m, d);
      if (!ymd || ymd < today) ymd = makeYmd(y + 1, m, d);
    }
    let hariSalah = false;
    if (ymd && !range) {
      const h = HARI.findIndex((r) => r.test(s));
      hariSalah = h >= 0 && h !== new Date(ymd + 'T00:00:00Z').getUTCDay();
    }
    return { ymd: ymd, range: range, guessed: guessed, hariSalah: hariSalah };
  }

  /** "Rp 500.000,-" · "500rb" · "1,5 juta" · "500" (= 500 ribu). 0 bila tidak ada nominal. */
  function parseNominal(raw) {
    const re = /(\d[\d.,]*)\s*(juta|jt|ribu|rb|k\b)?/g, s = String(raw || '').toLowerCase();
    let x;
    while ((x = re.exec(s))) {
      const unit = x[2];
      let n;
      if (unit) {
        n = Number(/^\d{1,3}([.,]\d{3})+$/.test(x[1]) ? x[1].replace(/[.,]/g, '') : x[1].replace(',', '.').replace(/[.,]+$/, ''));
        n *= unit[0] === 'j' ? 1e6 : 1e3;
      } else {
        const t = x[1].replace(/[.,]+$/, '').replace(/[.,]\d{1,2}$/, '');
        if (/^\d{9,}$/.test(t)) continue;                 // nomor rekening / HP, bukan nominal
        n = Number(t.replace(/[.,]/g, ''));
        if (n < 10) continue;
        if (n < 1000) n *= 1000;
      }
      if (n > 0 && n <= 1e9) return Math.round(n);
    }
    return 0;
  }

  function dipakai(v) {   // apakah baris "cash" / "transfer" diisi atau dicentang klien
    const t = String(v || '').replace(/[\s\-–—_.:=*()]/g, '').toLowerCase();
    return !!t && !/^(tidak|tdk|gak|no|x|0|❌|kosong)$/.test(t);
  }

  function nomorWa(s) {
    const m = String(s || '').match(/(?:\+?\s?62|\b0)[\s\-.]?8[\d\s\-.]{7,16}\d/);
    if (!m) return '';
    let n = m[0].replace(/\D/g, '');
    if (n[0] === '0') n = '62' + n.slice(1);
    return /^62\d{8,13}$/.test(n) ? n : '';
  }

  /** opt: { today, kategori[], banks[], area, waAdmin } → { fields, warn[], found } */
  function parse(text, opt) {
    const raw = {}, seen = {}, warn = [], f = {};
    let cur = '', gap = false, sender = '', ganda = false;
    const put = (k, v) => {
      v = squash(v);
      if (!v || (k !== 'cash' && k !== 'transfer' && !/[\p{L}\p{N}]/u.test(v))) return;   // kosong atau hanya "-"
      if (raw[k] && raw[k].toLowerCase() !== v.toLowerCase()) { if (k === 'nama' || k === 'tanggal') ganda = true; return; }
      raw[k] = v;
    };
    String(text || '').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/\u00a0/g, ' ').split(/\r?\n/).forEach((line) => {
      // Kepala pesan saat menyalin dari WhatsApp: "[10.15, 30/12/2026] +62 812-…: isi" / "30/12/26 10.15 - Nama: isi"
      const h = line.match(/^\s*\[[^\]]{5,30}\]\s*([^:]{1,60}):\s?(.*)$/) || line.match(/^\s*\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}[.:]\d{2}(?:\s*[ap]m)?\s*-\s*([^:]{1,60}):\s?(.*)$/i);
      if (h) {
        const n = nomorWa(h[1]);
        if (n && n !== opt.waAdmin) sender = n;
        line = h[2]; cur = ''; gap = false;
      }
      line = line.replace(/[*_~]/g, '');
      if (!line.trim()) { gap = true; return; }
      const t = line.replace(/^\s*\d{1,2}[.)]\s+(?=[a-z])/i, '').replace(/^[^a-z0-9+]+/i, '');
      const low = t.toLowerCase();
      for (let i = 0; i < LABELS.length; i++) {
        const L = LABELS[i], m = low.match(L[1]);
        if (!m) continue;
        const rest = t.slice(m[0].length);
        const sep = rest.match(/^\s*[:=;]+\s*/);
        if (!sep && !(L[2] && /^(\s|$|[^\w])/.test(rest))) continue;
        cur = L[0]; gap = false; seen[cur] = true;
        put(cur, sep ? rest.slice(sep[0].length) : rest);
        return;
      }
      // Baris lanjutan (alamat beberapa baris, dst.); penutup seperti "terima kasih" diabaikan
      if (!cur || cur === 'cash' || cur === 'transfer' || /^(terima\s*kasih|makasih|matur|suwun|mohon|nggih)/.test(low)) return;
      if (raw[cur] && (gap || ['lokasi', 'warna', 'catatan', 'dekor'].indexOf(cur) < 0)) return;
      raw[cur] = squash((raw[cur] ? raw[cur] + (cur === 'dekor' ? ' / ' : ', ') : '') + t).replace(/,\s*,/g, ',');
    });
    if (ganda) warn.push('Teks berisi lebih dari satu form. Yang dipakai form pertama; tempel satu per satu.');

    if (raw.nama) f.nama = raw.nama.slice(0, 80);
    if (raw.warna) f.warna = raw.warna.slice(0, 120);
    const wa = nomorWa(raw.wa) || sender;
    if (wa) f.wa = '0' + wa.slice(2);
    else if (raw.wa) warn.push('Nomor WA "' + raw.wa + '" tidak dikenali.');

    // Alamat & titik lokasi
    const urlRe = /https?:\/\/\S*(?:maps|goo\.gl)\S*/i;
    const url = (raw.maps || '').match(urlRe) || (raw.lokasi || '').match(urlRe);
    if (url) f.mapsUrl = url[0].replace(/[),.]+$/, '');
    const lokasi = squash(String(raw.lokasi || '').replace(urlRe, '')).replace(/[,\s]+$/, '');
    if (lokasi) {
      f.lokasi = lokasi.slice(0, 400);
      if (opt.area && lokasi.toLowerCase().indexOf(opt.area.toLowerCase()) < 0) warn.push('Alamat tidak menyebut ' + opt.area + '. Centang "Lokasi di luar ' + opt.area + '" bila memang di luar area.');
    }

    if (raw.tanggal) {
      const d = parseTanggal(raw.tanggal, opt.today);
      if (!d.ymd) warn.push('Tanggal "' + raw.tanggal + '" tidak terbaca. Isi manual.');
      else {
        f.tglAcara = d.ymd;
        if (d.range) warn.push('Form memuat lebih dari satu tanggal ("' + raw.tanggal + '"). Yang dipakai tanggal pertama.');
        if (d.guessed) warn.push('Tahun acara tidak ditulis klien. Dianggap ' + d.ymd.slice(0, 4) + '.');
        if (d.hariSalah) warn.push('Nama hari dan tanggal pada "' + raw.tanggal + '" tidak cocok. Pastikan ke klien.');
        if (d.ymd < opt.today) warn.push('Tanggal acara sudah lewat.');
      }
    }

    const ket = [];
    if (raw.acara) {
      const a = raw.acara.toLowerCase(), cats = opt.kategori || [];
      let c = cats.find((k) => a.indexOf(k.toLowerCase()) >= 0);
      if (!c) { const g = ACARA.find((x) => x[0].test(a)); if (g) c = cats.find((k) => g[1].test(k.toLowerCase())); }
      if (!c) c = cats.find((k) => /^lain/i.test(k));
      if (c) f.jenisEvent = c;
      if (!c || /^lain/i.test(c)) warn.push('Acara "' + raw.acara + '" tidak ada di daftar jenis event. Periksa pilihannya.');
      if (!c || c.toLowerCase() !== a) ket.push('Acara: ' + raw.acara);
    }
    if (raw.catatan) ket.push(raw.catatan);
    if (ket.length) f.keterangan = ket.join('\n').slice(0, 800);

    // Nama di dekor → Request Klien (ikut terlihat di Jadwal Kru); nama pengantin hanya untuk acara pasangan
    const nd = [];
    if (raw.inisial) nd.push('inisial ' + raw.inisial);
    if (raw.panggilan) nd.push('panggilan ' + raw.panggilan);
    if (raw.dekor) nd.push(raw.dekor);
    if (nd.length) f.requestKlien = ('Nama di dekor: ' + nd.join('; ')).slice(0, 500);
    if (raw.pengantin) f.namaPengantin = raw.pengantin.slice(0, 120);
    else if (raw.panggilan && /wedding|nikah|lamar|tunang|engag/i.test(f.jenisEvent || '')) f.namaPengantin = raw.panggilan.slice(0, 120);

    if (raw.ukuran) {
      const u = raw.ukuran.toLowerCase().match(/^(\d+)\s*(?:m|meter)?$/);
      if (u && +u[1] >= 3 && +u[1] <= 6) { f.ukuran = u[1] + ' m'; f.ukuranCustom = ''; }
      else { f.ukuran = 'Custom'; f.ukuranCustom = raw.ukuran.slice(0, 60); }
    }
    const pk = (raw.paket || '').match(/^(?:paket\s*)?([a-e])\b/i);
    if (pk) f.paket = pk[1].toUpperCase();

    // DP: nominal boleh di baris DP, cash, atau transfer
    const dpTxt = raw.dp || '';
    let cash = dipakai(raw.cash) || /\b(cash|tunai|kontan)\b/i.test(dpTxt);
    let tf = dipakai(raw.transfer) || /\b(transfer|tf|trf)\b/i.test(dpTxt);
    if (!cash && !tf && !!seen.cash !== !!seen.transfer) { cash = !!seen.cash; tf = !!seen.transfer; }   // klien menghapus pilihan yang tidak dipakai
    const nCash = cash ? parseNominal(raw.cash) : 0, nTf = tf ? parseNominal(raw.transfer) : 0;
    const dp = parseNominal(dpTxt) || nCash + nTf;
    if (dp) f.dp = dp;
    if (cash && !tf) f.bankNo = '0';
    if (tf) {
      const s = (dpTxt + ' ' + (raw.transfer || '')).toLowerCase(), banks = opt.banks || [];
      const b = banks.find((x) => x.nama && s.indexOf(String(x.nama).toLowerCase()) >= 0) || banks[0];
      if (b) {
        f.bankNo = String(b.no);
        if (banks.length > 1 && s.indexOf(String(b.nama).toLowerCase()) < 0) warn.push('Rekening tujuan tidak ditulis. Dipilih ' + b.nama + '; ganti bila berbeda.');
      }
      if (cash) {
        warn.push('Klien menulis cash dan transfer. DP dicatat ke satu rekening saja; rinciannya disimpan di Catatan Admin.');
        f.catatanAdmin = 'DP cash: ' + (raw.cash || '-') + ' | transfer: ' + (raw.transfer || '-');
      }
    }
    return { fields: f, warn: warn, found: Object.keys(raw).length };
  }

  // ------------------------------------------------------------------ Tampilan
  const LABEL_FIELD = { nama: 'Nama', wa: 'Nomor WhatsApp', tglAcara: 'Tanggal', jenisEvent: 'Acara', lokasi: 'Alamat', warna: 'Warna', requestKlien: 'Nama di dekor', dp: 'DP', bankNo: 'Cara bayar', ukuran: 'Ukuran', paket: 'Paket', mapsUrl: 'Titik lokasi' };
  const WAJIB = ['nama', 'wa', 'tglAcara', 'jenisEvent', 'lokasi', 'warna'];
  const rupiah = (n) => Number(n).toLocaleString('id-ID');

  function pasteHtml() {
    return '<div class="mo-paste mb-3"><div class="mo-head"><label class="flabel" for="moText">' + ic('message-square-text', 'sm') + ' Tempel Form WhatsApp <span class="opt">(opsional)</span></label>' +
      '<button type="button" class="button soft admin sm" id="moClip">Tempel</button></div>' +
      '<textarea class="field" id="moText" rows="4" placeholder="Salin form yang sudah diisi klien, lalu tempel di sini. Isian di bawah terisi otomatis."></textarea>' +
      '<div id="moInfo" aria-live="polite"></div></div>';
  }

  function mount(box) {
    const form = $('#ofForm', box), el = form.elements;
    const st = { photo: '', auto: {}, busy: false };
    const banks = bankList(aset());

    form.insertAdjacentHTML('beforebegin', pasteHtml());

    // Nominal DP & Tunai
    const dpHtml = '<div class="fgroup"><label class="flabel" for="moDp">Nominal DP <span class="opt">(opsional)</span></label><input class="field" id="moDp" name="dp" inputmode="numeric" data-money="1" placeholder="Kosongkan untuk DP minimal"></div>';
    if (el.bankNo) {
      el.bankNo.insertAdjacentHTML('beforeend', '<option value="0">Tunai (cash)</option>');
      const lbl = $('.flabel', el.bankNo.closest('.fgroup')); if (lbl) lbl.textContent = 'DP Dibayar ke';
      el.bankNo.closest('.fgroup').insertAdjacentHTML('beforebegin', dpHtml);
    } else el.diskon.closest('.fgroup').insertAdjacentHTML('afterend', dpHtml);
    el.keterangan.closest('.fgroup').insertAdjacentHTML('afterend', '<div class="fgroup"><label class="flabel" for="moNote">Catatan Admin <span class="opt">(opsional, tidak terlihat klien)</span></label><textarea class="field" id="moNote" name="catatanAdmin" rows="2" maxlength="1000"></textarea></div>');

    // Foto model dekorasi
    $('#ofDesc', box).insertAdjacentHTML('beforebegin', '<div class="fgroup" id="moFoto"></div>');
    const foto = $('#moFoto', box);
    const drawFoto = () => {
      const head = '<div class="flabel">Foto Model Dekorasi <span class="opt">(opsional)</span></div>';
      if (el.modelId.value) foto.innerHTML = head + '<p class="fhint">Memakai foto dari model katalog yang dipilih.' + (st.photo ? ' Foto yang diunggah tidak dipakai; pilih "Custom sesuai permintaan" untuk memakainya.' : '') + '</p>';
      else if (st.busy) foto.innerHTML = head + '<div class="upload-preview"><span class="spin"></span><span class="small">Menyiapkan foto…</span></div>';
      else if (st.photo) foto.innerHTML = head + '<div class="upload-preview"><img src="' + attr(st.photo) + '" alt="Foto model dekorasi"><div class="flex-grow-1 small"><b>Foto siap</b><div class="muted">Tampil di detail pesanan, kwitansi, dan Jadwal Kru.</div></div><button type="button" class="icon-btn" data-mo="del" aria-label="Hapus foto model">' + ic('trash-2') + '</button></div>';
      else foto.innerHTML = head + '<label class="upload-zone">' + ic('image') + '<b>Pilih foto model</b><span class="small muted">JPG/PNG/WebP, atau tempel gambar (Ctrl+V)</span><input type="file" accept="image/*" aria-label="Pilih foto model dekorasi"></label>';
    };
    const setFoto = async (file) => {
      if (st.busy) return;
      try {
        file = await editPhoto(file, { title: 'Edit Foto Model' });
        if (!file) return;
        st.busy = true; drawFoto();
        st.photo = (await compressImage(file, 1280, 6e5)).dataUrl;
      } catch (e) { toast(e.message, 'error'); }
      finally { st.busy = false; drawFoto(); }
    };
    foto.addEventListener('change', (e) => { if (e.target.type === 'file' && e.target.files[0]) setFoto(e.target.files[0]); });
    foto.addEventListener('click', (e) => { if (e.target.closest('[data-mo=del]')) { st.photo = ''; drawFoto(); } });
    box.addEventListener('paste', (e) => {
      const cd = e.clipboardData;
      const img = cd && !cd.getData('text/plain') && Array.from(cd.files || []).find((x) => /^image\//.test(x.type));
      if (img && !el.modelId.value) { e.preventDefault(); setFoto(img); }
    });
    el.modelId.addEventListener('change', drawFoto);
    drawFoto();

    // Tempel form → isi formulir
    const awal = {};
    const get = (k) => el[k].value;
    const set = (k, v) => { el[k].value = k === 'dp' && v ? rupiah(v) : v; el[k].dispatchEvent(new Event('change', { bubbles: true })); };
    const info = $('#moInfo', box), text = $('#moText', box);
    const run = () => {
      const r = parse(text.value, { today: todayYmd(), kategori: aset().KATEGORI || [], banks: banks, area: aset().AREA_LAYANAN || 'Ngantang', waAdmin: normWa(aset().WA_ADMIN) });
      const f = r.fields;
      // Isian dari form sebelumnya dikosongkan dulu agar data dua klien tidak tercampur (kecuali sudah diubah admin)
      Object.keys(st.auto).forEach((k) => {
        if (f[k] === undefined) { if (get(k) === st.auto[k].shown) set(k, awal[k]); delete st.auto[k]; }
      });
      Object.keys(f).forEach((k) => {
        if (!el[k] || (st.auto[k] && st.auto[k].src === f[k])) return;
        if (!(k in awal)) awal[k] = get(k);
        set(k, f[k]);
        st.auto[k] = { src: f[k], shown: get(k) };
      });
      if (!text.value.trim()) { info.innerHTML = ''; return; }
      if (!r.found) { info.innerHTML = '<div class="banner danger mt-2">' + ic('triangle-alert') + '<span>Form tidak dikenali. Pastikan teksnya memuat baris seperti "Nama :", "Alamat :", dan "Tanggal :".</span></div>'; return; }
      const show = (k) => k === 'tglAcara' ? fmtTgl(f[k]) : k === 'dp' ? rp(f[k]) : k === 'bankNo' ? (f[k] === '0' ? 'Tunai' : (banks.find((b) => String(b.no) === f[k]) || {}).nama) : k === 'mapsUrl' ? 'ada' : f[k].replace(/^Nama di dekor: /, '');
      const kurang = WAJIB.filter((k) => !f[k]).map((k) => LABEL_FIELD[k]);
      const bawaan = [f.ukuran ? '' : 'ukuran ' + get('ukuran'), 'bunga ' + get('bunga')].filter(Boolean).join(', ');
      info.innerHTML = '<dl class="mo-list">' + Object.keys(LABEL_FIELD).filter((k) => f[k]).map((k) => '<div><dt>' + LABEL_FIELD[k] + '</dt><dd>' + esc(show(k)) + '</dd></div>').join('') + '</dl>' +
        (kurang.length ? '<div class="banner danger mt-2">' + ic('triangle-alert') + '<span><b>Belum ada di form, wajib diisi:</b> ' + esc(kurang.join(', ')) + '</span></div>' : '') +
        '<div class="banner gold mt-2">' + ic('triangle-alert') + '<div>' + r.warn.concat(['Tidak ada di form, periksa pilihannya: ' + bawaan + '.']).map((w) => '<div>' + esc(w) + '</div>').join('') + '</div></div>';
    };
    text.addEventListener('input', debounce(run, 150));
    $('#moClip', box).addEventListener('click', async () => {
      try { text.value = await navigator.clipboard.readText(); run(); }
      catch (e) { text.focus(); toast('Browser tidak mengizinkan. Tekan lama kotak teks lalu pilih Tempel.', 'info'); }
    });

    // Pesan galat ada di dasar formulir → gulir ke sana agar terlihat
    const err = $('#ofErr', box);
    new MutationObserver(() => { if (!err.hidden) err.scrollIntoView({ block: 'center' }); }).observe(err, { attributes: true, childList: true });

    const requestId = uid();   // satu ID per formulir: kirim ulang saat sinyal putus tidak membuat pesanan dobel
    return {
      collect(p) {
        if (st.busy) throw new Error('Foto masih disiapkan. Tunggu sebentar.');
        p.requestId = requestId;
        p.dp = onlyDigits(p.dp || '');
        if (!p.modelId && st.photo) p.refPhoto = st.photo;
        return p;
      }
    };
  }

  return { parse: parse, mount: mount };
})();
