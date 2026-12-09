/* Landing page showcase dan navigasi layar. */
'use strict';

  // =======================================================================
  // 8. LANDING SHOWCASE & SCREEN NAVIGATION
  // =======================================================================
  function switchScreen(screenId) {
    document.querySelectorAll('.mega-menu-panel, .dropdown-panel').forEach(el => el.classList.add('hidden'));
    ['screen-landing', 'screen-footer-page', 'screen-home', 'screen-base'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', id !== screenId);
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
    syncRoute();
  }

  function syncLandingAuthUI() {
    state.isAuthenticated = Boolean(firebaseAuth?.currentUser && state.isAuthenticated);
    const signBtn = document.getElementById('landing-signin-btn');
    const ctaBtn = document.getElementById('landing-cta-btn');
    if (!signBtn || !ctaBtn) return;
    if (state.isAuthenticated) {
      signBtn.textContent = 'Open Dashboard';
      signBtn.dataset.action = 'enter-workspace';
      ctaBtn.textContent = 'Go to Workspace →';
    } else {
      signBtn.textContent = 'Sign in';
      signBtn.dataset.action = 'open-auth-modal';
      signBtn.dataset.mode = 'signin';
      ctaBtn.textContent = 'Get started for free';
      ctaBtn.dataset.action = 'open-auth-modal';
      ctaBtn.dataset.mode = 'signup';
    }
  }

  function renderHeroShowcase() {
    const body = document.getElementById('hero-showcase-body');
    if (!body) return;

    document.querySelectorAll('.hero-tab-btn').forEach(btn => {
      const active = btn.dataset.tab === heroTab;
      btn.className = active
        ? 'hero-tab-btn px-3 py-1.5 rounded-lg bg-white text-[#166ee1] shadow-sm transition cursor-pointer'
        : 'hero-tab-btn px-3 py-1.5 rounded-lg text-white/90 hover:text-white transition cursor-pointer';
    });

    if (heroTab === 'grid') {
      body.innerHTML = `
        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div class="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Tasks &amp; Deliverables · Connected Grid</span>
            <span class="text-emerald-600 font-mono">Total: Rp 30.500.000</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-slate-50/70 text-slate-500 border-b border-slate-200">
                <tr>
                  <th class="py-2.5 px-4">Deliverable</th>
                  <th class="py-2.5 px-4">Status</th>
                  <th class="py-2.5 px-4">Assignee</th>
                  <th class="py-2.5 px-4">Due Date</th>
                  <th class="py-2.5 px-4 text-right">Budget</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr>
                  <td class="py-3 px-4 font-semibold text-slate-900">Ari Fitriansyah — Kickoff &amp; Scope Alignment</td>
                  <td class="py-3 px-4"><span class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">● In progress</span></td>
                  <td class="py-3 px-4">Ari Fitriansyah</td>
                  <td class="py-3 px-4 text-slate-500">2026-12-12</td>
                  <td class="py-3 px-4 text-right font-mono font-semibold">Rp 12.000.000</td>
                </tr>
                <tr>
                  <td class="py-3 px-4 font-semibold text-slate-900">Active Campaigns — Core Execution &amp; Review</td>
                  <td class="py-3 px-4"><span class="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-800 font-semibold">● To do</span></td>
                  <td class="py-3 px-4">Nadia Kusuma</td>
                  <td class="py-3 px-4 text-slate-500">2026-12-19</td>
                  <td class="py-3 px-4 text-right font-mono font-semibold">Rp 18.500.000</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (heroTab === 'kanban') {
      body.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div class="bg-white p-3.5 rounded-xl border border-slate-200">
            <div class="font-bold text-slate-700 mb-2.5">To do (1)</div>
            <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 font-semibold">Active Campaigns — Core Execution &amp; Review</div>
          </div>
          <div class="bg-white p-3.5 rounded-xl border border-blue-200">
            <div class="font-bold text-amber-700 mb-2.5">In progress (1)</div>
            <div class="p-3 rounded-lg bg-amber-50/70 border border-amber-200 font-semibold">Ari Fitriansyah — Kickoff &amp; Scope Alignment</div>
          </div>
          <div class="bg-white p-3.5 rounded-xl border border-slate-200">
            <div class="font-bold text-emerald-700 mb-2.5">Done (1)</div>
            <div class="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 font-semibold">Q4 Budget &amp; Vendor Sign-off</div>
          </div>
        </div>
      `;
    } else if (heroTab === 'interface') {
      body.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="bg-white p-4 rounded-xl border border-slate-200">
            <div class="text-xs text-slate-500">Total Q4 Budget</div>
            <div class="text-2xl font-extrabold text-slate-950 mt-1">Rp 30.500.000</div>
          </div>
          <div class="bg-white p-4 rounded-xl border border-slate-200">
            <div class="text-xs text-slate-500">Completion Velocity</div>
            <div class="text-2xl font-extrabold text-emerald-600 mt-1">68% On Track</div>
          </div>
          <div class="bg-white p-4 rounded-xl border border-slate-200">
            <div class="text-xs text-slate-500">Active Workspaces</div>
            <div class="text-2xl font-extrabold text-[#166ee1] mt-1">2 Connected</div>
          </div>
        </div>
      `;
    } else {
      body.innerHTML = `
        <div class="bg-white p-5 rounded-xl border border-blue-200 space-y-2 text-xs">
          <div class="font-bold text-[#166ee1]">✨ Core AI Launch Summary</div>
          <p class="text-slate-700 leading-relaxed">Seluruh deliverable Q4 berada dalam jalur aman. <strong>Kickoff &amp; Scope Alignment</strong> dipimpin oleh Ari Fitriansyah dengan alokasi <strong>Rp 12.000.000</strong> siap masuk tahap persetujuan akhir.</p>
        </div>
      `;
    }
  }

  function startHeroAnimation() {
    const order = ['grid', 'kanban', 'interface', 'omni'];
    const positions = ['translate(40px, 12px)', 'translate(115px, 12px)', 'translate(190px, 12px)', 'translate(265px, 12px)'];
    let idx = 0;
    if (heroInterval) clearInterval(heroInterval);
    heroInterval = setInterval(() => {
      idx = (idx + 1) % order.length;
      heroTab = order[idx];
      const cursor = document.getElementById('hero-sim-cursor');
      if (cursor) cursor.style.transform = positions[idx];
      renderHeroShowcase();
    }, 3400);
  }

  function openFooterSubpage(slug) {
    const page = FOOTER_PAGES[slug] || FOOTER_PAGES['firetable-platform'];
    currentFooterSlug = slug;
    document.getElementById('subpage-category-badge').textContent = page.cat;
    document.getElementById('subpage-eyebrow').textContent = page.eyebrow;
    document.getElementById('subpage-title').textContent = page.title;
    document.getElementById('subpage-lead').textContent = page.lead;
    document.getElementById('subpage-primary-cta').textContent = page.ctaText;

    document.getElementById('subpage-cards').innerHTML = page.highlights.map(h => `
      <div class="p-6 rounded-2xl border border-slate-200 bg-slate-50/70">
        <h3 class="font-bold text-slate-950 text-base mb-2">${esc(h.title)}</h3>
        <p class="text-sm text-slate-600 leading-relaxed">${esc(h.desc)}</p>
      </div>
    `).join('');

    document.getElementById('subpage-quick-pills').innerHTML = Object.keys(FOOTER_PAGES).map(key => `
      <button type="button" data-action="open-footer-page" data-slug="${key}" class="px-3 py-1.5 rounded-full text-xs font-medium border ${key === slug ? 'bg-[#166ee1] text-white border-[#166ee1]' : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'} cursor-pointer">
        ${esc(FOOTER_PAGES[key].eyebrow.replace(/^.*·\s*/, ''))}
      </button>
    `).join('');

    switchScreen('screen-footer-page');
  }

  function runSubpageCta() {
    const page = FOOTER_PAGES[currentFooterSlug] || FOOTER_PAGES['firetable-platform'];
    if (page.action !== 'home' && !isVerifiedUser(firebaseAuth?.currentUser)) {
      openAuthModal('signin');
      return;
    }
    state.isAuthenticated = isVerifiedUser(firebaseAuth?.currentUser);
    saveState();
    syncLandingAuthUI();

    if (page.action === 'home') switchScreen('screen-landing');
    else if (page.action === 'analytics') openAnalyticsScreen();
    else if (page.action === 'create-base') { enterWorkspace(); openCreateBaseModal(); }
    else if (page.action === 'templates') { state.homeFilter = 'templates'; enterWorkspace(); }
    else if (page.action === 'base-ecommerce' || page.action === 'base-omni') {
      openBase('base-ecommerce');
      if (page.action === 'base-omni') {
        document.getElementById('omni-ai-drawer').classList.remove('hidden');
        applyBaseTheme();
      }
    } else if (page.action === 'base-q4') openBase('base-q4');
    else enterWorkspace();
  }
