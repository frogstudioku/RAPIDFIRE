/* Dua bahasa: English (default) dan Bahasa Indonesia.
   Kamus berisi pasangan [English, Indonesia] (js/i18n-dict.js). Teks di layar diterjemahkan
   otomatis, baik yang statis maupun yang dibuat oleh JavaScript (MutationObserver).
   Teks yang tidak ada di kamus (misalnya data buatan pengguna) tidak diubah. */
'use strict';

  const LANG_STORAGE_KEY = 'firetable.lang';
  let LANG = 'en';
  try { LANG = localStorage.getItem(LANG_STORAGE_KEY) === 'id' ? 'id' : 'en'; } catch (e) { /* ignore */ }

  const I18N = { en2id: new Map(), id2en: new Map(), pats: [], applying: false };

  const i18nNorm = s => String(s).replace(/\s+/g, ' ').trim();
  const i18nEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // "Row comments ({0})" -> regex dengan grup tangkap
  function i18nPattern(str) {
    // {0} = teks apa saja, {n0} = hanya angka
    const parts = str.split(/\{(n?\d)\}/);            // teks, penanda, teks, penanda, ...
    let src = '^'; const order = [];
    parts.forEach((p, i) => {
      if (i % 2 === 0) src += i18nEsc(p);
      else { src += p[0] === 'n' ? '(\\d[\\d.,]*)' : '(.+?)'; order.push(+p.replace('n', '')); }
    });
    return { re: new RegExp(src + '$'), order };
  }
  function i18nFill(tpl, caps, order) {
    return tpl.replace(/\{n?(\d)\}/g, (m, n) => { const k = order.indexOf(+n); return k >= 0 ? caps[k] : m; });
  }

  function addI18nPairs(pairs) {
    pairs.forEach(([en, id]) => {
      if (!en || !id || en === id) return;
      const e = i18nNorm(en), d = i18nNorm(id);
      if (/\{n?\d\}/.test(e)) {
        I18N.pats.push({ from: i18nPattern(e), to: d, dir: 'en2id' });
        I18N.pats.push({ from: i18nPattern(d), to: e, dir: 'id2en' });
      } else {
        I18N.en2id.set(e, d);
        I18N.id2en.set(d, e);
      }
    });
  }

  // Terjemahkan satu string ke bahasa aktif. Spasi awal/akhir dipertahankan.
  function tr(s) {
    if (typeof s !== 'string' || !s) return s;
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0];
    const core = i18nNorm(s);
    if (!core) return s;
    const toId = LANG === 'id';
    const map = toId ? I18N.en2id : I18N.id2en;
    let hit = map.get(core);
    if (hit === undefined) {
      const dir = toId ? 'en2id' : 'id2en';
      for (const p of I18N.pats) {
        if (p.dir !== dir) continue;
        const m = core.match(p.from.re);
        if (m) { hit = i18nFill(p.to, m.slice(1), p.from.order); break; }
      }
    }
    return hit === undefined ? s : lead + hit + trail;
  }

  const I18N_ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
  const I18N_SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);

  function i18nNode(node) {
    if (node.nodeType === 3) {
      const p = node.parentNode;
      if (p && (I18N_SKIP_TAGS.has(p.nodeName) || (p.closest && p.closest('[translate="no"]')))) return;
      const v = tr(node.nodeValue);
      if (v !== node.nodeValue) node.nodeValue = v;
    } else if (node.nodeType === 1) {
      if (I18N_SKIP_TAGS.has(node.nodeName) || node.getAttribute('translate') === 'no') return;
      I18N_ATTRS.forEach(a => {
        if (node.hasAttribute(a)) { const v = tr(node.getAttribute(a)); if (v !== node.getAttribute(a)) node.setAttribute(a, v); }
      });
      if (node.nodeName === 'INPUT' && node.type === 'button') node.value = tr(node.value);
      for (let c = node.firstChild; c; c = c.nextSibling) i18nNode(c);
    }
  }

  function translateDom(root) {
    I18N.applying = true;
    try { i18nNode(root || document.body); } finally { I18N.applying = false; }
  }

  function updateLangSwitchers() {
    document.documentElement.lang = LANG;
    document.querySelectorAll('[data-action="set-lang"]').forEach(b => {
      const on = b.dataset.lang === LANG;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('lang-on', on);
    });
  }

  function setLang(lang) {
    LANG = lang === 'id' ? 'id' : 'en';
    try { localStorage.setItem(LANG_STORAGE_KEY, LANG); } catch (e) { /* ignore */ }
    document.title = tr(document.title);
    translateDom(document.body);
    updateLangSwitchers();
    if (typeof anOnLang === 'function') anOnLang();
  }

  function initI18n() {
    if (typeof I18N_PAIRS !== 'undefined') addI18nPairs(I18N_PAIRS);
    if (typeof FOOTER_I18N_PAIRS !== 'undefined') addI18nPairs(FOOTER_I18N_PAIRS);
    // pola yang lebih spesifik (lebih banyak teks tetap) dicoba lebih dulu
    I18N.pats.sort((a, b) => b.from.re.source.length - a.from.re.source.length);
    document.title = tr(document.title);
    translateDom(document.body);
    updateLangSwitchers();
    new MutationObserver(muts => {
      if (I18N.applying) return;
      I18N.applying = true;
      try {
        muts.forEach(m => {
          if (m.type === 'childList') m.addedNodes.forEach(n => i18nNode(n));
          else if (m.type === 'characterData') i18nNode(m.target);
          else if (m.type === 'attributes') i18nNode(m.target.nodeType === 1 ? m.target : m.target.parentNode);
        });
      } finally { I18N.applying = false; }
      updateLangSwitchers();
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: I18N_ATTRS });

    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-action="set-lang"]');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      setLang(b.dataset.lang);
    }, true);
  }

  // alert/confirm/prompt ikut diterjemahkan
  ['alert', 'confirm', 'prompt'].forEach(fn => {
    const orig = window[fn].bind(window);
    window[fn] = (msg, ...rest) => orig(tr(String(msg)), ...rest);
  });
