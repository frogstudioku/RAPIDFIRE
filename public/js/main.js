/* Titik masuk: menjalankan aplikasi (bootApp). */
'use strict';

  function bootApp() {
    state.isAuthenticated = false;
    syncLandingAuthUI();
    renderHeroShowcase();
    startHeroAnimation();
    switchScreen('screen-landing');

    if (!initFirebase()) return;
    firebaseAuth.onAuthStateChanged(async (user) => {
      authReady = true;
      if (user && !isVerifiedUser(user)) {
        // Unverified email/password account: no data access until verified.
        state.isAuthenticated = false;
        cloudLoadInProgress = false;
        syncLandingAuthUI();
        switchScreen('screen-landing');
        openVerifyEmailModal(user);
      } else if (user) {
        await loadUserState(user);
      } else {
        state.isAuthenticated = false;
        cloudLoadInProgress = false;
        if (cloudSaveTimer) { clearTimeout(cloudSaveTimer); cloudSaveTimer = null; }
        syncLandingAuthUI();
        switchScreen('screen-landing');
      }
    }, (error) => {
      console.error("Firebase auth state listener failed:", error);
      state.isAuthenticated = false;
      syncLandingAuthUI();
      switchScreen('screen-landing');
      showToast("Status login tidak dapat diverifikasi. Muat ulang halaman.");
    });
  }

  bootApp();
