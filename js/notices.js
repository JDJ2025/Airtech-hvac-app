/* =========================================================
   AIRTECH HVAC: Professional Notices
   ---------------------------------------------------------
   1. Pick a notice (letters live in js/notices-templates.js)
   2. Fill in the customer, equipment and what was found
      (mostly taps; your own wording can be added anywhere)
   3. Signatures: technician + customer, or "refused / not present"
   4. Live letter preview, then Send PDF / Email / Download / Copy
   Drafts save automatically on this device. Every notice that is
   sent is kept in "Notice history" on this device.
   ========================================================= */
(function () {
  "use strict";
  var root = document.getElementById("notice-root");
  if (!root || !window.NOTICES) return;

  var CO = window.NOTICE_COMPANY, LIST = window.NOTICES, RESP = window.NOTICE_RESPONSES;
  var DRAFT = "airtech_notice_draft", HIST = "airtech_notice_history", TECH = "airtech_notice_tech";
  var LEVEL = {
    danger:   { name: "Safety hazard",  color: "#B42318", rgb: [180, 35, 24] },
    warning:  { name: "Repair needed",  color: "#C4570A", rgb: [196, 87, 10] },
    advisory: { name: "Recommendation", color: "#1C5FB8", rgb: [28, 95, 184] }
  };
  var MAX_PHOTOS = 6;

  /* ---------- helpers ---------- */
  function $(s, el) { return (el || root).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || root).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function isoToday() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function longDate(iso) {
    if (!iso) return "";
    var p = iso.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  }
  function stamp(t) {
    var d = new Date(t);
    return d.toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "2-digit" }) + " " +
      d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }
  function newId() {
    var d = new Date();
    return "N-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds() % 60);
  }
  function tplOf(s) { for (var i = 0; i < LIST.length; i++) if (LIST[i].id === s.tpl) return LIST[i]; return null; }
  function read(k, dflt) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? dflt : v; } catch (e) { return dflt; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function lc(s) { return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; }

  function blank() {
    return {
      id: newId(), tpl: null, created: Date.now(),
      f: { date: isoToday(), tech: read(TECH, ""), service: "Repair / diagnostic call" },
      find: [], did: [], rec: [], read: {}, resp: "", noSign: "", sigs: {}, photos: [], sent: []
    };
  }
  var state = read(DRAFT, null) || blank();
  state.f = state.f || {}; state.read = state.read || {}; state.sigs = state.sigs || {};
  state.photos = state.photos || []; state.sent = state.sent || [];

  var saveTimer;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      if (!write(DRAFT, state)) {
        // Photos are the big part. If the phone is out of room, keep the draft without them.
        var copy = JSON.parse(JSON.stringify(state)); copy.photos = [];
        write(DRAFT, copy);
      }
      if (state.f.tech) write(TECH, state.f.tech);
    }, 250);
  }

  /* ---------- CO chart helpers ---------- */
  var CO_COL = ["#3E9B4F", "#8DB33A", "#E3B505", "#F08A24", "#E4572E", "#C62828", "#8E1B1B", "#4A0D0D"];
  function coRow(s) {
    var v = parseFloat(String((s.read || {}).coroom || "").replace(/[^\d.]/g, ""));
    if (!(v > 0)) return -1;
    var rows = window.CO_LEVELS.rows, k = -1;
    for (var i = 0; i < rows.length; i++) if (v >= rows[i].ppm) k = i;
    return k < 0 ? 0 : k;
  }
  function fmtPPM(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

  /* ---------- work order & notice number ----------
     Work order: what the tech typed, or (if left blank) the customer's
     initials + house number, e.g. Juan DeJesus, 1234 Root St -> JDJ1234.
     Notice no.: work order + N1, N2... (count of notices on that work order). */
  function autoWO(f) {
    var ini = (f.customer || "").split(/[\s\-]+/).map(function (w) {
      w = w.replace(/[^A-Za-z]/g, ""); if (!w) return "";
      return w.charAt(0).toUpperCase() + (w.slice(1).match(/[A-Z]/g) || []).join("");
    }).join("");
    var m = (f.address || "").match(/^\s*(\d+)/);
    return ini + (m ? m[1] : "");
  }
  function woOf(s) { return (s.f.ticket || "").trim() || autoWO(s.f); }
  function noticeNo(s) {
    if (s.noticeNo) return s.noticeNo;
    var wo = woOf(s); if (!wo) return s.id;
    var n = 1 + read(HIST, []).filter(function (h) { return h.id !== s.id && woOf(h) === wo; }).length;
    return wo + "-N" + n;
  }

  /* Who signed: the customer, or someone signing for them */
  function signerName(s) {
    var f = s.f, c = (f.customer || "").trim(), p = (f.custname || "").trim();
    if (!p || p.toLowerCase() === c.toLowerCase()) return c;
    return c ? p + " (on behalf of " + c + ")" : p;
  }

  /* ---------- the letter (one source for preview, text, email and PDF) ---------- */
  function letter(s) {
    var t = tplOf(s); if (!t) return null;
    var f = s.f, out = [], danger = t.level === "danger";
    var equip = (f.equip || t.equip || "equipment");
    var ident = [f.make, f.model ? "model " + f.model : "", f.serial ? "serial " + f.serial : ""].filter(Boolean).join(", ");
    var where = f.loc ? " located in the " + lc(f.loc) : "";
    var visit = longDate(f.date) || "the date of our visit";
    var EQ = lc(equip);
    function q(x) { return String(x).replace(/\{equip\}/g, EQ); }
    s = JSON.parse(JSON.stringify(s)); ["find", "did", "rec"].forEach(function (k) { s[k] = s[k].map(q); });
    t = JSON.parse(JSON.stringify(t)); t.risk = q(t.risk); if (t.safety) t.safety = q(t.safety);

    out.push({ t: "p", text: "On " + visit + ", our service technician" +
      " performed a " + lc(f.service || "service call") + " at " + (f.address || "your property") + ". During this visit, the following condition was identified on the " +
      lc(equip) + where + (ident ? " (" + ident + ")" : "") + ":" });
    out.push({ t: "list", items: s.find.length ? s.find : ["(No findings selected yet)"] });

    var rd = (t.readings || []).filter(function (r) { return (s.read[r.id] || "").trim(); }).map(function (r) {
      var v = s.read[r.id].trim();
      return r.label + ": " + v + (r.unit && v.toLowerCase().indexOf(r.unit.toLowerCase()) < 0 ? " " + r.unit : "");
    });
    if (rd.length) { out.push({ t: "sub", text: "Measurements taken:" }); out.push({ t: "list", items: rd }); }
    if ((f.obs || "").trim()) { out.push({ t: "sub", text: "Technician notes:" }); out.push({ t: "p", text: f.obs.trim() }); }

    out.push({ t: "h", text: "Why this matters" });
    out.push({ t: "p", text: t.risk });
    // Letters with a chart: the chart and the safety box go after "Your decision",
    // so page 1 fills up and the letter stays shorter.
    if (!t.chart && t.safety) out.push({ t: "safety", text: t.safety });

    if (s.did.length) { out.push({ t: "h", text: "Action taken during our visit" }); out.push({ t: "list", items: s.did }); }

    out.push({ t: "h", text: "Our recommendation" });
    out.push({ t: "list", items: s.rec.length ? s.rec : ["(No recommendation selected yet)"] });
    if ((f.est || "").trim() || (f.estno || "").trim()) {
      out.push({ t: "p", text: "Our estimate for the recommended work" + (f.estno ? " (estimate no. " + f.estno.trim() + ")" : "") +
        (f.est ? " is $" + f.est.trim().replace(/^\$/, "") : " has been provided to you") + "." });
    }

    out.push({ t: "h", text: "Your decision" });
    var r = RESP.filter(function (x) { return x.id === s.resp; })[0];
    var dec = r ? r.text.replace(/the equipment/g, "the " + EQ) : "(Customer’s decision not selected yet)";
    if (danger) dec += " For your safety, the " + lc(equip) + " should not be used until the condition has been corrected and tested by a qualified professional.";
    out.push({ t: "p", text: dec });
    if (t.chart === "co") out.push({ t: "cochart" });
    if (t.chart && t.safety) out.push({ t: "safety", text: t.safety });

    if ((f.extra || "").trim()) out.push({ t: "p", text: f.extra.trim() });

    out.push({ t: "p", text: t.level === "advisory"
      ? "This notice documents the condition our technician observed and the recommendation made during our visit on " + visit + ". " + CO.name +
        " was not authorized to perform the recommended repair and is not responsible for any further damage, breakdown, or additional repair cost that results from postponing it."
      : "This notice documents the condition our technician observed and the recommendations made during our visit on " + visit + ". " + CO.name +
        " was not authorized to perform the recommended repair. " + CO.name + " is not responsible for any damage, loss, or injury that results from this condition, or from continued use of the " + EQ + ", if the recommended repair is not completed by a qualified, licensed professional." });
    out.push({ t: "p", text: "Please keep this notice for your records. If you have any questions, or would like us to schedule the repair, please call us at " +
      CO.phone + " or email " + CO.email + "." });
    return { t: t, blocks: out, subject: "Notice of " + t.title.replace(/ — .*/, "") };
  }

  function ackText() {
    return "I acknowledge that the condition described in this notice and the recommendations of " + CO.name +
      " were explained to me, and that I understand the risks of not following these recommendations.";
  }
  function signedAt(s) {
    var t = (s.sigAt || {}).tech; if (!t) return "";
    var d = new Date(t);
    return "Signed " + d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) + " at " +
      d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }
  function noSignText(s) {
    if (s.noSign !== "refused" && s.noSign !== "absent") return "";
    var d = new Date(s.refusedAt || Date.now());
    return (s.noSign === "absent" ? "Customer was not home at the time of service. This notice was sent to the customer. Recorded " : "Customer was asked to sign and declined. Recorded ") +
      d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) + " at " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }

  function plainText(s) {
    var L = letter(s); if (!L) return "";
    var f = s.f, out = [];
    out.push(CO.name, [CO.address, CO.phone, CO.email, CO.website].filter(Boolean).join(" | "), "");
    out.push(longDate(isoToday()), "");
    out.push(f.customer || "", f.address || "");
    if (f.email) out.push(f.email);
    out.push("", "RE: " + L.subject.toUpperCase(), "Notice no. " + noticeNo(s) + (woOf(s) ? "   |   Work order " + woOf(s) : ""), "");
    out.push("Dear " + (f.customer || "Customer") + ",", "");
    L.blocks.forEach(function (b) {
      if (b.t === "p") out.push(b.text, "");
      else if (b.t === "h") out.push(b.text.toUpperCase());
      else if (b.t === "sub") out.push(b.text);
      else if (b.t === "list") { b.items.forEach(function (i) { out.push("  • " + i); }); out.push(""); }
      else if (b.t === "safety") out.push("*** " + b.text + " ***", "");
      else if (b.t === "cochart") {
        out.push("CARBON MONOXIDE LEVELS AND SYMPTOMS");
        window.CO_LEVELS.rows.forEach(function (r) { out.push("  " + fmtPPM(r.ppm) + " ppm (" + r.time + "): " + r.text.replace(/\*\*|__/g, "")); });
        out.push("  " + window.CO_LEVELS.source);
        if (window.CO_LEVELS.pets) out.push("  PETS: " + window.CO_LEVELS.pets, "  " + window.CO_LEVELS.petSource);
        out.push("");
      }
    });
    out.push("Sincerely,", "", "Service Technician", signedAt(s), "");
    out.push("CUSTOMER ACKNOWLEDGMENT", ackText());
    if (s.noSign && !s.sigs.cust) out.push(noSignText(s));
    else out.push("Customer: " + signerName(s) + (s.sigs.cust ? " (signed on site)" : ""));
    return out.join("\n");
  }

  /* ---------- page layout ---------- */
  function eqName() { var t = tplOf(state); return lc(state.f.equip || (t && t.equip) || "equipment"); }
  function chipText(v) { return String(v).replace(/\{equip\}/g, eqName()); }
  function chipGroup(group, items, sel) {
    var custom = sel.filter(function (v) { return items.indexOf(v) < 0; });
    return '<div class="nt-chips" data-group="' + group + '">' +
      items.concat(custom).map(function (v) {
        return '<button type="button" class="nt-chip' + (sel.indexOf(v) >= 0 ? " on" : "") + '" data-val="' + esc(v) + '" aria-pressed="' + (sel.indexOf(v) >= 0) + '">' + esc(chipText(v)) + "</button>";
      }).join("") +
      '</div><div class="nt-add"><input type="text" placeholder="Add your own wording…" data-add="' + group + '"><button type="button" class="nt-add-btn" data-addbtn="' + group + '">Add</button></div>';
  }
  function input(id, label, opts) {
    opts = opts || {};
    var v = state.f[id] || "";
    var listAttr = opts.list ? ' list="nt-list-' + id + '"' : "";
    var dl = opts.list ? '<datalist id="nt-list-' + id + '">' + opts.list.map(function (x) { return '<option value="' + esc(x) + '">'; }).join("") + "</datalist>" : "";
    return '<label class="cl-lbl' + (opts.wide ? " wide" : "") + '"><span>' + label + (opts.req ? ' <b class="nt-req">*</b>' : "") + "</span>" +
      (opts.area ? '<textarea data-f="' + id + '" rows="' + (opts.rows || 3) + '" placeholder="' + esc(opts.ph || "") + '">' + esc(v) + "</textarea>"
        : '<input type="' + (opts.type || "text") + '" data-f="' + id + '" value="' + esc(v) + '"' + listAttr + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : "") +
          (opts.mode ? ' inputmode="' + opts.mode + '"' : "") + (opts.ac ? ' autocomplete="' + opts.ac + '"' : "") + ">") + dl + "</label>";
  }
  function step(n, title, body, extraClass) {
    return '<section class="cl-card nt-step ' + (extraClass || "") + '"><h2 class="cl-h"><span class="cl-num">' + n + "</span>" + title + "</h2>" + body + "</section>";
  }

  function pickerHTML() {
    var groups = ["danger", "warning", "advisory"];
    return '<section class="cl-card nt-step"><h2 class="cl-h"><span class="cl-num">1</span>Choose a notice</h2>' +
      '<div class="nt-pick">' + groups.map(function (g) {
        return '<div class="nt-pick-group"><div class="nt-pick-title" style="color:' + LEVEL[g].color + '">' + LEVEL[g].name + "</div>" +
          '<div class="nt-pick-grid">' + LIST.filter(function (t) { return t.level === g; }).map(function (t) {
            return '<button type="button" class="nt-card lvl-' + g + (state.tpl === t.id ? " on" : "") + '" data-tpl="' + t.id + '">' +
              '<span class="nt-card-title">' + esc(t.short) + '</span><span class="nt-card-blurb">' + esc(t.blurb) + "</span></button>";
          }).join("") + "</div></div>";
      }).join("") + '<div class="nt-pick-group"><div class="nt-pick-title" style="color:#1C5FB8">Estimate</div><div class="nt-pick-grid">' +
      '<a class="nt-card lvl-advisory nt-card-link" href="estimate.html"><span class="nt-card-title">Equipment Estimate</span><span class="nt-card-blurb">Standard / PLUS / Advanced options with prices, customer choice, signature and deposit.</span></a></div></div>' +
      "</div></section>";
  }

  function formHTML(t) {
    var h = "";
    h += '<div class="nt-banner lvl-' + t.level + '"><span class="nt-pill">' + LEVEL[t.level].name + "</span><strong>" + esc(t.title) +
      '</strong><button type="button" class="nt-change" data-change>Change notice</button></div>';

    h += step(2, "Customer &amp; visit", '<div class="cl-grid">' +
      input("customer", "Customer name", { req: 1, ac: "off" }) +
      input("email", "Customer email", { type: "email", ph: "name@example.com", ac: "off" }) +
      input("phone", "Customer phone", { type: "tel", ac: "off" }) +
      input("address", "Service address", { req: 1, wide: 1, ph: "Street, city, state ZIP", ac: "off" }) +
      input("date", "Date of visit", { type: "date", req: 1 }) +
      input("service", "Type of visit", { list: window.NOTICE_SERVICE }) +
      input("ticket", "Work order / invoice #", { ph: "From the main invoice" }) +
      "</div>");

    h += step(3, "Equipment", '<div class="cl-grid">' +
      (t.lockEquip ? '<label class="cl-lbl"><span>Equipment</span><input type="text" value="' + esc(t.equip) + '" readonly class="nt-locked"></label>'
        : input("equip", "Equipment", { list: window.NOTICE_EQUIPMENT, ph: t.equip })) +
      input("loc", "Location", { list: window.NOTICE_LOCATIONS }) +
      input("make", "Make / brand") + input("model", "Model #") + input("serial", "Serial #") + "</div>");

    var readings = (t.readings || []).map(function (r) {
      return '<label class="cl-lbl"><span>' + esc(r.label) + (r.unit ? " (" + esc(r.unit) + ")" : "") + '</span><input type="text" data-read="' + r.id + '" value="' + esc(state.read[r.id] || "") + '"' + (r.unit ? ' inputmode="decimal"' : "") + "></label>";
    }).join("");
    h += step(4, "What we found", '<p class="nt-help">Tap everything that applies. <b class="nt-req">*</b></p>' + chipGroup("find", t.find, state.find) +
      (readings ? '<div class="cl-grid nt-readings">' + readings + "</div>" : "") +
      '<div class="cl-grid">' + input("obs", "Technician notes (exactly what you saw)", { area: 1, wide: 1, ph: "Example: Bubbles at the union above the furnace gas valve. Detector read 45 ppm at the fitting." }) + "</div>" +
      '<div class="nt-photos"><div class="nt-photos-top"><span>Photos (added to the PDF)</span><label class="nt-photo-btn">Add photos<input type="file" accept="image/*" multiple data-photos hidden></label></div><div class="nt-thumbs" id="nt-thumbs"></div></div>');

    h += step(5, "What we did", '<p class="nt-help">Tap what was done before you left.</p>' + chipGroup("did", t.did, state.did));

    h += step(6, "Our recommendation", '<p class="nt-help">Tap at least one. <b class="nt-req">*</b></p>' + chipGroup("rec", t.rec, state.rec) +
      '<div class="cl-grid">' + input("estno", "Estimate #") + input("est", "Estimate amount ($)", { mode: "decimal" }) + "</div>");

    h += step(7, "Customer’s decision", '<p class="nt-help">What did the customer say? <b class="nt-req">*</b></p><div class="nt-resp">' +
      RESP.map(function (r) {
        return '<button type="button" class="nt-radio' + (state.resp === r.id ? " on" : "") + '" data-resp="' + r.id + '"><span class="nt-dot"></span>' + esc(r.label) + "</button>";
      }).join("") + "</div>" +
      '<div class="cl-grid">' + input("extra", "Anything else to add to the letter (optional)", { area: 1, wide: 1, rows: 2 }) + "</div>");

    h += step(8, "Signatures", '<p class="nt-ack">' + esc(ackText()) + "</p>" +
      '<div class="cl-sig-grid">' + sigBox("tech", "Technician signature *") + sigBox("cust", "Customer signature *") + "</div>" +
      '<div class="cl-grid">' + input("custname", "Customer printed name", { ph: "Please tap here and print name", wide: 1 }) + "</div>" +
      '<p class="nt-help nt-sig-note">Filled in from the customer name. If someone else is signing for the customer, tap the box and change it.</p>' +
      '<p class="nt-help nt-sig-note">Both signatures are required before the letter can be sent, downloaded or copied.</p>');

    h += step(9, "Review &amp; send", '<div class="nt-paper-wrap"><div class="nt-paper" id="nt-paper"></div></div>' +
      '<div class="nt-missing" id="nt-missing" hidden></div>' +
      '<div class="cl-actions nt-actions">' +
      '<button type="button" class="cl-action primary" data-act="share">Send PDF</button>' +
      '<button type="button" class="cl-action primary alt" data-act="mail">Email letter</button>' +
      '<button type="button" class="cl-action secondary" data-act="download">Download PDF</button>' +
      '<button type="button" class="cl-action secondary" data-act="copy">Copy letter text</button></div>' +
      '<p class="cl-action-msg" id="nt-msg" role="status"></p>' +
      '<p class="nt-help center"><b>Send PDF</b> opens your phone’s share menu with the signed PDF attached: choose Mail, then enter or confirm the customer’s email. ' +
      "<b>Email letter</b> opens a new email to the customer with the letter written in the message. Emails go out from the email account set up on this phone.</p>" +
      '<div class="cl-actions"><button type="button" class="cl-action secondary" data-act="new">Start a new notice</button>' +
      '<button type="button" class="cl-action danger" data-act="delete">Delete this notice</button></div>');
    return h;
  }
  function sigBox(id, label) {
    return '<div class="cl-sig"><div class="cl-sig-top"><span>' + label + '</span><button type="button" class="cl-sig-clear" data-clear="' + id + '">Clear</button></div>' +
      '<canvas data-sig="' + id + '" aria-label="' + label + ' pad"></canvas><div class="cl-sig-hint">Sign with your finger or mouse</div></div>';
  }

  function historyHTML() {
    var hist = read(HIST, []);
    var body = hist.length ? '<ul class="nt-hist">' + hist.map(function (n) {
      var t = tplOf(n) || { short: "Notice", level: "advisory" };
      var last = n.sent && n.sent.length ? n.sent[n.sent.length - 1] : null;
      return '<li><div class="nt-hist-main"><span class="nt-pill lvl-' + t.level + '">' + esc(t.short) + "</span><strong>" + esc(n.f.customer || "(no name)") +
        "</strong><span>" + esc(n.f.address || "") + '</span><span class="nt-hist-meta">' + esc(noticeNo(n)) + " · visit " + esc(n.f.date || "") +
        (last ? " · " + esc(last.how) + " " + esc(stamp(last.at)) : "") + "</span></div>" +
        '<div class="nt-hist-btns"><button type="button" data-open="' + esc(n.id) + '">Open</button><button type="button" class="del" data-del="' + esc(n.id) + '">Delete</button></div></li>';
    }).join("") + "</ul>" : '<p class="nt-help">Notices you send are saved here on this device.</p>';
    return '<section class="cl-card nt-step" id="nt-history"><h2 class="cl-h">Notice history (this device)</h2>' + body + "</section>";
  }

  function woHint() {
    var inp = $('[data-f="ticket"]'); if (!inp) return;
    var a = autoWO(state.f);
    inp.placeholder = a ? "Left blank, it will be " + a : "From the main invoice";
  }
  function render(scrollTo) {
    var t = tplOf(state);
    if (!state.f.custnameEdited) state.f.custname = state.f.customer || "";
    root.innerHTML = '<div class="cl-safety nt-legal"><strong>Use these letters to record what you found and what you told the customer.</strong> ' +
      "Write down only what you actually saw and measured. These letters are a starting point and are not legal advice: the wording should be reviewed by the company’s attorney and insurance agent.</div>" +
      (t ? "" : pickerHTML()) + (t ? formHTML(t) : "") + historyHTML();
    if (t) { bindSigs(); drawThumbs(); preview(); woHint(); }
    if (scrollTo) { var el = $(scrollTo); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }

  /* ---------- live preview ---------- */
  function letterHTML(s) {
    var L = letter(s), f = s.f, lv = LEVEL[L.t.level];
    var h = '<div class="nt-lh"><img src="../assets/airtech-logo-navy.png" alt=""><div class="nt-lh-name"><strong>' + esc(CO.name) + "</strong><span>Heating • Cooling • Indoor Air Quality • Backflow Testing & Reporting</span>" + (CO.license ? '<span class="nt-lh-lic">' + esc(CO.license) + "</span>" : "") + "</div>" +
      '<div class="nt-lh-contact">' + [CO.address, CO.phone, CO.email, CO.website].filter(Boolean).map(esc).join("<br>") + "</div></div>" +
      '<div class="nt-bar" style="background:' + lv.color + '"><span>' + esc(lv.name.toUpperCase()) + "</span>" + esc(L.subject.toUpperCase()) + "</div>" +
      '<div class="nt-meta"><div>' + esc(longDate(isoToday())) + "<br><br><strong>" + esc(f.customer || "Customer name") + "</strong><br>" + esc(f.address || "Service address") +
      (f.email ? "<br>" + esc(f.email) : "") + '</div><div class="nt-meta-r">Notice no. ' + esc(noticeNo(s)) + (woOf(s) ? "<br>Work order " + esc(woOf(s)) : "") + "</div></div>" +
      "<p>Dear " + esc(f.customer || "Customer") + ",</p>";
    L.blocks.forEach(function (b) {
      if (b.t === "p") h += "<p>" + esc(b.text) + "</p>";
      else if (b.t === "h") h += "<h4>" + esc(b.text) + "</h4>";
      else if (b.t === "sub") h += '<p class="sub">' + esc(b.text) + "</p>";
      else if (b.t === "list") h += "<ul>" + b.items.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>";
      else if (b.t === "safety") h += '<div class="nt-safety-box">' + esc(b.text) + "</div>";
      else if (b.t === "cochart") {
        var hi = coRow(s), rv = (s.read || {}).coroom;
        h += '<div class="nt-safety-box nt-co"><div class="nt-co-top"><img src="../assets/co-breathing-web.png" alt=""><div><div class="nt-co-title">CARBON MONOXIDE: LEVELS AND SYMPTOMS</div>' +
          '<div class="nt-co-sub">What happens when CO is breathed in at different levels (ppm = parts per million)</div></div></div><table class="nt-co-t"><tr><th>CO level</th><th>Time</th><th>Effect on people</th></tr>' +
          window.CO_LEVELS.rows.map(function (r, i) {
            return '<tr' + (i === hi ? ' class="hi"' : "") + '><td><span class="nt-co-dot" style="background:' + CO_COL[i] + '"></span>' + fmtPPM(r.ppm) + " ppm</td><td>" + esc(r.time) + "</td><td>" + esc(r.text).replace(/__(.+?)__/g, "<u>$1</u>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>") +
              (i === hi ? ' <b class="nt-co-you">Measured in your home: ' + esc(rv) + " ppm</b>" : "") + "</td></tr>";
          }).join("") + '</table><div class="nt-co-src">' + esc(window.CO_LEVELS.source) + "</div>" +
          (window.CO_LEVELS.pets ? '<div class="nt-co-pets"><span class="nt-paw">\uD83D\uDC3E</span><div><b>PETS:</b> ' + esc(window.CO_LEVELS.pets) + '<div class="nt-co-src">' + esc(window.CO_LEVELS.petSource) + "</div></div></div>" : "") + "</div>";
      }
    });
    h += '<p>Sincerely,</p><div class="nt-signed">' + (s.sigs.tech ? '<img src="' + s.sigs.tech + '" alt="">' : '<span class="nt-sigline"></span>') +
      "<strong>Service Technician</strong><span>" + esc(signedAt(s)) + "</span></div>";
    h += '<div class="nt-ackbox"><h4>Customer acknowledgment</h4><p>' + esc(ackText()) + "</p>" +
      (s.noSign && !s.sigs.cust ? '<p class="nt-nosign-stamp">' + esc(noSignText(s)) + "</p>" :
        '<div class="nt-acksig">' + (s.sigs.cust ? '<img src="' + s.sigs.cust + '" alt="">' : '<span class="nt-sigline"></span>') +
        "<span>" + esc(signerName(s) || "Customer") + " · " + esc(longDate(f.date)) + "</span></div>") + "</div>";
    if (s.photos.length) h += '<h4>Photos taken during our visit</h4><div class="nt-paper-photos">' + s.photos.map(function (p) { return '<img src="' + p + '" alt="">'; }).join("") + "</div>";
    return h;
  }
  var pvTimer;
  function preview() {
    clearTimeout(pvTimer);
    pvTimer = setTimeout(function () { var p = $("#nt-paper"); if (p) p.innerHTML = letterHTML(state); }, 120);
  }

  /* ---------- signatures ---------- */
  function bindSigs() {
    $$("canvas[data-sig]").forEach(function (cv) {
      var id = cv.dataset.sig, ctx = cv.getContext("2d"), drawing = false, last = null;
      function size() {
        var r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
        cv.width = r.width * dpr; cv.height = r.height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#0B2A4A";
        if (state.sigs[id]) { var img = new Image(); img.onload = function () { ctx.drawImage(img, 0, 0, r.width, r.height); }; img.src = state.sigs[id]; }
      }
      function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
      cv.addEventListener("pointerdown", function (e) { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); cv.parentNode.classList.add("signed"); });
      cv.addEventListener("pointermove", function (e) {
        if (!drawing) return; var p = pos(e);
        ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p;
      });
      function end() {
        if (!drawing) return; drawing = false;
        state.sigs[id] = cv.toDataURL("image/png");
        state.sigAt = state.sigAt || {};
        if (!state.sigAt[id]) state.sigAt[id] = Date.now();   // the minute the signature is made
        if (id === "cust" && state.noSign) { state.noSign = ""; delete state.refusedAt; }
        save(); preview();
      }
      cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
      if (state.sigs[id]) cv.parentNode.classList.add("signed");
      size();
      var w = window.innerWidth;
      window.addEventListener("resize", function () { if (window.innerWidth !== w && cv.isConnected) { w = window.innerWidth; size(); } });
    });
  }

  /* ---------- photos ---------- */
  function shrink(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var m = 1200, k = Math.min(1, m / Math.max(img.width, img.height));
        var c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); resolve(c.toDataURL("image/jpeg", 0.75));
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }
  function drawThumbs() {
    var el = $("#nt-thumbs"); if (!el) return;
    el.innerHTML = state.photos.length ? state.photos.map(function (p, i) {
      return '<div class="nt-thumb"><img src="' + p + '" alt="Photo ' + (i + 1) + '"><button type="button" data-rmphoto="' + i + '" aria-label="Remove photo">×</button></div>';
    }).join("") : '<span class="nt-help">No photos yet. Photos of the problem make the notice much stronger.</span>';
  }

  /* ---------- messages & confirm box ---------- */
  var msgTimer;
  function say(text, ok) {
    var m = $("#nt-msg"); if (!m) return;
    m.textContent = text; m.style.color = ok ? "#1E7A46" : "#B42318"; m.classList.add("show"); m.style.opacity = 1;
    clearTimeout(msgTimer); msgTimer = setTimeout(function () { m.style.opacity = 0; }, 5000);
  }
  var modal = document.createElement("div");
  modal.className = "cl-modal"; modal.hidden = true;
  modal.innerHTML = '<div class="cl-modal-card" role="alertdialog" aria-modal="true"><div class="cl-modal-icon">!</div><h3></h3><p class="nt-modal-text"></p>' +
    '<div class="cl-modal-btns"><button type="button" class="cl-action secondary" data-ans="no">Cancel</button><button type="button" class="cl-action danger-solid" data-ans="yes"></button></div></div>';
  document.body.appendChild(modal);
  function ask(title, text, yes) {
    return new Promise(function (resolve) {
      modal.querySelector("h3").textContent = title;
      modal.querySelector(".nt-modal-text").textContent = text;
      modal.querySelector('[data-ans="yes"]').textContent = yes;
      modal.hidden = false; modal.querySelector('[data-ans="no"]').focus();
      modal.onclick = function (e) {
        var b = e.target.closest("[data-ans]"); if (!b && e.target !== modal) return;
        modal.hidden = true; resolve(!!b && b.dataset.ans === "yes");
      };
    });
  }

  /* ---------- checks before sending ---------- */
  function missing(needEmail) {
    var f = state.f, m = [];
    if (!(f.customer || "").trim()) m.push("Customer name");
    if (!(f.address || "").trim()) m.push("Service address");
    if (!f.date) m.push("Date of visit");
    if (!state.find.length) m.push("What we found (tap at least one)");
    if (!state.rec.length) m.push("Our recommendation (tap at least one)");
    if (!state.resp) m.push("Customer’s decision");
    if (!state.sigs.tech) m.push("Technician signature");
    if (needEmail && !/^\S+@\S+\.\S+$/.test((f.email || "").trim())) m.push("Customer email");
    var box = $("#nt-missing");
    if (m.length) {
      box.innerHTML = "<strong>Please finish these first:</strong><ul>" + m.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
      box.hidden = false; box.scrollIntoView({ behavior: "smooth", block: "center" });
    } else box.hidden = true;
    return m.length === 0;
  }

  /* Private pop-up: shows ONLY after the tech taps Send with no customer signature.
     The signature page itself never offers a "don't sign" choice. */
  var custModal = document.createElement("div");
  custModal.className = "cl-modal"; custModal.hidden = true;
  custModal.innerHTML = '<div class="cl-modal-card nt-cust-modal" role="alertdialog" aria-modal="true"><div class="cl-modal-icon nt-amber">!</div><h3>No customer signature</h3>' +
    '<p class="nt-modal-text">The customer has not signed this notice.</p>' +
    '<button type="button" class="cl-action primary" data-cm="back">Go back and get signature</button>' +
    '<button type="button" class="cl-action danger" data-cm="refused">Customer refused to sign</button>' +
    '<button type="button" class="cl-action danger" data-cm="absent">Customer not home</button>' +
    '<button type="button" class="cl-action secondary" data-cm="cancel">Cancel</button></div>';
  document.body.appendChild(custModal);
  function requireCustomer() {
    return new Promise(function (resolve) {
      if (state.sigs.cust || state.noSign === "refused" || state.noSign === "absent") return resolve(true);
      custModal.hidden = false;
      custModal.onclick = function (e) {
        var b = e.target.closest("[data-cm]"); if (!b && e.target !== custModal) return;
        custModal.hidden = true;
        var a = b ? b.dataset.cm : "cancel";
        if (a === "refused" || a === "absent") { state.noSign = a; state.refusedAt = Date.now(); save(); preview(); resolve(true); return; }
        if (a === "back") { var cv = $('canvas[data-sig="cust"]'); if (cv) cv.scrollIntoView({ behavior: "smooth", block: "center" }); }
        resolve(false);
      };
    });
  }

  function logSent(how) {
    if (!state.noticeNo) state.noticeNo = noticeNo(state);
    state.sent.push({ how: how, at: Date.now() });
    var hist = read(HIST, []), copy = JSON.parse(JSON.stringify(state));
    copy.photoCount = copy.photos.length; copy.photos = [];
    hist = hist.filter(function (n) { return n.id !== state.id; }); hist.unshift(copy);
    if (!write(HIST, hist)) { hist.pop(); write(HIST, hist); }
    save();
    var old = $("#nt-history"); if (old) old.outerHTML = historyHTML();
  }

  /* ---------- PDF ---------- */
  var logoData = null;
  function loadLogo() {
    return new Promise(function (resolve) {
      if (logoData) return resolve(logoData);
      var img = new Image();
      img.onload = function () { var c = document.createElement("canvas"); c.width = img.width; c.height = img.height; c.getContext("2d").drawImage(img, 0, 0); logoData = { d: (function () { var x = c.getContext("2d"); var tmp = document.createElement("canvas"); tmp.width = c.width; tmp.height = c.height; var tx = tmp.getContext("2d"); tx.fillStyle = "#fff"; tx.fillRect(0, 0, tmp.width, tmp.height); tx.drawImage(c, 0, 0); return tmp.toDataURL("image/jpeg", 0.9); })(), w: img.width, h: img.height }; resolve(logoData); };
      img.onerror = function () { resolve(null); };
      img.src = "../assets/airtech-logo-navy.png";
    });
  }
  function loadPNG(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { var c = document.createElement("canvas"); c.width = img.width; c.height = img.height; c.getContext("2d").drawImage(img, 0, 0); resolve(c.toDataURL(/\.jpe?g$/.test(src) ? "image/jpeg" : "image/png", 0.9)); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }
  function imgSize(src) {
    return new Promise(function (resolve) { var i = new Image(); i.onload = function () { resolve({ w: i.width, h: i.height }); }; i.onerror = function () { resolve(null); }; i.src = src; });
  }
  function fileName() {
    var t = tplOf(state), who = (state.f.customer || "Customer").replace(/[^\w \-]/g, "").trim();
    return "AIRTECH Notice " + noticeNo(state) + " - " + t.short.replace(/\s*\/\s*/g, " - ").replace(/[^\w \-]/g, "") + " - " + who + " - " + (state.f.date || isoToday()) + ".pdf";
  }
  function buildPDF() {
    if (!window.jspdf) return Promise.reject(new Error("PDF maker did not load"));
    var s = state, L = letter(s), f = s.f, lv = LEVEL[L.t.level];
    return Promise.all([loadLogo(), Promise.all(s.photos.map(imgSize)), loadPNG("../assets/co-breathing.jpg")]).then(function (res) {
      var logo = res[0], sizes = res[1], coIcon = res[2];
      var doc = new window.jspdf.jsPDF({ unit: "pt", format: "letter" });
      var PW = 612, PH = 792, M = 54, W = PW - 2 * M, y = 0, BOT = PH - 42;
      var NAVY = [11, 42, 74];
      function color(c) { doc.setTextColor(c[0], c[1], c[2]); }
      function need(h) { if (y + h > BOT) { doc.addPage(); y = 60; } }
      function para(text, o) {
        o = o || {};
        doc.setFont("helvetica", o.bold ? "bold" : "normal"); doc.setFontSize(o.size || 10.5); color(o.color || [30, 41, 55]);
        var lines = doc.splitTextToSize(text, o.w || W), lh = (o.size || 10.5) * 1.38;
        lines.forEach(function (ln) { need(lh); doc.text(ln, o.x || M, y + (o.size || 10.5)); y += lh; });
        y += o.after == null ? 7 : o.after;
      }
      // letterhead
      y = 40;
      if (logo) { var lh = 46, lw = lh * logo.w / logo.h; doc.addImage(logo.d, "JPEG", M, y, lw, lh); }
      doc.setFont("helvetica", "bold"); doc.setFontSize(17); color(NAVY); doc.text(CO.name, M + 66, y + 22);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9); color([90, 104, 120]); doc.text("Heating • Cooling • Indoor Air Quality • Backflow Testing & Reporting", M + 66, y + 36);
      if (CO.license) { doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); color(NAVY); doc.text(CO.license, M + 66, y + 48); doc.setFont("helvetica", "normal"); }
      var cl = [CO.address, CO.phone, CO.email, CO.website].filter(Boolean);
      doc.setFontSize(9); color(NAVY); cl.forEach(function (c, i) { doc.text(c, PW - M, y + 12 + i * 12, { align: "right" }); });
      y += 58; doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]); doc.setLineWidth(2); doc.line(M, y, PW - M, y);
      // notice bar
      y += 12; doc.setFillColor(lv.rgb[0], lv.rgb[1], lv.rgb[2]); doc.rect(M, y, W, 26, "F");
      doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.text(lv.name.toUpperCase(), M + 10, y + 16.5);
      doc.setFontSize(11.5); doc.text(L.subject.toUpperCase(), M + 10 + doc.getTextWidth(lv.name.toUpperCase()) * 8.5 / 11.5 + 18, y + 17.5);
      y += 44;
      // date / addressee / notice no.
      var top = y;
      para(longDate(isoToday()), { after: 10 });
      para(f.customer || "", { bold: true, after: 0 }); para(f.address || "", { after: 0, w: W * 0.62 });
      if (f.email) para(f.email, { after: 0 });
      var yAfter = y; y = top;
      doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); color(NAVY);
      doc.text("Notice no. " + noticeNo(s), PW - M, y + 10, { align: "right" });
      if (woOf(s)) doc.text("Work order " + woOf(s), PW - M, y + 23, { align: "right" });
      y = yAfter + 14;
      para("Dear " + (f.customer || "Customer") + ",", { after: 8 });
      L.blocks.forEach(function (b) {
        if (b.t === "p") para(b.text, { after: 8 });
        else if (b.t === "sub") para(b.text, { bold: true, after: 2 });
        else if (b.t === "h") { need(30); y += 4; para(b.text.toUpperCase(), { bold: true, size: 10, color: NAVY, after: 3 }); }
        else if (b.t === "list") {
          b.items.forEach(function (it) {
            doc.setFont("helvetica", "normal"); doc.setFontSize(10.5);
            var lines = doc.splitTextToSize(it, W - 18);
            need(lines.length * 14.5); color([30, 41, 55]); doc.text("•", M + 4, y + 10.5);
            lines.forEach(function (ln) { doc.text(ln, M + 18, y + 10.5); y += 14.5; });
            y += 1.5;
          });
          y += 6;
        } else if (b.t === "safety") {
          doc.setFont("helvetica", "bold"); doc.setFontSize(10);
          var ls = doc.splitTextToSize(b.text, W - 28), bh = ls.length * 13.8 + 18;
          need(bh + 8);
          doc.setFillColor(254, 243, 242); doc.setDrawColor(180, 35, 24); doc.setLineWidth(1.2); doc.rect(M, y, W, bh, "FD");
          doc.setFillColor(180, 35, 24); doc.rect(M, y, 5, bh, "F");
          color([122, 22, 14]); ls.forEach(function (ln, i) { doc.text(ln, M + 16, y + 13 + 10 + i * 13.8 - 4); });
          y += bh + 9;
        } else if (b.t === "cochart") {
          var rows = window.CO_LEVELS.rows, hi = coRow(s), rv = (s.read || {}).coroom;
          var tx = M + 104, tw = W - 104 - 12, c1 = 62, c2 = 66, c3 = tw - c1 - c2;
          doc.setFont("helvetica", "normal"); doc.setFontSize(8.6);
          // words marked **like this** print in bold
          function richWrap(txt, width) {
            var words = [], bold = false, und = false;
            txt.split(/(\*\*|__)/).forEach(function (part) {
              if (part === "**") { bold = !bold; return; }
              if (part === "__") { und = !und; return; }
              part.split(/\s+/).forEach(function (w) { if (w) words.push({ w: w, b: bold, u: und }); });
            });
            var lines = [[]], used = 0;
            words.forEach(function (wd) {
              doc.setFont("helvetica", wd.b ? "bold" : "normal");
              var ww = doc.getTextWidth(wd.w), sp = doc.getTextWidth(" ");
              if (lines[lines.length - 1].length && used + sp + ww > width) { lines.push([]); used = 0; }
              used += (lines[lines.length - 1].length ? sp : 0) + ww; lines[lines.length - 1].push(wd);
            });
            return lines;
          }
          var rh = rows.map(function (r, i) {
            var ls = richWrap(r.text, c3 - 6);
            if (i === hi) ls.push([{ w: "MEASURED IN YOUR HOME: " + String(rv).replace(/\s*ppm\s*$/i, "") + " PPM", b: true, red: true }]);
            return { lines: ls };
          });
          var tableH = 15 + rh.reduce(function (a, r) { return a + Math.max(1, r.lines.length) * 10 + 3.5; }, 0);
          var PET = window.CO_LEVELS.pets, PX = M + 40, PW2 = W - 40 - 14;
          doc.setFont("helvetica", "normal"); doc.setFontSize(8.6);
          var petLines = PET ? doc.splitTextToSize("PETS:  " + PET, PW2) : [];
          var petH = PET ? 10 + petLines.length * 10.2 + 15 : 0;
          var bh2 = 36 + tableH + 14 + petH;
          need(bh2 + 10);
          var by2 = y;
          doc.setFillColor(254, 243, 242); doc.setDrawColor(180, 35, 24); doc.setLineWidth(1.2); doc.rect(M, by2, W, bh2, "FD");
          doc.setFillColor(180, 35, 24); doc.rect(M, by2, 5, bh2, "F");
          if (coIcon) doc.addImage(coIcon, "JPEG", M + 11, by2 + (bh2 - 90) / 2, 89, 90);
          doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); color([122, 22, 14]);
          doc.text("CARBON MONOXIDE: LEVELS AND SYMPTOMS", tx, by2 + 17);
          doc.setFont("helvetica", "normal"); doc.setFontSize(8.2); color([122, 22, 14]);
          doc.text("What happens when CO is breathed in at different levels (ppm = parts per million)", tx, by2 + 29);
          var ty = by2 + 40;
          doc.setFillColor(122, 22, 14); doc.rect(tx, ty, tw, 15, "F");
          doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(255, 255, 255);
          doc.text("CO LEVEL", tx + 6, ty + 10.5); doc.text("TIME", tx + c1 + 4, ty + 10.5); doc.text("EFFECT ON PEOPLE", tx + c1 + c2 + 4, ty + 10.5);
          ty += 15;
          rows.forEach(function (r, i) {
            var lines = rh[i].lines, h2 = Math.max(1, lines.length) * 10 + 3.5;
            if (i === hi) { doc.setFillColor(255, 236, 153); doc.rect(tx, ty, tw, h2, "F"); }
            else if (i % 2) { doc.setFillColor(255, 250, 249); doc.rect(tx, ty, tw, h2, "F"); }
            var hex = CO_COL[i], rr = parseInt(hex.substr(1, 2), 16), gg = parseInt(hex.substr(3, 2), 16), bb = parseInt(hex.substr(5, 2), 16);
            doc.setFillColor(rr, gg, bb); doc.rect(tx + 4, ty + 3.5, 6, h2 - 7, "F");
            doc.setFont("helvetica", "bold"); doc.setFontSize(8.6); color([30, 41, 55]);
            doc.text(fmtPPM(r.ppm) + " ppm", tx + 14, ty + 10);
            doc.setFont("helvetica", "normal"); doc.text(r.time, tx + c1 + 4, ty + 10);
            lines.forEach(function (ln, j) {
              var xx = tx + c1 + c2 + 4;
              ln.forEach(function (wd, k) {
                doc.setFont("helvetica", wd.b ? "bold" : "normal"); color(wd.red ? [122, 22, 14] : [30, 41, 55]);
                if (k) { var spw = doc.getTextWidth(" ");
                  if (wd.u && ln[k - 1].u) { doc.setDrawColor(30, 41, 55); doc.setLineWidth(0.6); doc.line(xx, ty + 11.5 + j * 10, xx + spw, ty + 11.5 + j * 10); }
                  xx += spw; }
                var tw2 = doc.getTextWidth(wd.w);
                doc.text(wd.w, xx, ty + 10 + j * 10);
                if (wd.u) { doc.setDrawColor(30, 41, 55); doc.setLineWidth(0.6); doc.line(xx, ty + 11.5 + j * 10, xx + tw2, ty + 11.5 + j * 10); }
                xx += tw2;
              });
            });
            doc.setDrawColor(240, 200, 196); doc.setLineWidth(0.4); doc.line(tx, ty + h2, tx + tw, ty + h2);
            ty += h2;
          });
          doc.setFont("helvetica", "italic"); doc.setFontSize(7.2); color([122, 22, 14]);
          doc.text(window.CO_LEVELS.source, tx, ty + 11);
          if (PET) {
            var py = ty + 18;
            doc.setDrawColor(240, 200, 196); doc.setLineWidth(0.6); doc.line(M + 14, py, M + W - 12, py);
            py += 7;
            // paw print
            doc.setFillColor(122, 22, 14);
            doc.ellipse(M + 25, py + 13, 6, 5, "F");
            doc.circle(M + 17.5, py + 5.5, 2.4, "F"); doc.circle(M + 22.5, py + 2.2, 2.4, "F");
            doc.circle(M + 27.5, py + 2.2, 2.4, "F"); doc.circle(M + 32.5, py + 5.5, 2.4, "F");
            doc.setFontSize(8.6);
            petLines.forEach(function (ln, j) {
              var yy = py + 7 + j * 10.2;
              if (j === 0 && ln.indexOf("PETS:") === 0) {
                doc.setFont("helvetica", "bold"); color([122, 22, 14]); doc.text("PETS:", PX, yy);
                var w0 = doc.getTextWidth("PETS:  ");
                doc.setFont("helvetica", "normal"); color([30, 41, 55]); doc.text(ln.slice(7), PX + w0, yy);
              } else { doc.setFont("helvetica", "normal"); color([30, 41, 55]); doc.text(ln, PX, yy); }
            });
            doc.setFont("helvetica", "italic"); doc.setFontSize(7.2); color([122, 22, 14]);
            doc.text(window.CO_LEVELS.petSource, PX, py + 7 + petLines.length * 10.2 + 1);
          }
          y = by2 + bh2 + 9;
        }
      });
      // signature
      need(110);
      para("Sincerely,", { after: 4 });
      if (s.sigs.tech) doc.addImage(s.sigs.tech, "PNG", M, y, 150, 50, undefined, "FAST"); y += 52;
      doc.setDrawColor(150, 160, 175); doc.setLineWidth(0.6); doc.line(M, y, M + 200, y); y += 4;
      para("Service Technician", { bold: true, after: 0 }); para(signedAt(s) || " ", { after: 14 });
      // acknowledgment box
      doc.setFont("helvetica", "normal"); doc.setFontSize(9.5);
      var refused = !!s.noSign && !s.sigs.cust;
      var al = doc.splitTextToSize(ackText(), W - 24), ah = 22 + al.length * 13 + (refused ? 40 : 70);
      need(ah + 10);
      var by = y; doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]); doc.setLineWidth(1); doc.rect(M, by, W, ah);
      y = by + 8; para("CUSTOMER ACKNOWLEDGMENT", { bold: true, size: 9.5, color: NAVY, x: M + 12, w: W - 24, after: 2 });
      para(ackText(), { size: 9.5, x: M + 12, w: W - 24, after: 6 });
      if (refused) para(noSignText(s), { bold: true, size: 10, color: [180, 35, 24], x: M + 12, w: W - 24 });
      else {
        if (s.sigs.cust) doc.addImage(s.sigs.cust, "PNG", M + 12, y - 2, 150, 46, undefined, "FAST");
        y += 46; doc.setDrawColor(150, 160, 175); doc.setLineWidth(0.6); doc.line(M + 12, y, M + 240, y); doc.line(M + 300, y, M + W - 12, y);
        doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); color([90, 104, 120]);
        doc.text("Customer signature", M + 12, y + 11); doc.text("Printed name", M + 300, y + 11);
        doc.setFontSize(10); color([30, 41, 55]); var sn = signerName(s); doc.setFontSize(9.5); var snl = doc.splitTextToSize(sn, W - 312);
        doc.text(snl, M + 300, y - 5 - (snl.length - 1) * 11);
        doc.setFontSize(8.5); color([90, 104, 120]); doc.text("Date: " + longDate(f.date), M + W - 12, y + 11, { align: "right" });
      }
      y = by + ah + 10;
      // photos
      if (s.photos.length) {
        doc.addPage(); y = 54;
        para("PHOTOS TAKEN DURING OUR VISIT", { bold: true, size: 11, color: NAVY, after: 2 });
        para((f.address || "") + " — " + longDate(f.date) + " — Notice no. " + noticeNo(s), { size: 9, color: [90, 104, 120], after: 10 });
        var cw = (W - 16) / 2, ch = 230, col = 0;
        s.photos.forEach(function (p, i) {
          var sz = sizes[i] || { w: 4, h: 3 }, k = Math.min(cw / sz.w, ch / sz.h), w = sz.w * k, h = sz.h * k;
          if (col === 0 && y + ch > BOT) { doc.addPage(); y = 54; }
          var x = M + col * (cw + 16);
          doc.addImage(p, "JPEG", x + (cw - w) / 2, y + (ch - h) / 2, w, h);
          doc.setFontSize(8.5); color([90, 104, 120]); doc.text("Photo " + (i + 1), x, y + ch + 11);
          col = 1 - col; if (col === 0) y += ch + 24;
        });
      }
      // footer on every page
      var n = doc.getNumberOfPages();
      for (var i = 1; i <= n; i++) {
        doc.setPage(i); doc.setFont("helvetica", "normal"); doc.setFontSize(8); color([120, 132, 146]);
        doc.text(CO.name + "  •  Notice no. " + noticeNo(s) + "  •  " + L.subject, M, PH - 30);
        doc.text("Page " + i + " of " + n, PW - M, PH - 30, { align: "right" });
      }
      return doc;
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta); ok ? resolve() : reject();
    });
  }

  function act(a) {
    var L = letter(state);
    if ((a === "copy" || a === "mail" || a === "download" || a === "share") && !missing(a === "mail")) return;
    if (a === "copy" || a === "mail" || a === "download" || a === "share") {
      requireCustomer().then(function (ok) { if (ok) send(a, L); });
      return;
    }
    act2(a);
  }
  function send(a, L) {
    if (a === "copy") {
      copyText(plainText(state)).then(function () { say("Letter copied. Paste it into an email or text.", true); logSent("Copied"); },
        function () { say("Couldn’t copy on this device. Use Download PDF instead."); });
    } else if (a === "mail") {
      var subject = CO.name + " — " + L.subject + " — " + (state.f.address || "");
      location.href = "mailto:" + encodeURIComponent(state.f.email.trim()) + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(plainText(state));
      logSent("Emailed");
      say("Your email app should open with the letter ready. Check it over and tap Send.", true);
    } else if (a === "download" || a === "share") {
      say("Making the PDF…", true);
      buildPDF().then(function (doc) {
        var name = fileName(), blob = doc.output("blob");
        var file = null; try { file = new File([blob], name, { type: "application/pdf" }); } catch (e) {}
        if (a === "share" && file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: L.subject, text: "Please see the attached notice from " + CO.name + " regarding " + (state.f.address || "your property") + "." })
            .then(function () { logSent("PDF sent"); say("Sent. The notice is saved in Notice history.", true); },
              function (err) { if (err && err.name !== "AbortError") say("Couldn’t open the share menu. Try Download PDF."); });
        } else {
          doc.save(name); logSent("PDF downloaded");
          say(a === "share" ? "This device can’t attach files directly, so the PDF was downloaded. Attach it to an email to the customer." : "PDF downloaded.", true);
        }
      }, function () { say("The PDF maker didn’t load. Check your connection and reload the page."); });
    }
  }
  function act2(a) {
    if (a === "new") {
      ask("Start a new notice?", "The current notice is cleared from the form. Notices you already sent stay in Notice history.", "Start new").then(function (yes) {
        if (!yes) return; state = blank(); write(DRAFT, state); render(); window.scrollTo(0, 0);
      });
    } else if (a === "delete") {
      ask("Delete this notice?", "This erases everything entered on this notice, including signatures and photos, and removes it from Notice history on this device.", "Yes, delete")
        .then(function (yes) { return yes && ask("Are you absolutely sure?", "This cannot be undone.", "Delete permanently"); })
        .then(function (yes) {
          if (!yes) return;
          write(HIST, read(HIST, []).filter(function (n) { return n.id !== state.id; }));
          state = blank(); write(DRAFT, state); render(); window.scrollTo(0, 0);
        });
    }
  }

  /* ---------- events ---------- */
  root.addEventListener("click", function (e) {
    var b;
    if ((b = e.target.closest("[data-tpl]"))) {
      var t = LIST.filter(function (x) { return x.id === b.dataset.tpl; })[0];
      var prev = tplOf(state);
      state.tpl = t.id; state.find = []; state.did = []; state.rec = []; state.read = {};
      if (t.lockEquip) state.f.equip = t.equip; else if (prev && prev.lockEquip) state.f.equip = "";
      save(); render(".nt-banner"); return;
    }
    if (e.target.closest("[data-change]")) {
      var picked = state.find.length + state.did.length + state.rec.length;
      (picked ? ask("Change the notice?", "Your customer and equipment details stay, but the boxes you tapped under found / did / recommend will be cleared.", "Change notice") : Promise.resolve(true))
        .then(function (yes) { if (!yes) return; state.tpl = null; save(); render(".nt-pick"); });
      return;
    }
    if ((b = e.target.closest(".nt-chip"))) {
      var g = b.parentNode.dataset.group, v = b.dataset.val, arr = state[g], i = arr.indexOf(v);
      if (i >= 0) arr.splice(i, 1); else arr.push(v);
      b.classList.toggle("on", i < 0); b.setAttribute("aria-pressed", i < 0);
      save(); preview(); return;
    }
    if ((b = e.target.closest("[data-addbtn]"))) { addCustom(b.dataset.addbtn); return; }
    if ((b = e.target.closest("[data-resp]"))) {
      state.resp = b.dataset.resp;
      $$("[data-resp]").forEach(function (x) { x.classList.toggle("on", x === b); });
      save(); preview(); return;
    }
    if ((b = e.target.closest("[data-clear]"))) {
      var cv = $('canvas[data-sig="' + b.dataset.clear + '"]');
      cv.getContext("2d").clearRect(0, 0, cv.width, cv.height); cv.parentNode.classList.remove("signed");
      delete state.sigs[b.dataset.clear]; if (state.sigAt) delete state.sigAt[b.dataset.clear]; save(); preview(); return;
    }
    if ((b = e.target.closest("[data-rmphoto]"))) { state.photos.splice(+b.dataset.rmphoto, 1); save(); drawThumbs(); preview(); return; }
    if ((b = e.target.closest("[data-act]"))) { act(b.dataset.act); return; }
    if ((b = e.target.closest("[data-open]"))) {
      var n = read(HIST, []).filter(function (x) { return x.id === b.dataset.open; })[0]; if (!n) return;
      ask("Open this notice?", "It replaces what’s on the form now. Photos aren’t kept in history, so add them again if you need them in the PDF.", "Open").then(function (yes) {
        if (!yes) return; n.photos = []; state = n; save(); render(".nt-banner");
      });
      return;
    }
    if ((b = e.target.closest("[data-del]"))) {
      ask("Delete from history?", "This removes the saved copy of this notice from this device. It cannot be undone.", "Delete").then(function (yes) {
        if (!yes) return; write(HIST, read(HIST, []).filter(function (x) { return x.id !== b.dataset.del; }));
        $("#nt-history").outerHTML = historyHTML();
      });
    }
  });
  function addCustom(g) {
    var inp = $('[data-add="' + g + '"]'), v = (inp.value || "").trim().replace(/\.$/, "");
    if (!v) return;
    if (state[g].indexOf(v) < 0) state[g].push(v);
    var wrap = $('.nt-chips[data-group="' + g + '"]');
    if (!wrap.querySelector('[data-val="' + CSS.escape(v) + '"]')) {
      var btn = document.createElement("button"); btn.type = "button"; btn.className = "nt-chip on"; btn.dataset.val = v; btn.setAttribute("aria-pressed", "true"); btn.textContent = v;
      wrap.appendChild(btn);
    }
    inp.value = ""; save(); preview();
  }
  root.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.dataset && e.target.dataset.add) { e.preventDefault(); addCustom(e.target.dataset.add); }
  });
  root.addEventListener("input", function (e) {
    var el = e.target;
    if (el.dataset.f) {
      if (el.dataset.f === "customer" && !state.f.custnameEdited) {
        state.f.custname = el.value; var pn = $('[data-f="custname"]'); if (pn) pn.value = el.value;
      }
      if (el.dataset.f === "custname") state.f.custnameEdited = el.value.trim() !== "" && el.value.trim() !== (state.f.customer || "").trim();
      state.f[el.dataset.f] = el.value; save(); preview(); woHint();
      if (el.dataset.f === "equip") $$(".nt-chip").forEach(function (c) { c.textContent = chipText(c.dataset.val); });
    }
    else if (el.dataset.read) { state.read[el.dataset.read] = el.value; save(); preview(); }
  });
  root.addEventListener("change", function (e) {
    if (!e.target.matches("[data-photos]")) return;
    var files = Array.prototype.slice.call(e.target.files || []), room = MAX_PHOTOS - state.photos.length;
    if (files.length > room) say("Up to " + MAX_PHOTOS + " photos per notice. Only the first " + Math.max(room, 0) + " were added.");
    Promise.all(files.slice(0, Math.max(room, 0)).map(shrink)).then(function (list) {
      list.forEach(function (p) { if (p) state.photos.push(p); });
      e.target.value = ""; save(); drawThumbs(); preview();
    });
  });

  render();
})();
