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
      '.ad-card header h4{padding-right:96px}.ad-kpi .ad-klabel{padding-right:96px}' +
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
      '.ad-panel{max-height:70vh;overflow:auto}.ad-panel h4 small{font-weight:500;color:#64748b;font-size:12px;margin-left:6px}';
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
