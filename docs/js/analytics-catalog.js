/* Katalog indikator tambahan (opt-in). Tidak tampil otomatis: Creator menambahkannya dari panel "Indikator".
   Setiap indikator tetap bergantung pada PERAN kolom (bukan nama kolom) dan hanya tersedia bila kolomnya ada. */
'use strict';

  (function anCatalog() {
    const W = AN_WIDGETS;
    const col = f => f ? f.name : '';
    const MISS = { money: () => T('a Currency (money) column', 'kolom Currency (uang)'), number: () => T('a Number column', 'kolom Number'), date: () => T('a Date column', 'kolom Tanggal'),
      status: () => T('a Status column', 'kolom Status'), se: () => T('start and finish Date columns', 'kolom Tanggal mulai dan selesai'), person: () => T('a Person (Collaborator) column', 'kolom Orang (Collaborator)'),
      cat: () => T('a Category column', 'kolom Kategori'), score: () => T('a Rating column', 'kolom Rating'), dl: () => T('a Status column and a deadline Date column', 'kolom Status dan kolom Tanggal tenggat'), any: () => '', title: () => T('a text title column', 'kolom judul (teks)') };
    const USES = { money: c => [c.moneyF], number: c => [c.numberF], date: c => [c.startF || c.dateF], status: c => [c.statusF], se: c => [c.startF, c.endF], person: c => [c.personF], cat: c => [c.catF], score: c => [c.scoreF], dl: c => [c.statusF, c.deadlineF], any: () => [], title: c => [c.titleF] };
    const NEED = { money: c => !!c.moneyF, number: c => !!c.numberF, date: c => !!(c.startF || c.dateF), status: c => !!c.statusF, se: c => !!(c.startF && c.endF) && anDurations(c, c.rows).length > 0,
      person: c => !!c.personF, cat: c => !!c.catF, score: c => !!c.scoreF, dl: c => !!(c.statusF && c.deadlineF), any: () => true, title: c => !!c.titleF };
    const dateOf = c => c.startF || c.dateF;
    const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    const pctile = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p / 100 * s.length))]; };
    const sd = a => { if (a.length < 2) return 0; const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); };
    const sum = a => a.reduce((x, y) => x + y, 0);
    const pc = (n, d) => d ? fmtP(n / d * 100) : '0%';
    const money = (c, r) => anNum(r, c.moneyF, c.table) || 0;
    const nums = (c, f) => c.rows.map(r => ({ r, v: anNum(r, f, c.table) })).filter(x => x.v !== null);
    const dated = c => c.rows.map(r => ({ r, d: anDateOf(r, dateOf(c), c.table) })).filter(x => x.d !== null);
    const groupBy = (c, f, fn) => { const m = new Map(); c.rows.forEach(r => { const ls = anLabels(r, f, c.table); (ls.length ? ls : [T('(empty)', '(kosong)')]).forEach(l => { if (!m.has(l)) m.set(l, []); m.get(l).push(r); }); }); return m; };
    const topOf = (m, score) => [...m.entries()].map(([k, rows]) => ({ k, rows, s: score(rows) })).sort((a, b) => b.s - a.s);
    const dayName = i => [T('Sunday', 'Minggu'), T('Monday', 'Senin'), T('Tuesday', 'Selasa'), T('Wednesday', 'Rabu'), T('Thursday', 'Kamis'), T('Friday', 'Jumat'), T('Saturday', 'Sabtu')][i];
    const fmtD = t => new Date(t).toLocaleDateString(LANG === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    const day0 = anDay(Date.now());

    // K(id, grup, judul[en,id], kebutuhan, nilai(c) => [html, sub, delta?])
    function K(id, g, title, need, val, color) {
      W.push({ id, g, extra: true, size: 'kpi', label: () => T(title[0], title[1]), title: () => T(title[0], title[1]),
        need: NEED[need], miss: MISS[need],
        why: c => T('Uses ', 'Memakai ') + (USES[need](c).filter(Boolean).map(f => `<b>${esc(col(f))}</b>`).join(' + ') || T('all columns', 'semua kolom')),
        render: c => { const [v, sub, d] = val(c); return kpiBody(color ? `<span style="color:${color}">${v}</span>` : v, d || '', sub || '', ''); } });
    }
    // Rekam-nilai uang: pakai judul baris sebagai keterangan
    const ttl = (c, r) => esc(anTitleOf(c, r));

    // ============ VOLUME & WAKTU (15)
    K('rows_today', 'rows', ['Rows today', 'Baris hari ini'], 'date', c => { const n = dated(c).filter(x => anDay(x.d) === day0).length; return [fmtN(n), T('dated today', 'bertanggal hari ini')]; });
    K('rows_7d', 'rows', ['Last 7 days', '7 hari terakhir'], 'date', c => { const a = dated(c), n = a.filter(x => x.d > day0 - 7 * DAY_MS && x.d <= day0 + DAY_MS).length, p = a.filter(x => x.d > day0 - 14 * DAY_MS && x.d <= day0 - 7 * DAY_MS).length; return [fmtN(n), T('rows in the last week', 'baris dalam seminggu terakhir'), delta(n, p)]; });
    K('rows_30d', 'rows', ['Last 30 days', '30 hari terakhir'], 'date', c => { const a = dated(c), n = a.filter(x => x.d > day0 - 30 * DAY_MS && x.d <= day0 + DAY_MS).length, p = a.filter(x => x.d > day0 - 60 * DAY_MS && x.d <= day0 - 30 * DAY_MS).length; return [fmtN(n), T('rows in the last month', 'baris dalam sebulan terakhir'), delta(n, p)]; });
    K('rows_per_day', 'rows', ['Average rows per day', 'Rata-rata baris per hari'], 'date', c => { const a = dated(c); if (!a.length) return ['0', '']; const sp = Math.max(1, (Math.max(...a.map(x => x.d)) - Math.min(...a.map(x => x.d))) / DAY_MS + 1); return [fmtN(a.length / sp), T(`over ${Math.round(sp)} days`, `selama ${Math.round(sp)} hari`)]; });
    K('busiest_day', 'rows', ['Busiest day', 'Hari tersibuk'], 'date', c => { const m = new Map(); dated(c).forEach(x => { const k = anDay(x.d); m.set(k, (m.get(k) || 0) + 1); }); const t = [...m.entries()].sort((a, b) => b[1] - a[1])[0]; return t ? [fmtN(t[1]), fmtD(t[0])] : ['0', '']; });
    K('busiest_weekday', 'rows', ['Busiest weekday', 'Hari dalam minggu tersibuk'], 'date', c => { const m = [0, 0, 0, 0, 0, 0, 0]; dated(c).forEach(x => m[new Date(x.d).getDay()]++); const i = m.indexOf(Math.max(...m)); return [dayName(i), T(`${m[i]} rows`, `${m[i]} baris`)]; });
    K('busiest_month', 'rows', ['Busiest month', 'Bulan tersibuk'], 'date', c => { const m = new Map(); dated(c).forEach(x => { const d = new Date(x.d), k = d.getFullYear() * 12 + d.getMonth(); m.set(k, (m.get(k) || 0) + 1); }); const t = [...m.entries()].sort((a, b) => b[1] - a[1])[0]; return t ? [new Date(Math.floor(t[0] / 12), t[0] % 12, 1).toLocaleString(LANG === 'id' ? 'id-ID' : 'en-US', { month: 'long', year: 'numeric' }), T(`${t[1]} rows`, `${t[1]} baris`)] : ['-', '']; });
    K('first_date', 'rows', ['Earliest date', 'Tanggal terawal'], 'date', c => { const a = dated(c); return a.length ? [fmtD(Math.min(...a.map(x => x.d))), T('oldest row', 'baris tertua')] : ['-', '']; });
    K('last_date', 'rows', ['Latest date', 'Tanggal terbaru'], 'date', c => { const a = dated(c); return a.length ? [fmtD(Math.max(...a.map(x => x.d))), T('newest row', 'baris terbaru')] : ['-', '']; });
    K('date_span', 'rows', ['Data time span', 'Rentang waktu data'], 'date', c => { const a = dated(c); return a.length ? [fmtN((Math.max(...a.map(x => x.d)) - Math.min(...a.map(x => x.d))) / DAY_MS + 1) + ' <small style="font-size:13px">' + T('days', 'hari') + '</small>', T('first to last row', 'dari baris pertama ke terakhir')] : ['-', '']; });
    K('weekend_share', 'rows', ['Weekend share', 'Porsi akhir pekan'], 'date', c => { const a = dated(c), n = a.filter(x => [0, 6].includes(new Date(x.d).getDay())).length; return [pc(n, a.length), T(`${n} rows on Sat/Sun`, `${n} baris pada Sab/Min`)]; });
    K('undated_rows', 'rows', ['Rows without date', 'Baris tanpa tanggal'], 'date', c => { const n = c.rows.length - dated(c).length; return [fmtN(n), pc(n, c.rows.length) + T(' of rows', ' dari baris')]; }, '#f59e0b');
    K('columns_count', 'rows', ['Columns analyzed', 'Kolom dianalisa'], 'any', c => [fmtN(c.table.fields.length), T(`${c.table.fields.filter(f => c.roleOf(f) !== 'general').length} with a role`, `${c.table.fields.filter(f => c.roleOf(f) !== 'general').length} punya peran`)]);
    K('rows_vs_prev', 'rows', ['Rows vs previous period', 'Baris vs periode sebelumnya'], 'date', c => c.prevRows ? [fmtN(c.rows.length - c.prevRows.length), T(`${c.rows.length} now · ${c.prevRows.length} before`, `${c.rows.length} sekarang · ${c.prevRows.length} sebelumnya`), delta(c.rows.length, c.prevRows.length)] : ['-', T('choose Week / Month / Quarter', 'pilih Minggu / Bulan / Kuartal')]);

    // ============ KUALITAS DATA (5)
    K('empty_cells', 'qual', ['Empty cells', 'Sel kosong'], 'any', c => { const tot = c.rows.length * c.table.fields.length; let e = 0; c.rows.forEach(r => c.table.fields.forEach(f => { if (anIsEmpty(anVal(r, f, c.table))) e++; })); return [pc(e, tot), T(`${e} of ${tot} cells`, `${e} dari ${tot} sel`)]; }, '#f59e0b');
    K('sparse_rows', 'qual', ['Mostly empty rows', 'Baris hampir kosong'], 'any', c => { const n = c.rows.filter(r => c.table.fields.filter(f => anIsEmpty(anVal(r, f, c.table))).length > c.table.fields.length / 2).length; return [fmtN(n), T('rows with over half empty', 'baris dengan lebih dari separuh kosong')]; }, '#f59e0b');
    K('dup_titles', 'qual', ['Duplicate titles', 'Judul ganda'], 'title', c => { const m = new Map(); c.rows.forEach(r => { const t = anTitleOf(c, r).trim().toLowerCase(); if (t) m.set(t, (m.get(t) || 0) + 1); }); const n = [...m.values()].filter(x => x > 1).length; return [fmtN(n), T('titles that appear more than once', 'judul yang muncul lebih dari sekali')]; }, '#f59e0b');
    K('unique_titles', 'qual', ['Unique titles', 'Judul unik'], 'title', c => { const s = new Set(c.rows.map(r => anTitleOf(c, r).trim().toLowerCase())); return [fmtN(s.size), T(`of ${c.rows.length} rows`, `dari ${c.rows.length} baris`)]; });
    W.push({ id: 'empty_cols', g: 'qual', extra: true, size: 'third', label: () => T('Emptiest columns', 'Kolom paling kosong'), title: () => T('Emptiest columns', 'Kolom paling kosong'), need: c => c.rows.length > 0, miss: MISS.any,
      why: () => T('Columns ranked by how many rows leave them empty', 'Kolom diurutkan menurut jumlah baris yang mengosongkannya'),
      render: c => { const l = c.table.fields.map(f => ({ f, e: c.rows.filter(r => anIsEmpty(anVal(r, f, c.table))).length })).sort((a, b) => b.e - a.e).slice(0, 6);
        return `<ol class="ad-rank" translate="no">${l.map((x, i) => `<li><span class="ad-rk">${i + 1}</span><span class="ad-rt">${esc(x.f.name)}</span><b class="${x.e / c.rows.length > .5 ? 'bad' : ''}">${pc(x.e, c.rows.length)}</b></li>`).join('')}</ol>`; } });

    // ============ UANG (15)
    const mv = c => c.rows.map(r => money(c, r));
    K('money_max', 'money', ['Highest value', 'Nilai tertinggi'], 'money', c => { const t = c.rows.map(r => ({ r, v: money(c, r) })).sort((a, b) => b.v - a.v)[0]; return t ? [fmtRp(t.v), ttl(c, t.r)] : ['-', '']; });
    K('money_min', 'money', ['Lowest value', 'Nilai terendah'], 'money', c => { const t = c.rows.map(r => ({ r, v: money(c, r) })).filter(x => x.v > 0).sort((a, b) => a.v - b.v)[0]; return t ? [fmtRp(t.v), ttl(c, t.r)] : ['-', '']; });
    K('money_median', 'money', ['Median value', 'Nilai median'], 'money', c => [fmtRp(median(mv(c).filter(x => x > 0))), T('middle row, ignoring zeros', 'baris tengah, tanpa nol')]);
    K('money_avg_row', 'money', ['Average per row', 'Rata-rata per baris'], 'money', c => [fmtRp(c.rows.length ? sum(mv(c)) / c.rows.length : 0), T('all rows', 'semua baris')]);
    K('money_p90', 'money', ['90th percentile', 'Persentil 90'], 'money', c => [fmtRp(pctile(mv(c), 90)), T('9 in 10 rows are below this', '9 dari 10 baris di bawah ini')]);
    K('money_spread', 'money', ['Value spread', 'Sebaran nilai'], 'money', c => [fmtRp(sd(mv(c))), T('standard deviation', 'simpangan baku')]);
    K('money_top3', 'money', ['Top 3 share', 'Porsi 3 teratas'], 'money', c => { const a = mv(c).sort((x, y) => y - x), t = sum(a); return [pc(sum(a.slice(0, 3)), t), T('of the total from 3 rows', 'dari total berasal dari 3 baris')]; });
    K('money_zero', 'money', ['Rows with zero value', 'Baris bernilai nol'], 'money', c => { const n = mv(c).filter(x => x === 0).length; return [fmtN(n), pc(n, c.rows.length) + T(' of rows', ' dari baris')]; }, '#f59e0b');
    K('money_negative', 'money', ['Negative values', 'Nilai negatif'], 'money', c => { const n = mv(c).filter(x => x < 0).length; return [fmtN(n), T('rows below zero', 'baris di bawah nol')]; }, '#dc2626');
    K('money_growth', 'money', ['Money vs previous period', 'Uang vs periode sebelumnya'], 'money', c => c.prevRows ? [fmtRp(sum(mv(c))), T(`before: ${fmtRp(sumMoney(c, c.prevRows))}`, `sebelumnya: ${fmtRp(sumMoney(c, c.prevRows))}`), delta(sum(mv(c)), sumMoney(c, c.prevRows))] : ['-', T('choose Week / Month / Quarter', 'pilih Minggu / Bulan / Kuartal')]);
    K('money_best_month', 'money', ['Best month by value', 'Bulan nilai tertinggi'], 'money', c => { const f = dateOf(c); if (!f) return ['-', T('needs a Date column', 'butuh kolom Tanggal')]; const m = new Map(); c.rows.forEach(r => { const d = anDateOf(r, f, c.table); if (d === null) return; const x = new Date(d), k = x.getFullYear() * 12 + x.getMonth(); m.set(k, (m.get(k) || 0) + money(c, r)); }); const t = [...m.entries()].sort((a, b) => b[1] - a[1])[0]; return t ? [new Date(Math.floor(t[0] / 12), t[0] % 12, 1).toLocaleString(LANG === 'id' ? 'id-ID' : 'en-US', { month: 'long', year: 'numeric' }), fmtRp(t[1])] : ['-', '']; });
    K('money_open', 'money', ['Open value (pipeline)', 'Nilai terbuka (pipeline)'], 'money', c => c.statusF ? [fmtRp(sum(c.rows.filter(r => anIsOpen(r, c.statusF)).map(r => money(c, r)))), T('rows not yet completed', 'baris yang belum selesai')] : ['-', T('needs a Status column', 'butuh kolom Status')]);
    K('money_done', 'money', ['Completed value', 'Nilai selesai'], 'money', c => c.statusF ? [fmtRp(sum(c.rows.filter(r => anIsDone(r, c.statusF)).map(r => money(c, r)))), T('rows completed', 'baris yang selesai')] : ['-', T('needs a Status column', 'butuh kolom Status')], '#16a34a');
    K('money_cancel', 'money', ['Cancelled value', 'Nilai dibatalkan'], 'money', c => c.statusF ? [fmtRp(sum(c.rows.filter(r => anIsCancelled(r, c.statusF)).map(r => money(c, r)))), T('lost with cancellations', 'hilang karena pembatalan')] : ['-', T('needs a Status column', 'butuh kolom Status')], '#dc2626');
    K('money_win_rate', 'money', ['Value completion rate', 'Completion rate nilai'], 'money', c => { if (!c.statusF) return ['-', T('needs a Status column', 'butuh kolom Status')]; const t = sum(mv(c)), d = sum(c.rows.filter(r => anIsDone(r, c.statusF)).map(r => money(c, r))); return [pc(d, t), T('of total value completed', 'dari total nilai sudah selesai')]; });
    W.push({ id: 'top_money_rows', g: 'money', extra: true, size: 'half', label: () => T('Top rows by value', 'Baris bernilai tertinggi'), title: c => T('Top rows by ', 'Baris tertinggi: ') + c.moneyF.name, need: NEED.money, miss: MISS.money,
      why: c => T(`Ranks rows by ${col(c.moneyF)}`, `Mengurutkan baris menurut ${col(c.moneyF)}`),
      render: c => { const l = c.rows.map(r => ({ r, v: money(c, r) })).sort((a, b) => b.v - a.v).slice(0, 8); return `<ol class="ad-rank" translate="no">${l.map((x, i) => `<li><span class="ad-rk">${i + 1}</span><span class="ad-rt">${esc(anTitleOf(c, x.r))}</span><b>${fmtRp(x.v)}</b></li>`).join('')}</ol>`; } });

    // ============ ANGKA (6)
    const nv = c => nums(c, c.numberF).map(x => x.v);
    K('number_avg', 'number', ['Average of Number', 'Rata-rata kolom Angka'], 'number', c => [fmtN(nv(c).length ? sum(nv(c)) / nv(c).length : 0), col(c.numberF)]);
    K('number_max', 'number', ['Highest of Number', 'Tertinggi kolom Angka'], 'number', c => { const t = nums(c, c.numberF).sort((a, b) => b.v - a.v)[0]; return t ? [fmtN(t.v), ttl(c, t.r)] : ['-', '']; });
    K('number_min', 'number', ['Lowest of Number', 'Terendah kolom Angka'], 'number', c => { const t = nums(c, c.numberF).sort((a, b) => a.v - b.v)[0]; return t ? [fmtN(t.v), ttl(c, t.r)] : ['-', '']; });
    K('number_median', 'number', ['Median of Number', 'Median kolom Angka'], 'number', c => [fmtN(median(nv(c))), col(c.numberF)]);
    K('number_filled', 'number', ['Rows with Number > 0', 'Baris dengan Angka > 0'], 'number', c => { const n = nv(c).filter(x => x > 0).length; return [pc(n, c.rows.length), T(`${n} rows`, `${n} baris`)]; });
    K('number_per_done', 'number', ['Number per completed row', 'Angka per baris selesai'], 'number', c => { if (!c.statusF) return ['-', T('needs a Status column', 'butuh kolom Status')]; const d = c.rows.filter(r => anIsDone(r, c.statusF)); return [fmtN(d.length ? sum(d.map(r => anNum(r, c.numberF, c.table) || 0)) / d.length : 0), T(`${d.length} completed rows`, `${d.length} baris selesai`)]; });

    // ============ STATUS & TENGGAT (13)
    K('done_7d', 'status', ['Completed in 7 days', 'Selesai dalam 7 hari'], 'se', c => { if (!c.statusF) return ['-', '']; const n = c.rows.filter(r => anIsDone(r, c.statusF)).filter(r => { const d = anDateOf(r, c.endF, c.table); return d !== null && d > day0 - 7 * DAY_MS && d <= day0 + DAY_MS; }).length; return [fmtN(n), T('finish date in the last week', 'tanggal selesai seminggu terakhir')]; }, '#16a34a');
    K('throughput_week', 'status', ['Throughput per week', 'Throughput per minggu'], 'se', c => { if (!c.statusF) return ['-', '']; const ds = c.rows.filter(r => anIsDone(r, c.statusF)).map(r => anDateOf(r, c.endF, c.table)).filter(x => x !== null); if (!ds.length) return ['0', '']; const wk = Math.max(1, (Math.max(...ds) - Math.min(...ds)) / (7 * DAY_MS)); return [fmtN(ds.length / wk), T('rows finished per week', 'baris selesai per minggu')]; });
    K('due_today', 'status', ['Due today', 'Jatuh tempo hari ini'], 'dl', c => { const n = c.rows.filter(r => anIsOpen(r, c.statusF) && anDay(anDateOf(r, c.deadlineF, c.table) || 0) === day0).length; return [fmtN(n), T('open rows due today', 'baris terbuka yang jatuh tempo hari ini')]; }, '#f59e0b');
    K('due_7d', 'status', ['Due in 7 days', 'Jatuh tempo 7 hari'], 'dl', c => { const n = c.rows.filter(r => { if (!anIsOpen(r, c.statusF)) return false; const d = anDateOf(r, c.deadlineF, c.table); return d !== null && d >= day0 && d <= day0 + 7 * DAY_MS; }).length; return [fmtN(n), T('open rows due this week', 'baris terbuka yang jatuh tempo minggu ini')]; }, '#f59e0b');
    K('overdue_share', 'status', ['Overdue share of open', 'Porsi terlambat dari terbuka'], 'dl', c => { const o = c.rows.filter(r => anIsOpen(r, c.statusF)), n = o.filter(r => { const d = anDateOf(r, c.deadlineF, c.table); return d !== null && d < day0; }).length; return [pc(n, o.length), T(`${n} of ${o.length} open rows`, `${n} dari ${o.length} baris terbuka`)]; }, '#dc2626');
    K('oldest_open', 'status', ['Oldest open row', 'Baris terbuka tertua'], 'status', c => { const f = dateOf(c); if (!f) return ['-', T('needs a Date column', 'butuh kolom Tanggal')]; const t = c.rows.filter(r => anIsOpen(r, c.statusF)).map(r => ({ r, d: anDateOf(r, f, c.table) })).filter(x => x.d !== null).sort((a, b) => a.d - b.d)[0]; return t ? [fmtN(Math.round((day0 - t.d) / DAY_MS)) + ' <small style="font-size:13px">' + T('days', 'hari') + '</small>', ttl(c, t.r)] : ['-', T('nothing open', 'tidak ada yang terbuka')]; }, '#dc2626');
    K('newest_open', 'status', ['Newest open row', 'Baris terbuka terbaru'], 'status', c => { const f = dateOf(c); if (!f) return ['-', T('needs a Date column', 'butuh kolom Tanggal')]; const t = c.rows.filter(r => anIsOpen(r, c.statusF)).map(r => ({ r, d: anDateOf(r, f, c.table) })).filter(x => x.d !== null).sort((a, b) => b.d - a.d)[0]; return t ? [fmtD(t.d), ttl(c, t.r)] : ['-', '']; });
    K('cancel_of_closed', 'status', ['Cancelled of closed', 'Batal dari yang ditutup'], 'status', c => { const x = c.rows.filter(r => anIsCancelled(r, c.statusF)).length, d = c.rows.filter(r => anIsDone(r, c.statusF)).length; return [pc(x, x + d), T(`${x} cancelled · ${d} completed`, `${x} batal · ${d} selesai`)]; });
    K('open_to_done', 'status', ['Open to completed ratio', 'Rasio terbuka : selesai'], 'status', c => { const o = c.rows.filter(r => anIsOpen(r, c.statusF)).length, d = c.rows.filter(r => anIsDone(r, c.statusF)).length; return [d ? fmtN(o / d) + ' : 1' : '-', T(`${o} open · ${d} completed`, `${o} terbuka · ${d} selesai`)]; });
    K('no_status', 'status', ['Rows without status', 'Baris tanpa status'], 'status', c => { const n = c.rows.filter(r => anIsEmpty(anVal(r, c.statusF, c.table))).length; return [fmtN(n), T('rows with an empty status', 'baris dengan status kosong')]; }, '#f59e0b');
    K('status_count', 'status', ['Distinct statuses', 'Jumlah status berbeda'], 'status', c => [fmtN(new Set(c.rows.flatMap(r => anLabels(r, c.statusF, c.table))).size), col(c.statusF)]);
    K('top_status', 'status', ['Most common status', 'Status terbanyak'], 'status', c => { const m = groupBy(c, c.statusF), t = topOf(m, r => r.length)[0]; return t ? [esc(t.k), T(`${t.rows.length} rows (${pc(t.rows.length, c.rows.length)})`, `${t.rows.length} baris (${pc(t.rows.length, c.rows.length)})`)] : ['-', '']; });
    K('closed_rate', 'status', ['Closed rate', 'Tingkat penutupan'], 'status', c => { const n = c.rows.filter(r => !anIsOpen(r, c.statusF)).length; return [pc(n, c.rows.length), T('completed or cancelled', 'selesai atau dibatalkan')]; });

    // ============ DURASI (7)
    const dd = c => anDurations(c, c.rows).map(x => x.d);
    K('dur_median', 'dur', ['Median duration', 'Durasi median'], 'se', c => [fmtN(median(dd(c))) + ' <small style="font-size:13px">' + T('work days', 'hari kerja') + '</small>', T('typical finish time', 'waktu selesai tipikal')]);
    K('dur_min', 'dur', ['Fastest finish', 'Penyelesaian tercepat'], 'se', c => { const t = anDurations(c, c.rows).sort((a, b) => a.d - b.d)[0]; return [fmtN(t.d) + ' <small style="font-size:13px">' + T('work days', 'hari kerja') + '</small>', ttl(c, t.r)]; }, '#16a34a');
    K('dur_max', 'dur', ['Slowest finish', 'Penyelesaian terlama'], 'se', c => { const t = anDurations(c, c.rows).sort((a, b) => b.d - a.d)[0]; return [fmtN(t.d) + ' <small style="font-size:13px">' + T('work days', 'hari kerja') + '</small>', ttl(c, t.r)]; }, '#dc2626');
    K('dur_p90', 'dur', ['90th percentile duration', 'Durasi persentil 90'], 'se', c => [fmtN(pctile(dd(c), 90)) + ' <small style="font-size:13px">' + T('work days', 'hari kerja') + '</small>', T('9 in 10 finish within this', '9 dari 10 selesai dalam waktu ini')]);
    K('dur_same_day', 'dur', ['Finished same day', 'Selesai di hari yang sama'], 'se', c => { const a = dd(c), n = a.filter(x => x === 0).length; return [pc(n, a.length), T(`${n} rows`, `${n} baris`)]; }, '#16a34a');
    K('dur_over7', 'dur', ['Took over 7 work days', 'Lebih dari 7 hari kerja'], 'se', c => { const a = dd(c), n = a.filter(x => x > 7).length; return [pc(n, a.length), T(`${n} rows`, `${n} baris`)]; }, '#f59e0b');
    W.push({ id: 'dur_buckets', g: 'dur', extra: true, size: 'half', label: () => T('Duration distribution', 'Distribusi durasi'), title: () => T('Duration distribution', 'Distribusi durasi'), need: NEED.se, miss: MISS.se,
      why: c => T(`Groups finished rows by work days (${col(c.startF)} to ${col(c.endF)})`, `Mengelompokkan baris selesai menurut hari kerja (${col(c.startF)} ke ${col(c.endF)})`),
      render: c => { const a = dd(c), B = [['0–1', x => x <= 1], ['2–3', x => x >= 2 && x <= 3], ['4–7', x => x >= 4 && x <= 7], ['8–14', x => x >= 8 && x <= 14], ['15+', x => x >= 15]].map(([l, f]) => [l, a.filter(f).length]), mx = Math.max(...B.map(b => b[1]), 1);
        return `<div class="ad-hist an-hist" translate="no">${B.map(([l, n]) => `<div><small style="font-weight:700;color:#0f172a">${n}</small><i style="height:${Math.max(4, n / mx * 74)}px"></i><span>${l} ${T('d', 'hr')}</span></div>`).join('')}</div>`; } });

    // ============ ORANG (9)
    const byP = c => groupBy(c, c.personF);
    K('people_count', 'people', ['People involved', 'Orang terlibat'], 'person', c => [fmtN(new Set(c.rows.flatMap(r => anLabels(r, c.personF, c.table))).size), col(c.personF)]);
    K('top_person', 'people', ['Busiest person', 'Orang tersibuk'], 'person', c => { const t = topOf(byP(c), r => r.length)[0]; return t ? [esc(t.k), T(`${t.rows.length} rows`, `${t.rows.length} baris`)] : ['-', '']; });
    K('top_person_share', 'people', ['Busiest person share', 'Porsi orang tersibuk'], 'person', c => { const t = topOf(byP(c), r => r.length)[0]; return t ? [pc(t.rows.length, c.rows.length), esc(t.k)] : ['-', '']; });
    K('least_person', 'people', ['Lightest load', 'Beban teringan'], 'person', c => { const t = topOf(byP(c), r => r.length).filter(x => x.k !== T('(empty)', '(kosong)')).pop(); return t ? [esc(t.k), T(`${t.rows.length} rows`, `${t.rows.length} baris`)] : ['-', '']; });
    K('unassigned', 'people', ['Unassigned rows', 'Baris tanpa orang'], 'person', c => { const n = c.rows.filter(r => !anLabels(r, c.personF, c.table).length).length; return [fmtN(n), T('no one assigned', 'belum ada yang ditugaskan')]; }, '#f59e0b');
    K('avg_load', 'people', ['Average load per person', 'Rata-rata beban per orang'], 'person', c => { const m = byP(c); m.delete(T('(empty)', '(kosong)')); return [fmtN(m.size ? sum([...m.values()].map(x => x.length)) / m.size : 0), T('rows per person', 'baris per orang')]; });
    K('load_gap', 'people', ['Load gap', 'Selisih beban'], 'person', c => { const a = [...byP(c).entries()].filter(([k]) => k !== T('(empty)', '(kosong)')).map(([, r]) => r.length); return [fmtN(a.length ? Math.max(...a) - Math.min(...a) : 0), T('rows between busiest and lightest', 'baris antara tersibuk dan teringan')]; });
    K('top_finisher', 'people', ['Top finisher', 'Penyelesai terbanyak'], 'person', c => { if (!c.statusF) return ['-', T('needs a Status column', 'butuh kolom Status')]; const t = topOf(byP(c), r => r.filter(x => anIsDone(x, c.statusF)).length)[0]; return t && t.s ? [esc(t.k), T(`${t.s} completed`, `${t.s} selesai`)] : ['-', '']; }, '#16a34a');
    K('best_completion', 'people', ['Best completion rate', 'Completion rate terbaik'], 'person', c => { if (!c.statusF) return ['-', T('needs a Status column', 'butuh kolom Status')]; const t = topOf(byP(c), r => r.length >= 3 ? r.filter(x => anIsDone(x, c.statusF)).length / r.length : -1)[0]; return t && t.s >= 0 ? [esc(t.k), fmtP(t.s * 100) + T(' (min. 3 rows)', ' (min. 3 baris)')] : ['-', T('needs a person with 3+ rows', 'butuh orang dengan 3+ baris')]; }, '#16a34a');

    // ============ KATEGORI (7)
    const byC = c => groupBy(c, c.catF);
    K('cat_count', 'cat', ['Distinct categories', 'Jumlah kategori'], 'cat', c => [fmtN(new Set(c.rows.flatMap(r => anLabels(r, c.catF, c.table))).size), col(c.catF)]);
    K('top_cat', 'cat', ['Top category', 'Kategori teratas'], 'cat', c => { const t = topOf(byC(c), r => r.length)[0]; return t ? [esc(t.k), T(`${t.rows.length} rows`, `${t.rows.length} baris`)] : ['-', '']; });
    K('top_cat_share', 'cat', ['Top category share', 'Porsi kategori teratas'], 'cat', c => { const t = topOf(byC(c), r => r.length)[0]; return t ? [pc(t.rows.length, c.rows.length), esc(t.k)] : ['-', '']; });
    K('rare_cat', 'cat', ['Rarest category', 'Kategori tersedikit'], 'cat', c => { const t = topOf(byC(c), r => r.length).pop(); return t ? [esc(t.k), T(`${t.rows.length} rows`, `${t.rows.length} baris`)] : ['-', '']; });
    K('cat_empty', 'cat', ['Rows without category', 'Baris tanpa kategori'], 'cat', c => { const n = c.rows.filter(r => !anLabels(r, c.catF, c.table).length).length; return [fmtN(n), pc(n, c.rows.length) + T(' of rows', ' dari baris')]; }, '#f59e0b');
    K('top_cat_money', 'cat', ['Top category by value', 'Kategori bernilai tertinggi'], 'cat', c => { if (!c.moneyF) return ['-', T('needs a Currency column', 'butuh kolom Currency')]; const t = topOf(byC(c), r => sum(r.map(x => money(c, x))))[0]; return t ? [esc(t.k), fmtRp(t.s)] : ['-', '']; });
    W.push({ id: 'cat_money_bars', g: 'cat', extra: true, size: 'half', label: () => T('Value per category', 'Nilai per kategori'), title: c => T('Value per ', 'Nilai per ') + c.catF.name, need: c => !!(c.catF && c.moneyF), miss: () => T('a Category and a Currency column', 'kolom Kategori dan Currency'),
      why: c => T(`Sums ${col(c.moneyF)} for each ${col(c.catF)}`, `Menjumlahkan ${col(c.moneyF)} untuk tiap ${col(c.catF)}`),
      render: c => { const l = topOf(byC(c), r => sum(r.map(x => money(c, x)))).slice(0, 8), mx = Math.max(...l.map(x => x.s), 1);
        return `<div class="ad-bars" translate="no">${l.map(x => `<div class="ad-bar"><span class="ad-bn">${esc(x.k)}</span><div class="ad-track an-grow"><i style="width:${x.s / mx * 100}%;background:#7c3aed"></i></div><span class="ad-bv">${fmtCompactRp(x.s)}</span></div>`).join('')}</div>`; } });

    // ============ SKOR (5)
    const sv = c => nums(c, c.scoreF).map(x => x.v);
    K('score_max', 'score', ['Highest score', 'Skor tertinggi'], 'score', c => { const t = nums(c, c.scoreF).sort((a, b) => b.v - a.v)[0]; return t ? [fmtN(t.v), ttl(c, t.r)] : ['-', '']; }, '#16a34a');
    K('score_min', 'score', ['Lowest score', 'Skor terendah'], 'score', c => { const t = nums(c, c.scoreF).sort((a, b) => a.v - b.v)[0]; return t ? [fmtN(t.v), ttl(c, t.r)] : ['-', '']; }, '#dc2626');
    K('score_median', 'score', ['Median score', 'Skor median'], 'score', c => [fmtN(median(sv(c))), col(c.scoreF)]);
    K('score_high', 'score', ['High scores (4+)', 'Skor tinggi (4+)'], 'score', c => { const a = sv(c), n = a.filter(x => x >= 4).length; return [pc(n, a.length), T(`${n} rows`, `${n} baris`)]; }, '#16a34a');
    K('score_low', 'score', ['Low scores (2 or less)', 'Skor rendah (2 atau kurang)'], 'score', c => { const a = sv(c), n = a.filter(x => x <= 2).length; return [pc(n, a.length), T(`${n} rows`, `${n} baris`)]; }, '#dc2626');

    // ============ GRAFIK & DAFTAR (3)
    W.push({ id: 'weekday_dist', g: 'chart', extra: true, size: 'half', label: () => T('Rows per weekday', 'Baris per hari dalam minggu'), title: () => T('Rows per weekday', 'Baris per hari dalam minggu'), need: NEED.date, miss: MISS.date,
      why: c => T(`Counts rows by weekday of ${col(dateOf(c))}`, `Menghitung baris menurut hari dari ${col(dateOf(c))}`),
      render: c => { const m = [0, 0, 0, 0, 0, 0, 0]; dated(c).forEach(x => m[new Date(x.d).getDay()]++); const order = [1, 2, 3, 4, 5, 6, 0], mx = Math.max(...m, 1);
        return `<div class="ad-hist an-hist" translate="no">${order.map(i => `<div><small style="font-weight:700;color:#0f172a">${m[i]}</small><i style="height:${Math.max(4, m[i] / mx * 74)}px"></i><span>${dayName(i).slice(0, 3)}</span></div>`).join('')}</div>`; } });
    W.push({ id: 'aging_buckets', g: 'chart', extra: true, size: 'half', label: () => T('Open rows by age', 'Baris terbuka menurut umur'), title: () => T('Open rows by age', 'Baris terbuka menurut umur'), need: c => !!(c.statusF && dateOf(c)), miss: () => T('a Status and a Date column', 'kolom Status dan Tanggal'),
      why: c => T(`Age of open rows since ${col(dateOf(c))}`, `Umur baris terbuka sejak ${col(dateOf(c))}`),
      render: c => { const a = c.rows.filter(r => anIsOpen(r, c.statusF)).map(r => anDateOf(r, dateOf(c), c.table)).filter(x => x !== null).map(d => Math.max(0, Math.round((day0 - d) / DAY_MS)));
        const B = [['0–7', x => x <= 7, '#16a34a'], ['8–14', x => x > 7 && x <= 14, '#84cc16'], ['15–30', x => x > 14 && x <= 30, '#f59e0b'], ['30+', x => x > 30, '#dc2626']].map(([l, f, k]) => [l, a.filter(f).length, k]), mx = Math.max(...B.map(b => b[1]), 1);
        return `<div class="ad-hist an-hist" translate="no">${B.map(([l, n, k]) => `<div><small style="font-weight:700;color:#0f172a">${n}</small><i style="height:${Math.max(4, n / mx * 74)}px;background:${k}"></i><span>${l} ${T('d', 'hr')}</span></div>`).join('')}</div>`; } });
    W.push({ id: 'recent_rows', g: 'chart', extra: true, size: 'half', label: () => T('Most recent rows', 'Baris terbaru'), title: () => T('Most recent rows', 'Baris terbaru'), need: c => !!dateOf(c) && c.rows.length > 0, miss: MISS.date,
      why: c => T(`Newest rows by ${col(dateOf(c))}`, `Baris terbaru menurut ${col(dateOf(c))}`),
      render: c => { const l = dated(c).sort((a, b) => b.d - a.d).slice(0, 8); return `<ol class="ad-rank" translate="no">${l.map((x, i) => `<li><span class="ad-rk">${i + 1}</span><span class="ad-rt">${esc(anTitleOf(c, x.r))}</span><b>${fmtD(x.d)}</b></li>`).join('')}</ol>`; } });
  })();
