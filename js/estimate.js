/* =========================================================
   AIRTECH HVAC: Estimates (Standard / PLUS / Advanced)
   ---------------------------------------------------------
   1. Customer & visit   2. Equipment & size (tap)
   3. Options & prices (pre-filled, prices remembered)
   4. Customer picks an option and signs (or "Not ready")
   5. Deposit (50% at $1,500 and up), recorded from InvoiceASAP
   6. Live letter preview, Send PDF / Email / Download / Copy
   "Included with your package" (package over $15,000) adds the
   red INCLUDED stamp. Not offered on furnace / AC estimates.
   ========================================================= */
(function () {
  "use strict";
  var root = document.getElementById("est-root");
  if (!root || !window.EST_EQUIP) return;

  var R = window.EST_RULES, EQ = window.EST_EQUIP, TIERS = window.EST_TIERS;
  var CO = window.NOTICE_COMPANY || { name: "AIRTECH HVAC", phone: "440.252.0018", email: "info@airtechohio.com", website: "airtechohio.com" };
  var TAGLINE = "Heating • Cooling • Indoor Air Quality • Backflow Testing & Reporting";
  var DRAFT = "airtech_est_draft", HIST = "airtech_est_history", PRICES = "airtech_est_prices";
  var TIER_COLOR = {
    standard: { line: "#9AA6B4", bg: "#F7F8FA", bar: ["#6B7785"], text: "#4A5563", rgbLine: [154, 166, 180], rgbBg: [247, 248, 250], meter: [[107, 119, 133]] },
    plus:     { line: "#1C5FB8", bg: "#EEF5FD", bar: ["#1C5FB8", "#3E9BE0"], text: "#0B3C7A", rgbLine: [28, 95, 184], rgbBg: [238, 245, 253], meter: [[28, 95, 184], [62, 155, 224]] },
    advanced: { line: "#C1121F", bg: "#FFF5F5", bar: ["#8E0E12", "#D0021B", "#F04A3A"], text: "#8E0E12", rgbLine: [193, 18, 31], rgbBg: [255, 245, 245], meter: [[142, 14, 18], [208, 2, 27], [240, 74, 58]] }
  };

  /* ---------- helpers ---------- */
  function $(s, el) { return (el || root).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || root).querySelectorAll(s)); }
  function IMG(k, f) { return (window.EST_IMG && window.EST_IMG[k]) || f; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function isoToday() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function longDate(d) { return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }); }
  function shortDate(d) { return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  function isoToDate(iso) { var p = (iso || isoToday()).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function num(v) { var n = parseFloat(String(v == null ? "" : v).replace(/[^0-9.]/g, "")); return isNaN(n) ? 0 : n; }
  function money(n, cents) { return "$" + n.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }); }
  function equipOf(s) { for (var i = 0; i < EQ.length; i++) if (EQ[i].id === s.f.equip) return EQ[i]; return null; }
  function newId() { var d = new Date(); return "E-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()); }

  function blank() {
    return { id: newId(), created: Date.now(), f: { date: isoToday() }, included: [], tiers: {}, pick: "", notReady: false,
      freeOn: false, pkgTotal: "", freeTier: "", sigs: {}, sigAt: {}, dep: { mode: "", custom: "", status: "", method: "card", ref: "", amount: "" }, sent: [] };
  }
  var state = read(DRAFT, null) || blank();
  state.f = state.f || {}; state.sigs = state.sigs || {}; state.sigAt = state.sigAt || {}; state.dep = state.dep || { mode: "", status: "", method: "card" }; state.sent = state.sent || [];
  var saveT;
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { write(DRAFT, state); }, 200); }

  /* ---------- work order & estimate number (same rules as the notices) ---------- */
  function autoWO(f) {
    var ini = (f.customer || "").split(/[\s\-]+/).map(function (w) {
      w = w.replace(/[^A-Za-z]/g, ""); if (!w) return "";
      return w.charAt(0).toUpperCase() + (w.slice(1).match(/[A-Z]/g) || []).join("");
    }).join("");
    var m = (f.address || "").match(/^\s*(\d+)/);
    return ini + (m ? m[1] : "");
  }
  function woOf(s) { return (s.f.ticket || "").trim() || autoWO(s.f); }
  function estNo(s) {
    if (s.estNo) return s.estNo;
    var wo = woOf(s); if (!wo) return s.id;
    var n = 1 + read(HIST, []).filter(function (h) { return h.id !== s.id && woOf(h) === wo; }).length;
    return wo + "-E" + n;
  }

  /* ---------- prices, dates, deposit ---------- */
  function sizeOf(s) { return s.f.size === "Other" ? (s.f.sizeOther || "") : (s.f.size || ""); }
  function priceKey(s, t) { return s.f.equip + "|" + sizeOf(s) + "|" + t; }
  function priceOf(s, t) { return num((s.tiers[t] || {}).price); }
  function tierOn(s, t) { return s.tiers[t] && s.tiers[t].on !== false; }
  function activeTiers(s) { return TIERS.filter(function (t) { return tierOn(s, t.id); }); }
  function daysFor(p) { return p >= R.threshold ? R.shortDays : R.longDays; }
  function letterDate(s) { return isoToDate(s.f.date); }
  function goodUntil(s, t) { return addDays(letterDate(s), daysFor(priceOf(s, t))); }
  function freeAllowed(s) { var e = equipOf(s); return e && !e.noFreeUpgrade; }
  function isFree(s) { return freeAllowed(s) && s.freeOn && num(s.pkgTotal) > R.packageMin && !!s.freeTier; }
  function freeTier(s) { return isFree(s) ? s.freeTier : ""; }
  function chosen(s) { if (isFree(s)) return s.freeTier; return s.notReady ? "" : s.pick; }
  function depMode(s) {
    var c = chosen(s); if (!c || isFree(s)) return "none";
    if (s.dep.mode) return s.dep.mode;
    return priceOf(s, c) >= R.threshold ? "50" : "none";
  }
  function depAmount(s) {
    var c = chosen(s), m = depMode(s), p = c ? priceOf(s, c) : 0;
    if (m === "50") return Math.round(p * 50) / 100;
    if (m === "25") return Math.round(p * 25) / 100;
    if (m === "custom") return num(s.dep.custom);
    return 0;
  }
  function depLabel(s) { var m = depMode(s); return m === "50" ? "50%" : m === "25" ? "25%" : ""; }
  function modelFor(s) {
    var e = equipOf(s); if (!e || !e.models) return "";
    return e.models[sizeOf(s)] || "AprilAire 4\" media air cleaner (model to fit the " + (sizeOf(s) || "return") + " opening)";
  }
  function boldSet(s) {
    var e = equipOf(s), set = {}; if (!e) return set;
    TIERS.forEach(function (t) { ((e.tiers[t.id] || {}).bullets || []).forEach(function (b) { var m = b.match(/^\*\*(.*)\*\*$/); if (m) set[m[1]] = 1; }); });
    return set;
  }
  function bulletsOf(s, t) {
    var model = modelFor(s), bs = boldSet(s);
    return String((s.tiers[t] || {}).bullets || "").split(/\n/).map(function (b) { return b.trim(); }).filter(Boolean).map(function (b) {
      b = b.replace("{model}", model); return bs[b] ? "**" + b + "**" : b;
    });
  }
  // put the AprilAire model (or other model) into the wording the tech sees
  function applyModel() {
    var e = equipOf(state); if (!e || !e.models) return;
    var m = modelFor(state);
    TIERS.forEach(function (t) {
      var d = state.tiers[t.id]; if (!d) return;
      if (d.bullets.indexOf("{model}") >= 0) d.bullets = d.bullets.replace("{model}", m);
      else if (state.modelShown && d.bullets.indexOf(state.modelShown) >= 0) d.bullets = d.bullets.replace(state.modelShown, m);
    });
    state.modelShown = m;
  }
  function introOf(s) {
    var e = equipOf(s); if (!e) return "";
    var loc = (s.f.loc || "home").toLowerCase(), size = sizeOf(s) || "";
    var t = e.intro.replace("{loc}", loc).replace("{size}", size).replace(/\s\(\)/, "").replace(/a new\s+gas/, "a new gas").replace(/\s{2,}/g, " ");
    return "Thank you for choosing " + CO.name + ". Below are our options to " + t + ".";
  }
  function barTitle(s) { var e = equipOf(s); return (e ? e.bar : "EQUIPMENT") + ": YOUR OPTIONS"; }
  function signerName(s) {
    var c = (s.f.customer || "").trim(), p = (s.f.custname || "").trim();
    if (!p || p.toLowerCase() === c.toLowerCase()) return c;
    return c ? p + " (on behalf of " + c + ")" : p;
  }
  function signedAt(s) {
    var t = (s.sigAt || {}).tech; if (!t) return "";
    var d = new Date(t);
    return "Signed " + longDate(d) + " at " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }
  function tierName(t) { for (var i = 0; i < TIERS.length; i++) if (TIERS[i].id === t) return TIERS[i].name + " Protection"; return ""; }
  function selectionText(s) {
    var c = chosen(s);
    if (!c) return "Please choose the option that fits you best and sign below, or call us at " + CO.phone + " to schedule.";
    return "I have chosen the option marked with the green check mark above (" + tierName(c) + ", " +
      (isFree(s) ? "included with your package" : money(priceOf(s, c))) + ") and would like " + CO.name + " to contact me to schedule the work.";
  }
  function payRows(s) {
    var c = chosen(s), rows = [];
    if (!c) return [["Options of " + money(R.threshold) + " or more require a " + R.depositPct + "% deposit to schedule the work.", "", "note"]];
    if (isFree(s)) return [[tierName(c) + ": included with your package (work order " + woOf(s) + ")", "INCLUDED", "green"], ["Amount due for this upgrade", "$0.00", "bold"]];
    var p = priceOf(s, c), m = depMode(s), a = depAmount(s);
    rows.push([tierName(c) + " (price good until " + shortDate(goodUntil(s, c)) + ")", money(p, true), ""]);
    if (m === "none" || !a) { rows.push(["No deposit required. Payment due on completion.", "", "note"]); return rows; }
    var lab = depLabel(s);
    if (s.dep.status === "received") {
      var amt = num(s.dep.amount) || a;
      var how = s.dep.method === "check" ? "by check" + (s.dep.ref ? " #" + s.dep.ref : "") : s.dep.method === "cash" ? "in cash" : "by card" + (s.dep.ref ? ", InvoiceASAP #" + s.dep.ref : "");
      rows.push(["Deposit" + (lab ? " (" + lab + ")" : "") + " received " + shortDate(new Date(s.dep.at || Date.now())) + " " + how, "- " + money(amt, true), "green"]);
      rows.push(["Balance due on completion", money(Math.max(0, p - amt), true), "bold"]);
    } else {
      rows.push(["Deposit due to schedule the work" + (lab ? " (" + lab + ")" : ""), money(a, true), ""]);
      rows.push(["Balance due on completion", money(Math.max(0, p - a), true), "bold"]);
    }
    return rows;
  }

  /* ---------- equipment selection ---------- */
  function applyEquip(id) {
    var e = EQ.filter(function (x) { return x.id === id; })[0]; if (!e) return;
    state.f.equip = id; state.f.size = ""; state.f.sizeOther = "";
    state.included = e.included.map(function (x) { return { t: x[0], on: !!x[1] }; });
    state.tiers = {};
    TIERS.forEach(function (t) {
      var d = e.tiers[t.id] || { title: "", bullets: [] };
      state.tiers[t.id] = { on: true, title: d.title, bullets: d.bullets.map(function (b) { return b.replace(/\*\*/g, ""); }).join("\n"), price: "" };
    });
    state.modelShown = ""; state.pick = ""; state.freeOn = false; state.freeTier = ""; state.dep = { mode: "", custom: "", status: "", method: "card", ref: "", amount: "" };
  }
  function fillPrices() {
    var mem = read(PRICES, {});
    TIERS.forEach(function (t) { var v = mem[priceKey(state, t.id)]; if (v && state.tiers[t.id]) { state.tiers[t.id].price = v; state.tiers[t.id].auto = true; } });
  }

  /* ---------- form ---------- */
  function step(n, title, body, id) {
    return '<section class="cl-card nt-step"' + (id ? ' id="' + id + '"' : "") + '><h2 class="cl-h"><span class="cl-num">' + n + "</span>" + title + "</h2>" + body + "</section>";
  }
  function inp(id, label, o) {
    o = o || {}; var v = state.f[id] || "";
    return '<label class="cl-lbl' + (o.wide ? " wide" : "") + '"><span>' + label + (o.req ? ' <b class="nt-req">*</b>' : "") + '</span><input type="' + (o.type || "text") + '" data-f="' + id + '" value="' + esc(v) + '"' +
      (o.ph ? ' placeholder="' + esc(o.ph) + '"' : "") + (o.mode ? ' inputmode="' + o.mode + '"' : "") + ' autocomplete="off"></label>';
  }
  function chips(name, list, val, multi) {
    return '<div class="nt-chips" data-chipset="' + name + '">' + list.map(function (x) {
      var on = multi ? false : val === x;
      return '<button type="button" class="nt-chip' + (on ? " on" : "") + '" data-set="' + name + '" data-v="' + esc(x) + '">' + esc(x) + "</button>";
    }).join("") + "</div>";
  }
  function formHTML() {
    var e = equipOf(state), h = "";
    h += step(1, "Customer &amp; visit", '<div class="cl-grid">' +
      inp("customer", "Customer name", { req: 1 }) + inp("email", "Customer email", { type: "email", ph: "name@example.com" }) + inp("phone", "Customer phone", { type: "tel" }) +
      inp("address", "Service address", { req: 1, wide: 1, ph: "Street, city, state ZIP" }) + inp("date", "Estimate date", { type: "date", req: 1 }) +
      inp("ticket", "Work order / invoice #", { ph: "From the main invoice" }) + "</div>");

    var eq = '<div class="est-tiles">' + EQ.map(function (x) { return '<button type="button" class="est-tile' + (state.f.equip === x.id ? " on" : "") + '" data-equip="' + x.id + '">' + esc(x.name) + "</button>"; }).join("") + "</div>";
    if (e) {
      var sz = e.sizes.concat(["Other"]);
      eq += '<p class="nt-help">' + esc(e.sizeLabel) + ' <b class="nt-req">*</b></p>' + chips("size", sz, state.f.size);
      if (state.f.size === "Other") eq += '<div class="cl-grid">' + inp("sizeOther", "Size", { wide: 1 }) + "</div>";
      eq += '<p class="nt-help">Location</p>' + chips("loc", window.EST_LOCATIONS, state.f.loc);
      eq += '<p class="nt-help">Included with every option (tap to change)</p><div class="nt-chips">' + state.included.map(function (x, i) {
        return '<button type="button" class="nt-chip' + (x.on ? " on" : "") + '" data-inc="' + i + '">' + esc(x.t) + "</button>";
      }).join("") + '</div><div class="nt-add"><input type="text" placeholder="Add your own…" data-addinc><button type="button" class="nt-add-btn" data-addincbtn>Add</button></div>';
    }
    h += step(2, "Equipment &amp; size", eq);

    if (e) {
      var t3 = TIERS.map(function (t) {
        var d = state.tiers[t.id], p = priceOf(state, t.id), on = tierOn(state, t.id);
        return '<div class="est-tier est-' + t.id + (on ? "" : " off") + '">' +
          '<div class="est-tier-top"><img src="../assets/est/wm-' + t.id + '.png" alt="' + esc(t.name) + '"><label class="est-onoff"><input type="checkbox" data-ton="' + t.id + '"' + (on ? " checked" : "") + "> Show</label></div>" +
          (on ? '<label class="cl-lbl"><span>Option</span><input type="text" data-tt="' + t.id + '" value="' + esc(d.title) + '"></label>' +
            '<label class="cl-lbl"><span>What’s included (one per line)</span><textarea rows="4" data-tb="' + t.id + '">' + esc(d.bullets) + "</textarea></label>" +
            '<label class="cl-lbl"><span>Price ($)</span><input type="text" inputmode="decimal" data-tp="' + t.id + '" value="' + esc(d.price) + '"></label>' +
            '<div class="est-hint">' + (d.auto ? '<span class="est-mem">✓ remembered</span> · ' : "") + (p ? "Good " + daysFor(p) + " days (until " + shortDate(goodUntil(state, t.id)) + ")" : "Enter a price") + "</div>" : "") + "</div>";
      }).join("");
      var free = "";
      if (freeAllowed(state)) {
        free = '<div class="est-free"><label class="est-switch"><input type="checkbox" data-free' + (state.freeOn ? " checked" : "") + '> <b>Include as free upgrade</b> (package over ' + money(R.packageMin) + ")</label>";
        if (state.freeOn) {
          free += '<div class="cl-grid">' + '<label class="cl-lbl"><span>Package / job total ($)</span><input type="text" inputmode="decimal" data-pkg value="' + esc(state.pkgTotal) + '"></label></div>' +
            '<p class="nt-help">Which option is included?</p><div class="nt-resp">' + TIERS.filter(function (t) { return tierOn(state, t.id); }).map(function (t) {
              return '<button type="button" class="nt-radio' + (state.freeTier === t.id ? " on" : "") + '" data-freetier="' + t.id + '"><span class="nt-dot"></span>' + esc(tierName(t.id)) + "</button>";
            }).join("") + "</div>" +
            (num(state.pkgTotal) && num(state.pkgTotal) <= R.packageMin ? '<p class="nt-missing">The package total must be over ' + money(R.packageMin) + " to include a free upgrade.</p>" : "");
        }
        free += "</div>";
      }
      h += step(3, "Options &amp; prices", '<div class="est-tiers">' + t3 + "</div>" + free);

      var pick = "";
      if (!isFree(state)) {
        pick = '<p class="nt-help">Hand the phone to the customer to pick an option and sign.</p><div class="est-pick">' + activeTiers(state).map(function (t) {
          var p = priceOf(state, t.id);
          return '<button type="button" class="est-pc est-' + t.id + (state.pick === t.id && !state.notReady ? " on" : "") + '" data-pick="' + t.id + '"><b>' + esc(t.name) + "</b><span>" + (p ? money(p) : "—") + "</span></button>";
        }).join("") + '</div><div class="nt-chips"><button type="button" class="nt-chip' + (state.notReady ? " on" : "") + '" data-notready>Not ready: send the estimate</button></div>';
      } else {
        pick = '<p class="nt-help"><b>' + esc(tierName(state.freeTier)) + "</b> is included with the package. The customer signs to accept it.</p>";
      }
      pick += '<div class="cl-sig-grid">' + sigBox("tech", "Technician signature *") + sigBox("cust", "Customer signature" + (state.notReady && !isFree(state) ? " (optional)" : " *")) + "</div>" +
        '<div class="cl-grid">' + inp("custname", "Customer printed name", { ph: "Please tap here and print name", wide: 1 }) + "</div>";
      h += step(4, "Customer’s choice &amp; signatures", pick);

      var c = chosen(state);
      if (c && !isFree(state) && priceOf(state, c)) {
        var a = depAmount(state), m = depMode(state);
        var dep = '<div class="est-depbox' + (a ? " due" : "") + '"><b>' + (a ? "Deposit " + (depLabel(state) ? "(" + depLabel(state) + ") " : "") + "required" : "No deposit required") + "</b>" +
          (a ? '<div class="est-big">' + money(a, true) + "</div><div>Balance on completion: " + money(Math.max(0, priceOf(state, c) - a), true) + "</div>" : "<div>Payment due on completion.</div>") + "</div>" +
          '<p class="nt-help">Change deposit</p><div class="nt-chips">' + [["50", "50%"], ["25", "25%"], ["custom", "Custom $"], ["none", "No deposit"]].map(function (x) {
            return '<button type="button" class="nt-chip' + (m === x[0] ? " on" : "") + '" data-depmode="' + x[0] + '">' + x[1] + "</button>";
          }).join("") + "</div>" + (m === "custom" ? '<div class="cl-grid"><label class="cl-lbl"><span>Deposit amount ($)</span><input type="text" inputmode="decimal" data-depcustom value="' + esc(state.dep.custom) + '"></label></div>' : "");
        if (a) {
          dep += '<div class="cl-actions" style="padding:12px 20px 0"><button type="button" class="cl-action primary" data-copyopen>Copy ' + money(a, true) + " &amp; open InvoiceASAP</button></div>" +
            '<p class="nt-help">Paid by</p><div class="nt-chips">' + [["card", "Card (InvoiceASAP)"], ["check", "Check"], ["cash", "Cash"]].map(function (x) {
              return '<button type="button" class="nt-chip' + (state.dep.method === x[0] ? " on" : "") + '" data-depmethod="' + x[0] + '">' + x[1] + "</button>";
            }).join("") + "</div>" +
            '<div class="cl-grid"><label class="cl-lbl"><span>Amount received ($)</span><input type="text" inputmode="decimal" data-depamt value="' + esc(state.dep.amount || a.toFixed(2)) + '"></label>' +
            (state.dep.method !== "cash" ? '<label class="cl-lbl"><span>' + (state.dep.method === "check" ? "Check #" : "InvoiceASAP invoice / receipt #") + '</span><input type="text" data-depref value="' + esc(state.dep.ref) + '"></label>' : "") + "</div>" +
            '<div class="cl-actions" style="padding:0 20px 20px"><button type="button" class="cl-action ' + (state.dep.status === "received" ? "primary est-green" : "secondary") + '" data-depstatus="received">✓ Deposit received</button>' +
            '<button type="button" class="cl-action ' + (state.dep.status === "notcollected" ? "primary" : "secondary") + '" data-depstatus="notcollected">Not collected today</button></div>';
        }
        h += step(5, "Deposit", dep, "est-dep");
      }
    }

    h += step(e ? 6 : 3, "Review &amp; send", (e ? '<div class="est-pv-wrap"><div class="est-pv-scale" id="est-pv"></div></div>' : '<p class="nt-help">Pick the equipment first.</p>') +
      '<div class="nt-missing" id="est-missing" hidden></div>' +
      '<div class="cl-actions nt-actions"><button type="button" class="cl-action primary" data-act="share">Send PDF</button>' +
      '<button type="button" class="cl-action primary alt" data-act="mail">Email estimate</button>' +
      '<button type="button" class="cl-action secondary" data-act="download">Download PDF</button>' +
      '<button type="button" class="cl-action secondary" data-act="copy">Copy text</button></div>' +
      '<p class="cl-action-msg" id="est-msg" role="status"></p>' +
      '<div class="cl-actions"><button type="button" class="cl-action secondary" data-act="new">Start a new estimate</button><button type="button" class="cl-action danger" data-act="delete">Delete this estimate</button></div>');
    h += historyHTML();
    return h;
  }
  function sigBox(id, label) {
    return '<div class="cl-sig"><div class="cl-sig-top"><span>' + label + '</span><button type="button" class="cl-sig-clear" data-clear="' + id + '">Clear</button></div><canvas data-sig="' + id + '"></canvas><div class="cl-sig-hint">Sign with your finger or mouse</div></div>';
  }
  function historyHTML() {
    var hist = read(HIST, []);
    var body = hist.length ? '<ul class="nt-hist">' + hist.map(function (n) {
      var e = equipOf(n) || { name: "Estimate" }, last = n.sent && n.sent.length ? n.sent[n.sent.length - 1] : null;
      return '<li><div class="nt-hist-main"><span class="nt-pill lvl-advisory">' + esc(e.name) + "</span><strong>" + esc(n.f.customer || "(no name)") + "</strong><span>" + esc(n.f.address || "") +
        '</span><span class="nt-hist-meta">' + esc(estNo(n)) + (last ? " · " + esc(last.how) + " " + esc(new Date(last.at).toLocaleString("en-US", { month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" })) : "") + "</span></div>" +
        '<div class="nt-hist-btns"><button type="button" data-open="' + esc(n.id) + '">Open</button><button type="button" class="del" data-del="' + esc(n.id) + '">Delete</button></div></li>';
    }).join("") + "</ul>" : '<p class="nt-help">Estimates you send are saved here on this device.</p>';
    return '<section class="cl-card nt-step" id="est-history"><h2 class="cl-h">Estimate history (this device)</h2>' + body + "</section>";
  }

  function render(scrollTo) {
    if (!state.f.custnameEdited) state.f.custname = state.f.customer || "";
    root.innerHTML = formHTML();
    bindSigs(); preview(); woHint();
    if (scrollTo) { var el = $(scrollTo); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }
  function woHint() { var i = $('[data-f="ticket"]'); if (!i) return; var a = autoWO(state.f); i.placeholder = a ? "Left blank, it will be " + a : "From the main invoice"; }

  /* ---------- live preview (HTML copy of the PDF page) ---------- */
  function bulletHTML(b) {
    var m = b.match(/^\*\*(.*)\*\*$/);
    return m ? "<li><b>" + esc(m[1]) + "</b></li>" : "<li>" + esc(b) + "</li>";
  }
  function letterHTML(s) {
    var e = equipOf(s); if (!e) return "";
    var act = activeTiers(s), c = chosen(s), free = isFree(s);
    var h = '<div class="ep">' + (free ? '<img class="ep-stamp" src="' + IMG("stamp", "../assets/est/stamp-included.png") + '" alt="">' : "") +
      '<div class="ep-lh"><img src="' + IMG("logo", "../assets/airtech-logo-navy.png") + '" alt=""><div class="n"><b>' + esc(CO.name) + "</b><span>" + esc(TAGLINE) + '</span><span class="l">' + esc(CO.license || "") + '</span></div><div class="c">' +
      [CO.phone, CO.email, CO.website].map(esc).join("<br>") + "</div></div>" +
      '<div class="ep-bar"><span>ESTIMATE</span>' + esc(barTitle(s)) + "</div>" +
      '<div class="ep-meta"><div>' + esc(longDate(letterDate(s))) + "<br><br><b>" + esc(s.f.customer || "Customer name") + "</b><br>" + esc(s.f.address || "Service address") + (s.f.email ? "<br>" + esc(s.f.email) : "") +
      '</div><div class="r">Estimate no. ' + esc(estNo(s)) + "<br>Work order " + esc(woOf(s) || "—") + "<br>" + (free ? "Included with your package" : "Prices good until the date on each option") + "</div></div>" +
      "<p>Dear " + esc(s.f.customer || "Customer") + ",</p><p>" + esc(introOf(s)) + '</p><div class="ep-h4">Your options</div><div class="ep-cards n' + act.length + '">';
    act.forEach(function (t) {
      var col = TIER_COLOR[t.id], p = priceOf(s, t.id), isC = c === t.id, other = c && !isC;
      var mark = isC ? "check" : (other && !free ? "x" : "");
      h += '<div class="ep-card ep-' + t.id + '">' + (t.badge ? '<span class="ep-pop">' + t.badge + "</span>" : "") +
        (mark ? '<div class="ep-wmk ' + mark + '"></div>' : "") +
        '<img class="ep-wm" src="' + IMG(t.id, "../assets/est/wm-" + t.id + ".png") + '" alt="' + esc(t.name) + '"><div class="ep-meter">' + [0, 1, 2].map(function (i) { return '<span style="background:' + (i < t.level ? col.bar[Math.min(i, col.bar.length - 1)] : "#E3E8EF") + '"></span>'; }).join("") +
        '</div><div class="ep-lvl" style="color:' + (t.id === "advanced" ? col.text : "#5A6878") + '">PROTECTION LEVEL ' + t.level + ' OF 3</div><div class="ep-sub">' + esc(s.tiers[t.id].title) + "</div><ul>" + bulletsOf(s, t.id).map(bulletHTML).join("") + '</ul><div class="ep-p">';
      if (free && isC) h += '<span class="ep-incl">INCLUDED</span><div class="ep-gu">Value <s>' + money(p) + "</s> · Included with your package</div>";
      else if (free && !isC) h += '<span class="ep-nsel">NOT SELECTED</span>';
      else h += (p ? money(p) : "$—") + '<div class="ep-gu"' + (p >= R.threshold ? ' style="color:#8E0E12"' : "") + ">" + (p ? "Price good until " + shortDate(goodUntil(s, t.id)) + " (" + daysFor(p) + " days)" : "") + "</div>";
      h += "</div></div>";
    });
    h += "</div>";
    if (e.hepaNote && tierOn(s, "advanced")) { var hn = window.EST_HEPA_NOTE.split("|"); h += '<div class="ep-imp"><b>' + esc(hn[0]) + "</b> " + esc(hn[1]) + "</div>"; }
    var inc = s.included.filter(function (x) { return x.on; }).map(function (x) { return esc(x.t); });
    if (inc.length) h += '<div class="ep-h4">Included with every option</div><p>' + inc.join(" &nbsp;•&nbsp; ") + "</p>";
    h += '<div class="ep-fine">This is an estimate based on our visit, not a final contract. Each price is good until the date shown on that option: ' + R.longDays + " days for options under " + money(R.threshold) + " and " + R.shortDays +
      " days for options of " + money(R.threshold) + " or more. The final price may change if we find conditions that could not be seen during our visit; any change will be reviewed with you before work begins.</div>";
    h += '<div class="ep-bottom"><div class="ep-sig">Prepared by,<br>' + (s.sigs.tech ? '<img src="' + s.sigs.tech + '" alt="">' : '<div style="height:30px"></div>') + '<div class="ln"><b>Service Technician</b><br>' + esc(signedAt(s)) + "</div></div>" +
      '<div class="ep-ack"><div class="t">CUSTOMER SELECTION</div>' + esc(selectionText(s)).replace("green check mark", '<b style="color:#1E7A46">green check mark</b>') +
      '<div class="sl"><div class="a">' + (s.sigs.cust ? '<img src="' + s.sigs.cust + '" alt="">' : '<div style="height:24px"></div>') + '<div class="line"><span>Customer signature</span></div></div><div class="a"><div class="nm">' + esc(c ? signerName(s) : "") + '</div><div class="line"><span>' + (c ? "Printed name" : "Option chosen") + "</span><span>" + (c ? shortDate(letterDate(s)) : "Date") + "</span></div></div></div>" +
      '<table class="ep-pay">' + payRows(s).map(function (r) {
        if (r[2] === "note") return '<tr><td colspan="2" class="note">' + esc(r[0]) + "</td></tr>";
        return "<tr><td" + (r[2] === "bold" ? ' class="b"' : "") + ">" + esc(r[0]) + '</td><td class="r' + (r[2] === "green" ? " g" : "") + '">' + esc(r[1]) + "</td></tr>";
      }).join("") + "</table></div></div>";
    h += '<div class="ep-foot"><span>' + esc(CO.name) + " • Estimate no. " + esc(estNo(s)) + " • " + esc(barTitle(s).replace(": YOUR OPTIONS", "")) + "</span><span>Page 1</span></div></div>";
    return h;
  }
  var pvT;
  function preview() {
    clearTimeout(pvT);
    pvT = setTimeout(function () {
      var box = $("#est-pv"); if (!box) return;
      box.innerHTML = letterHTML(state);
      var wrap = box.parentNode, k = Math.min(1, (wrap.clientWidth - 16) / 816);
      box.style.transform = "scale(" + k + ")";
      wrap.style.height = (box.firstChild ? box.firstChild.offsetHeight * k + 16 : 0) + "px";
    }, 120);
  }
  window.addEventListener("resize", preview);

  /* ---------- signatures (time stamp when the tech signs) ---------- */
  function bindSigs() {
    $$("canvas[data-sig]").forEach(function (cv) {
      var id = cv.dataset.sig, ctx = cv.getContext("2d"), drawing = false, last = null;
      function size() {
        var r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
        cv.width = r.width * dpr; cv.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#0B2A4A";
        if (state.sigs[id]) { var img = new Image(); img.onload = function () { ctx.drawImage(img, 0, 0, r.width, r.height); }; img.src = state.sigs[id]; }
      }
      function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
      cv.addEventListener("pointerdown", function (e) { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); cv.parentNode.classList.add("signed"); });
      cv.addEventListener("pointermove", function (e) { if (!drawing) return; var p = pos(e); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; });
      function end() {
        if (!drawing) return; drawing = false;
        state.sigs[id] = cv.toDataURL("image/png");
        if (!state.sigAt[id]) state.sigAt[id] = Date.now();
        save(); preview();
      }
      cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
      if (state.sigs[id]) cv.parentNode.classList.add("signed");
      size();
    });
  }

  /* ---------- messages / confirm ---------- */
  var msgT;
  function say(t, ok) { var m = $("#est-msg"); if (!m) return; m.textContent = t; m.style.color = ok ? "#1E7A46" : "#B42318"; m.style.opacity = 1; clearTimeout(msgT); msgT = setTimeout(function () { m.style.opacity = 0; }, 5000); }
  var modal = document.createElement("div"); modal.className = "cl-modal"; modal.hidden = true;
  modal.innerHTML = '<div class="cl-modal-card" role="alertdialog" aria-modal="true"><div class="cl-modal-icon">!</div><h3></h3><p class="nt-modal-text"></p><div class="cl-modal-btns"><button type="button" class="cl-action secondary" data-ans="no">Cancel</button><button type="button" class="cl-action danger-solid" data-ans="yes"></button></div></div>';
  document.body.appendChild(modal);
  function ask(title, text, yes) {
    return new Promise(function (res) {
      modal.querySelector("h3").textContent = title; modal.querySelector(".nt-modal-text").textContent = text; modal.querySelector('[data-ans="yes"]').textContent = yes;
      modal.hidden = false;
      modal.onclick = function (e) { var b = e.target.closest("[data-ans]"); if (!b && e.target !== modal) return; modal.hidden = true; res(!!b && b.dataset.ans === "yes"); };
    });
  }

  /* ---------- checks ---------- */
  function missing(needEmail) {
    var f = state.f, m = [];
    if (!(f.customer || "").trim()) m.push("Customer name");
    if (!(f.address || "").trim()) m.push("Service address");
    if (!f.equip) m.push("Equipment");
    else {
      if (!sizeOf(state)) m.push("Size");
      var act = activeTiers(state);
      if (act.length < 2 && !isFree(state)) m.push("At least 2 options");
      act.forEach(function (t) { if (!priceOf(state, t.id)) m.push(t.name + " price"); });
      if (state.freeOn && freeAllowed(state)) {
        if (!(num(state.pkgTotal) > R.packageMin)) m.push("Package total over " + money(R.packageMin));
        if (!state.freeTier) m.push("Which option is included");
      }
      if (!isFree(state) && !state.pick && !state.notReady) m.push("Customer’s choice (or tap “Not ready”)");
      if (chosen(state) && !state.sigs.cust) m.push("Customer signature");
      if (chosen(state) && !isFree(state) && depAmount(state) > 0) {
        if (!state.dep.status) m.push("Deposit: tap “Deposit received” or “Not collected today”");
        else if (state.dep.status === "received" && state.dep.method !== "cash" && !(state.dep.ref || "").trim()) m.push(state.dep.method === "check" ? "Check #" : "InvoiceASAP receipt #");
      }
    }
    if (!state.sigs.tech) m.push("Technician signature");
    if (needEmail && !/^\S+@\S+\.\S+$/.test((f.email || "").trim())) m.push("Customer email");
    var box = $("#est-missing");
    if (m.length) { box.innerHTML = "<strong>Please finish these first:</strong><ul>" + m.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; box.hidden = false; box.scrollIntoView({ behavior: "smooth", block: "center" }); }
    else box.hidden = true;
    return !m.length;
  }

  /* ---------- PDF ---------- */
  var imgCache = {};
  function loadImg(src, asJpeg) {
    return new Promise(function (res) {
      if (imgCache[src]) return res(imgCache[src]);
      var i = new Image();
      i.onload = function () {
        var c = document.createElement("canvas"); c.width = i.width; c.height = i.height; var x = c.getContext("2d");
        if (asJpeg) { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
        x.drawImage(i, 0, 0);
        try { imgCache[src] = { d: c.toDataURL(asJpeg ? "image/jpeg" : "image/png", 0.9), w: i.width, h: i.height }; res(imgCache[src]); } catch (err) { res(null); }
      };
      i.onerror = function () { res(null); }; i.src = src;
    });
  }
  /* PDF = a picture of the on-screen preview page, so it looks exactly like the screen. */
  function waitImgs(el) {
    return Promise.all(Array.prototype.map.call(el.querySelectorAll("img"), function (im) {
      return im.complete ? null : new Promise(function (r) { im.onload = im.onerror = r; });
    }));
  }
  function withTimeout(p, ms) {
    return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(new Error("timeout")); }, ms); })]);
  }
  function buildPDF() {
    if (!window.jspdf) return Promise.reject(new Error("no pdf"));
    if (!window.html2canvas) return buildVectorPDF();
    var host = document.createElement("div");
    host.setAttribute("aria-hidden", "true");
    host.style.cssText = "position:fixed;left:-10000px;top:0;width:816px;background:#fff;pointer-events:none";
    host.innerHTML = letterHTML(state);
    document.body.appendChild(host);
    var page = host.firstChild; page.style.boxShadow = "none";
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return Promise.all([fonts, waitImgs(host)]).then(function () {
      return window.html2canvas(page, { scale: 2, backgroundColor: "#ffffff", logging: false, useCORS: true, width: 816, windowWidth: 816, scrollX: 0, scrollY: 0 });
    }).then(function (cv) {
      host.remove();
      var doc = new window.jspdf.jsPDF({ unit: "pt", format: "letter", compress: true });
      doc.setProperties({ title: "Estimate " + estNo(state), author: CO.name, subject: barTitle(state) });
      var PW = 612, PH = 792, pagePx = Math.round(cv.width * PH / PW);
      if (cv.height <= pagePx * 1.12) {
        // one page: fit the whole letter on it
        var h = PW * cv.height / cv.width, w = PW;
        if (h > PH) { w = PW * PH / h; h = PH; }
        doc.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", (PW - w) / 2, 0, w, h, undefined, "FAST");
      } else {
        // long estimate: cut into letter-size pages
        for (var y0 = 0, n = 0; y0 < cv.height; y0 += pagePx, n++) {
          var sh = Math.min(pagePx, cv.height - y0), sl = document.createElement("canvas");
          sl.width = cv.width; sl.height = sh;
          var g = sl.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, sl.width, sh); g.drawImage(cv, 0, y0, cv.width, sh, 0, 0, cv.width, sh);
          if (n) doc.addPage();
          doc.addImage(sl.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, PW, PW * sh / cv.width, undefined, "FAST");
        }
      }
      return doc;
    }, function () { host.remove(); return buildVectorPDF(); });
  }
  function buildVectorPDF() {
    if (!window.jspdf) return Promise.reject(new Error("no pdf"));
    var s = state, e = equipOf(s);
    return Promise.all([loadImg(IMG("logo", "../assets/airtech-logo-navy.png"), true), loadImg(IMG("standard", "../assets/est/wm-standard.png")), loadImg(IMG("plus", "../assets/est/wm-plus.png")), loadImg(IMG("advanced", "../assets/est/wm-advanced.png")), loadImg(IMG("stamp", "../assets/est/stamp-included.png"))]).then(function (im) {
      var logo = im[0], wm = { standard: im[1], plus: im[2], advanced: im[3] }, stamp = im[4];
      var doc = new window.jspdf.jsPDF({ unit: "pt", format: "letter" });
      var PW = 612, PH = 792, M = 40, W = PW - 2 * M, y = 0, BOT = PH - 30, NAVY = [11, 42, 74], INK = [30, 41, 55], GRAY = [90, 104, 120];
      function color(c) { doc.setTextColor(c[0], c[1], c[2]); }
      function need(h) { if (y + h > BOT) { doc.addPage(); y = 44; } }
      function para(t, o) {
        o = o || {}; doc.setFont("helvetica", o.bold ? "bold" : o.italic ? "italic" : "normal"); doc.setFontSize(o.size || 9.5); color(o.color || INK);
        var ls = doc.splitTextToSize(t, o.w || W), lh = (o.size || 9.5) * 1.36;
        ls.forEach(function (l) { need(lh); doc.text(l, o.x || M, y + (o.size || 9.5)); y += lh; });
        y += o.after == null ? 5 : o.after;
      }
      // letterhead
      y = 32;
      if (logo) doc.addImage(logo.d, "JPEG", M, y, 46 * logo.w / logo.h, 46, "logo", "FAST");
      doc.setFont("helvetica", "bold"); doc.setFontSize(17); color(NAVY); doc.text(CO.name, M + 66, y + 18);
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); color(GRAY); doc.text(TAGLINE, M + 66, y + 31);
      if (CO.license) { doc.setFont("helvetica", "bold"); doc.setFontSize(8.2); color(NAVY); doc.text(CO.license, M + 66, y + 43); }
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); color(NAVY);
      [CO.phone, CO.email, CO.website].forEach(function (t, i) { doc.text(t, PW - M, y + 10 + i * 12, { align: "right" }); });
      y += 54; doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]); doc.setLineWidth(2); doc.line(M, y, PW - M, y);
      y += 9; doc.setFillColor(28, 95, 184); doc.rect(M, y, W, 22, "F");
      doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(7.5); doc.text("ESTIMATE", M + 9, y + 14);
      doc.setFontSize(11); doc.text(barTitle(s), M + 62, y + 15); y += 32;
      // meta
      var top = y; doc.setFont("helvetica", "normal"); doc.setFontSize(9.3); color(INK);
      doc.text(longDate(letterDate(s)), M, y + 9);
      doc.setFont("helvetica", "bold"); doc.text(s.f.customer || "", M, y + 30);
      doc.setFont("helvetica", "normal"); doc.text(s.f.address || "", M, y + 42); if (s.f.email) doc.text(s.f.email, M, y + 54);
      color(NAVY); doc.text("Estimate no. " + estNo(s), PW - M, y + 9, { align: "right" }); doc.text("Work order " + (woOf(s) || "—"), PW - M, y + 21, { align: "right" });
      doc.text(isFree(s) ? "Included with your package" : "Prices good until the date on each option", PW - M, y + 33, { align: "right" });
      y = top + (s.f.email ? 64 : 52);
      para("Dear " + (s.f.customer || "Customer") + ",", { after: 2 }); para(introOf(s), { after: 4 });
      para("YOUR OPTIONS", { bold: true, size: 8.6, color: NAVY, after: 4 });
      // cards
      var act = activeTiers(s), n = act.length, gap = 8, cw = (W - gap * (n - 1)) / n, c = chosen(s), free = isFree(s);
      doc.setFontSize(7.9);
      var meas = act.map(function (t) {
        doc.setFont("helvetica", "bold"); doc.setFontSize(8.6); var sub = doc.splitTextToSize(s.tiers[t.id].title || "", cw - 16);
        doc.setFontSize(7.9);
        var bl = bulletsOf(s, t.id).map(function (b) { var bold = /^\*\*.*\*\*$/.test(b); doc.setFont("helvetica", bold ? "bold" : "normal"); return { bold: bold, lines: doc.splitTextToSize(b.replace(/^\*\*|\*\*$/g, ""), cw - 26) }; });
        var wmH = t.id === "advanced" ? 36 : t.id === "plus" ? 30 : 27;
        var h = 10 + wmH + 18 + sub.length * 11 + 4 + bl.reduce(function (a, b) { return a + b.lines.length * 10 + 2; }, 0);
        return { sub: sub, bl: bl, wmH: wmH, h: h };
      });
      var priceH = 40, ch = Math.max.apply(null, meas.map(function (m) { return m.h; })) + priceH;
      need(ch + 12); var cy = y + 6; var cardsMid = cy + ch * 0.5, cardsPage = doc.getNumberOfPages();
      act.forEach(function (t, i) {
        var x = M + i * (cw + gap), col = TIER_COLOR[t.id], m = meas[i], p = priceOf(s, t.id), isC = c === t.id, other = c && !isC;
        doc.setFillColor(col.rgbBg[0], col.rgbBg[1], col.rgbBg[2]); doc.setDrawColor(col.rgbLine[0], col.rgbLine[1], col.rgbLine[2]); doc.setLineWidth(1.6);
        doc.roundedRect(x, cy, cw, ch, 5, 5, "FD");
        // watermark: green check (chosen) / gray X (others)
        var mk = isC ? "check" : (other && !free ? "x" : "");
        if (mk) {
          doc.saveGraphicsState(); var op = mk === "check" ? 0.24 : 0.16; doc.setGState(new doc.GState({ opacity: op, "stroke-opacity": op }));
          var cx = x + cw / 2, cyy = cy + ch / 2, r = Math.min(cw, ch) * 0.36;
          doc.setLineCap("round"); doc.setLineJoin("round");
          if (mk === "check") { doc.setDrawColor(30, 158, 90); doc.setLineWidth(r * 0.26); doc.lines([[r * 0.45, r * 0.45], [r * 0.95, -r * 1.0]], cx - r * 0.7, cyy + r * 0.05); }
          else { doc.setDrawColor(107, 119, 133); doc.setLineWidth(r * 0.22); doc.line(cx - r * 0.75, cyy - r * 0.75, cx + r * 0.75, cyy + r * 0.75); doc.line(cx + r * 0.75, cyy - r * 0.75, cx - r * 0.75, cyy + r * 0.75); }
          doc.restoreGraphicsState();
        }
        var yy = cy + 9, w0 = wm[t.id];
        if (w0) doc.addImage(w0.d, "PNG", x + 6, yy, m.wmH * w0.w / w0.h, m.wmH, "wm-" + t.id, "FAST");
        yy += m.wmH + 3;
        for (var k = 0; k < 3; k++) {
          var mc = k < t.level ? col.meter[Math.min(k, col.meter.length - 1)] : [227, 232, 239];
          doc.setFillColor(mc[0], mc[1], mc[2]); doc.roundedRect(x + 9 + k * 20, yy, 17, 4, 2, 2, "F");
        }
        yy += 12; doc.setFont("helvetica", "bold"); doc.setFontSize(6.4); color(t.id === "advanced" ? [142, 14, 18] : GRAY); doc.text("PROTECTION LEVEL " + t.level + " OF 3", x + 9, yy);
        yy += 10; doc.setFontSize(8.6); color(NAVY); m.sub.forEach(function (l) { doc.text(l, x + 9, yy + 7); yy += 11; });
        yy += 3; doc.setFontSize(7.9);
        m.bl.forEach(function (b) {
          doc.setFont("helvetica", b.bold ? "bold" : "normal"); color(INK); doc.text("•", x + 11, yy + 7);
          b.lines.forEach(function (l) { doc.text(l, x + 19, yy + 7); yy += 10; }); yy += 2;
        });
        // price block
        var py = cy + ch - priceH + 4;
        doc.setDrawColor(227, 232, 239); doc.setLineWidth(0.6); doc.line(x + 9, py, x + cw - 9, py);
        if (free && isC) {
          doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.setTextColor(30, 122, 70); doc.text("INCLUDED", x + 9, py + 20);
          doc.setFontSize(6.8); color(GRAY); var vt = "Value " + money(p); doc.text(vt, x + 9, py + 32);
          var vw = doc.getTextWidth("Value "), pw = doc.getTextWidth(money(p)); doc.setDrawColor(138, 150, 163); doc.setLineWidth(0.6); doc.line(x + 9 + vw, py + 29.6, x + 9 + vw + pw, py + 29.6);
          doc.text(" · Included with your package", x + 9 + doc.getTextWidth(vt), py + 32);
        } else if (free && !isC) {
          doc.setFont("helvetica", "bold"); doc.setFontSize(14); doc.setTextColor(200, 205, 212); doc.text("NOT SELECTED", x + 9, py + 22);
        } else {
          doc.setFont("helvetica", "bold"); doc.setFontSize(16); color(NAVY); doc.text(p ? money(p) : "$—", x + 9, py + 20);
          if (p) { doc.setFontSize(6.8); color(p >= R.threshold ? [142, 14, 18] : GRAY); doc.text("Price good until " + shortDate(goodUntil(s, t.id)) + " (" + daysFor(p) + " days)", x + 9, py + 32); }
        }
        // POPULAR badge
        if (t.badge) {
          doc.setFont("helvetica", "bold"); doc.setFontSize(6.8); var bw = doc.getTextWidth(t.badge) + 16;
          doc.setFillColor(255, 246, 204); doc.setDrawColor(224, 168, 0); doc.setLineWidth(0.9);
          doc.roundedRect(x + cw / 2 - bw / 2, cy - 7, bw, 13, 6.5, 6.5, "FD"); doc.setTextColor(122, 82, 0); doc.text(t.badge, x + cw / 2, cy + 2, { align: "center" });
        }
      });
      y = cy + ch + 6;
      if (e.hepaNote && tierOn(s, "advanced")) {
        var hn = window.EST_HEPA_NOTE.split("|"); doc.setFontSize(7.8);
        doc.setFont("helvetica", "bold"); var hb = doc.splitTextToSize(hn[0], W - 20);
        doc.setFont("helvetica", "normal"); var hl = doc.splitTextToSize(hn[1], W - 20), hh = (hb.length + hl.length) * 10 + 10;
        need(hh + 6); doc.setFillColor(234, 241, 250); doc.setDrawColor(28, 95, 184); doc.setLineWidth(1); doc.rect(M, y, W, hh, "FD"); doc.setFillColor(28, 95, 184); doc.rect(M, y, 4, hh, "F");
        color(NAVY); var hy = y + 13;
        doc.setFont("helvetica", "bold"); hb.forEach(function (l) { doc.text(l, M + 12, hy); hy += 10; });
        doc.setFont("helvetica", "normal"); hl.forEach(function (l) { doc.text(l, M + 12, hy); hy += 10; });
        y += hh + 6;
      }
      var inc = s.included.filter(function (x) { return x.on; }).map(function (x) { return x.t; });
      if (inc.length) { para("INCLUDED WITH EVERY OPTION", { bold: true, size: 8.4, color: NAVY, after: 2 }); para(inc.join("   •   "), { size: 8.8, after: 4 }); }
      para("This is an estimate based on our visit, not a final contract. Each price is good until the date shown on that option: " + R.longDays + " days for options under " + money(R.threshold) + " and " + R.shortDays + " days for options of " + money(R.threshold) +
        " or more. The final price may change if we find conditions that could not be seen during our visit; any change will be reviewed with you before work begins.", { italic: true, size: 7.2, color: [70, 82, 98], after: 5 });
      // bottom: tech signature + customer selection
      var rows = payRows(s), bx = M + W * 0.4, bw2 = W * 0.6;
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.6); var st = doc.splitTextToSize(selectionText(s), bw2 - 20);
      var rowsH = rows.reduce(function (a, r) { doc.setFontSize(7.8); return a + doc.splitTextToSize(r[0], bw2 - 100).length * 9.6 + 5; }, 0);
      var boxH = 76 + st.length * 11 + rowsH;
      need(boxH); var by = y;
      doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]); doc.setLineWidth(1); doc.rect(bx, by, bw2, boxH);
      var yy2 = by + 14; doc.setFont("helvetica", "bold"); doc.setFontSize(8.8); color(NAVY); doc.text("CUSTOMER SELECTION", bx + 10, yy2);
      yy2 += 6; doc.setFont("helvetica", "normal"); doc.setFontSize(8.6); color(INK); st.forEach(function (l) { yy2 += 11; doc.text(l, bx + 10, yy2); });
      yy2 += 6; var sy = yy2 + 30;
      if (s.sigs.cust && c) doc.addImage(s.sigs.cust, "PNG", bx + 10, yy2, 110, 30, undefined, "FAST");
      doc.setDrawColor(154, 166, 180); doc.setLineWidth(0.6); doc.line(bx + 10, sy, bx + bw2 * 0.48, sy); doc.line(bx + bw2 * 0.55, sy, bx + bw2 - 10, sy);
      doc.setFontSize(9); color(INK); if (c) doc.text(signerName(s), bx + bw2 * 0.55, sy - 4, { maxWidth: bw2 * 0.43 });
      doc.setFontSize(7.2); color(GRAY); doc.text("Customer signature", bx + 10, sy + 9); doc.text(c ? "Printed name" : "Option chosen", bx + bw2 * 0.55, sy + 9);
      doc.text(c ? shortDate(letterDate(s)) : "Date", bx + bw2 - 10, sy + 9, { align: "right" });
      var ry = sy + 16;
      rows.forEach(function (r) {
        doc.setFontSize(7.8); doc.setFont("helvetica", r[2] === "bold" ? "bold" : "normal"); color(r[2] === "note" ? GRAY : INK);
        var ls = doc.splitTextToSize(r[0], r[2] === "note" ? bw2 - 20 : bw2 - 100);
        ls.forEach(function (l, i) { doc.text(l, bx + 12, ry + 8 + i * 9.6); });
        if (r[1]) { doc.setFont("helvetica", "bold"); color(r[2] === "green" ? [30, 122, 70] : INK); doc.text(r[1], bx + bw2 - 12, ry + 8, { align: "right" }); }
        ry += ls.length * 9.6 + 5; doc.setDrawColor(227, 232, 239); doc.setLineWidth(0.5); doc.line(bx + 10, ry - 2, bx + bw2 - 10, ry - 2);
      });
      // prepared by
      var ty = by + boxH - 52;
      doc.setFont("helvetica", "normal"); doc.setFontSize(9); color(INK); doc.text("Prepared by,", M, ty - 30);
      if (s.sigs.tech) doc.addImage(s.sigs.tech, "PNG", M, ty - 26, 100, 26, undefined, "FAST");
      doc.setDrawColor(154, 166, 180); doc.setLineWidth(0.6); doc.line(M, ty + 2, M + W * 0.36, ty + 2);
      doc.setFont("helvetica", "bold"); color(NAVY); doc.text("Service Technician", M, ty + 14);
      doc.setFont("helvetica", "normal"); color(INK); doc.text(signedAt(s), M, ty + 26);
      y = by + boxH + 6;
      // INCLUDED stamp
      if (free && stamp) {
        var sw = 330, sh = sw * stamp.h / stamp.w;
        doc.setPage(cardsPage); doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: 0.85 })); doc.addImage(stamp.d, "PNG", PW / 2 - sw / 2, cardsMid - sh / 2 + 8, sw, sh, "stamp", "FAST"); doc.restoreGraphicsState();
      }
      var np = doc.getNumberOfPages();
      for (var i = 1; i <= np; i++) {
        doc.setPage(i); doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); color([122, 134, 148]);
        doc.text(CO.name + "  •  Estimate no. " + estNo(s) + "  •  " + barTitle(s).replace(": YOUR OPTIONS", ""), M, PH - 22);
        doc.text("Page " + i + " of " + np, PW - M, PH - 16, { align: "right" });
      }
      return doc;
    });
  }
  function plainText(s) {
    var e = equipOf(s), L = [], c = chosen(s);
    L.push(CO.name, TAGLINE, CO.license || "", [CO.phone, CO.email, CO.website].join(" | "), "");
    L.push("ESTIMATE: " + barTitle(s), "Estimate no. " + estNo(s) + "   |   Work order " + woOf(s), longDate(letterDate(s)), "", s.f.customer || "", s.f.address || "", "");
    L.push("Dear " + (s.f.customer || "Customer") + ",", "", introOf(s), "");
    activeTiers(s).forEach(function (t) {
      var p = priceOf(s, t.id), isC = c === t.id;
      L.push((isC ? "[✓] " : "[ ] ") + tierName(t.id).toUpperCase() + (t.badge ? " (" + t.badge + ")" : "") + ": " + s.tiers[t.id].title);
      bulletsOf(s, t.id).forEach(function (b) { L.push("   • " + b.replace(/\*\*/g, "")); });
      if (isFree(s)) L.push("   " + (isC ? "INCLUDED (value " + money(p) + ")" : "NOT SELECTED"));
      else L.push("   " + money(p) + " — price good until " + shortDate(goodUntil(s, t.id)) + " (" + daysFor(p) + " days)");
      L.push("");
    });
    if (e && e.hepaNote && tierOn(s, "advanced")) L.push(window.EST_HEPA_NOTE.replace("|", " "), "");
    var inc = s.included.filter(function (x) { return x.on; }).map(function (x) { return x.t; });
    if (inc.length) L.push("Included with every option: " + inc.join(", "), "");
    L.push("CUSTOMER SELECTION", selectionText(s).replace("marked with the green check mark above", "marked [✓] above"));
    payRows(s).forEach(function (r) { L.push("  " + r[0] + (r[1] ? ": " + r[1] : "")); });
    L.push("", "Prepared by: Service Technician. " + signedAt(s));
    return L.join("\n");
  }
  function mailSubject() { var e = equipOf(state); return CO.name + " Estimate " + estNo(state) + (e ? " - " + e.name : "") + (state.f.address ? " - " + state.f.address : ""); }
  function coverNote(s) {
    var e = equipOf(s), L = [];
    L.push("Dear " + (s.f.customer || "Customer") + ",", "");
    L.push("Thank you for choosing " + CO.name + ". Attached is your estimate " + estNo(s) + (e ? " for your " + e.name.toLowerCase() : "") + (s.f.address ? " at " + s.f.address : "") + ".", "");
    L.push("It shows each option side by side, what is included, and the date each price is good until.", "");
    L.push("When you are ready, reply to this email with the option you choose, or call us at " + CO.phone + " to schedule.", "");
    L.push("Thank you,", CO.name, [CO.phone, CO.email, CO.website].join(" | "));
    return L.join("\n");
  }
  function sharePDF(file, title, text, how) {
    var data = { files: [file], title: title, text: text };
    function done() { logSent(how); say("Sent. Saved in Estimate history.", true); }
    function fail(err) { if (err && err.name !== "AbortError") say("Couldn’t open the share menu. Try Download PDF."); }
    return navigator.share(data).then(done, function (err) {
      // Safari needs a fresh tap when making the PDF took a moment
      if (err && err.name === "NotAllowedError") return ask("Your PDF is ready", "Tap Send to choose Mail, Messages or another app.", "Send").then(function (y) { if (y) return navigator.share(data).then(done, fail); });
      fail(err);
    });
  }
  function fileName() { var e = equipOf(state); return "AIRTECH Estimate " + estNo(state) + " - " + (e ? e.name : "Equipment") + " - " + (state.f.customer || "Customer").replace(/[^\w \-]/g, "") + ".pdf"; }
  function logSent(how) {
    if (!state.estNo) state.estNo = estNo(state);
    state.sent.push({ how: how, at: Date.now() });
    var hist = read(HIST, []).filter(function (n) { return n.id !== state.id; }); hist.unshift(JSON.parse(JSON.stringify(state)));
    if (!write(HIST, hist)) { hist.pop(); write(HIST, hist); }
    save(); var old = $("#est-history"); if (old) old.outerHTML = historyHTML();
  }
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    return new Promise(function (res, rej) { var ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} document.body.removeChild(ta); ok ? res() : rej(); });
  }
  function act(a) {
    if (a === "new") return ask("Start a new estimate?", "The form is cleared. Estimates you already sent stay in Estimate history.", "Start new").then(function (y) { if (!y) return; state = blank(); write(DRAFT, state); render(); window.scrollTo(0, 0); });
    if (a === "delete") return ask("Delete this estimate?", "This erases everything on this estimate, including signatures, and removes it from Estimate history on this device.", "Yes, delete")
      .then(function (y) { return y && ask("Are you absolutely sure?", "This cannot be undone.", "Delete permanently"); })
      .then(function (y) { if (!y) return; write(HIST, read(HIST, []).filter(function (n) { return n.id !== state.id; })); state = blank(); write(DRAFT, state); render(); window.scrollTo(0, 0); });
    if (!missing(a === "mail")) return;
    if (a === "copy") return copyText(plainText(state)).then(function () { say("Estimate copied.", true); logSent("Copied"); }, function () { say("Couldn’t copy. Use Download PDF."); });
    var to = (state.f.email || "").trim();
    if (a === "mail") copyText(to).catch(function () {}); // so the customer's email can be pasted into the To field
    say("Making the PDF…", true);
    withTimeout(buildPDF(), 25000).then(function (doc) {
      var name = fileName(), blob = doc.output("blob"), file = null; try { file = new File([blob], name, { type: "application/pdf" }); } catch (e) {}
      var canShare = file && navigator.canShare && navigator.canShare({ files: [file] });
      if (a === "share" && canShare) return sharePDF(file, "Estimate " + estNo(state), "Your estimate from " + CO.name + ".", "PDF sent");
      if (a === "mail" && canShare) { say("Pick Mail. The PDF is attached; " + to + " is copied, paste it in To.", true); return sharePDF(file, mailSubject(), coverNote(state), "Emailed (PDF attached)"); }
      doc.save(name);
      if (a === "mail") {
        logSent("Emailed (PDF downloaded)");
        say("PDF saved to Downloads. Drag it into the email that just opened.", true);
        setTimeout(function () { location.href = "mailto:" + encodeURIComponent(to) + "?subject=" + encodeURIComponent(mailSubject()) + "&body=" + encodeURIComponent(coverNote(state)); }, 600);
        return;
      }
      logSent("PDF downloaded"); say(a === "share" ? "This device can’t attach files directly, so the PDF was downloaded." : "PDF downloaded.", true);
    }, function () { say("Couldn’t make the PDF. Reload the page and try again."); });
  }

  /* ---------- events ---------- */
  root.addEventListener("click", function (ev) {
    var b = ev.target.closest("button, [data-act]"); if (!b) return;
    var d = b.dataset;
    if (d.equip) {
      var go = function () { applyEquip(d.equip); save(); render("#est-root .nt-step:nth-of-type(2)"); };
      return (state.f.equip && state.f.equip !== d.equip && activeTiers(state).some(function (t) { return priceOf(state, t.id); }))
        ? ask("Change equipment?", "The options and prices on this estimate will be replaced.", "Change").then(function (y) { if (y) go(); }) : go();
    }
    if (d.set === "size") { state.f.size = d.v; if (d.v !== "Other") fillPrices(); applyModel(); save(); return render(); }
    if (d.set === "loc") { state.f.loc = d.v; save(); $$('[data-set="loc"]').forEach(function (x) { x.classList.toggle("on", x === b); }); return preview(); }
    if (d.inc != null) { var it = state.included[+d.inc]; it.on = !it.on; b.classList.toggle("on", it.on); save(); return preview(); }
    if (d.addincbtn != null) { var ii = $("[data-addinc]"), v = (ii.value || "").trim(); if (v) { state.included.push({ t: v, on: true }); save(); render(); } return; }
    if (d.pick) { state.pick = d.pick; state.notReady = false; if (state.dep.mode && !state.dep.status) state.dep.mode = ""; save(); return render(); }
    if (d.notready != null) { state.notReady = !state.notReady; if (state.notReady) state.pick = ""; save(); return render(); }
    if (d.freetier) { state.freeTier = d.freetier; save(); return render(); }
    if (d.depmode) { state.dep.mode = d.depmode; state.dep.status = ""; state.dep.amount = ""; save(); return render("#est-dep"); }
    if (d.depmethod) { state.dep.method = d.depmethod; save(); return render("#est-dep"); }
    if (d.depstatus) { state.dep.status = state.dep.status === d.depstatus ? "" : d.depstatus; if (state.dep.status === "received") state.dep.at = Date.now(); save(); return render("#est-dep"); }
    if (d.copyopen != null) {
      var amt = depAmount(state).toFixed(2);
      copyText(amt).then(function () { say("Deposit amount " + money(depAmount(state), true) + " copied. Paste it in InvoiceASAP.", true); }, function () { say("Couldn’t copy; the amount is " + money(depAmount(state), true) + "."); });
      window.open(R.invoiceAsapUrl, "_blank"); return;
    }
    if (d.clear) { var cv = $('canvas[data-sig="' + d.clear + '"]'); cv.getContext("2d").clearRect(0, 0, cv.width, cv.height); cv.parentNode.classList.remove("signed"); delete state.sigs[d.clear]; delete state.sigAt[d.clear]; save(); return preview(); }
    if (d.act) return act(d.act);
    if (d.open) {
      var n = read(HIST, []).filter(function (x) { return x.id === d.open; })[0]; if (!n) return;
      return ask("Open this estimate?", "It replaces what’s on the form now.", "Open").then(function (y) { if (y) { state = n; save(); render(); window.scrollTo(0, 0); } });
    }
    if (d.del) return ask("Delete from history?", "This removes the saved copy from this device. It cannot be undone.", "Delete").then(function (y) { if (!y) return; write(HIST, read(HIST, []).filter(function (x) { return x.id !== d.del; })); $("#est-history").outerHTML = historyHTML(); });
  });
  root.addEventListener("change", function (ev) {
    var el = ev.target, d = el.dataset;
    if (d.ton) { state.tiers[d.ton].on = el.checked; if (!el.checked && state.pick === d.ton) state.pick = ""; if (!el.checked && state.freeTier === d.ton) state.freeTier = ""; save(); return render(); }
    if (d.free != null) { state.freeOn = el.checked; if (!el.checked) state.freeTier = ""; save(); return render(); }
  });
  root.addEventListener("input", function (ev) {
    var el = ev.target, d = el.dataset;
    if (d.f) {
      if (d.f === "customer" && !state.f.custnameEdited) { state.f.custname = el.value; var pn = $('[data-f="custname"]'); if (pn) pn.value = el.value; }
      if (d.f === "custname") state.f.custnameEdited = el.value.trim() !== "" && el.value.trim() !== (state.f.customer || "").trim();
      state.f[d.f] = el.value; if (d.f === "sizeOther") fillPrices(); save(); woHint(); return preview();
    }
    if (d.tt) { state.tiers[d.tt].title = el.value; save(); return preview(); }
    if (d.tb) { state.tiers[d.tb].bullets = el.value; save(); return preview(); }
    if (d.tp) {
      state.tiers[d.tp].price = el.value; state.tiers[d.tp].auto = false;
      var mem = read(PRICES, {}); if (num(el.value)) { mem[priceKey(state, d.tp)] = el.value; write(PRICES, mem); }
      var hint = el.closest(".est-tier").querySelector(".est-hint"), p = num(el.value);
      if (hint) hint.textContent = p ? "Good " + daysFor(p) + " days (until " + shortDate(goodUntil(state, d.tp)) + ")" : "Enter a price";
      save(); return preview();
    }
    if (d.pkg != null) { state.pkgTotal = el.value; save(); return preview(); }
    if (d.depcustom != null) {
      state.dep.custom = el.value; save();
      var big = $(".est-depbox .est-big"), cb = $("[data-copyopen]"), a = depAmount(state);
      if (big) big.textContent = money(a, true); if (cb) cb.textContent = "Copy " + money(a, true) + " & open InvoiceASAP";
      return preview();
    }
    if (d.depamt != null) { state.dep.amount = el.value; save(); return preview(); }
    if (d.depref != null) { state.dep.ref = el.value; save(); return preview(); }
  });

  render();
})();
