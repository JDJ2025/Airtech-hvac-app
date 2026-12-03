/* =========================================================
   AIRTECH HVAC: checklist engine
   ---------------------------------------------------------
   Builds the form from window.CHECKLIST (see js/forms/*.js):
   - Done / Issue / N/A buttons on every item (+ note on Issue)
   - Fill-in boxes for every blank on the paper form
   - Progress bar, automatic draft saving on this device
   - Signature pads, summary of issues, Save as PDF (print)
   - Job timer (starts on the first answer, stops when the last
     item is answered; the last item is required). Not printed.
   - Copy All Info (plain text) and Delete Document (asks twice)
   ========================================================= */
(function () {
  "use strict";

  var C = window.CHECKLIST;
  // Company contact details shown on every PDF heading (edit here)
  window.COMPANY = window.COMPANY || {
    phone: "440.252.0018",
    email: "info@airtechohio.com",
    website: "airtechohio.com",
    tagline: "Heating \u2022 Cooling \u2022 Indoor Air Quality \u2022 Backflow Testing & Reporting",
    license: "State License 29904  \u2022  Ohio Backflow Cert. A13874  \u2022  NATE ID: 7085641"
  };
  var root = document.getElementById("checklist-root");
  if (!C || !root) return;

  var KEY = "airtech_draft_" + C.id;
  var state = load() || { fields: {}, status: {}, notes: {}, sigs: {} };
  state.timer = state.timer || {};
  var TARGET_MIN = C.targetMinutes || 45;
  var lastSec = C.sections.length - 1;
  var HAS_ITEMS = lastSec >= 0;
  var LAST_KEY = HAS_ITEMS ? "s" + lastSec + "i" + (C.sections[lastSec].items.length - 1) : null;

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


  /* ---------- barcode / QR scan buttons (scanner loads only when tapped) ---------- */
  var SCAN_RE = /(^|_)(model|serial|serials|outdoor_unit|indoor_heads)$/;
  function scanBtn(id, label) {
    return '<button type="button" class="scan-btn" data-scan="' + id + '" data-scan-label="' + esc(label) + '" aria-label="Scan ' + esc(label) + ' with camera">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M7 8v8M10 8v8M13 8v8M16 8v8"/></svg>Scan</button>';
  }
  function loadScanner(cb) {
    if (window.AirScan) return cb();
    var s = document.createElement("script");
    s.src = "../js/scanner.bundle.js?v=1";
    s.onload = cb;
    s.onerror = function () { alertScan("The scanner couldn't load. Check your internet connection and try again."); };
    document.head.appendChild(s);
  }
  function alertScan(t) { if (typeof say === "function") say(t); }
  // put the scanned code in the box (adds to Make/Model or multi-serial boxes instead of replacing)
  function fillScan(input, code) {
    var id = input.dataset.field || input.dataset.f, cur = input.value.trim();
    if (cur && /make_model/.test(id)) input.value = cur + " " + code;
    else if (cur && /(serials|indoor_heads)$/.test(id)) input.value = cur + ", " + code;
    else input.value = code;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.classList.add("scan-filled");
    setTimeout(function () { input.classList.remove("scan-filled"); }, 1500);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".scan-btn");
    if (!b) return;
    var input = b.parentNode.querySelector("input");
    loadScanner(function () {
      window.AirScan.open({ label: b.dataset.scanLabel, onResult: function (code) { fillScan(input, code); } });
    });
  });

  /* ---------- build the page ---------- */
  var totalItems = 0;
  var html = "";

  // Print-only header (shows on the PDF)
  var CO = window.COMPANY || {};
  html += '<div class="print-head"><img class="print-head-logo" src="../assets/airtech-logo-navy.svg" alt="AIRTECH HVAC logo"><div class="print-head-main"><strong>AIRTECH HVAC</strong>' +
    (CO.tagline ? '<span class="ph-tag">' + esc(CO.tagline) + "</span>" : "") + (CO.license ? '<span class="ph-lic">' + esc(CO.license) + "</span>" : "") +
    '</div><div class="print-head-contact">' + [CO.phone, CO.email, CO.website].filter(Boolean).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div></div>" +
    '<div class="print-title">' + esc(C.title.toUpperCase()) + (C.subtitle ? "<span>" + esc(C.subtitle.split("\u2022")[0].trim()) + "</span>" : "") + "</div>";

  // Sticky progress bar
  html += '<div class="cl-progress" role="status" aria-live="polite">' +
    '<div class="cl-progress-bar"><span id="cl-bar"></span></div>' +
    '<div class="cl-progress-text"><span id="cl-count"></span><span id="cl-saved" class="cl-saved">Saved</span>' +
    '<span id="cl-timer" class="cl-timer" title="Job timer: starts on your first answer, stops when the last item is answered">' +
    '<span class="cl-timer-ico">⏱</span> <span id="cl-timer-val">00:00</span> <span class="cl-timer-goal">/ ' + TARGET_MIN + ':00</span></span></div></div>';

  if (!HAS_ITEMS) html = html.replace('<div class="cl-progress-bar"><span id="cl-bar"></span></div>', "");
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
    var canScan = f.type !== "select" && f.type !== "date" && (f.scan || SCAN_RE.test(f.id));
    html += '<label class="cl-lbl' + (f.wide ? " wide" : "") + '"><span>' + esc(f.label) + "</span>" +
      (canScan ? '<span class="scan-wrap">' + input + scanBtn(f.id, f.label) + "</span>" : input) + "</label>";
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
      var req = key === LAST_KEY;
      html += '<li class="cl-item' + (st ? " is-" + st : "") + (req ? " required" : "") + '" data-key="' + key + '">' +
        '<div class="cl-text">' + renderText(text) +
        (req ? '<span class="cl-required">Required: answer this item to finish and stop the timer</span>' : "") + "</div>" +
        '<div class="cl-status" role="radiogroup" aria-label="Result">' +
        btn(key, "ok", "✓ Done", st) + btn(key, "issue", "⚠ Issue", st) + btn(key, "na", "N/A", st) +
        "</div>" +
        '<textarea class="cl-note" data-note="' + key + '" placeholder="Describe the issue…"' +
        (st === "issue" ? "" : " hidden") + ">" + esc(state.notes[key] || "") + "</textarea>" +
        '<div class="cl-print-text" data-mirror="' + key + '">' + esc(state.notes[key] || "") + "</div></li>";
    });
    html += "</ol>";
    if (sec.note) html += '<p class="cl-section-note">' + esc(sec.note) + "</p>";
    html += "</section>";
  });

  function btn(key, val, label, cur) {
    return '<button type="button" class="cl-btn cl-btn-' + val + '" data-key="' + key + '" data-val="' + val +
      '" role="radio" aria-checked="' + (cur === val) + '">' + label + "</button>";
  }

  // Placeholder while a form's items haven't been added yet
  if (!HAS_ITEMS) {
    html += '<section class="cl-card cl-coming"><h2 class="cl-h">Checklist Items</h2>' +
      '<div class="cl-coming-body"><strong>Checklist items coming soon.</strong>' +
      "<span>The steps for this form will be added here. Job information, notes and signatures already work.</span></div></section>";
  }

  // Issues summary (filled in live)
  html += '<section class="cl-card cl-issues" id="cl-issues" hidden><h2 class="cl-h">Items Needing Attention</h2><ul id="cl-issue-list"></ul></section>';

  // Notes
  html += '<section class="cl-card"><h2 class="cl-h">Notes / Recommendations / Parts Needed</h2>' +
    '<textarea class="cl-notes" data-field="notes" rows="5" placeholder="Notes, recommendations, parts needed…">' +
    esc(state.fields.notes || "") + '</textarea><div class="cl-print-text cl-print-notes" data-mirror="notes">' +
    esc(state.fields.notes || "") + "</div></section>";

  // Sign-off
  html += '<section class="cl-card cl-signoff"><h2 class="cl-h">Sign-Off</h2><div class="cl-sig-grid">' +
    sigBox("sig_tech", "Technician Signature") + sigBox("sig_customer", "Customer Signature") +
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
    '<button type="button" class="cl-action secondary" id="cl-copy">Copy All Info</button>' +
    '<button type="button" class="cl-action danger" id="cl-delete">Delete Document</button></div>' +
    '<p class="cl-action-msg" id="cl-msg" role="status"></p>';
  if (C.guide) html += '<p class="cl-guide">' + esc(C.guide) + "</p>";
  if (C.tips) html += '<p class="cl-tips">' + esc(C.tips) + "</p>";

  root.innerHTML = html;
  if (!load()) save(); // store today's date default

  /* ---------- behaviour ---------- */
  root.addEventListener("input", function (e) {
    var t = e.target;
    if (t.dataset.field) { state.fields[t.dataset.field] = t.value; save(); }
    if (t.dataset.note) { state.notes[t.dataset.note] = t.value; save(); updateIssues(); mirror(t.dataset.note, t.value); }
    if (t.dataset.field === "notes") mirror("notes", t.value);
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
    // job timer: start on the first answer, stop when the last item is answered
    if (val && !state.timer.start) state.timer.start = Date.now();
    if (key === LAST_KEY) {
      if (val) { state.timer.end = state.timer.end || Date.now(); li.classList.remove("needs-answer"); }
      else delete state.timer.end;
    }
    save(); updateProgress(); updateIssues(); tick();
  });

  function mirror(key, text) {
    var el = root.querySelector('[data-mirror="' + key + '"]');
    if (el) el.textContent = text;
  }

  /* ---------- job timer ---------- */
  var timerEl = document.getElementById("cl-timer"), timerVal = document.getElementById("cl-timer-val");
  function fmt(ms) {
    var t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
    return (h ? h + ":" + String(m).padStart(2, "0") : String(m).padStart(2, "0")) + ":" + String(sec).padStart(2, "0");
  }
  function tick() {
    var T = state.timer, ms = T.start ? (T.end || Date.now()) - T.start : 0, min = ms / 60000;
    timerVal.textContent = fmt(ms);
    if (!HAS_ITEMS) timerEl.hidden = true;
    timerEl.className = "cl-timer" + (!T.start ? " idle" : T.end ? " done" : "") +
      (min >= TARGET_MIN ? " over" : min >= TARGET_MIN - 5 ? " warn" : "");
  }
  setInterval(function () { if (state.timer.start && !state.timer.end) tick(); }, 1000);

  function updateProgress() {
    if (!HAS_ITEMS) { document.getElementById("cl-count").textContent = "Checklist items coming soon"; return; }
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
  var msgEl = document.getElementById("cl-msg"), msgTimer;
  function say(text, ok) {
    msgEl.textContent = text;
    msgEl.className = "cl-action-msg show" + (ok ? " ok" : "");
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { msgEl.className = "cl-action-msg"; }, 4000);
  }
  function requireLast() {
    if (!HAS_ITEMS || state.status[LAST_KEY]) return true;
    var li = root.querySelector('[data-key="' + LAST_KEY + '"].cl-item');
    li.classList.add("needs-answer");
    li.scrollIntoView({ behavior: "smooth", block: "center" });
    say("Please answer the last item (Done, Issue or N/A) to finish the checklist.");
    return false;
  }

  document.getElementById("cl-pdf").addEventListener("click", function () {
    if (!requireLast()) return;
    var old = document.title;
    var who = (state.fields.customer || "").split(/[,\n]/)[0].trim();
    document.title = "AIRTECH " + C.title.split(" with ")[0] + (who ? " - " + who : "") + " - " + (state.fields.date || today());
    prepPrint();
    window.print();
    setTimeout(function () { document.title = old; }, 1000);
  });

  /* ---------- copy all info (plain text) ---------- */
  function fillText(text) {
    return text.replace(FIELD, function (_, id, unit, wide) {
      var v = (state.fields[id] || "").trim();
      return v ? v + (unit && wide !== "wide" ? " " + unit : unit && wide === "wide" ? " (" + unit + ")" : "") : "___";
    }).replace(/\n/g, " ").replace(/\s+/g, " ").trim();
  }
  function buildText() {
    var L = [], mark = { ok: "[✓ Done]", issue: "[⚠ Issue]", na: "[N/A]" };
    L.push("AIRTECH HVAC — " + C.title, C.subtitle);
    var co = window.COMPANY || {};
    if (co.tagline) L.push(co.tagline);
    if (co.license) L.push(co.license);
    L.push([co.phone, co.email, co.website].filter(Boolean).join(" • "));
    L.push("");
    C.header.forEach(function (f) { L.push(f.label + ": " + (state.fields[f.id] || "")); });
    L.push("");
    C.sections.forEach(function (sec, si) {
      L.push((si + 1) + ". " + sec.title.toUpperCase());
      sec.items.forEach(function (text, ii) {
        var k = "s" + si + "i" + ii, st = state.status[k];
        L.push("  " + (mark[st] || "[ ]") + " " + fillText(text) + (st === "issue" && state.notes[k] ? "\n      Issue note: " + state.notes[k] : ""));
      });
      L.push("");
    });
    if (!HAS_ITEMS) L.push("(Checklist items coming soon)", "");
    L.push("NOTES / RECOMMENDATIONS / PARTS NEEDED:", state.fields.notes || "(none)", "");
    L.push("Technician signature: " + (state.sigs.sig_tech ? "signed" : "not signed"));
    L.push("Customer signature: " + (state.sigs.sig_customer ? "signed" : "not signed"));
    L.push("Date completed: " + (state.fields.date_completed || ""), "Next service due: " + (state.fields.next_service || ""));
    if (state.timer.start) L.push("Time on checklist: " + fmt((state.timer.end || Date.now()) - state.timer.start));
    return L.join("\n");
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta); ok ? resolve() : reject();
    });
  }
  document.getElementById("cl-copy").addEventListener("click", function () {
    copyText(buildText()).then(function () {
      say("Copied! Paste it into Notes, a text, an email or any other app.", true);
    }, function () { say("Couldn't copy on this device. Use Save as PDF instead."); });
  });

  /* ---------- delete document (asks twice) ---------- */
  var modal = document.createElement("div");
  modal.className = "cl-modal"; modal.hidden = true;
  modal.innerHTML = '<div class="cl-modal-card" role="alertdialog" aria-modal="true" aria-labelledby="cl-modal-title">' +
    '<div class="cl-modal-icon">!</div><h3 id="cl-modal-title"></h3><p id="cl-modal-text"></p>' +
    '<div class="cl-modal-btns"><button type="button" class="cl-action secondary" data-ans="no">Cancel</button>' +
    '<button type="button" class="cl-action danger-solid" data-ans="yes"></button></div></div>';
  document.body.appendChild(modal);
  function ask(title, text, yes) {
    return new Promise(function (resolve) {
      modal.querySelector("h3").textContent = title;
      modal.querySelector("#cl-modal-text").textContent = text;
      modal.querySelector('[data-ans="yes"]').textContent = yes;
      modal.hidden = false;
      modal.querySelector('[data-ans="no"]').focus();
      modal.onclick = function (e) {
        var b = e.target.closest("[data-ans]");
        if (!b && e.target !== modal) return;
        modal.hidden = true;
        resolve(!!b && b.dataset.ans === "yes");
      };
    });
  }
  document.getElementById("cl-delete").addEventListener("click", function () {
    ask("Delete this checklist?", "This removes everything entered on this form from this device, including signatures.", "Yes, delete")
      .then(function (yes) {
        if (!yes) return false;
        return ask("Are you absolutely sure?", "This cannot be undone. The checklist will be permanently erased.", "Delete permanently");
      })
      .then(function (yes) {
        if (!yes) return;
        try { localStorage.removeItem(KEY); } catch (e) {}
        window.scrollTo(0, 0);
        location.reload();
      });
  });

  updateProgress();
  updateIssues();
  tick();
})();
