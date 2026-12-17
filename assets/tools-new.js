/* Anwaar Free Tools — 10 new tools (Dec 2026). 100% client-side: files never upload. */
(function () {
'use strict';
function h(tag, attrs) {
  var e = document.createElement(tag);
  if (attrs) for (var k in attrs) {
    if (k === 'class') e.className = attrs[k];
    else if (k === 'html') e.innerHTML = attrs[k];
    else e.setAttribute(k, attrs[k]);
  }
  for (var i = 2; i < arguments.length; i++) {
    var c = arguments[i];
    if (c === undefined || c === null) continue;
    e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  return e;
}
function btn(label, cls, fn) {
  var b = h('button', { class: 'btn' + (cls ? ' ' + cls : ''), type: 'button' }, label);
  b.addEventListener('click', fn); return b;
}
function btnRow() { var d = h('div', { class: 'btn-row' }); for (var i = 0; i < arguments.length; i++) d.appendChild(arguments[i]); return d; }
function field(label, input) { var d = h('div', { class: 'field' }); d.appendChild(h('label', null, label)); d.appendChild(input); return d; }
function statusBox() { return h('div', { class: 'result', style: 'display:none' }); }
function show(box, msg) { box.style.display = ''; box.innerHTML = ''; box.appendChild(h('div', null, msg)); }
function showHtml(box, html) { box.style.display = ''; box.innerHTML = html; }
function downloadBlob(blob, name) {
  var a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
function dropZone(text, accept, multiple, onFiles) {
  var z = h('div', { class: 'drop' }, text);
  var hidden = h('input', { type: 'file', accept: accept || '' });
  if (multiple) hidden.multiple = true;
  hidden.style.display = 'none'; z.appendChild(hidden);
  z.addEventListener('click', function (e) { if (e.target !== hidden) hidden.click(); });
  hidden.addEventListener('change', function () { if (hidden.files.length) onFiles(hidden.files); });
  ['dragover', 'dragenter'].forEach(function (ev) { z.addEventListener(ev, function (e) { e.preventDefault(); z.style.borderColor = '#2563eb'; }); });
  ['dragleave', 'drop'].forEach(function (ev) { z.addEventListener(ev, function (e) { e.preventDefault(); z.style.borderColor = ''; }); });
  z.addEventListener('drop', function (e) { if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files); });
  return z;
}
function loadScript(src) {
  return new Promise(function (res, rej) {
    var s = document.createElement('script'); s.src = src;
    s.onload = res; s.onerror = function () { rej(new Error('Could not load library. Check your internet connection and try again.')); };
    document.head.appendChild(s);
  });
}
var libCache = {};
function needLib(key, src, check) {
  if (check()) return Promise.resolve();
  if (!libCache[key]) libCache[key] = loadScript(src).then(function () {
    if (!check()) throw new Error('Library loaded but unavailable. Please reload the page.');
  });
  return libCache[key];
}
function needPdfJs() {
  if (window.pdfjsLib && window.pdfjsLib.getDocument) return Promise.resolve();
  return import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs').then(function (mod) {
    window.pdfjsLib = (mod && mod.getDocument) ? mod : window.pdfjsLib;
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';
  });
}
function needPdfLib() { return needLib('pdflib', 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js', function () { return !!window.PDFLib; }); }
function needXLSX() { return needLib('xlsx', 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js', function () { return !!window.XLSX; }); }
function needJSZip() { return needLib('jszip', 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js', function () { return !!window.JSZip; }); }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function copyBtn(getText) {
  return btn('Copy', 'secondary', function () {
    var t = getText(); var self = this;
    function done() { var o = self.textContent; self.textContent = 'Copied!'; setTimeout(function () { self.textContent = o; }, 1500); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done);
    else done();
  });
}
var TOOLS = {};
function reg(slug, fn) { TOOLS[slug] = fn; }

/* ================= 1. HEIC to JPG ================= */
reg('heic-to-jpg-converter', function (root) {
  var quality = h('select', null, h('option', { value: '0.92' }, 'High quality (92%)'), h('option', { value: '0.8' }, 'Medium (80%) — smaller file'), h('option', { value: '1' }, 'Maximum (100%)'));
  var out = statusBox(); var results = h('div'); var converted = [];
  root.appendChild(field('JPG quality', quality));
  root.appendChild(dropZone('Click to choose HEIC / HEIF photos (or drag & drop here) — multiple files allowed', '.heic,.heif,image/heic,image/heif', true, function (files) { convert(files); }));
  root.appendChild(out); root.appendChild(results);
  root.appendChild(btnRow(btn('Download All as ZIP', 'green', function () {
    if (!converted.length) { show(out, 'Convert at least one photo first.'); return; }
    needJSZip().then(function () {
      var zip = new window.JSZip();
      converted.forEach(function (c) { zip.file(c.name, c.blob); });
      return zip.generateAsync({ type: 'blob' });
    }).then(function (blob) { downloadBlob(blob, 'heic-to-jpg.zip'); })
      .catch(function (e) { show(out, 'ZIP failed: ' + e.message); });
  })));
  function convert(files) {
    converted = []; results.innerHTML = '';
    show(out, 'Loading HEIC engine and converting ' + files.length + ' photo(s)... Large photos can take a few seconds each.');
    needLib('heic2any', 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js', function () { return !!window.heic2any; })
      .then(function () {
        var chain = Promise.resolve(); var done = 0, failed = 0;
        Array.prototype.forEach.call(files, function (file) {
          chain = chain.then(function () {
            return window.heic2any({ blob: file, toType: 'image/jpeg', quality: parseFloat(quality.value) })
              .then(function (blob) {
                if (Array.isArray(blob)) blob = blob[0];
                var name = file.name.replace(/\.(heic|heif)$/i, '') + '.jpg';
                converted.push({ name: name, blob: blob });
                var card = h('div', { class: 'result' });
                var img = h('img', { src: URL.createObjectURL(blob), alt: name, style: 'max-width:220px;max-height:220px;border-radius:8px;display:block;margin-bottom:8px' });
                card.appendChild(img);
                card.appendChild(h('div', null, name + ' — ' + Math.round(blob.size / 1024) + ' KB'));
                card.appendChild(btnRow(btn('Download JPG', '', function () { downloadBlob(blob, name); })));
                results.appendChild(card); done++;
              })
              .catch(function () { failed++; });
          });
        });
        return chain.then(function () {
          show(out, 'Done: ' + done + ' photo(s) converted' + (failed ? ', ' + failed + ' failed (not a valid HEIC/HEIF file, or a newer HEIC variant this engine cannot read)' : '') + '. Your photos never left this device.');
        });
      })
      .catch(function (e) { show(out, e.message); });
  }
});

/* ================= shared PDF table extraction ================= */
function pdfPagesToRows(pdf) {
  var pages = [];
  var chain = Promise.resolve();
  for (var p = 1; p <= pdf.numPages; p++) {
    (function (pageNum) {
      chain = chain.then(function () {
        return pdf.getPage(pageNum).then(function (page) { return page.getTextContent(); }).then(function (tc) {
          var items = tc.items.filter(function (it) { return it.str && it.str.trim(); }).map(function (it) {
            return { text: it.str.trim(), x: it.transform[4], y: it.transform[5], w: it.width || 0 };
          });
          items.sort(function (a, b) { return b.y - a.y || a.x - b.x; });
          var rows = [];
          items.forEach(function (it) {
            var row = null;
            for (var i = 0; i < rows.length; i++) { if (Math.abs(rows[i].y - it.y) <= 3) { row = rows[i]; break; } }
            if (!row) { row = { y: it.y, cells: [] }; rows.push(row); }
            row.cells.push(it);
          });
          rows.sort(function (a, b) { return b.y - a.y; });
          /* column cut points from x positions across the page */
          var xs = [];
          rows.forEach(function (r) { r.cells.forEach(function (c) { xs.push(c.x); }); });
          xs.sort(function (a, b) { return a - b; });
          var cuts = [];
          xs.forEach(function (x) { if (!cuts.length || x - cuts[cuts.length - 1] > 18) cuts.push(x); });
          var table = rows.map(function (r) {
            var line = new Array(cuts.length).fill('');
            r.cells.sort(function (a, b) { return a.x - b.x; }).forEach(function (c) {
              var idx = 0, best = 1e9;
              cuts.forEach(function (cut, i) { var d = Math.abs(cut - c.x); if (d < best) { best = d; idx = i; } });
              line[idx] = line[idx] ? line[idx] + ' ' + c.text : c.text;
            });
            while (line.length && line[line.length - 1] === '') line.pop();
            return line;
          }).filter(function (l) { return l.join('').trim(); });
          pages.push(table);
        });
      });
    })(p);
  }
  return chain.then(function () { return pages; });
}

/* ================= 2. PDF to Excel ================= */
reg('pdf-to-excel-converter', function (root) {
  var out = statusBox(); var lastPages = null; var lastName = 'converted';
  root.appendChild(dropZone('Click to choose a PDF file (or drag & drop here)', 'application/pdf,.pdf', false, function (files) { convert(files[0]); }));
  root.appendChild(out);
  root.appendChild(btnRow(
    btn('Download Excel (.xlsx)', 'green', function () {
      if (!lastPages) { show(out, 'Convert a PDF first.'); return; }
      needXLSX().then(function () {
        var wb = window.XLSX.utils.book_new();
        lastPages.forEach(function (rows, i) {
          var ws = window.XLSX.utils.aoa_to_sheet(rows.length ? rows : [['(no text found on this page)']]);
          window.XLSX.utils.book_append_sheet(wb, ws, 'Page ' + (i + 1));
        });
        window.XLSX.writeFile(wb, lastName + '.xlsx');
      }).catch(function (e) { show(out, e.message); });
    }),
    btn('Download CSV', 'secondary', function () {
      if (!lastPages) { show(out, 'Convert a PDF first.'); return; }
      var csv = lastPages.map(function (rows, i) {
        return '--- Page ' + (i + 1) + ' ---\n' + rows.map(function (r) {
          return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
        }).join('\n');
      }).join('\n\n');
      downloadBlob(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }), lastName + '.csv');
    })
  ));
  function convert(file) {
    if (!file) return;
    lastName = file.name.replace(/\.pdf$/i, '') || 'converted';
    show(out, 'Reading PDF and rebuilding its tables...');
    Promise.all([needPdfJs(), file.arrayBuffer()])
      .then(function (r) { return window.pdfjsLib.getDocument({ data: r[1] }).promise; })
      .then(pdfPagesToRows)
      .then(function (pages) {
        lastPages = pages;
        var totalRows = pages.reduce(function (a, p) { return a + p.length; }, 0);
        if (!totalRows) { show(out, 'No selectable text found. This PDF is probably a scanned image — tables in scans need OCR first (try our Image to Text tool on a page screenshot).'); return; }
        var preview = pages[0].slice(0, 8).map(function (r) { return r.join(' | '); }).join('\n');
        showHtml(out, '<strong>Done:</strong> ' + pages.length + ' page(s), ' + totalRows + ' row(s) extracted. Each PDF page becomes one Excel sheet.<br><br><strong>Preview (page 1):</strong><pre style="white-space:pre-wrap">' + esc(preview) + '</pre>Now click <strong>Download Excel</strong>. Check numbers against the original — merged cells and multi-line cells may need small fixes.');
      })
      .catch(function (e) { show(out, 'Could not convert: ' + e.message + ' (password-protected PDFs cannot be opened).'); });
  }
});

/* ================= 3. Excel to PDF ================= */
reg('excel-to-pdf-converter', function (root) {
  var orient = h('select', null, h('option', { value: 'landscape' }, 'Landscape (wide tables)'), h('option', { value: 'portrait' }, 'Portrait'));
  var out = statusBox(); var sheets = null; var lastName = 'spreadsheet';
  root.appendChild(field('Page orientation', orient));
  root.appendChild(dropZone('Click to choose an Excel / CSV file (.xlsx, .xls, .csv)', '.xlsx,.xls,.csv', false, function (files) { read(files[0]); }));
  root.appendChild(out);
  root.appendChild(btnRow(btn('Download PDF', 'green', function () {
    if (!sheets) { show(out, 'Choose a spreadsheet first.'); return; }
    makePdf().catch(function (e) { show(out, 'PDF failed: ' + e.message); });
  })));
  function read(file) {
    if (!file) return;
    lastName = file.name.replace(/\.(xlsx|xls|csv)$/i, '') || 'spreadsheet';
    show(out, 'Reading spreadsheet...');
    Promise.all([needXLSX(), file.arrayBuffer()]).then(function (r) {
      var wb = window.XLSX.read(r[1], { type: 'array' });
      sheets = wb.SheetNames.map(function (name) {
        return { name: name, rows: window.XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' }) };
      });
      var total = sheets.reduce(function (a, s) { return a + s.rows.length; }, 0);
      show(out, 'Loaded ' + sheets.length + ' sheet(s), ' + total + ' row(s): ' + sheets.map(function (s) { return s.name; }).join(', ') + '. Now click Download PDF.');
    }).catch(function (e) { show(out, 'Could not read file: ' + e.message); });
  }
  function clean(s) { return String(s == null ? '' : s).replace(/[^\x20-\x7E]/g, '?'); }
  function makePdf() {
    return needPdfLib().then(function () {
      var PDFLib = window.PDFLib;
      return PDFLib.PDFDocument.create().then(function (doc) {
        return doc.embedFont(PDFLib.StandardFonts.Helvetica).then(function (font) {
          return doc.embedFont(PDFLib.StandardFonts.HelveticaBold).then(function (bold) {
            var landscape = orient.value === 'landscape';
            var W = landscape ? 842 : 595, H = landscape ? 595 : 842, margin = 36;
            sheets.forEach(function (sheet) {
              var rows = sheet.rows.filter(function (r) { return r.join('').trim(); });
              if (!rows.length) rows = [['(empty sheet)']];
              var cols = Math.max.apply(null, rows.map(function (r) { return r.length; }).concat([1]));
              var colW = (W - margin * 2) / cols;
              var size = cols > 10 ? 7 : cols > 6 ? 8.5 : 10;
              var lineH = size + 5;
              var page = null, y = 0;
              function newPage(first) {
                page = doc.addPage([W, H]); y = H - margin;
                page.drawText(clean(sheet.name).slice(0, 80), { x: margin, y: y, size: 13, font: bold, color: PDFLib.rgb(0.05, 0.25, 0.55) });
                y -= 22;
                if (!first) { page.drawText('(continued)', { x: margin, y: y, size: 8, font: font, color: PDFLib.rgb(0.5, 0.5, 0.5) }); y -= 14; }
              }
              newPage(true);
              rows.forEach(function (row, ri) {
                if (y < margin + lineH) newPage(false);
                if (ri === 0) page.drawRectangle({ x: margin, y: y - 3, width: W - margin * 2, height: lineH, color: PDFLib.rgb(0.93, 0.95, 1) });
                for (var c = 0; c < cols; c++) {
                  var text = clean(row[c]);
                  while (text.length > 1 && font.widthOfTextAtSize(text, size) > colW - 6) text = text.slice(0, -1);
                  page.drawText(text, { x: margin + c * colW + 3, y: y, size: size, font: ri === 0 ? bold : font, color: PDFLib.rgb(0.1, 0.1, 0.1) });
                }
                y -= lineH;
              });
            });
            return doc.save();
          });
        });
      });
    }).then(function (bytes) {
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), lastName + '.pdf');
      show(out, 'PDF downloaded. Note: values and layout are preserved as a clean table; original cell colours, formulas and images are not carried over. Non-English characters may show as ? in this basic font.');
    });
  }
});

/* ================= text rewriting core ================= */
var SYN = {
  important:['key','vital','essential','significant'], big:['large','huge','major'], small:['little','tiny','modest'],
  good:['great','solid','strong'], bad:['poor','weak','harmful'], fast:['quick','rapid','swift'], slow:['gradual','unhurried'],
  happy:['glad','pleased','delighted'], sad:['unhappy','down','sorry'], help:['support','assist','aid'],
  use:['apply','employ','work with'], make:['create','build','produce'], get:['receive','gain','obtain'],
  show:['reveal','display','highlight'], think:['believe','feel','consider'], need:['require','call for'],
  start:['begin','launch','kick off'], end:['finish','wrap up','close'], change:['shift','adjust','transform'],
  improve:['strengthen','enhance','lift'], increase:['raise','boost','grow'], reduce:['cut','lower','trim'],
  many:['numerous','plenty of','lots of'], often:['frequently','regularly','time and again'],
  always:['every time','without fail'], never:['not once','at no point'], very:['really','truly','extremely'],
  really:['truly','genuinely'], also:['too','as well','besides'], however:['yet','still','even so'],
  therefore:['so','as a result','that is why'], moreover:['on top of that','besides','also'],
  furthermore:['in addition','besides'], consequently:['as a result','so'], nevertheless:['still','even so'],
  approximately:['about','around','roughly'], sufficient:['enough','plenty'], purchase:['buy','get'],
  obtain:['get','gain','secure'], provide:['give','offer','supply'], ensure:['make sure','see to it'],
  utilize:['use','apply'], demonstrate:['show','prove'], indicate:['show','point to','suggest'],
  regarding:['about','on','concerning'], numerous:['many','countless'], various:['different','several','a range of'],
  individuals:['people','folks'], children:['kids','young ones'], assist:['help','support'],
  attempt:['try','have a go'], difficult:['hard','tough','tricky'], easy:['simple','straightforward'],
  simple:['easy','plain','clear'], clear:['obvious','plain','evident'], main:['chief','primary','central'],
  part:['piece','section','share'], place:['spot','location','area'], way:['method','approach','route'],
  thing:['item','matter','detail'], things:['items','matters'], idea:['notion','thought','concept'],
  result:['outcome','effect','upshot'], results:['outcomes','findings'], problem:['issue','challenge','trouble'],
  problems:['issues','challenges'], question:['query','point'], answer:['reply','response','solution'],
  information:['details','facts','data'], knowledge:['understanding','know-how'], experience:['background','practice'],
  development:['growth','progress'], education:['learning','schooling','training'], health:['wellbeing','fitness'],
  business:['company','trade','firm'], money:['cash','funds','income'], price:['cost','rate','charge'],
  free:['no-cost','complimentary'], new:['fresh','latest','brand-new'], old:['aged','former','long-standing'],
  first:['initial','earliest'], last:['final','latest'], next:['following','upcoming'], every:['each','all'],
  each:['every','any'], other:['another','different'], same:['identical','equal'], different:['distinct','varied'],
  possible:['doable','achievable'], necessary:['needed','essential','required'], available:['on hand','ready','accessible'],
  popular:['well-liked','favourite','in demand'], famous:['well-known','renowned'], beautiful:['lovely','stunning','pretty'],
  strong:['powerful','sturdy','robust'], weak:['feeble','fragile'], rich:['wealthy','well-off'], poor:['needy','hard-up'],
  young:['youthful'], speak:['talk','chat'], talk:['speak','discuss'], say:['state','mention','note'],
  tell:['inform','let know'], ask:['inquire','request'], answer2:['reply'], learn:['pick up','master','study'],
  teach:['train','instruct','coach'], work:['job','task','effort'], play:['game','fun'], love:['adore','cherish'],
  like:['enjoy','appreciate'], want:['wish for','hope for'], hope:['wish','trust'], believe:['trust','feel sure'],
  understand:['grasp','follow','get'], remember:['recall','keep in mind'], forget:['overlook','miss'],
  choose:['pick','select','opt for'], decide:['settle on','determine'], plan:['scheme','arrange','design'],
  build:['construct','create','set up'], write:['compose','draft','pen'], read:['go through','study'],
  watch:['view','look at'], listen:['hear','pay attention'], look:['glance','check','see'], see:['notice','spot'],
  find:['discover','locate','come across'], keep:['hold','retain','maintain'], give:['hand over','offer','provide'],
  take:['grab','accept','carry'], bring:['carry','fetch','deliver'], send:['dispatch','forward','ship'],
  receive:['get','accept','collect'], buy:['purchase','get'], sell:['trade','offer'], pay:['settle','cover'],
  cost:['price','charge'], spend:['use up','pay out'], save:['keep','set aside','rescue'], protect:['guard','shield','defend'],
  safe:['secure','protected'], dangerous:['risky','unsafe'], careful:['cautious','attentive'], quick:['fast','rapid','speedy'],
  slowly:['gradually','gently'], suddenly:['all at once','out of nowhere'], finally:['at last','in the end'],
  recently:['lately','not long ago'], currently:['right now','at present'], today:['this day'], tomorrow:['the next day'],
  yesterday:['the day before'], sometimes:['now and then','occasionally'], usually:['normally','generally'],
  probably:['likely','most likely'], certainly:['surely','without doubt'], perhaps:['maybe','possibly'],
  maybe:['perhaps','possibly'], almost:['nearly','just about'], quite:['rather','fairly'], rather:['quite','somewhat'],
  especially:['particularly','above all'], particularly:['especially','in particular'], generally:['usually','broadly'],
  specifically:['precisely','in particular'], actually:['in fact','really'], basically:['in essence','at heart'],
  simply:['just','merely'], just:['simply','only'], only:['just','solely'], even:['still','yet'],
  still:['yet','even now'], already:['by now','previously'], yet:['still','so far'], soon:['shortly','before long'],
  later:['afterwards','in time'], early:['ahead of time'], late:['behind schedule','delayed'],
  together:['jointly','as one'], alone:['by oneself','solo'], inside:['within','indoors'], outside:['outdoors','beyond'],
  above:['over','higher than'], below:['under','beneath'], between:['among','in the middle of'],
  through:['via','by way of'], across:['over','throughout'], around:['about','roughly','nearby'],
  because:['since','as','given that'], although:['though','even though','while'], though:['although','even if'],
  while:['as','during the time'], when:['once','at the point'], where:['in which place'], which:['that'],
  who:['that'], what:['which thing'], why:['for what reason'], how:['in what way']
};
var AI_PHRASES = [
  [/\bin today's (fast-paced|digital|modern) world\b/gi, 'these days'],
  [/\bin the realm of\b/gi, 'in'],
  [/\bdelve into\b/gi, 'look at'],
  [/\bdelve\b/gi, 'dig'],
  [/\bit is important to note that\b/gi, 'note that'],
  [/\bit's important to note that\b/gi, 'note that'],
  [/\bin conclusion\b/gi, 'to sum up'],
  [/\bfurthermore\b/gi, 'also'],
  [/\bmoreover\b/gi, 'also'],
  [/\badditionally\b/gi, 'also'],
  [/\bconsequently\b/gi, 'so'],
  [/\bnevertheless\b/gi, 'still'],
  [/\bnonetheless\b/gi, 'still'],
  [/\bplays a (crucial|vital|key|important) role\b/gi, 'matters a lot'],
  [/\ba wide range of\b/gi, 'many'],
  [/\ba variety of\b/gi, 'many kinds of'],
  [/\bdue to the fact that\b/gi, 'because'],
  [/\bin order to\b/gi, 'to'],
  [/\bwith regard to\b/gi, 'about'],
  [/\bin terms of\b/gi, 'for'],
  [/\bwhen it comes to\b/gi, 'for'],
  [/\bthe fact that\b/gi, 'that'],
  [/\ba large number of\b/gi, 'many'],
  [/\bhas the ability to\b/gi, 'can'],
  [/\bis able to\b/gi, 'can'],
  [/\bare able to\b/gi, 'can'],
  [/\butilize\b/gi, 'use'],
  [/\bleverage\b/gi, 'use'],
  [/\bfacilitate\b/gi, 'help'],
  [/\bensure that\b/gi, 'make sure'],
  [/\bprior to\b/gi, 'before'],
  [/\bsubsequent to\b/gi, 'after'],
  [/\bin the event that\b/gi, 'if'],
  [/\bat this point in time\b/gi, 'now'],
  [/\bfor the purpose of\b/gi, 'for'],
  [/\btapestry\b/gi, 'mix'],
  [/\blandscape\b/gi, 'scene'],
  [/\btestament to\b/gi, 'proof of'],
  [/\bshowcase\b/gi, 'show'],
  [/\bhighlight the importance of\b/gi, 'show why it matters:'],
  [/\bunlock the potential\b/gi, 'get the most'],
  [/\belevate\b/gi, 'lift'],
  [/\brobust\b/gi, 'strong'],
  [/\bseamless\b/gi, 'smooth'],
  [/\bcutting-edge\b/gi, 'latest'],
  [/\bgame-changer\b/gi, 'big step'],
  [/\bin summary\b/gi, 'in short']
];
function splitSentences(text) {
  var m = text.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g);
  return m ? m.map(function (s) { return s.trim(); }).filter(Boolean) : [];
}
function matchCase(orig, repl) {
  if (orig[0] && orig[0] === orig[0].toUpperCase() && orig[0] !== orig[0].toLowerCase())
    return repl.charAt(0).toUpperCase() + repl.slice(1);
  return repl;
}
function swapSynonyms(sentence, strength, seedObj) {
  return sentence.replace(/[A-Za-z][a-z]+/g, function (w) {
    var lower = w.toLowerCase();
    var opts = SYN[lower];
    if (!opts) return w;
    seedObj.n = (seedObj.n * 1103515245 + 12345) % 2147483648;
    if ((seedObj.n % 100) / 100 > strength) return w;
    var pick = opts[seedObj.n % opts.length];
    return matchCase(w, pick);
  });
}
var CONTRACTIONS = [
  [/\bdo not\b/gi, "don't"], [/\bdoes not\b/gi, "doesn't"], [/\bdid not\b/gi, "didn't"],
  [/\bcannot\b/gi, "can't"], [/\bcan not\b/gi, "can't"], [/\bwill not\b/gi, "won't"],
  [/\bwould not\b/gi, "wouldn't"], [/\bcould not\b/gi, "couldn't"], [/\bshould not\b/gi, "shouldn't"],
  [/\bit is\b/gi, "it's"], [/\bthat is\b/gi, "that's"], [/\bthere is\b/gi, "there's"],
  [/\bwe are\b/gi, "we're"], [/\byou are\b/gi, "you're"], [/\bthey are\b/gi, "they're"],
  [/\bwe have\b/gi, "we've"], [/\byou have\b/gi, "you've"], [/\bI am\b/g, "I'm"],
  [/\bwe will\b/gi, "we'll"], [/\byou will\b/gi, "you'll"], [/\bit will\b/gi, "it'll"],
  [/\blet us\b/gi, "let's"], [/\bis not\b/gi, "isn't"], [/\bare not\b/gi, "aren't"],
  [/\bwas not\b/gi, "wasn't"], [/\bwere not\b/gi, "weren't"], [/\bhave not\b/gi, "haven't"],
  [/\bhas not\b/gi, "hasn't"], [/\bI have\b/g, "I've"], [/\bI will\b/g, "I'll"], [/\bI would\b/g, "I'd"]
];
function applyPairs(s, pairs) { pairs.forEach(function (p) { s = s.replace(p[0], function (m) { return matchCase(m, p[1]); }); }); return s; }
function humanizeText(text, strength) {
  var seed = { n: 1234567 };
  var paras = text.split(/\n\s*\n/);
  return paras.map(function (para) {
    var sentences = splitSentences(para);
    var outS = sentences.map(function (s, i) {
      s = applyPairs(s, AI_PHRASES);
      s = swapSynonyms(s, strength, seed);
      s = applyPairs(s, CONTRACTIONS);
      /* vary rhythm: occasionally join a short sentence to the previous with a comma */
      return s;
    });
    /* merge some short neighbours for natural rhythm */
    var merged = [];
    outS.forEach(function (s) {
      var prev = merged[merged.length - 1];
      if (prev && prev.split(' ').length <= 7 && s.split(' ').length <= 12 && /[.]$/.test(prev)) {
        merged[merged.length - 1] = prev.slice(0, -1) + ', and ' + s.charAt(0).toLowerCase() + s.slice(1);
      } else merged.push(s);
    });
    return merged.join(' ');
  }).join('\n\n');
}
function paraphraseText(text, strength) {
  var seed = { n: 987654 };
  return text.split(/\n\s*\n/).map(function (para) {
    return splitSentences(para).map(function (s) {
      s = applyPairs(s, AI_PHRASES);
      s = swapSynonyms(s, strength, seed);
      /* clause flip: "X because Y" -> "Because Y, X" */
      var m = s.match(/^(.{15,}?)\s+because\s+(.+?)([.!?])$/i);
      if (m) s = 'Because ' + m[2] + ', ' + m[1].charAt(0).toLowerCase() + m[1].slice(1) + m[3];
      var m2 = s.match(/^(.{15,}?),\s+which\s+(.+?)([.!?])$/i);
      if (m2) s = m2[1] + '. This ' + m2[2] + m2[3];
      return s;
    }).join(' ');
  }).join('\n\n');
}
function textTool(root, opts) {
  var input = h('textarea', { placeholder: opts.placeholder, rows: '10' });
  var output = h('textarea', { placeholder: 'Result will appear here...', rows: '10', readonly: 'readonly' });
  var mode = h('select', null,
    h('option', { value: '0.35' }, 'Light — keep close to original'),
    h('option', { value: '0.6', selected: 'selected' }, 'Balanced (recommended)'),
    h('option', { value: '0.9' }, 'Strong — change as much as possible'));
  var stats = statusBox();
  root.appendChild(field(opts.inputLabel, input));
  root.appendChild(field('Strength', mode));
  root.appendChild(btnRow(btn(opts.button, 'green', function () {
    var t = input.value.trim();
    if (t.split(/\s+/).length < 5) { show(stats, 'Please paste at least a sentence or two first.'); return; }
    var result = opts.fn(t, parseFloat(mode.value));
    output.value = result;
    var a = t.split(/\s+/).length, b = result.split(/\s+/).length;
    show(stats, 'Done. ' + a + ' words in, ' + b + ' words out. Always read the result once — automatic rewriting can occasionally change a nuance, and names, numbers and quotes should be checked by you.');
  }), copyBtn(function () { return output.value; }),
    btn('Download .txt', 'secondary', function () {
      if (output.value) downloadBlob(new Blob([output.value], { type: 'text/plain;charset=utf-8' }), opts.file);
    })));
  root.appendChild(field('Result', output));
  root.appendChild(stats);
}

/* ================= 4. AI Humanizer ================= */
reg('ai-humanizer', function (root) {
  textTool(root, {
    inputLabel: 'Paste AI-generated text', button: 'Humanize Text', file: 'humanized.txt',
    placeholder: 'Paste the AI text here. It is rewritten locally in your browser — nothing is uploaded.',
    fn: humanizeText
  });
});

/* ================= 5. Paraphrasing Tool ================= */
reg('paraphrasing-tool', function (root) {
  textTool(root, {
    inputLabel: 'Paste text to paraphrase', button: 'Paraphrase', file: 'paraphrased.txt',
    placeholder: 'Paste a paragraph here and get the same meaning in different words.',
    fn: paraphraseText
  });
});

/* ================= 6. Plagiarism Checker ================= */
function normWords(t) { return t.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean); }
function ngrams(words, n) {
  var set = {};
  for (var i = 0; i + n <= words.length; i++) set[words.slice(i, i + n).join(' ')] = true;
  return set;
}
reg('plagiarism-checker', function (root) {
  var input = h('textarea', { placeholder: 'Paste the text you want to check...', rows: '9' });
  var source = h('textarea', { placeholder: 'Paste the original source text here to compare against (optional but recommended). You can paste several sources one after another.', rows: '7' });
  var out = statusBox();
  root.appendChild(field('Your text', input));
  root.appendChild(field('Source text to compare against (optional)', source));
  root.appendChild(btnRow(btn('Check Plagiarism', 'green', function () {
    var words = normWords(input.value);
    if (words.length < 20) { show(out, 'Paste at least 20 words so the check is meaningful.'); return; }
    var html = '';
    if (source.value.trim()) {
      var srcWords = normWords(source.value);
      [8, 5].forEach(function (n) {
        var mine = ngrams(words, n), theirs = ngrams(srcWords, n);
        var total = Object.keys(mine).length, hit = 0, examples = [];
        Object.keys(mine).forEach(function (g) { if (theirs[g]) { hit++; if (examples.length < 5) examples.push(g); } });
        var pct = total ? Math.round(hit / total * 100) : 0;
        html += '<p><strong>' + n + '-word phrases:</strong> ' + hit + ' of ' + total + ' also appear in the source (' + pct + '% overlap).</p>';
        if (examples.length) html += '<p>Matching phrases include: <em>' + examples.map(esc).join('</em>; <em>') + '</em></p>';
      });
      html += '<p>High overlap on 8-word phrases means sentences were copied almost word for word. Rewrite those parts in your own words or quote them with a reference.</p>';
    } else {
      html += '<p><strong>No source pasted</strong> — so this run only checks repetition inside your own text. For a real plagiarism check, paste the original source above and run again. This free tool compares against text you provide; it does not search the whole internet like Turnitin.</p>';
    }
    /* internal repetition */
    var seen = {}, repeated = 0;
    splitSentences(input.value).forEach(function (s) {
      var key = normWords(s).join(' ');
      if (key.split(' ').length >= 6) { if (seen[key]) repeated++; seen[key] = true; }
    });
    var uniq = {};
    words.forEach(function (w) { uniq[w] = true; });
    html += '<p><strong>Your text:</strong> ' + words.length + ' words, ' + Object.keys(uniq).length + ' unique words, ' + repeated + ' repeated sentence(s).</p>';
    showHtml(out, html);
  })));
  root.appendChild(out);
});

/* ================= 7. Grammar Checker ================= */
var GRAMMAR_FIXES = [
  [/\bteh\b/gi, 'the'], [/\brecieve\b/gi, 'receive'], [/\bseperate\b/gi, 'separate'],
  [/\boccured\b/gi, 'occurred'], [/\bdefinately\b/gi, 'definitely'], [/\bgoverment\b/gi, 'government'],
  [/\benviroment\b/gi, 'environment'], [/\baccross\b/gi, 'across'], [/\bwich\b/gi, 'which'],
  [/\bthier\b/gi, 'their'], [/\buntill\b/gi, 'until'], [/\bwithing\b/gi, 'within'],
  [/\bexistance\b/gi, 'existence'], [/\bindependant\b/gi, 'independent'], [/\bneccessary\b/gi, 'necessary'],
  [/\bpublically\b/gi, 'publicly'], [/\bwritting\b/gi, 'writing'], [/\bcomming\b/gi, 'coming'],
  [/\bbegining\b/gi, 'beginning'], [/\bexperiance\b/gi, 'experience'], [/\bknowlege\b/gi, 'knowledge'],
  [/\blangage\b/gi, 'language'], [/\bmanegment\b/gi, 'management'], [/\bdevlopment\b/gi, 'development'],
  [/\btechnolgy\b/gi, 'technology'], [/\bimportent\b/gi, 'important'], [/\bdiffrent\b/gi, 'different'],
  [/\bproblam\b/gi, 'problem'], [/\bsoluton\b/gi, 'solution'], [/\bqustion\b/gi, 'question'],
  [/\banswere\b/gi, 'answer'], [/\bpeple\b/gi, 'people'], [/\bstudnet\b/gi, 'student'],
  [/\btecher\b/gi, 'teacher'], [/\bscool\b/gi, 'school'], [/\bcolleg\b/gi, 'college'],
  [/\buniversit\b/gi, 'university'], [/\bcompny\b/gi, 'company'], [/\bbusines\b/gi, 'business'],
  [/\bmarketng\b/gi, 'marketing'], [/\bwebsit\b/gi, 'website'], [/\bsoftwere\b/gi, 'software'],
  [/\bhardwere\b/gi, 'hardware'], [/\bcompter\b/gi, 'computer'], [/\bmoblie\b/gi, 'mobile'],
  [/\bphon\b/gi, 'phone'], [/\bemail adress\b/gi, 'email address'], [/\badress\b/gi, 'address'],
  [/\bcalender\b/gi, 'calendar'], [/\btommorrow\b/gi, 'tomorrow'], [/\byestarday\b/gi, 'yesterday'],
  [/\bseige\b/gi, 'siege'], [/\bwierd\b/gi, 'weird'], [/\bacheive\b/gi, 'achieve'],
  [/\bapparantly\b/gi, 'apparently'], [/\barguement\b/gi, 'argument'], [/\bbasicly\b/gi, 'basically'],
  [/\bbeleive\b/gi, 'believe'], [/\bcalender\b/gi, 'calendar'], [/\bcemetary\b/gi, 'cemetery'],
  [/\bchangeing\b/gi, 'changing'], [/\bcollegue\b/gi, 'colleague'], [/\bcommited\b/gi, 'committed'],
  [/\bconcious\b/gi, 'conscious'], [/\bcuriousity\b/gi, 'curiosity'], [/\bdesparate\b/gi, 'desperate'],
  [/\bdissapear\b/gi, 'disappear'], [/\bembarass\b/gi, 'embarrass'], [/\bfinaly\b/gi, 'finally'],
  [/\bforiegn\b/gi, 'foreign'], [/\bfreind\b/gi, 'friend'], [/\bgaurd\b/gi, 'guard'],
  [/\bhappend\b/gi, 'happened'], [/\bhumurous\b/gi, 'humorous'], [/\bidiotcy\b/gi, 'idiocy'],
  [/\bignor\b/gi, 'ignore'], [/\bimmediatly\b/gi, 'immediately'], [/\binterupt\b/gi, 'interrupt'],
  [/\bjewlery\b/gi, 'jewelry'], [/\bjudgement\b/gi, 'judgment'], [/\bliason\b/gi, 'liaison'],
  [/\blibary\b/gi, 'library'], [/\bmaintainance\b/gi, 'maintenance'], [/\bmedeval\b/gi, 'medieval'],
  [/\bmispell\b/gi, 'misspell'], [/\bnoticable\b/gi, 'noticeable'], [/\boccassion\b/gi, 'occasion'],
  [/\bposession\b/gi, 'possession'], [/\bpreferance\b/gi, 'preference'], [/\bpropoganda\b/gi, 'propaganda'],
  [/\bpublich\b/gi, 'publish'], [/\brealise\b/gi, 'realize'], [/\brecomend\b/gi, 'recommend'],
  [/\brefering\b/gi, 'referring'], [/\brember\b/gi, 'remember'], [/\bresistence\b/gi, 'resistance'],
  [/\brythm\b/gi, 'rhythm'], [/\bsucess\b/gi, 'success'], [/\bsuprise\b/gi, 'surprise'],
  [/\btatoo\b/gi, 'tattoo'], [/\btendancy\b/gi, 'tendency'], [/\btherefor\b/gi, 'therefore'],
  [/\btruely\b/gi, 'truly'], [/\bvaccuum\b/gi, 'vacuum'], [/\bvegeterian\b/gi, 'vegetarian'],
  [/\bvigilence\b/gi, 'vigilance'], [/\bwensday\b/gi, 'Wednesday'], [/\bwritingg\b/gi, 'writing'],
  [/\bi\b/g, 'I'], [/\bim\b/gi, "I'm"], [/\bdont\b/gi, "don't"], [/\bcant\b/gi, "can't"],
  [/\bwont\b/gi, "won't"], [/\bisnt\b/gi, "isn't"], [/\bdidnt\b/gi, "didn't"],
  [/\bcouldnt\b/gi, "couldn't"], [/\bshouldnt\b/gi, "shouldn't"], [/\bwouldnt\b/gi, "wouldn't"],
  [/\bdoesnt\b/gi, "doesn't"], [/\bhasnt\b/gi, "hasn't"], [/\bhavent\b/gi, "haven't"],
  [/\bthats\b/gi, "that's"], [/\bwhats\b/gi, "what's"], [/\blets\b/gi, "let's"],
  [/\byour welcome\b/gi, "you're welcome"], [/\btheir is\b/gi, 'there is'], [/\btheir are\b/gi, 'there are'],
  [/\bshould of\b/gi, 'should have'], [/\bcould of\b/gi, 'could have'], [/\bwould of\b/gi, 'would have'],
  [/\bmust of\b/gi, 'must have'], [/\bmore better\b/gi, 'better'], [/\bmore easier\b/gi, 'easier'],
  [/\bmost fastest\b/gi, 'fastest'], [/\bhe don't\b/gi, "he doesn't"], [/\bshe don't\b/gi, "she doesn't"],
  [/\bit don't\b/gi, "it doesn't"], [/\bthey was\b/gi, 'they were'], [/\bwe was\b/gi, 'we were'],
  [/\byou was\b/gi, 'you were'], [/\bme and him\b/gi, 'he and I'], [/\bme and her\b/gi, 'she and I']
];
function checkGrammar(text) {
  var issues = [];
  var t = text;
  function countFix(re, repl, label) {
    var n = 0;
    t = t.replace(re, function (m) { n++; return typeof repl === 'function' ? repl(m) : matchCase(m, repl); });
    if (n) issues.push(label + ' (' + n + ')');
    return n;
  }
  GRAMMAR_FIXES.forEach(function (p) {
    var n = 0;
    t = t.replace(p[0], function (m) { n++; return matchCase(m, p[1]); });
    if (n) issues.push('spelling/grammar: "' + p[1] + '" fixed (' + n + ')');
  });
  countFix(/\b(\w+)\s+\1\b/gi, function (m) { return m.split(/\s+/)[0]; }, 'repeated word removed');
  countFix(/\ba ([aeiouAEIOU]\w*)/g, function (m) { return 'an ' + m.slice(2); }, 'a -> an before vowel');
  countFix(/\ban ([bcdfgjklmnpqrstvwxyzBCDFGJKLMNPQRSTVWXYZ]\w*)/g, function (m) { return 'a ' + m.slice(3); }, 'an -> a before consonant');
  countFix(/[ \t]{2,}/g, ' ', 'extra spaces removed');
  countFix(/\s+([,.!?;:])/g, function (m) { return m.trim(); }, 'space before punctuation removed');
  countFix(/([,.!?;:])([A-Za-z])/g, function (m) { return m[0] + ' ' + m[1]; }, 'missing space after punctuation added');
  /* capitalise sentence starts */
  var caps = 0;
  t = t.replace(/(^|[.!?]\s+)([a-z])/g, function (m, pre, ch) { caps++; return pre + ch.toUpperCase(); });
  if (caps) issues.push('sentence capitalisation fixed (' + caps + ')');
  if (t.trim() && !/[.!?]["')\]]*$/.test(t.trim())) { t = t.trim() + '.'; issues.push('full stop added at the end'); }
  return { text: t, issues: issues };
}
reg('grammar-checker', function (root) {
  var input = h('textarea', { placeholder: 'Paste your English text here...', rows: '10' });
  var output = h('textarea', { placeholder: 'Corrected text will appear here...', rows: '10', readonly: 'readonly' });
  var out = statusBox();
  root.appendChild(field('Your text', input));
  root.appendChild(btnRow(btn('Check Grammar', 'green', function () {
    if (!input.value.trim()) { show(out, 'Paste some text first.'); return; }
    var r = checkGrammar(input.value);
    output.value = r.text;
    if (!r.issues.length) show(out, 'No common errors found. This checker covers spelling of common words, capitalisation, punctuation spacing, repeated words and a/an — for deep style advice, still proofread once yourself.');
    else showHtml(out, '<strong>' + r.issues.length + ' type(s) of fix applied:</strong><ul>' + r.issues.slice(0, 25).map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>');
  }), copyBtn(function () { return output.value; })));
  root.appendChild(field('Corrected text', output));
  root.appendChild(out);
});

/* ================= 8. Photo Enhancer ================= */
reg('photo-enhancer', function (root) {
  var scale = h('select', null, h('option', { value: '2', selected: 'selected' }, '2x larger'), h('option', { value: '3' }, '3x larger'), h('option', { value: '4' }, '4x larger'), h('option', { value: '1' }, 'Same size (enhance only)'));
  function slider(label, min, max, val) {
    var s = h('input', { type: 'range', min: min, max: max, value: val, style: 'width:100%' });
    root.appendChild(field(label + ' (' + val + ')', s));
    s.addEventListener('input', function () { s.previousSibling; });
    return s;
  }
  var sharp = slider('Sharpness', 0, 100, 55);
  var contrast = slider('Contrast', 50, 150, 108);
  var bright = slider('Brightness', 50, 150, 102);
  var satur = slider('Colour saturation', 0, 200, 112);
  var out = statusBox(); var preview = h('div'); var lastBlob = null; var lastName = 'enhanced.jpg';
  root.appendChild(field('Upscale size', scale));
  root.appendChild(dropZone('Click to choose a photo (JPG, PNG, WebP) or drag & drop here', 'image/*', false, function (files) { enhance(files[0]); }));
  root.appendChild(out); root.appendChild(preview);
  root.appendChild(btnRow(btn('Download Enhanced Photo', 'green', function () {
    if (!lastBlob) { show(out, 'Enhance a photo first.'); return; }
    downloadBlob(lastBlob, lastName);
  })));
  function enhance(file) {
    if (!file) return;
    lastName = file.name.replace(/\.[^.]+$/, '') + '-enhanced.jpg';
    show(out, 'Enhancing photo in your browser...');
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      try {
        var s = parseInt(scale.value, 10);
        var maxSide = 6000;
        var w = Math.min(img.naturalWidth * s, maxSide);
        var hgt = Math.round(w * img.naturalHeight / img.naturalWidth);
        if (hgt > maxSide) { hgt = maxSide; w = Math.round(hgt * img.naturalWidth / img.naturalHeight); }
        var canvas = document.createElement('canvas'); canvas.width = w; canvas.height = hgt;
        var ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.filter = 'contrast(' + contrast.value + '%) brightness(' + bright.value + '%) saturate(' + satur.value + '%)';
        ctx.drawImage(img, 0, 0, w, hgt);
        ctx.filter = 'none';
        /* unsharp mask via convolution blend */
        var amount = parseInt(sharp.value, 10) / 100;
        if (amount > 0 && w * hgt <= 24000000) {
          var src = ctx.getImageData(0, 0, w, hgt);
          var dst = ctx.createImageData(w, hgt);
          var d = src.data, o = dst.data;
          var k = amount * 0.9;
          for (var y = 0; y < hgt; y++) {
            for (var x = 0; x < w; x++) {
              var i = (y * w + x) * 4;
              var up = (Math.max(y - 1, 0) * w + x) * 4, dn = (Math.min(y + 1, hgt - 1) * w + x) * 4;
              var lf = (y * w + Math.max(x - 1, 0)) * 4, rt = (y * w + Math.min(x + 1, w - 1)) * 4;
              for (var c = 0; c < 3; c++) {
                var v = d[i + c] * (1 + 4 * k) - k * (d[up + c] + d[dn + c] + d[lf + c] + d[rt + c]);
                o[i + c] = v < 0 ? 0 : v > 255 ? 255 : v;
              }
              o[i + 3] = d[i + 3];
            }
          }
          ctx.putImageData(dst, 0, 0);
        }
        canvas.toBlob(function (blob) {
          lastBlob = blob;
          preview.innerHTML = '';
          var p = h('img', { src: URL.createObjectURL(blob), alt: 'Enhanced photo preview', style: 'max-width:100%;border-radius:10px;margin-top:10px' });
          preview.appendChild(p);
          show(out, 'Done: ' + img.naturalWidth + 'x' + img.naturalHeight + ' -> ' + w + 'x' + hgt + ' (' + Math.round(blob.size / 1024) + ' KB). This is smart sharpening + upscaling in your browser, not AI face reconstruction, so very blurry photos improve but cannot invent lost detail. Adjust sliders and re-select the photo to try again.');
        }, 'image/jpeg', 0.92);
      } catch (e) { show(out, 'Could not enhance: ' + e.message); }
      URL.revokeObjectURL(url);
    };
    img.onerror = function () { show(out, 'That file could not be read as an image.'); };
    img.src = url;
  }
});

/* ================= 9. PDF Editor / Sign PDF ================= */
reg('pdf-editor-sign', function (root) {
  var out = statusBox();
  var pageNum = h('input', { type: 'number', value: '1', min: '1' });
  var textInput = h('input', { type: 'text', placeholder: 'Text to add, e.g. your name or date' });
  var posX = h('input', { type: 'range', min: '0', max: '100', value: '10', style: 'width:100%' });
  var posY = h('input', { type: 'range', min: '0', max: '100', value: '85', style: 'width:100%' });
  var fontSize = h('input', { type: 'number', value: '16', min: '8', max: '72' });
  var sigCanvas = h('canvas', { width: '520', height: '180', style: 'border:2px dashed #94a3b8;border-radius:10px;background:#fff;touch-action:none;max-width:100%' });
  var sigCtx = sigCanvas.getContext('2d');
  sigCtx.lineWidth = 2.5; sigCtx.lineCap = 'round'; sigCtx.strokeStyle = '#111827';
  var drawing = false, hasSig = false, last = null;
  function sigPos(e) {
    var r = sigCanvas.getBoundingClientRect();
    var cx = (e.touches ? e.touches[0].clientX : e.clientX), cy = (e.touches ? e.touches[0].clientY : e.clientY);
    return { x: (cx - r.left) * sigCanvas.width / r.width, y: (cy - r.top) * sigCanvas.height / r.height };
  }
  ['mousedown', 'touchstart'].forEach(function (ev) { sigCanvas.addEventListener(ev, function (e) { e.preventDefault(); drawing = true; last = sigPos(e); }); });
  ['mousemove', 'touchmove'].forEach(function (ev) { sigCanvas.addEventListener(ev, function (e) {
    if (!drawing) return; e.preventDefault();
    var p = sigPos(e); sigCtx.beginPath(); sigCtx.moveTo(last.x, last.y); sigCtx.lineTo(p.x, p.y); sigCtx.stroke();
    last = p; hasSig = true;
  }); });
  ['mouseup', 'mouseleave', 'touchend'].forEach(function (ev) { sigCanvas.addEventListener(ev, function () { drawing = false; }); });
  var pdfBytes = null, pdfName = 'document', totalPages = 0;
  var preview = h('div');
  root.appendChild(dropZone('Click to choose a PDF file (or drag & drop here)', 'application/pdf,.pdf', false, function (files) { load(files[0]); }));
  root.appendChild(out); root.appendChild(preview);
  root.appendChild(field('Page number to edit', pageNum));
  root.appendChild(field('Text to add (optional)', textInput));
  root.appendChild(field('Text size', fontSize));
  root.appendChild(field('Horizontal position (left to right)', posX));
  root.appendChild(field('Vertical position (top to bottom)', posY));
  root.appendChild(h('p', null, 'Draw your signature below (mouse or finger). It is placed under the text position. Leave blank if you only want text.'));
  root.appendChild(sigCanvas);
  root.appendChild(btnRow(
    btn('Clear Signature', 'secondary', function () { sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height); hasSig = false; }),
    btn('Apply & Download Edited PDF', 'green', function () { apply().catch(function (e) { show(out, 'Failed: ' + e.message); }); })
  ));
  function load(file) {
    if (!file) return;
    pdfName = file.name.replace(/\.pdf$/i, '') || 'document';
    show(out, 'Loading PDF...');
    Promise.all([needPdfJs(), file.arrayBuffer()]).then(function (r) {
      pdfBytes = new Uint8Array(r[1]);
      return window.pdfjsLib.getDocument({ data: pdfBytes.slice() }).promise;
    }).then(function (pdf) {
      totalPages = pdf.numPages; pageNum.max = totalPages;
      return pdf.getPage(1);
    }).then(function (page) {
      var vp = page.getViewport({ scale: 1.1 });
      var canvas = document.createElement('canvas'); canvas.width = vp.width; canvas.height = vp.height;
      canvas.style.cssText = 'max-width:100%;border:1px solid #cbd5e1;border-radius:8px;margin-top:10px';
      preview.innerHTML = ''; preview.appendChild(canvas);
      return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    }).then(function () {
      show(out, 'PDF loaded: ' + totalPages + ' page(s). First page preview above. Choose the page, type text and/or draw a signature, set position, then Apply & Download.');
    }).catch(function (e) { show(out, 'Could not open PDF: ' + e.message + ' (password-protected PDFs cannot be edited here).'); });
  }
  function apply() {
    if (!pdfBytes) { show(out, 'Choose a PDF first.'); return Promise.resolve(); }
    if (!textInput.value.trim() && !hasSig) { show(out, 'Type some text or draw a signature first.'); return Promise.resolve(); }
    show(out, 'Writing into PDF...');
    return needPdfLib().then(function () {
      var PDFLib = window.PDFLib;
      return PDFLib.PDFDocument.load(pdfBytes.slice()).then(function (doc) {
        var idx = Math.min(Math.max(parseInt(pageNum.value, 10) || 1, 1), doc.getPageCount()) - 1;
        var page = doc.getPage(idx);
        var size = page.getSize();
        var x = size.width * (parseInt(posX.value, 10) / 100);
        var yTop = size.height * (1 - parseInt(posY.value, 10) / 100);
        var jobs = [];
        if (textInput.value.trim()) {
          jobs.push(doc.embedFont(PDFLib.StandardFonts.Helvetica).then(function (font) {
            page.drawText(textInput.value.trim().replace(/[^\x20-\x7E]/g, '?'), {
              x: x, y: yTop, size: parseInt(fontSize.value, 10) || 16, font: font, color: PDFLib.rgb(0.05, 0.1, 0.35)
            });
          }));
        }
        if (hasSig) {
          var dataUrl = sigCanvas.toDataURL('image/png');
          var b64 = dataUrl.split(',')[1];
          var bin = atob(b64); var bytes = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          jobs.push(doc.embedPng(bytes).then(function (png) {
            var w = Math.min(220, size.width * 0.4); var hgt = w * 180 / 520;
            page.drawImage(png, { x: x, y: yTop - hgt - 24, width: w, height: hgt });
          }));
        }
        return Promise.all(jobs).then(function () { return doc.save(); });
      });
    }).then(function (bytes) {
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), pdfName + '-edited.pdf');
      show(out, 'Edited PDF downloaded. Open it and check the position; adjust the sliders and apply again if needed. This adds text/signature on top — it does not change the original words inside the PDF.');
    });
  }
});

/* ================= 10. Auto Subtitle Generator ================= */
function fmtSrtTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  var ms = Math.floor((sec % 1) * 1000);
  var s = Math.floor(sec) % 60, m = Math.floor(sec / 60) % 60, hh = Math.floor(sec / 3600);
  function p(n, l) { return String(n).padStart(l, '0'); }
  return p(hh, 2) + ':' + p(m, 2) + ':' + p(s, 2) + ',' + p(ms, 3);
}
reg('auto-subtitle-generator', function (root) {
  var lang = h('select', null,
    h('option', { value: '' }, 'Auto-detect language'),
    h('option', { value: 'english' }, 'English'),
    h('option', { value: 'urdu' }, 'Urdu'),
    h('option', { value: 'hindi' }, 'Hindi'),
    h('option', { value: 'arabic' }, 'Arabic'),
    h('option', { value: 'turkish' }, 'Turkish'),
    h('option', { value: 'persian' }, 'Persian / Farsi'));
  var out = statusBox(); var result = h('textarea', { rows: '12', placeholder: 'Subtitles (SRT) will appear here. You can edit mistakes before downloading.', style: 'width:100%' });
  var baseName = 'subtitles';
  root.appendChild(h('p', null, 'Upload a video or audio file. Speech is transcribed with an AI model that runs inside your browser (first use downloads the model, about 75 MB, then it is cached). Your file is never uploaded. Short, clear clips work best; long videos take time.'));
  root.appendChild(field('Spoken language', lang));
  root.appendChild(dropZone('Click to choose a video / audio file (MP4, WebM, MP3, WAV, M4A)', 'video/*,audio/*', false, function (files) { run(files[0]); }));
  root.appendChild(out);
  root.appendChild(field('Subtitle text (SRT — editable)', result));
  root.appendChild(btnRow(
    btn('Download .srt', 'green', function () {
      if (!result.value.trim()) { show(out, 'Generate subtitles first.'); return; }
      downloadBlob(new Blob([result.value], { type: 'text/plain;charset=utf-8' }), baseName + '.srt');
    }),
    btn('Download .vtt', 'secondary', function () {
      if (!result.value.trim()) { show(out, 'Generate subtitles first.'); return; }
      var vtt = 'WEBVTT\n\n' + result.value.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
      downloadBlob(new Blob([vtt], { type: 'text/vtt;charset=utf-8' }), baseName + '.vtt');
    }),
    copyBtn(function () { return result.value; })
  ));
  function run(file) {
    if (!file) return;
    baseName = file.name.replace(/\.[^.]+$/, '') || 'subtitles';
    show(out, 'Step 1/3: decoding audio from your file...');
    file.arrayBuffer().then(function (buf) {
      var AC = window.AudioContext || window.webkitAudioContext;
      var ctx = new AC({ sampleRate: 16000 });
      return ctx.decodeAudioData(buf);
    }).then(function (audioBuffer) {
      var data = audioBuffer.getChannelData(0);
      var minutes = data.length / 16000 / 60;
      show(out, 'Step 2/3: loading AI speech model (first time only, about 75 MB)... Audio length: ' + minutes.toFixed(1) + ' minute(s).');
      return import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js').then(function (mod) {
        var pipeline = mod.pipeline || (mod.default && mod.default.pipeline);
        if (mod.env) { mod.env.allowLocalModels = false; }
        return pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny', { quantized: true }).then(function (transcriber) {
          show(out, 'Step 3/3: transcribing speech... keep this tab open.');
          var opts = { chunk_length_s: 30, stride_length_s: 5, return_timestamps: true, task: 'transcribe' };
          if (lang.value) opts.language = lang.value;
          return transcriber(data, opts);
        });
      });
    }).then(function (res) {
      var chunks = (res && res.chunks && res.chunks.length) ? res.chunks : [{ timestamp: [0, 5], text: (res && res.text) || '' }];
      var srt = chunks.map(function (c, i) {
        var start = c.timestamp[0] || 0, end = c.timestamp[1] || (start + 4);
        return (i + 1) + '\n' + fmtSrtTime(start) + ' --> ' + fmtSrtTime(end) + '\n' + String(c.text || '').trim() + '\n';
      }).join('\n');
      result.value = srt;
      show(out, 'Done: ' + chunks.length + ' subtitle line(s) created. Read through and fix any mistakes in the box, then download the .srt file and add it to your video in CapCut, Premiere, YouTube or any editor. No watermark, no limit.');
    }).catch(function (e) {
      show(out, 'Could not transcribe: ' + e.message + '. Tips: use a shorter clip (under 10 minutes), clear speech, and a stable internet connection for the first model download. Some video codecs cannot be decoded by the browser — MP4 (H.264/AAC), WebM, MP3 and WAV work best.');
    });
  }
});

/* ---------- init ---------- */
function init() {
  var root = document.getElementById('tool-root');
  if (root && TOOLS[root.getAttribute('data-tool')]) {
    try { TOOLS[root.getAttribute('data-tool')](root); }
    catch (e) { root.innerHTML = '<p>Error loading tool: ' + esc(e.message) + '</p>'; }
  }
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { humanizeText: humanizeText, paraphraseText: paraphraseText, checkGrammar: checkGrammar, fmtSrtTime: fmtSrtTime, normWords: normWords, ngrams: ngrams };
}
})();
