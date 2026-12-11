/* Konfigurasi Firebase, inisialisasi, penyimpanan dan pemuatan data Firestore. */
'use strict';

  // Firebase Web config for the Firetable production project. Verify authorized domains and Rules before launch.
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyC2yxfs4CtGNcnFSDevnJsb4J5llGOEFv0",
    authDomain: "firetable-production.firebaseapp.com",
    projectId: "firetable-production",
    storageBucket: "firetable-production.firebasestorage.app",
    messagingSenderId: "642133753057",
    appId: "1:642133753057:web:7ac4dbb31764fccc204ba0",
    measurementId: "G-RRVZ5MDQS4"
  };

  let firebaseApp = null;
  let firebaseAuth = null;
  let firestore = null;
  let cloudSaveTimer = null;
  let authReady = false;
  let cloudLoadInProgress = false;

  // Email/password accounts must verify their email before the workspace opens.
  // Accounts from other providers (e.g. Google) are already verified by the provider.
  function isVerifiedUser(user) {
    if (!user) return false;
    if (user.emailVerified) return true;
    return (user.providerData || []).some(p => p && p.providerId !== "password");
  }

  function firebaseConfigured() {
    return FIREBASE_CONFIG.apiKey !== "PASTE_FIREBASE_API_KEY" &&
      FIREBASE_CONFIG.projectId !== "PASTE_PROJECT_ID" &&
      FIREBASE_CONFIG.appId !== "PASTE_FIREBASE_APP_ID";
  }

  function initFirebase() {
    if (!firebaseConfigured()) {
      console.warn("Firebase belum dikonfigurasi. Isi FIREBASE_CONFIG di index.html.");
      return false;
    }
    if (!window.firebase) {
      console.error("Firebase SDK gagal dimuat. Periksa koneksi internet/CDN.");
      return false;
    }
    try {
      firebaseApp = firebase.apps.length ? firebase.app() : firebase.initializeApp(FIREBASE_CONFIG);
      firebaseAuth = firebase.auth();
      firestore = firebase.firestore();
      return true;
    } catch (error) {
      console.error("Firebase initialization error:", error);
      showToast("Firebase gagal diinisialisasi. Periksa konfigurasi.");
      return false;
    }
  }

  function saveState() {
    historyRecord();
    try { localStorage.setItem('firetable_pro_state_v5_' + (firebaseAuth?.currentUser?.uid || 'guest'), JSON.stringify(state)); } catch (error) {
      console.warn("Local cache could not be saved:", error);
    }
    if (!firestore || !isVerifiedUser(firebaseAuth?.currentUser) || !state.isAuthenticated || cloudLoadInProgress) return;
    // Penyimpanan ke cloud (pengaturan pribadi + workspace/base bersama) ada di sharing.js.
    clearTimeout(cloudSaveTimer);
    cloudSaveTimer = setTimeout(() => { flushCloudSync().catch(error => console.error("Cloud sync failed:", error)); }, 650);
  }

  async function loadUserState(user) {
    if (!user || !firebaseAuth?.currentUser || firebaseAuth.currentUser.uid !== user.uid) return;
    cloudLoadInProgress = true;
    try {
      const personalRef = firestore.collection("users").doc(user.uid).collection("appData").doc("main");
      const snap = await personalRef.get();
      const existing = snap.exists ? snap.data() : null;
      // New accounts receive an empty workspace, not the built-in demonstration dataset.
      const personal = existing?.state ? existing.state : createEmptyUserData(user);
      if (existing?.migratedToShared !== true) {
        // Data lama (satu dokumen per pengguna) dipindahkan ke workspace bersama.
        // Jika gagal, error dilempar dan data lama tetap utuh (tidak ada yang dihapus).
        await migrateLegacyToShared(user, personal);
        await personalRef.set(personalPayload(personal, user));
      }
      await loadSharedData(user, personal);
      state = personal;
      state.isAuthenticated = true;
      const displayName = user.displayName || user.email?.split("@")[0] || "User";
      state.user = {
        name: displayName,
        email: user.email || "",
        initials: displayName.split(/\s+/).filter(Boolean).map(part => part[0]).join("").slice(0, 2).toUpperCase(),
        title: personal.user?.title || "",
        team: personal.user?.team || "",
        photo: personal.user?.photo || ""
      };
      try { localStorage.setItem("firetable_pro_state_v5_" + user.uid, JSON.stringify(state)); } catch {}
      rebuildShadow();
      setTimeout(() => { try { publishMyProfile(); } catch {} }, 1500);
      historyReset();
    } catch (error) {
      console.error("Firestore load failed:", error);
      showToast("Tidak dapat memuat data cloud: " + (error.message || "periksa Firestore Rules"));
      state.isAuthenticated = false;
      resetSharedState();
      try { await firebaseAuth?.signOut(); } catch (signOutError) {
        console.error("Could not clear failed session:", signOutError);
      }
      syncLandingAuthUI();
      switchScreen("screen-landing");
      showToast("Data Firestore gagal dimuat. Periksa koneksi dan Firestore Rules, lalu masuk kembali.");
      return;
    } finally {
      cloudLoadInProgress = false;
    }
    if (!firebaseAuth?.currentUser || firebaseAuth.currentUser.uid !== user.uid) return;
    syncLandingAuthUI();
    startSharedListeners();
    routeAfterLogin();
    if ((state.pendingInvites || []).length) openPendingInvitesModal();
  }
