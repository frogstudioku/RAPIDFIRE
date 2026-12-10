/* Login, daftar, verifikasi email, dan reset password. */
'use strict';

  async function handleFirebaseAuth(mode) {
    if (!firebaseAuth) {
      showToast("Firebase belum dikonfigurasi. Isi FIREBASE_CONFIG terlebih dahulu.");
      return;
    }
    const name = (document.getElementById("auth-name-input")?.value || "").trim();
    const email = (document.getElementById("auth-email-input")?.value || "").trim().toLowerCase();
    const password = document.getElementById("auth-password-input")?.value || "";
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast("Masukkan email yang valid.");
      return;
    }
    if (mode === "signup" && password.length < 8) {
      showToast("Password minimal 8 karakter.");
      return;
    }
    if (password.length < 6) {
      showToast("Password salah.");
      return;
    }
    if (mode === "signup" && password !== (document.getElementById("auth-confirm-input")?.value || "")) {
      showToast("Passwords do not match.");
      return;
    }
    const submit = document.querySelector('[data-action="confirm-auth"]');
    const submitLabel = submit ? submit.textContent : "";
    if (submit) { submit.disabled = true; submit.textContent = tr("Processing..."); }
    try {
      let credential;
      if (mode === "signup") {
        if (name.length < 2) throw new Error("Nama minimal 2 karakter.");
        credential = await firebaseAuth.createUserWithEmailAndPassword(email, password);
        await credential.user.updateProfile({ displayName: name });
        try { await credential.user.sendEmailVerification(); } catch (verifyError) {
          console.warn("Verification email could not be sent:", verifyError);
        }
      } else {
        credential = await firebaseAuth.signInWithEmailAndPassword(email, password);
      }
      closeModal();
      // onAuthStateChanged is the single source of truth for loading user data.
      // Unverified accounts get the verify prompt (re-opened here so closeModal() above cannot hide it).
      if (!isVerifiedUser(credential.user)) openVerifyEmailModal(credential.user);
      if (mode === "signup") showToast("Akun dibuat. Cek email Anda untuk verifikasi.");
      else if (isVerifiedUser(credential.user)) showToast("Berhasil masuk.");
    } catch (error) {
      console.error("Authentication error:", error);
      showToast(authErrorMessage(error));
      if (submit) { submit.disabled = false; submit.textContent = submitLabel; }
    }
  }

  function authErrorMessage(error) {
    const messages = {
      "auth/email-already-in-use": "Email sudah terdaftar.",
      "auth/invalid-email": "Format email tidak valid.",
      "auth/weak-password": "Password terlalu lemah (minimal 8 karakter).",
      "auth/user-not-found": "Akun tidak ditemukan.",
      "auth/wrong-password": "Password salah.",
      "auth/invalid-credential": "Email atau password salah.",
      "auth/too-many-requests": "Terlalu banyak percobaan. Coba lagi nanti.",
      "auth/missing-email": "Masukkan email terlebih dahulu.",
      "auth/user-disabled": "Akun ini dinonaktifkan.",
      "auth/network-request-failed": "Koneksi internet bermasalah."
    };
    return messages[error.code] || error.message || "Autentikasi gagal.";
  }

  // ---- Password reset -------------------------------------------------
  async function handleForgotPassword() {
    if (!firebaseAuth) { showToast("Firebase belum dikonfigurasi."); return; }
    const email = (document.getElementById("auth-email-input")?.value || "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast("Masukkan email yang valid di kolom Email, lalu klik Lupa password.");
      document.getElementById("auth-email-input")?.focus();
      return;
    }
    try {
      await firebaseAuth.sendPasswordResetEmail(email);
    } catch (error) {
      // Do not reveal whether an account exists; only surface actionable errors.
      if (error.code === "auth/too-many-requests" || error.code === "auth/network-request-failed" || error.code === "auth/invalid-email") {
        showToast(authErrorMessage(error));
        return;
      }
      console.warn("Password reset request:", error);
    }
    showToast("Jika email terdaftar, tautan reset password telah dikirim. Cek juga folder spam.");
  }

  // ---- Email verification ----------------------------------------------
  let verifyResendCooldownUntil = 0;

  function openVerifyEmailModal(user) {
    openModal(`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-base font-bold">Verifikasi email Anda</h3>
          <button type="button" data-action="verify-signout" class="text-slate-400 cursor-pointer" aria-label="Tutup">✕</button>
        </div>
        <p class="text-sm text-slate-600">Kami mengirim tautan verifikasi ke <strong>${esc(user.email || '')}</strong>. Klik tautan itu, lalu tekan tombol di bawah. Cek juga folder spam.</p>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
          <button type="button" data-action="verify-resend" class="text-xs font-semibold text-[#166ee1] underline underline-offset-2 cursor-pointer">Kirim ulang email</button>
          <div class="flex items-center gap-2">
            <button type="button" data-action="verify-signout" class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer">Keluar</button>
            <button type="button" data-action="verify-check" class="px-4 py-2 rounded-xl bg-[#166ee1] text-white text-xs font-semibold cursor-pointer">Saya sudah verifikasi</button>
          </div>
        </div>
      </div>
    `);
  }

  async function resendVerificationEmail() {
    const user = firebaseAuth?.currentUser;
    if (!user) return;
    const wait = verifyResendCooldownUntil - Date.now();
    if (wait > 0) { showToast("Tunggu " + Math.ceil(wait / 1000) + " detik sebelum kirim ulang."); return; }
    try {
      await user.sendEmailVerification();
      verifyResendCooldownUntil = Date.now() + 60000;
      showToast("Email verifikasi dikirim ulang.");
    } catch (error) {
      showToast(authErrorMessage(error));
    }
  }

  async function checkEmailVerified() {
    const user = firebaseAuth?.currentUser;
    if (!user) return;
    try {
      await user.reload();
      const fresh = firebaseAuth.currentUser;
      if (fresh && isVerifiedUser(fresh)) {
        await fresh.getIdToken(true); // refresh token so email_verified claim is current
        closeModal();
        showToast("Email terverifikasi.");
        await loadUserState(fresh);
      } else {
        showToast("Email belum terverifikasi. Klik tautan di email Anda terlebih dahulu.");
      }
    } catch (error) {
      showToast(authErrorMessage(error));
    }
  }

  async function signOutUnverified() {
    try { await firebaseAuth?.signOut(); } catch (error) { console.error("Sign-out failed:", error); }
    closeModal();
  }
