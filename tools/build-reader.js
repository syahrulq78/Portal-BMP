// Mengubah dokumen Word (.docx) menjadi halaman baca ala website yang nyaman di HP.
// Cara pakai:  npm install   lalu   npm run build
// Untuk menambah buku baru: taruh file .docx di folder, lalu tambahkan entri di daftar BOOKS di bawah.
const fs = require('fs');
const path = require('path');
const mammoth = require('mammoth');
const cheerio = require('cheerio');

const ROOT = path.join(__dirname, '..');

// Judul tiap bagian ditulis di sini (nomor diambil dari nama file).
const AUDIT_TITLES = {
  1: 'Executive Summary', 2: 'Strategic Diagnosis & Reputation Assets', 3: 'Reputation Scorecard',
  4: 'Tiga Masalah Terbesar', 5: 'Brand & Reputation Foundation', 6: 'Core Value Proposition',
  7: 'Positioning & Brand Message', 8: 'Target Audience & Stakeholder', 9: 'Decision Journey',
  10: 'Content Funnel: TOFU', 11: 'Content Funnel: MOFU', 12: 'Content Funnel: BOFU',
  13: 'Brand Activation: Experience, Proof & Authority', 14: 'Rencana 90 Hari: Bulan 1',
  15: 'Rencana 90 Hari: Bulan 2', 16: 'Rencana 90 Hari: Bulan 3', 17: 'Budget 90 Hari',
  18: 'Target Dampak 90 Hari', 19: 'Audit Website stiba.ac.id', 20: 'Website Development & Launch Readiness',
  21: 'Perbandingan Lintas Platform', 22: 'Satu Sumber, Satu Ekosistem Distribusi', 23: 'Content Pillars',
  24: 'Public Proof Bank', 25: 'Format Matrix per Social Channel', 26: 'Editorial Operating System',
  27: 'Advocate, Expert & Media Strategy', 28: 'Paid Amplification', 29: 'Brand Activation',
  30: 'Growth Plan: Bulan 1', 31: 'Growth Plan: Bulan 2', 32: 'Growth Plan: Bulan 3',
  33: 'KPI Framework', 34: 'KPI Decision Rules', 35: 'Target Dampak 90 Hari',
  36: 'Budget 90 Hari', 37: 'Top 5 Prioritas', 38: 'Catatan Data & Pengukuran', 39: 'Ringkasan untuk Pimpinan',
};
function folderChapters(dir, titles) {
  return fs.readdirSync(path.join(ROOT, dir))
    .filter(f => f.endsWith('.docx') && !f.startsWith('~$'))
    .map(f => ({ n: parseInt(f.match(/\d+/)[0], 10), f }))
    .sort((a, b) => a.n - b.n)
    .map(({ n, f }) => {
      const num = String(n).padStart(2, '0');
      return { num, title: titles[n] || f.replace(/\.docx$/, ''), sub: 'Bagian ' + num, file: dir + '/' + f };
    });
}

// Materi Ta'rif II: tiap folder materi menjadi satu kelompok di daftar isi.
const T2 = 'buku/tarif-2/';
const TARIF2 = [
  { group: 'Iman kepada Kitab-Kitab', items: [
    ['Tema', 'Pembagian Tema 4 Pertemuan', 'Pembagian Tema.docx', 1],
    ['1', 'Kebutuhan Manusia terhadap Kitab-kitab Allah', 'Pertemuan 1.docx', 1],
    ['2', 'Cara Beriman kepada Kitab-kitab Allah', 'Pertemuan 2.docx', 1],
    ['3', "Keistimewaan Al-Qur'an dan Sikap terhadapnya", 'Pertemuan 3.docx', 1],
    ['4', 'Pembagian Manusia terhadap Kitab-kitab dan Buah Keimanan', 'Pertemuan 4.docx', 1],
    ['+', "Bacaan Tambahan: Al-Qur'an sebagai Sistem Operasi Final Kehidupan", 'Pertemuan 3-AlQuran_Sistem_Operasi_Final.docx', 3],
  ] },
  // PERTEMUAN 7.docx tidak dimuat: isinya sama persis dengan PERTEMUAN 6.docx
  { group: 'As-Sunnah', items: [
    ['1', 'Pengantar dan Pengertian As-Sunnah', 'as-sunnah/PERTEMUAN 1.docx', 0],
    ['2', "Kedudukan As-Sunnah: Setara dengan Al-Qur'an", 'as-sunnah/PERTEMUAN 2.docx', 0],
    ['3', 'Konsekuensi Mengimani Kedudukan Sunnah', 'as-sunnah/PERTEMUAN 3.docx', 0],
    ['4', 'Keutamaan Menghidupkan Sunnah', 'as-sunnah/PERTEMUAN 4.docx', 0],
    ['5', 'Kewajiban Kita terhadap Sunnah', 'as-sunnah/PERTEMUAN 5.docx', 0],
    ['6', "Al-Bid'ah: Lawan As-Sunnah", 'as-sunnah/PERTEMUAN 6.docx', 0],
  ] },
  { group: 'Al-Ghazw Al-Fikri', items: [
    ['1', 'Pengantar: Perang yang Tidak Terlihat', 'ghazw-fikri/PERTEMUAN 1.docx', 0],
    ['2', 'Sebab-sebab Munculnya Al-Ghazw Al-Fikri', 'ghazw-fikri/PERTEMUAN 2.docx', 0],
    ['3', 'Sasaran dan Target Al-Ghazw Al-Fikri', 'ghazw-fikri/PERTEMUAN 3.docx', 0],
    ['4', 'Sarana dan Metode (Bagian Pertama)', 'ghazw-fikri/PERTEMUAN 4.docx', 0],
    ['5', 'Sarana dan Metode (Bagian Kedua)', 'ghazw-fikri/PERTEMUAN 5.docx', 0],
    ['6', 'Dampak Al-Ghazw Al-Fikri terhadap Umat Islam', 'ghazw-fikri/PERTEMUAN 6.docx', 0],
    ['7', 'Mengapa Kita Mudah Terpengaruh', 'ghazw-fikri/PERTEMUAN 7.docx', 0],
    ['8', 'Cara Membentengi Diri dan Muhasabah Menyeluruh', 'ghazw-fikri/PERTEMUAN 8.docx', 0],
  ] },
  { group: 'Akhlak As-Salaf Ash-Shalih', items: [
    ['1', 'Pengertian Akhlak dan Keutamaannya', 'akhlak-salaf/PERTEMUAN 1.docx', 0],
    ['2', 'Siapakah As-Salaf Ash-Shalih', 'akhlak-salaf/PERTEMUAN 2.docx', 0],
    ['3', 'Akhlak Salaf kepada Allah', 'akhlak-salaf/PERTEMUAN 3.docx', 0],
    ['4', 'Akhlak Salaf kepada Sesama dan Jalan Mendapatkan Akhlak Mulia', 'akhlak-salaf/PERTEMUAN 4.docx', 0],
  ] },
  { group: "Iman kepada Qadha' dan Qadar", items: [
    ['1', 'Pengertian Taqdir dan Urgensi Mengimaninya', 'qadha-qadar/PERTEMUAN 1.docx', 0],
    ['2', 'Empat Tingkatan Iman kepada Taqdir', 'qadha-qadar/PERTEMUAN 2.docx', 0],
    ['3', 'Tiga Sikap Manusia terhadap Taqdir', 'qadha-qadar/PERTEMUAN 3.docx', 0],
    ['4', 'Buah-Buah Iman kepada Taqdir dan Muhasabah Menyeluruh', 'qadha-qadar/PERTEMUAN 4.docx', 0],
  ] },
  // Baru 3 dari 8 pertemuan; tambahkan baris berikutnya setelah filenya diupload.
  { group: 'Iman kepada Hari Akhir', items: [
    ['1', 'Pengertian Hari Akhir dan Pengantar Tanda-Tanda Kiamat', 'hari-akhir/Halaqah_Iman_Hari_Akhir_Pertemuan1.docx', 0],
    ['2', 'Tanda-Tanda Kiamat Kecil (Bagian 1)', 'hari-akhir/Halaqah_Iman_Hari_Akhir_Pertemuan2-edit.docx', 0],
    ['3', 'Tanda-Tanda Kiamat Kecil (Bagian 2)', 'hari-akhir/Halaqah_Iman_Hari_Akhir_Pertemuan3.docx', 0],
  ] },
];

const BOOKS = [
  {
    out: 'buku-audit-brand.html',
    title: 'Audit Brand Terpadu',
    subtitle: 'IAI STIBA Makassar',
    color: '#1B3A6B',
    label: 'Bagian',
    boldHeadings: true,
    chapters: folderChapters('buku/audit-brand', AUDIT_TITLES),
  },
  {
    out: 'buku-tarif-2.html',
    title: "Materi Ta'rif II",
    subtitle: 'Bahan Tarbiyah Murobbi',
    color: '#0F6E56',
    label: 'Pertemuan',
    boldHeadings: true,
    colonHeadings: true,
    chapters: TARIF2.flatMap(g => g.items.map(([num, title, file, skip]) => ({
      num, title, group: g.group, skipLead: skip, file: T2 + file,
      sub: /^\d+$/.test(num) ? 'Pertemuan ' + num : num === '+' ? 'Bacaan Tambahan' : 'Pembagian Tema',
    }))),
  },
];

// ── Rapikan HTML hasil mammoth supaya enak dibaca di layar kecil ──
function tidy(html, opt = {}) {
  const $ = cheerio.load(`<div id="r">${html}</div>`, null, false);
  const r = $('#r');

  // buang baris judul di awal dokumen (sudah tampil di kepala halaman)
  for (let i = 0; i < (opt.skipLead || 0); i++) r.children('p').first().remove();

  // buang paragraf kosong & garis hias "━━━"
  r.find('p').each((_, p) => {
    const t = $(p).text().trim();
    if (!t && !$(p).find('img').length) $(p).remove();
    else if (/^[━─_=\-–—\s]+$/.test(t)) $(p).remove();
  });

  // heading mammoth sering dibungkus <strong>, lepas saja
  r.find('h1,h2,h3,h4').each((_, h) => { $(h).html($(h).text().trim()); });

  // paragraf tebal semua berbentuk "1. TUJUAN" → subjudul
  r.children('p').each((_, p) => {
    const $p = $(p);
    const t = $p.text().trim();
    const allBold = $p.children().length === 1 && $p.children('strong').length === 1 && $p.children('strong').text().trim() === t;
    if (allBold && /^\d+\.\s+[A-Z0-9 /&,().-]+$/.test(t)) $p.replaceWith(`<h2>${$p.html().replace(/<\/?strong>/g, '')}</h2>`);
  });

  // dokumen tanpa style Heading: paragraf yang seluruhnya tebal dijadikan subjudul
  if (opt.boldHeadings) {
    let first = true;
    r.children('p').each((_, p) => {
      const $p = $(p);
      const t = $p.text().replace(/\s+/g, ' ').trim();
      const plain = $p.clone(); plain.find('strong,b,em,i,br').remove();
      const allBold = $p.find('strong').length && !plain.text().trim();
      if (!allBold) { first = false; return; }
      if (isArabic(t)) return;
      const inner = $p.html().replace(/<\/?strong>/g, '');
      // judul dokumen di baris pertama sudah tampil di kepala halaman
      if (first && /^BAGIAN\s*\d+/i.test(t)) { $p.remove(); return; }
      first = false;
      if (opt.colonHeadings && t.length <= 60 && /:$/.test(t) && !/^\d/.test(t)) {
        $p.replaceWith(`<h3>${inner}</h3>`); return;
      }
      if (t.length > 90 || /[.:;,?!]$/.test(t)) { $p.addClass('hl'); return; }
      const tag = /^\d+(\.\d+)+\.?\s/.test(t) ? 'h2' : 'h3';
      $p.replaceWith(`<${tag}>${inner}</${tag}>`);
    });
  }

  // tabel dengan satu sel saja → kotak isi biasa
  r.find('table').each((_, t) => {
    const $t = $(t);
    const cells = $t.find('td,th');
    if (cells.length === 1) $t.replaceWith(`<div class="box">${cells.first().html()}</div>`);
  });

  // tabel flowchart (kolom pelaku + kelengkapan + waktu) → daftar langkah, tidak perlu geser ke samping
  r.find('h2').each((_, h) => {
    if (!/FLOWCHART/i.test($(h).text())) return;
    const $t = $(h).nextAll('table').first();
    if (!$t.length) return;
    const rows = $t.find('tr').toArray().map(tr => $(tr).children('td,th').toArray().map(c => $(c).text().trim()));
    const head = rows.shift();
    if (!head || head.length < 3) return;
    const nActor = head.length - 2;
    let out = '<ol class="steps">';
    rows.forEach(cols => {
      const idx = cols.slice(0, nActor).findIndex(c => c);
      if (idx < 0) return;
      const esc = s => $('<i>').text(s).html();
      out += `<li><span class="who">${esc(head[idx])}</span><div class="what">${esc(cols[idx])}</div>`;
      if (cols[nActor]) out += `<div class="meta">📄 ${esc(cols[nActor])}</div>`;
      if (cols[nActor + 1]) out += `<div class="meta">⏱ ${esc(cols[nActor + 1])}</div>`;
      out += '</li>';
    });
    out += '</ol>';
    $t.replaceWith(out);
  });

  // paragraf berawalan "•" / "–" berurutan → daftar berpoin
  const bulletRe = /^\s*[•●▪◦‣\-–]\s+/;
  r.find('p').each((_, p) => {
    const $p = $(p);
    if (!bulletRe.test($p.text()) || $p.parent().is('li')) return;
    const html = $p.html().replace(/^(\s|&nbsp;)*[•●▪◦‣\-–](\s|&nbsp;)+/, '');
    const prev = $p.prev();
    if (prev.is('ul.bl')) { prev.append(`<li>${html}</li>`); $p.remove(); }
    else $p.replaceWith(`<ul class="bl"><li>${html}</li></ul>`);
  });

  // paragraf berbahasa Arab: rata kanan, huruf lebih besar
  r.find('p,li').each((_, el) => { if (isArabic($(el).text())) $(el).addClass('ar').attr('dir', 'rtl'); });

  // tabel lebar dibungkus agar bisa digeser
  r.find('table').each((_, t) => { $(t).wrap('<div class="tw"></div>'); });
  return r.html();
}

function isArabic(t) {
  const letters = t.replace(/[\s\d\p{P}\p{S}]/gu, '');
  if (!letters) return false;
  const ar = (letters.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length;
  return ar / letters.length > 0.6;
}

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

async function build(book) {
  const chapters = [];
  for (const c of book.chapters) {
    const res = await mammoth.convertToHtml({ path: path.join(ROOT, c.file) });
    chapters.push({ ...c, html: tidy(res.value, { ...book, ...c }) });
  }
  const tpl = fs.readFileSync(path.join(__dirname, 'reader-template.html'), 'utf8');
  const data = JSON.stringify(chapters.map(c => ({ n: c.num, t: c.title, s: c.sub, g: c.group || '', f: c.file, h: c.html })))
    .replace(/</g, '\\u003c');
  const html = tpl
    .replace(/{{TITLE}}/g, esc(book.title))
    .replace(/{{SUBTITLE}}/g, esc(book.subtitle))
    .replace(/{{COLOR}}/g, book.color)
    .replace(/{{LABEL}}/g, esc(book.label))
    .replace(/{{KEY}}/g, book.out.replace('.html', ''))
    .replace('{{DATA}}', () => data);
  fs.writeFileSync(path.join(ROOT, book.out), html, 'utf8');
  console.log(`✓ ${book.out}  (${chapters.length} bagian)`);
}

(async () => { for (const b of BOOKS) await build(b); })();
