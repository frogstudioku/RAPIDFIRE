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
    try { localStorage.setItem('firetable_pro_state_v5_' + (firebaseAuth?.currentUser?.uid || 'guest'), JSON.stringify(state)); } catch (error) {
      console.warn("Local cache could not be saved:", error);
    }
    if (!firestore || !isVerifiedUser(firebaseAuth?.currentUser) || !state.isAuthenticated || cloudLoadInProgress) return;
    clearTimeout(cloudSaveTimer);
    cloudSaveTimer = setTimeout(async () => {
      const user = firebaseAuth.currentUser;
      if (!user) return;
      try {
        const payload = JSON.parse(JSON.stringify(state));
        payload.isAuthenticated = true;
        payload.user = {
          name: user.displayName || state.user.name || user.email,
          email: user.email,
          initials: (user.displayName || user.email || "U")
            .split(/\s+/).filter(Boolean).map(part => part[0]).join("").slice(0, 2).toUpperCase()
        };
        const serialized = JSON.stringify(payload);
        // Firestore document limit is 1 MiB. Prevent silent truncation / oversized writes.
        if (new Blob([serialized]).size > 900 * 1024) {
          showToast("Data terlalu besar untuk satu dokumen Firestore. Pecah data ke koleksi terpisah sebelum skala produksi.");
          return;
        }
        await firestore.collection("users").doc(user.uid)
          .collection("appData").doc("main")
          .set({ state: payload, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), schemaVersion: 1 }, { merge: true });
      } catch (error) {
        console.error("Firestore save failed:", error);
        showToast("Gagal menyimpan ke cloud: " + (error.message || "periksa koneksi/Rules"));
      }
    }, 650);
  }

  async function loadUserState(user) {
    if (!user || !firebaseAuth?.currentUser || firebaseAuth.currentUser.uid !== user.uid) return;
    cloudLoadInProgress = true;
    try {
      const snap = await firestore.collection("users").doc(user.uid)
        .collection("appData").doc("main").get();
      if (snap.exists && snap.data()?.state) {
        state = snap.data().state;
      } else {
        // New accounts receive an empty workspace, not the built-in demonstration dataset.
        state = createEmptyUserData(user);
      }
      state.isAuthenticated = true;
      const displayName = user.displayName || user.email?.split("@")[0] || "User";
      state.user = {
        name: displayName,
        email: user.email || "",
        initials: displayName.split(/\s+/).filter(Boolean).map(part => part[0]).join("").slice(0, 2).toUpperCase()
      };
      try { localStorage.setItem("firetable_pro_state_v5_" + user.uid, JSON.stringify(state)); } catch {}
    } catch (error) {
      console.error("Firestore load failed:", error);
      showToast("Tidak dapat memuat data cloud: " + (error.message || "periksa Firestore Rules"));
      state.isAuthenticated = false;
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
    enterWorkspace();
  }
