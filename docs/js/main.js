/* Titik masuk: menjalankan aplikasi (bootApp). */
'use strict';

  function bootApp() {
    state.isAuthenticated = false;
    syncLandingAuthUI();
    renderHeroShowcase();
    startHeroAnimation();
    switchScreen('screen-landing');

    if (!initFirebase()) { routerReady(); return; }
    firebaseAuth.onAuthStateChanged(async (user) => {
      authReady = true;
      if (user && !isVerifiedUser(user)) {
        // Unverified email/password account: no data access until verified.
        state.isAuthenticated = false;
        cloudLoadInProgress = false;
        syncLandingAuthUI();
        switchScreen('screen-landing');
        openVerifyEmailModal(user);
        routerReady();
      } else if (user) {
        await loadUserState(user);
      } else {
        state.isAuthenticated = false;
        cloudLoadInProgress = false;
        if (cloudSaveTimer) { clearTimeout(cloudSaveTimer); cloudSaveTimer = null; }
        resetSharedState();
        syncLandingAuthUI();
        switchScreen('screen-landing');
        routerReady();
      }
    }, (error) => {
      console.error("Firebase auth state listener failed:", error);
      state.isAuthenticated = false;
      syncLandingAuthUI();
      switchScreen('screen-landing');
      routerReady();
      showToast("Status login tidak dapat diverifikasi. Muat ulang halaman.");
    });
  }

  initI18n();
  bootApp();
