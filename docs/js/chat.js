/* Chat workspace: pesan langsung (1-1) dan grup. Hanya Creator & Editor, terbatas per workspace.
   Data: workspaces/{wsId}/chats/{chatId} dan .../chats/{chatId}/messages/{msgId} */
'use strict';

  const CHAT = {
    ws: null, tab: 'all', chats: new Map(), activeId: null, draft: null, msgs: new Map(),
    people: [], view: 'chat', info: false, emoji: false, unsubChats: null, unsubMsgs: null
  };
  const CHAT_EMOJI = ['😀', '😂', '👍', '🙏', '❤️', '🎉', '🔥', '👀'];
  const CHAT_COLORS = ['#f0643b', '#166ee1', '#16a34a', '#a855f7', '#e11d74', '#0891b2', '#ca8a04'];

  const chatMe = () => String(firebaseAuth?.currentUser?.email || state.user?.email || '').trim().toLowerCase();
  const chatRoleOk = ws => ['Creator', 'Editor'].includes(getCurrentUserRole(ws));
  const chatWorkspaces = () => (state.workspaces || []).filter(chatRoleOk);
  const chatCol = () => firestore.collection('workspaces').doc(CHAT.ws.id).collection('chats');
  const dmId = (a, b) => 'dm~' + [a, b].sort().join('~');
  const readKeyFor = (wsId, id) => 'ft_chat_read_' + chatMe() + '_' + wsId + '_' + id;
  const getReadFor = (wsId, id) => { try { return Number(localStorage.getItem(readKeyFor(wsId, id))) || 0; } catch { return 0; } };
  const readKey = id => readKeyFor(CHAT.ws.id, id);
  const markRead = (id, t) => { try { localStorage.setItem(readKey(id), String(t || Date.now())); } catch {} };
  // Status baca disimpan di dokumen chat: reads[emailKey] = waktu terakhir pesan yang sudah dibaca orang itu.
  const rkey = email => String(email).toLowerCase().replace(/\./g, ',');
  const myReadAt = c => Number(((c && c.reads) || {})[rkey(chatMe())]) || 0;
  const unreadFor = (wsId, c) => {
    const lm = c && c.lastMessage; if (!lm || lm.sender === chatMe()) return false;
    return lm.at > Math.max(getReadFor(wsId, c.id), myReadAt(c));
  };
  const getRead = id => getReadFor(CHAT.ws.id, id);

  // Tombol Chat hanya tampil bila saya Creator/Editor di setidaknya satu workspace.
  function refreshChatButton() {
    const btn = document.getElementById('home-chat-btn');
    if (btn) btn.classList.toggle('hidden', chatWorkspaces().length === 0);
    try { chatNotifStart(); chatNotifRecount(); } catch (e) { console.warn(e); }
  }


  // ---------------------------------------------------------------- notifikasi pesan baru
  // Mendengarkan chat di semua workspace tempat saya Creator/Editor, walau jendela Chat tertutup.
  const NOTIF = { subs: [], me: '', wsKey: '', chats: new Map(), ready: new Set(), seen: new Map() };
  function chatNotifStop() { NOTIF.subs.forEach(u => { try { u(); } catch {} }); NOTIF.subs = []; NOTIF.chats = new Map(); NOTIF.ready = new Set(); }
  function chatNotifStart() {
    const me = chatMe(); if (!me || typeof firestore === 'undefined') return;
    const list = chatWorkspaces(), key = me + '|' + list.map(w => w.id).sort().join(',');
    if (key === NOTIF.wsKey) return;
    chatNotifStop(); NOTIF.wsKey = key; NOTIF.me = me;
    list.forEach(ws => {
      const col = firestore.collection('workspaces').doc(ws.id).collection('chats');
      const handle = (id, data, isNew) => {
        const c = Object.assign({ id }, data), k = ws.id + '/' + id, prev = NOTIF.chats.get(k);
        NOTIF.chats.set(k, { ws, c });
        const lm = c.lastMessage;
        if (!isNew || !lm || lm.sender === me) return;
        if (prev && prev.c.lastAt === c.lastAt) return;                   // bukan pesan baru
        if (!NOTIF.ready.has(ws.id + ':' + (id === 'all' ? 'all' : 'my'))) return;
        const viewing = document.getElementById('chat-overlay') && CHAT.ws && CHAT.ws.id === ws.id && CHAT.activeId === id && !document.hidden;
        if (viewing) return;
        chatNotify(ws, c);
      };
      try {
        NOTIF.subs.push(col.doc('all').onSnapshot(d => {
          if (d.exists) handle('all', d.data(), true);
          NOTIF.ready.add(ws.id + ':all'); chatNotifRecount();
        }, () => {}));
        NOTIF.subs.push(col.where('members', 'array-contains', me).onSnapshot(snap => {
          snap.docChanges().forEach(ch => { if (ch.type === 'removed') NOTIF.chats.delete(ws.id + '/' + ch.doc.id); else handle(ch.doc.id, ch.doc.data(), ch.type !== 'added' || NOTIF.ready.has(ws.id + ':my')); });
          NOTIF.ready.add(ws.id + ':my'); chatNotifRecount();
        }, () => {}));
      } catch (e) { console.warn('Notifikasi chat:', e); }
    });
  }
  function chatUnreadTotal() {
    let n = 0;
    NOTIF.chats.forEach(({ ws, c }) => { if (unreadFor(ws.id, c)) n++; });
    return n;
  }
  const BASE_TITLE = document.title;
  function chatNotifRecount() {
    const n = chatUnreadTotal(), btn = document.getElementById('home-chat-btn');
    if (btn) {
      let b = document.getElementById('home-chat-badge');
      if (!b) { b = document.createElement('span'); b.id = 'home-chat-badge'; b.className = 'chat-badge hidden'; btn.style.position = 'relative'; btn.appendChild(b); }
      b.textContent = n > 99 ? '99+' : String(n); b.classList.toggle('hidden', n === 0);
    }
    document.title = n ? `(${n}) ${BASE_TITLE.replace(/^\(\d+\)\s*/, '')}` : BASE_TITLE.replace(/^\(\d+\)\s*/, '');
  }
  function chatBeep() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ctx = chatBeep.ctx || (chatBeep.ctx = new AC()), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(880, ctx.currentTime); o.frequency.setValueAtTime(1175, ctx.currentTime + 0.09);
      g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
      o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.32);
    } catch {}
  }
  function chatNotify(ws, c) {
    const lm = c.lastMessage, p = (CHAT.ws && CHAT.ws.id === ws.id ? chatPerson(lm.sender) : null) || { name: String(lm.sender).split('@')[0] };
    const who = p.name || String(lm.sender).split('@')[0];
    const where = c.type === 'group' ? c.name : c.type === 'team' ? 'Team' : '';
    const title = where ? `${who} · ${where}` : who;
    chatBeep();
    chatToast(ws, c, title, lm.text);
    try {
      if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
        const n = new Notification(title, { body: String(lm.text).slice(0, 140), tag: 'ft-chat-' + c.id });
        n.onclick = () => { window.focus(); chatOpenFromNotif(ws.id, c.id); n.close(); };
      }
    } catch {}
  }
  function chatToast(ws, c, title, text) {
    let host = document.getElementById('chat-toasts');
    if (!host) { host = document.createElement('div'); host.id = 'chat-toasts'; document.body.appendChild(host); }
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'chat-toast'; el.setAttribute('translate', 'no');
    el.innerHTML = `<b>${esc(title)}</b><span>${esc(String(text).slice(0, 90))}</span>`;
    el.onclick = () => { el.remove(); chatOpenFromNotif(ws.id, c.id); };
    host.appendChild(el);
    while (host.children.length > 3) host.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 5200); setTimeout(() => el.remove(), 5700);
  }
  async function chatOpenFromNotif(wsId, id) {
    await openChat(wsId);
    const t = setInterval(() => { if (CHAT.chats.has(id) && CHAT.ws && CHAT.ws.id === wsId) { clearInterval(t); chatSelect(id); } }, 120);
    setTimeout(() => clearInterval(t), 4000);
  }
  function chatAskPermission() { try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch {} }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { chatMarkReadRemote(); chatNotifRecount(); } });
  window.addEventListener('focus', () => chatMarkReadRemote());

  function chatPerson(email) {
    return CHAT.people.find(p => p.email === email) || { email, name: String(email).split('@')[0], photo: '' };
  }
  function chatTitle(c) {
    if (c.type === 'team') return CHAT.ws.name + ' Team';
    if (c.type === 'group') return c.name || 'Group';
    const other = (c.members || []).find(m => m !== chatMe()) || chatMe();
    return chatPerson(other).name;
  }
  function chatAvatar(c, size) {
    if (c.type === 'group' || c.type === 'team') {
      const nm = chatTitle(c);
      const col = CHAT_COLORS[(nm || 'G').charCodeAt(0) % CHAT_COLORS.length];
      return `<div class="chat-av" style="width:${size}px;height:${size}px;font-size:${Math.round(size / 2.6)}px;background:${col}22;color:${col}">${c.type === 'team' ? `<svg viewBox="0 0 24 24" width="${Math.round(size*0.5)}" height="${Math.round(size*0.5)}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c0-3 2.4-5 5.5-5s5.5 2 5.5 5"/><path d="M16 5.6a3 3 0 010 5.8"/><path d="M18 14.4c1.7.6 2.8 2.2 2.8 4.6"/></svg>` : esc((nm || 'G')[0].toUpperCase())}</div>`;
    }
    const other = (c.members || []).find(m => m !== chatMe()) || chatMe();
    return personAvatar(chatPerson(other), size);
  }
  function personAvatar(p, size) {
    const st = `width:${size}px;height:${size}px;font-size:${Math.round(size / 2.6)}px;` + (p.photo ? `background-image:url('${p.photo}');` : '');
    return `<div class="chat-av" style="${st}">${p.photo ? '' : esc(userInitials(p.name || p.email))}</div>`;
  }
  const fmtTime = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dayKey = t => new Date(t).toDateString();

  async function openChat(wsId) {
    const list = chatWorkspaces();
    if (!list.length) return showToast('Chat hanya untuk Creator dan Editor.');
    const ws = list.find(w => w.id === wsId) || list.find(w => w.id === state.activeWorkspaceFilter)
      || list.find(w => w.id === getActiveBase()?.workspaceId) || list[0];
    closeChat(true);
    CHAT.ws = ws; CHAT.chats = new Map(); CHAT.msgs = new Map(); CHAT.activeId = null; CHAT.draft = null;
    CHAT.view = 'chat'; CHAT.tab = 'all'; CHAT.info = false; CHAT.emoji = false; CHAT.people = [];
    let ov = document.getElementById('chat-overlay');
    if (!ov) { ov = document.createElement('div'); ov.id = 'chat-overlay'; document.body.appendChild(ov); }
    ov.className = 'chat-overlay';
    ov.innerHTML = `<div class="chat-shell" id="chat-shell"><div class="chat-loading">Loading…</div></div>`;
    try { CHAT.people = await buildTeamMembers(ws); } catch (e) { console.warn(e); }
    CHAT.people = CHAT.people.filter(p => !p.pending && ['Creator', 'Editor'].includes(p.role));
    chatRenderShell();
    // Ruang tim otomatis: semua Creator & Editor ikut (chat 'all'); dibuat sekali oleh siapa pun yang pertama membuka.
    try {
      const teamRef = chatCol().doc('all');
      const ex = await teamRef.get();
      if (!ex.exists) await teamRef.set({ type: 'team', name: '', members: [], createdBy: chatMe(), createdAt: Date.now(), lastMessage: null, lastAt: 0 });
      CHAT.unsubTeam = teamRef.onSnapshot(d => {
        if (d.exists) CHAT.chats.set('all', Object.assign({ id: 'all' }, d.data()));
        chatRenderList(); if (document.getElementById('chat-msgs') && CHAT.activeId === 'all') chatRenderMsgs(); else chatRenderMain(false);
      }, err => console.warn('Chat tim:', err));
    } catch (err) { console.warn('Ruang tim belum tersedia (periksa Firestore Rules):', err.message || err); }
    CHAT.unsubChats = chatCol().where('members', 'array-contains', chatMe()).onSnapshot(snap => {
      let light = true;
      snap.docChanges().forEach(ch => {
        if (ch.type === 'removed') { light = false; CHAT.chats.delete(ch.doc.id); if (CHAT.activeId === ch.doc.id) { CHAT.activeId = null; chatStopMsgs(); } }
        else {
          const o = CHAT.chats.get(ch.doc.id), n = Object.assign({ id: ch.doc.id }, ch.doc.data());
          // hanya status baca yang berubah -> cukup gambar ulang pesan (tidak mengganggu kolom ketik)
          if (!o || o.lastAt !== n.lastAt || o.name !== n.name || JSON.stringify(o.members) !== JSON.stringify(n.members)) light = false;
          CHAT.chats.set(ch.doc.id, n);
        }
      });
      chatRenderList();
      if (light && document.getElementById('chat-msgs')) chatRenderMsgs(); else chatRenderMain(true);
    }, err => { console.warn('Chat:', err); showToast('Chat tidak dapat dimuat (periksa Firestore Rules).'); closeChat(); });
  }

  function closeChat(keepOverlay) {
    try { CHAT.unsubChats && CHAT.unsubChats(); } catch {}
    try { CHAT.unsubTeam && CHAT.unsubTeam(); } catch {}
    CHAT.unsubTeam = null;
    chatStopMsgs();
    CHAT.unsubChats = null;
    const ov = document.getElementById('chat-overlay');
    if (ov && !keepOverlay) ov.remove();
  }
  function chatStopMsgs() { try { CHAT.unsubMsgs && CHAT.unsubMsgs(); } catch {} CHAT.unsubMsgs = null; CHAT.msgs = new Map(); }

  function chatRenderShell() {
    const me = CHAT.people.find(p => p.email === chatMe()) || { name: state.user?.name, email: chatMe(), photo: state.user?.photo };
    const multi = chatWorkspaces().length > 1;
    document.getElementById('chat-shell').innerHTML = `
      <button type="button" data-chat="close" class="chat-close" aria-label="Close">✕</button>
      <aside class="chat-side">
        <div class="chat-me">
          ${personAvatar(me, 76)}
          <div class="chat-me-name" translate="no">${esc(me.name || '')}</div>
          <div class="chat-me-handle" translate="no">@${esc(chatMe().split('@')[0])}</div>
          ${multi ? `<select id="chat-ws-select" class="chat-ws-select">${chatWorkspaces().map(w => `<option value="${w.id}" ${w.id === CHAT.ws.id ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}</select>`
                  : `<div class="chat-ws-name" translate="no">${esc(CHAT.ws.name)}</div>`}
        </div>
        <div id="chat-teams" class="chat-teams">
          <div class="chat-teams-head"><h3>Teams</h3>
            <span><button type="button" data-chat="strip" data-dir="-1" class="chat-arrow" aria-label="Scroll left">‹</button><button type="button" data-chat="strip" data-dir="1" class="chat-arrow" aria-label="Scroll right">›</button></span></div>
          <div id="chat-strip" class="chat-strip"></div>
        </div>
        <div class="chat-side-head">
          <h3>Chats</h3>
          <button type="button" data-chat="new" class="chat-icon-btn" title="New chat" aria-label="New chat">＋</button>
        </div>
        <div class="chat-tabs">
          <button type="button" data-chat="tab" data-tab="all" class="chat-tab">All</button>
          <button type="button" data-chat="tab" data-tab="group" class="chat-tab">Group</button>
        </div>
        <div id="chat-list" class="chat-list"></div>
      </aside>
      <section class="chat-main" id="chat-main"></section>`;
    chatRenderList(); chatRenderMain(true);
  }

  function chatRenderList() {
    const el = document.getElementById('chat-list'); if (!el) return;
    document.querySelectorAll('.chat-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === CHAT.tab));
    const items = [...CHAT.chats.values()].filter(c => CHAT.tab === 'all' || c.type !== 'direct')
      .sort((a, b) => (CHAT.tab === 'group' ? (b.type === 'team') - (a.type === 'team') : 0) || (b.lastAt || 0) - (a.lastAt || 0));
    chatRenderStrip();
    el.innerHTML = items.length ? items.map(c => {
      const lm = c.lastMessage;
      const unread = unreadFor(CHAT.ws.id, c) && c.id !== CHAT.activeId;
      const who = lm ? (c.type === 'group' && lm.sender !== chatMe() ? chatPerson(lm.sender).name.split(' ')[0] + ': ' : (lm.sender === chatMe() ? 'You: ' : '')) : '';
      return `<button type="button" data-chat="open" data-id="${esc(c.id)}" class="chat-item${c.id === CHAT.activeId ? ' active' : ''}">
        ${chatAvatar(c, 44)}
        <div class="chat-item-body">
          <div class="chat-item-title" translate="no">${esc(chatTitle(c))}</div>
          <div class="chat-item-last" translate="no">${lm ? esc(who + lm.text) : ''}</div>
        </div>
        <div class="chat-item-meta"><span>${lm ? fmtTime(lm.at) : ''}</span>${unread ? '<i class="chat-dot"></i>' : ''}</div>
      </button>`;
    }).join('') : `<div class="chat-empty-list">${CHAT.tab === 'group' ? 'No groups yet' : 'No chats yet. Tap ＋ to start one.'}</div>`;
  }

  // Semua anggota (Creator/Editor) workspace, geser kiri-kanan bila lebih dari 5.
  function chatRenderStrip() {
    const box = document.getElementById('chat-teams'), strip = document.getElementById('chat-strip'); if (!box || !strip) return;
    const others = CHAT.people.filter(p => p.email !== chatMe());
    box.classList.toggle('hidden', CHAT.tab !== 'all' || !others.length);
    if (strip.dataset.sig === others.map(p => p.email + p.name + p.photo.length).join('|')) return;
    strip.dataset.sig = others.map(p => p.email + p.name + p.photo.length).join('|');
    strip.innerHTML = others.map(p => `<button type="button" data-chat="dm" data-email="${esc(p.email)}" class="chat-strip-item" title="${esc(p.name)}">
      ${personAvatar(p, 46)}<span translate="no">${esc(p.name.split(' ')[0])}</span></button>`).join('');
    box.querySelectorAll('.chat-arrow').forEach(a => a.classList.toggle('hidden', others.length <= 5));
  }

  function chatActive() { return CHAT.chats.get(CHAT.activeId) || (CHAT.draft && CHAT.draft.id === CHAT.activeId ? CHAT.draft : null); }

  function chatRenderMain(rebuild) {
    const main = document.getElementById('chat-main'); if (!main) return;
    document.getElementById('chat-shell').classList.toggle('chat-open', !!CHAT.activeId || CHAT.view === 'new');
    if (CHAT.view === 'new') return chatRenderNew(main);
    const c = chatActive();
    if (!c) {
      main.innerHTML = `<div class="chat-placeholder"><div class="chat-ph-ico"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 01-11.6 7.1L4 20l1-3.6A8 8 0 1120 12z"/><path d="M9 11h6M9 14h4"/></svg></div><div>Select a chat to start messaging</div></div>`;
      return;
    }
    if (rebuild || !document.getElementById('chat-msgs')) {
      main.innerHTML = `
        <div class="chat-top">
          <button type="button" data-chat="back" class="chat-icon-btn chat-back" aria-label="Back">←</button>
          <input id="chat-search" class="chat-search" type="search" placeholder="Search here">
          <button type="button" data-chat="info" class="chat-icon-btn" aria-label="Info">•••</button>
        </div>
        <div class="chat-title-row">${chatAvatar(c, 34)}<h2 translate="no">${esc(chatTitle(c))}</h2><span class="chat-sub">${c.type === 'group' ? (c.members || []).length + ' members' : (c.type === 'team' ? CHAT.people.length + ' members' : '')}</span></div>
        <div id="chat-info" class="chat-info hidden"></div>
        <div id="chat-msgs" class="chat-msgs"></div>
        <div class="chat-compose">
          <div id="chat-emoji" class="chat-emoji hidden">${CHAT_EMOJI.map(e => `<button type="button" data-chat="emoji" data-e="${e}">${e}</button>`).join('')}</div>
          <button type="button" data-chat="emoji-toggle" class="chat-icon-btn" aria-label="Emoji">☺</button>
          <input id="chat-input" class="chat-input" type="text" maxlength="2000" placeholder="Type here" autocomplete="off">
          <button type="button" data-chat="send" class="chat-send">Send ➤</button>
        </div>`;
    }
    chatRenderMsgs();
    chatRenderInfo();
  }

  // Penerima pesan: DM = lawan bicara, grup = anggota lain, ruang tim = semua Creator/Editor lain.
  function chatRecipients(c) {
    const me = chatMe();
    const list = c.type === 'team' ? CHAT.people.map(p => p.email) : (c.members || []);
    return list.filter(e => e && e !== me);
  }
  // ✓ = terkirim (abu-abu), ✓✓ biru = sudah dibaca (grup: dibaca semua anggota lain).
  function chatTick(c, m) {
    const rec = chatRecipients(c), reads = c.reads || {};
    const done = rec.filter(e => Number(reads[rkey(e)]) >= m.ts);
    const all = rec.length > 0 && done.length === rec.length;
    const svg = all
      ? '<svg viewBox="0 0 18 11" width="16" height="10" aria-hidden="true"><path d="M1 5.8 4.3 9 10.5 1.6M7 9.2l.7.6L14.2 1.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg viewBox="0 0 18 11" width="16" height="10" aria-hidden="true"><path d="M3.5 5.8 6.8 9 13 1.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const title = all ? 'Read' : (done.length ? `Read by ${done.length}/${rec.length}` : 'Sent');
    return `<span class="chat-tick${all ? ' read' : ''}" title="${esc(title)}">${svg}</span>`;
  }
  // Tandai pesan masuk sebagai sudah dibaca (hanya saat jendela terlihat & percakapan terbuka).
  function chatMarkReadRemote() {
    const c = chatActive(); if (!c || !CHAT.chats.has(c.id) || !document.getElementById('chat-overlay')) return;
    if (typeof document.hidden !== 'undefined' && document.hidden) return;
    const last = [...CHAT.msgs.values()].filter(m => m.sender !== chatMe()).reduce((a, m) => Math.max(a, m.ts), 0);
    if (!last || last <= myReadAt(c)) return;
    const key = rkey(chatMe());
    c.reads = Object.assign({}, c.reads, { [key]: last });            // cegah tulis berulang
    chatCol().doc(c.id).set({ reads: { [key]: last } }, { merge: true }).catch(err => console.warn('Status baca:', err.message || err));
  }

  function chatRenderMsgs() {
    const box = document.getElementById('chat-msgs'); if (!box) return;
    const c = chatActive(); if (!c) return;
    const msgs = [...CHAT.msgs.values()].sort((a, b) => a.ts - b.ts);
    let day = '', html = '', prev = null;
    const multi = c.type === 'group' || c.type === 'team';
    msgs.forEach(m => {
      const dk = dayKey(m.ts);
      if (dk !== day) { day = dk; html += `<div class="chat-day"><span>${dk === dayKey(Date.now()) ? 'Today' : esc(new Date(m.ts).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }))}</span></div>`; }
      const mine = m.sender === chatMe();
      // Pesan berurutan dari orang yang sama (dalam 5 menit) cukup menampilkan foto & nama sekali.
      const first = !prev || prev.sender !== m.sender || dayKey(prev.ts) !== dk || m.ts - prev.ts > 300000;
      prev = m;
      if (multi && !mine) {
        const p = chatPerson(m.sender);
        html += `<div class="chat-row other grp${first ? '' : ' cont'}" data-text="${esc(String(m.text).toLowerCase())}">
          <div class="chat-av-slot">${first ? personAvatar(p, 32) : ''}</div>
          <div class="chat-colx">
            ${first ? `<div class="chat-sender" translate="no">${esc(p.name)}</div>` : ''}
            <div class="chat-bubble" translate="no">${esc(m.text)}</div>
            <div class="chat-time">${fmtTime(m.ts)}</div>
          </div></div>`;
      } else {
        html += `<div class="chat-row ${mine ? 'me' : 'other'}" data-text="${esc(String(m.text).toLowerCase())}">
          <div class="chat-bubble" translate="no">${esc(m.text)}</div>
          <div class="chat-time">${fmtTime(m.ts)}${mine ? chatTick(c, m) : ''}</div></div>`;
      }
    });
    const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    box.innerHTML = html || `<div class="chat-empty">Say hello 👋</div>`;
    if (stick || !box.dataset.init) { box.scrollTop = box.scrollHeight; box.dataset.init = '1'; }
    const last = msgs[msgs.length - 1]; if (last && c.id) markRead(c.id, last.ts);
    chatMarkReadRemote();
    chatNotifRecount();
    chatApplySearch();
    chatRenderList();
  }

  function chatApplySearch() {
    const q = (document.getElementById('chat-search')?.value || '').trim().toLowerCase();
    document.querySelectorAll('#chat-msgs .chat-row').forEach(r => r.classList.toggle('hidden', !!q && !r.dataset.text.includes(q)));
  }

  function chatRenderInfo() {
    const el = document.getElementById('chat-info'); const c = chatActive(); if (!el || !c) return;
    el.classList.toggle('hidden', !CHAT.info);
    if (!CHAT.info) return;
    const isCreator = getCurrentUserRole(CHAT.ws) === 'Creator';
    el.innerHTML = `<div class="chat-info-title">Members</div>` +
      (c.type === 'team' ? CHAT.people.map(p => p.email) : (c.members || [])).map(e => `<div class="chat-info-row">${personAvatar(chatPerson(e), 26)}<span translate="no">${esc(chatPerson(e).name)}</span></div>`).join('') +
      (c.type === 'group' && isCreator && CHAT.chats.has(c.id) ? `<button type="button" data-chat="delete-group" class="chat-danger">Delete group</button>` : '');
  }

  function chatSubscribeMsgs(id) {
    chatStopMsgs();
    if (!CHAT.chats.has(id)) { chatRenderMsgs(); return; }       // percakapan baru, belum ada pesan
    CHAT.unsubMsgs = chatCol().doc(id).collection('messages').orderBy('ts', 'desc').limit(200).onSnapshot(snap => {
      snap.docChanges().forEach(ch => {
        if (ch.type === 'removed') CHAT.msgs.delete(ch.doc.id);
        else CHAT.msgs.set(ch.doc.id, Object.assign({ id: ch.doc.id }, ch.doc.data()));
      });
      if (CHAT.activeId === id) chatRenderMsgs();
    }, err => console.warn('Chat pesan:', err));
  }

  function chatSelect(id, draft) {
    CHAT.view = 'chat'; CHAT.activeId = id; CHAT.draft = draft || null; CHAT.info = false; CHAT.emoji = false;
    chatSubscribeMsgs(id);
    chatRenderMain(true); chatRenderList();
    setTimeout(() => document.getElementById('chat-input')?.focus(), 30);
  }

  function chatOpenDm(email) {
    const me = chatMe(), id = dmId(me, email);
    CHAT.tab = 'all';
    if (CHAT.chats.has(id)) return chatSelect(id);
    chatSelect(id, { id, type: 'direct', name: '', members: [me, email].sort() });
  }

  function chatRenderNew(main) {
    const me = chatMe(), isCreator = getCurrentUserRole(CHAT.ws) === 'Creator';
    const others = CHAT.people.filter(p => p.email !== me);
    main.innerHTML = `
      <div class="chat-top"><button type="button" data-chat="back" class="chat-icon-btn chat-back" aria-label="Back">←</button><h2 class="chat-new-title">New chat</h2></div>
      <div class="chat-new">
        <div class="chat-new-sec">Direct message</div>
        ${others.length ? others.map(p => `<button type="button" data-chat="dm" data-email="${esc(p.email)}" class="chat-item">${personAvatar(p, 40)}
          <div class="chat-item-body"><div class="chat-item-title" translate="no">${esc(p.name)}</div><div class="chat-item-last" translate="no">${esc(p.title || p.role)}</div></div></button>`).join('')
          : `<div class="chat-empty-list">No other Creator or Editor in this workspace yet.</div>`}
        ${isCreator ? `<div class="chat-new-sec">New group</div>
          <input id="chat-group-name" class="chat-input chat-group-name" maxlength="60" placeholder="Group name">
          <div class="chat-pick">${others.map(p => `<label class="chat-pick-row"><input type="checkbox" class="chat-pick-cb" value="${esc(p.email)}">${personAvatar(p, 28)}<span translate="no">${esc(p.name)}</span></label>`).join('')}</div>
          <button type="button" data-chat="create-group" class="chat-send chat-create">Create group</button>` : ''}
      </div>`;
  }

  async function chatSend() {
    const input = document.getElementById('chat-input'); const c = chatActive();
    if (!input || !c) return;
    const text = input.value.trim().slice(0, 2000); if (!text) return;
    input.value = '';
    const me = chatMe(), now = Date.now();
    const last = { text: text.slice(0, 120), sender: me, at: now };
    try {
      if (!CHAT.chats.has(c.id)) {
        await chatCol().doc(c.id).set({ type: 'direct', name: '', members: c.members, createdBy: me, createdAt: now, lastMessage: last, lastAt: now });
        chatSubscribeMsgs(c.id);
      }
      await chatCol().doc(c.id).collection('messages').doc('m' + now + Math.random().toString(36).slice(2, 6)).set({ sender: me, text, ts: now });
      if (CHAT.chats.has(c.id)) await chatCol().doc(c.id).update({ lastMessage: last, lastAt: now });
      markRead(c.id, now);
    } catch (err) {
      input.value = text;
      showToast('Pesan gagal dikirim: ' + (err.message || err));
    }
  }

  async function chatCreateGroup() {
    const name = (document.getElementById('chat-group-name')?.value || '').trim();
    const sel = [...document.querySelectorAll('.chat-pick-cb:checked')].map(x => x.value);
    if (!name) return showToast('Group name is required.');
    if (!sel.length) return showToast('Pick at least one member.');
    const me = chatMe(), now = Date.now(), id = 'g' + now.toString(36) + Math.random().toString(36).slice(2, 6);
    try {
      await chatCol().doc(id).set({ type: 'group', name: name.slice(0, 60), members: [me, ...sel], createdBy: me, createdAt: now, lastMessage: null, lastAt: now });
      CHAT.tab = 'group';
      chatSelect(id);
    } catch (err) { showToast('Gagal membuat grup: ' + (err.message || err)); }
  }

  async function chatDeleteGroup() {
    const c = chatActive(); if (!c || c.type !== 'group') return;
    if (!confirm('Delete this group and all its messages?')) return;
    try {
      const snap = await chatCol().doc(c.id).collection('messages').get();
      const dels = []; snap.forEach(d => dels.push(chatCol().doc(c.id).collection('messages').doc(d.id).delete()));
      await Promise.all(dels);
      await chatCol().doc(c.id).delete();
      CHAT.activeId = null; chatStopMsgs(); chatRenderMain(true); chatRenderList();
    } catch (err) { showToast('Gagal menghapus grup: ' + (err.message || err)); }
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-chat]');
    if (!t || !document.getElementById('chat-overlay')) {
      if (e.target.id === 'chat-overlay') closeChat();
      return;
    }
    e.stopPropagation();
    const a = t.dataset.chat;
    if (a === 'tab') { CHAT.tab = t.dataset.tab; chatRenderList(); }
    else if (a === 'open') chatSelect(t.dataset.id);
    else if (a === 'strip') document.getElementById('chat-strip')?.scrollBy({ left: Number(t.dataset.dir) * 230, behavior: 'smooth' });
    else if (a === 'new') { CHAT.view = 'new'; CHAT.activeId = null; chatStopMsgs(); chatRenderMain(true); chatRenderList(); }
    else if (a === 'dm') chatOpenDm(t.dataset.email);
    else if (a === 'back') { CHAT.view = 'chat'; CHAT.activeId = null; chatStopMsgs(); chatRenderMain(true); chatRenderList(); }
    else if (a === 'send') chatSend();
    else if (a === 'info') { CHAT.info = !CHAT.info; chatRenderInfo(); }
    else if (a === 'emoji-toggle') document.getElementById('chat-emoji')?.classList.toggle('hidden');
    else if (a === 'emoji') { const i = document.getElementById('chat-input'); if (i) { i.value += t.dataset.e; i.focus(); } document.getElementById('chat-emoji')?.classList.add('hidden'); }
    else if (a === 'create-group') chatCreateGroup();
    else if (a === 'delete-group') chatDeleteGroup();
    else if (a === 'close') closeChat();
  }, true);

  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('chat-overlay')) return;
    if (e.key === 'Escape') { closeChat(); return; }
    if (e.key === 'Enter' && e.target.id === 'chat-input') { e.preventDefault(); chatSend(); }
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'chat-search') chatApplySearch(); });
  document.addEventListener('change', (e) => { if (e.target.id === 'chat-ws-select') openChat(e.target.value); });
