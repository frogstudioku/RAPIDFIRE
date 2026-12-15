/* Dashboard analitik dinamis per tabel.
   Dasar: TIPE kolom + PERAN kolom (field-roles.js) + profiling isi data, bukan nama kolom.
   Indikator hanya tampil jika kombinasi kolomnya lengkap. Indikator yang tidak cocok dapat dihapus (Creator)
   dan disimpan pada tabel (table.dashboard) sehingga dibagikan ke seluruh anggota workspace. */
'use strict';

  const AN = { period: 'all', gran: 'auto', panel: '' };      // panel: '' | 'cols' | 'inds'
  const AN_COLORS = ['#2563eb', '#f59e0b', '#16a34a', '#dc2626', '#7c3aed', '#0891b2', '#ea580c', '#db2777', '#65a30d', '#475569'];
  const DAY_MS = 86400000;
  const T = (en, id) => (typeof LANG !== 'undefined' && LANG === 'id') ? id : en;

  // ------------------------------------------------------------ tanggal
  function anParseDate(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    const s = String(v).trim(); let m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return new Date(+m[1], +m[2] - 1, +m[3]).getTime();
    if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return new Date(+m[3], +m[2] - 1, +m[1]).getTime();
    const t = Date.parse(s);
    if (isNaN(t)) return null;
    const d = new Date(t);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }
  const anDay = ms => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const anWeekStart = ms => { const d = new Date(anDay(ms)); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const anMonthStart = ms => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
  const anQuarterStart = ms => { const d = new Date(ms); return new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1).getTime(); };
  function anNextBucket(start, g) {
    const d = new Date(start);
    if (g === 'day') d.setDate(d.getDate() + 1); else if (g === 'week') d.setDate(d.getDate() + 7); else d.setMonth(d.getMonth() + 1);
    return d.getTime();
  }
  const anBucketStart = (ms, g) => g === 'day' ? anDay(ms) : g === 'week' ? anWeekStart(ms) : anMonthStart(ms);
  function anBucketLabel(start, g) {
    const d = new Date(start);
    const m = d.toLocaleString(LANG === 'id' ? 'id-ID' : 'en-US', { month: 'short' });
    return g === 'month' ? m + ' ' + String(d.getFullYear()).slice(2) : d.getDate() + ' ' + m;
  }
  function anPeriodRange(p) {
    const now = Date.now();
    if (p === 'week') { const s = anWeekStart(now); return [s, anNextBucket(s, 'week')]; }
    if (p === 'month') { const s = anMonthStart(now); return [s, anNextBucket(s, 'month')]; }
    if (p === 'quarter') { const s = anQuarterStart(now); const e = new Date(s); e.setMonth(e.getMonth() + 3); return [s, e.getTime()]; }
    return null;
  }
  function anPrevRange(r, p) {
    const a = new Date(r[0]);
    if (p === 'week') a.setDate(a.getDate() - 7); else if (p === 'month') a.setMonth(a.getMonth() - 1); else a.setMonth(a.getMonth() - 3);
    return [a.getTime(), r[0]];
  }

  // ------------------------------------------------------------ nilai sel
  function anVal(rec, f, table) {
    if (f.type === 'formula') { try { return evaluateFormula(f.formula, rec, table, f); } catch (e) { return null; } }
    if (f.type === 'created_time') return rec._createdAt;
    if (f.type === 'modified_time') return rec._modifiedAt || rec._createdAt;
    return rec[f.id];
  }
  function anNum(rec, f, table) {
    const v = anVal(rec, f, table);
    if (v === '' || v === null || v === undefined || typeof v === 'boolean' || Array.isArray(v)) return null;
    const n = Number(String(v).replace(',', '.'));
    return isFinite(n) ? n : null;
  }
  function anDateOf(rec, f, table) {
    const v = anVal(rec, f, table);
    if (f.type === 'created_time' || f.type === 'modified_time') return v && typeof parseStamp === 'function' ? (parseStamp(v) || null) : null;
    return anParseDate(v);
  }
  function anLabels(rec, f, table) {
    const v = anVal(rec, f, table);
    if (v === null || v === undefined || v === '') return [];
    if (typeof v === 'boolean') return [v ? T('Yes', 'Ya') : T('No', 'Tidak')];
    if (Array.isArray(v)) return v.map(x => String((x && x.name) || x)).filter(Boolean);
    const s = String(v).trim();
    return s ? [s] : [];
  }
  const anIsEmpty = v => v === '' || v === null || v === undefined || (Array.isArray(v) && !v.length);

  // ------------------------------------------------------------ profiling kolom
  // Memindai 50 baris pertama untuk memastikan isi kolom benar-benar angka / tanggal / kategori.
  function profileColumns(rows, fields, table) {
    const sample = rows.slice(0, 50);
    return fields.map(f => {
      const raw = sample.map(r => anVal(r, f, table));
      const filled = raw.filter(v => !anIsEmpty(v));
      const n = filled.length;
      const plain = filled.filter(v => typeof v !== 'boolean' && !Array.isArray(v));
      const nums = plain.filter(v => String(v).trim() !== '' && isFinite(Number(String(v).replace(',', '.')))).length;
      const dates = (f.type === 'created_time' || f.type === 'modified_time') ? plain.length
        : plain.filter(v => isNaN(Number(v)) && anParseDate(v) !== null).length;
      const distinct = new Set(filled.map(v => JSON.stringify(v))).size;
      let kind;
      if (f.type === 'attachment') kind = 'file';
      else if (f.type === 'checkbox') kind = 'boolean';
      else if (n === 0) kind = 'empty';
      else if (nums / n >= 0.9) kind = 'number';
      else if (dates / n >= 0.9) kind = 'date';
      else if (['select', 'multiselect', 'collaborator'].includes(f.type)) kind = 'category';
      else if (distinct / n <= 0.6) kind = 'category';
      else kind = 'text';
      return {
        id: f.id, name: f.name, type: f.type, kind, sample: sample.length, filled: n,
        filledPct: sample.length ? Math.round(n / sample.length * 100) : 0,
        distinct, numericPct: n ? Math.round(nums / n * 100) : 0, datePct: n ? Math.round(dates / n * 100) : 0
      };
    });
  }
  const AN_KIND = () => ({
    number: T('Numbers', 'Angka'), date: T('Dates', 'Tanggal'), category: T('Categories', 'Kategori'),
    text: T('Free text', 'Teks bebas'), boolean: T('Checkbox', 'Centang'), file: T('Files', 'File'), empty: T('Empty', 'Kosong')
  });

  // Role efektif: koreksi manual > hasil profiling (formula, teks unik) > default dari tipe.
  function anRole(f, p) {
    if (f.roleManual) return getFieldRole(f);
    if (f.type === 'formula') return p.kind === 'number' ? 'metric_number' : p.kind === 'date' ? 'date' : 'general';
    const r = getFieldRole(f);
    if (r === 'category' && p.kind === 'text') return 'general';       // teks yang hampir semuanya unik bukan kategori
    return r;
  }

  // ------------------------------------------------------------ status selesai
  const AN_DONE_RE = /^(done|completed?|selesai|approved|closed|closing|won|finished|fa|paid|lunas|resolved|delivered)$/i;
  function anDoneSet(f) {
    if (Array.isArray(f.doneOptions)) return new Set(f.doneOptions);
    return new Set((f.options || []).map(o => o.label).filter(l => AN_DONE_RE.test(String(l).trim())));
  }
  function anIsDone(rec, f) {
    if (f.type === 'checkbox') return !!rec[f.id];
    const v = rec[f.id], s = anDoneSet(f);
    const one = x => s.has(x) || (!(f.options || []).length && !Array.isArray(f.doneOptions) && AN_DONE_RE.test(String(x).trim()));
    return Array.isArray(v) ? v.some(one) : one(v);
  }

  // ------------------------------------------------------------ konteks analisa
  function anContext(base, table) {
    const prof = profileColumns(table.records, table.fields, table);
    const byId = Object.fromEntries(prof.map(p => [p.id, p]));
    const roleOf = f => anRole(f, byId[f.id]);
    const cfg = (table.dashboard && table.dashboard.settings) || {};
    const pick = (key, pred) => {
      if (cfg[key] === 'none') return null;
      if (cfg[key]) { const f = table.fields.find(x => x.id === cfg[key]); if (f) return f; }
      return table.fields.find(pred) || null;
    };
    const dateF = pick('date', f => roleOf(f) === 'date' && f.type === 'date') || pick('date', f => roleOf(f) === 'date');
    const statusF = pick('status', f => roleOf(f) === 'status');
    const personF = pick('person', f => roleOf(f) === 'person');
    const moneyF = pick('money', f => roleOf(f) === 'metric_money');
    const catF = pick('category', f => roleOf(f) === 'category' && f !== statusF && f !== personF);
    const scoreF = pick('score', f => roleOf(f) === 'score');
    const targetF = cfg.target && cfg.target !== 'none' ? table.fields.find(f => f.id === cfg.target) : null;
    const actualF = cfg.actual && cfg.actual !== 'none' ? table.fields.find(f => f.id === cfg.actual) : null;
    const relationFs = table.fields.filter(f => roleOf(f) === 'relation');
    const titleF = table.fields.find(f => f.type === 'text') || table.fields[0];

    const all = table.records;
    let rows = all, prevRows = null;
    const range = dateF ? anPeriodRange(AN.period) : null;
    if (range) {
      const inR = (r, a) => { const d = anDateOf(r, dateF, table); return d !== null && d >= a[0] && d < a[1]; };
      rows = all.filter(r => inR(r, range));
      const pr = anPrevRange(range, AN.period);
      prevRows = all.filter(r => inR(r, pr));
    }
    const dates = dateF ? rows.map(r => anDateOf(r, dateF, table)).filter(d => d !== null) : [];
    let gran = AN.gran;
    if (gran === 'auto') {
      if (AN.period === 'week' || AN.period === 'month') gran = 'day';
      else if (AN.period === 'quarter') gran = 'week';
      else {
        const span = dates.length ? (Math.max(...dates) - Math.min(...dates)) / DAY_MS : 0;
        gran = span <= 45 ? 'day' : span <= 200 ? 'week' : 'month';
      }
    }
    return { base, table, prof, byId, roleOf, cfg, dateF, deadlineF: dateF && dateF.type === 'date' ? dateF : null, statusF, personF, moneyF, catF, scoreF, targetF, actualF, relationFs, titleF, all, rows, prevRows, gran, range };
  }

  function anSeries(ctx, rows, g) {
    g = g || ctx.gran;
    if (!ctx.dateF) return [];
    const map = new Map();
    rows.forEach(r => {
      const d = anDateOf(r, ctx.dateF, ctx.table);
      if (d === null) return;
      const k = anBucketStart(d, g);
      if (!map.has(k)) map.set(k, { start: k, count: 0, money: 0, rows: [] });
      const b = map.get(k);
      b.count++; b.rows.push(r);
      if (ctx.moneyF) b.money += anNum(r, ctx.moneyF, ctx.table) || 0;
    });
    if (!map.size) return [];
    const keys = [...map.keys()].sort((a, b) => a - b);
    const out = [];
    for (let t = keys[0], i = 0; t <= keys[keys.length - 1] && i < 400; t = anNextBucket(t, g), i++) {
      const b = map.get(t) || { start: t, count: 0, money: 0, rows: [] };
      b.label = anBucketLabel(t, g);
      out.push(b);
    }
    return out.length > 60 ? out.slice(-60) : out;
  }

  // ------------------------------------------------------------ format & SVG
  const fmtN = n => (Math.round(n * 10) / 10).toLocaleString('id-ID');
  const fmtP = n => (Math.round(n * 10) / 10).toLocaleString('id-ID') + '%';
  const fmtRp = n => formatRupiah(Math.round(n));
  function fmtCompactRp(n) {
    const a = Math.abs(n), s = n < 0 ? '-' : '';
    const f = (x, u) => s + 'Rp ' + (Math.round(x * 10) / 10).toLocaleString('id-ID') + ' ' + u;
    if (a >= 1e12) return f(a / 1e12, 'T'); if (a >= 1e9) return f(a / 1e9, 'M'); if (a >= 1e6) return f(a / 1e6, 'jt'); if (a >= 1e3) return f(a / 1e3, 'rb');
    return s + 'Rp ' + Math.round(a);
  }
  let anUid = 0;
  function spark(vals, color) {
    if (!vals || vals.length < 2) return '';
    const w = 120, h = 34, mx = Math.max(...vals), mn = Math.min(...vals), rg = (mx - mn) || 1;
    const pts = vals.map((v, i) => [i / (vals.length - 1) * w, h - 3 - (v - mn) / rg * (h - 8)]);
    const id = 'sg' + (++anUid);
    const line = pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    return `<svg class="ad-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".25"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><polygon points="0,${h} ${line} ${w},${h}" fill="url(#${id})"/><polyline points="${line}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }
  // series: [{name,color,values,axis:'l'|'r',dashFrom?,fmt}]
  function lineChart(labels, series, opts = {}) {
    const W = 640, H = opts.h || 230, L = 52, R = series.some(s => s.axis === 'r') ? 52 : 14, Tp = 14, B = 28;
    const iw = W - L - R, ih = H - Tp - B, n = labels.length;
    const rng = ax => {
      const v = series.filter(s => (s.axis || 'l') === ax).flatMap(s => s.values.filter(x => x !== null));
      if (!v.length) return null;
      let mx = Math.max(...v, 0), mn = Math.min(...v, 0); if (mx === mn) mx = mn + 1;
      return { mx, mn };
    };
    const rl = rng('l'), rr = rng('r');
    const xs = i => L + (n <= 1 ? iw / 2 : i / (n - 1) * iw);
    const ys = (v, r) => Tp + ih - (v - r.mn) / (r.mx - r.mn) * ih;
    let g = '';
    for (let i = 0; i <= 4; i++) {
      const y = Tp + ih * i / 4;
      g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>`;
      if (rl) g += `<text x="${L - 6}" y="${y + 3}" text-anchor="end" font-size="10" fill="#94a3b8">${(series.find(s => (s.axis || 'l') === 'l').fmt || fmtN)(rl.mx - (rl.mx - rl.mn) * i / 4)}</text>`;
      if (rr) g += `<text x="${W - R + 6}" y="${y + 3}" font-size="10" fill="#94a3b8">${(series.find(s => s.axis === 'r').fmt || fmtN)(rr.mx - (rr.mx - rr.mn) * i / 4)}</text>`;
    }
    const step = Math.max(1, Math.ceil(n / 8));
    labels.forEach((lb, i) => { if (i % step === 0 || i === n - 1) g += `<text x="${xs(i)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#94a3b8">${esc(lb)}</text>`; });
    series.forEach(s => {
      const r = (s.axis === 'r' ? rr : rl);
      const pts = s.values.map((v, i) => v === null ? null : [xs(i), ys(v, r)]);
      const cut = s.dashFrom === undefined ? pts.length : s.dashFrom;
      const solid = pts.slice(0, cut).filter(Boolean), dash = pts.slice(Math.max(0, cut - 1)).filter(Boolean);
      if (s.area && solid.length > 1) {
        const id = 'lg' + (++anUid);
        g += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".22"/><stop offset="1" stop-color="${s.color}" stop-opacity="0"/></linearGradient></defs><polygon points="${solid[0][0]},${Tp + ih} ${solid.map(p => p.join(',')).join(' ')} ${solid[solid.length - 1][0]},${Tp + ih}" fill="url(#${id})"/>`;
      }
      if (solid.length) g += `<polyline points="${solid.map(p => p.join(',')).join(' ')}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
      if (dash.length > 1 && s.dashFrom !== undefined) g += `<polyline points="${dash.map(p => p.join(',')).join(' ')}" fill="none" stroke="${s.color}" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round"/>`;
      pts.forEach((p, i) => { if (p) g += `<circle cx="${p[0]}" cy="${p[1]}" r="${n > 30 ? 2.5 : 3.5}" fill="${i >= cut ? '#fff' : s.color}" stroke="${s.color}" stroke-width="1.5"><title>${esc(labels[i])} · ${esc(s.name)}: ${esc((s.fmt || fmtN)(s.values[i]))}</title></circle>`; });
    });
    return `<svg class="ad-line" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label || '')}">${g}</svg>`;
  }
  function donut(items, center, sub) {
    const tot = items.reduce((a, b) => a + b.value, 0) || 1;
    let off = 0;
    const R = 46, C = 2 * Math.PI * R;
    const arcs = items.map(it => {
      const len = it.value / tot * C;
      const a = `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${it.color}" stroke-width="16" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"><title>${esc(it.label)}: ${esc(it.text || fmtN(it.value))}</title></circle>`;
      off += len; return a;
    }).join('');
    return `<svg class="ad-donut" viewBox="0 0 120 120"><circle cx="60" cy="60" r="${R}" fill="none" stroke="#f1f5f9" stroke-width="16"/>${arcs}<text x="60" y="${sub ? 58 : 64}" text-anchor="middle" font-size="${String(center).length > 9 ? 11 : 15}" font-weight="800" fill="#0f172a">${esc(center)}</text>${sub ? `<text x="60" y="73" text-anchor="middle" font-size="8" fill="#94a3b8">${esc(sub)}</text>` : ''}</svg>`;
  }
  function legend(items, tot, valFmt) {
    return `<ul class="ad-legend" translate="no">${items.map(it => `<li><i style="background:${it.color}"></i><span class="ad-lg-n">${esc(it.label)}</span><b>${tot ? fmtP(it.value / tot * 100) : ''}</b>${valFmt ? `<em>${esc(valFmt(it.value))}</em>` : ''}</li>`).join('')}</ul>`;
  }
  // Top N + "Lainnya"
  function topN(map, n, colors) {
    const arr = [...map.entries()].sort((a, b) => b[1] - a[1]);
    const head = arr.slice(0, n).map(([label, value], i) => ({ label, value, color: colors ? colors(label, i) : AN_COLORS[i % AN_COLORS.length] }));
    const rest = arr.slice(n).reduce((s, x) => s + x[1], 0);
    if (rest > 0) head.push({ label: T('Other', 'Lainnya'), value: rest, color: '#cbd5e1' });
    return head;
  }
  function delta(cur, prev, goodUp = true) {
    if (prev === null || prev === undefined || prev === 0 || cur === null) return '';
    const p = (cur - prev) / Math.abs(prev) * 100;
    if (!isFinite(p)) return '';
    const up = p >= 0, good = up === goodUp;
    return `<span class="ad-delta ${good ? 'good' : 'bad'}">${up ? '▲' : '▼'} ${fmtP(Math.abs(p))}</span>`;
  }

  // ------------------------------------------------------------ pembantu data
  function sumMoney(ctx, rows) { return rows.reduce((s, r) => s + (anNum(r, ctx.moneyF, ctx.table) || 0), 0); }
  function primary(ctx, ser) {     // seri utama untuk tren / forecast / anomali
    return ctx.moneyF ? { name: ctx.moneyF.name, vals: ser.map(b => b.money), fmt: fmtCompactRp, money: true } : { name: T('Rows', 'Baris'), vals: ser.map(b => b.count), fmt: fmtN, money: false };
  }
  function overdueInfo(ctx) {
    const t0 = anDay(Date.now());
    let overdue = 0, today = 0, week = 0;
    ctx.rows.forEach(r => {
      if (anIsDone(r, ctx.statusF)) return;
      const d = anDateOf(r, ctx.deadlineF, ctx.table);
      if (d === null) return;
      if (d < t0) overdue++; else if (d === t0) { today++; week++; } else if (d <= t0 + 7 * DAY_MS) week++;
    });
    return { overdue, today, week };
  }
  const colN = f => `<b translate="no">${esc(f.name)}</b>`;
  function statusColors(ctx) {
    const f = ctx.statusF;
    if (f.type === 'checkbox') return label => label === T('Yes', 'Ya') ? '#16a34a' : '#cbd5e1';
    return (label, i) => {
      const k = (f.options || []).findIndex(o => o.label === label);
      return k >= 0 && f.colorCode !== false ? optHex(f.options[k], k) : AN_COLORS[i % AN_COLORS.length];
    };
  }

  // ------------------------------------------------------------ daftar indikator
  // need(ctx) -> boolean ; why(ctx) -> teks "muncul karena" ; miss() -> kolom yang perlu ditambahkan.
  const AN_WIDGETS = [
    { id: 'kpi_rows', size: 'kpi', title: () => T('Total rows', 'Total baris'),
      need: () => true, why: () => T('Always shown', 'Selalu tampil'), miss: () => '',
      render: (c) => {
        const ser = anSeries(c, c.rows);
        return kpiBody(fmtN(c.rows.length), c.prevRows ? delta(c.rows.length, c.prevRows.length) : '', c.dateF ? T('in the selected period', 'pada periode terpilih') : T('in this table', 'di tabel ini'), spark(ser.map(b => b.count), '#ef4444'));
      } },
    { id: 'kpi_money', size: 'kpi', title: (c) => T('Total ', 'Total ') + c.moneyF.name,
      need: c => !!c.moneyF, why: c => T(`Shown because column ${colN(c.moneyF)} is Money`, `Muncul karena kolom ${colN(c.moneyF)} berperan Uang`) + (c.dateF ? T(` and ${colN(c.dateF)} is a date (trend)`, ` dan ${colN(c.dateF)} adalah tanggal (tren)`) : ''),
      miss: () => T('a Currency (money) column', 'kolom Currency (uang)'),
      render: c => {
        const tot = sumMoney(c, c.rows), ser = anSeries(c, c.rows);
        return kpiBody(fmtRp(tot), c.prevRows ? delta(tot, sumMoney(c, c.prevRows)) : '', T('sum of all rows', 'jumlah seluruh baris'), spark(ser.map(b => b.money), '#06b6d4'));
      } },
    { id: 'kpi_money_avg', size: 'kpi', title: c => c.dateF ? T('Average per period', 'Rata-rata per periode') : T('Average per row', 'Rata-rata per baris'),
      need: c => !!c.moneyF, why: c => T(`Shown because column ${colN(c.moneyF)} is Money`, `Muncul karena kolom ${colN(c.moneyF)} berperan Uang`), miss: () => '',
      render: c => {
        const ser = anSeries(c, c.rows);
        const avg = c.dateF && ser.length ? sumMoney(c, c.rows) / ser.length : (c.rows.length ? sumMoney(c, c.rows) / c.rows.length : 0);
        const unit = { day: T('per day', 'per hari'), week: T('per week', 'per minggu'), month: T('per month', 'per bulan') }[c.gran];
        return kpiBody(fmtRp(avg), '', c.dateF ? unit : T('per row', 'per baris'), spark(ser.map(b => b.money), '#7c3aed'));
      } },
    { id: 'kpi_done', size: 'kpi', title: () => T('% Completed', '% Selesai'),
      need: c => !!c.statusF, why: c => T(`Shown because column ${colN(c.statusF)} is Status`, `Muncul karena kolom ${colN(c.statusF)} berperan Status`),
      miss: () => T('a Status column (Single select or Checkbox)', 'kolom Status (Single select atau Checkbox)'),
      render: c => {
        const d = c.rows.filter(r => anIsDone(r, c.statusF)).length, pc = c.rows.length ? d / c.rows.length * 100 : 0;
        let pv = '';
        if (c.prevRows && c.prevRows.length) pv = delta(pc, c.prevRows.filter(r => anIsDone(r, c.statusF)).length / c.prevRows.length * 100);
        return kpiBody(fmtP(pc), pv, T(`${d} of ${c.rows.length} completed`, `${d} dari ${c.rows.length} selesai`), '');
      } },
    { id: 'kpi_overdue', size: 'kpi', title: () => T('Overdue', 'Terlambat'),
      need: c => !!(c.statusF && c.deadlineF), why: c => T(`Shown because there is ${colN(c.deadlineF)} (Date) + ${colN(c.statusF)} (Status)`, `Muncul karena ada kolom ${colN(c.deadlineF)} (Tanggal) + ${colN(c.statusF)} (Status)`),
      miss: () => T('a Date column (deadline) and a Status column', 'kolom Tanggal (tenggat) dan kolom Status'),
      render: c => {
        const o = overdueInfo(c);
        return kpiBody(`<span style="color:${o.overdue ? '#dc2626' : '#16a34a'}">${fmtN(o.overdue)}</span>`, '', T(`Due today ${o.today} · next 7 days ${o.week}`, `Jatuh tempo hari ini ${o.today} · 7 hari ke depan ${o.week}`), '');
      } },
    { id: 'kpi_score', size: 'kpi', title: c => T('Average ', 'Rata-rata ') + c.scoreF.name,
      need: c => !!c.scoreF, why: c => T(`Shown because column ${colN(c.scoreF)} is a Score`, `Muncul karena kolom ${colN(c.scoreF)} berperan Skor`),
      miss: () => T('a Rating or Score column', 'kolom Rating atau Skor'),
      render: c => {
        const v = c.rows.map(r => anNum(r, c.scoreF, c.table)).filter(x => x !== null);
        return kpiBody(v.length ? fmtN(v.reduce((a, b) => a + b, 0) / v.length) : '–', '', T(`${v.length} rated rows`, `${v.length} baris bernilai`), '');
      } },
    { id: 'kpi_attain', size: 'kpi', title: () => T('Target achievement', 'Pencapaian target'),
      need: c => !!(c.targetF && c.actualF), why: c => T(`Shown because target ${colN(c.targetF)} and actual ${colN(c.actualF)} are set`, `Muncul karena target ${colN(c.targetF)} dan realisasi ${colN(c.actualF)} sudah dipilih`),
      miss: () => T('two Number columns, then pick them as Target and Actual in Columns & settings', 'dua kolom Number, lalu pilih sebagai Target dan Realisasi di Kolom & pengaturan'),
      render: c => {
        const tg = c.rows.reduce((s, r) => s + (anNum(r, c.targetF, c.table) || 0), 0), ac = c.rows.reduce((s, r) => s + (anNum(r, c.actualF, c.table) || 0), 0);
        const pc = tg ? ac / tg * 100 : 0;
        const st = !tg ? '–' : pc > 100 ? T('Over', 'Over') : pc === 100 ? T('Achieved', 'Tercapai') : T('Not yet', 'Belum');
        return kpiBody(fmtP(pc), `<span class="ad-delta ${pc >= 100 ? 'good' : 'bad'}">${esc(st)}</span>`, T(`Gap ${fmtN(ac - tg)} (actual ${fmtN(ac)} / target ${fmtN(tg)})`, `Selisih ${fmtN(ac - tg)} (realisasi ${fmtN(ac)} / target ${fmtN(tg)})`), '');
      } },

    { id: 'trend', size: 'wide', title: c => c.moneyF ? T('Performance trend', 'Tren kinerja') : T('Rows over time', 'Baris dari waktu ke waktu'),
      need: c => !!c.dateF && anSeries(c, c.rows).length >= 2, why: c => T(`Shown because there is a date column ${colN(c.dateF)}`, `Muncul karena ada kolom tanggal ${colN(c.dateF)}`) + (c.moneyF ? T(` and money column ${colN(c.moneyF)}`, ` dan kolom uang ${colN(c.moneyF)}`) : ''),
      miss: () => T('a Date column with at least two different periods of data', 'kolom Tanggal dengan data minimal dua periode berbeda'),
      render: c => {
        const ser = anSeries(c, c.rows);
        const s = [{ name: T('Rows', 'Baris'), color: '#ef4444', values: ser.map(b => b.count), axis: c.moneyF ? 'r' : 'l', fmt: fmtN, area: !c.moneyF }];
        if (c.moneyF) s.unshift({ name: c.moneyF.name, color: '#2563eb', values: ser.map(b => b.money), axis: 'l', fmt: fmtCompactRp, area: true });
        const sel = `<select class="ad-sel" data-an-sel="gran" aria-label="${T('Group by', 'Kelompokkan')}">${['auto', 'day', 'week', 'month'].map(g => `<option value="${g}" ${AN.gran === g ? 'selected' : ''}>${{ auto: T('Auto', 'Otomatis'), day: T('Daily', 'Harian'), week: T('Weekly', 'Mingguan'), month: T('Monthly', 'Bulanan') }[g]}</option>`).join('')}</select>`;
        return `<div class="ad-tools">${sel}<div class="ad-key" translate="no">${s.map(x => `<span><i style="background:${x.color}"></i>${esc(x.name)}</span>`).join('')}</div></div>${lineChart(ser.map(b => b.label), s, { label: 'trend' })}`;
      } },
    { id: 'forecast', size: 'third', title: () => T('Forecast (next 3 periods)', 'Perkiraan (3 periode ke depan)'),
      need: c => !!c.dateF && anSeries(c, c.rows).length >= 4, why: c => T(`Linear projection from ${colN(c.dateF)}${c.moneyF ? ' + ' + colN(c.moneyF) : ''} (at least 4 periods of data)`, `Proyeksi linear dari ${colN(c.dateF)}${c.moneyF ? ' + ' + colN(c.moneyF) : ''} (minimal 4 periode data)`),
      miss: () => T('a Date column with at least 4 periods of data', 'kolom Tanggal dengan minimal 4 periode data'),
      render: c => {
        const ser = anSeries(c, c.rows).slice(-12), p = primary(c, ser), n = p.vals.length;
        const mx = (n - 1) / 2, my = p.vals.reduce((a, b) => a + b, 0) / n;
        let num = 0, den = 0; p.vals.forEach((y, i) => { num += (i - mx) * (y - my); den += (i - mx) ** 2; });
        const sl = den ? num / den : 0, ic = my - sl * mx;
        const fc = [1, 2, 3].map(k => Math.max(0, ic + sl * (n - 1 + k)));
        const last3 = p.vals.slice(-3).reduce((a, b) => a + b, 0), next3 = fc.reduce((a, b) => a + b, 0);
        const labels = ser.map(b => b.label); let t = ser[n - 1].start;
        fc.forEach(() => { t = anNextBucket(t, c.gran); labels.push(anBucketLabel(t, c.gran)); });
        return `<div class="ad-big">${esc(p.money ? fmtRp(next3) : fmtN(next3))} ${delta(next3, last3)}</div><div class="ad-sub">${T('Projected for next 3 periods vs last 3', 'Proyeksi 3 periode ke depan vs 3 periode terakhir')}</div>` +
          lineChart(labels, [{ name: T('Forecast', 'Perkiraan'), color: '#7c3aed', values: [...p.vals, ...fc], fmt: p.fmt, area: true, dashFrom: n }], { h: 170, label: 'forecast' });
      } },
    { id: 'status_dist', size: 'third', title: () => T('Status breakdown', 'Rincian status'),
      need: c => !!c.statusF && c.rows.length > 0, why: c => T(`Shown because column ${colN(c.statusF)} is Status`, `Muncul karena kolom ${colN(c.statusF)} berperan Status`), miss: () => '',
      render: c => {
        const m = new Map(); c.rows.forEach(r => { const l = anLabels(r, c.statusF, c.table); (l.length ? l : [T('(empty)', '(kosong)')]).forEach(x => m.set(x, (m.get(x) || 0) + 1)); });
        const items = topN(m, 6, statusColors(c)), tot = items.reduce((a, b) => a + b.value, 0);
        return `<div class="ad-donutrow">${donut(items, fmtN(tot), T('rows', 'baris'))}${legend(items, tot)}</div>`;
      } },
    { id: 'category_donut', size: 'third', title: c => c.moneyF ? T('Top categories by amount', 'Kategori teratas berdasarkan nominal') : T('Top categories', 'Kategori teratas'),
      need: c => !!c.catF && c.rows.length > 0, why: c => T(`Shown because column ${colN(c.catF)} is a Category`, `Muncul karena kolom ${colN(c.catF)} berperan Kategori`) + (c.moneyF ? T(` and ${colN(c.moneyF)} is Money`, ` dan ${colN(c.moneyF)} berperan Uang`) : ''),
      miss: () => T('a Single select / Text column used as a category', 'kolom Single select / Text sebagai kategori'),
      render: c => {
        const m = new Map();
        c.rows.forEach(r => { const v = c.moneyF ? (anNum(r, c.moneyF, c.table) || 0) : 1; const l = anLabels(r, c.catF, c.table); (l.length ? l : [T('(empty)', '(kosong)')]).forEach(x => m.set(x, (m.get(x) || 0) + v)); });
        const items = topN(m, 6), tot = items.reduce((a, b) => a + b.value, 0);
        const real = [...m.entries()].sort((a, b) => b[1] - a[1]);
        const foot = real.length > 1 ? `<div class="ad-foot" translate="no">${T('Largest', 'Terbesar')}: <b>${esc(real[0][0])}</b> · ${T('Smallest', 'Terkecil')}: <b>${esc(real[real.length - 1][0])}</b></div>` : '';
        const fm = c.moneyF ? fmtCompactRp : null;
        return `<div class="ad-donutrow">${donut(items, c.moneyF ? fmtCompactRp(tot) : fmtN(tot), c.moneyF ? '' : T('rows', 'baris'))}${legend(items, tot, fm)}</div>${foot}`;
      } },
    { id: 'anomalies', size: 'third', title: () => T('Alerts', 'Peringatan'),
      need: c => (!!c.dateF && anSeries(c, c.rows).length >= 4) || !!(c.statusF && c.deadlineF), why: c => T('Detected from period-to-period changes, overdue items and empty columns', 'Dideteksi dari perubahan antar periode, item terlambat, dan kolom kosong'), miss: () => '',
      render: c => {
        const al = [];
        const ser = anSeries(c, c.rows);
        if (ser.length >= 4) {
          const p = primary(c, ser);
          for (let i = ser.length - 1; i >= Math.max(3, ser.length - 3); i--) {
            const prev = p.vals.slice(Math.max(0, i - 4), i), mean = prev.reduce((a, b) => a + b, 0) / prev.length;
            if (mean > 0) { const ch = (p.vals[i] - mean) / mean * 100; if (Math.abs(ch) >= 30) al.push({ up: ch > 0, t: (ch > 0 ? T('Spike', 'Lonjakan') : T('Drop', 'Penurunan')) + ' · ' + ser[i].label, s: `${p.name}: ${p.fmt(p.vals[i])}`, v: (ch > 0 ? '+' : '') + fmtP(ch) }); }
          }
        }
        if (c.statusF && c.deadlineF) { const o = overdueInfo(c); if (o.overdue) al.push({ up: false, t: T('Overdue items', 'Item terlambat'), s: c.deadlineF.name, v: String(o.overdue) }); }
        c.prof.filter(p => p.filledPct < 50 && p.sample >= 5 && !['file'].includes(p.kind) && c.table.fields.find(f => f.id === p.id).type !== 'button').slice(0, 2)
          .forEach(p => al.push({ up: false, t: T('Mostly empty column', 'Kolom hampir kosong'), s: p.name, v: p.filledPct + '%' }));
        return `<ul class="ad-alerts" translate="no">${al.slice(0, 5).map(a => `<li><span class="ad-ico ${a.up ? 'up' : 'down'}">${a.up ? '↗' : '↘'}</span><div><b>${esc(a.t)}</b><small>${esc(a.s)}</small></div><em class="${a.up ? 'good' : 'bad'}">${esc(a.v)}</em></li>`).join('') || `<li class="ad-none">${T('No anomalies detected', 'Tidak ada anomali terdeteksi')}</li>`}</ul>`;
      } },
    { id: 'person_workload', size: 'half', title: () => T('Workload per person', 'Beban kerja per orang'),
      need: c => !!(c.personF && c.statusF) && c.rows.length > 0, why: c => T(`Shown because there is ${colN(c.personF)} (Person) + ${colN(c.statusF)} (Status)`, `Muncul karena ada kolom ${colN(c.personF)} (Orang) + ${colN(c.statusF)} (Status)`),
      miss: () => T('a Collaborator (person) column and a Status column', 'kolom Collaborator (orang) dan kolom Status'),
      render: c => {
        const m = new Map(), t0 = anDay(Date.now());
        c.rows.forEach(r => {
          const names = anLabels(r, c.personF, c.table); (names.length ? names : [T('Unassigned', 'Belum ditentukan')]).forEach(nm => {
            if (!m.has(nm)) m.set(nm, { total: 0, done: 0, over: 0 });
            const x = m.get(nm); x.total++;
            if (anIsDone(r, c.statusF)) x.done++;
            else if (c.deadlineF) { const d = anDateOf(r, c.deadlineF, c.table); if (d !== null && d < t0) x.over++; }
          });
        });
        const rows = [...m.entries()].sort((a, b) => b[1].total - a[1].total).slice(0, 8), mx = Math.max(...rows.map(r => r[1].total), 1);
        return `<div class="ad-bars" translate="no">${rows.map(([n, x]) => `<div class="ad-bar"><span class="ad-bn">${esc(n)}</span><div class="ad-track"><i style="width:${x.done / mx * 100}%;background:#16a34a"></i><i style="width:${x.over / mx * 100}%;background:#dc2626"></i><i style="width:${(x.total - x.done - x.over) / mx * 100}%;background:#2563eb"></i></div><span class="ad-bv">${x.total} · ✓${x.done}${c.deadlineF ? ' · ⚠' + x.over : ''}</span></div>`).join('')}</div>` +
          `<div class="ad-key"><span><i style="background:#16a34a"></i>${T('Completed', 'Selesai')}</span>${c.deadlineF ? `<span><i style="background:#dc2626"></i>${T('Overdue', 'Terlambat')}</span>` : ''}<span><i style="background:#2563eb"></i>${T('Open', 'Berjalan')}</span></div>`;
      } },
    { id: 'person_money', size: 'half', title: c => T('Amount per person', 'Nominal per orang'),
      need: c => !!(c.personF && c.moneyF) && c.rows.length > 0, why: c => T(`Shown because there is ${colN(c.personF)} (Person) + ${colN(c.moneyF)} (Money)`, `Muncul karena ada kolom ${colN(c.personF)} (Orang) + ${colN(c.moneyF)} (Uang)`),
      miss: () => T('a Collaborator (person) column and a Currency column', 'kolom Collaborator (orang) dan kolom Currency'),
      render: c => {
        const m = new Map();
        c.rows.forEach(r => { const v = anNum(r, c.moneyF, c.table) || 0; const names = anLabels(r, c.personF, c.table); (names.length ? names : [T('Unassigned', 'Belum ditentukan')]).forEach(n => m.set(n, (m.get(n) || 0) + v)); });
        const rows = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8), mx = Math.max(...rows.map(r => r[1]), 1);
        return `<div class="ad-bars" translate="no">${rows.map(([n, v]) => `<div class="ad-bar"><span class="ad-bn">${esc(n)}</span><div class="ad-track"><i style="width:${v / mx * 100}%;background:#7c3aed"></i></div><span class="ad-bv">${esc(fmtRp(v))}</span></div>`).join('')}</div>`;
      } },
    { id: 'score_dist', size: 'half', title: c => T('Score distribution', 'Distribusi skor'),
      need: c => !!c.scoreF && c.rows.some(r => anNum(r, c.scoreF, c.table) !== null), why: c => T(`Shown because column ${colN(c.scoreF)} is a Score`, `Muncul karena kolom ${colN(c.scoreF)} berperan Skor`), miss: () => '',
      render: c => {
        const items = c.rows.map(r => ({ r, v: anNum(r, c.scoreF, c.table) })).filter(x => x.v !== null);
        const vals = items.map(x => x.v), mx = Math.max(...vals), mn = Math.min(...vals);
        const bins = mx <= 5 && mn >= 0 ? [0, 1, 2, 3, 4, 5].filter(b => b >= Math.floor(mn) && b <= Math.ceil(mx)).map(b => ({ l: String(b), f: v => Math.round(v) === b }))
          : Array.from({ length: 5 }, (_, i) => { const lo = mn + (mx - mn) * i / 5, hi = mn + (mx - mn) * (i + 1) / 5; return { l: fmtN(lo) + '–' + fmtN(hi), f: v => v >= lo && (v < hi || (i === 4 && v <= hi)) }; });
        bins.forEach(b => b.n = vals.filter(b.f).length);
        const top = Math.max(...bins.map(b => b.n), 1);
        const sorted = [...items].sort((a, b) => b.v - a.v), nm = x => anLabels(x.r, c.titleF, c.table)[0] || '#' + (c.table.records.indexOf(x.r) + 1);
        const li = (x) => `<li><span translate="no">${esc(nm(x))}</span><b>${fmtN(x.v)}</b></li>`;
        return `<div class="ad-hist">${bins.map(b => `<div><i style="height:${Math.max(3, b.n / top * 70)}px"></i><b>${b.n}</b><span>${esc(b.l)}</span></div>`).join('')}</div>` +
          (items.length >= 4 ? `<div class="ad-two"><div><h5>Top 3</h5><ul>${sorted.slice(0, 3).map(li).join('')}</ul></div><div><h5>Bottom 3</h5><ul>${sorted.slice(-3).reverse().map(li).join('')}</ul></div></div>` : '');
      } },
    { id: 'heatmap', size: 'wide', title: c => T('Trend heatmap by ', 'Peta panas tren menurut ') + heatDim(c).name,
      need: c => !!c.dateF && !!heatDim(c) && anSeries(c, c.rows).length >= 2, why: c => T(`Shown because there is a date column ${colN(c.dateF)} and ${colN(heatDim(c))} to group by`, `Muncul karena ada kolom tanggal ${colN(c.dateF)} dan ${colN(heatDim(c))} untuk pengelompokan`),
      miss: () => T('a Date column and a Category / Status / Person column', 'kolom Tanggal dan kolom Kategori / Status / Orang'),
      render: c => {
        const f = heatDim(c), ser = anSeries(c, c.rows).slice(-8);
        const tot = new Map();
        ser.forEach(b => b.rows.forEach(r => anLabels(r, f, c.table).forEach(l => tot.set(l, (tot.get(l) || 0) + 1))));
        const dims = [...tot.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]);
        const cell = (d, b) => b.rows.reduce((s, r) => s + (anLabels(r, f, c.table).includes(d) ? (c.moneyF ? (anNum(r, c.moneyF, c.table) || 0) : 1) : 0), 0);
        const grid = dims.map(d => ser.map(b => cell(d, b))), mx = Math.max(...grid.flat(), 1);
        return `<div class="ad-heat-w"><table class="ad-heat" translate="no"><thead><tr><th></th>${ser.map(b => `<th>${esc(b.label)}</th>`).join('')}</tr></thead><tbody>${dims.map((d, i) => `<tr><th>${esc(d)}</th>${grid[i].map(v => `<td style="background:rgba(124,58,237,${(v / mx * 0.9).toFixed(2)});color:${v / mx > 0.55 ? '#fff' : '#475569'}" title="${esc(d)}: ${esc(c.moneyF ? fmtRp(v) : v)}">${v ? (c.moneyF ? fmtCompactRp(v).replace('Rp ', '') : v) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="ad-foot">${c.moneyF ? T('Values are totals of ', 'Nilai adalah total ') + esc(c.moneyF.name) : T('Values are row counts', 'Nilai adalah jumlah baris')}</div>`;
      } },
    { id: 'quality', size: 'third', title: () => T('Data quality', 'Kualitas data'),
      need: c => c.rows.length > 0, why: () => T('Always shown when the table has rows', 'Selalu tampil jika tabel punya baris'), miss: () => '',
      render: c => {
        const use = c.prof.filter((p, i) => !['file'].includes(p.kind) && c.table.fields[i].type !== 'button');
        const comp = use.length ? use.reduce((s, p) => s + p.filledPct, 0) / use.length : 100;
        const vp = [];
        use.forEach(p => { const r = c.roleOf(c.table.fields.find(f => f.id === p.id)); if (r === 'date') vp.push(p.datePct); else if (['metric_money', 'metric_number', 'score'].includes(r)) vp.push(p.numericPct); });
        const valid = vp.length ? vp.reduce((x, y) => x + y, 0) / vp.length : 100;
        const cats = c.table.fields.filter(f => ['select', 'multiselect', 'collaborator', 'text'].includes(f.type) && ['category', 'status', 'person'].includes(c.roleOf(f)));
        let cons = 100;
        if (cats.length) {
          let sc = 0; cats.forEach(f => { const raw = new Set(), norm = new Set(); c.rows.forEach(r => anLabels(r, f, c.table).forEach(l => { raw.add(l); norm.add(l.toLowerCase().replace(/\s+/g, ' ')); })); sc += raw.size ? norm.size / raw.size * 100 : 100; });
          cons = sc / cats.length;
        }
        const score = Math.round((comp + valid + cons) / 3), col = score >= 85 ? '#16a34a' : score >= 60 ? '#f59e0b' : '#dc2626';
        const R = 44, C = 2 * Math.PI * R;
        const g = `<svg class="ad-gauge" viewBox="0 0 120 120"><circle cx="60" cy="60" r="${R}" fill="none" stroke="#f1f5f9" stroke-width="11"/><circle cx="60" cy="60" r="${R}" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${score / 100 * C} ${C}" transform="rotate(-90 60 60)"/><text x="60" y="64" text-anchor="middle" font-size="22" font-weight="800" fill="#0f172a">${score}%</text></svg>`;
        const row = (l, v) => `<li><span>✓ ${l}</span><b>${Math.round(v)}%</b></li>`;
        return `<div class="ad-donutrow">${g}<ul class="ad-qual">${row(T('Completeness', 'Kelengkapan'), comp)}${row(T('Validity', 'Validitas'), valid)}${row(T('Consistency', 'Konsistensi'), cons)}</ul></div><button type="button" class="ad-link" data-an="panel" data-v="cols">${T('Review detected columns', 'Tinjau kolom terdeteksi')} →</button>`;
      } }
  ];
  function heatDim(c) {
    if (c.catF && c.catF !== c.statusF) return c.catF;
    return c.statusF || c.personF || c.catF || null;
  }
  function kpiBody(value, deltaHtml, sub, sparkHtml) {
    return `<div class="ad-kv"><div class="ad-kval">${value}</div>${deltaHtml}</div><div class="ad-ksub">${sub}</div>${sparkHtml ? `<div class="ad-ksp">${sparkHtml}</div>` : ''}`;
  }

  // Ringkasan: indikator mana yang aktif / disembunyikan / belum tersedia.
  function getIndicatorsForTable(ctx, table) {
    const hidden = (table.dashboard && table.dashboard.hidden) || [];
    const out = { active: [], hidden: [], unavailable: [] };
    AN_WIDGETS.forEach(w => {
      let ok = false;
      try { ok = w.need(ctx); } catch (e) { ok = false; }
      if (!ok) out.unavailable.push(w);
      else if (hidden.includes(w.id)) out.hidden.push(w);
      else out.active.push(w);
    });
    return out;
  }
  // Menghitung semua indikator (dipakai UI dan pengujian).
  function analyzeTable(base, table) {
    const ctx = anContext(base, table);
    const ind = getIndicatorsForTable(ctx, table);
    return { ctx, ...ind };
  }

  // ------------------------------------------------------------ UI
  function anCanManage(base) { return canConfigureBase(getCurrentUserRole(getWorkspaceForBase(base))); }

  function anCard(w, ctx, manage) {
    let body = '';
    try { body = w.render(ctx); } catch (e) { body = `<div class="ad-none">${T('This indicator could not be calculated.', 'Indikator ini tidak dapat dihitung.')}</div>`; }
    const x = manage ? `<button type="button" class="ad-x" data-an="hide" data-w="${w.id}" title="${T('Remove this indicator', 'Hapus indikator ini')}" aria-label="${T('Remove this indicator', 'Hapus indikator ini')}">✕</button>` : '';
    const why = `<p class="ad-why" translate="no">ⓘ ${w.why(ctx)}</p>`;
    if (w.size === 'kpi') return `<section class="ad-card ad-s3 ad-kpi" data-wid="${w.id}">${x}<div class="ad-klabel" translate="no">${esc(w.title(ctx))}</div>${body}${why}</section>`;
    const span = { wide: 'ad-s8', third: 'ad-s4', half: 'ad-s6' }[w.size];
    return `<section class="ad-card ${span}" data-wid="${w.id}"><header><h4 translate="no">${esc(w.title(ctx))}</h4>${x}</header>${why}${body}</section>`;
  }

  function anPanelCols(ctx, base, table, manage) {
    const KIND = AN_KIND();
    const dis = manage ? '' : 'disabled';
    const hasStatus = table.fields.some(f => ctx.roleOf(f) === 'status');
    const rows = table.fields.map((f, i) => {
      const p = ctx.prof[i], manual = f.roleManual ? f.role : '';
      const sug = manage && !hasStatus && !manual && f.type === 'select' && (f.options || []).length >= 2 && (f.options || []).length <= 8
        ? `<button type="button" class="ad-mini" data-an="suggest-status" data-f="${f.id}">${T('Use as Status', 'Jadikan Status')}</button>` : '';
      return `<tr><td translate="no"><b>${esc(f.name)}</b></td><td>${esc((FIELD_TYPES.find(t => t.value === f.type) || {}).label || f.type)}</td>
        <td>${esc(KIND[p.kind])}<small> · ${p.filledPct}% ${T('filled', 'terisi')} · ${p.distinct} ${T('distinct', 'unik')}</small></td>
        <td><select class="ad-sel" data-an-role="${f.id}" ${dis}><option value="" ${manual ? '' : 'selected'}>${T('Auto', 'Otomatis')} (${esc(roleLabel(ctx.roleOf(f)))})</option>${FIELD_ROLES.map(r => `<option value="${r.id}" ${manual === r.id ? 'selected' : ''}>${esc(r.label)}</option>`).join('')}</select> ${sug}</td></tr>`;
    }).join('');
    const src = (key, label, roles, cur) => {
      const opts = table.fields.filter(f => roles.includes(ctx.roleOf(f)) || (ctx.cfg[key] === f.id));
      const list = key === 'target' || key === 'actual' ? table.fields.filter(f => ['metric_number', 'metric_money'].includes(ctx.roleOf(f))) : opts;
      return `<label class="ad-src"><span>${label}</span><select class="ad-sel" data-an-set="${key}" ${dis}><option value="" ${!ctx.cfg[key] ? 'selected' : ''}>${key === 'target' || key === 'actual' ? T('Not set', 'Belum dipilih') : T('Auto', 'Otomatis')}</option><option value="none" ${ctx.cfg[key] === 'none' ? 'selected' : ''}>${T('None', 'Tidak ada')}</option>${list.map(f => `<option value="${f.id}" ${ctx.cfg[key] === f.id ? 'selected' : ''} translate="no">${esc(f.name)}</option>`).join('')}</select></label>`;
    };
    const done = ctx.statusF && ctx.statusF.type !== 'checkbox' && (ctx.statusF.options || []).length
      ? `<div class="ad-done"><b>${T('Options counted as completed', 'Opsi yang dihitung selesai')} <span translate="no">(${esc(ctx.statusF.name)})</span></b>${ctx.statusF.options.map(o => `<label><input type="checkbox" data-an-done="${ctx.statusF.id}" data-l="${esc(o.label)}" ${anDoneSet(ctx.statusF).has(o.label) ? 'checked' : ''} ${dis}><span translate="no">${esc(o.label)}</span></label>`).join('')}</div>` : '';
    return `<div class="ad-panel"><h4>${T('Detected columns & roles', 'Kolom terdeteksi & peran')}</h4>
      <p class="ad-note">${T('Roles are detected from the column type and the real data in the first 50 rows, never from the column name. Correct them here if something is off.', 'Peran dideteksi dari tipe kolom dan isi data 50 baris pertama, tidak dari nama kolom. Koreksi di sini bila ada yang kurang tepat.')}${manage ? '' : ' ' + T('Only the Creator can change roles.', 'Hanya Creator yang dapat mengubah peran.')}</p>
      <div class="ad-scroll"><table class="ad-tbl"><thead><tr><th>${T('Column', 'Kolom')}</th><th>${T('Type', 'Tipe')}</th><th>${T('Detected as', 'Terdeteksi sebagai')}</th><th>${T('Role', 'Peran')}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <h4>${T('Columns used by the indicators', 'Kolom yang dipakai indikator')}</h4>
      <div class="ad-srcgrid">${src('date', T('Date', 'Tanggal'), ['date'])}${src('money', T('Money', 'Uang'), ['metric_money'])}${src('status', 'Status', ['status'])}${src('person', T('Person', 'Orang'), ['person'])}${src('category', T('Category', 'Kategori'), ['category'])}${src('score', T('Score', 'Skor'), ['score'])}${src('target', T('Target', 'Target'), [])}${src('actual', T('Actual', 'Realisasi'), [])}</div>
      ${done}</div>`;
  }

  const AN_LABELS = () => ({
    kpi_rows: T('Total rows', 'Total baris'), kpi_money: T('Total amount', 'Total nominal'), kpi_money_avg: T('Average amount', 'Rata-rata nominal'),
    kpi_done: T('% Completed', '% Selesai'), kpi_overdue: T('Overdue', 'Terlambat'), kpi_score: T('Average score', 'Rata-rata skor'),
    kpi_attain: T('Target achievement', 'Pencapaian target'), trend: T('Performance trend', 'Tren kinerja'), forecast: T('Forecast', 'Perkiraan'),
    status_dist: T('Status breakdown', 'Rincian status'), category_donut: T('Top categories', 'Kategori teratas'), anomalies: T('Alerts', 'Peringatan'),
    person_workload: T('Workload per person', 'Beban kerja per orang'), person_money: T('Amount per person', 'Nominal per orang'),
    score_dist: T('Score distribution', 'Distribusi skor'), heatmap: T('Trend heatmap', 'Peta panas tren'), quality: T('Data quality', 'Kualitas data')
  });
  function anPanelInds(res, table, manage) {
    const LB = AN_LABELS();
    const row = (w, st, extra) => `<li><span class="ad-st ${st}"></span><div><b translate="no">${esc(LB[w.id] || w.id)}</b><small translate="no">${st === 'off' ? T('Needs: ', 'Butuh: ') + esc(w.miss()) : w.why(res.ctx)}</small></div>${extra || ''}</li>`;
    return `<div class="ad-panel"><h4>${T('Indicators', 'Indikator')}</h4><ul class="ad-inds">
      ${res.active.map(w => row(w, 'on')).join('')}
      ${res.hidden.map(w => row(w, 'hid', manage ? `<button type="button" class="ad-mini" data-an="restore" data-w="${w.id}">${T('Restore', 'Pulihkan')}</button>` : `<small>${T('Hidden', 'Disembunyikan')}</small>`)).join('')}
      ${res.unavailable.map(w => row(w, 'off')).join('')}</ul></div>`;
  }

  function anRender(base, table) {
    const manage = anCanManage(base);
    if (!table.records.length) {
      return `<div class="ad-empty"><h4>${T('This table has no rows yet', 'Tabel ini belum punya baris')}</h4><p>${T('Add rows in the table and the indicators will appear automatically, based on your columns.', 'Tambahkan baris di tabel dan indikator akan muncul otomatis sesuai kolom Anda.')}</p></div>`;
    }
    const res = analyzeTable(base, table), ctx = res.ctx;
    const bar = `<div class="ad-bar-top">
      <div class="ad-title"><b translate="no">${esc(table.name)}</b><span>${T(`${res.active.length} active indicators`, `${res.active.length} indikator aktif`)}${res.hidden.length ? T(` · ${res.hidden.length} removed`, ` · ${res.hidden.length} dihapus`) : ''}</span></div>
      <div class="ad-ctl">
        ${ctx.dateF ? `<select class="ad-sel" data-an-sel="period" aria-label="${T('Period', 'Periode')}"><option value="all" ${AN.period === 'all' ? 'selected' : ''}>${T('All time', 'Semua waktu')}</option><option value="week" ${AN.period === 'week' ? 'selected' : ''}>${T('This week', 'Minggu ini')}</option><option value="month" ${AN.period === 'month' ? 'selected' : ''}>${T('This month', 'Bulan ini')}</option><option value="quarter" ${AN.period === 'quarter' ? 'selected' : ''}>${T('This quarter', 'Kuartal ini')}</option></select>` : ''}
        <button type="button" class="ad-btn ${AN.panel === 'inds' ? 'on' : ''}" data-an="panel" data-v="inds">${T('Indicators', 'Indikator')}${res.hidden.length ? ` (${res.hidden.length})` : ''}</button>
        <button type="button" class="ad-btn ${AN.panel === 'cols' ? 'on' : ''}" data-an="panel" data-v="cols">${T('Columns & roles', 'Kolom & peran')}</button>
      </div></div>`;
    const panel = AN.panel === 'cols' ? anPanelCols(ctx, base, table, manage) : AN.panel === 'inds' ? anPanelInds(res, table, manage) : '';
    const meaningful = res.active.filter(w => w.id !== 'kpi_rows' && w.id !== 'quality');
    let body;
    if (!meaningful.length) {
      const needs = [...new Set(res.unavailable.map(w => w.miss()).filter(Boolean))].slice(0, 5);
      body = `<div class="ad-grid">${res.active.map(w => anCard(w, ctx, manage)).join('')}</div>
        <div class="ad-empty"><h4>${T('Not enough column combinations for automatic analysis yet', 'Belum ada kombinasi kolom yang cukup untuk analisa otomatis')}</h4>
        <p>${T('Add or correct columns so that at least one of these exists:', 'Tambahkan atau koreksi kolom agar salah satu berikut ada:')}</p><ul>${needs.map(n => `<li>${n}</li>`).join('')}</ul>
        ${ctx.relationFs.length ? `<p>${T('Relation columns found: cross-table analysis is part of Universal Analytics.', 'Kolom relasi ditemukan: analisa lintas tabel ada di Universal Analytics.')}</p>` : ''}</div>`;
    } else {
      const order = res.active, kpis = order.filter(w => w.size === 'kpi'), rest = order.filter(w => w.size !== 'kpi');
      const noRows = ctx.rows.length === 0 && AN.period !== 'all' ? `<div class="ad-note ad-warn">${T('No rows fall in this period. Choose "All time" to see everything.', 'Tidak ada baris pada periode ini. Pilih "Semua waktu" untuk melihat semuanya.')}</div>` : '';
      body = noRows + `<div class="ad-grid">${kpis.map(w => anCard(w, ctx, manage)).join('')}${rest.map(w => anCard(w, ctx, manage)).join('')}</div>`;
    }
    return bar + panel + body;
  }

  // ------------------------------------------------------------ pemasangan ke layar Analytics
  function anSelected() {
    const v = document.getElementById('analytics-table-select')?.value;
    if (!v || v === 'ALL') return null;
    const [bid, tid] = v.split('::');
    const base = state.bases.find(b => b.id === bid), table = base && base.tables.find(t => t.id === tid);
    return base && table ? { base, table } : null;
  }
  function anApplyDynamic() {
    const dyn = document.getElementById('analytics-dynamic');
    if (!dyn) return;
    const kpi = document.getElementById('analytics-kpi-row'), pan = document.getElementById('analytics-panels');
    const sel = anSelected();
    if (!sel) {
      dyn.innerHTML = `<div class="ad-hint"><b>${T('Dynamic dashboard', 'Dashboard dinamis')}</b> — ${T('choose one table in the filter above to see indicators that fit its columns.', 'pilih satu tabel pada filter di atas untuk melihat indikator yang sesuai kolomnya.')}</div>`;
      kpi && kpi.classList.remove('hidden'); pan && pan.classList.remove('hidden');
      return;
    }
    dyn.innerHTML = anRender(sel.base, sel.table);
    kpi && kpi.classList.add('hidden'); pan && pan.classList.add('hidden');
  }
  function anOnLang() {
    const home = document.getElementById('screen-home');
    if (home && !home.classList.contains('hidden') && state.homeFilter === 'analytics' && typeof renderAnalyticsDashboard === 'function') renderAnalyticsDashboard();
  }

  function anMutate(fn, label) {
    const sel = anSelected();
    if (!sel || !anCanManage(sel.base)) { showToast(T('Only the Creator can change the analytics setup', 'Hanya Creator yang dapat mengubah pengaturan analitik')); return; }
    pushUndo();
    if (!sel.table.dashboard) sel.table.dashboard = { hidden: [], settings: {} };
    if (!sel.table.dashboard.settings) sel.table.dashboard.settings = {};
    if (!sel.table.dashboard.hidden) sel.table.dashboard.hidden = [];
    fn(sel.table, sel.base);
    saveState();
    renderAnalyticsDashboard();
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-an]');
    if (!b) return;
    const k = b.dataset.an;
    if (k === 'panel') { AN.panel = AN.panel === b.dataset.v ? '' : b.dataset.v; anApplyDynamic(); }
    else if (k === 'hide') anMutate(t => { if (!t.dashboard.hidden.includes(b.dataset.w)) t.dashboard.hidden.push(b.dataset.w); });
    else if (k === 'restore') anMutate(t => { t.dashboard.hidden = t.dashboard.hidden.filter(x => x !== b.dataset.w); });
    else if (k === 'suggest-status') anMutate(t => { const f = t.fields.find(x => x.id === b.dataset.f); if (f) stampFieldRole(f, 'status'); });
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.dataset) return;
    if (t.dataset.anSel === 'period') { AN.period = t.value; anApplyDynamic(); }
    else if (t.dataset.anSel === 'gran') { AN.gran = t.value; anApplyDynamic(); }
    else if (t.dataset.anRole) anMutate(tb => { const f = tb.fields.find(x => x.id === t.dataset.anRole); if (f) stampFieldRole(f, t.value); });
    else if (t.dataset.anSet) anMutate(tb => { if (t.value) tb.dashboard.settings[t.dataset.anSet] = t.value; else delete tb.dashboard.settings[t.dataset.anSet]; });
    else if (t.dataset.anDone) anMutate(tb => {
      const f = tb.fields.find(x => x.id === t.dataset.anDone); if (!f) return;
      const cur = new Set(anDoneSet(f)); if (t.checked) cur.add(t.dataset.l); else cur.delete(t.dataset.l);
      f.doneOptions = [...cur];
    });
  });
