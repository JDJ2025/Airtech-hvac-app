/* =========================================================
   AIRTECH HVAC: checklist engine
   ---------------------------------------------------------
   Builds the form from window.CHECKLIST (see js/forms/*.js):
   - Done / Issue / N/A buttons on every item (+ note on Issue)
   - Fill-in boxes for every blank on the paper form
   - Progress bar, automatic draft saving on this device
   - Signature pads, summary of issues, Save as PDF (print)
   ========================================================= */
(function () {
  "use strict";

  var C = window.CHECKLIST;
  var root = document.getElementById("checklist-root");
  if (!C || !root) return;

  var KEY = "airtech_draft_" + C.id;
  var state = load() || { fields: {}, status: {}, notes: {}, sigs: {} };

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; }
  }
  var saveTimer;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
        flashSaved();
      } catch (e) {}
    }, 300);
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  // Turn "Measure line voltage: {volts|V}" into text with input boxes
  var FIELD = /\{([a-z0-9_]+)(?:\|([^|}]*))?(?:\|([^}]*))?\}/g;
  function renderText(text) {
    return text.split("\n").map(function (line) {
      var out = "", last = 0, m;
      FIELD.lastIndex = 0;
      while ((m = FIELD.exec(line))) {
        var before = line.slice(last, m.index), id = m[1], unit = m[2] || "", wide = m[3] === "wide";
        // keep the short label just before a box (e.g. "Liquid:") on the same line as the box
        var lab = wide ? null : before.match(/(\S{1,14}(?:\u00a0\S{1,14})?:?\s?)$/);
        var labText = lab ? lab[1] : "";
        out += esc(before.slice(0, before.length - labText.length));
        var val = state.fields[id] || "";
        out += (wide ? "" : '<span class="cl-pair">' + esc(labText)) +
          '<span class="cl-field' + (wide ? " wide" : "") + '">' +
          '<input type="text" data-field="' + id + '" value="' + esc(val) + '"' +
          (wide ? "" : ' inputmode="decimal"') +
          ' aria-label="' + esc(unit || id.replace(/_/g, " ")) + '">' +
          (unit ? '<span class="cl-unit">' + esc(unit) + "</span>" : "") + "</span>" + (wide ? "" : "</span>");
        last = FIELD.lastIndex;
      }
      return out + esc(line.slice(last));
    }).join('<br class="cl-br">');
  }

  /* ---------- build the page ---------- */
  var totalItems = 0;
  var html = "";

  // Print-only header (shows on the PDF)
  html += '<div class="print-head"><img src="../assets/logo.svg" alt=""><div><strong>AIRTECH HVAC</strong><span>' +
    esc(C.title) + " — " + esc(C.subtitle.split("•")[0]) + "</span></div></div>";

  // Sticky progress bar
  html += '<div class="cl-progress" role="status" aria-live="polite">' +
    '<div class="cl-progress-bar"><span id="cl-bar"></span></div>' +
    '<div class="cl-progress-text"><span id="cl-count"></span><span id="cl-saved" class="cl-saved">Saved</span></div></div>';

  if (C.subtitle) html += '<p class="cl-subtitle">' + esc(C.subtitle) + "</p>";

  // Job information
  html += '<section class="cl-card cl-job"><h2 class="cl-h">Job Information</h2><div class="cl-grid">';
  C.header.forEach(function (f) {
    var v = state.fields[f.id];
    if ((v === undefined || v === "") && f.today) v = state.fields[f.id] = today();
    v = v || "";
    var input;
    if (f.type === "select") {
      input = '<select data-field="' + f.id + '" id="f-' + f.id + '">' + f.options.map(function (o) {
        return '<option value="' + esc(o) + '"' + (o === v ? " selected" : "") + ">" + (o ? esc(o) : "Select…") + "</option>";
      }).join("") + "</select>";
    } else {
      input = '<input id="f-' + f.id + '" data-field="' + f.id + '" type="' + (f.type || "text") + '" value="' + esc(v) + '">';
    }
    html += '<label class="cl-lbl' + (f.wide ? " wide" : "") + '"><span>' + esc(f.label) + "</span>" + input + "</label>";
  });
  html += "</div></section>";

  // Safety banner
  if (C.safety) html += '<div class="cl-safety"><strong>⚠ SAFETY:</strong> ' + esc(C.safety) + "</div>";

  // Sections
  C.sections.forEach(function (sec, si) {
    html += '<section class="cl-card cl-section' + (sec.critical ? " critical" : "") + '">' +
      '<h2 class="cl-h"><span class="cl-num">' + (si + 1) + "</span>" + esc(sec.title) + "</h2><ol class=\"cl-items\">";
    sec.items.forEach(function (text, ii) {
      var key = "s" + si + "i" + ii;
      var st = state.status[key] || "";
      totalItems++;
      html += '<li class="cl-item' + (st ? " is-" + st : "") + '" data-key="' + key + '">' +
        '<div class="cl-text">' + renderText(text) + "</div>" +
        '<div class="cl-status" role="radiogroup" aria-label="Result">' +
        btn(key, "ok", "✓ Done", st) + btn(key, "issue", "⚠ Issue", st) + btn(key, "na", "N/A", st) +
        "</div>" +
        '<textarea class="cl-note" data-note="' + key + '" placeholder="Describe the issue…"' +
        (st === "issue" ? "" : " hidden") + ">" + esc(state.notes[key] || "") + "</textarea></li>";
    });
    html += "</ol>";
    if (sec.note) html += '<p class="cl-section-note">' + esc(sec.note) + "</p>";
    html += "</section>";
  });

  function btn(key, val, label, cur) {
    return '<button type="button" class="cl-btn cl-btn-' + val + '" data-key="' + key + '" data-val="' + val +
      '" role="radio" aria-checked="' + (cur === val) + '">' + label + "</button>";
  }

  // Issues summary (filled in live)
  html += '<section class="cl-card cl-issues" id="cl-issues" hidden><h2 class="cl-h">Items Needing Attention</h2><ul id="cl-issue-list"></ul></section>';

  // Notes
  html += '<section class="cl-card"><h2 class="cl-h">Notes / Recommendations / Parts Needed</h2>' +
    '<textarea class="cl-notes" data-field="notes" rows="5" placeholder="Notes, recommendations, parts needed…">' +
    esc(state.fields.notes || "") + "</textarea></section>";

  // Sign-off
  html += '<section class="cl-card cl-signoff"><h2 class="cl-h">Sign-Off</h2><div class="cl-sig-grid">' +
    sigBox("sig_tech", "Technician Signature") + sigBox("sig_customer", "Customer Signature (optional)") +
    '</div><div class="cl-grid cl-dates">' +
    '<label class="cl-lbl"><span>Date Completed</span><input type="date" data-field="date_completed" value="' + esc(state.fields.date_completed || "") + '"></label>' +
    '<label class="cl-lbl"><span>Next Service Due</span><input type="date" data-field="next_service" value="' + esc(state.fields.next_service || "") + '"></label>' +
    "</div></section>";

  function sigBox(id, label) {
    return '<div class="cl-sig"><div class="cl-sig-top"><span>' + label + '</span><button type="button" class="cl-sig-clear" data-sig="' + id + '">Clear</button></div>' +
      '<canvas data-sig="' + id + '" aria-label="' + label + ' pad"></canvas><div class="cl-sig-hint">Sign with your finger or mouse</div></div>';
  }

  // Actions + footer
  html += '<div class="cl-actions">' +
    '<button type="button" class="cl-action primary" id="cl-pdf">Save as PDF / Print</button>' +
    '<button type="button" class="cl-action danger" id="cl-clear">Clear Form</button></div>';
  if (C.guide) html += '<p class="cl-guide">' + esc(C.guide) + "</p>";
  if (C.tips) html += '<p class="cl-tips">' + esc(C.tips) + "</p>";

  root.innerHTML = html;
  if (!load()) save(); // store today's date default

  /* ---------- behaviour ---------- */
  root.addEventListener("input", function (e) {
    var t = e.target;
    if (t.dataset.field) { state.fields[t.dataset.field] = t.value; save(); }
    if (t.dataset.note) { state.notes[t.dataset.note] = t.value; save(); updateIssues(); }
  });
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.dataset.field) { state.fields[t.dataset.field] = t.value; save(); }
  });

  root.addEventListener("click", function (e) {
    var b = e.target.closest(".cl-btn");
    if (!b) return;
    var key = b.dataset.key, val = b.dataset.val;
    var li = b.closest(".cl-item");
    if (state.status[key] === val) { delete state.status[key]; val = ""; } // tap again to undo
    else state.status[key] = val;
    li.className = "cl-item" + (val ? " is-" + val : "");
    li.querySelectorAll(".cl-btn").forEach(function (x) { x.setAttribute("aria-checked", String(x.dataset.val === val)); });
    var note = li.querySelector(".cl-note");
    note.hidden = val !== "issue";
    if (val === "issue") note.focus();
    save(); updateProgress(); updateIssues();
  });

  function updateProgress() {
    var done = Object.keys(state.status).length;
    var issues = Object.keys(state.status).filter(function (k) { return state.status[k] === "issue"; }).length;
    document.getElementById("cl-bar").style.width = Math.round((done / totalItems) * 100) + "%";
    document.getElementById("cl-count").textContent = done + " of " + totalItems + " items" +
      (issues ? " • " + issues + " issue" + (issues > 1 ? "s" : "") : "") + (done === totalItems ? " • Complete ✓" : "");
  }

  function updateIssues() {
    var keys = Object.keys(state.status).filter(function (k) { return state.status[k] === "issue"; });
    var box = document.getElementById("cl-issues");
    box.hidden = keys.length === 0;
    document.getElementById("cl-issue-list").innerHTML = keys.map(function (k) {
      var m = k.match(/s(\d+)i(\d+)/), sec = C.sections[+m[1]];
      var text = sec.items[+m[2]].split(":")[0].split("\n")[0].replace(FIELD, "").trim();
      var note = state.notes[k] ? " — <em>" + esc(state.notes[k]) + "</em>" : "";
      return "<li><strong>" + (+m[1] + 1) + ". " + esc(sec.title.split("—")[0].trim()) + ":</strong> " + esc(text) + note + "</li>";
    }).join("");
  }

  var savedEl = document.getElementById("cl-saved"), savedTimer;
  function flashSaved() {
    savedEl.classList.add("show");
    clearTimeout(savedTimer);
    savedTimer = setTimeout(function () { savedEl.classList.remove("show"); }, 1200);
  }

  /* ---------- signature pads ---------- */
  root.querySelectorAll("canvas[data-sig]").forEach(function (cv) {
    var id = cv.dataset.sig, ctx = cv.getContext("2d"), drawing = false, last = null;
    function size() {
      var r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      cv.width = r.width * dpr; cv.height = r.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#0B2A4A";
      if (state.sigs[id]) {
        var img = new Image();
        img.onload = function () { ctx.drawImage(img, 0, 0, r.width, r.height); };
        img.src = state.sigs[id];
      }
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener("pointerdown", function (e) { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); cv.parentNode.classList.add("signed"); });
    cv.addEventListener("pointermove", function (e) {
      if (!drawing) return;
      var p = pos(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p;
    });
    function end() {
      if (!drawing) return;
      drawing = false;
      state.sigs[id] = cv.toDataURL("image/png"); save();
    }
    cv.addEventListener("pointerup", end);
    cv.addEventListener("pointercancel", end);
    if (state.sigs[id]) cv.parentNode.classList.add("signed");
    size();
    var w = window.innerWidth;
    window.addEventListener("resize", function () { if (window.innerWidth !== w) { w = window.innerWidth; size(); } });
  });
  root.addEventListener("click", function (e) {
    var b = e.target.closest(".cl-sig-clear");
    if (!b) return;
    var cv = root.querySelector('canvas[data-sig="' + b.dataset.sig + '"]');
    cv.getContext("2d").clearRect(0, 0, cv.width, cv.height);
    cv.parentNode.classList.remove("signed");
    delete state.sigs[b.dataset.sig]; save();
  });

  /* ---------- PDF / print ---------- */
  // Mark empty boxes so they print as blank lines (also when printing from the browser menu)
  function prepPrint() {
    root.querySelectorAll("input, select").forEach(function (el) { el.classList.toggle("is-empty", !el.value); });
    root.querySelectorAll("textarea").forEach(function (t) { t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; });
  }
  window.addEventListener("beforeprint", prepPrint);
  document.getElementById("cl-pdf").addEventListener("click", function () {
    var old = document.title;
    var who = (state.fields.customer || "").split(/[,\n]/)[0].trim();
    document.title = "AIRTECH " + C.title.split(" with ")[0] + (who ? " - " + who : "") + " - " + (state.fields.date || today());
    prepPrint();
    window.print();
    setTimeout(function () { document.title = old; }, 1000);
  });

  /* ---------- clear form (tap twice) ---------- */
  var clearBtn = document.getElementById("cl-clear"), armed = false, armTimer;
  clearBtn.addEventListener("click", function () {
    if (!armed) {
      armed = true;
      clearBtn.textContent = "Tap again to erase everything";
      clearBtn.classList.add("armed");
      armTimer = setTimeout(function () { armed = false; clearBtn.textContent = "Clear Form"; clearBtn.classList.remove("armed"); }, 4000);
      return;
    }
    clearTimeout(armTimer);
    try { localStorage.removeItem(KEY); } catch (e) {}
    window.scrollTo(0, 0);
    location.reload();
  });

  updateProgress();
  updateIssues();
})();
