/* ============================================================================
   DNCK DECORATION — Frontend SPA (GitHub Pages) • js/app.js
   Backend: Google Apps Script REST API (URL di js/config.js), dipanggil via fetch().
   Prinsip performa:
   1) SPA: semua halaman ada di satu dokumen, pindah halaman = tampil/sembunyi (0 ms).
   2) Stale-while-revalidate: data publik terakhir disimpan di localStorage → tampil
      instan, lalu diperbarui diam-diam dari API (fetch dimulai sejak <head>).
   3) Optimistic UI: aksi admin langsung tampil, sinkron server di latar + rollback.
   4) Satu panggilan komposit per aksi; filter/laporan dihitung di browser.
   5) Routing hash (#galeri, #admin/orders) → tombol Back browser & tautan langsung bekerja.
   ========================================================================== */
'use strict';

/* ---------------------------------------------------------------- ikon */
const ICONS = {"archive":"<rect width=\"20\" height=\"5\" x=\"2\" y=\"3\" rx=\"1\"/> <path d=\"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8\"/> <path d=\"M10 12h4\"/>","arrow-left":"<path d=\"m12 19-7-7 7-7\"/> <path d=\"M19 12H5\"/>","arrow-right":"<path d=\"M5 12h14\"/> <path d=\"m12 5 7 7-7 7\"/>","banknote":"<rect width=\"20\" height=\"12\" x=\"2\" y=\"6\" rx=\"2\"/> <circle cx=\"12\" cy=\"12\" r=\"2\"/> <path d=\"M6 12h.01M18 12h.01\"/>","bell":"<path d=\"M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9\"/> <path d=\"M10.3 21a1.94 1.94 0 0 0 3.4 0\"/>","cake":"<path d=\"M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8\"/> <path d=\"M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1\"/> <path d=\"M2 21h20\"/> <path d=\"M7 8v3\"/> <path d=\"M12 8v3\"/> <path d=\"M17 8v3\"/> <path d=\"M7 4h.01\"/> <path d=\"M12 4h.01\"/> <path d=\"M17 4h.01\"/>","calendar":"<path d=\"M8 2v4\"/> <path d=\"M16 2v4\"/> <rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/> <path d=\"M3 10h18\"/>","calendar-days":"<path d=\"M8 2v4\"/> <path d=\"M16 2v4\"/> <rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/> <path d=\"M3 10h18\"/> <path d=\"M8 14h.01\"/> <path d=\"M12 14h.01\"/> <path d=\"M16 14h.01\"/> <path d=\"M8 18h.01\"/> <path d=\"M12 18h.01\"/> <path d=\"M16 18h.01\"/>","calendar-heart":"<path d=\"M3 10h18V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7\"/> <path d=\"M8 2v4\"/> <path d=\"M16 2v4\"/> <path d=\"M21.29 14.7a2.43 2.43 0 0 0-2.65-.52c-.3.12-.57.3-.8.53l-.34.34-.35-.34a2.43 2.43 0 0 0-2.65-.53c-.3.12-.56.3-.79.53-.95.94-1 2.53.2 3.74L17.5 22l3.6-3.55c1.2-1.21 1.14-2.8.19-3.74Z\"/>","calendar-plus":"<path d=\"M8 2v4\"/> <path d=\"M16 2v4\"/> <path d=\"M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8\"/> <path d=\"M3 10h18\"/> <path d=\"M16 19h6\"/> <path d=\"M19 16v6\"/>","chart-column":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/> <path d=\"M18 17V9\"/> <path d=\"M13 17V5\"/> <path d=\"M8 17v-3\"/>","check":"<path d=\"M20 6 9 17l-5-5\"/>","chevron-down":"<path d=\"m6 9 6 6 6-6\"/>","chevron-left":"<path d=\"m15 18-6-6 6-6\"/>","chevron-right":"<path d=\"m9 18 6-6-6-6\"/>","chevron-up":"<path d=\"m18 15-6-6-6 6\"/>","circle-check":"<circle cx=\"12\" cy=\"12\" r=\"10\"/> <path d=\"m9 12 2 2 4-4\"/>","circle-help":"<circle cx=\"12\" cy=\"12\" r=\"10\"/> <path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\"/> <path d=\"M12 17h.01\"/>","circle-x":"<circle cx=\"12\" cy=\"12\" r=\"10\"/> <path d=\"m15 9-6 6\"/> <path d=\"m9 9 6 6\"/>","clock":"<circle cx=\"12\" cy=\"12\" r=\"10\"/> <polyline points=\"12 6 12 12 16 14\"/>","cloud-upload":"<path d=\"M12 13v8\"/> <path d=\"M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242\"/> <path d=\"m8 17 4-4 4 4\"/>","copy":"<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/> <path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/>","download":"<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/> <polyline points=\"7 10 12 15 17 10\"/> <line x1=\"12\" x2=\"12\" y1=\"15\" y2=\"3\"/>","external-link":"<path d=\"M15 3h6v6\"/> <path d=\"M10 14 21 3\"/> <path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/>","eye":"<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\"/> <circle cx=\"12\" cy=\"12\" r=\"3\"/>","eye-off":"<path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49\"/> <path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\"/> <path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\"/> <path d=\"m2 2 20 20\"/>","file-spreadsheet":"<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z\"/> <path d=\"M14 2v4a2 2 0 0 0 2 2h4\"/> <path d=\"M8 13h2\"/> <path d=\"M14 13h2\"/> <path d=\"M8 17h2\"/> <path d=\"M14 17h2\"/>","file-text":"<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z\"/> <path d=\"M14 2v4a2 2 0 0 0 2 2h4\"/> <path d=\"M10 9H8\"/> <path d=\"M16 13H8\"/> <path d=\"M16 17H8\"/>","filter":"<polygon points=\"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3\"/>","flower":"<circle cx=\"12\" cy=\"12\" r=\"3\"/> <path d=\"M12 16.5A4.5 4.5 0 1 1 7.5 12 4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 1 1 4.5 4.5 4.5 4.5 0 1 1-4.5 4.5\"/> <path d=\"M12 7.5V9\"/> <path d=\"M7.5 12H9\"/> <path d=\"M16.5 12H15\"/> <path d=\"M12 16.5V15\"/> <path d=\"m8 8 1.88 1.88\"/> <path d=\"M14.12 9.88 16 8\"/> <path d=\"m8 16 1.88-1.88\"/> <path d=\"M14.12 14.12 16 16\"/>","flower-2":"<path d=\"M12 5a3 3 0 1 1 3 3m-3-3a3 3 0 1 0-3 3m3-3v1M9 8a3 3 0 1 0 3 3M9 8h1m5 0a3 3 0 1 1-3 3m3-3h-1m-2 3v-1\"/> <circle cx=\"12\" cy=\"8\" r=\"2\"/> <path d=\"M12 10v12\"/> <path d=\"M12 22c4.2 0 7-1.667 7-5-4.2 0-7 1.667-7 5Z\"/> <path d=\"M12 22c-4.2 0-7-1.667-7-5 4.2 0 7 1.667 7 5Z\"/>","gem":"<path d=\"M6 3h12l4 6-10 13L2 9Z\"/> <path d=\"M11 3 8 9l4 13 4-13-3-6\"/> <path d=\"M2 9h20\"/>","grid-2x2":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/> <path d=\"M3 12h18\"/> <path d=\"M12 3v18\"/>","hand-coins":"<path d=\"M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17\"/> <path d=\"m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9\"/> <path d=\"m2 16 6 6\"/> <circle cx=\"16\" cy=\"9\" r=\"2.9\"/> <circle cx=\"6\" cy=\"5\" r=\"3\"/>","heart":"<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/>","house":"<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\"/> <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/>","image-plus":"<path d=\"M16 5h6\"/> <path d=\"M19 2v6\"/> <path d=\"M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5\"/> <path d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\"/> <circle cx=\"9\" cy=\"9\" r=\"2\"/>","images":"<path d=\"M18 22H4a2 2 0 0 1-2-2V6\"/> <path d=\"m22 13-1.296-1.296a2.41 2.41 0 0 0-3.408 0L11 18\"/> <circle cx=\"12\" cy=\"8\" r=\"2\"/> <rect width=\"16\" height=\"16\" x=\"6\" y=\"2\" rx=\"2\"/>","info":"<circle cx=\"12\" cy=\"12\" r=\"10\"/> <path d=\"M12 16v-4\"/> <path d=\"M12 8h.01\"/>","instagram":"<rect width=\"20\" height=\"20\" x=\"2\" y=\"2\" rx=\"5\" ry=\"5\"/> <path d=\"M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z\"/> <line x1=\"17.5\" x2=\"17.51\" y1=\"6.5\" y2=\"6.5\"/>","key-round":"<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\"/> <circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"/>","layout-dashboard":"<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\"/> <rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\"/> <rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\"/> <rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\"/>","layout-grid":"<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\"/> <rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\"/> <rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\"/> <rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\"/>","layout-list":"<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\"/> <rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\"/> <path d=\"M14 4h7\"/> <path d=\"M14 9h7\"/> <path d=\"M14 15h7\"/> <path d=\"M14 20h7\"/>","leaf":"<path d=\"M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z\"/> <path d=\"M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12\"/>","lock":"<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\"/> <path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>","log-out":"<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/> <polyline points=\"16 17 21 12 16 7\"/> <line x1=\"21\" x2=\"9\" y1=\"12\" y2=\"12\"/>","menu":"<line x1=\"4\" x2=\"20\" y1=\"12\" y2=\"12\"/> <line x1=\"4\" x2=\"20\" y1=\"6\" y2=\"6\"/> <line x1=\"4\" x2=\"20\" y1=\"18\" y2=\"18\"/>","message-square-text":"<path d=\"M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z\"/> <path d=\"M13 8H7\"/> <path d=\"M17 12H7\"/>","minus":"<path d=\"M5 12h14\"/>","moon":"<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z\"/>","navigation":"<polygon points=\"3 11 22 2 13 21 11 13 3 11\"/>","pencil":"<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"/> <path d=\"m15 5 4 4\"/>","plus":"<path d=\"M5 12h14\"/> <path d=\"M12 5v14\"/>","refresh-cw":"<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"/> <path d=\"M21 3v5h-5\"/> <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"/> <path d=\"M8 16H3v5\"/>","scroll-text":"<path d=\"M15 12h-5\"/> <path d=\"M15 8h-5\"/> <path d=\"M19 17V5a2 2 0 0 0-2-2H4\"/> <path d=\"M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3\"/>","search":"<circle cx=\"11\" cy=\"11\" r=\"8\"/> <path d=\"m21 21-4.3-4.3\"/>","send":"<path d=\"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z\"/> <path d=\"m21.854 2.147-10.94 10.939\"/>","settings":"<path d=\"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z\"/> <circle cx=\"12\" cy=\"12\" r=\"3\"/>","sliders-horizontal":"<line x1=\"21\" x2=\"14\" y1=\"4\" y2=\"4\"/> <line x1=\"10\" x2=\"3\" y1=\"4\" y2=\"4\"/> <line x1=\"21\" x2=\"12\" y1=\"12\" y2=\"12\"/> <line x1=\"8\" x2=\"3\" y1=\"12\" y2=\"12\"/> <line x1=\"21\" x2=\"16\" y1=\"20\" y2=\"20\"/> <line x1=\"12\" x2=\"3\" y1=\"20\" y2=\"20\"/> <line x1=\"14\" x2=\"14\" y1=\"2\" y2=\"6\"/> <line x1=\"8\" x2=\"8\" y1=\"10\" y2=\"14\"/> <line x1=\"16\" x2=\"16\" y1=\"18\" y2=\"22\"/>","sparkle":"<path d=\"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z\"/>","star":"<path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z\"/>","sun":"<circle cx=\"12\" cy=\"12\" r=\"4\"/> <path d=\"M12 2v2\"/> <path d=\"M12 20v2\"/> <path d=\"m4.93 4.93 1.41 1.41\"/> <path d=\"m17.66 17.66 1.41 1.41\"/> <path d=\"M2 12h2\"/> <path d=\"M20 12h2\"/> <path d=\"m6.34 17.66-1.41 1.41\"/> <path d=\"m19.07 4.93-1.41 1.41\"/>","timer":"<line x1=\"10\" x2=\"14\" y1=\"2\" y2=\"2\"/> <line x1=\"12\" x2=\"15\" y1=\"14\" y2=\"11\"/> <circle cx=\"12\" cy=\"14\" r=\"8\"/>","trash-2":"<path d=\"M3 6h18\"/> <path d=\"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6\"/> <path d=\"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2\"/> <line x1=\"10\" x2=\"10\" y1=\"11\" y2=\"17\"/> <line x1=\"14\" x2=\"14\" y1=\"11\" y2=\"17\"/>","trending-down":"<polyline points=\"22 17 13.5 8.5 8.5 13.5 2 7\"/> <polyline points=\"16 17 22 17 22 11\"/>","trending-up":"<polyline points=\"22 7 13.5 15.5 8.5 10.5 2 17\"/> <polyline points=\"16 7 22 7 22 13\"/>","triangle-alert":"<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/> <path d=\"M12 9v4\"/> <path d=\"M12 17h.01\"/>","user":"<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\"/> <circle cx=\"12\" cy=\"7\" r=\"4\"/>","users":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/> <circle cx=\"9\" cy=\"7\" r=\"4\"/> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/> <path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>","x":"<path d=\"M18 6 6 18\"/> <path d=\"m6 6 12 12\"/>"};
function ic(name, cls) {
  return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
}

/* ---------------------------------------------------------------- util DOM */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ESC_MAP[c]);
const attr = esc;
function debounce(fn, ms) { let t; return function () { const a = arguments; clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); }; }
function uid() { return (crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2); }
function hydrateIcons(root) { $$('i[data-ic]', root).forEach((el) => { el.outerHTML = ic(el.dataset.ic, el.className); }); }

/* ---------------------------------------------------------------- penyimpanan aman */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* kuota penuh / diblokir */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } }
};
const sstore = {
  get(k, d) { try { const v = sessionStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* abaikan */ } },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* abaikan */ } }
};

/* ---------------------------------------------------------------- angka & tanggal */
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BLN3 = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const HARI3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const TZ = 'Asia/Jakarta';

function num(v) { if (v === '' || v === null || v === undefined) return 0; const n = Number(v); return isNaN(n) ? 0 : n; }
function rp(n) {
  if (n === '' || n === null || n === undefined || isNaN(Number(n))) return '–';
  const v = Math.round(Number(n));
  return (v < 0 ? '- ' : '') + 'Rp ' + Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
function rpShort(n) {
  const v = Number(n) || 0, a = Math.abs(v), s = v < 0 ? '- ' : '';
  if (a >= 1e9) return s + 'Rp ' + (a / 1e9).toFixed(1).replace('.', ',').replace(',0', '') + ' M';
  if (a >= 1e6) return s + 'Rp ' + (a / 1e6).toFixed(1).replace('.', ',').replace(',0', '') + ' Jt';
  if (a >= 1e3) return s + 'Rp ' + Math.round(a / 1e3) + ' rb';
  return rp(v);
}
function onlyDigits(s) { return String(s || '').replace(/\D/g, ''); }
function pad2(n) { return (n < 10 ? '0' : '') + n; }

const _ymdFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
function todayYmd() { return _ymdFmt.format(new Date()); }
function isYmd(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function ymdUTC(s) { const p = s.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
function ymdAdd(s, d) { const t = new Date(ymdUTC(s) + d * 864e5); return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate()); }
function ymdDiff(a, b) { return Math.round((ymdUTC(a) - ymdUTC(b)) / 864e5); }
function dow(s) { return new Date(ymdUTC(s)).getUTCDay(); }
function monthKey(s) { return s.slice(0, 7); }
function monthAdd(mk, n) { const p = mk.split('-').map(Number); const d = new Date(Date.UTC(p[0], p[1] - 1 + n, 1)); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1); }
function monthLabel(mk, short) { const p = mk.split('-').map(Number); return (short ? BLN3 : BLN)[p[1] - 1] + ' ' + p[0]; }
function daysInMonth(mk) { const p = mk.split('-').map(Number); return new Date(Date.UTC(p[0], p[1], 0)).getUTCDate(); }
function fmtTgl(s, style) {
  if (!isYmd(s)) return s || '–';
  const p = s.split('-').map(Number);
  if (style === 'short') return p[2] + ' ' + BLN3[p[1] - 1];
  if (style === 'med') return p[2] + ' ' + BLN3[p[1] - 1] + ' ' + p[0];
  if (style === 'day') return HARI[dow(s)] + ', ' + p[2] + ' ' + BLN[p[1] - 1];
  if (style === 'full') return p[2] + ' ' + BLN[p[1] - 1] + ' ' + p[0];
  return HARI[dow(s)] + ', ' + p[2] + ' ' + BLN[p[1] - 1] + ' ' + p[0];
}
const _dtFmt = new Intl.DateTimeFormat('id-ID', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
function fmtDT(iso) { if (!iso) return '–'; const d = new Date(iso); if (isNaN(d)) return iso; return _dtFmt.format(d).replace(/\./g, ':').replace(' pukul', ',') + ' WIB'; }
function relTime(ms) {
  if (ms <= 0) return 'habis';
  const h = Math.floor(ms / 36e5), m = Math.floor((ms % 36e5) / 6e4), s = Math.floor((ms % 6e4) / 1e3);
  return pad2(h) + ':' + pad2(m) + ':' + pad2(s);
}
function normWa(v) { let d = onlyDigits(v); if (d.startsWith('0')) d = '62' + d.slice(1); else if (d.startsWith('8')) d = '62' + d; return d; }
function fmtWa(d) { d = onlyDigits(d); if (!d) return '–'; const loc = d.startsWith('62') ? d.slice(2) : d; return '+62 ' + loc.replace(/^(\d{3})(\d{4})(\d{0,5}).*$/, (m, a, b, c) => a + '-' + b + (c ? '-' + c : '')); }
function waLink(numStr, text) { return 'https://wa.me/' + onlyDigits(numStr) + (text ? '?text=' + encodeURIComponent(text) : ''); }

/* ---------------------------------------------------------------- foto (thumbnail Drive) */
function photoUrl(link, w) {
  const s = String(link || '').trim();
  if (!s) return '';
  const m = s.match(/^[\w-]{25,}$/) ? [0, s] : (s.match(/\/d\/([\w-]{25,})/) || s.match(/[?&]id=([\w-]{25,})/));
  if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w' + (w || 800);
  return s;
}
function imgTag(link, alt, w, extra) {
  const src = photoUrl(link, w);
  if (!src) return '<div class="ph">' + ic('flower-2') + '</div>';
  return '<img src="' + attr(src) + '" alt="' + attr(alt) + '" loading="lazy" decoding="async" ' + (extra || '') + ' onerror="imgFail(this)">';
}
function imgFail(el) { const d = document.createElement('div'); d.className = 'ph'; d.innerHTML = ic('flower-2'); el.replaceWith(d); }

/* ---------------------------------------------------------------- jembatan server */
let inflight = 0;
function progress(on) {
  inflight = Math.max(0, inflight + (on ? 1 : -1));
  const el = $('#topProgress');
  if (el) el.classList.toggle('on', inflight > 0);
}
const CFG = window.DNCK_CONFIG || {};
const GAS_URL = String(CFG.GAS_URL || '').trim();
/** true bila js/config.js sudah berisi URL Web App yang valid. */
function apiReady() { return /^https?:\/\//.test(GAS_URL) && !/PASTE_|XXXX/i.test(GAS_URL); }
/** Aksi baca publik memakai GET (ringan); selain itu POST. */
const GET_ACTION = { getPublicData: 'bootstrap', getAvailability: 'availability' };
function netError(e) {
  const msg = e && e.name === 'AbortError' ? 'Koneksi lambat. Periksa internet Anda lalu coba lagi.'
    : (navigator.onLine === false ? 'Anda sedang offline. Periksa koneksi internet.' : 'Tidak dapat terhubung ke server. Coba lagi sebentar.');
  return Object.assign(new Error(msg), { code: 'NET' });
}
/**
 * Panggil REST API Apps Script → Promise. Menolak dengan Error {code, fields}.
 * POST WAJIB Content-Type text/plain agar tidak memicu preflight CORS (OPTIONS) yang ditolak GAS.
 */
function api(fn) {
  const args = Array.prototype.slice.call(arguments, 1);
  if (!apiReady()) return Promise.reject(Object.assign(new Error('URL API belum diisi. Buka js/config.js lalu isi GAS_URL dengan URL Web App /exec.'), { code: 'CONFIG' }));
  const ctrl = window.AbortController ? new AbortController() : null;
  const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, CFG.TIMEOUT_MS || 45000);
  progress(true);
  const opt = { redirect: 'follow', signal: ctrl ? ctrl.signal : undefined };
  const req = GET_ACTION[fn]
    ? fetch(GAS_URL + (GAS_URL.indexOf('?') < 0 ? '?' : '&') + 'action=' + GET_ACTION[fn] + '&_=' + Date.now(), Object.assign({ method: 'GET' }, opt))
    : fetch(GAS_URL, Object.assign({ method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: fn, args: args }) }, opt));
  return req
    .then((r) => r.text(), (e) => { throw netError(e); })
    .then((text) => {
      let res;
      try { res = JSON.parse(text); } catch (x) {
        throw Object.assign(new Error('Server API tidak membalas JSON. Pastikan Web App di-deploy dengan akses "Anyone" dan URL di js/config.js benar.'), { code: 'NET' });
      }
      if (res && res.success) return res;
      throw Object.assign(new Error((res && res.message) || 'Terjadi kesalahan.'), { code: res && res.code, fields: res && res.data && res.data.fields });
    })
    .finally(() => { clearTimeout(timer); progress(false); });
}

/* ---------------------------------------------------------------- toast */
function toast(msg, type, opt) {
  type = type || 'success'; opt = opt || {};
  const icon = { success: 'circle-check', error: 'triangle-alert', info: 'info' }[type] || 'info';
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = ic(icon) + '<div class="t-msg">' + esc(msg) + '</div>' + (opt.action ? '<button type="button" class="t-act">' + esc(opt.action) + '</button>' : '');
  const stack = $('#toastStack');
  stack.appendChild(el);
  while (stack.children.length > 3) stack.firstChild.remove();
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 200); };
  if (opt.action) el.querySelector('.t-act').addEventListener('click', () => { close(); opt.onAction && opt.onAction(); });
  setTimeout(close, opt.duration || (type === 'error' ? 5200 : 3200));
}

/* ---------------------------------------------------------------- modal */
const Modal = {
  current: null,
  open(o) {
    this.close(true);
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML =
      '<div class="modal-scrim" data-modal-close></div>' +
      '<div class="modal-box ' + (o.size || '') + '" role="dialog" aria-modal="true" aria-labelledby="mdlTitle">' +
        '<div class="modal-head"><h2 id="mdlTitle">' + esc(o.title || '') + '</h2><button type="button" class="icon-btn" data-modal-close aria-label="Tutup">' + ic('x') + '</button></div>' +
        '<div class="modal-body">' + (o.body || '') + '</div>' +
        (o.footer ? '<div class="modal-foot">' + o.footer + '</div>' : '') +
      '</div>';
    $('#modalRoot').appendChild(wrap);
    const prevFocus = document.activeElement;
    this.current = { el: wrap, onClose: o.onClose, prevFocus };
    wrap.addEventListener('click', (e) => { if (e.target.closest('[data-modal-close]')) this.close(); });
    document.body.style.overflow = 'hidden';
    setTimeout(() => { const f = wrap.querySelector('[autofocus], .modal-body input, .modal-body select, .modal-body textarea, .modal-foot .button') || wrap.querySelector('[data-modal-close].icon-btn'); f && f.focus({ preventScroll: true }); }, 30);
    if (o.onOpen) o.onOpen(wrap);
    return wrap;
  },
  close(instant) {
    const c = this.current;
    if (!c) return;
    this.current = null;
    document.body.style.overflow = '';
    const fin = () => { c.el.remove(); c.prevFocus && c.prevFocus.focus && c.prevFocus.focus({ preventScroll: true }); };
    if (instant) fin();
    else { c.el.classList.add('closing'); $('.modal-box', c.el).classList.add('closing'); setTimeout(fin, 170); }
    c.onClose && c.onClose();
  }
};
function confirmBox(o) {
  return new Promise((resolve) => {
    let answered = false;
    Modal.open({
      title: o.title || 'Konfirmasi',
      body: '<p style="font-size:15px">' + esc(o.message || '') + '</p>' + (o.input ? '<div class="fgroup" style="margin:16px 0 0"><label class="flabel" for="cfIn">' + esc(o.input) + '</label><textarea class="field" id="cfIn" rows="2"></textarea></div>' : ''),
      footer: '<button type="button" class="button soft admin" data-modal-close>Batal</button><button type="button" class="button ' + (o.danger ? 'danger' : 'primary') + ' admin" id="cfOk">' + esc(o.ok || 'Ya, lanjutkan') + '</button>',
      onOpen: (w) => { $('#cfOk', w).addEventListener('click', () => { answered = true; const v = o.input ? $('#cfIn', w).value : true; Modal.close(); resolve(v); }); },
      onClose: () => { if (!answered) resolve(false); }
    });
  });
}
function busy(btn, on) { if (!btn) return; btn.classList.toggle('is-loading', !!on); btn.disabled = !!on; btn.setAttribute('aria-busy', on ? 'true' : 'false'); }

/** Pratinjau foto dalam modal (wajib: bukan tab baru) dengan tombol Unduh. */
function previewImage(link, title, extraFooter) {
  const big = photoUrl(link, 1600);
  if (!big) return;
  Modal.open({
    title: title || 'Pratinjau', size: 'lg',
    body: '<img class="modal-img" src="' + attr(big) + '" alt="' + attr(title) + '">',
    footer: (extraFooter || '') + '<a class="button soft" href="' + attr(big) + '" download target="_blank" rel="noopener">' + ic('download') + ' Unduh</a><button type="button" class="button outline" data-modal-close>Tutup</button>'
  });
}

/* ---------------------------------------------------------------- muat skrip CDN saat dibutuhkan */
const _scripts = {};
function loadScript(src) {
  if (_scripts[src]) return _scripts[src];
  _scripts[src] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = resolve;
    s.onerror = () => { delete _scripts[src]; reject(new Error('Gagal memuat pustaka. Periksa koneksi.')); };
    document.head.appendChild(s);
  });
  return _scripts[src];
}
const CDN = {
  chart: 'https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.js',
  xlsx: 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  jspdf: 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js',
  autotable: 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js'
};
function prefetch(src) { const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'script'; l.href = src; document.head.appendChild(l); }

/** Unduh blob di dalam iframe GAS (tanpa window.open). */
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (er) { ok = false; }
    ta.remove(); return ok;
  }
}

/** Kompres gambar di browser sebelum dikirim (PRD 5: payload kecil). */
function compressImage(file, maxDim, maxBytes) {
  maxDim = maxDim || 1400; maxBytes = maxBytes || 650000;
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) { reject(new Error('Pilih berkas gambar (JPG/PNG/WebP).')); return; }
    if (file.size > 20 * 1024 * 1024) { reject(new Error('Ukuran foto maksimal 20 MB.')); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      let q = 0.82, out = cv.toDataURL('image/jpeg', q);
      while (out.length * 0.75 > maxBytes && q > 0.45) { q -= 0.08; out = cv.toDataURL('image/jpeg', q); }
      resolve({ dataUrl: out, width: w, height: h, kb: Math.round(out.length * 0.75 / 1024) });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Gambar tidak dapat dibaca.')); };
    img.src = url;
  });
}

/* ---------------------------------------------------------------- tema */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  store.set('dnck_theme', t);
  $$('.js-theme-label').forEach((el) => { el.textContent = t === 'dark' ? 'Mode Terang' : 'Mode Gelap'; });
  $$('.js-theme-ic').forEach((el) => { el.outerHTML = ic(t === 'dark' ? 'sun' : 'moon', 'js-theme-ic'); });
  const meta = $('meta[name="theme-color"]'); if (meta) meta.content = t === 'dark' ? '#17201A' : '#2F4A3A';
  if (window.A && A.chart) A.redrawCharts && A.redrawCharts();
}
function toggleTheme() { applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); }

/* ---------------------------------------------------------------- konstanta domain */
const ST = { MENUNGGU: 'Menunggu Konfirmasi', KONFIRMASI: 'Terkonfirmasi', SELESAI: 'Selesai', BATAL: 'Dibatalkan' };
const UKURAN = ['4-5 m', '6 m'];
const BUNGA = ['Artificial/Plastik', 'Mix Bunga Segar'];
const BUNGA_SHORT = { 'Artificial/Plastik': 'Artificial', 'Mix Bunga Segar': 'Mix Segar' };
const CAT_ICON = { 'Wedding': 'heart', 'Lamaran': 'gem', 'Ulang Tahun': 'cake', 'Pitonan': 'flower', 'Perpisahan': 'sparkle', 'Lainnya': 'layout-grid' };
function statusCls(s) {
  return ({ 'Terkonfirmasi': 'ok', 'Tersedia': 'ok', 'Diterima': 'ok', 'Lunas': 'ok', 'Menunggu Konfirmasi': 'wait', 'Menunggu Verifikasi': 'wait', 'Selesai': 'done', 'Dibatalkan': 'bad', 'Belum Bayar': 'warn', 'Belum Lunas': 'warn' })[s] || 'done';
}
function statusPill(s, extra) { return '<span class="status ' + statusCls(s) + (extra ? ' ' + extra : '') + '">' + esc(s) + '</span>'; }
function isActiveOrder(o, now) {
  if (o.status === ST.KONFIRMASI || o.status === ST.SELESAI) return true;
  if (o.status === ST.MENUNGGU) { const t = Date.parse(o.batasHold); return !isNaN(t) && t > (now || Date.now()); }
  return false;
}
function effStatus(o) { return o.status === ST.MENUNGGU && !isActiveOrder(o) ? ST.BATAL : o.status; }

/* ============================================================================
   PORTAL KLIEN — state, router instan, halaman Beranda/Galeri/Kalender/Kontak
   ========================================================================== */
const PUB_KEY = 'dnck_pub_v1';
const PUB_CACHE = (function () { const c = store.get(PUB_KEY, null); return c && c.data && c.data.settings ? c : null; })();
const S = {
  ready: !!PUB_CACHE,           // data publik tersedia (dari cache atau API)
  loading: true,                // sedang mengambil data terbaru dari API
  loadError: null,              // { message, code } bila gagal & belum ada cache
  settings: PUB_CACHE ? PUB_CACHE.data.settings : {},
  gallery: PUB_CACHE ? PUB_CACHE.data.gallery || [] : [],
  avail: (PUB_CACHE && PUB_CACHE.data.availability) || { used: {}, blocks: {}, kuota: 3 },
  availAt: PUB_CACHE ? PUB_CACHE.at : 0,
  navCount: 0,
  fav: new Set(store.get('dnck_fav', [])),
  gf: { kategori: 'Semua', ukuran: 'Semua', bunga: 'Semua', fav: false },
  page: null,
  rendered: {},
  scroll: {},
  hist: [],
  calMonth: monthKey(todayYmd()),
  calSel: null,
  lastOrder: store.get('dnck_last_order', null),
  bk: null, bkStep: 1, bkErr: {}, bkMonth: monthKey(todayYmd()),
  pickerCat: 'Semua'
};

function kuota() { return num(S.avail.kuota) || num(S.settings.KUOTA_HARIAN) || 3; }
function minLead() { const v = S.settings.MIN_HARI_PESAN; return v === undefined || v === '' ? 1 : num(v); }
function kategoriList() { return (S.settings.KATEGORI && S.settings.KATEGORI.length) ? S.settings.KATEGORI : ['Wedding', 'Lamaran', 'Ulang Tahun', 'Pitonan', 'Perpisahan', 'Lainnya']; }
function ukuranLabel(u) { return u === '6 m' ? '6 meter' : (u === '4-5 m' ? '4–5 meter' : u); }
function galById(id) { return S.gallery.find((g) => g.id === id); }
function waAdmin() { return S.settings.WA_ADMIN || ''; }

/* ---------------------------------------------------------------- router */
const RENDER = {};
function go(page, opt) {
  opt = opt || {};
  if (!RENDER[page]) page = 'beranda';
  closeDrawer();
  if (S.page && S.page !== page) { S.scroll[S.page] = window.scrollY; if (!opt.noHistory) S.hist.push(S.page); }
  S.page = page;
  if (!S.rendered[page] || opt.rerender) { RENDER[page](); S.rendered[page] = S.ready || page === 'sukses'; }
  $$('.c-page').forEach((sec) => sec.classList.toggle('active', sec.dataset.page === page));
  $$('[data-go]').forEach((b) => {
    const on = b.dataset.go === page || (page === 'sukses' && b.dataset.go === 'pesan');
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  Array.from(document.body.classList).forEach((c) => { if (c.indexOf('page-') === 0) document.body.classList.remove(c); });
  document.body.classList.add('page-' + page);
  $('#bookingBar').hidden = page !== 'pesan';
  if (page === 'pesan') renderBookingBar();
  window.scrollTo(0, opt.restoreScroll ? (S.scroll[page] || 0) : 0);
  if (!opt.fromRoute) setHash(page === 'beranda' ? '' : (page === 'pesan' && S.bkStep > 1 ? 'pesan/' + S.bkStep : page), opt.replaceHash);
  if (page === 'kalender' || page === 'pesan') ensureFreshAvail();
}
/** Tombol "Kembali" di aplikasi: ikut riwayat browser bila ada. */
function goBack() {
  if (S.navCount > 0) { history.back(); return; }
  const p = S.hist.pop(); go(p || 'beranda', { noHistory: true, restoreScroll: true, replaceHash: true });
}

/* ---------------------------------------------------------------- routing hash (#galeri, #admin/orders) */
const CLIENT_PAGES = ['beranda', 'galeri', 'pesan', 'kalender', 'kontak', 'sukses'];
function setHash(h, replace) {
  const target = h ? '#' + h : location.pathname + location.search;
  if ((h ? location.hash === '#' + h : !location.hash)) return;
  try { history[replace ? 'replaceState' : 'pushState'](null, '', target); if (!replace) S.navCount++; } catch (e) { /* abaikan */ }
}
function currentRoute() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  if (h === 'admin' || h.indexOf('admin/') === 0) {
    const parts = h.split('/');
    return { admin: true, view: parts[1] || 'dashboard', params: parts[2] ? { id: parts[2] } : {} };
  }
  if (/[?&]admin\b/.test(location.search)) return { admin: true, view: 'dashboard', params: {} };
  const parts = h.split('/');
  return { admin: false, page: CLIENT_PAGES.indexOf(parts[0]) >= 0 ? parts[0] : 'beranda', step: Math.max(1, Math.min(4, Number(parts[1]) || 1)) };
}
/** Dipanggil saat tombol Back/Forward browser ditekan. */
function routeFromHash() {
  const r = currentRoute();
  if (S.navCount > 0) S.navCount--;
  const inAdmin = document.body.classList.contains('admin-mode');
  if (r.admin) {
    if (!inAdmin) enterAdmin({ view: r.view, params: r.params, fromRoute: true });
    else if (A.token && A.data) ago(r.view, r.params, { fromRoute: true });
    return;
  }
  if (inAdmin) { exitAdmin({ fromRoute: true, page: r.page }); return; }
  if (r.page === 'pesan' && S.page === 'pesan') {
    // Back/Forward di dalam wizard: mundur boleh, maju hanya sampai langkah yang sudah dicapai.
    if (r.step <= S.bkStep) bkGoStep(r.step, { fromRoute: true }); else setHash('pesan/' + S.bkStep, true);
    return;
  }
  go(r.page, { fromRoute: true, noHistory: true, restoreScroll: true });
}

/* ---------------------------------------------------------------- muat data publik (stale-while-revalidate) */
function onPublicData(d) {
  const first = !S.ready;
  const gCh = JSON.stringify(d.gallery || []) !== JSON.stringify(S.gallery);
  const sCh = JSON.stringify(d.settings || {}) !== JSON.stringify(S.settings);
  S.gallery = d.gallery || []; S.settings = d.settings || {};
  S.ready = true; S.loading = false; S.loadError = null;
  store.set(PUB_KEY, { at: Date.now(), data: { settings: S.settings, gallery: S.gallery, availability: d.availability } });
  applyAvail(d.availability);
  if (first || gCh || sCh) { setWaLinks(); invalidatePages('beranda', 'galeri', 'kalender', 'kontak', 'pesan', 'sukses'); idlePrerender(); }
}
function onPublicFail(e) {
  S.loading = false;
  if (S.ready) return;                       // tetap tampilkan data cache
  S.loadError = { message: e.message, code: e.code };
  invalidatePages('beranda', 'galeri', 'kalender', 'kontak', 'pesan');
}
/** Ambil data awal: pakai fetch yang sudah dimulai di <head> (window.__BOOT__) bila ada. */
function bootPublic() {
  const early = window.__BOOT__;
  window.__BOOT__ = null;
  const p = early
    ? early.then((res) => { if (res && res.success) return res; throw Object.assign(new Error((res && res.message) || 'Gagal memuat data.'), { code: (res && res.code) || 'NET' }); })
    : api('getPublicData');
  return p.then((r) => onPublicData(r.data)).catch(onPublicFail);
}
function retryBoot() { S.loadError = null; S.loading = true; invalidatePages('beranda', 'galeri', 'kalender', 'kontak', 'pesan'); bootPublic(); }
function idlePrerender() {
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
  idle(() => { ['beranda', 'galeri', 'kalender', 'kontak'].forEach((p) => { if (!S.rendered[p] && S.ready) { RENDER[p](); S.rendered[p] = true; } }); });
  idle(() => { S.gallery.slice(0, 12).forEach((g) => { const u = photoUrl(g.foto, 600); if (u) { const i = new Image(); i.decoding = 'async'; i.src = u; } }); });
}
/** Placeholder saat data belum ada: skeleton (memuat) atau pesan error + coba lagi. */
function pageGuard(el, kind) {
  if (S.ready) return false;
  if (S.loadError) {
    const e = S.loadError;
    const msg = e.code === 'CONFIG' ? 'URL API belum diisi. Pemilik situs: buka <b>js/config.js</b> lalu isi <b>GAS_URL</b> dengan URL Web App /exec.'
      : (e.code === 'SETUP' ? esc(e.message) : 'Gagal memuat data dari server. ' + esc(e.message));
    el.innerHTML = '<div class="panel panel-pad narrow-wrap" style="margin-top:20px"><div class="banner gold">' + ic('triangle-alert') + '<div><b>Data belum bisa dimuat.</b><br>' + msg + '</div></div>' +
      (e.code === 'CONFIG' ? '' : '<button type="button" class="button primary mt-3" data-act="boot-retry">' + ic('refresh-cw', 'sm') + ' Coba Lagi</button>') + '</div>';
    return true;
  }
  const sk = (h, w) => '<div class="skel" style="height:' + h + 'px;width:' + (w || '100%') + '"></div>';
  if (kind === 'home') {
    el.innerHTML = '<div class="hero" aria-busy="true" aria-label="Memuat"><div>' + sk(34, '88%') + '<div class="mt-2">' + sk(34, '70%') + '</div><div class="mt-4">' + sk(16, '95%') + '</div><div class="mt-2">' + sk(16, '80%') + '</div><div class="mt-4">' + sk(52, '170px') + '</div></div>' +
      '<div class="hero-media skel"></div></div><div class="cat-grid">' + '<div class="cat-tile skel" style="box-shadow:none"></div>'.repeat(6) + '</div>';
  } else {
    el.innerHTML = '<div aria-busy="true" aria-label="Memuat">' + sk(32, '55%') + '<div class="g-grid mt-4">' + ('<div class="panel" style="overflow:hidden">' + sk(220) + '<div class="panel-pad">' + sk(16, '80%') + '<div class="mt-2">' + sk(36) + '</div></div></div>').repeat(4) + '</div></div>';
  }
  return true;
}
function invalidatePages() {
  const pages = Array.prototype.slice.call(arguments);
  pages.forEach((p) => { S.rendered[p] = false; });
  if (S.page && pages.indexOf(S.page) >= 0) { const y = window.scrollY; RENDER[S.page](); S.rendered[S.page] = S.ready || S.page === 'sukses'; window.scrollTo(0, y); if (S.page === 'pesan') renderBookingBar(); }
}
function openDrawer() { const d = $('#drawer'); d.hidden = false; setTimeout(() => { const f = $('.drawer-nav button', d); f && f.focus(); }, 50); }
function closeDrawer() { const d = $('#drawer'); if (d) d.hidden = true; }

/* ---------------------------------------------------------------- revalidasi latar (stale-while-revalidate) */
function applyAvail(a) {
  if (!a) return;
  const changed = JSON.stringify(a.used) !== JSON.stringify(S.avail.used) || a.kuota !== S.avail.kuota || JSON.stringify(a.blocks) !== JSON.stringify(S.avail.blocks);
  S.avail = a; S.availAt = Date.now();
  const c = store.get(PUB_KEY, null); if (c && c.data) { c.data.availability = a; store.set(PUB_KEY, c); }
  if (changed) {
    S.rendered.kalender = false;
    if (S.page === 'kalender') refreshCalPage();
    else if (S.page === 'pesan' && S.bkStep === 1) invalidatePages('pesan');
    else S.rendered.pesan = false;
  }
}
function ensureFreshAvail() {
  const stale = Date.now() - S.availAt > 60000 || (S.avail.nextExpiry && Date.parse(S.avail.nextExpiry) < Date.now());
  if (!stale || !S.ready || !apiReady()) return;
  S.availAt = Date.now();
  api('getAvailability').then((r) => applyAvail(r.data)).catch(() => { /* diam: data lama tetap tampil */ });
}
function refreshPublic() { if (!apiReady()) return; api('getPublicData').then((r) => onPublicData(r.data)).catch(() => { /* diam: data cache tetap tampil */ }); }

function setWaLinks() {
  const href = waAdmin() ? waLink(waAdmin(), 'Halo Admin DNCK DECORATION, saya ingin konsultasi dekorasi.') : '#';
  $$('.js-wa').forEach((a) => { a.href = href; });
}

/* ================================================================ BERANDA */
RENDER.beranda = function () {
  const el = $('#pg-beranda');
  if (pageGuard(el, 'home')) return;
  const feats = S.gallery.filter((g) => g.unggulan);
  const pool = feats.length ? feats : S.gallery;
  const hero = pool[0];
  const dayIdx = Math.floor(ymdUTC(todayYmd()) / 864e5);
  const pick = pool.length > 1 ? pool[(dayIdx % (pool.length - 1)) + 1] : pool[0];
  const cats = kategoriList();
  const lo = S.lastOrder;

  el.innerHTML =
    '<section class="hero">' +
      '<div>' +
        '<h1>Dekorasi Impian untuk Hari Spesial Anda</h1>' +
        '<div class="hero-rule"></div>' +
        '<p>' + esc(S.settings.DESKRIPSI_USAHA || 'Sentuhan floral eksklusif dan tata ruang yang hangat untuk merayakan setiap momen berharga bersama orang terkasih.') + '</p>' +
        '<button type="button" class="button primary lg" data-go="galeri">Lihat Galeri ' + ic('arrow-right', 'sm') + '</button>' +
      '</div>' +
      '<div class="hero-media">' + (hero ? imgTag(hero.foto, hero.judul, 1200, 'fetchpriority="high" loading="eager"') : '<div class="ph">' + ic('flower-2') + '</div>') + '</div>' +
    '</section>' +
    (lo ? lastOrderCard(lo) : '') +
    '<div class="sec-head"><h2>Kategori Acara</h2><button type="button" class="sec-link" data-act="cat" data-cat="Semua">Semua Model</button></div>' +
    '<div class="cat-grid">' + cats.map((c) => '<button type="button" class="cat-tile" data-act="cat" data-cat="' + attr(c) + '">' + ic(CAT_ICON[c] || 'sparkle') + '<span>' + esc(c) + '</span></button>').join('') + '</div>' +
    '<div class="home-row">' +
      (pick ? '<div class="feature">' +
        '<div><div class="eyebrow">Pilihan Hari Ini</div><h3>' + esc(pick.judul) + '</h3>' +
        '<div class="tags"><span class="tag on-dark">' + esc(ukuranLabel(pick.ukuran)) + '</span><span class="tag on-dark">' + esc(pick.bunga) + '</span></div>' +
        '<button type="button" class="button light" data-act="order-model" data-id="' + attr(pick.id) + '">Pesan Sekarang ' + ic('arrow-right', 'sm') + '</button></div>' +
        '<button type="button" class="feature-media" style="border:0;padding:0;cursor:zoom-in" data-act="g-preview" data-id="' + attr(pick.id) + '" aria-label="Lihat foto ' + attr(pick.judul) + '">' + imgTag(pick.foto, pick.judul, 600) + '</button>' +
      '</div>' : '') +
      '<div class="panel cta-card">' +
        '<div class="cta-ic">' + ic('calendar') + '</div>' +
        '<div><h3>Cek Tanggal Tersedia</h3><p>Lihat jadwal pemasangan dan kuota harian (maks. ' + kuota() + ' pemasangan/hari).</p></div>' +
        '<button type="button" class="button outline block" data-go="kalender">Buka Kalender</button>' +
      '</div>' +
    '</div>';
};

function lastOrderCard(lo) {
  return '<div class="panel last-order">' +
    '<div class="d-flex justify-content-between align-items-start gap-2 flex-wrap">' +
      '<div><div class="eyebrow">Pesanan Terakhir Anda</div><div class="mono" style="font-weight:700;margin-top:4px">' + esc(lo.id) + '</div>' +
      '<div class="small muted">Acara ' + esc(fmtTgl(lo.tglAcara, 'med')) + ' • ' + esc(lo.modelNama || '') + '</div></div>' +
      '<span class="js-lo-status">' + statusPill(lo.statusCache || lo.status) + '</span>' +
    '</div>' +
    '<div class="d-flex gap-2 mt-3 flex-wrap">' +
      '<button type="button" class="button outline sm" data-act="lo-refresh">' + ic('refresh-cw', 'sm') + ' Cek Status</button>' +
      '<button type="button" class="button ghost sm" data-go="sukses">Detail &amp; Rekening</button>' +
    '</div></div>';
}

/* ================================================================ GALERI */
function galleryFiltered() {
  const f = S.gf;
  return S.gallery.filter((g) => (f.kategori === 'Semua' || g.kategori === f.kategori) && (f.ukuran === 'Semua' || g.ukuran === f.ukuran) && (f.bunga === 'Semua' || g.bunga === f.bunga) && (!f.fav || S.fav.has(g.id)));
}
function galleryCard(g) {
  const fav = S.fav.has(g.id);
  return '<article class="g-card">' +
    '<div class="g-mwrap">' +
      '<button type="button" class="g-media" data-act="g-preview" data-id="' + attr(g.id) + '" aria-label="Perbesar foto ' + attr(g.judul) + '">' + imgTag(g.foto, g.judul, 600) + '</button>' +
      '<button type="button" class="fav-btn' + (fav ? ' on' : '') + '" data-act="fav" data-id="' + attr(g.id) + '" aria-pressed="' + fav + '" aria-label="' + (fav ? 'Hapus dari favorit' : 'Simpan ke favorit') + '">' + ic('heart') + '</button>' +
    '</div>' +
    '<div class="g-body"><h3 class="g-title">' + esc(g.judul) + '</h3>' +
      '<div class="g-tags"><span class="tag">' + esc(ukuranLabel(g.ukuran)) + '</span><span class="tag sage">' + esc(g.bunga) + '</span></div>' +
      '<button type="button" class="button outline block" data-act="order-model" data-id="' + attr(g.id) + '">Pesan Model Ini</button>' +
    '</div></article>';
}
function chipsHtml(key, opts, cur, extraCls) {
  return opts.map((o) => {
    const v = Array.isArray(o) ? o[0] : o, label = Array.isArray(o) ? o[1] : o;
    return '<button type="button" class="chip' + (extraCls ? ' ' + extraCls : '') + (cur === v ? ' active' : '') + '" data-act="gf" data-k="' + key + '" data-v="' + attr(v) + '" aria-pressed="' + (cur === v) + '">' + esc(label) + '</button>';
  }).join('');
}
RENDER.galeri = function () {
  const el = $('#pg-galeri');
  if (pageGuard(el)) return;
  el.innerHTML =
    '<div class="g-filters" id="gFilters"></div>' +
    '<div class="d-flex justify-content-between align-items-baseline mb-3 gap-2"><h1 class="section-title" style="font-size:28px">Galeri Dekorasi</h1><span class="count-note js-g-count"></span></div>' +
    '<div class="g-grid" id="gGrid"></div>';
  renderGalleryParts();
};
function renderGalleryParts() {
  const f = S.gf;
  const fb = $('#gFilters');
  if (fb) {
    fb.innerHTML =
      '<div class="chips" role="group" aria-label="Kategori">' + chipsHtml('kategori', ['Semua'].concat(kategoriList()), f.kategori) + '</div>' +
      '<div class="g-filter-row"><span class="lbl">Ukuran:</span><div class="chips" role="group" aria-label="Ukuran">' + chipsHtml('ukuran', [['Semua', 'Semua'], ['4-5 m', '4–5 meter'], ['6 m', '6 meter']], f.ukuran, 'sm') + '</div></div>' +
      '<div class="g-filter-row"><span class="lbl">Bunga:</span><div class="chips" role="group" aria-label="Jenis bunga">' + chipsHtml('bunga', [['Semua', 'Semua'], ['Artificial/Plastik', 'Artificial'], ['Mix Bunga Segar', 'Mix Segar']], f.bunga, 'sm') +
      '<span class="sep" aria-hidden="true"></span><button type="button" class="chip sm' + (f.fav ? ' active' : '') + '" data-act="gf" data-k="fav" data-v="' + (!f.fav) + '" aria-pressed="' + f.fav + '">' + ic('heart', 'sm') + ' Favorit (' + S.fav.size + ')</button></div></div>';
  }
  const list = galleryFiltered();
  const grid = $('#gGrid');
  if (grid) {
    grid.innerHTML = list.length ? list.map(galleryCard).join('') :
      '<div class="empty" style="grid-column:1/-1">' + ic(f.fav ? 'heart' : 'images') + '<h3>' + (f.fav ? 'Belum ada favorit' : 'Belum ada model') + '</h3><p>' + (f.fav ? 'Ketuk ikon hati pada foto untuk menyimpan model favorit.' : 'Coba ubah filter ukuran atau jenis bunga.') + '</p>' +
      '<button type="button" class="button outline sm mt-3" data-act="gf-reset">Reset Filter</button></div>';
  }
  const cnt = $('.js-g-count');
  if (cnt) cnt.textContent = list.length + ' model tersedia';
}
function toggleFav(id, btn) {
  if (S.fav.has(id)) S.fav.delete(id); else S.fav.add(id);
  store.set('dnck_fav', Array.from(S.fav));
  const on = S.fav.has(id);
  $$('.fav-btn[data-id="' + CSS.escape(id) + '"]').forEach((b) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Hapus dari favorit' : 'Simpan ke favorit'); });
  if (S.page === 'galeri') {
    if (S.gf.fav) renderGalleryParts();
    else { const favChip = $('#gFilters [data-k="fav"]'); if (favChip) favChip.innerHTML = ic('heart', 'sm') + ' Favorit (' + S.fav.size + ')'; }
  }
  toast(on ? 'Disimpan ke favorit' : 'Dihapus dari favorit', 'success', { duration: 1600 });
}
function previewGallery(id) {
  const g = galById(id);
  if (!g) return;
  const big = photoUrl(g.foto, 1600);
  Modal.open({
    title: g.judul, size: 'lg',
    body: (big ? '<img class="modal-img" src="' + attr(big) + '" alt="' + attr(g.judul) + '">' : '<div class="ph" style="aspect-ratio:4/3;border-radius:12px">' + ic('flower-2') + '</div>') +
      '<div class="d-flex gap-2 flex-wrap mt-3"><span class="tag">' + esc(g.kategori) + '</span><span class="tag">' + esc(ukuranLabel(g.ukuran)) + '</span><span class="tag sage">' + esc(g.bunga) + '</span></div>' +
      (g.deskripsi ? '<p class="mt-3" style="color:var(--text-2)">' + esc(g.deskripsi) + '</p>' : '') +
      (g.harga ? '<p class="mt-2"><span class="muted small">Mulai dari</span> <b style="font-size:17px">' + rp(g.harga) + '</b></p>' : ''),
    footer: (big ? '<a class="button soft" href="' + attr(big) + '" download target="_blank" rel="noopener">' + ic('download', 'sm') + ' Unduh</a>' : '') +
      '<button type="button" class="button outline" data-modal-close>Tutup</button>' +
      '<button type="button" class="button primary" data-act="order-model" data-id="' + attr(g.id) + '">Pesan Model Ini</button>'
  });
}

/* ================================================================ KALENDER (komponen bersama) */
/** Opsi pemasangan untuk tanggal acara H: H-1 dan H-2 beserta sisa kuotanya. */
function eventOptions(ymd) {
  const k = kuota(), minD = ymdAdd(todayYmd(), minLead());
  return ['H-1', 'H-2'].map((op) => {
    const d = ymdAdd(ymd, op === 'H-1' ? -1 : -2);
    const sisa = Math.max(0, k - num(S.avail.used[d]));
    const tooSoon = d < minD;
    return { opsi: op, date: d, sisa: sisa, ok: !tooSoon && sisa > 0, reason: tooSoon ? 'Terlalu dekat' : (sisa <= 0 ? 'Kuota penuh' : '') };
  });
}
function bestSisa(ymd) { return eventOptions(ymd).reduce((m, o) => (o.ok ? Math.max(m, o.sisa) : m), 0); }
function maxMonth() { return monthAdd(monthKey(todayYmd()), 24); }

function calendarGrid(mk, sel, ctx) {
  const today = todayYmd(), k = kuota();
  const first = mk + '-01', start = dow(first), n = daysInMonth(mk);
  const prev = sel ? { [ymdAdd(sel, -1)]: 'H-1', [ymdAdd(sel, -2)]: 'H-2' } : {};
  let h = HARI3.map((d) => '<div class="cal-dow" aria-hidden="true">' + d + '</div>').join('');
  for (let i = 0; i < start; i++) h += '<div class="cal-cell blank" aria-hidden="true"></div>';
  for (let d = 1; d <= n; d++) {
    const ymd = mk + '-' + pad2(d);
    const past = ymd < today;
    const opts = past ? [] : eventOptions(ymd);
    const best = opts.reduce((m, o) => (o.ok ? Math.max(m, o.sisa) : m), 0);
    const tooSoon = !past && opts.every((o) => o.reason === 'Terlalu dekat');
    let cls = 'cal-cell', sub, label;
    if (past) { cls += ' past'; sub = ''; label = fmtTgl(ymd) + ', sudah lewat'; }
    else if (tooSoon) { cls += ' na'; sub = ''; label = fmtTgl(ymd) + ', terlalu dekat untuk jadwal pemasangan'; }
    else if (best <= 0) { cls += ' full'; sub = 'Penuh'; label = fmtTgl(ymd) + ', kuota pemasangan penuh'; }
    else { cls += best >= k ? ' free' : ' partial'; sub = best + '/' + k; label = fmtTgl(ymd) + ', sisa ' + best + ' dari ' + k + ' slot'; }
    if (ymd === today) cls += ' today';
    if (ymd === sel) cls += ' sel';
    else if (prev[ymd] && !past) { cls += ' hprev'; sub = prev[ymd]; label += ', rencana pemasangan ' + prev[ymd]; }
    const disabled = past || best <= 0;
    h += '<button type="button" class="' + cls + '" data-act="cal-pick" data-ctx="' + ctx + '" data-d="' + ymd + '"' + (disabled ? ' aria-disabled="true"' : '') + ' aria-label="' + attr(label) + '"' + (ymd === sel ? ' aria-pressed="true"' : '') + '>' +
      '<span class="d">' + d + '</span><span class="s">' + esc(sub) + '</span></button>';
  }
  return '<div class="cal-grid" role="grid" aria-label="Kalender ' + attr(monthLabel(mk)) + '">' + h + '</div>';
}
function calLegend() {
  return '<div class="cal-legend" aria-label="Keterangan">' +
    '<span><i class="lg-free"></i>Tersedia</span><span><i class="lg-partial"></i>Sebagian Terisi</span><span><i class="lg-full"></i>Penuh</span>' +
    '<span><i class="lg-blk"></i>Blok Pemasangan H-2–H</span><span><i class="lg-sel"></i>Dipilih</span></div>';
}
function calNav(ctx, mk) {
  const cur = monthKey(todayYmd());
  return '<div class="cal-nav"><button type="button" class="icon-btn" data-act="cal-prev" data-ctx="' + ctx + '" aria-label="Bulan sebelumnya"' + (mk <= cur ? ' disabled' : '') + '>' + ic('chevron-left') + '</button>' +
    '<button type="button" class="icon-btn" data-act="cal-next" data-ctx="' + ctx + '" aria-label="Bulan berikutnya"' + (mk >= maxMonth() ? ' disabled' : '') + '>' + ic('chevron-right') + '</button></div>';
}
function optionLines(sel) {
  return eventOptions(sel).map((o) =>
    '<div class="d-flex justify-content-between align-items-center gap-2 small" style="padding:6px 0">' +
      '<span>' + ic('clock', 'sm') + ' Pemasangan <b>' + o.opsi + '</b> • ' + esc(fmtTgl(o.date, 'day')) + '</span>' +
      (o.ok ? '<span class="status ok">sisa ' + o.sisa + '/' + kuota() + '</span>' : '<span class="status bad">' + esc(o.reason) + '</span>') +
    '</div>').join('');
}

/* ================================================================ HALAMAN KALENDER */
RENDER.kalender = function () {
  if (pageGuard($('#pg-kalender'))) return;
  $('#pg-kalender').innerHTML =
    '<div class="kal-wrap"><div>' +
      '<div class="cal-head"><div><div class="muted">Kalender Ketersediaan</div><h1 class="js-cal-title">' + esc(monthLabel(S.calMonth)) + '</h1></div><div class="js-cal-nav">' + calNav('main', S.calMonth) + '</div></div>' +
      '<div class="panel cal js-cal-grid">' + calendarGrid(S.calMonth, S.calSel, 'main') + '</div>' + calLegend() +
    '</div><div class="js-cal-card">' + calSelCard() + '</div></div>';
};
function refreshCalPage() {
  if (!S.rendered.kalender || !$('.js-cal-grid')) { RENDER.kalender(); S.rendered.kalender = S.ready; return; }
  $('.js-cal-title').textContent = monthLabel(S.calMonth);
  $('.js-cal-nav').innerHTML = calNav('main', S.calMonth);
  $('.js-cal-grid').innerHTML = calendarGrid(S.calMonth, S.calSel, 'main');
  $('.js-cal-card').innerHTML = calSelCard();
}
function calSelCard() {
  const sel = S.calSel;
  if (!sel) {
    return '<div class="panel sel-card"><div class="d-flex gap-3 align-items-start"><div class="cta-ic">' + ic('calendar-heart') + '</div><div>' +
      '<h3 style="font-size:17px">Pilih tanggal acara</h3><p class="muted small mt-1">Ketuk tanggal acara (hari H) untuk melihat sisa slot pemasangan. Tim kami memasang dekorasi H-1 atau H-2 dengan kuota maksimal ' + kuota() + ' pemasangan per hari.</p></div></div></div>';
  }
  const best = bestSisa(sel);
  return '<div class="panel sel-card">' +
    '<div class="d-flex justify-content-between align-items-start gap-3"><h3>Tanggal Acara:<br>' + esc(fmtTgl(sel).replace(/^\w+, /, '')) + '</h3><span class="slot-pill">Sisa slot: ' + best + '/' + kuota() + '</span></div>' +
    '<div class="mt-2 mb-3">' + optionLines(sel) + '</div>' +
    '<button type="button" class="button primary block lg" data-act="cal-book"' + (best <= 0 ? ' disabled' : '') + '>Pesan untuk Tanggal Ini ' + ic('arrow-right', 'sm') + '</button>' +
  '</div>';
}

/* ================================================================ KONTAK */
RENDER.kontak = function () {
  if (pageGuard($('#pg-kontak'))) return;
  const st = S.settings;
  const k = kuota(), hold = num(st.DURASI_HOLD_JAM) || 24;
  const faqs = [
    ['Bagaimana sistem kuota ' + k + ' pemasangan per hari?', 'Untuk menjaga kualitas pengerjaan dan ketepatan waktu, tim kami membatasi maksimal ' + k + ' jadwal pemasangan dekorasi per hari. Tanggal yang sudah penuh ditandai pada kalender sehingga tidak bisa dipilih.'],
    ['Kapan dekorasi dipasang?', 'Pemasangan dilakukan H-1 atau H-2 sebelum hari acara, sesuai ketersediaan kuota. Anda dapat memilih opsinya saat memesan, dan admin akan mengonfirmasi jadwal final.'],
    ['Berapa lama batas waktu konfirmasi DP?', 'Setelah memesan, slot tanggal Anda ditahan selama ' + hold + ' jam. Kirim bukti transfer DP melalui WhatsApp sebelum batas waktu agar slot tidak dilepas otomatis.'],
    ['Apakah bisa request warna bunga atau model custom?', 'Bisa. Pilih "Custom sesuai permintaan" saat memesan, ceritakan konsep Anda, dan lampirkan foto referensi bila ada. Harga custom ditentukan setelah diskusi.'],
    ['Apa beda bunga Artificial dan Mix Bunga Segar?', 'Artificial/Plastik tahan lama dan warnanya konsisten. Mix Bunga Segar memadukan bunga segar dengan aksen artificial untuk tampilan dan aroma yang lebih hidup.']
  ];
  const ig = String(st.INSTAGRAM || '').replace(/^@/, '');
  const mapsQ = encodeURIComponent(st.MAPS_QUERY || st.ALAMAT_STUDIO || 'Jakarta');
  $('#pg-kontak').innerHTML =
    '<div class="page-head"><h1>Hubungi Kami</h1><p>Konsultasikan konsep dekorasi acara impian Anda bersama tim kami.</p></div>' +
    '<div class="contact-wrap"><div>' +
      '<div class="panel contact-card"><h2>DNCK DECORATION</h2>' +
        '<p style="font-size:15px">' + esc(st.DESKRIPSI_USAHA || '') + '</p>' +
        '<p class="d-flex gap-2 align-items-center mt-3 mb-3" style="color:var(--text)">' + ic('clock') + esc(st.JAM_OPERASIONAL || '') + '</p>' +
        '<a class="button primary block lg" href="' + attr(waLink(waAdmin(), 'Halo Admin DNCK DECORATION, saya ingin konsultasi dekorasi.')) + '" target="_blank" rel="noopener">' + ic('message-square-text') + ' Chat WhatsApp</a>' +
        (ig ? '<a class="button outline block lg mt-2" href="https://instagram.com/' + attr(encodeURIComponent(ig)) + '" target="_blank" rel="noopener">' + ic('instagram') + ' Lihat Instagram</a>' : '') +
      '</div>' +
      '<div class="panel map-card"><iframe class="map-frame" title="Peta lokasi studio" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=' + mapsQ + '&z=15&output=embed"></iframe>' +
        '<div class="d-flex justify-content-between align-items-center gap-3" style="padding:16px 20px"><div><b>Kunjungan Studio</b><div class="small muted">' + esc(st.ALAMAT_STUDIO || '') + '</div></div>' +
        '<a class="icon-btn" style="background:var(--surface-2)" href="https://www.google.com/maps/dir/?api=1&destination=' + mapsQ + '" target="_blank" rel="noopener" aria-label="Petunjuk arah ke studio">' + ic('navigation') + '</a></div>' +
      '</div></div>' +
      '<div class="panel panel-pad"><h2 class="section-title" style="font-size:21px;margin-bottom:6px">Pertanyaan Umum (FAQ)</h2>' +
        faqs.map((f, i) => '<div class="faq-item' + (i === 0 ? ' open' : '') + '"><button type="button" class="faq-q" data-act="faq" aria-expanded="' + (i === 0) + '">' + esc(f[0]) + ic('chevron-down') + '</button><div class="faq-a">' + esc(f[1]) + '</div></div>').join('') +
      '</div>' +
    '</div>';
};

/* ================================================================ CEK STATUS PESANAN */
function openStatusCheck() {
  closeDrawer();
  const lo = S.lastOrder;
  Modal.open({
    title: 'Cek Status Pesanan',
    body: '<form id="stForm" novalidate><div class="fgroup"><label class="flabel" for="stId">ID Pesanan</label><input class="field mono" id="stId" value="' + attr(lo ? lo.id : '') + '" placeholder="DNCK-20261211-01" autocomplete="off"></div>' +
      '<div class="fgroup"><label class="flabel" for="stWa">4 digit terakhir nomor WhatsApp</label><input class="field" id="stWa" inputmode="numeric" maxlength="4" value="' + attr(lo ? String(lo.wa).slice(-4) : '') + '" placeholder="7890"></div>' +
      '<div id="stOut"></div></form>',
    footer: '<button type="button" class="button outline" data-modal-close>Tutup</button><button type="button" class="button primary" id="stBtn">Cek Status</button>',
    onOpen: (w) => {
      const run = async () => {
        const btn = $('#stBtn', w); busy(btn, true);
        try {
          const r = await api('getOrderStatus', $('#stId', w).value.trim(), $('#stWa', w).value.trim());
          const d = r.data;
          $('#stOut', w).innerHTML = '<div class="panel panel-pad" style="box-shadow:none"><dl class="sum-list">' +
            '<div class="kv"><dt>Status</dt><dd>' + statusPill(d.status) + '</dd></div><div class="kv"><dt>Status DP</dt><dd>' + statusPill(d.statusDp) + '</dd></div>' +
            '<div class="kv"><dt>Tanggal Acara</dt><dd>' + esc(fmtTgl(d.tglAcara, 'med')) + '</dd></div><div class="kv"><dt>Pemasangan</dt><dd>' + esc(fmtTgl(d.tglPasang, 'med')) + '</dd></div>' +
            (d.status === ST.MENUNGGU ? '<div class="kv"><dt>Batas hold</dt><dd>' + esc(fmtDT(d.batasHold)) + '</dd></div>' : '') + '</dl></div>';
          if (S.lastOrder && S.lastOrder.id === d.id) { S.lastOrder.statusCache = d.status; store.set('dnck_last_order', S.lastOrder); S.rendered.beranda = false; }
        } catch (e) { $('#stOut', w).innerHTML = '<div class="form-error">' + esc(e.message) + '</div>'; }
        busy(btn, false);
      };
      $('#stBtn', w).addEventListener('click', run);
      $('#stForm', w).addEventListener('submit', (e) => { e.preventDefault(); run(); });
    }
  });
}
async function refreshLastOrderStatus(btn) {
  const lo = S.lastOrder; if (!lo) return;
  busy(btn, true);
  try {
    const r = await api('getOrderStatus', lo.id, String(lo.wa).slice(-4));
    lo.statusCache = r.data.status; store.set('dnck_last_order', lo);
    $$('.js-lo-status').forEach((el) => { el.innerHTML = statusPill(r.data.status); });
    toast('Status: ' + r.data.status, 'info');
  } catch (e) { toast(e.message, 'error'); }
  busy(btn, false);
}

/* ============================================================================
   PEMESANAN — wizard 4 langkah (Tanggal • Model • Detail • Ringkasan)
   Draf otomatis tersimpan di localStorage; validasi inline per field.
   ========================================================================== */
const BK_FIELDS = ['requestId', 'tglAcara', 'opsiPasang', 'jenisModel', 'modelId', 'deskripsiCustom', 'jenisEvent', 'ukuran', 'bunga', 'warna', 'nama', 'wa', 'lokasi', 'jamPasang', 'catatanLokasi'];
const STEP_OF = { tglAcara: 1, opsiPasang: 1, modelId: 2, deskripsiCustom: 2 };
function bkDefault() {
  return { requestId: uid(), tglAcara: '', opsiPasang: '', jenisModel: 'Galeri', modelId: '', deskripsiCustom: '', refPhoto: '', refInfo: null,
    jenisEvent: '', ukuran: '', bunga: '', warna: '', nama: '', wa: '', lokasi: '', jamPasang: '', catatanLokasi: '', setuju: false };
}
function loadDraft() {
  const d = store.get('dnck_bk_draft', null);
  const bk = bkDefault();
  if (d && typeof d === 'object') BK_FIELDS.forEach((k) => { if (d[k] !== undefined) bk[k] = d[k]; });
  if (bk.tglAcara && bk.tglAcara <= todayYmd()) { bk.tglAcara = ''; bk.opsiPasang = ''; }
  if (S.ready && bk.modelId && !galById(bk.modelId)) bk.modelId = '';
  return bk;
}
function saveDraftNow() {
  if (!S.bk) return;
  const o = {}; BK_FIELDS.forEach((k) => { o[k] = S.bk[k]; });
  store.set('dnck_bk_draft', o);
}
const saveDraft = debounce(saveDraftNow, 400);
window.addEventListener('pagehide', saveDraftNow);
function setBk(k, v) { S.bk[k] = v; if (S.bkErr[k]) { delete S.bkErr[k]; clearFieldError(k); } saveDraft(); }

/* ---------------------------------------------------------------- validasi */
function validateStep(n) {
  const b = S.bk, e = {};
  if (n === 1) {
    if (!b.tglAcara) e.tglAcara = 'Pilih tanggal acara pada kalender.';
    else {
      const op = eventOptions(b.tglAcara).find((o) => o.opsi === b.opsiPasang);
      if (!op) e.opsiPasang = 'Pilih opsi pemasangan H-1 atau H-2.';
      else if (!op.ok) e.opsiPasang = 'Opsi ' + op.opsi + ' tidak tersedia (' + op.reason.toLowerCase() + ').';
    }
  }
  if (n === 2) {
    if (b.jenisModel === 'Galeri' && !b.modelId) e.modelId = 'Pilih model dari galeri, atau pilih Custom.';
    if (b.jenisModel === 'Custom' && b.deskripsiCustom.trim().length < 10) e.deskripsiCustom = 'Ceritakan konsep custom minimal 10 karakter.';
  }
  if (n === 3) {
    if (kategoriList().indexOf(b.jenisEvent) < 0) e.jenisEvent = 'Pilih jenis event.';
    if (UKURAN.indexOf(b.ukuran) < 0) e.ukuran = 'Pilih ukuran dekorasi.';
    if (BUNGA.indexOf(b.bunga) < 0) e.bunga = 'Pilih jenis bunga.';
    if (b.warna.trim().length < 2) e.warna = 'Isi warna bunga yang diinginkan.';
    if (b.nama.trim().length < 2) e.nama = 'Nama lengkap wajib diisi.';
    if (!/^62\d{8,13}$/.test(normWa(b.wa))) e.wa = 'Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890.';
    if (b.lokasi.trim().length < 5) e.lokasi = 'Alamat/lokasi acara wajib diisi.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.jamPasang)) e.jamPasang = 'Isi jam pemasangan.';
  }
  if (n === 4 && !b.setuju) e.setuju = 'Centang persetujuan untuk melanjutkan.';
  return e;
}
function errHtml(k) { return S.bkErr[k] ? '<div class="ferror" id="err-' + k + '">' + ic('triangle-alert') + '<span>' + esc(S.bkErr[k]) + '</span></div>' : ''; }
function clearFieldError(k) {
  const e = document.getElementById('err-' + k); if (e) e.remove();
  $$('[data-bk="' + k + '"]').forEach((el) => { el.classList.remove('is-invalid'); el.removeAttribute('aria-invalid'); });
}
function inv(k) { return S.bkErr[k] ? ' is-invalid" aria-invalid="true" aria-describedby="err-' + k : ''; }

/* ---------------------------------------------------------------- render */
RENDER.pesan = function () {
  if (pageGuard($('#pg-pesan'))) { renderBookingBar(); return; }
  if (!S.bk) S.bk = loadDraft();
  const n = S.bkStep;
  const steps = ['Tanggal', 'Model', 'Detail', 'Ringkasan'];
  const stepper = '<div class="panel stepper" role="list" aria-label="Langkah pemesanan">' + steps.map((s, i) => {
    const k = i + 1, st = k < n ? 'done' : (k === n ? 'current' : '');
    return '<button type="button" role="listitem" class="step ' + st + '" ' + (k < n ? 'data-act="bk-step" data-n="' + k + '"' : 'tabindex="-1"') + (k === n ? ' aria-current="step"' : '') + '>' +
      '<span class="dot">' + (k < n ? ic('check', 'sm') : '<span>' + k + '</span>') + '</span>' + s + '</button>';
  }).join('') + '</div>';
  let body = '';
  if (n === 1) body = bkStep1();
  if (n === 2) body = bkStep2();
  if (n === 3) body = bkStep3();
  if (n === 4) body = bkStep4();
  $('#pg-pesan').innerHTML = '<div class="booking-wrap">' + stepper + body + '</div>';
  renderBookingBar();
};
function renderBookingBar() {
  const n = S.bkStep, bar = $('#bookingBar');
  if (!S.ready) { bar.innerHTML = '<button type="button" class="button outline" data-go="beranda">Kembali</button><button type="button" class="button primary" disabled>Memuat…</button>'; return; }
  bar.innerHTML = '<button type="button" class="button outline" data-act="bk-back">' + (n === 1 ? 'Batal' : 'Kembali') + '</button>' +
    (n < 4 ? '<button type="button" class="button primary" data-act="bk-next">Lanjut ' + ic('arrow-right', 'sm') + '</button>'
           : '<button type="button" class="button primary" data-act="bk-submit" id="bkSubmit">' + ic('send', 'sm') + ' Kirim Pesanan</button>');
}

function bkStep1() {
  const b = S.bk;
  const opts = b.tglAcara ? eventOptions(b.tglAcara) : [];
  return '<div class="page-head"><h1>Pilih Tanggal Acara</h1><p>Pilih hari H acara Anda. Kami memasang dekorasi H-1 atau H-2 (maks. ' + kuota() + ' pemasangan/hari).</p></div>' +
    '<div class="cal-head" style="margin-bottom:12px"><h2 style="font-size:22px" class="js-bk-title">' + esc(monthLabel(S.bkMonth)) + '</h2>' + calNav('book', S.bkMonth) + '</div>' +
    '<div class="panel cal js-bk-grid">' + calendarGrid(S.bkMonth, b.tglAcara, 'book') + '</div>' + calLegend() + errHtml('tglAcara') +
    (b.tglAcara ? '<div class="panel panel-pad mt-2"><div class="flabel mb-1">Tanggal acara</div><div style="font:600 18px var(--sans);color:var(--primary-ink)">' + esc(fmtTgl(b.tglAcara)) + '</div>' +
      '<div class="flabel mt-3 mb-2" id="opsiLbl">Opsi tanggal pemasangan</div><div class="opt-cards" role="radiogroup" aria-labelledby="opsiLbl">' +
      opts.map((o) => '<button type="button" role="radio" class="opt-card' + (b.opsiPasang === o.opsi ? ' on' : '') + '" data-act="bk-set" data-f="opsiPasang" data-v="' + o.opsi + '" aria-checked="' + (b.opsiPasang === o.opsi) + '"' + (o.ok ? '' : ' disabled') + '>' +
        '<b>' + o.opsi + ' • ' + esc(fmtTgl(o.date, 'short')) + '</b><span>' + (o.ok ? 'Sisa ' + o.sisa + '/' + kuota() + ' slot' : esc(o.reason)) + '</span></button>').join('') +
      '</div>' + errHtml('opsiPasang') + '</div>' : '');
}

function bkStep2() {
  const b = S.bk, g = galById(b.modelId);
  const gal = b.jenisModel === 'Galeri', cus = !gal;
  return '<div class="page-head"><h1>Pilih Model Dekorasi</h1><p>Tentukan model dari galeri kami atau ajukan konsep khusus.</p></div>' +
    '<div class="choice' + (gal ? ' on' : '') + '">' +
      '<div class="d-flex justify-content-between align-items-start gap-2"><button type="button" class="choice-head" data-act="bk-mode" data-v="Galeri" role="radio" aria-checked="' + gal + '"><span class="radio-dot"></span><span><span class="choice-title">Pilih dari Galeri</span><br><span class="choice-sub">Model kurasi siap pasang</span></span></button>' +
      (g ? '<button type="button" class="link-btn" style="min-height:auto;padding:2px 0;font-size:13.5px;color:var(--gold-ink)" data-act="bk-pick-model">Ganti Model</button>' : '') + '</div>' +
      (gal ? '<div class="choice-body">' + (g
        ? '<div class="model-pick"><div class="thumb">' + imgTag(g.foto, g.judul, 200) + '</div><div><h4>' + esc(g.judul) + '</h4><div class="g-tags"><span class="tag">' + esc(ukuranLabel(g.ukuran)) + '</span><span class="tag sage">' + esc(BUNGA_SHORT[g.bunga] || g.bunga) + '</span></div></div></div>'
        : '<button type="button" class="button outline block" data-act="bk-pick-model">' + ic('images') + ' Buka Galeri Model</button>') + errHtml('modelId') + '</div>' : '') +
    '</div>' +
    '<div class="choice' + (cus ? ' on' : '') + '">' +
      '<button type="button" class="choice-head" data-act="bk-mode" data-v="Custom" role="radio" aria-checked="' + cus + '"><span class="radio-dot"></span><span><span class="choice-title">Custom Sesuai Permintaan</span><br><span class="choice-sub">Desain eksklusif sesuai tema acara</span></span></button>' +
      (cus ? '<div class="choice-body">' +
        '<div class="fgroup"><label class="flabel" for="bkDesc">Konsep dekorasi</label><textarea class="field' + inv('deskripsiCustom') + '" id="bkDesc" data-bk="deskripsiCustom" rows="4" placeholder="Ceritakan konsep, warna dominan, atau nuansa dekorasi yang Anda inginkan…">' + esc(b.deskripsiCustom) + '</textarea>' + errHtml('deskripsiCustom') + '</div>' +
        (b.refPhoto
          ? '<div class="upload-preview"><img src="' + attr(b.refPhoto) + '" alt="Foto referensi"><div class="flex-grow-1 small"><b>Foto referensi siap</b><div class="muted">' + (b.refInfo ? b.refInfo.width + '×' + b.refInfo.height + ' • ' + b.refInfo.kb + ' KB (terkompresi)' : '') + '</div></div><button type="button" class="icon-btn" data-act="bk-remove-photo" aria-label="Hapus foto referensi">' + ic('trash-2') + '</button></div>'
          : '<label class="upload-zone">' + ic('cloud-upload', 'lg') + '<span style="font-weight:500">Unggah foto referensi <span class="muted">(opsional)</span></span><span class="small muted">1 foto • dikompresi otomatis</span><input type="file" accept="image/*" data-act-change="bk-photo" aria-label="Unggah foto referensi"></label>') +
        '<p class="fhint mt-2">Harga custom ditentukan setelah diskusi dengan admin.</p>' +
      '</div>' : '') +
    '</div>';
}

function segHtml(field, opts) {
  const v = S.bk[field];
  return '<div class="seg' + (S.bkErr[field] ? ' is-invalid' : '') + '" role="radiogroup" aria-label="' + attr(field) + '">' + opts.map((o) => {
    const val = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[1] : o;
    return '<button type="button" role="radio" class="' + (v === val ? 'active' : '') + '" aria-checked="' + (v === val) + '" data-act="bk-set" data-f="' + field + '" data-v="' + attr(val) + '">' + esc(lab) + '</button>';
  }).join('') + '</div>';
}
function bkStep3() {
  const b = S.bk;
  const waLocal = onlyDigits(b.wa).replace(/^62/, '').replace(/^0/, '');
  return '<div class="page-head"><h1>Detail Acara</h1><p>Lengkapi informasi acara dan kontak Anda.</p></div>' +
    '<div class="panel panel-pad">' +
      '<div class="fgroup"><label class="flabel" for="bkEv">Jenis Event</label><select class="field' + inv('jenisEvent') + '" id="bkEv" data-bk="jenisEvent"><option value="">Pilih jenis event</option>' +
        kategoriList().map((c) => '<option' + (b.jenisEvent === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>' + errHtml('jenisEvent') + '</div>' +
      '<div class="fgroup"><span class="flabel">Ukuran Dekorasi</span>' + segHtml('ukuran', [['4-5 m', '4–5 m'], ['6 m', '6 m']]) + errHtml('ukuran') + '</div>' +
      '<div class="fgroup"><span class="flabel">Jenis Bunga</span>' + segHtml('bunga', [['Artificial/Plastik', 'Artificial'], ['Mix Bunga Segar', 'Mix Segar']]) + errHtml('bunga') + '</div>' +
      '<div class="fgroup"><label class="flabel" for="bkWarna">Warna Bunga</label><input class="field' + inv('warna') + '" id="bkWarna" data-bk="warna" value="' + attr(b.warna) + '" placeholder="Contoh: putih gading, sage green, champagne" maxlength="120">' + errHtml('warna') + '</div>' +
      '<div class="fgroup"><label class="flabel" for="bkNama">Nama Lengkap</label><input class="field' + inv('nama') + '" id="bkNama" data-bk="nama" value="' + attr(b.nama) + '" placeholder="Masukkan nama lengkap Anda" autocomplete="name" maxlength="80">' + errHtml('nama') + '</div>' +
      '<div class="fgroup"><label class="flabel" for="bkWa">Nomor WhatsApp</label><div class="field-prefix"><span class="pre">+62</span><input class="field' + inv('wa') + '" id="bkWa" data-bk="wa" value="' + attr(waLocal) + '" inputmode="tel" autocomplete="tel-national" placeholder="812 3456 7890" maxlength="16"></div>' + errHtml('wa') + '</div>' +
      '<div class="fgroup"><label class="flabel" for="bkLok">Alamat Acara</label><textarea class="field' + inv('lokasi') + '" id="bkLok" data-bk="lokasi" rows="2" placeholder="Nama gedung/hotel atau alamat lengkap lokasi pemasangan" maxlength="400">' + esc(b.lokasi) + '</textarea>' + errHtml('lokasi') + '</div>' +
      '<div class="fgroup"><label class="flabel" for="bkJam">Jam Pemasangan</label><input class="field' + inv('jamPasang') + '" id="bkJam" data-bk="jamPasang" type="time" value="' + attr(b.jamPasang) + '" step="900">' +
        '<span class="fhint">Jam mulai kru boleh memasang pada ' + (b.tglAcara && b.opsiPasang ? esc(fmtTgl(ymdAdd(b.tglAcara, b.opsiPasang === 'H-1' ? -1 : -2), 'day')) : 'hari pemasangan') + '.</span>' + errHtml('jamPasang') + '</div>' +
      '<div class="fgroup" style="margin-bottom:0"><label class="flabel" for="bkCat">Catatan Lokasi <span class="opt">(opsional)</span></label><textarea class="field" id="bkCat" data-bk="catatanLokasi" rows="2" placeholder="Akses mobil, lantai, kontak penanggung jawab lokasi, dsb." maxlength="800">' + esc(b.catatanLokasi) + '</textarea></div>' +
    '</div>';
}

function bkSummaryRows() {
  const b = S.bk, g = galById(b.modelId);
  const pasang = ymdAdd(b.tglAcara, b.opsiPasang === 'H-1' ? -1 : -2);
  return [
    ['Tanggal Acara', fmtTgl(b.tglAcara)], ['Pemasangan', fmtTgl(pasang) + ' (' + b.opsiPasang + ') • ' + b.jamPasang],
    ['Model', b.jenisModel === 'Galeri' ? (g ? g.judul : '-') : 'Custom sesuai permintaan'], ['Jenis Event', b.jenisEvent],
    ['Ukuran', ukuranLabel(b.ukuran)], ['Jenis Bunga', b.bunga], ['Warna Bunga', b.warna], ['Nama', b.nama],
    ['WhatsApp', fmtWa(normWa(b.wa))], ['Lokasi', b.lokasi]
  ].concat(b.catatanLokasi ? [['Catatan Lokasi', b.catatanLokasi]] : []).concat(b.jenisModel === 'Custom' ? [['Konsep Custom', b.deskripsiCustom]] : []);
}
function bkStep4() {
  const b = S.bk, g = galById(b.modelId);
  const dp = num(S.settings.NOMINAL_DP), hold = num(S.settings.DURASI_HOLD_JAM) || 24;
  const harga = b.jenisModel === 'Galeri' && g && g.harga ? num(g.harga) : 0;
  return '<div class="page-head"><h1>Ringkasan Pesanan</h1><p>Periksa kembali sebelum mengirim. Data dapat diubah dengan kembali ke langkah sebelumnya.</p></div>' +
    '<div class="panel panel-pad"><dl class="sum-list">' + bkSummaryRows().map((r) => '<div class="kv"><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>').join('') + '</dl></div>' +
    '<div class="panel panel-pad mt-3"><dl class="sum-list">' +
      '<div class="kv"><dt>Harga dekorasi</dt><dd>' + (harga ? 'Mulai ' + rp(harga) : 'Ditentukan setelah diskusi') + '</dd></div>' +
      '<div class="kv"><dt>DP untuk mengunci tanggal</dt><dd style="font-size:17px;color:var(--primary-ink)">' + rp(dp) + '</dd></div></dl>' +
      '<div class="banner gold mt-2">' + ic('timer') + '<span>Setelah dikirim, slot ditahan <b>' + hold + ' jam</b>. Transfer DP lalu kirim bukti via WhatsApp agar admin mengonfirmasi.</span></div>' +
    '</div>' +
    '<label class="check mt-3"><input type="checkbox" data-bk="setuju"' + (b.setuju ? ' checked' : '') + ' aria-describedby="err-setuju"><span>Saya memahami slot akan dilepas otomatis bila DP belum dikonfirmasi dalam ' + hold + ' jam.</span></label>' + errHtml('setuju');
}

/* ---------------------------------------------------------------- navigasi wizard */
function bkGoStep(n, opt) {
  opt = opt || {};
  S.bkStep = Math.max(1, Math.min(4, n));
  if (S.bkStep === 1 && S.bk && S.bk.tglAcara) S.bkMonth = monthKey(S.bk.tglAcara);
  RENDER.pesan(); S.rendered.pesan = true;
  if (!opt.fromRoute) setHash(S.bkStep > 1 ? 'pesan/' + S.bkStep : 'pesan', opt.replaceHash);
  window.scrollTo(0, 0);
  const h = $('#pg-pesan h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}
function bkNext() {
  const e = validateStep(S.bkStep);
  if (Object.keys(e).length) { S.bkErr = Object.assign({}, S.bkErr, e); RENDER.pesan(); focusFirstError(); return; }
  bkGoStep(S.bkStep + 1);
}
function bkBack() { if (S.bkStep > 1) bkGoStep(S.bkStep - 1, { replaceHash: true }); else goBack(); }
function focusFirstError() {
  const el = $('#pg-pesan .is-invalid') || $('#pg-pesan .ferror');
  if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (el.focus) el.focus({ preventScroll: true }); }
}
function bkPickDate(d) {
  if (d <= todayYmd() || bestSisa(d) <= 0) { toast('Tanggal ' + fmtTgl(d, 'med') + ' tidak tersedia. Pilih tanggal lain.', 'info'); return; }
  S.bk.tglAcara = d;
  const opts = eventOptions(d);
  const cur = opts.find((o) => o.opsi === S.bk.opsiPasang && o.ok);
  S.bk.opsiPasang = cur ? cur.opsi : (opts.find((o) => o.ok) || {}).opsi || '';
  delete S.bkErr.tglAcara; delete S.bkErr.opsiPasang;
  saveDraft();
  const y = window.scrollY; RENDER.pesan(); window.scrollTo(0, y);
}
function startOrderWithModel(id) {
  const g = galById(id); if (!g) return;
  Modal.close(true);
  if (!S.bk) S.bk = loadDraft();
  S.bk.jenisModel = 'Galeri'; S.bk.modelId = id;
  S.bk.ukuran = g.ukuran; S.bk.bunga = g.bunga;
  if (kategoriList().indexOf(g.kategori) >= 0) S.bk.jenisEvent = g.kategori;
  delete S.bkErr.modelId; saveDraft();
  S.bkStep = S.bk.tglAcara ? 2 : 1;
  if (S.bk.tglAcara) S.bkMonth = monthKey(S.bk.tglAcara);
  go('pesan', { rerender: true });
  toast('Model dipilih: ' + g.judul, 'success', { duration: 2200 });
}
function openModelPicker() {
  const render = () => {
    const list = S.gallery.filter((g) => S.pickerCat === 'Semua' || g.kategori === S.pickerCat);
    return '<div class="chips mb-3">' + ['Semua'].concat(kategoriList()).map((c) => '<button type="button" class="chip sm' + (S.pickerCat === c ? ' active' : '') + '" data-picker-cat="' + attr(c) + '">' + esc(c) + '</button>').join('') + '</div>' +
      '<div class="g-grid">' + (list.length ? list.map((g) => '<button type="button" class="g-card" style="text-align:left;padding:0;cursor:pointer" data-pick="' + attr(g.id) + '">' +
        '<div class="g-media" style="cursor:pointer">' + imgTag(g.foto, g.judul, 400) + '</div><div class="g-body"><span class="g-title" style="font-size:14px">' + esc(g.judul) + '</span>' +
        '<div class="g-tags"><span class="tag">' + esc(ukuranLabel(g.ukuran)) + '</span><span class="tag sage">' + esc(BUNGA_SHORT[g.bunga]) + '</span></div></div></button>').join('') : '<div class="empty" style="grid-column:1/-1">Belum ada model di kategori ini.</div>') + '</div>';
  };
  Modal.open({
    title: 'Pilih Model dari Galeri', size: 'xl', body: '<div id="pickerBody">' + render() + '</div>',
    onOpen: (w) => {
      w.addEventListener('click', (e) => {
        const c = e.target.closest('[data-picker-cat]');
        if (c) { S.pickerCat = c.dataset.pickerCat; $('#pickerBody', w).innerHTML = render(); return; }
        const p = e.target.closest('[data-pick]');
        if (p) {
          const g = galById(p.dataset.pick);
          S.bk.modelId = g.id; S.bk.ukuran = g.ukuran; S.bk.bunga = g.bunga;
          if (kategoriList().indexOf(g.kategori) >= 0 && !S.bk.jenisEvent) S.bk.jenisEvent = g.kategori;
          delete S.bkErr.modelId; saveDraft();
          Modal.close(); RENDER.pesan();
        }
      });
    }
  });
}
async function onRefPhoto(input) {
  const f = input.files && input.files[0]; if (!f) return;
  try {
    const r = await compressImage(f, 1280, 600000);
    S.bk.refPhoto = r.dataUrl; S.bk.refInfo = r;
    RENDER.pesan();
  } catch (e) { toast(e.message, 'error'); }
}

/* ---------------------------------------------------------------- kirim */
async function bkSubmit(btn) {
  for (let n = 1; n <= 4; n++) {
    const e = validateStep(n);
    if (Object.keys(e).length) { S.bkErr = e; if (n !== S.bkStep) bkGoStep(n); else RENDER.pesan(); focusFirstError(); return; }
  }
  busy(btn, true);
  const b = S.bk;
  const payload = {};
  BK_FIELDS.forEach((k) => { payload[k] = b[k]; });
  payload.wa = normWa(b.wa);
  if (b.jenisModel === 'Custom') { payload.refPhoto = b.refPhoto || ''; payload.modelId = ''; } else payload.deskripsiCustom = '';
  try {
    const r = await api('createOrder', payload);
    const d = r.data, g = galById(d.order.modelId);
    S.lastOrder = Object.assign({}, d.order, { bank: d.bank, waAdmin: d.waAdmin, foto: g ? g.foto : '' });
    store.set('dnck_last_order', S.lastOrder);
    applyAvail(d.availability);
    S.bk = bkDefault(); S.bkStep = 1; S.bkErr = {};
    store.del('dnck_bk_draft');
    S.rendered.pesan = false; S.rendered.beranda = false;
    go('sukses', { rerender: true, noHistory: true });
  } catch (e) {
    busy(btn, false);
    if (e.code === 'PENUH') {
      ensureFreshAvail(); S.availAt = 0; api('getAvailability').then((r) => { applyAvail(r.data); }).catch(() => {});
      S.bk.opsiPasang = ''; S.bkErr = { opsiPasang: e.message + ' Silakan pilih opsi/tanggal lain.' };
      bkGoStep(1); toast(e.message, 'error');
      return;
    }
    if (e.fields) {
      S.bkErr = e.fields;
      const first = Object.keys(e.fields)[0];
      bkGoStep(STEP_OF[first] || 3); focusFirstError();
    }
    toast(e.message, 'error');
    return;
  }
}

/* ================================================================ SUKSES */
RENDER.sukses = function () {
  const o = S.lastOrder, el = $('#pg-sukses');
  if (!o) { el.innerHTML = '<div class="empty">' + ic('scroll-text') + '<h3>Belum ada pesanan</h3><button type="button" class="button primary mt-3" data-go="pesan">Pesan Sekarang</button></div>'; return; }
  const bank = o.bank || { NAMA_BANK: S.settings.NAMA_BANK, NO_REKENING: S.settings.NO_REKENING, ATAS_NAMA: S.settings.ATAS_NAMA };
  const noRek = String(bank.NO_REKENING || '');
  const waText = 'Halo Admin DNCK DECORATION, saya ingin mengirim bukti transfer DP.\n\nID Pesanan: ' + o.id + '\nNama: ' + o.nama + '\nTanggal Acara: ' + fmtTgl(o.tglAcara) +
    '\nModel: ' + o.modelNama + '\nNominal DP: ' + rp(o.dp) + '\n\n(Foto bukti transfer terlampir)';
  const status = o.statusCache || o.status;
  el.innerHTML = '<div class="narrow-wrap" style="text-align:center">' +
    '<div class="success-ic">' + ic('check') + '</div>' +
    '<h1 style="font-size:34px">Pesanan Diterima</h1><div class="mt-2 js-lo-status">' + statusPill(status, 'plain') + '</div>' +
    '<div class="panel panel-pad mt-4" style="text-align:left"><dl class="sum-list">' +
      '<div class="kv"><dt>ID Pesanan</dt><dd class="mono" style="font-weight:700">' + esc(o.id) + '</dd></div>' +
      '<div class="kv"><dt>Tanggal Acara</dt><dd>' + esc(fmtTgl(o.tglAcara, 'full')) + '</dd></div>' +
      '<div class="kv"><dt>Tanggal Pemasangan</dt><dd>' + esc(fmtTgl(o.tglPasang, 'full')) + '</dd></div>' +
      '<div class="kv"><dt>Model</dt><dd>' + esc(o.modelNama) + '</dd></div>' +
      '<div class="kv"><dt>Ukuran</dt><dd>' + esc(ukuranLabel(o.ukuran)) + '</dd></div>' +
      '<div class="kv"><dt>Jenis Bunga</dt><dd>' + esc(o.bunga) + '</dd></div>' +
    '</dl></div>' +
    (status === ST.MENUNGGU ? '<div class="banner gold mt-3" style="text-align:left">' + ic('clock') + '<span>Slot ditahan hingga <b>' + esc(fmtDT(o.batasHold)) + '</b></span></div>' : '') +
    '<div class="bank-card" style="text-align:left">' +
      '<div class="d-flex justify-content-between align-items-center"><span class="lbl">Transfer Bank</span><b style="font-size:20px;letter-spacing:.04em">' + esc(bank.NAMA_BANK || '') + '</b></div>' +
      '<div class="d-flex justify-content-between align-items-center gap-2 mt-3"><span class="bank-no">' + esc(noRek.replace(/(\d{4})(?=\d)/g, '$1 ')) + '</span>' +
        '<button type="button" class="button copy sm" data-act="copy" data-text="' + attr(noRek) + '">' + ic('copy', 'sm') + ' Salin</button></div>' +
      '<hr><div class="d-flex justify-content-between align-items-end gap-2 flex-wrap"><div><div class="lbl" style="text-transform:none;letter-spacing:0">Atas Nama</div><b style="font-size:16px">' + esc(bank.ATAS_NAMA || '') + '</b></div>' +
        '<div style="text-align:right"><div class="lbl" style="text-transform:none;letter-spacing:0">Nominal DP</div><div class="bank-dp">' + rp(o.dp) + '</div></div></div>' +
    '</div>' +
    '<a class="button primary block lg" href="' + attr(waLink(o.waAdmin || waAdmin(), waText)) + '" target="_blank" rel="noopener">' + ic('message-square-text') + ' Kirim Bukti via WhatsApp</a>' +
    '<div class="d-flex justify-content-center gap-2 mt-2 flex-wrap"><button type="button" class="link-btn" data-go="beranda">Kembali ke Beranda</button><button type="button" class="link-btn" data-act="lo-refresh">Cek status terbaru</button></div>' +
  '</div>';
};

/* ============================================================================
   PANEL ADMIN — sesi, data komposit, indeks, perhitungan laba, optimistic UI
   ========================================================================== */
const A = {
  token: sstore.get('dnck_admin_token', null),
  user: sstore.get('dnck_admin_user', ''),
  data: null, idx: null,
  view: sstore.get('dnck_admin_view', 'dashboard'), params: {},
  of: { q: '', status: 'Semua', model: 'Semua', from: '', to: '', page: 1, per: 10 },
  rf: { mode: 'bulan', bulan: monthKey(todayYmd()), from: '', to: '', jenis: 'Semua', ukuran: 'Semua', open: {} },
  gv: { view: 'grid', kategori: 'Semua', ukuran: 'Semua', bunga: 'Semua', q: '' },
  kf: { bulan: monthKey(todayYmd()) },
  calMonth: monthKey(todayYmd()), calSel: todayYmd(),
  setTab: 'rekening', sd: null,
  dd: null, cd: null, cdDirty: false,
  charts: {}, timers: [],
  chart: true
};

/* ---------------------------------------------------------------- server khusus admin */
function aapi(fn) {
  const args = Array.prototype.slice.call(arguments, 1);
  return api.apply(null, [fn, A.token].concat(args)).catch((e) => { if (e.code === 'AUTH') sessionExpired(e.message); throw e; });
}
function sessionExpired(msg) {
  A.token = null; sstore.del('dnck_admin_token'); sstore.del('dnck_admin_snap');
  showLogin(msg || 'Sesi berakhir. Silakan masuk kembali.');
}

/* ---------------------------------------------------------------- indeks & perhitungan */
function rebuildIdx() {
  const d = A.data, idx = { order: {}, cost: {}, fees: {}, crew: {}, gal: {} };
  d.orders.forEach((o) => { idx.order[o.id] = o; });
  d.costs.forEach((c) => { idx.cost[c.orderId] = c; });
  d.fees.forEach((f) => { (idx.fees[f.orderId] = idx.fees[f.orderId] || []).push(f); });
  d.crew.forEach((c) => { idx.crew[c.id] = c; });
  d.gallery.forEach((g) => { idx.gal[g.id] = g; });
  A.idx = idx;
}
function saveSnap() { if (A.data) sstore.set('dnck_admin_snap', A.data); }
function aset() { return (A.data && A.data.settings) || {}; }
function akuota() { return num(aset().KUOTA_HARIAN) || 3; }
function isRevenue(o) { return o.status === ST.KONFIRMASI || o.status === ST.SELESAI; }
/** Rumus PRD 4.7 (mode kasbon 'tambah'); mode 'potong' = kasbon memotong fee. */
function fin(o) {
  const c = A.idx.cost[o.id] || {}, fs = A.idx.fees[o.id] || [];
  const fee = fs.reduce((s, f) => s + num(f.fee), 0), kasbon = fs.reduce((s, f) => s + num(f.kasbon), 0);
  const bunga = num(c.bunga), bensin = num(c.bensin), lain = num(c.lain), ops = bunga + bensin + lain;
  const total = fee + ops + (aset().MODE_KASBON === 'potong' ? 0 : kasbon);
  const omzet = num(o.harga);
  return { omzet, fee, kasbon, bunga, bensin, lain, ops, total, laba: omzet - total, hasCost: !!A.idx.cost[o.id] || fs.length > 0, crewCount: fs.length };
}
function used(date, excludeId) {
  const now = Date.now();
  return A.data.orders.filter((o) => o.id !== excludeId && o.tglPasang === date && isActiveOrder(o, now)).length;
}
function opsiOf(o) { return ymdAdd(o.tglAcara, -2) === o.tglPasang ? 'H-2' : 'H-1'; }
function monthOrders(mk, revenueOnly) { return A.data.orders.filter((o) => monthKey(o.tglAcara) === mk && (revenueOnly ? isRevenue(o) : effStatus(o) !== ST.BATAL)); }
function sumFin(list) {
  return list.reduce((t, o) => { const f = fin(o); Object.keys(f).forEach((k) => { if (typeof f[k] === 'number') t[k] = (t[k] || 0) + f[k]; }); return t; }, { omzet: 0, fee: 0, kasbon: 0, ops: 0, total: 0, laba: 0, bunga: 0, bensin: 0, lain: 0 });
}
function pct(a, b) { if (!b) return null; return Math.round(((a - b) / Math.abs(b)) * 1000) / 10; }

function durText(ms) { const m = Math.max(1, Math.round(ms / 6e4)), h = Math.floor(m / 60); return h ? h + ' jam ' + (m % 60) + ' menit' : m + ' menit'; }
/** Pengingat (dashboard & lonceng). */
function reminders() {
  const now = Date.now(), today = todayYmd(), out = [];
  A.data.orders.forEach((o) => {
    if (o.status === ST.MENUNGGU && isActiveOrder(o, now)) {
      const left = Date.parse(o.batasHold) - now;
      if (left < 6 * 36e5) out.push({ dot: 'rose', id: o.id, t: 'Hold hampir habis: ' + o.nama, s: 'Batas DP berakhir dalam ' + durText(left) + ' • ' + o.id, w: 0 + left / 1e9 });
    }
    if (o.status === ST.KONFIRMASI) {
      const dd = ymdDiff(o.tglPasang, today);
      if (dd >= 0 && dd <= 1) out.push({ dot: 'gold', id: o.id, t: (dd === 0 ? 'Pemasangan hari ini: ' : 'Pemasangan besok: ') + o.nama, s: 'Mulai ' + o.jamPasang + ' WIB • ' + o.lokasi, w: 1 + dd });
      if (dd >= 0 && dd <= 2 && o.bunga === 'Mix Bunga Segar') out.push({ dot: 'sage', id: o.id, t: 'Persiapan bunga segar: ' + o.nama, s: o.warna + ' • ' + ukuranLabel(o.ukuran) + ' (pasang ' + fmtTgl(o.tglPasang, 'short') + ')', w: 2 + dd });
      if (o.tglAcara < today && o.statusLunas !== 'Lunas') out.push({ dot: 'danger', id: o.id, t: 'Pelunasan belum tercatat: ' + o.nama, s: 'Acara ' + fmtTgl(o.tglAcara, 'med') + ' • sisa ' + rp(o.pelunasan), w: 4 });
    }
    if ((o.status === ST.SELESAI || (o.status === ST.KONFIRMASI && o.tglAcara < today)) && !fin(o).hasCost && o.tglAcara >= ymdAdd(today, -60)) {
      out.push({ dot: 'gold', id: o.id, cost: true, t: 'Biaya pemasangan belum diisi: ' + o.nama, s: 'Acara ' + fmtTgl(o.tglAcara, 'med') + ' • laba belum akurat', w: 5 });
    }
  });
  return out.sort((a, b) => a.w - b.w);
}

/* ---------------------------------------------------------------- masuk/keluar mode admin */
/** Masuk mode admin. route = { view, params, fromRoute } (dari hash #admin/...). */
function enterAdmin(route) {
  route = route || {};
  closeDrawer();
  document.body.classList.add('admin-mode');
  $('#clientApp').hidden = true; $('#adminApp').hidden = false;
  prefetch(CDN.chart);
  const view = route.view || A.view || 'dashboard';
  const params = route.view ? (route.params || {}) : (A.params || {});
  A.pending = { view, params };
  if (A.token) {
    const snap = sstore.get('dnck_admin_snap', null);
    if (snap) { A.data = snap; rebuildIdx(); showShell(); ago(view, params, { replaceHash: !!route.fromRoute, fromRoute: !!route.fromRoute }); refreshAdmin(true); }
    else { showShell(true); refreshAdmin(false); }
  } else {
    if (!route.fromRoute) setHash('admin');
    showLogin();
  }
}
function exitAdmin(opt) {
  opt = opt || {};
  document.body.classList.remove('admin-mode');
  $('#adminApp').hidden = true; $('#clientApp').hidden = false;
  clearTimers();
  document.title = 'DNCK DECORATION — Dekorasi Acara Butik';
  go(opt.page || S.page || 'beranda', { noHistory: true, fromRoute: !!opt.fromRoute });
  refreshPublic();
}
function showLogin(msg) {
  $('#adminShell').hidden = true; $('#adminLogin').hidden = false;
  const er = $('#loginError');
  er.hidden = !msg; er.textContent = msg || '';
  setTimeout(() => { const u = $('#lgUser'); if (u) { if (!u.value) u.value = A.user || ''; (u.value ? $('#lgPass') : u).focus(); } }, 60);
}
function showShell(loading) {
  $('#adminLogin').hidden = true; $('#adminShell').hidden = false;
  $('.js-user-name').textContent = A.user || 'Admin';
  $('.js-avatar').textContent = (A.user || 'A').trim().charAt(0).toUpperCase();
  if (loading) $('#adminView').innerHTML = '<div class="a-head"><div><div class="skel" style="width:260px;height:38px"></div><div class="skel mt-2" style="width:380px;height:18px"></div></div></div>' +
    '<div class="kpis">' + '<div class="kpi"><div class="skel" style="height:88px"></div></div>'.repeat(4) + '</div><div class="panel panel-pad"><div class="skel" style="height:280px"></div></div>';
  updateBadges();
}
async function doLogin(e) {
  e.preventDefault();
  const user = $('#lgUser').value.trim(), pass = $('#lgPass').value;
  const er = $('#loginError');
  if (!user || !pass) { er.hidden = false; er.textContent = 'Isi email/nama pengguna dan kata sandi.'; return; }
  const btn = $('#loginBtn'); busy(btn, true); er.hidden = true;
  try {
    const r = await api('adminLogin', user, pass);
    A.token = r.data.token; A.user = r.data.user;
    sstore.set('dnck_admin_token', A.token); sstore.set('dnck_admin_user', A.user);
    A.data = r.data.data; rebuildIdx(); saveSnap();
    $('#lgPass').value = '';
    showShell(); ago((A.pending && A.pending.view) || 'dashboard', (A.pending && A.pending.params) || {}, { replaceHash: true });
    toast(r.message || 'Berhasil masuk.');
  } catch (err) { er.hidden = false; er.textContent = err.message; }
  busy(btn, false);
}
async function doLogout() {
  const t = A.token;
  A.token = null; A.data = null; sstore.del('dnck_admin_token'); sstore.del('dnck_admin_snap'); clearTimers();
  showLogin(); toast('Anda telah keluar.', 'info');
  if (t) api('adminLogout', t).catch(() => {});
}
async function refreshAdmin(silent) {
  try {
    const r = await aapi('adminBootstrap');
    A.data = r.data; rebuildIdx(); saveSnap();
    if ($('#adminShell').hidden) return;
    if (A.cdDirty && A.view === 'biaya') { updateBadges(); return; }
    if (!$('#adminView .a-head h1')) { ago((A.pending && A.pending.view) || A.view || 'dashboard', (A.pending && A.pending.params) || A.params, { replaceHash: true }); return; }
    ago(A.view, A.params, { keepScroll: true, quiet: true });
    if (!silent) toast('Data diperbarui.', 'info', { duration: 1500 });
  } catch (e) { if (e.code !== 'AUTH' && !silent) toast(e.message, 'error'); }
}

/* ---------------------------------------------------------------- router admin */
const AV = {};
function adminHash(view, params) { return 'admin/' + view + (params && params.id ? '/' + encodeURIComponent(params.id) : ''); }
const AV_TITLE = { dashboard: 'Dashboard', orders: 'Pesanan', order: 'Detail Pesanan', biaya: 'Biaya Pemasangan', kalender: 'Kalender', galeri: 'Galeri', kru: 'Kru', laporan: 'Laporan Keuangan', pengaturan: 'Pengaturan' };
function clearTimers() { A.timers.forEach(clearInterval); A.timers = []; Object.keys(A.charts).forEach((k) => { try { A.charts[k].destroy(); } catch (e) { /* abaikan */ } }); A.charts = {}; }
async function ago(view, params, opt) {
  opt = opt || {};
  if (!A.data) return;
  if (A.view === 'biaya' && A.cdDirty && view !== 'biaya' && !opt.force) {
    const ok = await confirmBox({ title: 'Perubahan belum disimpan', message: 'Tinggalkan formulir biaya tanpa menyimpan?', ok: 'Tinggalkan', danger: true });
    if (!ok) { if (opt.fromRoute) setHash(adminHash(A.view, A.params), true); return; }
    A.cdDirty = false;
  }
  if (!AV[view]) view = 'dashboard';
  const changed = view !== A.view || JSON.stringify(params || {}) !== JSON.stringify(A.params || {});
  if (changed) { A.dd = null; if (view !== 'biaya') A.cd = null; }
  A.view = view; A.params = params || {};
  sstore.set('dnck_admin_view', view);
  if (!opt.fromRoute || opt.replaceHash) setHash(adminHash(view, A.params), !!opt.replaceHash || (!changed && location.hash.indexOf('#admin') === 0));
  clearTimers();
  $('#adminShell').classList.remove('side-open');
  $$('#aNav [data-ago]').forEach((b) => { const on = b.dataset.ago === view || (view === 'order' && b.dataset.ago === 'orders') || (view === 'biaya' && b.dataset.ago === 'laporan'); b.classList.toggle('active', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const y = window.scrollY;
  const v = $('#adminView');
  v.innerHTML = AV[view](A.params) || '';
  if (AV[view].after) AV[view].after(A.params);
  updateBadges();
  document.title = AV_TITLE[view] + ' — DNCK Admin';
  window.scrollTo(0, opt.keepScroll ? y : 0);
  if (!opt.quiet && !opt.keepScroll) v.focus({ preventScroll: true });
}
function rerenderView() { ago(A.view, A.params, { keepScroll: true, quiet: true, force: true }); }

function updateBadges() {
  if (!A.data) return;
  const now = Date.now();
  const pending = A.data.orders.filter((o) => o.status === ST.MENUNGGU && isActiveOrder(o, now)).length;
  $$('.js-badge-orders').forEach((b) => { b.hidden = !pending; b.textContent = pending; });
  const rem = reminders().length;
  $$('.js-bell-dot').forEach((d) => { d.hidden = !rem; });
}

/** Optimistic update: ubah lokal → render → sinkron server → rollback bila gagal. */
async function optimistic(o) {
  const undo = o.apply();
  rebuildIdx(); saveSnap(); if (o.render !== false) rerenderView(); else updateBadges();
  try {
    const r = await o.call();
    if (o.ok) o.ok(r);
    rebuildIdx(); saveSnap(); if (o.renderAfter !== false && o.render !== false) rerenderView(); else updateBadges();
    if (o.msg !== false) toast((r && r.data && r.data.warning) || o.msg || r.message || 'Tersimpan.', r && r.data && r.data.warning ? 'info' : 'success');
    return r;
  } catch (e) {
    if (undo) undo();
    rebuildIdx(); saveSnap(); rerenderView();
    if (e.code !== 'AUTH') toast(e.message, 'error');
    return null;
  }
}
function replaceOrder(o) { const i = A.data.orders.findIndex((x) => x.id === o.id); if (i >= 0) A.data.orders[i] = o; else A.data.orders.push(o); }
function cloneOrder(id) { return JSON.parse(JSON.stringify(A.idx.order[id])); }

/* ---------------------------------------------------------------- pencarian global & lonceng */
function runSearch(q) {
  const box = $('#aSearchResults');
  q = q.trim().toLowerCase();
  if (!q || !A.data) { box.hidden = true; return; }
  const os = A.data.orders.filter((o) => (o.id + ' ' + o.nama + ' ' + o.wa + ' ' + o.lokasi).toLowerCase().includes(q)).sort((a, b) => (b.tglPesan > a.tglPesan ? 1 : -1)).slice(0, 6);
  const cs = A.data.crew.filter((c) => (c.nama + ' ' + c.peran).toLowerCase().includes(q)).slice(0, 3);
  const gs = A.data.gallery.filter((g) => (g.judul + ' ' + g.kategori + ' ' + g.ukuran + ' ' + g.bunga).toLowerCase().includes(q)).slice(0, 3);
  let h = '';
  os.forEach((o) => { h += '<button type="button" class="res-item" data-act="o-open" data-id="' + attr(o.id) + '">' + ic('scroll-text') + '<span><b>' + esc(o.nama) + '</b> <span class="mono small">' + esc(o.id) + '</span><small>' + esc(fmtTgl(o.tglAcara, 'med')) + ' • ' + esc(effStatus(o)) + '</small></span></button>'; });
  cs.forEach((c) => { h += '<button type="button" class="res-item" data-act="kru-hist" data-id="' + attr(c.id) + '">' + ic('users') + '<span><b>' + esc(c.nama) + '</b><small>Kru • ' + esc(c.peran || '') + '</small></span></button>'; });
  gs.forEach((g) => { h += '<button type="button" class="res-item" data-act="ag-edit" data-id="' + attr(g.id) + '">' + ic('images') + '<span><b>' + esc(g.judul) + '</b><small>Galeri • ' + esc(g.kategori) + '</small></span></button>'; });
  if (!h) h = '<div class="res-item" style="cursor:default">Tidak ada hasil untuk “' + esc(q) + '”.</div>';
  else h += '<button type="button" class="res-item" data-act="search-all" style="justify-content:center;color:var(--primary-ink);font-weight:600">Lihat semua pesanan cocok</button>';
  box.innerHTML = h; box.hidden = false;
}
function toggleBell() {
  const m = $('#aBellMenu');
  if (!m.hidden) { m.hidden = true; return; }
  const list = reminders();
  m.innerHTML = '<div class="panel-head" style="padding:14px 16px"><b>Pengingat</b><span class="small muted">' + list.length + ' item</span></div>' +
    (list.length ? '<div style="padding:0 16px">' + list.slice(0, 12).map(remHtml).join('') + '</div>' : '<div class="empty" style="padding:28px">' + ic('circle-check') + 'Semua beres. Tidak ada pengingat.</div>');
  m.hidden = false;
}
function remHtml(r) {
  return '<button type="button" class="rem" data-act="' + (r.cost ? 'o-costs' : 'o-open') + '" data-id="' + attr(r.id) + '"><span class="rem-dot ' + r.dot + '"></span><span><div class="rem-t">' + esc(r.t) + '</div><div class="rem-s">' + esc(r.s) + '</div></span></button>';
}

/* ============================================================================
   PANEL ADMIN — tampilan (semua dihitung di klien = filter & laporan instan)
   ========================================================================== */
function kpi(label, icon, val, sub, cls, subCls) {
  return `<div class="kpi ${cls || ''}"><div class="kpi-top"><span>${esc(label)}</span>${ic(icon)}</div><div class="kpi-val num">${val}</div><div class="kpi-sub ${subCls || ''}">${sub || ''}</div></div>`;
}
function trend(p, label) {
  if (p === null || p === undefined) return `<span>${esc(label || 'Belum ada pembanding')}</span>`;
  return `${ic(p >= 0 ? 'trending-up' : 'trending-down', 'sm')}<span>${p >= 0 ? '+' : ''}${String(p).replace('.', ',')}% dari bulan lalu</span>`;
}
function payPill(o) {
  if (o.statusLunas === 'Lunas') return '<span class="status ok">Lunas</span>';
  if (o.statusDp === 'Diterima') return '<span class="status wait">DP</span>';
  if (o.statusDp === 'Menunggu Verifikasi') return '<span class="status wait">Verifikasi DP</span>';
  return '<span class="status warn">Belum Bayar</span>';
}
function modelPill(o) { return o.jenisModel === 'Custom' ? '<span class="status warn plain">Custom</span>' : '<span class="status ok plain">Galeri</span>'; }
function headHtml(title, sub, actions, crumb) {
  return `<div class="a-head"><div>${crumb || ''}<h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${actions ? `<div class="a-head-actions">${actions}</div>` : ''}</div>`;
}
function revenueSeries(endMk, n, filt) {
  const keys = [], labels = [], omzet = [], laba = [];
  for (let i = n - 1; i >= 0; i--) {
    const mk = monthAdd(endMk, -i);
    const list = A.data.orders.filter((o) => isRevenue(o) && monthKey(o.tglAcara) === mk && (!filt || filt(o)));
    const f = sumFin(list);
    keys.push(mk); labels.push(monthLabel(mk, true).replace(/ \d+$/, '')); omzet.push(f.omzet); laba.push(f.laba);
  }
  return { keys, labels, omzet, laba };
}
function chartPanel(id, title, sub, series) {
  return `<div class="panel panel-pad"><div class="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-2">
      <div><div class="panel-title" style="padding:0">${esc(title)}</div><div class="small muted">${esc(sub)}</div></div>
      <div class="chart-legend"><span><i style="background:var(--chart-1)"></i>Omzet</span><span><i style="background:var(--chart-2)"></i>Laba Bersih</span></div></div>
    <div class="chart-box"><canvas id="${id}" role="img" aria-label="${attr(title)}"></canvas></div>
    <div class="chart-foot">${series.keys.map((k, i) => `<div><b>${esc(monthLabel(k, true))}</b>${esc(rpShort(series.omzet[i]).replace('Rp ', ''))} / ${esc(rpShort(series.laba[i]).replace('Rp ', ''))}</div>`).join('')}</div></div>`;
}
async function drawRevenueChart(id, s) {
  const cv = document.getElementById(id);
  if (!cv) return;
  try { await loadScript(CDN.chart); } catch (e) { cv.parentNode.innerHTML = '<div class="empty">' + ic('triangle-alert') + 'Grafik gagal dimuat (offline). Angka tetap tersedia di bawah.</div>'; return; }
  if (!document.body.contains(cv)) return;
  const css = getComputedStyle(document.documentElement);
  const c1 = css.getPropertyValue('--chart-1').trim(), c2 = css.getPropertyValue('--chart-2').trim();
  const tx = css.getPropertyValue('--text-2').trim(), bd = css.getPropertyValue('--border').trim();
  if (A.charts[id]) A.charts[id].destroy();
  const ds = (label, data, color) => ({ label, data, backgroundColor: color, hoverBackgroundColor: color, borderRadius: { topLeft: 4, topRight: 4 }, borderSkipped: 'bottom', barPercentage: 0.82, categoryPercentage: 0.56, maxBarThickness: 30, borderWidth: 0 });
  A.charts[id] = new Chart(cv, {
    type: 'bar',
    data: { labels: s.labels, datasets: [ds('Omzet', s.omzet, c1), ds('Laba Bersih', s.laba, c2)] },
    options: {
      responsive: true, maintainAspectRatio: false, animation: { duration: 350 },
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: { display: false }, tooltip: { backgroundColor: '#2B2B2B', padding: 12, cornerRadius: 10, callbacks: { label: (c) => ' ' + c.dataset.label + ': ' + rp(c.raw) } } },
      scales: {
        x: { grid: { display: false }, border: { color: bd }, ticks: { color: tx, font: { family: 'Inter', size: 12 } } },
        y: { beginAtZero: true, grid: { color: bd }, border: { display: false }, ticks: { color: tx, font: { family: 'Inter', size: 11 }, maxTicksLimit: 5, callback: (v) => rpShort(v).replace('Rp ', '') } }
      }
    }
  });
}
A.redrawCharts = function () { if (['dashboard', 'laporan'].indexOf(A.view) >= 0) rerenderView(); };

/* ================================================================ DASHBOARD */
function insights() {
  const today = todayYmd(), mk = monthKey(today), out = [];
  const fc = sumFin(monthOrders(mk, true)), fp = sumFin(monthOrders(monthAdd(mk, -1), true));
  const ch = pct(fc.omzet, fp.omzet);
  out.push(`Omzet bulan ${monthLabel(mk).split(' ')[0]} tercatat <b>${rp(fc.omzet)}</b>${ch === null ? '' : ` (${ch >= 0 ? 'naik' : 'turun'} ${Math.abs(ch).toString().replace('.', ',')}% dibanding bulan lalu)`}.`);
  const recent = A.data.orders.filter((o) => isRevenue(o) && o.tglAcara >= ymdAdd(today, -90) && o.tglAcara <= ymdAdd(today, 60));
  if (recent.length) {
    const cnt = {}; recent.forEach((o) => { cnt[o.jenisEvent] = (cnt[o.jenisEvent] || 0) + 1; });
    const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    out.push(`Kategori paling diminati 3 bulan terakhir: <b>${esc(top)}</b> (${Math.round(cnt[top] / recent.length * 100)}% dari ${recent.length} acara).`);
    const combo = {}; recent.forEach((o) => { const k = ukuranLabel(o.ukuran) + ' • ' + (BUNGA_SHORT[o.bunga] || o.bunga); combo[k] = (combo[k] || 0) + 1; });
    const tc = Object.keys(combo).sort((a, b) => combo[b] - combo[a])[0];
    out.push(`Kombinasi favorit klien: <b>${esc(tc)}</b> — pastikan stok bunga & rangka untuk ukuran ini aman.`);
  }
  let full = 0, freeSlots = 0;
  for (let i = 1; i <= 14; i++) { const u = used(ymdAdd(today, i)); if (u >= akuota()) full++; freeSlots += Math.max(0, akuota() - u); }
  out.push(full ? `<b>${full} tanggal</b> pemasangan dalam 14 hari ke depan sudah penuh. Arahkan klien baru ke opsi H-2 atau tanggal lain.` : `Kapasitas 14 hari ke depan masih <b>${freeSlots} slot</b> kosong — momen yang pas untuk promosi di Instagram/WhatsApp.`);
  const wc = A.data.orders.filter((o) => isRevenue(o) && fin(o).hasCost && o.tglAcara >= ymdAdd(today, -180));
  if (wc.length) {
    const f = sumFin(wc), margin = f.omzet ? Math.round(f.laba / f.omzet * 100) : 0;
    const worst = wc.slice().sort((a, b) => (fin(a).laba / (num(a.harga) || 1)) - (fin(b).laba / (num(b.harga) || 1)))[0];
    const wm = num(worst.harga) ? Math.round(fin(worst).laba / num(worst.harga) * 100) : 0;
    out.push(`Margin bersih rata-rata 6 bulan: <b>${margin}%</b>. Margin terendah: ${esc(worst.nama)} (${wm}%)${wm < 15 ? ' — tinjau biaya bunga/fee untuk paket serupa.' : '.'}`);
  }
  const created = A.data.orders.filter((o) => o.tglPesan && o.tglPesan.slice(0, 7) === mk);
  const expired = created.filter((o) => o.status === ST.BATAL && /Otomatis/.test(o.catatanAdmin || '')).length;
  if (created.length >= 3) out.push(`${expired ? `<b>${expired}</b> dari ${created.length}` : `0 dari ${created.length}`} pesanan baru bulan ini hangus karena DP tidak dikirim dalam batas hold.${expired ? ' Pertimbangkan follow-up WA sebelum hold habis.' : ''}`);
  return out;
}
AV.dashboard = function () {
  const today = todayYmd(), mk = monthKey(today), pmk = monthAdd(mk, -1);
  const cur = monthOrders(mk), prev = monthOrders(pmk);
  const fc = sumFin(monthOrders(mk, true)), fp = sumFin(monthOrders(pmk, true));
  const wd = (dow(today) + 6) % 7, ws = ymdAdd(today, -wd);
  let usedW = 0; for (let i = 0; i < 7; i++) usedW += used(ymdAdd(ws, i));
  const capW = akuota() * 7;
  const margin = fc.omzet ? Math.round(fc.laba / fc.omzet * 1000) / 10 : 0;
  const noCost = monthOrders(mk, true).filter((o) => o.tglAcara < today && !fin(o).hasCost).length;
  const up = A.data.orders.filter((o) => isActiveOrder(o) && o.tglAcara >= today).sort((a, b) => (a.tglPasang > b.tglPasang ? 1 : -1)).slice(0, 6);
  const rem = reminders();
  const series = revenueSeries(mk, 6);
  A._dashSeries = series;
  return headHtml('Dashboard', 'Ringkasan ' + monthLabel(mk) + ' • ' + fmtTgl(today)) +
    `<div class="kpis">
      ${kpi('Total Pesanan Bulan Ini', 'scroll-text', cur.length, trend(pct(cur.length, prev.length)), '', (pct(cur.length, prev.length) || 0) >= 0 ? 'up' : 'down')}
      ${kpi('Omzet Bulan Ini', 'banknote', rpShort(fc.omzet), trend(pct(fc.omzet, fp.omzet)), '', (pct(fc.omzet, fp.omzet) || 0) >= 0 ? 'up' : 'down')}
      ${kpi('Slot Terisi Minggu Ini', 'calendar-check', usedW + ' / ' + capW, Math.round(usedW / capW * 100) + '% kapasitas terisi (maks. ' + akuota() + '/hari)')}
      ${kpi('Laba Bersih', 'wallet', rpShort(fc.laba), ic('circle-check', 'sm') + ' Margin bersih ' + String(margin).replace('.', ',') + '%' + (noCost ? ' • ' + noCost + ' acara belum ada biaya' : ''), 'dark')}
    </div>
    <div class="grid-2">
      <div class="panel"><div class="panel-head"><div class="panel-title">Pesanan Mendatang</div><button type="button" class="button ghost sm admin" data-ago="orders">Lihat Semua</button></div>
        ${up.length ? `<div class="tbl-wrap"><table class="a-table upcoming stackable"><thead><tr><th>Klien</th><th>Acara</th><th>Pemasangan</th><th>Paket</th><th class="r">Status</th></tr></thead><tbody>
        ${up.map((o) => `<tr class="click" data-act="o-open" data-id="${attr(o.id)}"><td class="cell-cell-lead strong" data-label="Klien">${esc(o.nama)}</td><td data-label="Acara">${esc(o.jenisEvent)}</td><td data-label="Pemasangan">${esc(fmtTgl(o.tglPasang, 'med'))}<div class="sub">${opsiOf(o)} • ${esc(o.jamPasang)}</div></td><td data-label="Paket" style="white-space:nowrap">${esc(BUNGA_SHORT[o.bunga] || o.bunga)} ${esc(o.ukuran)}</td><td class="r" data-label="Status">${statusPill(effStatus(o))}</td></tr>`).join('')}
        </tbody></table></div>` : `<div class="empty">${ic('calendar')}<h3>Belum ada pesanan mendatang</h3></div>`}
      </div>
      <div class="panel panel-pad"><div class="d-flex justify-content-between align-items-center"><div class="panel-title">Pengingat</div><span class="small muted">${rem.length} pengingat</span></div>
        <div class="rem-list mt-1">${rem.length ? rem.slice(0, 6).map(remHtml).join('') : `<div class="empty" style="padding:24px 0">${ic('circle-check')}Tidak ada pengingat.</div>`}</div>
      </div>
    </div>
    <div class="grid-2">
      ${chartPanel('dashChart', 'Omzet vs Laba per Bulan', 'Perbandingan pendapatan kotor dan laba bersih 6 bulan terakhir', series)}
      <div class="panel insight"><div class="panel-title">${ic('sparkle')} Insight Otomatis</div><div class="small muted">Analisis cepat dari data pesanan & biaya Anda</div>
        <ul>${insights().map((t) => `<li>${ic('leaf', 'sm')}<span>${t}</span></li>`).join('')}</ul></div>
    </div>`;
};
AV.dashboard.after = function () { drawRevenueChart('dashChart', A._dashSeries); };

/* ================================================================ PESANAN */
function filteredOrders() {
  const f = A.of, q = f.q.trim().toLowerCase();
  return A.data.orders.filter((o) => {
    const st = effStatus(o);
    return (!q || (o.id + ' ' + o.nama + ' ' + o.wa + ' ' + o.lokasi).toLowerCase().includes(q)) && (f.status === 'Semua' || st === f.status) &&
      (f.model === 'Semua' || o.jenisModel === f.model) && (!f.from || o.tglAcara >= f.from) && (!f.to || o.tglAcara <= f.to);
  }).sort((a, b) => String(b.tglPesan).localeCompare(String(a.tglPesan)));
}
AV.orders = function () {
  const f = A.of;
  const sel = (key, opts) => `<select class="field" data-of="${key}" aria-label="${key}">${opts.map((o) => `<option${f[key] === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  return headHtml('Daftar Pesanan', 'Kelola seluruh pesanan dekorasi, status pembayaran, dan jadwal pemasangan.', `<button type="button" class="button primary admin" data-act="o-new">${ic('plus', 'sm')} Tambah Pesanan Manual</button>`) +
    `<div class="panel filters">
      <div class="fgroup"><label class="flabel" for="ofQ">Cari Pesanan</label><div class="a-search" style="max-width:none">${ic('search')}<input id="ofQ" type="search" data-of="q" value="${attr(f.q)}" placeholder="ID pesanan, nama klien, atau nomor WA…" style="height:42px"></div></div>
      <div class="fgroup"><label class="flabel">Status</label>${sel('status', ['Semua', ST.MENUNGGU, ST.KONFIRMASI, ST.SELESAI, ST.BATAL])}</div>
      <div class="fgroup"><label class="flabel">Model</label>${sel('model', ['Semua', 'Galeri', 'Custom'])}</div>
      <div class="fgroup"><label class="flabel">Rentang Tanggal Acara</label><div class="range"><input class="field" type="date" data-of="from" value="${attr(f.from)}" aria-label="Dari tanggal"><span>–</span><input class="field" type="date" data-of="to" value="${attr(f.to)}" aria-label="Sampai tanggal"></div></div>
      <button type="button" class="button soft admin" data-act="of-reset">Reset</button>
    </div>
    <div class="panel" id="oTable">${ordersTable()}</div>`;
};
function ordersTable() {
  const list = filteredOrders(), f = A.of, pages = Math.max(1, Math.ceil(list.length / f.per));
  f.page = Math.min(f.page, pages);
  const rows = list.slice((f.page - 1) * f.per, f.page * f.per);
  if (!rows.length) return `<div class="empty">${ic('search')}<h3>Tidak ada pesanan</h3><p>Ubah kata kunci atau filter.</p></div>`;
  const pg = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - f.page) <= 1) pg.push(i); else if (pg[pg.length - 1] !== '…') pg.push('…');
  return `<div class="tbl-wrap"><table class="a-table stackable"><thead><tr><th>ID Pesanan</th><th>Klien</th><th>Tanggal Acara</th><th>Model</th><th class="r">Harga</th><th>Pembayaran</th><th>Status</th><th><span class="sr-only">Aksi</span></th></tr></thead><tbody>
    ${rows.map((o) => `<tr class="click" data-act="o-open" data-id="${attr(o.id)}">
      <td class="cell-cell-lead mono strong" data-label="ID">${esc(o.id)}</td>
      <td data-label="Klien"><div class="strong">${esc(o.nama)}</div><div class="sub">${esc(fmtWa(o.wa))} • ${esc(String(o.lokasi).split(',')[0].slice(0, 28))}</div></td>
      <td data-label="Tanggal Acara">${esc(fmtTgl(o.tglAcara, 'med'))}<div class="sub">Pasang ${esc(fmtTgl(o.tglPasang, 'short'))} (${opsiOf(o)}) • ${esc(o.jamPasang)}</div></td>
      <td data-label="Model">${modelPill(o)}</td>
      <td class="r num strong" data-label="Harga">${o.harga === '' ? '<span class="muted">Belum diset</span>' : rp(o.harga)}</td>
      <td data-label="Pembayaran">${payPill(o)}</td>
      <td data-label="Status">${statusPill(effStatus(o))}</td>
      <td class="r" data-label=""><span class="icon-btn" aria-hidden="true">${ic('eye')}</span></td></tr>`).join('')}
    </tbody></table></div>
    <div class="pager"><span>Menampilkan <b>${(f.page - 1) * f.per + 1}–${Math.min(f.page * f.per, list.length)}</b> dari <b>${list.length}</b> pesanan</span>
      <div class="pager-btns"><button type="button" class="pg" data-act="of-page" data-p="${f.page - 1}"${f.page <= 1 ? ' disabled' : ''}>Sebelumnya</button>
      ${pg.map((p) => p === '…' ? '<span class="muted">…</span>' : `<button type="button" class="pg${p === f.page ? ' on' : ''}" data-act="of-page" data-p="${p}" aria-label="Halaman ${p}"${p === f.page ? ' aria-current="page"' : ''}>${p}</button>`).join('')}
      <button type="button" class="pg" data-act="of-page" data-p="${f.page + 1}"${f.page >= pages ? ' disabled' : ''}>Berikutnya</button></div></div>`;
}
function refreshOrdersTable() { const t = $('#oTable'); if (t) t.innerHTML = ordersTable(); }

/* ================================================================ DETAIL PESANAN */
function moneyInput(key, val, label, attrs) {
  return `<div class="money-field"><span class="pre">Rp</span><input class="field" type="text" inputmode="numeric" data-money="1" ${attrs || ''} data-dd="${key}" value="${attr(val === '' ? '' : Number(val).toLocaleString('id-ID'))}" aria-label="${attr(label)}" placeholder="0"></div>`;
}
function ddDirty(o) { const d = A.dd; return d && ['harga', 'dp', 'pelunasan', 'statusDp', 'statusLunas', 'catatanAdmin'].some((k) => String(d[k]) !== String(o[k])); }
function ddPatch(o) { const p = {}, d = A.dd; ['harga', 'dp', 'pelunasan', 'statusDp', 'statusLunas', 'catatanAdmin'].forEach((k) => { if (String(d[k]) !== String(o[k])) p[k] = d[k]; }); return p; }
AV.order = function (p) {
  const o = A.idx.order[p.id];
  if (!o) return headHtml('Pesanan tidak ditemukan', 'Mungkin sudah diarsipkan.', `<button type="button" class="button outline admin" data-ago="orders">Kembali</button>`);
  if (!A.dd || A.dd.id !== o.id) A.dd = { id: o.id, harga: o.harga, dp: o.dp, statusDp: o.statusDp, pelunasan: o.pelunasan, statusLunas: o.statusLunas, catatanAdmin: o.catatanAdmin || '' };
  const d = A.dd, st = effStatus(o), g = A.idx.gal[o.modelId], f = fin(o);
  const locked = st === ST.BATAL || st === ST.SELESAI;
  const holdActive = o.status === ST.MENUNGGU && isActiveOrder(o);
  const evText = o.eventId === '…' ? '<span class="status wait">Menyinkronkan…</span>' : (o.eventId ? '<span class="status ok">Tersinkron</span>' : (isRevenue(o) ? '<span class="status bad">Belum ada</span>' : '<span class="status plain done">Siap Dibuat</span>'));
  const sel = (key, opts) => `<select class="field" data-dd="${key}" aria-label="${key}"${locked && st === ST.BATAL ? ' disabled' : ''}>${opts.map((x) => `<option${String(d[key]) === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  const crumb = `<div class="crumb"><button type="button" data-ago="orders">${ic('arrow-left', 'sm')} Kembali ke Daftar Pesanan</button></div>`;
  return `<div class="a-head"><div>${crumb}<div class="d-flex align-items-center gap-3 flex-wrap"><h1>Detail Pesanan <span class="mono" style="font-family:var(--serif)">#${esc(o.id)}</span></h1>${statusPill(st)}</div></div>
      <div class="a-head-actions"><span class="small muted d-flex align-items-center gap-2">${ic('clock', 'sm')} Dibuat ${esc(fmtDT(o.tglPesan))}</span><button type="button" class="button soft admin sm" data-act="od-edit">${ic('pencil', 'sm')} Ubah Data</button></div></div>
    <div class="grid-side"><div class="stack">
      <div class="panel"><div class="panel-head"><div class="panel-title">${ic('user')} Klien</div><span class="small muted">${esc(o.jenisEvent)}</span></div><div class="panel-pad"><div class="dl">
        <div><div class="lbl">Nama Lengkap</div><div class="val">${esc(o.nama)}</div></div>
        <div><div class="lbl">Nomor WhatsApp</div><div class="val">${esc(fmtWa(o.wa))}</div>
          <a class="button primary sm mt-2" href="${attr(waLink(o.wa, 'Halo ' + o.nama + ', kami dari DNCK DECORATION terkait pesanan ' + o.id + ' untuk acara ' + fmtTgl(o.tglAcara) + '.'))}" target="_blank" rel="noopener">${ic('message-square-text', 'sm')} Chat WhatsApp</a></div>
        <div class="full"><div class="lbl">Alamat / Lokasi Acara</div><div class="val" style="font-weight:500">${esc(o.lokasi)}</div></div></div></div></div>

      <div class="panel"><div class="panel-head"><div class="panel-title">${ic('calendar')} Acara</div><span class="tag">${esc(o.jenisEvent)}</span></div><div class="panel-pad">
        <div class="dl"><div><div class="lbl">Tanggal Acara (H)</div><div class="val">${esc(fmtTgl(o.tglAcara))}</div></div><div><div class="lbl">Jam Pemasangan</div><div class="val">${esc(o.jamPasang)} WIB</div></div></div>
        <div class="install-box"><div><div class="small muted">Tanggal Pemasangan</div><div style="font:600 17px var(--sans)">${esc(fmtTgl(o.tglPasang))} (${opsiOf(o)})</div></div>
          <div class="seg admin" role="radiogroup" aria-label="Opsi pemasangan">${['H-1', 'H-2'].map((x) => { const dt = ymdAdd(o.tglAcara, x === 'H-1' ? -1 : -2); const full = used(dt, o.id) >= akuota(); return `<button type="button" role="radio" class="${opsiOf(o) === x ? 'active' : ''}" aria-checked="${opsiOf(o) === x}" data-act="od-opsi" data-v="${x}"${locked ? ' disabled' : ''} title="${attr(fmtTgl(dt) + (full && opsiOf(o) !== x ? ' — kuota penuh' : ''))}">${x}${full && opsiOf(o) !== x ? ' (penuh)' : ''}</button>`; }).join('')}</div></div>
        <div class="lbl small muted mb-1">Catatan Lokasi</div><div class="note-box">${esc(o.catatanLokasi || '–')}</div></div></div>

      <div class="panel"><div class="panel-head"><div class="panel-title">${ic('flower-2')} Model Dekorasi</div><span class="status ${o.jenisModel === 'Custom' ? 'warn' : 'ok'} plain">${o.jenisModel === 'Custom' ? 'Custom' : 'Katalog'}</span></div><div class="panel-pad"><div class="model-cards">
        ${o.jenisModel === 'Galeri' ? `<div><div class="small muted mb-2">Model Katalog Pilihan</div><div class="m-card"><button type="button" class="media" data-act="img-preview" data-src="${attr(g ? g.foto : '')}" data-title="${attr(o.modelNama)}">${imgTag(g ? g.foto : '', o.modelNama, 700)}</button><div class="body"><h4>${esc(o.modelNama)}</h4><div class="small muted">Kode: ${esc(o.modelId || '-')}${g && g.harga ? ' • Mulai ' + rp(g.harga) : ''}</div></div></div></div>` : ''}
        ${o.jenisModel === 'Custom' ? `<div><div class="small muted mb-2">Referensi Kustom Klien</div><div class="m-card">${o.linkReferensi ? `<button type="button" class="media" data-act="img-preview" data-src="${attr(o.linkReferensi)}" data-title="Referensi ${attr(o.nama)}">${imgTag(o.linkReferensi, 'Referensi', 700)}</button>` : ''}<div class="body">${esc(o.deskripsiCustom || '–')}</div></div></div>` : ''}
      </div></div></div>

      <div class="panel"><div class="panel-head"><div class="panel-title">${ic('sliders-horizontal')} Spesifikasi</div></div><div class="panel-pad"><div class="spec-grid">
        <div class="spec"><div class="lbl">Ukuran</div><div class="val">${esc(ukuranLabel(o.ukuran))}</div></div>
        <div class="spec"><div class="lbl">Jenis Bunga</div><div class="val">${esc(o.bunga)}</div></div>
        <div class="spec"><div class="lbl">Warna Bunga</div><div class="val">${esc(o.warna)}</div></div></div>
        <div class="fgroup mt-3 mb-0"><label class="flabel" for="ddNote">Catatan Admin</label><textarea class="field" id="ddNote" data-dd="catatanAdmin" rows="2" placeholder="Catatan internal (tidak terlihat klien)">${esc(d.catatanAdmin)}</textarea></div></div></div>
    </div>

    <div class="stack sticky-side">
      <div class="panel"><div class="panel-head"><div class="panel-title">${ic('banknote')} Pembayaran</div><span class="small muted">Transfer ${esc(aset().NAMA_BANK || '')}</span></div><div class="panel-pad a-form">
        ${holdActive ? `<div class="hold-box">${ic('timer', 'lg')}<div><div class="small">Batas Waktu Hold Slot</div><div class="hold-time js-hold" data-until="${attr(o.batasHold)}">${relTime(Date.parse(o.batasHold) - Date.now())} tersisa</div><div class="small">Slot otomatis terbuka jika DP belum dikonfirmasi.</div></div></div>` : ''}
        ${o.status === ST.MENUNGGU && !holdActive ? `<div class="banner danger mb-3">${ic('triangle-alert')}<span>Hold sudah habis. Konfirmasi tetap bisa dilakukan bila kuota tanggal pemasangan masih tersedia.</span></div>` : ''}
        <div class="fgroup"><label class="flabel">Harga Dekorasi</label>${moneyInput('harga', d.harga, 'Harga dekorasi', locked && st === ST.BATAL ? 'disabled' : '')}</div>
        <div class="field-grid"><div class="fgroup"><label class="flabel">Nominal DP</label>${moneyInput('dp', d.dp, 'Nominal DP')}</div><div class="fgroup"><label class="flabel">Status DP</label>${sel('statusDp', ['Belum Bayar', 'Menunggu Verifikasi', 'Diterima'])}</div></div>
        <div class="field-grid"><div class="fgroup mb-0"><label class="flabel">Nominal Pelunasan</label>${moneyInput('pelunasan', d.pelunasan, 'Nominal pelunasan')}</div><div class="fgroup mb-0"><label class="flabel">Status Pelunasan</label>${sel('statusLunas', ['Belum Lunas', 'Lunas'])}</div></div>
      </div></div>

      <div class="sync-card"><div class="d-flex gap-3 align-items-start"><div class="sync-ic">${ic('calendar-days')}</div><div class="flex-grow-1"><div class="d-flex justify-content-between gap-2 align-items-start"><b style="font-size:16px">Sinkronisasi Google Calendar</b>${evText}</div>
        <div class="small muted mt-1">Event: H-${num(aset().JEDA_BLOK_HARI) || 2} s/d H • ${esc(fmtTgl(o.blokMulai, 'short'))} – ${esc(fmtTgl(o.blokSelesai, 'short'))}</div></div></div>
        <div class="d-flex justify-content-between align-items-center gap-2 mt-3 small"><span class="muted">Event ID</span><span class="mono" style="background:var(--surface);padding:4px 10px;border-radius:8px;border:1px solid var(--border);max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(o.eventId && o.eventId !== '…' ? o.eventId.split('@')[0] : '—')}</span></div>
        ${isRevenue(o) && !o.eventId ? `<button type="button" class="button outline admin sm block mt-3" data-act="od-sync">${ic('refresh-cw', 'sm')} Sinkron Ulang Kalender</button>` : ''}</div>

      ${isRevenue(o) ? `<div class="panel panel-pad"><div class="d-flex justify-content-between align-items-center mb-1"><div class="panel-title" style="font-size:17px">Ringkasan Laba</div>${f.hasCost ? '' : '<span class="status warn">Biaya belum diisi</span>'}</div>
        <dl class="sum-list"><div class="kv"><dt>Omzet</dt><dd>${rp(f.omzet)}</dd></div><div class="kv"><dt>Total Biaya Pemasangan</dt><dd>${rp(f.total)}</dd></div><div class="kv"><dt><b>Laba Bersih</b></dt><dd style="color:${f.laba < 0 ? 'var(--danger)' : 'var(--primary-ink)'};font-size:17px">${rp(f.laba)}</dd></div></dl></div>` : ''}
    </div></div>

    <div class="action-bar">
      ${!locked ? `<button type="button" class="button danger admin" data-act="od-cancel">${ic('circle-x', 'sm')} Batalkan Pesanan</button>` : ''}
      <span class="note js-dd-note${ddDirty(o) ? ' dirty' : ''}">${ddDirty(o) ? 'Perubahan belum disimpan.' : ''}</span><span class="spacer"></span>
      ${st !== ST.BATAL ? `<button type="button" class="button soft admin" data-act="od-save">Simpan</button>` : ''}
      ${isRevenue(o) ? `<button type="button" class="button outline admin" data-act="o-costs" data-id="${attr(o.id)}">${ic('hand-coins', 'sm')} Isi Biaya Pemasangan</button>` : ''}
      ${o.status === ST.MENUNGGU || o.status === ST.BATAL ? `<button type="button" class="button primary admin" data-act="od-confirm">${ic('circle-check', 'sm')} Konfirmasi Pembayaran &amp; Buat Event Kalender</button>` : ''}
      ${o.status === ST.KONFIRMASI ? `<button type="button" class="button primary admin" data-act="od-complete">${ic('check', 'sm')} Tandai Selesai</button>` : ''}
    </div>`;
};
AV.order.after = function () {
  const el = $('.js-hold');
  if (el) A.timers.push(setInterval(() => { const left = Date.parse(el.dataset.until) - Date.now(); el.textContent = relTime(left) + (left > 0 ? ' tersisa' : ''); if (left <= 0) { clearTimers(); rerenderView(); } }, 1000));
};

async function odSave() {
  const o = A.idx.order[A.dd.id], patch = ddPatch(o);
  if (!Object.keys(patch).length) { toast('Tidak ada perubahan.', 'info'); return; }
  const before = cloneOrder(o.id);
  await optimistic({
    apply: () => { Object.assign(A.idx.order[o.id], patch); return () => replaceOrder(before); },
    call: () => aapi('adminUpdateOrder', o.id, patch),
    ok: (r) => { replaceOrder(r.data.order); A.data.availability = r.data.availability; A.dd = null; },
    msg: 'Perubahan pesanan tersimpan.'
  });
}
async function odOpsi(v) {
  const o = A.idx.order[A.dd.id];
  if (opsiOf(o) === v) return;
  const nd = ymdAdd(o.tglAcara, v === 'H-1' ? -1 : -2);
  if (nd < todayYmd()) { toast('Tanggal pemasangan ' + v + ' sudah lewat.', 'error'); return; }
  if (used(nd, o.id) >= akuota()) { toast('Kuota pemasangan ' + fmtTgl(nd) + ' sudah penuh.', 'error'); return; }
  const before = cloneOrder(o.id);
  await optimistic({
    apply: () => { A.idx.order[o.id].tglPasang = nd; return () => replaceOrder(before); },
    call: () => aapi('adminUpdateOrder', o.id, { opsiPasang: v }),
    ok: (r) => { replaceOrder(r.data.order); A.data.availability = r.data.availability; },
    msg: 'Pemasangan dipindah ke ' + v + ' (' + fmtTgl(nd, 'med') + ').'
  });
}
async function odConfirm() {
  const o = A.idx.order[A.dd.id], patch = ddPatch(o);
  if (!isActiveOrder(o) && used(o.tglPasang, o.id) >= akuota()) { toast('Kuota ' + fmtTgl(o.tglPasang) + ' sudah penuh. Pindahkan opsi pemasangan dulu.', 'error'); return; }
  const harga = patch.harga !== undefined ? patch.harga : o.harga;
  const ok = await confirmBox({ title: 'Konfirmasi pembayaran DP?', message: 'DP ' + rp(patch.dp !== undefined ? patch.dp : o.dp) + ' dari ' + o.nama + ' akan ditandai diterima, status menjadi Terkonfirmasi, dan acara Kalender ' + fmtTgl(o.blokMulai, 'short') + '–' + fmtTgl(o.blokSelesai, 'short') + ' dibuat.' + (harga === '' ? ' Catatan: harga dekorasi belum diisi.' : ''), ok: 'Konfirmasi' });
  if (!ok) return;
  const before = cloneOrder(o.id);
  await optimistic({
    apply: () => { Object.assign(A.idx.order[o.id], patch, { status: ST.KONFIRMASI, statusDp: 'Diterima', eventId: '…' }); return () => replaceOrder(before); },
    call: () => aapi('adminConfirmOrder', o.id, patch),
    ok: (r) => { replaceOrder(r.data.order); A.data.availability = r.data.availability; A.dd = null; },
    msg: 'Pembayaran dikonfirmasi & acara Kalender dibuat.'
  });
}
async function odCancel() {
  const o = A.idx.order[A.dd.id];
  const reason = await confirmBox({ title: 'Batalkan pesanan?', message: 'Pesanan ' + o.id + ' (' + o.nama + ') akan dibatalkan, slot dilepas, dan acara Kalender dihapus.', input: 'Alasan pembatalan (opsional)', ok: 'Batalkan Pesanan', danger: true });
  if (reason === false) return;
  const before = cloneOrder(o.id);
  await optimistic({
    apply: () => { Object.assign(A.idx.order[o.id], { status: ST.BATAL, eventId: '' }); return () => replaceOrder(before); },
    call: () => aapi('adminCancelOrder', o.id, reason === true ? '' : reason),
    ok: (r) => { replaceOrder(r.data.order); A.data.availability = r.data.availability; A.dd = null; },
    msg: 'Pesanan dibatalkan & slot dilepas.'
  });
}
async function odComplete() {
  const o = A.idx.order[A.dd.id], patch = ddPatch(o);
  const lunas = (patch.statusLunas || o.statusLunas) === 'Lunas';
  if (!lunas) { toast('Ubah Status Pelunasan menjadi Lunas terlebih dahulu.', 'error'); const s = $('[data-dd="statusLunas"]'); s && s.focus(); return; }
  const before = cloneOrder(o.id);
  await optimistic({
    apply: () => { Object.assign(A.idx.order[o.id], patch, { status: ST.SELESAI }); return () => replaceOrder(before); },
    call: async () => { if (Object.keys(patch).length) { const r1 = await aapi('adminUpdateOrder', o.id, patch); replaceOrder(r1.data.order); } return aapi('adminCompleteOrder', o.id); },
    ok: (r) => { replaceOrder(r.data.order); A.dd = null; },
    msg: 'Pesanan ditandai selesai. Jangan lupa isi biaya pemasangan.'
  });
}
async function odSync(btn) {
  const o = A.idx.order[A.dd.id]; busy(btn, true);
  try { const r = await aapi('adminSyncCalendar', o.id); replaceOrder(r.data.order); rebuildIdx(); saveSnap(); rerenderView(); toast('Kalender tersinkron.'); }
  catch (e) { if (e.code !== 'AUTH') toast(e.message, 'error'); busy(btn, false); }
}
function orderFormHtml(o, manual) {
  const v = o || {};
  const opt = (arr, cur) => arr.map((x) => `<option${cur === x ? ' selected' : ''}>${esc(x)}</option>`).join('');
  return `<form id="ofForm" class="a-form" novalidate><div class="field-grid">
    <div class="fgroup"><label class="flabel">Nama Klien</label><input class="field" name="nama" value="${attr(v.nama || '')}" required maxlength="80"></div>
    <div class="fgroup"><label class="flabel">Nomor WhatsApp</label><input class="field" name="wa" inputmode="tel" value="${attr(v.wa ? '0' + String(v.wa).replace(/^62/, '') : '')}" placeholder="0812…" required></div>
    <div class="fgroup"><label class="flabel">Tanggal Acara (H)</label><input class="field" type="date" name="tglAcara" min="${todayYmd()}" value="${attr(v.tglAcara || '')}" required></div>
    <div class="fgroup"><label class="flabel">Opsi Pemasangan</label><select class="field" name="opsiPasang">${manual ? '<option value="">Otomatis (H-1 lalu H-2)</option>' : ''}${opt(['H-1', 'H-2'], v.tglAcara ? opsiOf(v) : '')}</select></div>
    <div class="fgroup"><label class="flabel">Jenis Event</label><select class="field" name="jenisEvent">${opt(aset().KATEGORI || [], v.jenisEvent)}</select></div>
    <div class="fgroup"><label class="flabel">Jam Pemasangan</label><input class="field" type="time" name="jamPasang" value="${attr(v.jamPasang || '08:00')}" required></div>
    ${manual ? `<div class="fgroup"><label class="flabel">Model</label><select class="field" name="modelId"><option value="">Custom sesuai permintaan</option>${A.data.gallery.map((g) => `<option value="${attr(g.id)}">${esc(g.judul)} (${esc(g.ukuran)})</option>`).join('')}</select></div>
      <div class="fgroup"><label class="flabel">Harga (opsional)</label><input class="field" name="harga" inputmode="numeric" placeholder="Kosongkan bila ikut harga galeri"></div>` : ''}
    <div class="fgroup"><label class="flabel">Ukuran</label><select class="field" name="ukuran">${opt(UKURAN, v.ukuran)}</select></div>
    <div class="fgroup"><label class="flabel">Jenis Bunga</label><select class="field" name="bunga">${opt(BUNGA, v.bunga)}</select></div>
    <div class="fgroup"><label class="flabel">Warna Bunga</label><input class="field" name="warna" value="${attr(v.warna || '')}" required></div>
    </div>
    <div class="fgroup"><label class="flabel">Lokasi / Alamat</label><textarea class="field" name="lokasi" rows="2" required>${esc(v.lokasi || '')}</textarea></div>
    <div class="fgroup"><label class="flabel">Catatan Lokasi</label><textarea class="field" name="catatanLokasi" rows="2">${esc(v.catatanLokasi || '')}</textarea></div>
    ${manual || v.jenisModel === 'Custom' ? `<div class="fgroup"><label class="flabel">Deskripsi Custom ${manual ? '<span class="opt">(wajib bila Custom)</span>' : ''}</label><textarea class="field" name="deskripsiCustom" rows="2">${esc(v.deskripsiCustom || '')}</textarea></div>` : ''}
    <div class="form-error" id="ofErr" hidden></div></form>`;
}
function formData(form) { const o = {}; new FormData(form).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; }); return o; }
function odEdit() {
  const o = A.idx.order[A.dd.id];
  Modal.open({
    title: 'Ubah Data Pesanan', size: 'lg', body: orderFormHtml(o, false),
    footer: '<button type="button" class="button soft admin" data-modal-close>Batal</button><button type="button" class="button primary admin" id="ofSave">Simpan Perubahan</button>',
    onOpen: (w) => {
      $('#ofSave', w).addEventListener('click', async (e) => {
        const v = formData($('#ofForm', w)), patch = {};
        ['nama', 'jenisEvent', 'ukuran', 'bunga', 'warna', 'lokasi', 'jamPasang', 'catatanLokasi', 'deskripsiCustom', 'tglAcara'].forEach((k) => { if (v[k] !== undefined && String(v[k]) !== String(o[k] || '')) patch[k] = v[k]; });
        if (normWa(v.wa) !== o.wa) patch.wa = v.wa;
        if (v.opsiPasang && v.opsiPasang !== opsiOf(o)) patch.opsiPasang = v.opsiPasang;
        if (!Object.keys(patch).length) { Modal.close(); return; }
        busy(e.currentTarget, true);
        try {
          const r = await aapi('adminUpdateOrder', o.id, patch);
          replaceOrder(r.data.order); A.data.availability = r.data.availability; rebuildIdx(); saveSnap();
          Modal.close(); rerenderView(); toast(r.data.warning || 'Data pesanan diperbarui.', r.data.warning ? 'info' : 'success');
        } catch (err) { const box = $('#ofErr', w); box.hidden = false; box.textContent = err.message; busy(e.currentTarget, false); }
      });
    }
  });
}
function newOrderModal() {
  Modal.open({
    title: 'Tambah Pesanan Manual', size: 'lg', body: '<p class="small muted mb-3">Untuk pesanan dari WhatsApp/telepon. Kuota harian tetap dicek otomatis.</p>' + orderFormHtml(null, true),
    footer: '<button type="button" class="button soft admin" data-modal-close>Batal</button><button type="button" class="button primary admin" id="ofSave">Buat Pesanan</button>',
    onOpen: (w) => {
      $('#ofSave', w).addEventListener('click', async (e) => {
        const v = formData($('#ofForm', w));
        v.jenisModel = v.modelId ? 'Galeri' : 'Custom'; v.requestId = uid();
        if (v.jenisModel === 'Custom' && (v.deskripsiCustom || '').length < 10) v.deskripsiCustom = (v.deskripsiCustom || '') + ' (detail via WhatsApp)';
        busy(e.currentTarget, true);
        try {
          const r = await aapi('adminCreateOrder', v);
          A.data.orders.push(r.data.order); A.data.availability = r.data.availability; rebuildIdx(); saveSnap();
          Modal.close(); toast('Pesanan ' + r.data.order.id + ' dibuat.'); ago('order', { id: r.data.order.id });
        } catch (err) { const box = $('#ofErr', w); box.hidden = false; box.textContent = err.message; busy(e.currentTarget, false); }
      });
    }
  });
}

/* ================================================================ BIAYA PEMASANGAN */
function makeCostDraft(o) {
  const c = A.idx.cost[o.id] || {}, fs = A.idx.fees[o.id] || [], crew = {};
  A.data.crew.slice().sort((a, b) => (b.aktif - a.aktif) || a.nama.localeCompare(b.nama)).forEach((k) => {
    const f = fs.find((x) => x.kruId === k.id);
    if (k.aktif || f) crew[k.id] = { on: !!f, fee: f ? num(f.fee) : '', kasbon: f ? num(f.kasbon) : '' };
  });
  return { orderId: o.id, crew, bunga: c.bunga === undefined ? '' : c.bunga, bensin: c.bensin === undefined ? '' : c.bensin, lain: c.lain === undefined ? '' : c.lain, ketLain: c.ketLain || '' };
}
function costCalc(o) {
  const d = A.cd, mode = aset().MODE_KASBON;
  let fee = 0, kas = 0, n = 0;
  Object.keys(d.crew).forEach((id) => { const r = d.crew[id]; if (r.on) { n++; fee += num(r.fee); kas += num(r.kasbon); } });
  const ops = num(d.bunga) + num(d.bensin) + num(d.lain);
  const total = fee + ops + (mode === 'potong' ? 0 : kas);
  return { fee, kas, n, ops, total, laba: num(o.harga) - total, sub: mode === 'potong' ? fee - kas : fee + kas };
}
function rowSub(r) { return aset().MODE_KASBON === 'potong' ? num(r.fee) - num(r.kasbon) : num(r.fee) + num(r.kasbon); }
const fmtNum = (v) => (v === '' || v === undefined || v === null ? '' : Number(v).toLocaleString('id-ID'));
AV.biaya = function (p) {
  const o = A.idx.order[p.id];
  if (!o) return headHtml('Pesanan tidak ditemukan', '');
  if (!A.cd || A.cd.orderId !== o.id) { A.cd = makeCostDraft(o); A.cdDirty = false; }
  const d = A.cd, c = costCalc(o), mode = aset().MODE_KASBON;
  const crumb = `<div class="crumb"><button type="button" data-ago="laporan">Laporan Keuangan</button>${ic('chevron-right', 'sm')}<button type="button" data-act="o-open" data-id="${attr(o.id)}">${esc(o.id)}</button>${ic('chevron-right', 'sm')}<b>Biaya Pemasangan</b></div>`;
  return `<div class="a-head"><div>${crumb}<h1>Formulir Biaya Pemasangan Acara</h1></div><div>${statusPill(effStatus(o))}</div></div>
    <div class="info-strip"><div><div class="lbl">Klien</div><div class="val">${esc(o.nama)} (${esc(o.jenisEvent)})</div></div><div><div class="lbl">Tanggal Acara</div><div class="val">${esc(fmtTgl(o.tglAcara))}</div></div>
      <div><div class="lbl">Lokasi</div><div class="val">${esc(o.lokasi)}</div></div><div><div class="lbl">Harga Dekorasi</div><div class="val serif">${o.harga === '' ? 'Belum diset' : rp(o.harga)}</div></div></div>
    <div class="grid-side narrow"><div class="stack">
      <div class="panel"><div class="panel-head" style="align-items:flex-start;flex-wrap:wrap"><div><div class="panel-title">Daftar Kru &amp; Fee Pemasangan</div><div class="small muted">Centang kru yang bertugas lalu isi fee acara dan kasbon (bila ada). Fee berbeda tiap orang & tiap acara.</div></div>
        <button type="button" class="button outline admin sm" data-act="bc-copy">${ic('copy', 'sm')} Salin Fee dari Acara Sebelumnya</button></div>
        <div class="tbl-wrap"><table class="a-table crew-table stackable"><thead><tr><th class="c">Ikut</th><th>Nama Kru</th><th>Fee Acara (Rp)</th><th>Kasbon (Rp)</th><th class="r">${mode === 'potong' ? 'Fee Bersih' : 'Subtotal'}</th></tr></thead><tbody>
        ${Object.keys(d.crew).map((id) => { const r = d.crew[id], k = A.idx.crew[id] || { nama: id, peran: '' }; return `<tr class="${r.on ? 'on' : 'off'}" data-row="${attr(id)}">
          <td class="c cell-lead" data-label=""><input type="checkbox" class="crew-check" data-cd-on="${attr(id)}"${r.on ? ' checked' : ''} aria-label="Ikutkan ${attr(k.nama)}"></td>
          <td data-label="Kru"><div class="strong">${esc(k.nama)}</div><div class="sub">${esc(k.peran || '')}${k.aktif ? '' : ' • nonaktif'}</div></td>
          <td data-label="Fee Acara"><input class="field" inputmode="numeric" data-money="1" data-cd-fee="${attr(id)}" value="${attr(fmtNum(r.fee))}"${r.on ? '' : ' disabled'} aria-label="Fee ${attr(k.nama)}" placeholder="0"></td>
          <td data-label="Kasbon"><input class="field" inputmode="numeric" data-money="1" data-cd-kasbon="${attr(id)}" value="${attr(fmtNum(r.kasbon))}"${r.on ? '' : ' disabled'} aria-label="Kasbon ${attr(k.nama)}" placeholder="0"></td>
          <td class="r num strong js-sub" data-label="${mode === 'potong' ? 'Fee Bersih' : 'Subtotal'}">${r.on ? rp(rowSub(r)) : 'Rp 0'}</td></tr>`; }).join('')}
        </tbody><tfoot><tr><td colspan="2" data-label="">Jumlah Kru Ikut (<span class="js-n">${c.n}</span>)</td><td class="num js-tfee" data-label="Total Fee">${rp(c.fee)}</td><td class="num js-tkas text-danger-x" data-label="Total Kasbon">${rp(c.kas)}</td><td class="r num js-tsub" data-label="Total" style="color:var(--primary-ink)">${rp(c.sub)}</td></tr></tfoot></table></div></div>

      <div class="panel panel-pad a-form"><div class="panel-title mb-3">Biaya Operasional</div><div class="field-grid three">
        ${[['bunga', 'Biaya Bunga'], ['bensin', 'Biaya Bensin'], ['lain', 'Biaya Lain-lain']].map((x) => `<div class="fgroup"><label class="flabel">${x[1]} (Rp)</label><div class="money-field"><span class="pre">Rp</span><input class="field" inputmode="numeric" data-money="1" data-cd="${x[0]}" value="${attr(fmtNum(d[x[0]]))}" placeholder="0" aria-label="${x[1]}"></div></div>`).join('')}</div>
        <div class="fgroup mb-0"><label class="flabel">Keterangan</label><textarea class="field" data-cd="ketLain" rows="2" placeholder="Contoh: pembelian mawar putih tambahan, konsumsi kru">${esc(d.ketLain)}</textarea></div></div>
    </div>
    <div class="panel panel-pad sum-card sticky-side"><div class="d-flex justify-content-between align-items-center mb-2"><div class="panel-title" style="font-size:18px">Ringkasan Biaya</div><span class="tiny muted">Otomatis diperbarui</span></div>
      <dl class="sum-list"><div class="kv"><dt>Harga Dekorasi</dt><dd>${rp(o.harga)}</dd></div><div class="kv"><dt>Total Fee Kru</dt><dd class="js-s-fee">${rp(c.fee)}</dd></div>
      <div class="kv"><dt>Total Kasbon <span class="tiny">(${mode === 'potong' ? 'dipotong dari fee' : 'menambah biaya'})</span></dt><dd class="js-s-kas text-danger-x">${rp(c.kas)}</dd></div>
      <div class="kv"><dt>Bunga</dt><dd class="js-s-bunga">${rp(num(d.bunga))}</dd></div><div class="kv"><dt>Bensin</dt><dd class="js-s-bensin">${rp(num(d.bensin))}</dd></div><div class="kv"><dt>Lain-lain</dt><dd class="js-s-lain">${rp(num(d.lain))}</dd></div></dl>
      <div class="sum-total"><span>TOTAL BIAYA PEMASANGAN</span><span class="js-s-total num">${rp(c.total)}</span></div>
      <div class="laba-box${c.laba < 0 ? ' neg' : ''} js-laba-box"><div class="lbl">Laba Bersih</div><div class="val js-s-laba num">${rp(c.laba)}</div></div></div>
    </div>
    <div class="action-bar"><span class="note js-cd-note${A.cdDirty ? ' dirty' : ''}">${A.cdDirty ? 'Perubahan belum disimpan.' : 'Semua perubahan tersimpan.'}</span><span class="spacer"></span>
      <button type="button" class="button soft admin" data-act="bc-cancel">Batal</button><button type="button" class="button primary admin" data-act="bc-save">Simpan</button></div>`;
};
function updateCostTotals() {
  const o = A.idx.order[A.cd.orderId], c = costCalc(o), set = (s, v) => { const e = $(s); if (e) e.textContent = v; };
  set('.js-n', c.n); set('.js-tfee', rp(c.fee)); set('.js-tkas', rp(c.kas)); set('.js-tsub', rp(c.sub));
  set('.js-s-fee', rp(c.fee)); set('.js-s-kas', rp(c.kas)); set('.js-s-bunga', rp(num(A.cd.bunga))); set('.js-s-bensin', rp(num(A.cd.bensin))); set('.js-s-lain', rp(num(A.cd.lain)));
  set('.js-s-total', rp(c.total)); set('.js-s-laba', rp(c.laba));
  const lb = $('.js-laba-box'); if (lb) lb.classList.toggle('neg', c.laba < 0);
  $$('tr[data-row]').forEach((tr) => { const r = A.cd.crew[tr.dataset.row]; const s = $('.js-sub', tr); if (s) s.textContent = r.on ? rp(rowSub(r)) : 'Rp 0'; });
  A.cdDirty = true; const n = $('.js-cd-note'); if (n) { n.textContent = 'Perubahan belum disimpan.'; n.classList.add('dirty'); }
}
function bcCopyPrev() {
  const o = A.idx.order[A.cd.orderId];
  const prev = A.data.orders.filter((x) => x.id !== o.id && (A.idx.fees[x.id] || []).length).sort((a, b) => (a.tglAcara === b.tglAcara ? 0 : (a.tglAcara < b.tglAcara ? 1 : -1)))
    .find((x) => x.tglAcara <= o.tglAcara) || A.data.orders.find((x) => x.id !== o.id && (A.idx.fees[x.id] || []).length);
  if (!prev) { toast('Belum ada acara sebelumnya dengan data fee.', 'info'); return; }
  Object.keys(A.cd.crew).forEach((id) => { A.cd.crew[id] = { on: false, fee: '', kasbon: '' }; });
  (A.idx.fees[prev.id] || []).forEach((f) => { if (A.cd.crew[f.kruId]) A.cd.crew[f.kruId] = { on: true, fee: num(f.fee), kasbon: '' }; });
  A.cdDirty = true; rerenderView();
  toast('Fee disalin dari ' + prev.nama + ' (' + fmtTgl(prev.tglAcara, 'med') + '). Kasbon dikosongkan.', 'info');
}
async function bcSave() {
  const id = A.cd.orderId, d = A.cd;
  const crew = Object.keys(d.crew).filter((k) => d.crew[k].on).map((k) => ({ kruId: k, fee: num(d.crew[k].fee), kasbon: num(d.crew[k].kasbon) }));
  if (crew.some((c) => c.fee <= 0)) { toast('Isi fee untuk setiap kru yang dicentang.', 'error'); return; }
  const payload = { bunga: num(d.bunga), bensin: num(d.bensin), lain: num(d.lain), ketLain: d.ketLain, crew };
  const prevCosts = A.data.costs.slice(), prevFees = A.data.fees.slice();
  A.cdDirty = false;
  await optimistic({
    apply: () => {
      A.data.costs = A.data.costs.filter((c) => c.orderId !== id).concat([{ orderId: id, bunga: payload.bunga, bensin: payload.bensin, lain: payload.lain, ketLain: payload.ketLain, diperbarui: new Date().toISOString() }]);
      A.data.fees = A.data.fees.filter((f) => f.orderId !== id).concat(crew.map((c) => Object.assign({ orderId: id }, c)));
      return () => { A.data.costs = prevCosts; A.data.fees = prevFees; A.cdDirty = true; };
    },
    call: () => aapi('adminSaveCosts', id, payload),
    msg: 'Biaya pemasangan tersimpan.'
  });
}

/* ================================================================ KALENDER ADMIN */
AV.kalender = function () {
  const mk = A.calMonth, today = todayYmd(), k = akuota(), sel = A.calSel;
  const first = mk + '-01', start = dow(first), n = daysInMonth(mk), now = Date.now();
  let h = HARI3.map((x) => `<div class="cal-dow">${x}</div>`).join('');
  for (let i = 0; i < start; i++) h += '<div class="cal-cell blank"></div>';
  for (let dd = 1; dd <= n; dd++) {
    const ymd = mk + '-' + pad2(dd);
    const inst = A.data.orders.filter((o) => o.tglPasang === ymd && isActiveOrder(o, now));
    const u = inst.length;
    let cls = 'cal-cell' + (u >= k ? ' full' : (u > 0 ? ' partial' : (ymd >= today ? ' free' : ''))) + (ymd === today ? ' today' : '') + (ymd === sel ? ' sel' : '');
    if (ymd < today) cls += ' past" style="cursor:pointer';
    h += `<button type="button" class="${cls}" data-act="acal-pick" data-d="${ymd}" aria-label="${attr(fmtTgl(ymd) + ', ' + u + ' dari ' + k + ' pemasangan')}"><span class="d">${dd}</span><span class="s">${u}/${k} pasang</span><span class="who">${esc(inst.map((o) => o.nama.split(' ')[0]).join(', '))}</span></button>`;
  }
  const items = [];
  A.data.orders.forEach((o) => {
    if (effStatus(o) === ST.BATAL) return;
    if (o.tglPasang === sel) items.push(['pasang', 'PASANG', o]);
    else if (o.tglAcara === sel) items.push(['acara', 'ACARA', o]);
    else if (o.blokMulai <= sel && o.blokSelesai >= sel && isActiveOrder(o, now)) items.push(['blok', 'BLOK', o]);
  });
  return headHtml('Kalender Pemasangan', 'Kuota ' + k + ' pemasangan per hari • blok kalender H-' + (num(aset().JEDA_BLOK_HARI) || 2) + ' s/d H') +
    `<div class="grid-side"><div class="panel panel-pad"><div class="cal-head"><h2>${esc(monthLabel(mk))}</h2><div class="cal-nav">
      <button type="button" class="icon-btn" data-act="acal-move" data-n="-1" aria-label="Bulan sebelumnya">${ic('chevron-left')}</button>
      <button type="button" class="button soft admin sm" data-act="acal-today">Hari ini</button>
      <button type="button" class="icon-btn" data-act="acal-move" data-n="1" aria-label="Bulan berikutnya">${ic('chevron-right')}</button></div></div>
      <div class="adm-cal"><div class="cal-grid">${h}</div></div>
      <div class="cal-legend"><span><i class="lg-free"></i>Kosong</span><span><i class="lg-partial"></i>Sebagian</span><span><i class="lg-full"></i>Penuh ${k}/${k}</span><span><i class="lg-sel"></i>Dipilih</span></div></div>
    <div class="panel panel-pad sticky-side"><div class="panel-title">${esc(fmtTgl(sel))}</div><div class="small muted mb-2">${used(sel)}/${k} pemasangan aktif</div>
      <div class="day-list">${items.length ? items.map((x) => `<div class="day-item" role="button" tabindex="0" data-act="o-open" data-id="${attr(x[2].id)}"><span class="kind-pill ${x[0]}">${x[1]}</span><div class="flex-grow-1"><div class="strong" style="font-weight:600">${esc(x[2].nama)}</div><div class="small muted">${esc(x[2].jenisEvent)} • ${esc(x[2].modelNama)} • ${x[0] === 'pasang' ? 'jam ' + esc(x[2].jamPasang) : 'H ' + esc(fmtTgl(x[2].tglAcara, 'short'))}</div></div>${statusPill(effStatus(x[2]))}</div>`).join('') : `<div class="empty" style="padding:24px 0">${ic('calendar')}Tidak ada jadwal.</div>`}</div></div></div>`;
};

/* ================================================================ GALERI ADMIN */
function agFiltered() {
  const f = A.gv, q = f.q.trim().toLowerCase();
  return A.data.gallery.filter((g) => (f.kategori === 'Semua' || g.kategori === f.kategori) && (f.ukuran === 'Semua' || g.ukuran === f.ukuran) && (f.bunga === 'Semua' || g.bunga === f.bunga) && (!q || (g.judul + ' ' + g.deskripsi).toLowerCase().includes(q)));
}
AV.galeri = function () {
  const f = A.gv;
  const sel = (key, opts, label) => `<select class="field" data-gv="${key}" aria-label="${label}" style="width:auto;min-width:160px">${opts.map((o) => `<option value="${attr(o[0])}"${f[key] === o[0] ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
  return headHtml('Pengelolaan Galeri', 'Atur portofolio dekorasi, status tampil di katalog klien, dan daftar dekorasi unggulan.', `<button type="button" class="button primary admin" data-act="ag-add">${ic('plus', 'sm')} Tambah Foto</button>`) +
    `<div class="panel a-form d-flex gap-2 align-items-center flex-wrap" style="padding:14px 16px;margin-bottom:20px">
      ${sel('kategori', [['Semua', 'Semua Kategori']].concat((aset().KATEGORI || []).map((x) => [x, x])), 'Kategori')}
      ${sel('ukuran', [['Semua', 'Semua Ukuran'], ['4-5 m', '4–5 m'], ['6 m', '6 m']], 'Ukuran')}
      ${sel('bunga', [['Semua', 'Semua Jenis Bunga'], ['Artificial/Plastik', 'Artificial/Plastik'], ['Mix Bunga Segar', 'Mix Bunga Segar']], 'Jenis bunga')}
      <input class="field" type="search" data-gv="q" value="${attr(f.q)}" placeholder="Cari judul…" style="width:auto;flex:1;min-width:160px" aria-label="Cari judul">
      <span class="small muted js-ag-count" style="margin-left:auto"></span>
      <div class="view-toggle" role="group" aria-label="Tampilan"><button type="button" class="${f.view === 'grid' ? 'on' : ''}" data-act="ag-view" data-v="grid">${ic('grid-2x2', 'sm')} Grid</button><button type="button" class="${f.view === 'tabel' ? 'on' : ''}" data-act="ag-view" data-v="tabel">${ic('layout-list', 'sm')} Tabel</button></div>
    </div><div id="agList">${agList()}</div>`;
};
AV.galeri.after = function () { const c = $('.js-ag-count'); if (c) c.textContent = 'Menampilkan ' + agFiltered().length + ' foto'; };
function agSwitch(g, f, label) { return `<label><span class="switch"><input type="checkbox" data-ag-toggle="${f}" data-id="${attr(g.id)}"${g[f] ? ' checked' : ''} aria-label="${attr(label + ' ' + g.judul)}"><span></span></span>${label}</label>`; }
function agList() {
  const list = agFiltered();
  if (!list.length) return `<div class="panel empty">${ic('images')}<h3>Belum ada foto</h3><p>Klik “Tambah Foto” untuk mengunggah portofolio.</p></div>`;
  if (A.gv.view === 'tabel') {
    return `<div class="panel"><div class="tbl-wrap"><table class="a-table stackable"><thead><tr><th>Foto</th><th>Judul</th><th>Kategori</th><th>Ukuran</th><th>Bunga</th><th class="r">Harga Mulai</th><th>Tampil</th><th>Unggulan</th><th class="r">Aksi</th></tr></thead><tbody>
      ${list.map((g) => `<tr><td class="cell-cell-lead" data-label=""><button type="button" class="ag-media" style="width:64px;height:48px;border-radius:8px;aspect-ratio:auto" data-act="img-preview" data-src="${attr(g.foto)}" data-title="${attr(g.judul)}">${imgTag(g.foto, g.judul, 160)}</button></td>
        <td class="strong" data-label="Judul">${esc(g.judul)}<div class="sub mono">${esc(g.id)}</div></td><td data-label="Kategori">${esc(g.kategori)}</td><td data-label="Ukuran">${esc(g.ukuran)}</td><td data-label="Bunga">${esc(BUNGA_SHORT[g.bunga] || g.bunga)}</td><td class="r num" data-label="Harga">${g.harga === '' ? '–' : rp(g.harga)}</td>
        <td data-label="Tampil"><span class="switch"><input type="checkbox" data-ag-toggle="tampil" data-id="${attr(g.id)}"${g.tampil ? ' checked' : ''} aria-label="Tampil"><span></span></span></td>
        <td data-label="Unggulan"><span class="switch"><input type="checkbox" data-ag-toggle="unggulan" data-id="${attr(g.id)}"${g.unggulan ? ' checked' : ''} aria-label="Unggulan"><span></span></span></td>
        <td class="r" data-label="Aksi"><div class="row-actions"><button type="button" class="mini-btn" data-act="ag-edit" data-id="${attr(g.id)}">${ic('pencil', 'sm')} Edit</button><button type="button" class="mini-btn danger" data-act="ag-del" data-id="${attr(g.id)}" aria-label="Hapus ${attr(g.judul)}">${ic('trash-2', 'sm')}</button></div></td></tr>`).join('')}
      </tbody></table></div></div>`;
  }
  return `<div class="ag-grid">${list.map((g) => `<article class="ag-card${g.tampil ? '' : ' hidden-item'}">
      <button type="button" class="ag-media" data-act="img-preview" data-src="${attr(g.foto)}" data-title="${attr(g.judul)}" aria-label="Perbesar ${attr(g.judul)}">${imgTag(g.foto, g.judul, 500)}</button>
      <div class="ag-body"><div class="d-flex gap-2 align-items-start"><div class="d-flex gap-2 flex-wrap flex-grow-1" style="min-height:26px">${g.unggulan ? `<span class="status wait plain">${ic('star', 'sm')} Unggulan</span>` : ''}${g.tampil ? '' : '<span class="status done plain">Disembunyikan</span>'}</div>
        <div class="row-actions" style="flex-wrap:nowrap;margin:-6px -6px 0 0"><button type="button" class="icon-btn" style="width:38px;height:38px" data-act="ag-edit" data-id="${attr(g.id)}" aria-label="Edit ${attr(g.judul)}">${ic('pencil', 'sm')}</button><button type="button" class="icon-btn" style="width:38px;height:38px;color:var(--danger)" data-act="ag-del" data-id="${attr(g.id)}" aria-label="Hapus ${attr(g.judul)}">${ic('trash-2', 'sm')}</button></div></div>
        <h4>${esc(g.judul)}</h4><div class="g-tags"><span class="tag">${esc(g.kategori)}</span><span class="tag">${esc(g.ukuran)}</span><span class="tag sage">${esc(BUNGA_SHORT[g.bunga] || g.bunga)}</span></div>
        <div class="small muted">${g.harga === '' ? 'Harga belum diset' : 'Mulai ' + rp(g.harga)}</div></div>
      <div class="ag-foot"><div class="ag-toggles">${agSwitch(g, 'tampil', 'Tampil')}${agSwitch(g, 'unggulan', 'Unggulan')}</div></div>
    </article>`).join('')}</div>`;
}
function refreshAgList() { const el = $('#agList'); if (el) el.innerHTML = agList(); AV.galeri.after(); }
async function agToggle(id, f, val) {
  const g = A.idx.gal[id], prev = g[f];
  await optimistic({
    apply: () => { g[f] = val; return () => { g[f] = prev; }; },
    call: () => aapi('adminPatchGallery', id, { [f]: val }),
    msg: f === 'tampil' ? (val ? 'Ditampilkan di galeri klien.' : 'Disembunyikan dari galeri klien.') : (val ? 'Ditandai unggulan.' : 'Tidak lagi unggulan.'),
    renderAfter: false
  });
}
async function agDelete(id) {
  const g = A.idx.gal[id];
  const ok = await confirmBox({ title: 'Hapus foto galeri?', message: '“' + g.judul + '” akan dihapus permanen beserta fotonya di Drive. Pesanan lama tetap menyimpan nama model.', ok: 'Hapus', danger: true });
  if (!ok) return;
  const prev = A.data.gallery.slice();
  await optimistic({ apply: () => { A.data.gallery = A.data.gallery.filter((x) => x.id !== id); return () => { A.data.gallery = prev; }; }, call: () => aapi('adminDeleteGallery', id), msg: 'Foto dihapus.' });
}
function agEdit(id) {
  const g = id ? A.idx.gal[id] : { judul: '', kategori: (aset().KATEGORI || [])[0], ukuran: '4-5 m', bunga: 'Mix Bunga Segar', harga: '', deskripsi: '', foto: '', tampil: true, unggulan: false };
  const st = { photo: null, ukuran: g.ukuran, bunga: g.bunga };
  const segs = (k, opts) => `<div class="seg admin" data-seg="${k}">${opts.map((o) => `<button type="button" class="${st[k] === o[0] ? 'active' : ''}" data-v="${attr(o[0])}">${esc(o[1])}</button>`).join('')}</div>`;
  if (A.view !== 'galeri') ago('galeri');
  Modal.open({
    title: id ? 'Edit Foto Galeri' : 'Tambah Foto Galeri', size: 'lg',
    body: `<form id="agForm" class="a-form" novalidate><div class="field-grid"><div>
        <label class="photo-drop" id="agDrop">${g.foto ? imgTag(g.foto, g.judul, 800) : ''}<div class="hint">${ic('image-plus', 'lg')}<span>${g.foto ? 'Ganti foto' : 'Klik untuk unggah foto'}</span><span class="tiny">JPG/PNG • dikompresi otomatis</span></div><input type="file" accept="image/*" id="agFile" aria-label="Pilih foto"></label>
        <div class="fgroup mt-3"><label class="flabel" for="agLink">atau Link / ID Google Drive / URL gambar</label><input class="field" id="agLink" name="foto" value="${attr(g.foto)}" placeholder="https://drive.google.com/file/d/…"></div></div>
      <div><div class="fgroup"><label class="flabel">Judul</label><input class="field" name="judul" value="${attr(g.judul)}" maxlength="120" required></div>
        <div class="fgroup"><label class="flabel">Kategori Event</label><select class="field" name="kategori">${(aset().KATEGORI || []).map((x) => `<option${g.kategori === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
        <div class="fgroup"><span class="flabel">Ukuran Dekorasi</span>${segs('ukuran', [['4-5 m', '4–5 m'], ['6 m', '6 m']])}</div>
        <div class="fgroup"><span class="flabel">Jenis Bunga</span>${segs('bunga', [['Artificial/Plastik', 'Artificial/Plastik'], ['Mix Bunga Segar', 'Mix Bunga Segar']])}</div>
        <div class="fgroup"><label class="flabel">Harga Mulai (Rp) <span class="opt">(mengisi harga pesanan otomatis)</span></label><input class="field" name="harga" inputmode="numeric" data-money="1" value="${attr(fmtNum(g.harga))}"></div></div></div>
      <div class="fgroup"><label class="flabel">Deskripsi</label><textarea class="field" name="deskripsi" rows="3" maxlength="1000">${esc(g.deskripsi)}</textarea></div>
      <div class="d-flex gap-4 flex-wrap"><label class="d-flex align-items-center gap-2"><span class="switch"><input type="checkbox" name="tampil"${g.tampil ? ' checked' : ''}><span></span></span>Tampil di galeri klien</label>
        <label class="d-flex align-items-center gap-2"><span class="switch"><input type="checkbox" name="unggulan"${g.unggulan ? ' checked' : ''}><span></span></span>Dekorasi unggulan</label></div>
      <div class="form-error mt-3" id="agErr" hidden></div></form>`,
    footer: '<button type="button" class="button soft admin" data-modal-close>Batal</button><button type="button" class="button primary admin" id="agSave">Simpan</button>',
    onOpen: (w) => {
      w.addEventListener('click', (e) => { const b = e.target.closest('[data-seg] button'); if (!b) return; const k = b.parentNode.dataset.seg; st[k] = b.dataset.v; $$('button', b.parentNode).forEach((x) => x.classList.toggle('active', x === b)); });
      $('#agFile', w).addEventListener('change', async (e) => {
        const file = e.target.files[0]; if (!file) return;
        try { const r = await compressImage(file, 1600, 900000); st.photo = r.dataUrl; const drop = $('#agDrop', w); $$('img,.ph', drop).forEach((x) => x.remove()); drop.insertAdjacentHTML('afterbegin', '<img src="' + r.dataUrl + '" alt="Pratinjau">'); $('#agLink', w).value = ''; }
        catch (err) { toast(err.message, 'error'); }
      });
      $('#agSave', w).addEventListener('click', async (e) => {
        const fm = $('#agForm', w), v = formData(fm);
        const item = { id: id || '', judul: v.judul, kategori: v.kategori, ukuran: st.ukuran, bunga: st.bunga, harga: onlyDigits(v.harga), deskripsi: v.deskripsi, foto: v.foto, tampil: fm.tampil.checked, unggulan: fm.unggulan.checked };
        const er = $('#agErr', w);
        if (item.judul.length < 3) { er.hidden = false; er.textContent = 'Judul minimal 3 karakter.'; return; }
        if (!st.photo && !item.foto) { er.hidden = false; er.textContent = 'Unggah foto atau isi link foto.'; return; }
        busy(e.currentTarget, true);
        try {
          const r = await aapi('adminSaveGallery', item, st.photo || '');
          const i = A.data.gallery.findIndex((x) => x.id === r.data.id);
          if (i >= 0) A.data.gallery[i] = r.data; else A.data.gallery.unshift(r.data);
          rebuildIdx(); saveSnap(); Modal.close(); rerenderView(); toast('Galeri tersimpan.');
        } catch (err) { er.hidden = false; er.textContent = err.message; busy(e.currentTarget, false); }
      });
    }
  });
}

/* ================================================================ KRU */
function crewStats(mk) {
  const st = {};
  A.data.fees.forEach((f) => {
    const o = A.idx.order[f.orderId];
    if (!o || effStatus(o) === ST.BATAL || (mk && monthKey(o.tglAcara) !== mk)) return;
    const s = st[f.kruId] = st[f.kruId] || { n: 0, fee: 0, kasbon: 0 };
    s.n++; s.fee += num(f.fee); s.kasbon += num(f.kasbon);
  });
  return st;
}
function monthOptions(cur) {
  const ks = A.data.orders.map((o) => monthKey(o.tglAcara)).filter(Boolean);
  let min = ks.length ? ks.reduce((a, b) => (a < b ? a : b)) : monthKey(todayYmd());
  const max = monthAdd(monthKey(todayYmd()), 3), out = [];
  if (min < monthAdd(max, -36)) min = monthAdd(max, -36);
  for (let m = max; m >= min; m = monthAdd(m, -1)) out.push(`<option value="${m}"${m === cur ? ' selected' : ''}>${esc(monthLabel(m))}</option>`);
  return out.join('');
}
AV.kru = function () {
  const mk = A.kf.bulan, st = crewStats(mk);
  const crew = A.data.crew.slice().sort((a, b) => (b.aktif - a.aktif) || a.nama.localeCompare(b.nama));
  const tot = Object.values(st).reduce((t, s) => ({ fee: t.fee + s.fee, kasbon: t.kasbon + s.kasbon }), { fee: 0, kasbon: 0 });
  return headHtml('Pengelolaan Kru', 'Kelola status aktif, jumlah penugasan, fee, dan kasbon tim instalasi dekorasi.', `<button type="button" class="button primary admin" data-act="kru-add">${ic('plus', 'sm')} Tambah Kru</button>`) +
    `<div class="grid-side narrow"><div class="panel"><div class="panel-head"><div class="panel-title">Daftar Kru Lapangan</div><label class="d-flex align-items-center gap-2 small muted a-form">Periode <select class="field" data-kf="bulan" style="width:auto">${monthOptions(mk)}</select></label></div>
      <div class="tbl-wrap"><table class="a-table stackable"><thead><tr><th>Nama Kru</th><th>Status Aktif</th><th class="c">Jumlah Acara</th><th class="r">Total Fee</th><th class="r">Total Kasbon</th><th class="r">Aksi</th></tr></thead><tbody>
      ${crew.map((k) => { const s = st[k.id] || { n: 0, fee: 0, kasbon: 0 }; return `<tr class="${k.aktif ? '' : 'muted-row'}"><td class="cell-cell-lead" data-label=""><div class="strong">${esc(k.nama)}</div><div class="sub">${esc(k.peran || '–')}</div></td>
        <td data-label="Status Aktif"><span class="switch"><input type="checkbox" data-kru-toggle="${attr(k.id)}"${k.aktif ? ' checked' : ''} aria-label="Status aktif ${attr(k.nama)}"><span></span></span></td>
        <td class="c num" data-label="Jumlah Acara">${s.n} acara</td><td class="r num" data-label="Total Fee">${rp(s.fee)}</td><td class="r num${s.kasbon ? ' text-gold' : ''}" data-label="Total Kasbon" style="font-weight:${s.kasbon ? 600 : 400}">${rp(s.kasbon)}</td>
        <td class="r" data-label="Aksi"><div class="row-actions"><button type="button" class="mini-btn" data-act="kru-edit" data-id="${attr(k.id)}" title="Edit" aria-label="Edit ${attr(k.nama)}">${ic('pencil', 'sm')}</button><button type="button" class="mini-btn" data-act="kru-hist" data-id="${attr(k.id)}" title="Riwayat penugasan" aria-label="Riwayat ${attr(k.nama)}">${ic('scroll-text', 'sm')}</button><button type="button" class="mini-btn danger" data-act="kru-del" data-id="${attr(k.id)}" title="Hapus" aria-label="Hapus ${attr(k.nama)}">${ic('trash-2', 'sm')}</button></div></td></tr>`; }).join('')}
      </tbody></table></div></div>
    <div class="panel panel-pad crew-sum sticky-side"><div class="panel-title mb-1">Ringkasan Kru</div><div class="small muted">${esc(monthLabel(mk))}</div>
      <div class="blk d-flex justify-content-between align-items-center"><div><div class="small muted">Kru Aktif</div><div class="big">${A.data.crew.filter((k) => k.aktif).length} dari ${A.data.crew.length}</div></div><div class="sync-ic">${ic('users')}</div></div>
      <div class="blk"><div class="small muted">Total Fee Bulan Ini</div><div class="big">${rp(tot.fee)}</div></div>
      <div class="blk"><div class="small muted">Total Kasbon</div><div class="big gold">${rp(tot.kasbon)}</div><div class="tiny muted mt-1">Mode kasbon: ${aset().MODE_KASBON === 'potong' ? 'memotong fee kru' : 'menambah biaya pemasangan'}</div></div></div></div>`;
};
async function kruToggle(id, val) {
  const k = A.idx.crew[id], prev = k.aktif;
  await optimistic({ apply: () => { k.aktif = val; return () => { k.aktif = prev; }; }, call: () => aapi('adminSaveCrew', { id, nama: k.nama, peran: k.peran, aktif: val }), msg: k.nama + (val ? ' diaktifkan.' : ' dinonaktifkan.') });
}
function kruEdit(id) {
  const k = id ? A.idx.crew[id] : { nama: '', peran: '', aktif: true };
  Modal.open({
    title: id ? 'Edit Kru' : 'Tambah Kru',
    body: `<form id="kForm" class="a-form" novalidate><div class="fgroup"><label class="flabel">Nama Kru</label><input class="field" name="nama" value="${attr(k.nama)}" maxlength="80" required autofocus></div>
      <div class="fgroup"><label class="flabel">Peran</label><input class="field" name="peran" value="${attr(k.peran)}" placeholder="Florist, Teknisi Rangka, Driver…" maxlength="80"></div>
      <label class="d-flex align-items-center gap-2"><span class="switch"><input type="checkbox" name="aktif"${k.aktif ? ' checked' : ''}><span></span></span>Aktif</label>
      <p class="fhint mt-3">Kru tidak memiliki akun login. Fee ditentukan per acara di Formulir Biaya Pemasangan.</p><div class="form-error" id="kErr" hidden></div></form>`,
    footer: '<button type="button" class="button soft admin" data-modal-close>Batal</button><button type="button" class="button primary admin" id="kSave">Simpan</button>',
    onOpen: (w) => {
      const save = async () => {
        const fm = $('#kForm', w), v = formData(fm), btn = $('#kSave', w);
        if ((v.nama || '').length < 2) { const e = $('#kErr', w); e.hidden = false; e.textContent = 'Nama kru wajib diisi.'; return; }
        busy(btn, true);
        try {
          const r = await aapi('adminSaveCrew', { id: id || '', nama: v.nama, peran: v.peran, aktif: fm.aktif.checked });
          const i = A.data.crew.findIndex((x) => x.id === r.data.id);
          if (i >= 0) A.data.crew[i] = r.data; else A.data.crew.push(r.data);
          rebuildIdx(); saveSnap(); Modal.close(); rerenderView(); toast('Data kru tersimpan.');
        } catch (err) { const e = $('#kErr', w); e.hidden = false; e.textContent = err.message; busy(btn, false); }
      };
      $('#kSave', w).addEventListener('click', save);
      $('#kForm', w).addEventListener('submit', (e) => { e.preventDefault(); save(); });
    }
  });
}
async function kruDelete(id) {
  const k = A.idx.crew[id];
  if (A.data.fees.some((f) => f.kruId === id)) { toast(k.nama + ' punya riwayat fee. Nonaktifkan saja agar laporan tetap utuh.', 'info'); return; }
  const ok = await confirmBox({ title: 'Hapus kru?', message: k.nama + ' akan dihapus permanen.', ok: 'Hapus', danger: true });
  if (!ok) return;
  const prev = A.data.crew.slice();
  await optimistic({ apply: () => { A.data.crew = A.data.crew.filter((x) => x.id !== id); return () => { A.data.crew = prev; }; }, call: () => aapi('adminDeleteCrew', id), msg: 'Kru dihapus.' });
}
function kruHistory(id) {
  const k = A.idx.crew[id]; if (!k) return;
  $('#aSearchResults').hidden = true;
  const rows = A.data.fees.filter((f) => f.kruId === id && A.idx.order[f.orderId]).map((f) => ({ f, o: A.idx.order[f.orderId] })).sort((a, b) => (a.o.tglAcara < b.o.tglAcara ? 1 : -1));
  const tf = rows.reduce((s, r) => s + num(r.f.fee), 0), tk = rows.reduce((s, r) => s + num(r.f.kasbon), 0);
  Modal.open({
    title: 'Riwayat ' + k.nama, size: 'lg',
    body: rows.length ? `<div class="tbl-wrap"><table class="a-table stackable"><thead><tr><th>Tanggal Acara</th><th>Pesanan</th><th class="r">Fee</th><th class="r">Kasbon</th></tr></thead><tbody>
      ${rows.map((r) => `<tr class="click" data-act="o-open" data-id="${attr(r.o.id)}"><td class="cell-cell-lead" data-label="">${esc(fmtTgl(r.o.tglAcara, 'med'))}</td><td data-label="Pesanan">${esc(r.o.nama)}<div class="sub mono">${esc(r.o.id)}</div></td><td class="r num" data-label="Fee">${rp(r.f.fee)}</td><td class="r num" data-label="Kasbon">${rp(r.f.kasbon)}</td></tr>`).join('')}
      </tbody><tfoot><tr><td colspan="2" data-label="">${rows.length} acara</td><td class="r num" data-label="Total Fee">${rp(tf)}</td><td class="r num" data-label="Total Kasbon">${rp(tk)}</td></tr></tfoot></table></div>` : `<div class="empty">${ic('users')}Belum ada riwayat penugasan.</div>`,
    footer: '<button type="button" class="button outline admin" data-modal-close>Tutup</button>'
  });
}

/* ================================================================ LAPORAN KEUANGAN */
function reportRange() {
  const f = A.rf;
  if (f.mode === 'rentang' && (f.from || f.to)) return { from: f.from || '0000-01-01', to: f.to || '9999-12-31', label: (f.from ? fmtTgl(f.from, 'med') : 'Awal') + ' – ' + (f.to ? fmtTgl(f.to, 'med') : 'Sekarang'), end: monthKey(f.to || todayYmd()) };
  const mk = f.bulan;
  return { from: mk + '-01', to: mk + '-' + pad2(daysInMonth(mk)), label: monthLabel(mk) + ' (1 – ' + daysInMonth(mk) + ' ' + BLN3[Number(mk.slice(5)) - 1] + ')', end: mk };
}
function reportFilt(o) { const f = A.rf; return (f.jenis === 'Semua' || o.jenisEvent === f.jenis) && (f.ukuran === 'Semua' || o.ukuran === f.ukuran); }
function reportOrders() { const r = reportRange(); return A.data.orders.filter((o) => isRevenue(o) && o.tglAcara >= r.from && o.tglAcara <= r.to && reportFilt(o)).sort((a, b) => (a.tglAcara > b.tglAcara ? 1 : -1)); }
function reportData() {
  const list = reportOrders(), tot = sumFin(list), crew = {}, cat = {};
  list.forEach((o) => {
    const f = fin(o);
    (A.idx.fees[o.id] || []).forEach((x) => { const c = crew[x.kruId] = crew[x.kruId] || { n: 0, fee: 0, kasbon: 0 }; c.n++; c.fee += num(x.fee); c.kasbon += num(x.kasbon); });
    const k = cat[o.jenisEvent] = cat[o.jenisEvent] || { n: 0, omzet: 0, biaya: 0, laba: 0 };
    k.n++; k.omzet += f.omzet; k.biaya += f.total; k.laba += f.laba;
  });
  return { list, tot, crew, cat, range: reportRange() };
}
AV.laporan = function () {
  const f = A.rf, R = reportData(), t = R.tot, potong = aset().MODE_KASBON === 'potong';
  const margin = t.omzet ? Math.round(t.laba / t.omzet * 1000) / 10 : 0;
  const prevMk = monthAdd(R.range.end, -1), prevOmzet = sumFin(A.data.orders.filter((o) => isRevenue(o) && monthKey(o.tglAcara) === prevMk && reportFilt(o))).omzet;
  const series = revenueSeries(R.range.end, 6, reportFilt);
  A._repSeries = series;
  const noCost = R.list.filter((o) => !fin(o).hasCost && o.tglAcara <= todayYmd()).length;
  const crewRows = Object.keys(R.crew).map((id) => ({ id, k: A.idx.crew[id] || { nama: id }, s: R.crew[id] })).sort((a, b) => b.s.fee - a.s.fee);
  const ct = crewRows.reduce((s, r) => ({ n: s.n + r.s.n, fee: s.fee + r.s.fee, kas: s.kas + r.s.kasbon }), { n: 0, fee: 0, kas: 0 });
  return headHtml('Laporan Keuangan', 'Ringkasan omzet, biaya operasional, fee kru, kasbon, dan laba bersih per periode.',
      `<button type="button" class="button outline admin" data-act="r-excel">${ic('file-spreadsheet', 'sm')} Unduh Excel</button><button type="button" class="button outline admin" data-act="r-pdf">${ic('file-text', 'sm')} Unduh PDF</button>`) +
    `<div class="panel a-form d-flex gap-3 align-items-end flex-wrap" style="padding:14px 18px;margin-bottom:20px">
      <span class="d-flex align-items-center gap-2 small muted" style="padding-bottom:10px">${ic('filter', 'sm')} Filter</span>
      <div class="fgroup mb-0"><span class="flabel">Periode</span><div class="seg admin" style="min-width:200px">${[['bulan', 'Bulanan'], ['rentang', 'Rentang']].map((x) => `<button type="button" class="${f.mode === x[0] ? 'active' : ''}" data-act="rf-mode" data-v="${x[0]}">${x[1]}</button>`).join('')}</div></div>
      ${f.mode === 'bulan' ? `<div class="fgroup mb-0"><label class="flabel">Bulan</label><select class="field" data-rf="bulan">${monthOptions(f.bulan)}</select></div>`
        : `<div class="fgroup mb-0"><label class="flabel">Rentang Tanggal Acara</label><div class="range"><input class="field" type="date" data-rf="from" value="${attr(f.from)}" aria-label="Dari"><span>–</span><input class="field" type="date" data-rf="to" value="${attr(f.to)}" aria-label="Sampai"></div></div>`}
      <div class="fgroup mb-0"><label class="flabel">Jenis Acara</label><select class="field" data-rf="jenis">${['Semua'].concat(aset().KATEGORI || []).map((x) => `<option${f.jenis === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
      <div class="fgroup mb-0"><label class="flabel">Ukuran Dekorasi</label><select class="field" data-rf="ukuran">${[['Semua', 'Semua Ukuran'], ['4-5 m', '4–5 m'], ['6 m', '6 m']].map((x) => `<option value="${attr(x[0])}"${f.ukuran === x[0] ? ' selected' : ''}>${esc(x[1])}</option>`).join('')}</select></div>
      <span class="small muted" style="padding-bottom:10px;margin-left:auto">${esc(R.range.label)}</span></div>
    ${noCost ? `<div class="banner gold mb-3">${ic('info')}<span><b>${noCost} pesanan</b> yang sudah terlaksana pada periode ini belum memiliki data biaya pemasangan — laba bersihnya masih sama dengan omzet. Klik baris pesanan lalu “Isi Biaya”.</span></div>` : ''}
    <div class="kpis five">
      ${kpi('Total Omzet', 'banknote', rp(t.omzet), f.mode === 'bulan' ? trend(pct(t.omzet, prevOmzet)) : R.list.length + ' pesanan', '', (pct(t.omzet, prevOmzet) || 0) >= 0 ? 'up' : 'down')}
      ${kpi('Total Fee Kru', 'users', rp(t.fee), ct.n + ' penugasan kru • ' + R.list.length + ' acara')}
      ${kpi('Total Biaya Operasional', 'truck', rp(t.ops), 'Bunga, bensin & lain-lain')}
      ${kpi('Total Kasbon', 'hand-coins', rp(t.kasbon), potong ? 'Potongan langsung fee kru' : 'Menambah biaya pemasangan')}
      ${kpi('Total Laba Bersih', 'wallet', rp(t.laba), 'Margin bersih ' + String(margin).replace('.', ',') + '%', 'dark')}
    </div>
    ${chartPanel('repChart', 'Perbandingan Omzet & Laba Bersih', 'Tren 6 bulan terakhir hingga ' + monthLabel(R.range.end) + ' (filter jenis & ukuran diterapkan)', series)}
    <div class="panel mt-4"><div class="panel-head"><div><div class="panel-title">Rincian Keuangan per Pesanan</div><div class="small muted">Klik baris untuk melihat rincian fee & kasbon per kru.</div></div><span class="status done plain">Menampilkan ${R.list.length} pesanan</span></div>
      ${R.list.length ? `<div class="tbl-wrap"><table class="a-table stackable"><thead><tr><th></th><th>ID Pesanan</th><th>Klien &amp; Acara</th><th>Tanggal</th><th class="r">Omzet</th><th class="r">Fee Kru</th><th class="r">Biaya Ops</th><th class="r">Kasbon</th><th class="r">Laba Bersih</th></tr></thead><tbody>
      ${R.list.map((o) => { const x = fin(o), open = !!f.open[o.id]; return `<tr class="click" data-act="r-expand" data-id="${attr(o.id)}" aria-expanded="${open}"><td data-label="" style="width:36px">${ic(open ? 'chevron-up' : 'chevron-down', 'sm')}</td>
        <td class="cell-cell-lead mono strong" data-label="ID">${esc(o.id)}</td><td data-label="Klien"><div class="strong">${esc(o.nama)}</div><div class="sub">${esc(o.jenisEvent)} • ${esc(o.ukuran)} • ${esc(BUNGA_SHORT[o.bunga] || o.bunga)}</div></td>
        <td data-label="Tanggal">${esc(fmtTgl(o.tglAcara, 'med'))}</td><td class="r num" data-label="Omzet">${rp(x.omzet)}</td><td class="r num" data-label="Fee Kru">${rp(x.fee)}</td><td class="r num" data-label="Biaya Ops">${rp(x.ops)}</td><td class="r num" data-label="Kasbon">${rp(x.kasbon)}</td>
        <td class="r num strong" data-label="Laba Bersih" style="color:${x.laba < 0 ? 'var(--danger)' : 'var(--text)'}">${rp(x.laba)}${x.hasCost ? '' : (o.tglAcara <= todayYmd() ? '<div class="sub" style="color:var(--gold-ink)">biaya belum diisi</div>' : '<div class="sub">belum terlaksana</div>')}</td></tr>
        ${open ? `<tr class="expand"><td colspan="9" data-label=""><div class="inner-table"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2" style="padding:8px 0"><b class="small">${ic('users', 'sm')} Rincian Fee &amp; Kasbon Kru — ${esc(o.id)}</b><button type="button" class="mini-btn" data-act="o-costs" data-id="${attr(o.id)}">${ic('pencil', 'sm')} ${x.hasCost ? 'Ubah' : 'Isi'} Biaya</button></div>
          ${(A.idx.fees[o.id] || []).length ? `<table class="a-table"><thead><tr><th>Nama Kru</th><th>Peran</th><th class="r">Fee Kotor</th><th class="r">Kasbon</th><th class="r">${potong ? 'Fee Bersih Dibayar' : 'Total ke Kru'}</th></tr></thead><tbody>
          ${(A.idx.fees[o.id] || []).map((y) => { const k = A.idx.crew[y.kruId] || { nama: y.kruId }; return `<tr><td>${esc(k.nama)}</td><td class="muted">${esc(k.peran || '')}</td><td class="r num">${rp(y.fee)}</td><td class="r num${num(y.kasbon) ? ' text-danger-x' : ''}">${num(y.kasbon) ? '- ' + rp(y.kasbon) : 'Rp 0'}</td><td class="r num strong">${rp(potong ? num(y.fee) - num(y.kasbon) : num(y.fee) + num(y.kasbon))}</td></tr>`; }).join('')}</tbody></table>` : '<div class="small muted" style="padding:8px 0">Belum ada kru tercatat.</div>'}
          <div class="small muted" style="padding:8px 0">Bunga ${rp(x.bunga)} • Bensin ${rp(x.bensin)} • Lain-lain ${rp(x.lain)}${(A.idx.cost[o.id] || {}).ketLain ? ' • ' + esc(A.idx.cost[o.id].ketLain) : ''}</div></div></td></tr>` : ''}`; }).join('')}
      </tbody><tfoot><tr><td colspan="4" data-label="">Total Keseluruhan (${R.list.length} Pesanan)</td><td class="r num" data-label="Omzet">${rp(t.omzet)}</td><td class="r num" data-label="Fee Kru">${rp(t.fee)}</td><td class="r num" data-label="Biaya Ops">${rp(t.ops)}</td><td class="r num" data-label="Kasbon">${rp(t.kasbon)}</td><td class="r num" data-label="Laba Bersih">${rp(t.laba)}</td></tr></tfoot></table></div>` : `<div class="empty">${ic('chart-column')}<h3>Tidak ada pesanan terkonfirmasi/selesai</h3><p>Ubah periode atau filter.</p></div>`}
    </div>
    <div class="grid-2 mt-4">
      <div class="panel"><div class="panel-head"><div><div class="panel-title">Rekap per Kru</div><div class="small muted">Jumlah acara, total fee, kasbon${potong ? ', dan fee bersih' : ''}.</div></div></div>
        ${crewRows.length ? `<div class="tbl-wrap"><table class="a-table stackable"><thead><tr><th>Nama Kru</th><th class="c">Jumlah Acara</th><th class="r">Total Fee</th><th class="r">Total Kasbon</th><th class="r">${potong ? 'Fee Bersih' : 'Total Diterima'}</th></tr></thead><tbody>
        ${crewRows.map((r) => `<tr class="click" data-act="kru-hist" data-id="${attr(r.id)}"><td class="cell-cell-lead strong" data-label="">${esc(r.k.nama)}</td><td class="c num" data-label="Acara">${r.s.n} Acara</td><td class="r num" data-label="Total Fee">${rp(r.s.fee)}</td><td class="r num${r.s.kasbon ? ' text-danger-x' : ''}" data-label="Kasbon">${r.s.kasbon ? '- ' + rp(r.s.kasbon) : 'Rp 0'}</td><td class="r num strong" data-label="Bersih">${rp(potong ? r.s.fee - r.s.kasbon : r.s.fee + r.s.kasbon)}</td></tr>`).join('')}
        </tbody><tfoot><tr><td data-label="">Total Rekap Kru</td><td class="c num" data-label="Penugasan">${ct.n} Penugasan</td><td class="r num" data-label="Fee">${rp(ct.fee)}</td><td class="r num text-danger-x" data-label="Kasbon">- ${rp(ct.kas)}</td><td class="r num" data-label="Bersih">${rp(potong ? ct.fee - ct.kas : ct.fee + ct.kas)}</td></tr></tfoot></table></div>` : `<div class="empty">Belum ada data fee kru.</div>`}</div>
      <div class="panel"><div class="panel-head"><div><div class="panel-title">Ringkasan per Kategori</div><div class="small muted">Omzet, biaya, dan laba tiap jenis acara.</div></div></div>
        ${Object.keys(R.cat).length ? `<div class="tbl-wrap"><table class="a-table stackable"><thead><tr><th>Jenis Acara</th><th class="c">Jumlah</th><th class="r">Omzet</th><th class="r">Biaya</th><th class="r">Laba</th><th class="r">Margin</th></tr></thead><tbody>
        ${Object.keys(R.cat).sort((a, b) => R.cat[b].omzet - R.cat[a].omzet).map((k) => { const c = R.cat[k]; return `<tr><td class="cell-cell-lead strong" data-label="">${esc(k)}</td><td class="c num" data-label="Jumlah">${c.n}</td><td class="r num" data-label="Omzet">${rp(c.omzet)}</td><td class="r num" data-label="Biaya">${rp(c.biaya)}</td><td class="r num strong" data-label="Laba">${rp(c.laba)}</td><td class="r num" data-label="Margin">${c.omzet ? Math.round(c.laba / c.omzet * 100) : 0}%</td></tr>`; }).join('')}
        </tbody></table></div>` : `<div class="empty">Tidak ada data.</div>`}</div>
    </div>`;
};
AV.laporan.after = function () { drawRevenueChart('repChart', A._repSeries); };

/* ---------------------------------------------------------------- ekspor Excel & PDF (dibuat di browser, tanpa kuota GAS) */
function reportFileBase() { const r = reportRange(); return 'Laporan-DNCK-' + (A.rf.mode === 'bulan' ? A.rf.bulan : (A.rf.from || 'awal') + '_' + (A.rf.to || 'kini')); }
async function exportExcel(btn) {
  busy(btn, true);
  try {
    await loadScript(CDN.xlsx);
    const R = reportData(), t = R.tot, potong = aset().MODE_KASBON === 'potong', wb = XLSX.utils.book_new();
    const sheet = (rows, widths) => { const ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = widths.map((w) => ({ wch: w })); return ws; };
    XLSX.utils.book_append_sheet(wb, sheet([
      ['LAPORAN KEUANGAN DNCK DECORATION'], ['Periode', R.range.label], ['Filter', 'Jenis: ' + A.rf.jenis + ' | Ukuran: ' + A.rf.ukuran], ['Mode kasbon', potong ? 'Memotong fee kru' : 'Menambah biaya pemasangan (rumus PRD)'], [],
      ['Total Omzet', t.omzet], ['Total Fee Kru', t.fee], ['Total Kasbon', t.kasbon], ['Total Biaya Operasional', t.ops], ['Total Biaya Pemasangan', t.total], ['Laba Bersih', t.laba], ['Margin Bersih (%)', t.omzet ? Math.round(t.laba / t.omzet * 1000) / 10 : 0], ['Jumlah Pesanan', R.list.length]
    ], [28, 50]), 'Ringkasan');
    XLSX.utils.book_append_sheet(wb, sheet([['ID Pesanan', 'Tanggal Acara', 'Klien', 'Jenis Acara', 'Ukuran', 'Jenis Bunga', 'Model', 'Omzet', 'Fee Kru', 'Kasbon', 'Biaya Bunga', 'Biaya Bensin', 'Biaya Lain', 'Total Biaya', 'Laba Bersih', 'Status']]
      .concat(R.list.map((o) => { const x = fin(o); return [o.id, o.tglAcara, o.nama, o.jenisEvent, o.ukuran, o.bunga, o.modelNama, x.omzet, x.fee, x.kasbon, x.bunga, x.bensin, x.lain, x.total, x.laba, o.status]; }))
      .concat([['TOTAL', '', '', '', '', '', '', t.omzet, t.fee, t.kasbon, t.bunga, t.bensin, t.lain, t.total, t.laba, '']]), [20, 12, 24, 14, 8, 18, 26, 14, 12, 12, 12, 12, 12, 14, 14, 14]), 'Rincian Pesanan');
    const feeRows = [];
    R.list.forEach((o) => (A.idx.fees[o.id] || []).forEach((y) => { const k = A.idx.crew[y.kruId] || { nama: y.kruId, peran: '' }; feeRows.push([o.id, o.tglAcara, o.nama, k.nama, k.peran, num(y.fee), num(y.kasbon), potong ? num(y.fee) - num(y.kasbon) : num(y.fee) + num(y.kasbon)]); }));
    XLSX.utils.book_append_sheet(wb, sheet([['ID Pesanan', 'Tanggal Acara', 'Klien', 'Nama Kru', 'Peran', 'Fee Acara', 'Kasbon', potong ? 'Fee Bersih' : 'Total ke Kru']].concat(feeRows), [20, 12, 24, 20, 22, 12, 12, 14]), 'Fee Kru');
    XLSX.utils.book_append_sheet(wb, sheet([['Nama Kru', 'Jumlah Acara', 'Total Fee', 'Total Kasbon', potong ? 'Fee Bersih' : 'Total Diterima']].concat(Object.keys(R.crew).map((id) => { const s = R.crew[id], k = A.idx.crew[id] || { nama: id }; return [k.nama, s.n, s.fee, s.kasbon, potong ? s.fee - s.kasbon : s.fee + s.kasbon]; })), [22, 14, 14, 14, 16]), 'Rekap Kru');
    XLSX.utils.book_append_sheet(wb, sheet([['Jenis Acara', 'Jumlah', 'Omzet', 'Biaya', 'Laba', 'Margin (%)']].concat(Object.keys(R.cat).map((k) => { const c = R.cat[k]; return [k, c.n, c.omzet, c.biaya, c.laba, c.omzet ? Math.round(c.laba / c.omzet * 100) : 0]; })), [18, 10, 14, 14, 14, 10]), 'Per Kategori');
    XLSX.writeFile(wb, reportFileBase() + '.xlsx');
    toast('File Excel diunduh.');
  } catch (e) { toast(e.message, 'error'); }
  busy(btn, false);
}
const ascii = (s) => String(s === undefined || s === null ? '' : s).replace(/[–—]/g, '-').replace(/[•]/g, '|').replace(/[“”]/g, '"').replace(/[^\x20-\x7E]/g, '');
async function exportPdf(btn) {
  busy(btn, true);
  try {
    await loadScript(CDN.jspdf); await loadScript(CDN.autotable);
    const R = reportData(), t = R.tot, potong = aset().MODE_KASBON === 'potong';
    const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const G = [47, 74, 58], W = doc.internal.pageSize.getWidth();
    doc.setFillColor(...G); doc.rect(0, 0, W, 64, 'F');
    doc.setTextColor(255, 253, 249); doc.setFont('times', 'bold'); doc.setFontSize(20); doc.text('DNCK DECORATION', 36, 30);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text(ascii('Laporan Keuangan - ' + R.range.label + ' | Jenis: ' + A.rf.jenis + ' | Ukuran: ' + A.rf.ukuran), 36, 48);
    doc.text(ascii('Dicetak ' + fmtDT(new Date().toISOString())), W - 36, 48, { align: 'right' });
    doc.setTextColor(43, 43, 43);
    const cards = [['Total Omzet', t.omzet], ['Total Fee Kru', t.fee], ['Biaya Operasional', t.ops], ['Total Kasbon', t.kasbon], ['Laba Bersih', t.laba]];
    const cw = (W - 72 - 4 * 10) / 5;
    cards.forEach((c, i) => {
      const x = 36 + i * (cw + 10);
      doc.setFillColor(...(i === 4 ? G : [247, 243, 236])); doc.roundedRect(x, 80, cw, 52, 8, 8, 'F');
      doc.setTextColor(...(i === 4 ? [255, 253, 249] : [107, 107, 99])); doc.setFontSize(9); doc.text(c[0], x + 10, 98);
      doc.setTextColor(...(i === 4 ? [255, 253, 249] : [43, 43, 43])); doc.setFontSize(13); doc.setFont('helvetica', 'bold'); doc.text(ascii(rp(c[1])), x + 10, 120); doc.setFont('helvetica', 'normal');
    });
    const head = { fillColor: [241, 237, 230], textColor: [107, 107, 99], fontStyle: 'bold', fontSize: 8 };
    doc.autoTable({ startY: 150, head: [['ID Pesanan', 'Tanggal', 'Klien & Acara', 'Omzet', 'Fee Kru', 'Biaya Ops', 'Kasbon', 'Laba Bersih']],
      body: R.list.map((o) => { const x = fin(o); return [o.id, fmtTgl(o.tglAcara, 'med'), ascii(o.nama + ' (' + o.jenisEvent + ', ' + o.ukuran + ')'), ascii(rp(x.omzet)), ascii(rp(x.fee)), ascii(rp(x.ops)), ascii(rp(x.kasbon)), ascii(rp(x.laba))]; }),
      foot: [['Total', '', R.list.length + ' pesanan', ascii(rp(t.omzet)), ascii(rp(t.fee)), ascii(rp(t.ops)), ascii(rp(t.kasbon)), ascii(rp(t.laba))]],
      headStyles: head, footStyles: { fillColor: G, textColor: [255, 253, 249], fontStyle: 'bold' }, styles: { fontSize: 8.5, cellPadding: 5 }, columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right' } }, margin: { left: 36, right: 36 } });
    const crewBody = Object.keys(R.crew).map((id) => { const s = R.crew[id], k = A.idx.crew[id] || { nama: id }; return [ascii(k.nama), s.n + ' acara', ascii(rp(s.fee)), ascii(rp(s.kasbon)), ascii(rp(potong ? s.fee - s.kasbon : s.fee + s.kasbon))]; });
    const catBody = Object.keys(R.cat).map((k) => { const c = R.cat[k]; return [ascii(k), c.n, ascii(rp(c.omzet)), ascii(rp(c.laba)), (c.omzet ? Math.round(c.laba / c.omzet * 100) : 0) + '%']; });
    let ySide = doc.lastAutoTable.finalY + 22;
    if (ySide > doc.internal.pageSize.getHeight() - 140) { doc.addPage(); ySide = 40; }
    const right = { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } };
    doc.autoTable({ startY: ySide, head: [['Rekap per Kru', 'Jumlah', 'Total Fee', 'Total Kasbon', potong ? 'Fee Bersih' : 'Total Diterima']], body: crewBody.length ? crewBody : [['-', '', '', '', '']], headStyles: head, styles: { fontSize: 8.5 }, margin: { left: 36, right: W / 2 + 8 }, columnStyles: right });
    doc.autoTable({ startY: ySide, head: [['Per Kategori', 'Jumlah', 'Omzet', 'Laba', 'Margin']], body: catBody.length ? catBody : [['-', '', '', '', '']], headStyles: head, styles: { fontSize: 8.5 }, margin: { left: W / 2 + 8, right: 36 }, columnStyles: right });
    const pages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pages; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(138, 137, 128); doc.text(ascii('Rumus: Total Biaya = Fee Kru' + (potong ? '' : ' + Kasbon') + ' + Bunga + Bensin + Lain-lain | Laba Bersih = Harga Dekorasi - Total Biaya'), 36, doc.internal.pageSize.getHeight() - 18); doc.text(i + ' / ' + pages, W - 36, doc.internal.pageSize.getHeight() - 18, { align: 'right' }); }
    const blob = doc.output('blob'), url = URL.createObjectURL(blob), name = reportFileBase() + '.pdf';
    Modal.open({
      title: 'Pratinjau PDF', size: 'xl', body: '<iframe class="pdf-frame" src="' + url + '" title="Pratinjau laporan PDF"></iframe>',
      footer: '<button type="button" class="button soft admin" data-modal-close>Tutup</button><button type="button" class="button primary admin" id="pdfDl">' + ic('download', 'sm') + ' Unduh PDF</button>',
      onOpen: (w) => { $('#pdfDl', w).addEventListener('click', () => downloadBlob(blob, name)); },
      onClose: () => setTimeout(() => URL.revokeObjectURL(url), 1000)
    });
  } catch (e) { toast(e.message, 'error'); }
  busy(btn, false);
}

/* ================================================================ PENGATURAN */
const SET_TABS = [['rekening', 'Rekening & Kontak'], ['jadwal', 'Kuota & Jadwal'], ['kategori', 'Kategori Event'], ['notifikasi', 'Notifikasi'], ['profil', 'Profil Usaha'], ['keuangan', 'Keuangan'], ['keamanan', 'Keamanan & Data']];
function sdInit() { const s = aset(), d = {}; ['NAMA_BANK', 'NO_REKENING', 'ATAS_NAMA', 'WA_ADMIN', 'KUOTA_HARIAN', 'DURASI_HOLD_JAM', 'JEDA_BLOK_HARI', 'NOMINAL_DP', 'MIN_HARI_PESAN', 'KATEGORI_EVENT', 'EMAIL_ADMIN', 'NOTIF_PESANAN_BARU', 'NOTIF_KONFIRMASI', 'MODE_KASBON', 'ALAMAT_STUDIO', 'JAM_OPERASIONAL', 'INSTAGRAM', 'DESKRIPSI_USAHA', 'MAPS_QUERY'].forEach((k) => { d[k] = s[k] === undefined ? '' : s[k]; }); return d; }
function sdDirty() { const s = sdInit(); return Object.keys(A.sd).some((k) => String(A.sd[k]) !== String(s[k])); }
function sInput(k, label, o) {
  o = o || {};
  return `<div class="fgroup"><label class="flabel" for="sd_${k}">${esc(label)}</label>${o.area ? `<textarea class="field" id="sd_${k}" data-sd="${k}" rows="${o.rows || 3}">${esc(A.sd[k])}</textarea>` : `<input class="field" id="sd_${k}" data-sd="${k}" value="${attr(A.sd[k])}"${o.type ? ' type="' + o.type + '"' : ''}${o.num ? ' inputmode="numeric"' : ''} placeholder="${attr(o.ph || '')}">`}${o.hint ? `<span class="fhint">${esc(o.hint)}</span>` : ''}</div>`;
}
function numStep(k, label, hint, unit) {
  return `<div class="fgroup"><label class="flabel" for="sd_${k}">${esc(label)}</label><div class="stepper-num"><button type="button" data-act="sd-step" data-k="${k}" data-n="-1" aria-label="Kurangi">${ic('minus', 'sm')}</button><input id="sd_${k}" data-sd="${k}" inputmode="numeric" value="${attr(A.sd[k])}"><span class="small muted" style="padding-right:6px">${esc(unit || '')}</span><button type="button" data-act="sd-step" data-k="${k}" data-n="1" aria-label="Tambah">${ic('plus', 'sm')}</button></div><span class="fhint">${esc(hint)}</span></div>`;
}
AV.pengaturan = function () {
  if (!A.sd) A.sd = sdInit();
  const t = A.setTab, s = A.sd;
  let body = '';
  if (t === 'rekening') body = `<div class="panel set-card a-form"><div class="d-flex justify-content-between align-items-start gap-2"><h3>Informasi Rekening &amp; Kontak</h3><span class="status ok">Aktif</span></div><p class="muted">Rekening utama yang ditampilkan kepada klien saat melakukan pembayaran DP atau pelunasan.</p>
      <div class="field-grid">${sInput('NAMA_BANK', 'Nama Bank', { ph: 'Bank Central Asia (BCA)' })}${sInput('NO_REKENING', 'Nomor Rekening', { num: true })}${sInput('ATAS_NAMA', 'Atas Nama')}${sInput('WA_ADMIN', 'Nomor WA Admin', { ph: '0812…', hint: 'Disimpan di Script Properties. Tujuan tombol WhatsApp klien.' })}</div></div>`;
  if (t === 'jadwal') body = `<div class="panel set-card a-form"><h3>Kuota &amp; Jadwal Instalasi</h3><p class="muted">Atur kapasitas maksimal tim instalasi per hari dan aturan pemblokiran tanggal kalender.</p>
      <div class="field-grid three">${numStep('KUOTA_HARIAN', 'Kuota Harian', 'Maksimal slot pemasangan per hari', 'slot')}${numStep('DURASI_HOLD_JAM', 'Durasi Hold', 'Batas waktu tunggu pembayaran DP', 'jam')}${numStep('JEDA_BLOK_HARI', 'Jeda Blok Kalender', 'Blok kalender H-n sampai H', 'hari')}</div>
      <div class="field-grid">${sInput('NOMINAL_DP', 'Nominal DP Standar (Rp)', { num: true, hint: 'Ditampilkan ke klien setelah memesan.' })}${numStep('MIN_HARI_PESAN', 'Minimal Jarak Pemesanan', 'Hari antara hari ini dan tanggal pemasangan', 'hari')}</div></div>`;
  if (t === 'kategori') {
    const cats = String(s.KATEGORI_EVENT).split(',').map((x) => x.trim()).filter(Boolean);
    body = `<div class="panel set-card a-form"><h3>Kategori Event</h3><p class="muted">Dipakai di galeri, filter, dan formulir pemesanan klien.</p>
      <div class="d-flex flex-wrap gap-2 mb-3">${cats.map((c) => `<span class="cat-chip">${ic(CAT_ICON[c] || 'sparkle', 'sm')} ${esc(c)}<button type="button" data-act="cat-del" data-v="${attr(c)}" aria-label="Hapus ${attr(c)}">${ic('x', 'sm')}</button></span>`).join('')}</div>
      <div class="d-flex gap-2" style="max-width:460px"><input class="field" id="catNew" placeholder="Kategori baru, mis. Aqiqah" maxlength="40"><button type="button" class="button outline admin" data-act="cat-add">${ic('plus', 'sm')} Tambah</button></div></div>`;
  }
  if (t === 'notifikasi') body = `<div class="panel set-card a-form"><h3>Notifikasi Admin</h3><p class="muted">Kelola alamat email penerima laporan pesanan masuk dan status konfirmasi klien.</p>
      <div class="field-grid"><div>${sInput('EMAIL_ADMIN', 'Email Admin', { type: 'email', ph: 'admin@dnckdecoration.com', hint: 'Kosongkan untuk memakai email pemilik skrip.' })}</div><div>
      ${[['NOTIF_PESANAN_BARU', 'Email pesanan baru', 'Kirim notifikasi setiap ada pesanan galeri/custom masuk.'], ['NOTIF_KONFIRMASI', 'Email konfirmasi DP', 'Kirim ringkasan saat pembayaran dikonfirmasi.']].map((x) => `<div class="toggle-row"><div><b>${x[1]}</b><small>${x[2]}</small></div><span class="switch"><input type="checkbox" data-sd-bool="${x[0]}"${s[x[0]] === true || s[x[0]] === 'true' ? ' checked' : ''} aria-label="${attr(x[1])}"><span></span></span></div>`).join('')}</div></div></div>`;
  if (t === 'profil') body = `<div class="panel set-card a-form"><h3>Profil Usaha</h3><p class="muted">Tampil di Beranda dan halaman Kontak klien.</p>
      ${sInput('DESKRIPSI_USAHA', 'Deskripsi Singkat', { area: true })}<div class="field-grid">${sInput('ALAMAT_STUDIO', 'Alamat Studio')}${sInput('JAM_OPERASIONAL', 'Jam Operasional')}${sInput('INSTAGRAM', 'Username Instagram', { ph: 'dnckdecoration' })}${sInput('MAPS_QUERY', 'Kata Kunci Peta', { hint: 'Nama tempat/alamat untuk Google Maps.' })}</div></div>`;
  if (t === 'keuangan') body = `<div class="panel set-card"><h3>Perhitungan Kasbon</h3><p class="muted">Tentukan bagaimana kasbon kru memengaruhi laba bersih.</p><div class="opt-cards" style="grid-template-columns:1fr 1fr">
      ${[['tambah', 'Kasbon menambah biaya', 'Rumus PRD: Total Biaya = Fee + Kasbon + Bunga + Bensin + Lain-lain.'], ['potong', 'Kasbon memotong fee', 'Kasbon dianggap uang muka fee: Total Biaya = Fee + Bunga + Bensin + Lain-lain; fee bersih = fee − kasbon.']].map((x) => `<button type="button" class="opt-card${s.MODE_KASBON === x[0] ? ' on' : ''}" data-act="sd-kasbon" data-v="${x[0]}" style="min-height:110px"><b>${x[1]}</b><span>${x[2]}</span></button>`).join('')}</div></div>`;
  if (t === 'keamanan') body = `<div class="panel set-card a-form"><h3>Akun Admin</h3><p class="muted">Kata sandi disimpan sebagai hash + salt di Script Properties.</p>
      <form id="credForm" novalidate><div class="field-grid"><div class="fgroup"><label class="flabel">Email / Nama Pengguna</label><input class="field" name="user" value="${attr(aset().ADMIN_USER || A.user)}" autocomplete="username"></div>
      <div class="fgroup"><label class="flabel">Kata Sandi Lama</label><input class="field" type="password" name="old" autocomplete="current-password"></div>
      <div class="fgroup"><label class="flabel">Kata Sandi Baru</label><input class="field" type="password" name="pass" autocomplete="new-password" placeholder="Minimal 8 karakter"></div>
      <div class="fgroup"><label class="flabel">Ulangi Kata Sandi Baru</label><input class="field" type="password" name="pass2" autocomplete="new-password"></div></div>
      <button type="button" class="button primary admin" data-act="cred-save">${ic('key-round', 'sm')} Perbarui Kredensial</button></form></div>
    <div class="panel set-card"><h3>Data &amp; Pemeliharaan</h3><p class="muted">Database: <a href="${attr(aset().SPREADSHEET_URL || '#')}" target="_blank" rel="noopener">buka Google Sheets ${ic('external-link', 'sm')}</a></p>
      <div class="toggle-row"><div><b>Arsipkan pesanan lama</b><small>Pindahkan pesanan Selesai/Dibatalkan sebelum 1 Januari tahun ini ke sheet “Arsip Pemesanan”.</small></div><button type="button" class="button outline admin sm" data-act="arch">${ic('archive', 'sm')} Arsipkan</button></div>
      <div class="toggle-row"><div><b>Hapus data uji</b><small>Hapus pesanan, biaya, dan galeri contoh (ID berawalan UJI-). Lakukan sebelum dipakai klien sungguhan.</small></div><button type="button" class="button danger admin sm" data-act="del-test">${ic('trash-2', 'sm')} Hapus Data Uji</button></div></div>`;
  return headHtml('Pengaturan Sistem', 'Kelola informasi rekening pembayaran, batas kuota harian, jadwal kalender, dan preferensi notifikasi admin.') +
    `<div class="tabs" role="tablist">${SET_TABS.map((x) => `<button type="button" role="tab" class="${t === x[0] ? 'on' : ''}" aria-selected="${t === x[0]}" data-act="set-tab" data-t="${x[0]}">${x[1]}</button>`).join('')}</div>${body}
    ${t !== 'keamanan' ? `<div class="action-bar"><span class="note js-sd-note${sdDirty() ? ' dirty' : ''}">${sdDirty() ? 'Perubahan belum disimpan.' : ''}</span><span class="spacer"></span><button type="button" class="button soft admin" data-act="sd-reset">Batalkan</button><button type="button" class="button primary admin" data-act="sd-save">Simpan Pengaturan</button></div>` : ''}`;
};
function sdMark() { const n = $('.js-sd-note'); if (n) { const d = sdDirty(); n.textContent = d ? 'Perubahan belum disimpan.' : ''; n.classList.toggle('dirty', d); } }
async function sdSave() {
  const prev = JSON.parse(JSON.stringify(A.data.settings)), sd = Object.assign({}, A.sd);
  sd.NOTIF_PESANAN_BARU = String(sd.NOTIF_PESANAN_BARU === true || sd.NOTIF_PESANAN_BARU === 'true');
  sd.NOTIF_KONFIRMASI = String(sd.NOTIF_KONFIRMASI === true || sd.NOTIF_KONFIRMASI === 'true');
  await optimistic({
    apply: () => { Object.assign(A.data.settings, A.sd, { KATEGORI: String(A.sd.KATEGORI_EVENT).split(',').map((x) => x.trim()).filter(Boolean) }); return () => { A.data.settings = prev; }; },
    call: () => aapi('adminSaveSettings', sd),
    ok: (r) => { A.data.settings = r.data; A.sd = null; },
    msg: 'Pengaturan tersimpan.'
  });
}
async function credSave(btn) {
  const v = formData($('#credForm'));
  if (v.pass.length < 8) { toast('Kata sandi baru minimal 8 karakter.', 'error'); return; }
  if (v.pass !== v.pass2) { toast('Ulangi kata sandi baru tidak cocok.', 'error'); return; }
  busy(btn, true);
  try { const r = await aapi('adminChangeCredentials', v.old, v.user, v.pass); A.user = r.data.user; sstore.set('dnck_admin_user', A.user); A.data.settings.ADMIN_USER = r.data.user; $('#credForm').reset(); $('.js-user-name').textContent = A.user; toast('Kredensial admin diperbarui.'); }
  catch (e) { if (e.code !== 'AUTH') toast(e.message, 'error'); }
  busy(btn, false);
}
async function archOrders(btn) {
  const ok = await confirmBox({ title: 'Arsipkan pesanan lama?', message: 'Pesanan Selesai/Dibatalkan dari tahun-tahun sebelumnya akan dipindah ke sheet arsip dan tidak lagi tampil di panel.', ok: 'Arsipkan' });
  if (!ok) return; busy(btn, true);
  try { const r = await aapi('adminArchiveOrders'); toast(r.message); await refreshAdmin(true); } catch (e) { if (e.code !== 'AUTH') toast(e.message, 'error'); }
  busy(btn, false);
}
async function delTest(btn) {
  const ok = await confirmBox({ title: 'Hapus data uji?', message: 'Semua pesanan, biaya, fee, dan galeri dengan ID berawalan UJI- akan dihapus permanen.', ok: 'Hapus Data Uji', danger: true });
  if (!ok) return; busy(btn, true);
  try { const r = await aapi('adminDeleteTestData'); toast(r.data.pesanan + ' pesanan & ' + r.data.galeri + ' foto contoh dihapus.'); await refreshAdmin(true); } catch (e) { if (e.code !== 'AUTH') toast(e.message, 'error'); }
  busy(btn, false);
}

/* ============================================================================
   EVENT DELEGATION & INISIALISASI
   Satu listener per jenis event untuk seluruh aplikasi (ringan & cepat).
   ========================================================================== */
const ACT = {
  /* --- umum & klien */
  'drawer-open': openDrawer, 'drawer-close': closeDrawer, 'theme': toggleTheme,
  'open-admin': () => enterAdmin(), 'exit-admin': () => exitAdmin(), 'cek-status': openStatusCheck, 'boot-retry': retryBoot,
  'cat': (el) => { S.gf.kategori = el.dataset.cat; S.gf.fav = false; if (S.page === 'galeri') renderGalleryParts(); go('galeri', { rerender: true }); },
  'gf': (el) => { const k = el.dataset.k; S.gf[k] = k === 'fav' ? el.dataset.v === 'true' : el.dataset.v; renderGalleryParts(); },
  'gf-reset': () => { S.gf = { kategori: 'Semua', ukuran: 'Semua', bunga: 'Semua', fav: false }; renderGalleryParts(); },
  'fav': (el) => toggleFav(el.dataset.id, el),
  'g-preview': (el) => previewGallery(el.dataset.id),
  'img-preview': (el) => previewImage(el.dataset.src, el.dataset.title),
  'order-model': (el) => startOrderWithModel(el.dataset.id),
  'cal-prev': (el) => calMove(el.dataset.ctx, -1), 'cal-next': (el) => calMove(el.dataset.ctx, 1),
  'cal-pick': (el) => calPick(el.dataset.ctx, el.dataset.d, el),
  'cal-book': () => {
    if (!S.bk) S.bk = loadDraft();
    S.bk.tglAcara = S.calSel;
    const op = eventOptions(S.calSel).find((o) => o.ok); S.bk.opsiPasang = op ? op.opsi : '';
    S.bkMonth = monthKey(S.calSel); delete S.bkErr.tglAcara; delete S.bkErr.opsiPasang; saveDraft();
    S.bkStep = 2; go('pesan', { rerender: true });
  },
  'bk-step': (el) => bkGoStep(Number(el.dataset.n)),
  'bk-next': bkNext, 'bk-back': bkBack, 'bk-submit': (el) => bkSubmit(el),
  'bk-set': (el) => {
    const f = el.dataset.f, v = el.dataset.v;
    setBk(f, v);
    if (f === 'opsiPasang') { const y = window.scrollY; RENDER.pesan(); window.scrollTo(0, y); return; }
    $$('[data-f="' + f + '"]', el.parentNode).forEach((b) => { const on = b.dataset.v === v; b.classList.toggle('active', on); b.setAttribute('aria-checked', on); });
    el.parentNode.classList.remove('is-invalid');
  },
  'bk-mode': (el) => { setBk('jenisModel', el.dataset.v); const y = window.scrollY; RENDER.pesan(); window.scrollTo(0, y); },
  'bk-pick-model': openModelPicker,
  'bk-remove-photo': () => { S.bk.refPhoto = ''; S.bk.refInfo = null; RENDER.pesan(); },
  'faq': (el) => { const it = el.parentNode, open = !it.classList.contains('open'); it.classList.toggle('open', open); el.setAttribute('aria-expanded', open); },
  'copy': async (el) => { const ok = await copyText(el.dataset.text); toast(ok ? 'Nomor rekening disalin.' : 'Gagal menyalin, salin manual ya.', ok ? 'success' : 'error'); },
  'lo-refresh': (el) => refreshLastOrderStatus(el),

  /* --- admin */
  'aside-open': () => $('#adminShell').classList.add('side-open'),
  'aside-close': () => $('#adminShell').classList.remove('side-open'),
  'logout': doLogout, 'refresh-admin': () => refreshAdmin(false), 'bell': toggleBell,
  'toggle-pass': (el) => { const i = $('#lgPass'); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.innerHTML = ic(show ? 'eye-off' : 'eye'); el.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'); },
  'forgot': () => Modal.open({ title: 'Lupa akses admin?', body: '<ol style="padding-left:18px;line-height:1.8"><li>Buka proyek di <b>script.google.com</b>.</li><li>Pilih fungsi <span class="mono">resetAdminPassword</span> lalu klik <b>Run</b>.</li><li>Lihat <b>Execution log</b> untuk kata sandi baru.</li><li>Masuk, lalu ganti kata sandi di Pengaturan › Keamanan.</li></ol>', footer: '<button type="button" class="button primary admin" data-modal-close>Mengerti</button>' }),
  'o-open': (el) => { Modal.close(true); $('#aSearchResults').hidden = true; $('#aBellMenu').hidden = true; ago('order', { id: el.dataset.id }); },
  'o-costs': (el) => { Modal.close(true); $('#aBellMenu').hidden = true; ago('biaya', { id: el.dataset.id || (A.dd && A.dd.id) }); },
  'search-all': () => { A.of.q = $('#aSearch').value; A.of.page = 1; $('#aSearchResults').hidden = true; ago('orders'); },
  'of-page': (el) => { A.of.page = Number(el.dataset.p); refreshOrdersTable(); $('#oTable').scrollIntoView({ block: 'start', behavior: 'smooth' }); },
  'of-reset': () => { A.of = { q: '', status: 'Semua', model: 'Semua', from: '', to: '', page: 1, per: 10 }; rerenderView(); },
  'o-new': newOrderModal,
  'od-opsi': (el) => odOpsi(el.dataset.v), 'od-save': odSave, 'od-confirm': odConfirm, 'od-cancel': odCancel,
  'od-complete': odComplete, 'od-sync': (el) => odSync(el), 'od-edit': odEdit,
  'bc-copy': bcCopyPrev, 'bc-save': bcSave,
  'bc-cancel': () => { const id = A.cd.orderId; A.cd = null; A.cdDirty = false; rerenderView(); toast('Perubahan dibatalkan.', 'info', { duration: 1500 }); void id; },
  'acal-move': (el) => { A.calMonth = monthAdd(A.calMonth, Number(el.dataset.n)); rerenderView(); },
  'acal-today': () => { A.calMonth = monthKey(todayYmd()); A.calSel = todayYmd(); rerenderView(); },
  'acal-pick': (el) => { A.calSel = el.dataset.d; rerenderView(); },
  'ag-view': (el) => { A.gv.view = el.dataset.v; $$('.view-toggle button').forEach((b) => b.classList.toggle('on', b === el)); refreshAgList(); },
  'ag-add': () => agEdit(null), 'ag-edit': (el) => { $('#aSearchResults').hidden = true; agEdit(el.dataset.id); }, 'ag-del': (el) => agDelete(el.dataset.id),
  'kru-add': () => kruEdit(null), 'kru-edit': (el) => kruEdit(el.dataset.id), 'kru-del': (el) => kruDelete(el.dataset.id), 'kru-hist': (el) => kruHistory(el.dataset.id),
  'rf-mode': (el) => { A.rf.mode = el.dataset.v; rerenderView(); },
  'r-expand': (el) => { const id = el.dataset.id; A.rf.open[id] = !A.rf.open[id]; rerenderView(); },
  'r-excel': (el) => exportExcel(el), 'r-pdf': (el) => exportPdf(el),
  'set-tab': (el) => { A.setTab = el.dataset.t; rerenderView(); },
  'sd-step': (el) => { const k = el.dataset.k; const v = Math.max(k === 'MIN_HARI_PESAN' ? 0 : 1, num(A.sd[k]) + Number(el.dataset.n)); A.sd[k] = String(v); const i = $('#sd_' + k); if (i) i.value = v; sdMark(); },
  'sd-kasbon': (el) => { A.sd.MODE_KASBON = el.dataset.v; rerenderView(); },
  'sd-save': sdSave, 'sd-reset': () => { A.sd = null; rerenderView(); },
  'cat-add': () => { const i = $('#catNew'), v = i.value.trim().replace(/,/g, ''); if (!v) return; const cats = String(A.sd.KATEGORI_EVENT).split(',').map((x) => x.trim()).filter(Boolean); if (cats.indexOf(v) >= 0) { toast('Kategori sudah ada.', 'info'); return; } cats.push(v); A.sd.KATEGORI_EVENT = cats.join(', '); rerenderView(); setTimeout(() => { const n = $('#catNew'); n && n.focus(); }, 30); },
  'cat-del': (el) => { const cats = String(A.sd.KATEGORI_EVENT).split(',').map((x) => x.trim()).filter((x) => x && x !== el.dataset.v); if (!cats.length) { toast('Minimal satu kategori.', 'error'); return; } A.sd.KATEGORI_EVENT = cats.join(', '); rerenderView(); },
  'cred-save': (el) => credSave(el), 'arch': (el) => archOrders(el), 'del-test': (el) => delTest(el)
};

function calMove(ctx, n) {
  if (ctx === 'book') {
    const nm = monthAdd(S.bkMonth, n);
    if (nm < monthKey(todayYmd()) || nm > maxMonth()) return;
    S.bkMonth = nm;
    $('.js-bk-title').textContent = monthLabel(S.bkMonth);
    $('.js-bk-grid').innerHTML = calendarGrid(S.bkMonth, S.bk.tglAcara, 'book');
    const nav = $('.js-bk-grid').previousElementSibling.querySelector('.cal-nav'); if (nav) nav.outerHTML = calNav('book', S.bkMonth);
    return;
  }
  const nm = monthAdd(S.calMonth, n);
  if (nm < monthKey(todayYmd()) || nm > maxMonth()) return;
  S.calMonth = nm; refreshCalPage();
}
function calPick(ctx, d, el) {
  if (el.classList.contains('past')) return;
  if (ctx === 'book') { bkPickDate(d); return; }
  if (el.getAttribute('aria-disabled') === 'true') { toast('Tanggal ' + fmtTgl(d, 'med') + (el.classList.contains('na') ? ' terlalu dekat untuk dijadwalkan.' : ' sudah penuh.') + ' Coba tanggal lain.', 'info'); return; }
  S.calSel = d; refreshCalPage();
  if (window.innerWidth < 1024) { const c = $('.js-cal-card'); c && c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
}

/* ---------------------------------------------------------------- listener global */
document.addEventListener('click', (e) => {
  if (!e.target.closest('.a-search')) { const r = $('#aSearchResults'); if (r) r.hidden = true; }
  if (!e.target.closest('.a-bell-wrap')) { const b = $('#aBellMenu'); if (b) b.hidden = true; }
  const go_ = e.target.closest('[data-go]');
  if (go_) { e.preventDefault(); Modal.close(true); if (go_.dataset.go === 'pesan' && S.page !== 'pesan' && !S.bk) S.bk = loadDraft(); go(go_.dataset.go); return; }
  const ag = e.target.closest('[data-ago]');
  if (ag) { e.preventDefault(); Modal.close(true); ago(ag.dataset.ago); return; }
  const a = e.target.closest('[data-act]');
  if (a && ACT[a.dataset.act]) {
    if (a.getAttribute('aria-disabled') === 'true' && a.dataset.act !== 'cal-pick') return;
    e.preventDefault();
    ACT[a.dataset.act](a, e);
  }
});

const refreshOrdersDebounced = debounce(() => { A.of.page = 1; refreshOrdersTable(); }, 160);
const refreshAgDebounced = debounce(refreshAgList, 160);
const searchDebounced = debounce((v) => runSearch(v), 120);
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.bk) {
    if (t.dataset.bk === 'setuju') return;
    let v = t.value;
    if (t.dataset.bk === 'wa') v = onlyDigits(v).replace(/^62/, '').replace(/^0/, '');
    setBk(t.dataset.bk, v);
    return;
  }
  if (t.id === 'aSearch') { searchDebounced(t.value); return; }
  if (t.dataset.of) { A.of[t.dataset.of] = t.value; if (t.dataset.of === 'q') refreshOrdersDebounced(); return; }
  if (t.dataset.gv === 'q') { A.gv.q = t.value; refreshAgDebounced(); return; }
  if (t.dataset.dd && A.dd) {
    const k = t.dataset.dd;
    A.dd[k] = t.dataset.money ? (onlyDigits(t.value) === '' ? '' : Number(onlyDigits(t.value))) : t.value;
    if ((k === 'harga' || k === 'dp') && A.dd.harga !== '') {
      A.dd.pelunasan = Math.max(num(A.dd.harga) - num(A.dd.dp), 0);
      const p = $('[data-dd="pelunasan"]'); if (p && document.activeElement !== p) p.value = fmtNum(A.dd.pelunasan);
    }
    const o = A.idx.order[A.dd.id], n = $('.js-dd-note'); if (n && o) { const d = ddDirty(o); n.textContent = d ? 'Perubahan belum disimpan.' : ''; n.classList.toggle('dirty', d); }
    return;
  }
  if (A.cd && (t.dataset.cdFee || t.dataset.cdKasbon || t.dataset.cd)) {
    if (t.dataset.cdFee) A.cd.crew[t.dataset.cdFee].fee = onlyDigits(t.value) === '' ? '' : Number(onlyDigits(t.value));
    else if (t.dataset.cdKasbon) A.cd.crew[t.dataset.cdKasbon].kasbon = onlyDigits(t.value) === '' ? '' : Number(onlyDigits(t.value));
    else A.cd[t.dataset.cd] = t.dataset.cd === 'ketLain' ? t.value : (onlyDigits(t.value) === '' ? '' : Number(onlyDigits(t.value)));
    updateCostTotals();
    return;
  }
  if (t.dataset.sd && A.sd) { A.sd[t.dataset.sd] = t.value; sdMark(); }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.actChange === 'bk-photo') { onRefPhoto(t); return; }
  if (t.dataset.bk === 'setuju') { setBk('setuju', t.checked); return; }
  if (t.dataset.bk === 'jenisEvent') { setBk('jenisEvent', t.value); return; }
  if (t.dataset.of && t.dataset.of !== 'q') { A.of[t.dataset.of] = t.value; A.of.page = 1; refreshOrdersTable(); return; }
  if (t.dataset.rf) { A.rf[t.dataset.rf] = t.value; rerenderView(); return; }
  if (t.dataset.gv && t.dataset.gv !== 'q') { A.gv[t.dataset.gv] = t.value; refreshAgList(); return; }
  if (t.dataset.kf) { A.kf[t.dataset.kf] = t.value; rerenderView(); return; }
  if (t.dataset.agToggle) { agToggle(t.dataset.id, t.dataset.agToggle, t.checked); return; }
  if (t.dataset.kruToggle) { kruToggle(t.dataset.kruToggle, t.checked); return; }
  if (t.dataset.cdOn && A.cd) {
    const r = A.cd.crew[t.dataset.cdOn]; r.on = t.checked;
    const tr = t.closest('tr'); tr.classList.toggle('on', r.on); tr.classList.toggle('off', !r.on);
    $$('input.field', tr).forEach((i) => { i.disabled = !r.on; });
    if (r.on) { const f = $('[data-cd-fee]', tr); f && f.focus(); }
    updateCostTotals(); return;
  }
  if (t.dataset.sdBool && A.sd) { A.sd[t.dataset.sdBool] = t.checked; sdMark(); }
});
/* format ribuan saat keluar dari input uang */
document.addEventListener('focusout', (e) => { const t = e.target; if (t.dataset && t.dataset.money && t.value) { const d = onlyDigits(t.value); t.value = d === '' ? '' : Number(d).toLocaleString('id-ID'); } });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (Modal.current) { Modal.close(); return; }
    if (!$('#drawer').hidden) { closeDrawer(); return; }
    $('#aSearchResults').hidden = true; $('#aBellMenu').hidden = true; $('#adminShell').classList.remove('side-open');
  }
  if (e.key === 'Enter' && e.target.id === 'aSearch') { ACT['search-all'](); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.day-item[data-act]')) { e.preventDefault(); ACT['o-open'](e.target); }
  if (e.key === '/' && document.body.classList.contains('admin-mode') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); $('#aSearch').focus(); }
});
$('#loginForm').addEventListener('submit', doLogin);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') { saveDraftNow(); return; }
  if (document.body.classList.contains('admin-mode')) { if (A.token && A.data && Date.now() - (A._lastRefresh || 0) > 120000) { A._lastRefresh = Date.now(); refreshAdmin(true); } }
  else if (Date.now() - S.availAt > 60000) refreshPublic();
});
window.addEventListener('scroll', debounce(() => { const f = $('#gFilters'); if (f) f.classList.toggle('stuck', window.scrollY > 60); }, 50), { passive: true });

window.addEventListener('popstate', routeFromHash);

/* ---------------------------------------------------------------- start */
(function init() {
  hydrateIcons(document);
  applyTheme(store.get('dnck_theme', 'light'));
  setWaLinks();
  S.bk = loadDraft();
  if (S.bk.tglAcara) S.bkMonth = monthKey(S.bk.tglAcara);
  const r = currentRoute();
  // Render langsung dari cache (bila ada) → instan; data terbaru menyusul dari API.
  go(r.admin ? 'beranda' : r.page, { noHistory: true, fromRoute: true });
  if (S.ready) idlePrerender();
  if (apiReady()) bootPublic(); else onPublicFail({ message: 'GAS_URL belum diisi.', code: 'CONFIG' });
  if (r.admin) enterAdmin({ view: r.view, params: r.params, fromRoute: true });
})();

