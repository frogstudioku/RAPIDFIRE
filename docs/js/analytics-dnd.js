/* Seret-dan-lepas kartu analitik (mouse, sentuh, pena) memakai Pointer Events.
   Urutan disimpan lewat anSaveLayout(): Creator = dibagikan ke tim, lainnya = hanya di perangkat ini. */
'use strict';

  (function anDndInit() {
    if (document.getElementById('an-dnd-css')) return;
    const st = document.createElement('style'); st.id = 'an-dnd-css';
    st.textContent = '.ad-ctrls{position:absolute;top:8px;right:8px;display:flex;gap:2px;z-index:3}' +
      '.ad-ctrls button{width:26px;height:26px;border-radius:8px;border:0;background:transparent;color:#94a3b8;font-size:14px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;opacity:.55;transition:.15s;position:static!important}' +
      '.ad-card:hover .ad-ctrls button,.ad-ctrls button:focus-visible{opacity:1}' +
      '.ad-ctrls button:hover{background:#eef2ff;color:#166ee1}.ad-ctrls .ad-x:hover{background:#fee2e2;color:#dc2626}' +
      '.ad-drag{cursor:grab!important;touch-action:none}' +
      '#analytics-dynamic .ad-s12{flex:1 1 100%!important}' +
      '.ad-card header h4{padding-right:124px}.ad-kpi .ad-klabel{padding-right:124px}' +
      '.ad-ph{border:2px dashed #166ee1;background:rgba(22,110,225,.06);border-radius:16px;box-sizing:border-box}' +
      '.ad-ghost{position:fixed!important;z-index:100001;pointer-events:none;margin:0!important;opacity:.92;box-shadow:0 18px 40px rgba(15,23,42,.28);transform:rotate(1.2deg) scale(1.02);transition:none!important;animation:none!important}' +
      'body.ad-dragging{user-select:none;-webkit-user-select:none;cursor:grabbing}' +
      '.ad-stcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:6px}' +
      '.ad-stc{position:relative;overflow:hidden;display:flex!important;flex-direction:column;gap:4px;align-items:flex-start;padding:12px 14px!important;border:1px solid #e2e8f0!important;border-left:5px solid var(--hex)!important;border-radius:14px!important;background:#fff!important;text-align:left}' +
      '.ad-stc b{font-size:28px;line-height:1.1;color:#0f172a}.ad-stc small{color:#64748b;font-size:12px}' +
      '.ad-stc-pill{padding:2px 10px;border-radius:999px;font-size:12px;font-weight:700}' +
      '.ad-stc i{position:absolute;left:0;bottom:0;height:3px;opacity:.7}' +
      '.ad-stc:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(15,23,42,.1)}.ad-stc.on{outline:2px solid var(--hex)}' +
      '.ad-search{width:100%;box-sizing:border-box;margin:8px 0;padding:9px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:14px}' +
      '.ad-gh{margin:14px 0 4px;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:#64748b}.ad-gh small{background:#e0ecff;color:#166ee1;border-radius:999px;padding:1px 7px;margin-left:4px}' +
      '.ad-gh-big{font-size:13px;color:#0f172a;border-top:2px solid #166ee1;padding-top:10px}' +
      '.ad-st.add{background:#166ee1}.ad-add{background:#166ee1!important;color:#fff!important;border-color:#166ee1!important}' +
      '.ad-panel{max-height:60vh;overflow:auto}' +
      '.ad-panel .ad-inds{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:6px 10px;flex:none;min-width:0}' +
      '.ad-panel .ad-inds li{padding:6px 9px!important;border:1px solid #e2e8f0!important;border-radius:10px;background:#f8fafc;gap:8px!important;min-width:0}' +
      '.ad-panel .ad-inds li.hidden{display:none!important}' +
      '.ad-panel .ad-inds div{overflow:hidden}.ad-panel .ad-inds b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.ad-panel .ad-inds small{display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.3}' +
      '.ad-panel .ad-inds small b{display:inline!important;white-space:normal;font-weight:700}' +
      '.ad-panel .ad-inds .ad-mini{flex:none;padding:3px 8px;font-size:11px}' +
      '.ad-panel .ad-gh{margin:10px 0 6px!important}' +
      '.ad-panel .ad-search{width:calc(100% - 130px);display:inline-block;vertical-align:middle;margin:6px 8px 6px 0}' +
      '@media(max-width:560px){.ad-panel .ad-search{width:100%}}' +
      '.ad-panel h4 small{font-weight:500;color:#64748b;font-size:12px;margin-left:6px}';
    document.head.appendChild(st);
  })();

  let anDrag = null;
  document.addEventListener('pointerdown', (e) => {
    const h = e.target.closest && e.target.closest('[data-an-drag]');
    if (!h || (e.button !== undefined && e.button > 0)) return;
    const card = h.closest('.ad-card'), grid = card && card.parentElement;
    if (!card || !grid || !grid.classList.contains('ad-grid')) return;
    e.preventDefault();
    const r = card.getBoundingClientRect();
    const ph = document.createElement('div');
    ph.className = 'ad-ph'; ph.style.cssText = `flex:${getComputedStyle(card).flex};height:${r.height}px;min-width:0`;
    grid.insertBefore(ph, card);
    anDrag = { card, grid, ph, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height, id: e.pointerId, raf: 0, py: e.clientY, h0: h };
    card.classList.add('ad-ghost'); card.style.width = r.width + 'px'; card.style.height = r.height + 'px';
    card.style.left = r.left + 'px'; card.style.top = r.top + 'px';
    document.body.appendChild(card);                       // lepas dari grid agar bebas bergerak
    document.body.classList.add('ad-dragging');
    try { h.setPointerCapture(e.pointerId); } catch {}
  });
  document.addEventListener('pointermove', (e) => {
    if (!anDrag) return;
    e.preventDefault();
    const d = anDrag; d.py = e.clientY;
    d.card.style.left = (e.clientX - d.dx) + 'px'; d.card.style.top = (e.clientY - d.dy) + 'px';
    d.card.style.pointerEvents = 'none';
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const tgt = under && under.closest && under.closest('.ad-card:not(.ad-ghost)');
    if (tgt && tgt.parentElement === d.grid) {
      const b = tgt.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      const horiz = Math.abs(e.clientX - cx) / b.width > Math.abs(e.clientY - cy) / b.height;
      const before = horiz ? e.clientX < cx : e.clientY < cy;
      d.grid.insertBefore(d.ph, before ? tgt : tgt.nextSibling);
    }
    // gulir otomatis di dekat tepi layar
    cancelAnimationFrame(d.raf);
    const step = () => { if (!anDrag) return; const y = anDrag.py, vh = innerHeight; const v = y < 90 ? -14 : y > vh - 90 ? 14 : 0; if (v) { scrollBy(0, v); anDrag.raf = requestAnimationFrame(step); } };
    d.raf = requestAnimationFrame(step);
  }, { passive: false });
  function anDragEnd(commit) {
    const d = anDrag; if (!d) return; anDrag = null;
    cancelAnimationFrame(d.raf);
    document.body.classList.remove('ad-dragging');
    d.card.classList.remove('ad-ghost'); ['width', 'height', 'left', 'top', 'pointerEvents'].forEach(k => d.card.style[k] = '');
    d.grid.insertBefore(d.card, d.ph); d.ph.remove();
    if (!commit) return;
    const ids = [...d.grid.children].filter(x => x.dataset && x.dataset.wid).map(x => x.dataset.wid);
    anSaveLayout(d.card, l => { l.order = ids; });
  }
  document.addEventListener('pointerup', () => anDragEnd(true));
  document.addEventListener('pointercancel', () => anDragEnd(false));
  document.addEventListener('keydown', (e) => { if (anDrag && e.key === 'Escape') anDragEnd(false); });
  // Keyboard: Alt+Panah pada tombol seret memindahkan kartu satu langkah.
  document.addEventListener('keydown', (e) => {
    const h = e.target.closest && e.target.closest('[data-an-drag]');
    if (!h || !['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(e.key)) return;
    const card = h.closest('.ad-card'), grid = card.parentElement; e.preventDefault();
    const prev = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
    const sib = prev ? card.previousElementSibling : card.nextElementSibling; if (!sib) return;
    grid.insertBefore(card, prev ? sib : sib.nextSibling);
    anSaveLayout(card, l => { l.order = [...grid.children].filter(x => x.dataset.wid).map(x => x.dataset.wid); });
  });


  // ------------------------------------------------------------ warna kartu
  const AN_PALETTE = ['#dc2626', '#ea580c', '#f59e0b', '#eab308', '#84cc16', '#16a34a', '#059669', '#0d9488', '#0891b2', '#0ea5e9',
    '#2563eb', '#4f46e5', '#7c3aed', '#9333ea', '#c026d3', '#db2777', '#e11d48', '#92400e', '#475569', '#0f172a'];
  function anPlacePalette() {
    const pop = document.getElementById('an-palette'); if (!pop || !pop._btn || !pop._btn.isConnected) return anClosePalette();
    const r = pop._btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    if (r.bottom < 0 || r.top > innerHeight) return anClosePalette();                 // tombol sudah di luar layar
    pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
    pop.style.top = (r.bottom + 6 + h > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
  }
  function anClosePalette() { const o = document.getElementById('an-palette'); if (o) o.remove(); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-an="color"]');
    if (!b) { if (!e.target.closest || !e.target.closest('#an-palette')) anClosePalette(); return; }
    e.preventDefault();
    const had = document.getElementById('an-palette'); anClosePalette();
    if (had && had.dataset.w === b.dataset.w) return;
    const card = b.closest('.ad-card'), cur = (card.style.borderColor && card.style.borderTopColor) ? card.style.borderTopColor : '';
    const pop = document.createElement('div');
    pop.id = 'an-palette'; pop.dataset.w = b.dataset.w; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Card color');
    pop.innerHTML = `<div class="anp-title">${T('Card color', 'Warna kartu')}</div><div class="anp-grid">${AN_PALETTE.map(h => `<button type="button" class="anp-sw" data-hex="${h}" style="background:${h}" title="${h}" aria-label="${h}"></button>`).join('')}</div><button type="button" class="anp-none" data-hex="">${T('No color', 'Tanpa warna')}</button>`;
    document.body.appendChild(pop);
    pop._btn = b; anPlacePalette();
    pop.addEventListener('click', (ev) => {
      const sw = ev.target.closest('[data-hex]'); if (!sw) return;
      const hex = sw.dataset.hex, id = b.dataset.w;
      anClosePalette();
      anSaveLayout(b, l => { if (!l.colors) l.colors = {}; if (hex) l.colors[id] = hex; else delete l.colors[id]; });
    });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') anClosePalette(); });
  window.addEventListener('scroll', anPlacePalette, { passive: true });
  window.addEventListener('resize', anPlacePalette);

  (function anPaletteCss() {
    const st = document.createElement('style');
    st.textContent = '#an-palette{position:fixed;z-index:100002;width:224px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;box-shadow:0 14px 40px rgba(15,23,42,.22);padding:12px;animation:anp .15s ease-out}' +
      '@keyframes anp{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}' +
      '.anp-title{font-size:12px;font-weight:700;color:#334155;margin-bottom:8px}' +
      '.anp-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}' +
      '.anp-sw{width:32px;height:32px;border-radius:9px;border:2px solid #fff;box-shadow:0 0 0 1px #cbd5e1;cursor:pointer;transition:transform .12s}' +
      '.anp-sw:hover{transform:scale(1.15)}.anp-sw:focus-visible{outline:2px solid #166ee1;outline-offset:2px}' +
      '.anp-none{margin-top:10px;width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:9px;background:#f8fafc;font-size:12px;font-weight:600;color:#475569;cursor:pointer}.anp-none:hover{background:#eef2ff}' +
      '.ad-clr-dot{display:block;width:14px;height:14px;border-radius:50%;box-shadow:0 0 0 1.5px #fff,0 0 0 2.5px #cbd5e1}';
    document.head.appendChild(st);
  })();
