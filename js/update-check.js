// LOCAL DEVELOPMENT UPDATE GUARD
if (!["localhost", "127.0.0.1"].includes(window.location.hostname)) {
/* =========================================================
   AIRTECH HVAC: update check
   ---------------------------------------------------------
   The phone's home-screen app keeps showing the page it already
   has. This checks version.json on the website when a page opens,
   when the app comes back to the front, and every 10 minutes.
   If the website has a newer version, it shows
   "New version available" with an Update now button, which
   downloads fresh files and reloads the page.

   EVERY RELEASE: raise APP_VERSION below AND "version" in
   version.json to the same number, and put a short note in
   version.json. (Both say 61 for v61.)
   ========================================================= */
(function () {
  "use strict";
  var APP_VERSION = 71;
  var KEY_SEEN = "airtech_ver_seen", KEY_LATER = "airtech_ver_later";
  var me = (document.currentScript && document.currentScript.src) || "";
  var base = me ? me.replace(/js\/update-check\.js(\?.*)?$/, "") : "";
  var busy = false, last = 0, shown = false;

  function css() {
    if (document.getElementById("upd-css")) return;
    var s = document.createElement("style"); s.id = "upd-css";
    s.textContent =
      ".upd-bar{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:99999;display:flex;flex-wrap:wrap;align-items:center;gap:10px;" +
      "background:#0B2A4A;color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:12px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.35);" +
      "font:15px/1.35 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;max-width:640px;margin:0 auto}" +
      ".upd-bar .t{flex:1 1 220px}.upd-bar b{font-weight:700}" +
      ".upd-bar button{font:600 15px system-ui,-apple-system,sans-serif;min-height:44px;padding:0 16px;border-radius:8px;cursor:pointer}" +
      ".upd-go{background:#39ff14;color:#0B2A4A;border:0}.upd-no{background:transparent;color:#cfe0f2;border:1px solid rgba(255,255,255,.35)}" +
      ".upd-ver{font-size:12px;opacity:.7;margin-left:6px;white-space:nowrap}@media print{.upd-bar{display:none!important}}";
    document.head.appendChild(s);
  }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // keep the bar at the bottom of what is actually on screen (some pages are wider than a phone screen)
  var cur = null, safe = 0;
  function place() {
    var d = cur, vv = window.visualViewport; if (!d || !d.parentNode || !vv) return;
    var w = Math.min(vv.width - 24, 640);
    d.style.left = (vv.offsetLeft + (vv.width - w) / 2) + "px"; d.style.right = "auto"; d.style.width = w + "px"; d.style.margin = "0";
    d.style.top = (vv.offsetTop + vv.height - d.offsetHeight - 12 - safe) + "px"; d.style.bottom = "auto";
  }
  function bar(html, buttons) {
    css(); var old = document.getElementById("upd-bar"); if (old) old.remove();
    var d = document.createElement("div"); d.id = "upd-bar"; d.className = "upd-bar"; d.setAttribute("role", "status");
    d.innerHTML = '<div class="t">' + html + "</div>" + buttons; document.body.appendChild(d);
    try { var pr = document.createElement("div"); pr.style.cssText = "position:fixed;visibility:hidden;padding-bottom:env(safe-area-inset-bottom)"; document.body.appendChild(pr); safe = parseFloat(getComputedStyle(pr).paddingBottom) || 0; pr.remove(); } catch (e) {}
    cur = d; place(); requestAnimationFrame(place); return d;
  }
  if (window.visualViewport) { visualViewport.addEventListener("resize", place); visualViewport.addEventListener("scroll", place); }
  window.addEventListener("resize", place); window.addEventListener("scroll", place, { passive: true });
  // download this page's scripts and styles again (skipping old copies), then reload the page itself fresh
  function refresh(v) {
    var urls = [location.href.split("#")[0]];
    document.querySelectorAll("script[src],link[rel=stylesheet][href],link[rel=manifest][href]").forEach(function (e) { urls.push(e.src || e.href); });
    var done = false, go = function () {
      if (done) return; done = true;
      var u = new URL(location.href); u.searchParams.set("v", v); location.replace(u.toString());
    };
    Promise.all(urls.map(function (u) { return fetch(u, { cache: "reload", credentials: "same-origin" }).catch(function () {}); })).then(go, go);
    setTimeout(go, 5000);
  }
  function offer(info) {
    if (shown) return; shown = true;
    var d = bar("<b>New version available</b> (v" + esc(info.version) + ")" + (info.notes ? ": " + esc(info.notes) : "") + ".",
      '<button type="button" class="upd-go">Update now</button><button type="button" class="upd-no">Later</button>');
    d.querySelector(".upd-go").onclick = function () { this.textContent = "Updating…"; this.disabled = true; refresh(info.version); };
    d.querySelector(".upd-no").onclick = function () { d.remove(); shown = false; try { sessionStorage.setItem(KEY_LATER, String(info.version)); } catch (e) {} };
  }
  function check(force) {
    if (busy || !base || location.protocol === "file:") return;   // opened as a file on a computer: nothing to check
    var now = Date.now(); if (!force && now - last < 60000) return;
    busy = true; last = now;
    fetch(base + "version.json?t=" + now, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (info) {
        busy = false; if (!info || !info.version) return;
        var v = Number(info.version);
        if (v > APP_VERSION) {
          var later = null; try { later = sessionStorage.getItem(KEY_LATER); } catch (e) {}
          if (String(v) !== later) offer(info);
        } else if (v === APP_VERSION) {
          var seen = 0; try { seen = Number(localStorage.getItem(KEY_SEEN)) || 0; } catch (e) {}
          if (seen && seen < APP_VERSION) {
            var d = bar("<b>Updated to v" + APP_VERSION + "</b>" + (info.notes ? ": " + esc(info.notes) : ""), '<button type="button" class="upd-no">OK</button>');
            d.querySelector(".upd-no").onclick = function () { d.remove(); };
            setTimeout(function () { if (d.parentNode) d.remove(); }, 8000);
          }
          try { localStorage.setItem(KEY_SEEN, String(APP_VERSION)); } catch (e) {}
        }
      })
      .catch(function () { busy = false; });   // offline: try again later
  }
  function label() {   // small "v61" in the page footer, so you can see which version a phone is running
    var f = document.querySelector("footer"); if (!f || f.querySelector(".upd-ver")) return;
    css(); var s = document.createElement("span"); s.className = "upd-ver"; s.textContent = "v" + APP_VERSION; f.appendChild(s);
  }
  function start() { label(); setTimeout(function () { check(true); }, 1500); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") check(false); });
  window.addEventListener("focus", function () { check(false); });
  window.addEventListener("pageshow", function (e) { if (e.persisted) check(true); });
  setInterval(function () { if (document.visibilityState === "visible") check(false); }, 10 * 60 * 1000);
  window.AIRTECH_VERSION = APP_VERSION;
})();

}
