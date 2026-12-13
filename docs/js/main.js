/* Titik masuk: menjalankan aplikasi (bootApp). */
'use strict';

  function bootApp() {
    state.isAuthenticated = false;
    syncLandingAuthUI();
    renderHeroShowcase();
    startHeroAnimation();
    switchScreen('screen-landing');

    if (!initFirebase()) { document.documentElement.classList.remove('session-pending'); routerReady(); return; }
    // Cegah kilatan halaman awal saat refresh: tahan layar sampai status login dipulihkan.
    const endPending = () => document.documentElement.classList.remove('session-pending');
    setTimeout(endPending, 10000);
    firebaseAuth.onAuthStateChanged(async (user) => {
      authReady = true;
      try { user && isVerifiedUser(user) ? localStorage.setItem('firetable.session', '1') : localStorage.removeItem('firetable.session'); } catch {}
      if (user && !isVerifiedUser(user)) {
        // Unverified email/password account: no data access until verified.
        state.isAuthenticated = false;
        cloudLoadInProgress = false;
        syncLandingAuthUI();
        switchScreen('screen-landing');
        openVerifyEmailModal(user);
        routerReady();
        endPending();
      } else if (user) {
        try { await loadUserState(user); } finally { endPending(); }
      } else {
        state.isAuthenticated = false;
        cloudLoadInProgress = false;
        if (cloudSaveTimer) { clearTimeout(cloudSaveTimer); cloudSaveTimer = null; }
        resetSharedState();
        syncLandingAuthUI();
        switchScreen('screen-landing');
        routerReady();
        endPending();
      }
    }, (error) => {
      console.error("Firebase auth state listener failed:", error);
      state.isAuthenticated = false;
      syncLandingAuthUI();
      switchScreen('screen-landing');
      routerReady();
      endPending();
      showToast("Status login tidak dapat diverifikasi. Muat ulang halaman.");
    });
  }

  initI18n();
  bootApp();
