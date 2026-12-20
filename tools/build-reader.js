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
];

// ── Rapikan HTML hasil mammoth supaya enak dibaca di layar kecil ──
function tidy(html, opt = {}) {
  const $ = cheerio.load(`<div id="r">${html}</div>`, null, false);
  const r = $('#r');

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
      const inner = $p.html().replace(/<\/?strong>/g, '');
      // judul dokumen di baris pertama sudah tampil di kepala halaman
      if (first && /^BAGIAN\s*\d+/i.test(t)) { $p.remove(); return; }
      first = false;
      if (t.length > 90 || /[.:;,]$/.test(t)) { $p.addClass('hl'); return; }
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

  // tabel lebar dibungkus agar bisa digeser
  r.find('table').each((_, t) => { $(t).wrap('<div class="tw"></div>'); });
  return r.html();
}

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

async function build(book) {
  const chapters = [];
  for (const c of book.chapters) {
    const res = await mammoth.convertToHtml({ path: path.join(ROOT, c.file) });
    chapters.push({ ...c, html: tidy(res.value, book) });
  }
  const tpl = fs.readFileSync(path.join(__dirname, 'reader-template.html'), 'utf8');
  const data = JSON.stringify(chapters.map(c => ({ n: c.num, t: c.title, s: c.sub, f: c.file, h: c.html })))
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
