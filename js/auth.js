/* =========================================================
   AIRTECH HVAC: simple password gate
   ---------------------------------------------------------
   IMPORTANT: this keeps casual visitors out, but it is NOT
   real security. Anyone who knows how can read website code.
   Before storing customer data we will move to a real login.

   The password is stored as a SHA-256 "fingerprint", not as
   plain text. To change the password, ask Claude for a new
   fingerprint, or generate one at a SHA-256 tool and paste it below.
   ========================================================= */
(function () {
  "use strict";

  var PASSWORD_HASH = "19b3b12d89ed221bc4abbb644bdaec0296cd8d3dfd712196824ad91616fb6ef3";
  var SESSION_KEY = "airtech_auth";
  var HOURS_LOGGED_IN = 12; // stay logged in for a work day

  /* ---------- Login memory (remembered on this device for HOURS_LOGGED_IN) ---------- */
  function isLoggedIn() {
    try {
      var until = Number(localStorage.getItem(SESSION_KEY));
      return until > Date.now();
    } catch (e) { return false; }
  }
  function setLoggedIn() {
    try { localStorage.setItem(SESSION_KEY, String(Date.now() + HOURS_LOGGED_IN * 3600 * 1000)); } catch (e) {}
  }
  function logOut() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  }

  /* ---------- SHA-256 (works everywhere, even opened from a file) ---------- */
  function sha256(str) {
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var bytes = unescape(encodeURIComponent(str)).split("").map(function (c) { return c.charCodeAt(0); });
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (var s = 56; s >= 0; s -= 8) bytes.push(s >= 32 ? 0 : (bitLen >>> s) & 0xff);
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var off = 0; off < bytes.length; off += 64) {
      var W = new Array(64);
      for (var i = 0; i < 16; i++) {
        W[i] = (bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3];
      }
      for (i = 16; i < 64; i++) {
        var s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
        var s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[i] + W[i]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (x) { return ("00000000" + (x >>> 0).toString(16)).slice(-8); }).join("");
  }

  /* ---------- Protected pages: send visitors back if not logged in ---------- */
  var root = document.documentElement;
  if (root.hasAttribute("data-protected")) {
    if (!isLoggedIn()) {
      var home = root.getAttribute("data-home") || "index.html";
      window.location.replace(home + "#login");
      return;
    }
  }

  /* ---------- Page setup ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    // Log out buttons
    var outBtns = document.querySelectorAll("[data-logout]");
    for (var i = 0; i < outBtns.length; i++) {
      outBtns[i].addEventListener("click", function (ev) {
        ev.preventDefault();
        logOut();
        window.location.href = this.getAttribute("href") || "index.html";
      });
    }

    // Login window (welcome page only)
    var modal = document.getElementById("login-modal");
    var enter = document.getElementById("enter-btn");
    if (!modal || !enter) return;

    var form = document.getElementById("login-form");
    var input = document.getElementById("login-password");
    var error = document.getElementById("login-error");
    var card = modal.querySelector(".login-card");
    var toggle = document.getElementById("toggle-password");
    var lastFocus = null;
    var NEXT = enter.getAttribute("data-next") || "checklists.html";

    function open() {
      if (isLoggedIn()) { window.location.href = NEXT; return; }
      lastFocus = document.activeElement;
      modal.hidden = false;
      requestAnimationFrame(function () { modal.classList.add("is-open"); });
      error.textContent = "";
      input.value = "";
      setTimeout(function () { input.focus(); }, 60);
    }
    function close() {
      modal.classList.remove("is-open");
      setTimeout(function () { modal.hidden = true; }, 250);
      if (lastFocus) lastFocus.focus();
    }

    enter.addEventListener("click", open);
    // Any other sign-in link on the page (for example the top bar) opens the same window
    var extra = document.querySelectorAll("[data-login]");
    for (var k = 0; k < extra.length; k++) {
      extra[k].addEventListener("click", function (ev) { ev.preventDefault(); open(); });
    }
    modal.addEventListener("click", function (ev) {
      if (ev.target === modal || ev.target.hasAttribute("data-close")) close();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !modal.hidden) close();
    });

    toggle.addEventListener("click", function () {
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      toggle.setAttribute("aria-pressed", show ? "true" : "false");
      toggle.textContent = show ? "Hide" : "Show";
      input.focus();
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (sha256(input.value) === PASSWORD_HASH) {
        setLoggedIn();
        card.classList.add("is-success");
        setTimeout(function () { window.location.href = NEXT; }, 350);
      } else {
        error.textContent = "Incorrect password. Please try again.";
        card.classList.remove("shake");
        void card.offsetWidth; // restart the shake animation
        card.classList.add("shake");
        input.select();
      }
    });

    // Sent back here from a protected page: open the login right away
    if (window.location.hash === "#login") open();
  });
})();
