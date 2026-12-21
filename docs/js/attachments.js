/* Lampiran (foto / PDF / video-link): thumbnail di sel, pop up pratinjau seperti Airtable, dan komentar di gambar.
   File disimpan di dalam dokumen base, jadi foto dikompres otomatis dan ukuran base dijaga di bawah batas Firestore. */
'use strict';

  const ATT_MAX_BYTES = 150 * 1024;        // batas per file setelah kompres
  const ATT_DOC_LIMIT = 900 * 1024;        // batas aman satu dokumen base (Firestore 1 MB)
  const attL = (en, idn) => (typeof LANG !== 'undefined' && LANG === 'id') ? idn : en;

  const attSrc = f => (f && (f.dataUrl || f.url)) || '';
  function attKind(f) {
    const t = String(f.type || '').toLowerCase(), n = String(f.name || f.url || '').toLowerCase().split('?')[0];
    if (t.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/.test(n)) return 'image';
    if (t.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv)$/.test(n)) return 'video';
    if (t === 'application/pdf' || /\.pdf$/.test(n)) return 'pdf';
    return 'other';
  }
  const attIcon = f => ({ image: '🖼️', video: '🎬', pdf: '📕', other: '📄' }[attKind(f)]);
  function attFmtSize(b) { b = Number(b) || 0; return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function attBaseSize() { try { return JSON.stringify(getActiveBase()).length; } catch (e) { return 0; } }
  const attBytes = d => Math.round((d.length - d.indexOf(',') - 1) * 0.75);
  const attId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------------------------------------------------------------- tampilan di sel
  function attCellHtml(rec, field, files) {
    if (!files.length) return `<span class="opacity-45 text-[11px]">+ Upload file</span>`;
    const max = 3, ids = `data-att-open data-rec-id="${esc(rec.id)}" data-field-id="${esc(field.id)}"`;
    const items = files.slice(0, max).map((f, i) => {
      if (attKind(f) === 'image' && attSrc(f)) return `<img src="${f.thumb || attSrc(f)}" alt="${esc(f.name)}" loading="lazy" ${ids} data-idx="${i}" class="att-thumb" title="${esc(f.name)}">`;
      return `<span ${ids} data-idx="${i}" class="att-chip" title="${esc(f.name)}">${attIcon(f)} ${esc(f.name)}</span>`;
    }).join('');
    return `<div class="flex items-center gap-1.5 overflow-hidden">${items}${files.length > max ? `<span class="att-more">+${files.length - max}</span>` : ''}</div>`;
  }

  // ---------------------------------------------------------------- kompres foto
  function attLoadImage(file) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(file), im = new Image();
      im.onload = () => { URL.revokeObjectURL(u); res(im); };
      im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); };
      im.src = u;
    });
  }
  function attDraw(im, maxDim, q) {
    const s = Math.min(1, maxDim / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.max(1, Math.round(im.naturalWidth * s)), h = Math.max(1, Math.round(im.naturalHeight * s));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
    return c.toDataURL('image/jpeg', q);
  }
  async function attCompress(file) {
    const im = await attLoadImage(file);
    let dim = Math.min(1600, Math.max(im.naturalWidth, im.naturalHeight)), q = 0.85, out = attDraw(im, dim, q), guard = 0;
    while (attBytes(out) > ATT_MAX_BYTES && guard++ < 16) { if (q > 0.5) q -= 0.1; else dim = Math.round(dim * 0.85); out = attDraw(im, dim, q); }
    return { dataUrl: out, thumb: attDraw(im, 200, 0.7), w: im.naturalWidth, h: im.naturalHeight };
  }
  const attRead = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });

  async function attProcess(file) {
    const kind = attKind({ type: file.type, name: file.name });
    if (kind === 'video') throw new Error(attL('Video is too large to store here. Use "Add from link" instead.', 'Video terlalu besar untuk disimpan di sini. Pakai "Tambah dari link".'));
    if (kind === 'image' && !/svg/i.test(file.type)) {
      const c = await attCompress(file).catch(() => { throw new Error(attL('This image format cannot be read (try JPG or PNG).', 'Format gambar ini tidak bisa dibaca (coba JPG atau PNG).')); });
      return { name: file.name, type: 'image/jpeg', size: attBytes(c.dataUrl), origSize: file.size, dataUrl: c.dataUrl, thumb: c.thumb };
    }
    if (file.size > ATT_MAX_BYTES) throw new Error(attL(`"${file.name}" is over ${attFmtSize(ATT_MAX_BYTES)}. Use "Add from link" for big files.`, `"${file.name}" melebihi ${attFmtSize(ATT_MAX_BYTES)}. Pakai "Tambah dari link" untuk file besar.`));
    return { name: file.name, type: file.type || 'application/octet-stream', size: file.size, dataUrl: await attRead(file) };
  }

  // ---------------------------------------------------------------- modal unggah
  openAttachmentModal = function (rec, field) {
    const role = getCurrentUserRole(getWorkspaceForBase(getActiveBase()));
    const files = Array.isArray(rec[field.id]) ? rec[field.id] : [];
    if (!canEditRecords(role)) {
      if (files.length) attOpenViewer(rec.id, field.id, 0);
      else showToast(attL('No files attached.', 'Belum ada file terlampir.'));
      return;
    }
    const used = attBaseSize();
    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold">${esc(attL('Attachments', 'Lampiran'))}: ${esc(field.name)}</h3>
          <button type="button" data-action="close-modal" class="text-slate-400 cursor-pointer">✕</button>
        </div>
        <input id="att-file-input" type="file" multiple class="block w-full text-xs file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-[#166ee1] file:text-white file:font-semibold">
        <div class="text-[11px] opacity-70">${esc(attL('Photos are resized automatically (max ~150 KB each). PDF/other files up to 150 KB. For videos or big files, add a link below.', 'Foto dikecilkan otomatis (maks ~150 KB per foto). PDF/file lain maks 150 KB. Untuk video atau file besar, tambahkan link di bawah.'))}</div>
        <div class="flex gap-2">
          <input id="att-url-input" type="url" placeholder="https://… (foto / video / PDF)" class="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 text-xs">
          <button type="button" id="att-url-add" class="px-3 py-2 rounded-xl bg-slate-100 border border-slate-300 text-xs font-semibold cursor-pointer">${esc(attL('Add from link', 'Tambah dari link'))}</button>
        </div>
        <div class="text-[11px] ${used > ATT_DOC_LIMIT * 0.8 ? 'text-rose-500 font-semibold' : 'opacity-70'}">${esc(attL('Base size', 'Ukuran base'))}: ${attFmtSize(used)} / ${attFmtSize(ATT_DOC_LIMIT)}</div>
        <div id="att-file-list" class="space-y-1.5 text-xs">
          ${files.map((f, idx) => `
            <div class="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200">
              ${attKind(f) === 'image' && attSrc(f) ? `<img src="${f.thumb || attSrc(f)}" class="w-9 h-9 rounded object-cover cursor-pointer" data-att-open data-rec-id="${esc(rec.id)}" data-field-id="${esc(field.id)}" data-idx="${idx}">` : `<span class="w-9 h-9 flex items-center justify-center text-lg">${attIcon(f)}</span>`}
              <span class="truncate font-medium flex-1">${esc(f.name)}</span>
              <button type="button" data-action="remove-attachment" data-rec-id="${rec.id}" data-field-id="${field.id}" data-idx="${idx}" class="text-rose-500 text-xs font-bold cursor-pointer">${esc(attL('Delete', 'Hapus'))}</button>
            </div>`).join('') || `<div class="text-slate-400">${esc(attL('No files attached yet.', 'Belum ada file terlampir.'))}</div>`}
        </div>
      </div>`);
    const baseId = getActiveBase().id;
    const commit = (added, skipped) => {
      if (added.length) {
        pushUndo();
        rec[field.id] = files.concat(added);
        rec._modifiedAt = nowTimestamp();
        saveState();
        try { syncBaseToGoogleDrive(baseId, `Unggah lampiran di ${field.name}`); } catch (e) { }
        closeModal(); renderBaseEditor();
        showToast(attL(`${added.length} file added`, `${added.length} lampiran berhasil ditambahkan`));
      }
      if (skipped.length) showToast(skipped[0] + (skipped.length > 1 ? ` (+${skipped.length - 1})` : ''));
    };
    document.getElementById('att-file-input').addEventListener('change', async (e) => {
      const selected = [...e.target.files]; if (!selected.length) return;
      showToast(attL('Processing files…', 'Memproses file…'));
      const added = [], skipped = []; let total = attBaseSize();
      for (const file of selected) {
        try {
          const item = await attProcess(file);
          const add = (item.dataUrl || '').length + (item.thumb || '').length + 300;
          if (total + add > ATT_DOC_LIMIT) throw new Error(attL(`Base is almost full (${attFmtSize(total)} / ${attFmtSize(ATT_DOC_LIMIT)}). Delete old attachments or use a link.`, `Base hampir penuh (${attFmtSize(total)} / ${attFmtSize(ATT_DOC_LIMIT)}). Hapus lampiran lama atau pakai link.`));
          total += add; added.push(item);
        } catch (err) { skipped.push(err.message || String(err)); }
      }
      commit(added, skipped);
    });
    const addUrl = () => {
      const v = (document.getElementById('att-url-input').value || '').trim();
      if (!/^https?:\/\//i.test(v)) return showToast(attL('Enter a link that starts with https://', 'Masukkan link yang diawali https://'));
      let name = v; try { name = decodeURIComponent(new URL(v).pathname.split('/').filter(Boolean).pop() || new URL(v).hostname); } catch (e) { }
      const f = { name, url: v, type: '', size: 0 }; f.type = { image: 'image/*', video: 'video/*', pdf: 'application/pdf', other: '' }[attKind(f)];
      commit([f], []);
    };
    document.getElementById('att-url-add').addEventListener('click', addUrl);
    document.getElementById('att-url-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addUrl(); } });
  };

  // ---------------------------------------------------------------- pop up pratinjau
  const ATTV = { rid: '', fid: '', bid: '', tid: '', idx: 0, pend: null, hot: '', blobUrl: '' };

  function attResolve() {
    const base = state.bases.find(b => b.id === ATTV.bid), tbl = base && base.tables.find(t => t.id === ATTV.tid);
    const rec = tbl && tbl.records.find(r => r.id === ATTV.rid), field = tbl && tbl.fields.find(f => f.id === ATTV.fid);
    if (!rec || !field) return null;
    const files = Array.isArray(rec[field.id]) ? rec[field.id] : [];
    return { base, tbl, rec, field, files, file: files[ATTV.idx] };
  }
  function attRole() { try { return getCurrentUserRole(getWorkspaceForBase(getActiveBase())); } catch (e) { return 'Read only'; } }
  function attMe() { return { email: String(state.user?.email || '').toLowerCase(), name: state.user?.name || state.user?.displayName || String(state.user?.email || 'User').split('@')[0] }; }

  function attOpenViewer(rid, fid, idx) {
    const b = getActiveBase(), t = getActiveTable(); if (!b || !t) return;
    Object.assign(ATTV, { rid, fid, bid: b.id, tid: t.id, idx: Number(idx) || 0, pend: null, hot: '' });
    let el = document.getElementById('att-viewer');
    if (!el) { el = document.createElement('div'); el.id = 'att-viewer'; document.body.appendChild(el); }
    attRender();
  }
  function attCloseViewer() {
    const el = document.getElementById('att-viewer'); if (el) el.remove();
    if (ATTV.blobUrl) { URL.revokeObjectURL(ATTV.blobUrl); ATTV.blobUrl = ''; }
  }

  function attTime(ts) {
    const d = new Date(ts); if (isNaN(d)) return String(ts || '');
    return d.toLocaleString(attL('en-US', 'id-ID'), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  async function attRender() {
    const el = document.getElementById('att-viewer'); if (!el) return;
    const R = attResolve(); if (!R || !R.file) return attCloseViewer();
    const f = R.file, kind = attKind(f), role = attRole(), canEdit = canEditRecords(role), canCom = canAddComment(role);
    if (ATTV.blobUrl) { URL.revokeObjectURL(ATTV.blobUrl); ATTV.blobUrl = ''; }
    let media = '';
    const src = attSrc(f);
    if (kind === 'image') media = `<div class="av-imgwrap"><img id="av-img" src="${src}" alt="${esc(f.name)}" draggable="false"><div id="av-boxes" class="av-boxes"></div></div>`;
    else if (kind === 'video') media = `<video src="${src}" controls class="av-video"></video>`;
    else if (kind === 'pdf') {
      let u = src;
      if (f.dataUrl) { try { u = ATTV.blobUrl = URL.createObjectURL(await (await fetch(f.dataUrl)).blob()); } catch (e) { } }
      media = `<iframe src="${u}" class="av-pdf" title="${esc(f.name)}"></iframe>`;
    } else media = `<div class="av-other"><div style="font-size:64px">${attIcon(f)}</div><div>${esc(f.name)}</div><a class="av-btn" href="${src}" target="_blank" rel="noopener">${esc(attL('Open', 'Buka'))}</a></div>`;
    const ext = (f.type && f.type.split('/')[1] || (f.name.split('.').pop() || 'FILE')).toUpperCase().replace('JPEG', 'JPEG');
    el.innerHTML = `
      <div class="av-main">
        <div class="av-top"><button type="button" class="av-x" data-av="close" aria-label="Close">✕</button><div class="av-title">${esc(f.name)}</div></div>
        <div class="av-stage">
          ${R.files.length > 1 ? `<button type="button" class="av-nav av-prev" data-av="prev" aria-label="Prev">‹</button><button type="button" class="av-nav av-next" data-av="next" aria-label="Next">›</button>` : ''}
          <div class="av-media">${media}</div>
        </div>
        <div class="av-bottom">
          <div class="av-info">${esc(ext)} • ${f.size ? attFmtSize(f.size) : 'link'}${f.origSize && f.origSize > f.size ? ` <span style="opacity:.6">(${esc(attL('original', 'asli'))} ${attFmtSize(f.origSize)})</span>` : ''}</div>
          <div class="av-strip">${R.files.map((x, i) => `<button type="button" data-av="goto" data-i="${i}" class="av-th ${i === ATTV.idx ? 'on' : ''}" title="${esc(x.name)}">${attKind(x) === 'image' && attSrc(x) ? `<img src="${x.thumb || attSrc(x)}">` : attIcon(x)}</button>`).join('')}</div>
          <div class="av-actions">
            ${canEdit ? `<button type="button" class="av-ic" data-av="delete" title="${esc(attL('Delete', 'Hapus'))}">🗑</button><button type="button" class="av-ic" data-av="rename" title="${esc(attL('Rename', 'Ganti nama'))}">✎</button>` : ''}
            <button type="button" class="av-btn" data-av="download">${esc(attL('Download', 'Unduh'))}</button>
          </div>
        </div>
      </div>
      <aside class="av-side">
        <div class="av-side-h"><span>${esc(attL('Comments', 'Komentar'))}</span></div>
        <div class="av-list" id="av-list"></div>
        <div class="av-form">
          ${canCom ? `<div id="av-pend" class="av-pend hidden"><span>${esc(attL('Area marked on image', 'Area ditandai di gambar'))}</span><button type="button" data-av="clearpend" aria-label="x">✕</button></div>
          <div class="av-row"><input id="av-input" type="text" maxlength="500" placeholder="${esc(attL('Leave a comment', 'Tulis komentar'))}"><button type="button" class="av-btn" data-av="send">${esc(attL('Send', 'Kirim'))}</button></div>`
          : `<div class="av-note">${esc(attL('Your role can view but not comment.', 'Role Anda hanya dapat melihat.'))}</div>`}
        </div>
      </aside>`;
    attRenderComments(); attRenderBoxes(); attBindDraw(canCom && kind === 'image');
    if (kind === 'image' && canCom) {
      const tip = el.querySelector('.av-side .av-list');
      if (tip && !(f.comments || []).length) tip.dataset.tip = '1';
    }
  }

  function attRenderComments() {
    const R = attResolve(), list = document.getElementById('av-list'); if (!R || !list) return;
    const cs = R.file.comments || [], role = attRole(), me = attMe();
    if (!cs.length) {
      list.innerHTML = `<div class="av-empty"><b>${esc(attL('There are no comments on this attachment yet.', 'Belum ada komentar pada lampiran ini.'))}</b><br><span>${esc(attKind(R.file) === 'image' ? attL('Pro tip: click and drag on the image to mark an area.', 'Tips: klik dan seret pada gambar untuk menandai area.') : '')}</span></div>`;
      return;
    }
    let n = 0;
    list.innerHTML = cs.map(c => {
      const num = c.box ? ++n : 0, mine = c.email === me.email || role === 'Creator';
      return `<div class="av-c ${ATTV.hot === c.id ? 'hot' : ''}" data-av="hot" data-id="${esc(c.id)}">
        <div class="av-c-h"><span class="av-av">${esc((c.name || '?').slice(0, 1).toUpperCase())}</span><b>${esc(c.name || c.email || '')}</b><span class="av-t">${esc(attTime(c.at))}</span>${num ? `<span class="av-n">${num}</span>` : ''}${mine ? `<button type="button" class="av-del" data-av="delc" data-id="${esc(c.id)}" title="${esc(attL('Delete', 'Hapus'))}">✕</button>` : ''}</div>
        <div class="av-c-b">${esc(c.text)}</div></div>`;
    }).join('');
    list.scrollTop = list.scrollHeight;
  }

  function attRenderBoxes() {
    const wrap = document.getElementById('av-boxes'), R = attResolve(); if (!wrap || !R) return;
    let n = 0;
    const boxes = (R.file.comments || []).filter(c => c.box).map(c => { n++; return { c, n }; });
    wrap.innerHTML = boxes.map(({ c, n }) => `<div class="av-box ${ATTV.hot === c.id ? 'hot' : ''}" data-av="hot" data-id="${esc(c.id)}" style="left:${c.box.x}%;top:${c.box.y}%;width:${c.box.w}%;height:${c.box.h}%"><span>${n}</span></div>`).join('')
      + (ATTV.pend ? `<div class="av-box pend" style="left:${ATTV.pend.x}%;top:${ATTV.pend.y}%;width:${ATTV.pend.w}%;height:${ATTV.pend.h}%"></div>` : '');
    const pend = document.getElementById('av-pend'); if (pend) pend.classList.toggle('hidden', !ATTV.pend);
  }

  // Seret di atas gambar untuk menandai area.
  function attBindDraw(on) {
    const img = document.getElementById('av-img'), wrap = document.getElementById('av-boxes'); if (!img || !wrap || !on) return;
    let start = null;
    wrap.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.av-box:not(.pend)')) return;
      const r = wrap.getBoundingClientRect(); if (!r.width) return;
      start = { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100 };
      try { wrap.setPointerCapture(e.pointerId); } catch (er) { }
      e.preventDefault();
    });
    wrap.addEventListener('pointermove', (e) => {
      if (!start) return;
      const r = wrap.getBoundingClientRect(), cx = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)), cy = Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100));
      ATTV.pend = { x: +Math.min(start.x, cx).toFixed(2), y: +Math.min(start.y, cy).toFixed(2), w: +Math.abs(cx - start.x).toFixed(2), h: +Math.abs(cy - start.y).toFixed(2) };
      attRenderBoxes();
    });
    const end = () => {
      if (!start) return; start = null;
      if (ATTV.pend && (ATTV.pend.w < 1.5 || ATTV.pend.h < 1.5)) ATTV.pend = null;
      attRenderBoxes();
      if (ATTV.pend) document.getElementById('av-input')?.focus();
    };
    wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', end);
  }

  function attSaveAfter(msg) { saveState(); try { syncBaseToGoogleDrive(ATTV.bid, msg); } catch (e) { } }

  function attSend() {
    const R = attResolve(), inp = document.getElementById('av-input'); if (!R || !inp) return;
    const text = inp.value.trim(); if (!text) return;
    if (!canAddComment(attRole())) return showToast(attL('Your role cannot comment.', 'Role Anda tidak dapat berkomentar.'));
    const me = attMe();
    const c = { id: attId(), email: me.email, name: me.name, text, at: new Date().toISOString() };
    if (ATTV.pend) c.box = ATTV.pend;
    R.file.comments = (R.file.comments || []).concat(c);
    ATTV.pend = null; ATTV.hot = c.id; inp.value = '';
    attSaveAfter('Komentar lampiran');
    attRenderComments(); attRenderBoxes();
  }

  function attGo(d) {
    const R = attResolve(); if (!R || R.files.length < 2) return;
    ATTV.idx = (ATTV.idx + d + R.files.length) % R.files.length; ATTV.pend = null; ATTV.hot = ''; attRender();
  }

  document.addEventListener('click', (e) => {
    const open = e.target.closest && e.target.closest('[data-att-open]');
    if (open && !e.target.closest('#att-viewer')) {
      e.preventDefault(); e.stopPropagation();
      if (typeof closeModal === 'function' && open.closest('#modal-backdrop')) closeModal();
      attOpenViewer(open.dataset.recId, open.dataset.fieldId, open.dataset.idx);
      return;
    }
    const v = e.target.closest && e.target.closest('#att-viewer'); if (!v) return;
    const a = e.target.closest('[data-av]');
    if (!a) return;
    const act = a.dataset.av, R = attResolve();
    if (act === 'close') return attCloseViewer();
    if (act === 'prev') return attGo(-1);
    if (act === 'next') return attGo(1);
    if (act === 'goto') { ATTV.idx = Number(a.dataset.i) || 0; ATTV.pend = null; ATTV.hot = ''; return attRender(); }
    if (act === 'send') return attSend();
    if (act === 'clearpend') { ATTV.pend = null; return attRenderBoxes(); }
    if (act === 'hot') { ATTV.hot = ATTV.hot === a.dataset.id ? '' : a.dataset.id; attRenderComments(); attRenderBoxes(); return; }
    if (!R) return;
    if (act === 'delc') {
      e.stopPropagation();
      R.file.comments = (R.file.comments || []).filter(c => c.id !== a.dataset.id);
      attSaveAfter('Hapus komentar lampiran'); attRenderComments(); attRenderBoxes(); return;
    }
    if (act === 'download') {
      const f = R.file;
      if (f.dataUrl) { const l = document.createElement('a'); l.href = f.dataUrl; l.download = f.name || 'file'; document.body.appendChild(l); l.click(); l.remove(); }
      else window.open(f.url, '_blank', 'noopener');
      return;
    }
    if (act === 'rename' && canEditRecords(attRole())) {
      const nn = window.prompt(attL('File name', 'Nama file'), R.file.name);
      if (nn && nn.trim()) { pushUndo(); R.file.name = nn.trim(); attSaveAfter('Ganti nama lampiran'); renderBaseEditor(); attRender(); }
      return;
    }
    if (act === 'delete' && canEditRecords(attRole())) {
      if (!window.confirm(attL('Delete this file and its comments?', 'Hapus file ini beserta komentarnya?'))) return;
      pushUndo(); R.files.splice(ATTV.idx, 1); attSaveAfter('Hapus lampiran'); renderBaseEditor();
      if (!R.files.length) return attCloseViewer();
      ATTV.idx = Math.min(ATTV.idx, R.files.length - 1); ATTV.pend = null; attRender();
    }
  }, true);

  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('att-viewer')) return;
    const typing = e.target && e.target.id === 'av-input';
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (ATTV.pend) { ATTV.pend = null; attRenderBoxes(); } else attCloseViewer(); return; }
    if (e.key === 'Enter' && typing) { e.preventDefault(); attSend(); return; }
    if (typing) return;
    if (e.key === 'ArrowLeft') attGo(-1); else if (e.key === 'ArrowRight') attGo(1);
  }, true);

  (function attCss() {
    const st = document.createElement('style');
    st.textContent = `
.att-thumb{height:30px;width:auto;max-width:60px;object-fit:cover;border-radius:5px;border:1px solid rgba(100,116,139,.35);cursor:zoom-in;flex:none}
.att-chip{padding:2px 8px;border-radius:6px;background:rgba(22,110,225,.15);color:#166ee1;font-size:10px;font-weight:600;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;flex:none}
.att-more{font-size:10px;font-weight:700;opacity:.7;flex:none}
#att-viewer{position:fixed;inset:0;z-index:100003;background:#0b0d10;color:#e5e7eb;display:flex;font-size:13px}
#att-viewer .av-main{flex:1;min-width:0;display:flex;flex-direction:column;position:relative}
#att-viewer .av-top{height:54px;display:flex;align-items:center;justify-content:center;position:relative;flex:none}
#att-viewer .av-title{font-weight:600;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#att-viewer .av-x{position:absolute;left:14px;top:12px;width:30px;height:30px;border-radius:8px;border:0;background:transparent;color:#e5e7eb;font-size:18px;cursor:pointer}
#att-viewer .av-x:hover,#att-viewer .av-ic:hover{background:rgba(255,255,255,.12)}
#att-viewer .av-stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;position:relative;padding:0 56px}
#att-viewer .av-media{max-width:100%;max-height:100%;display:flex;align-items:center;justify-content:center}
#att-viewer .av-imgwrap{position:relative;display:inline-block;line-height:0}
#att-viewer .av-imgwrap img{max-width:100%;max-height:calc(100vh - 170px);display:block;user-select:none;-webkit-user-drag:none}
#att-viewer .av-boxes{position:absolute;inset:0;cursor:crosshair;touch-action:none}
#att-viewer .av-box{position:absolute;border:2px solid #f59e0b;background:rgba(245,158,11,.12);box-sizing:border-box;cursor:pointer}
#att-viewer .av-box span{position:absolute;left:-2px;top:-20px;background:#f59e0b;color:#111;font:700 11px/16px sans-serif;padding:0 6px;border-radius:4px 4px 4px 0}
#att-viewer .av-box.hot{border-color:#38bdf8;background:rgba(56,189,248,.2);z-index:2}#att-viewer .av-box.hot span{background:#38bdf8}
#att-viewer .av-box.pend{border:2px dashed #fff;background:rgba(255,255,255,.12);pointer-events:none}
#att-viewer .av-video{max-width:100%;max-height:calc(100vh - 170px);background:#000}
#att-viewer .av-pdf{width:min(900px,100%);height:calc(100vh - 170px);border:0;background:#fff}
#att-viewer .av-other{display:flex;flex-direction:column;align-items:center;gap:12px}
#att-viewer .av-nav{position:absolute;top:50%;transform:translateY(-50%);width:38px;height:56px;border:0;border-radius:10px;background:rgba(255,255,255,.08);color:#fff;font-size:30px;cursor:pointer;z-index:3}
#att-viewer .av-prev{left:8px}#att-viewer .av-next{right:8px}#att-viewer .av-nav:hover{background:rgba(255,255,255,.2)}
#att-viewer .av-bottom{height:64px;display:flex;align-items:center;gap:12px;padding:0 16px;flex:none}
#att-viewer .av-info{font:11px monospace;opacity:.85;min-width:140px}
#att-viewer .av-strip{flex:1;display:flex;justify-content:center;gap:6px;overflow:auto}
#att-viewer .av-th{width:34px;height:34px;border:2px solid transparent;border-radius:6px;padding:0;background:#1f242c;color:#fff;cursor:pointer;overflow:hidden;flex:none}
#att-viewer .av-th img{width:100%;height:100%;object-fit:cover}#att-viewer .av-th.on{border-color:#e5e7eb}
#att-viewer .av-actions{display:flex;align-items:center;gap:6px}
#att-viewer .av-ic{width:32px;height:32px;border:0;border-radius:8px;background:transparent;color:#e5e7eb;font-size:15px;cursor:pointer}
#att-viewer .av-btn{padding:7px 14px;border:0;border-radius:8px;background:#166ee1;color:#fff;font-weight:700;font-size:12px;cursor:pointer;text-decoration:none}
#att-viewer .av-side{width:340px;flex:none;background:#262b35;display:flex;flex-direction:column;border-left:1px solid #1b1f27}
#att-viewer .av-side-h{height:54px;display:flex;align-items:center;padding:0 16px;font-weight:700;border-bottom:1px solid #373d49}
#att-viewer .av-list{flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
#att-viewer .av-empty{margin:auto;text-align:center;font-size:12px;opacity:.85}#att-viewer .av-empty span{display:block;margin-top:6px;opacity:.7}
#att-viewer .av-c{background:#2f3541;border:1px solid transparent;border-radius:10px;padding:8px 10px;cursor:pointer}
#att-viewer .av-c.hot{border-color:#38bdf8}
#att-viewer .av-c-h{display:flex;align-items:center;gap:6px;font-size:11px}
#att-viewer .av-av{width:20px;height:20px;border-radius:50%;background:#166ee1;color:#fff;font-weight:700;display:inline-flex;align-items:center;justify-content:center;font-size:10px}
#att-viewer .av-t{opacity:.55;margin-left:auto}#att-viewer .av-n{background:#f59e0b;color:#111;font-weight:700;border-radius:4px;padding:0 6px}
#att-viewer .av-del{border:0;background:transparent;color:#9ca3af;cursor:pointer}#att-viewer .av-del:hover{color:#f87171}
#att-viewer .av-c-b{margin-top:5px;font-size:12.5px;white-space:pre-wrap;word-break:break-word}
#att-viewer .av-form{padding:12px 14px;border-top:1px solid #373d49}
#att-viewer .av-row{display:flex;gap:8px}
#att-viewer .av-row input{flex:1;min-width:0;padding:9px 12px;border-radius:10px;border:1px solid #3d4452;background:#1c2028;color:#e5e7eb;font-size:13px;outline:none}
#att-viewer .av-row input:focus{border-color:#166ee1}
#att-viewer .av-pend{display:flex;justify-content:space-between;align-items:center;font-size:11px;background:#3a3320;color:#fbbf24;border-radius:8px;padding:5px 10px;margin-bottom:8px}
#att-viewer .av-pend button{border:0;background:transparent;color:inherit;cursor:pointer}
#att-viewer .av-note{font-size:11px;opacity:.7}
@media(max-width:820px){#att-viewer{flex-direction:column}#att-viewer .av-side{width:100%;height:42vh;border-left:0;border-top:1px solid #1b1f27}#att-viewer .av-stage{padding:0 40px}#att-viewer .av-imgwrap img{max-height:calc(58vh - 140px)}#att-viewer .av-info{min-width:0;font-size:10px}#att-viewer .av-bottom{height:52px}#att-viewer .av-top{height:46px}}`;
    document.head.appendChild(st);
  })();
