(function () {
  "use strict";

  var client = window.airtechSupabase;
  var root = document.documentElement;
  var protectedPage = root.hasAttribute("data-protected");

  async function isLoggedIn() {
    if (!client) return false;

    try {
      var sessionResult = await client.auth.getSession();

      if (sessionResult.error || !sessionResult.data.session) {
        console.warn("AirTech: No valid session available.");
        return false;
      }

      var result = await client.rpc("get_my_profile");
      console.info("AirTech authentication check", {
        page: window.location.pathname,
        error: result.error ? result.error.message : null,
        profileFound: Array.isArray(result.data)
          ? result.data.length > 0 : !!result.data
      });
      var profile = Array.isArray(result.data)
        ? result.data[0] : result.data;

      return !result.error &&
        !!profile &&
        profile.is_active === true &&
        ["admin", "employee"].includes(profile.user_role);
    } catch (e) {
      return false;
    }
  }

  async function logOut() {
    if (!client) throw new Error("Authentication unavailable");
    var result = await client.auth.signOut();
    if (result.error) throw result.error;
  }

  if (protectedPage) {
    root.style.visibility = "hidden";

    // Shared authentication readiness promise
    window.AirtechAuthReady = isLoggedIn();

    window.AirtechAuthReady.then(function (allowed) {
      if (!allowed) {
        var home = root.getAttribute("data-home") || "index.html";
        window.location.replace(home + "#login");
      } else {
        root.style.visibility = "";
      }
    });
  }

  /* ---------- Page setup ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    // Log out buttons
    var outBtns = document.querySelectorAll("[data-logout]");
    for (var i = 0; i < outBtns.length; i++) {
      outBtns[i].addEventListener("click", async function (ev) {
        ev.preventDefault();
        try {
          await logOut();
        } catch (e) {
          alert("Sign-out failed. Please try again.");
          return;
        }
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

    async function open() {
      if (window.location.hash !== "#login" && await isLoggedIn()) {
        window.location.href = NEXT;
        return;
      }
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

    form.addEventListener("submit", async function (ev) {
      ev.preventDefault();

      var email = document.getElementById("login-email");
      var button = form.querySelector('[type="submit"]');

      if (!client || !email || !email.value.trim() || !input.value) {
        error.textContent = "Enter your email and password.";
        return;
      }

      button.disabled = true;
      error.textContent = "Authenticating...";

      try {
        var result = await client.auth.signInWithPassword({
          email: email.value.trim(),
          password: input.value
        });

        input.value = "";

        if (result.error) {
          error.textContent = "Login failed. Check your credentials.";
          return;
        }

        if (!(await isLoggedIn())) {
          await logOut();
          error.textContent = "Access denied. Authorized personnel only.";
          return;
        }

        error.textContent = "";
        card.classList.add("is-success");

        setTimeout(function () {
          window.location.href = NEXT;
        }, 350);

      } catch (e) {
        error.textContent = "Authentication unavailable. Try again.";
      } finally {
        input.value = "";
        button.disabled = false;
      }
    });

    // Sent back here from a protected page: open the login right away
    if (window.location.hash === "#login") open();
  });
})();


 // PROTECTED PAGE HISTORY GUARD
 if (document.documentElement.hasAttribute("data-protected")) {

   window.addEventListener("pagehide", function () {
     document.documentElement.style.visibility = "hidden";
   });

   window.addEventListener("pageshow", function (event) {
     if (event.persisted) {
       document.documentElement.style.visibility = "hidden";
       window.location.reload();
     }
   });

 }
