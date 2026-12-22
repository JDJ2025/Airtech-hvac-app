/* =========================================================
   AIRTECH HVAC — Customer Management: SCREENS (Phase 1, rev 2)
   ---------------------------------------------------------
   Screens and buttons only. All data comes from
   window.AirtechCustomersData (js/customers-data.js); the active
   customer/equipment lives in window.AirtechActiveJob (memory only).

   Safety rules in this file:
   - Nothing loads until sign-in and role are verified (waitForAuth).
   - Every async result is checked against a request number AND the
     active-customer "generation"; anything stale is thrown away.
   - Changing customers clears every customer-specific screen and cache.
   - Record text is set with textContent, never as HTML.
   - Phone / text / directions build their link only when tapped.
   - Views switch with the #hash; no customer data goes in the URL.
   ========================================================= */
(function () {
  "use strict";
  var D = window.AirtechCustomersData, J = window.AirtechActiveJob;
  var $ = function (id) { return document.getElementById(id); };

  /* checklist page for each equipment type (null = no checklist yet) */
  var CHECKLIST = {
    air_conditioner: { page: "forms/air-conditioner.html", name: "Air Conditioner" },
    heat_pump: { page: "forms/heat-pump.html", name: "Heat Pump" },
    gas_furnace: { page: "forms/gas-furnace.html", name: "Gas Furnace" },
    air_handler: { page: "forms/air-handler.html", name: "Air Handler" },
    mini_split: { page: "forms/ductless-mini-split.html", name: "Ductless Mini Split" },
    water_heater: { page: "forms/water-heater.html", name: "Water Heater" },
    backflow: { page: "forms/backflow-testing.html", name: "Backflow Test" },
    other: null
  };

  /* =========================================================
     1. AUTHENTICATION GATE
     Customer data is requested only after auth.js has verified the
     session and an active admin/employee role.
     Preferred signal (to be added by ChatGPT in auth.js):
       - window.airtechAuthReady : Promise<boolean>, or
       - document event "airtech:auth-ready"
     Interim signal (read-only use of today's auth.js): auth.js hides
     a protected page and un-hides it ONLY after that check passes.
     A page that isn't marked data-protected never loads customer data.
     ========================================================= */
  function waitForAuth() {
    return Promise.resolve(window.AirtechAuthReady)
      .then(function (allowed) {
        return allowed === true &&
          document.documentElement.hasAttribute("data-protected");
      })
      .catch(function () { return false; });
  }

  /* ---------- small helpers ---------- */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); return n; }
  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(String(iso).length === 10 ? iso + "T12:00:00" : iso);
    return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  function initials(name) { return String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase(); }
  function addr(c) { c = c || {}; return [c.street_address, [c.city, [c.state, c.zip].filter(Boolean).join(" ")].filter(Boolean).join(", ")].filter(Boolean).join(", "); }
  function digits(s) { return String(s || "").replace(/\D/g, ""); }
  function badge(text, kind) { return el("span", { class: "cm-badge cm-badge-" + kind, text: text }); }
  function statusBadge(s) { return s === "completed" ? badge("Completed", "ok") : badge("Draft", "warn"); }
  function skeletons(box, n) { clear(box); for (var i = 0; i < n; i++) box.appendChild(el("div", { class: "cm-skel", "aria-hidden": "true" })); }
  function errorBox(box, msg, retry) {
    clear(box).appendChild(el("div", { class: "cm-error", role: "alert" }, [el("span", { text: msg }), el("button", { type: "button", class: "cm-btn cm-btn-small", text: "Try again", onclick: retry })]));
  }
  function showMsg(id, text, kind) { var m = $(id); m.textContent = text || ""; m.className = "cm-msg cm-msg-" + (kind || "info"); m.hidden = !text; }

  /* =========================================================
     2. STALE-RESPONSE PROTECTION
     gen  : goes up every time the active customer changes (or is cleared)
     seq  : one counter per kind of request
     fresh(kind) returns a checker; a response is used only if no newer
     request of that kind started AND the customer hasn't changed.
     ========================================================= */
  var gen = 0, seq = {}, activeId = null;
  function fresh(kind) {
    var my = (seq[kind] = (seq[kind] || 0) + 1), g = gen;
    return function () { return seq[kind] === my && g === gen; };
  }
  function cancel(kind) { seq[kind] = (seq[kind] || 0) + 1; }

  /* customer-specific state, wiped on every customer change */
  var equipCache = [], historyCache = [], histFilter = "all", currentRecord = null, intent = null, lastFocus = null;
  function resetCustomerState() {
    equipCache = []; historyCache = []; histFilter = "all"; currentRecord = null; intent = null;
    ["profile-equip", "profile-hist", "history", "record", "dupes"].forEach(cancel);
    ["cm-equipment", "cm-history-preview", "cm-history", "cm-history-filters", "cm-record", "cm-contact", "cm-equip-for"].forEach(function (id) { clear($(id)); });
    $("h-profile").textContent = ""; $("cm-profile-meta").textContent = "";
    $("cm-confirm").hidden = true;
    $("cm-equipment-form").reset();
  }
  J.onChange(function (s) {
    var id = s.customer ? s.customer.id : null;
    if (id !== activeId) {
      activeId = id; gen++; resetCustomerState();
      // never leave the previous customer's screen up: back to search, or to the new customer's profile
      var v = (location.hash || "").slice(1);
      if (NEEDS_CUSTOMER[v] && v !== "profile") location.replace(id ? "#profile" : "#search");
      else if (v === "profile" && !id) location.replace("#search");
    }
  });

  /* ---------- views ---------- */
  var NEEDS_CUSTOMER = { profile: 1, equip: 1, history: 1, record: 1 };
  function route() {
    var v = (location.hash || "#search").slice(1) || "search";
    if (v === "edit") v = "new";
    if (NEEDS_CUSTOMER[v] && !J.get().customer) { location.replace("#search"); return; }
    if (v === "record" && !currentRecord) { location.replace(J.get().customer ? "#history" : "#search"); return; }
    if (!document.querySelector('[data-view="' + v + '"]')) { location.replace("#search"); return; }
    Array.prototype.forEach.call(document.querySelectorAll(".cm-view"), function (s) { s.hidden = s.getAttribute("data-view") !== v; });
    $("cm-confirm").hidden = true;
    window.scrollTo(0, 0);
    if (v === "search") enterSearch();
    if (v === "new") enterCustomerForm(location.hash === "#edit");
    if (v === "profile") renderProfile();
    if (v === "equip") enterEquipmentForm();
    if (v === "history") renderHistory();
  }

  /* ---------- search ---------- */
  var searchTimer = null, lastQuery = "";
  function enterSearch() { var q = $("cm-q"); if (!q.value) showRecent(); setTimeout(function () { q.focus(); }, 50); }
  function showRecent() {
    var ok = fresh("search"), box = $("cm-results"); $("cm-search-status").textContent = "Recent customers";
    skeletons(box, 3);
    D.recentCustomers().then(function (list) { if (ok()) renderResults(list, ""); })
      .catch(function () { if (ok()) errorBox(box, "Couldn't load customers. Check your signal and try again.", showRecent); });
  }
  function runSearch() {
    var q = $("cm-q").value.trim(); lastQuery = q; $("cm-q-clear").hidden = !q;
    if (!q) { showRecent(); return; }
    var ok = fresh("search"), box = $("cm-results");
    $("cm-search-status").textContent = "Searching…"; skeletons(box, 3);
    D.searchCustomers(q).then(function (list) {
      if (!ok()) return;
      $("cm-search-status").textContent = list.length ? list.length + (list.length === 1 ? " match" : " matches") + ' for "' + q + '"' : "";
      if (!list.length) { clear(box).appendChild(el("p", { class: "cm-empty", text: 'No customers match "' + q + '".' })); return; }
      renderResults(list, q);
    }).catch(function () { if (ok()) errorBox(box, "Couldn't load customers. Check your signal and try again.", runSearch); });
  }
  function highlight(text, q) {
    var t = String(text || ""), i = q ? t.toLowerCase().indexOf(q.toLowerCase()) : -1;
    if (i < 0) return [t];
    return [t.slice(0, i), el("mark", { text: t.slice(i, i + q.length) }), t.slice(i + q.length)];
  }
  function renderResults(list, q) {
    var box = clear($("cm-results"));
    list.forEach(function (c) {
      var chips = el("span", { class: "cm-chiprow" }, [
        c.equipment_count != null ? badge(c.equipment_count + " equipment", "info") : null,
        c.last_visit ? badge("Last visit " + fmtDate(c.last_visit), "muted") : null
      ]);
      box.appendChild(el("button", { type: "button", class: "cm-result", onclick: function () { openCustomer(c.id); } }, [
        el("span", { class: "cm-avatar", "aria-hidden": "true", text: initials(c.full_name) }),
        el("span", { class: "cm-result-b" }, [
          el("b", { class: "cm-result-name" }, highlight(c.full_name, q)),
          el("span", null, highlight(addr(c), q)),
          c.phone ? el("span", { text: c.phone }) : null,
          chips
        ])
      ]));
    });
  }
  // the last customer tapped wins; earlier taps still loading are discarded
  function openCustomer(id) {
    var ok = fresh("open");
    D.getCustomer(id).then(function (c) {
      if (!ok()) return;
      if (!c) { $("cm-search-status").textContent = "That customer isn't available."; return; }
      J.setCustomer(c);
      if (location.hash === "#profile") renderProfile(); else location.hash = "#profile";
    }).catch(function () { if (ok()) $("cm-search-status").textContent = "Couldn't open that customer. Try again."; });
  }

  /* ---------- new / edit customer ---------- */
  var FIELDS = ["full_name", "phone", "email", "street_address", "city", "state", "zip"];
  var dupeTimer = null, ignoreDupes = false;
  function formValues() { var o = {}; FIELDS.forEach(function (f) { o[f] = $("cf-" + f).value.trim(); }); return o; }
  function enterCustomerForm(editing) {
    $("cm-customer-form").reset(); ignoreDupes = false; cancel("dupes"); $("cm-dupes").hidden = true; clear($("cm-dupes")); showMsg("cm-customer-msg", "");
    ["cf-full_name-err", "cf-email-err"].forEach(function (id) { $(id).hidden = true; });
    var c = J.get().customer;
    if (editing && c) {
      $("h-new").textContent = "Edit customer"; $("cf-id").value = c.id; $("cf-save-equip").hidden = true;
      FIELDS.forEach(function (k) { $("cf-" + k).value = c[k] || (k === "state" ? "OH" : ""); });
    } else {
      $("h-new").textContent = "New customer"; $("cf-id").value = ""; $("cf-save-equip").hidden = false; $("cf-state").value = "OH";
      if (lastQuery) { var d = digits(lastQuery); if (d.length >= 7 && d.length === lastQuery.replace(/[\s()+.-]/g, "").length) $("cf-phone").value = lastQuery; else $("cf-full_name").value = lastQuery; }
    }
    setTimeout(function () { $("cf-full_name").focus(); }, 50);
  }
  function checkDupes() {
    if (ignoreDupes || $("cf-id").value) return;
    var v = formValues(); if (!v.full_name && digits(v.phone).length < 7) return;
    var ok = fresh("dupes");
    D.findPossibleDuplicates(v).then(function (list) {
      if (!ok() || $("view-new").hidden || ignoreDupes) return;
      var box = clear($("cm-dupes"));
      if (!list.length) { box.hidden = true; return; }
      var c = list[0];
      box.appendChild(el("b", { text: "Possible match already on file" }));
      box.appendChild(el("span", { text: c.full_name + " · " + addr(c) + ". Open that customer instead of making a second record?" }));
      box.appendChild(el("div", { class: "cm-warn-btns" }, [
        el("button", { type: "button", class: "cm-btn cm-btn-dark cm-btn-small", text: "Open existing", onclick: function () { openCustomer(c.id); } }),
        el("button", { type: "button", class: "cm-btn cm-btn-outline cm-btn-small", text: "It's someone else", onclick: function () { ignoreDupes = true; cancel("dupes"); box.hidden = true; } })
      ]));
      box.hidden = false;
    }).catch(function () { /* a failed duplicate check never blocks the form */ });
  }
  function validateCustomer() {
    var v = formValues(), ok = true;
    $("cf-full_name-err").hidden = !!v.full_name; if (!v.full_name) ok = false;
    var badEmail = v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email); $("cf-email-err").hidden = !badEmail; if (badEmail) ok = false;
    if (!ok) (!v.full_name ? $("cf-full_name") : $("cf-email")).focus();
    return ok ? v : null;
  }
  function saveCustomer(thenEquip) {
    var v = validateCustomer(); if (!v) return;
    var id = $("cf-id").value, btns = [$("cf-save"), $("cf-save-equip")], ok = fresh("save-customer");
    btns.forEach(function (b) { b.disabled = true; }); $("cf-save").textContent = "Saving…";
    (id ? D.updateCustomer(+id, v) : D.createCustomer(v)).then(function (r) {
      if (!ok()) return;
      if (!r || !r.ok) { showMsg("cm-customer-msg", (r && r.message) || "Couldn't save. Try again.", "warn"); return; }
      return D.getCustomer(r.id).then(function (c) { if (!ok() || !c) return; J.setCustomer(c); location.hash = thenEquip ? "#equip" : "#profile"; });
    }).catch(function () { if (ok()) showMsg("cm-customer-msg", "Couldn't save. Check your signal and try again.", "error"); })
      .then(function () { btns.forEach(function (b) { b.disabled = false; }); $("cf-save").textContent = "Save customer"; });
  }

  /* ---------- profile ---------- */
  function renderProfile() {
    var c = J.get().customer; if (!c) return;
    $("h-profile").textContent = c.full_name;
    $("cm-profile-meta").textContent = "Customer ID " + c.id + (c.created_at ? " · added " + fmtDate(c.created_at) : "");
    var p = phoneForLink(c.phone);
    $("cm-call").disabled = !p; $("cm-text").disabled = !p; $("cm-map").disabled = !c.street_address;
    var dl = clear($("cm-contact"));
    [["Phone", c.phone], ["Email", c.email], ["Address", addr(c)]].forEach(function (r) { dl.appendChild(el("dt", { text: r[0] })); dl.appendChild(el("dd", { text: r[1] || "—" })); });
    var eqBox = $("cm-equipment"), hBox = $("cm-history-preview"), okE = fresh("profile-equip"), okH = fresh("profile-hist");
    skeletons(eqBox, 2); skeletons(hBox, 2);
    D.listEquipment(c.id).then(function (list) { if (!okE()) return; equipCache = list; renderEquipment(); })
      .catch(function () { if (okE()) errorBox(eqBox, "Couldn't load equipment.", renderProfile); });
    D.listInspections(c.id).then(function (list) { if (!okH()) return; historyCache = list; renderHistoryList(hBox, list.slice(0, 3), true); })
      .catch(function () { if (okH()) errorBox(hBox, "Couldn't load service history.", renderProfile); });
  }
  function renderEquipment() {
    var box = clear($("cm-equipment")), sel = J.get().equipment;
    if (!equipCache.length) { box.appendChild(el("p", { class: "cm-empty", text: "No equipment on file yet. Add the first unit." })); return; }
    equipCache.forEach(function (e) {
      var on = sel && sel.id === e.id;
      var lines = [
        [e.manufacturer, e.model_number].filter(Boolean).join(" ") + (e.serial_number ? " · SN " + e.serial_number : ""),
        [e.equipment_location, e.installation_date ? "installed " + fmtDate(e.installation_date) : ""].filter(Boolean).join(" · ")
      ];
      if (e.equipment_type === "backflow" && e.backflow_assembly_type) lines.push(e.backflow_assembly_type + (e.bypass_assembly_type ? " with " + e.bypass_assembly_type + " bypass" : ""));
      box.appendChild(el("div", { class: "cm-equip" + (on ? " is-selected" : "") }, [
        el("div", { class: "cm-equip-h" }, [el("b", { text: J.typeLabel(e.equipment_type) }), on ? badge("Selected", "sel") : null]),
        el("span", { text: lines[0] }), lines[1] ? el("span", { text: lines[1] }) : null, lines[2] ? el("span", { text: lines[2] }) : null,
        on ? el("button", { type: "button", class: "cm-btn cm-btn-primary", text: "Start a checklist", onclick: function () { askChecklist({ mode: "new", equipment: e }); } })
           : el("button", { type: "button", class: "cm-btn cm-btn-outline", text: "Select this equipment", onclick: function () { J.setEquipment(e); renderEquipment(); } })
      ]));
    });
  }

  /* =========================================================
     8. PRIVACY: external actions only on a deliberate tap
     ========================================================= */
  // US numbers only: 10 digits, or 11 starting with 1. Anything else disables Call/Text.
  function phoneForLink(raw) {
    var d = digits(raw);
    if (d.length === 11 && d[0] === "1") d = d.slice(1);
    return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? "+1" + d : null;
  }
  function callCustomer(kind) {
    var c = J.get().customer, p = c && phoneForLink(c.phone); if (!p) return;
    window.location.href = (kind === "sms" ? "sms:" : "tel:") + p;
  }
  function directions() {
    var c = J.get().customer; if (!c || !c.street_address) return;
    var url = "https://maps.apple.com/?daddr=" + encodeURIComponent(addr(c));
    var w = window.open(url, "_blank", "noopener,noreferrer"); if (w) w.opener = null;
  }

  /* =========================================================
     7. CHECKLIST INTENT: start new / continue draft / view completed
     intent = { mode: "new" | "continue" | "view", customerId, equipmentId,
                checklistType, inspectionId (continue/view only) }
     ========================================================= */
  function equipById(id) { return equipCache.filter(function (e) { return e.id === id; })[0]; }
  function askChecklist(opts) {
    if (!D.isDemo) {
      alert("Checklist integration is not enabled yet.");
      return;
    }
    var c = J.get().customer, e = opts.equipment, insp = opts.inspection || null;
    if (!c || !e || e.customer_id !== c.id) return;                    // equipment must belong to the active customer
    var type = insp ? insp.checklist_type : e.equipment_type, cl = CHECKLIST[type];
    intent = { mode: opts.mode, customerId: c.id, equipmentId: e.id, checklistType: type, inspectionId: insp ? insp.id : null };
    lastFocus = document.activeElement;
    var title = !cl ? "No checklist for this kind of equipment yet"
      : opts.mode === "continue" ? "Continue the " + cl.name + " draft?"
      : "Start " + (/^[AEIOU]/.test(cl.name) ? "an " : "a ") + cl.name + " checklist?";
    $("cm-confirm-h").textContent = title;
    var who = clear($("cm-confirm-who"));
    who.appendChild(el("span", { class: "cm-who-l", text: "Customer" })); who.appendChild(el("b", { class: "cm-who-big", text: c.full_name })); who.appendChild(el("span", { text: addr(c) }));
    who.appendChild(el("span", { class: "cm-who-l", text: "Equipment" })); who.appendChild(el("b", { text: [e.manufacturer, e.model_number].filter(Boolean).join(" ") + " · " + J.typeLabel(e.equipment_type).toLowerCase() }));
    if (e.serial_number) who.appendChild(el("span", null, ["Serial ", el("b", { text: e.serial_number })]));
    if (insp) { who.appendChild(el("span", { class: "cm-who-l", text: "Draft" })); who.appendChild(el("span", { text: "Started " + fmtDate(insp.inspection_date) + " · record " + insp.id })); }
    $("cm-confirm-mode").textContent = opts.mode === "continue" ? "Picks up the saved draft. It does not start a new one." : "Starts a new checklist.";
    $("cm-confirm-yes").textContent = opts.mode === "continue" ? "Continue draft" : "Yes, start checklist";
    $("cm-confirm-yes").hidden = !cl; $("cm-confirm-tip").hidden = !cl; $("cm-confirm-mode").hidden = !cl;
    $("cm-confirm").hidden = false; ($("cm-confirm-yes").hidden ? $("cm-confirm-no") : $("cm-confirm-yes")).focus();
  }
  function closeConfirm() { $("cm-confirm").hidden = true; intent = null; if (lastFocus && document.contains(lastFocus)) lastFocus.focus(); }
  function confirmYes() {
    var c = J.get().customer, it = intent;
    if (!it || !c || it.customerId !== c.id) { closeConfirm(); return; }  // customer changed underneath: do nothing
    var cl = CHECKLIST[it.checklistType]; if (!cl) return;
    navigateToChecklist(it, cl.page);
  }
  /* INTEGRATION POINT (Phase 3, ChatGPT): pass the intent to the checklist page
     (approved plan: IDs only in sessionStorage), validate it server-side, and for
     "continue" load the draft by it.inspectionId. Phase 1 just opens the page. */
  function navigateToChecklist(it, page) {
    location.href = page;
  }

  /* ---------- add equipment ---------- */
  var assemblyLoaded = false;
  function enterEquipmentForm() {
    var c = J.get().customer;
    $("cm-equipment-form").reset(); setType(""); setBypass(false); showMsg("cm-equipment-msg", ""); $("ef-type-err").hidden = true;
    Array.prototype.forEach.call(document.querySelectorAll("#ef-loc-chips .cm-chip"), function (b) { b.setAttribute("aria-pressed", "false"); });
    var f = clear($("cm-equip-for"));
    f.appendChild(el("b", { text: "For: " + c.full_name })); f.appendChild(document.createTextNode(" · " + addr(c) + " · ID " + c.id));
    if (!assemblyLoaded) D.listBackflowAssemblyTypes().then(function (list) {
      assemblyLoaded = true;
      ["ef-backflow_assembly_type", "ef-bypass_assembly_type"].forEach(function (id) {
        var s = clear($(id)); s.appendChild(el("option", { value: "", text: "Pick" }));
        list.forEach(function (t) { s.appendChild(el("option", { value: t.code, text: t.label })); });   // value = exact database code
      });
    }).catch(function () { assemblyLoaded = false; });
  }
  function setType(t) {
    $("ef-equipment_type").value = t;
    Array.prototype.forEach.call(document.querySelectorAll("#ef-types .cm-choice"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-type") === t)); });
    $("ef-backflow").hidden = t !== "backflow";
    if (t) $("ef-type-err").hidden = true;
  }
  function setBypass(on) { $("ef-bypass").hidden = !on; $("ef-bypass-yes").setAttribute("aria-pressed", String(on)); $("ef-bypass-no").setAttribute("aria-pressed", String(!on)); }
  function saveEquipment(ev) {
    ev.preventDefault();
    var c = J.get().customer, t = $("ef-equipment_type").value; if (!c) return;
    if (!t) { $("ef-type-err").hidden = false; $("ef-types").querySelector("button").focus(); return; }
    var names = ["manufacturer", "model_number", "serial_number", "installation_date", "equipment_location", "notes"], v = { equipment_type: t };
    names.forEach(function (n) { v[n] = $("ef-" + n).value.trim() || null; });
    var bypass = t === "backflow" && $("ef-bypass-yes").getAttribute("aria-pressed") === "true";
    v.backflow_assembly_type = t === "backflow" ? ($("ef-backflow_assembly_type").value || null) : null;
    ["bypass_assembly_type", "bypass_manufacturer", "bypass_model_number", "bypass_serial_number", "bypass_assembly_size"].forEach(function (n) { v[n] = bypass ? ($("ef-" + n).value.trim() || null) : null; });
    var btn = $("ef-save"), ok = fresh("save-equip"), forId = c.id; btn.disabled = true; btn.textContent = "Saving…";
    D.createEquipment(forId, v).then(function (r) {   // customer_id comes from the active customer, never typed
      if (!ok() || !J.get().customer || J.get().customer.id !== forId) return;
      if (!r || !r.ok) { showMsg("cm-equipment-msg", (r && r.message) || "Couldn't save. Try again.", "warn"); return; }
      location.hash = "#profile";
    }).catch(function () { if (ok()) showMsg("cm-equipment-msg", "Couldn't save. Check your signal and try again.", "error"); })
      .then(function () { btn.disabled = false; btn.textContent = "Save equipment"; });
  }

  /* ---------- history ---------- */
  function renderHistory() {
    var c = J.get().customer, box = $("cm-history"), ok = fresh("history"); if (!c) return;
    clear($("cm-history-filters")); skeletons(box, 3);
    Promise.all([D.listEquipment(c.id), D.listInspections(c.id)]).then(function (r) {
      if (!ok()) return;
      equipCache = r[0]; historyCache = r[1]; renderFilters(); applyHistory();
    }).catch(function () { if (ok()) errorBox(box, "Couldn't load service history.", renderHistory); });
  }
  function renderFilters() {
    var box = clear($("cm-history-filters"));
    var opts = [["all", "All"], ["draft", "Drafts"], ["completed", "Completed"]].concat(equipCache.map(function (e) { return ["eq" + e.id, [e.manufacturer, J.typeLabel(e.equipment_type)].filter(Boolean).join(" ")]; }));
    opts.forEach(function (o) {
      box.appendChild(el("button", { type: "button", class: "cm-chip", "aria-pressed": String(histFilter === o[0]), text: o[1], onclick: function () { histFilter = o[0]; renderFilters(); applyHistory(); } }));
    });
  }
  function applyHistory() {
    var list = historyCache.filter(function (i) {
      if (histFilter === "all") return true;
      if (histFilter === "draft" || histFilter === "completed") return i.inspections_status === histFilter;
      return "eq" + i.equipment_id === histFilter;
    });
    renderHistoryList($("cm-history"), list, false);
  }
  function renderHistoryList(box, list, compact) {
    clear(box);
    if (!list.length) { box.appendChild(el("p", { class: "cm-empty", text: histFilter === "all" || compact ? "No service records yet." : "Nothing matches this filter." })); return; }
    var year = null;
    list.forEach(function (i) {
      var y = String(i.inspection_date || "").slice(0, 4);
      if (!compact && y !== year) { year = y; box.appendChild(el("h2", { class: "cm-year", text: y })); }
      var e = equipById(i.equipment_id) || i.equipment_snapshot || {}, cl = CHECKLIST[i.checklist_type];
      var title = (cl ? cl.name : "Service") + (i.checklist_type === "backflow" ? "" : " checklist");
      var sub = fmtDate(i.inspection_date) + (e.manufacturer ? " · " + [e.manufacturer, e.model_number].filter(Boolean).join(" ") : "");
      var demo = i.demo && D.isDemo ? badge("Demo", "muted") : null;
      if (i.inspections_status === "completed") {
        box.appendChild(el("button", { type: "button", class: "cm-hist", onclick: function () { viewRecord(i.id); } }, [
          el("span", { class: "cm-hist-b" }, [el("b", { text: title }), el("span", { text: sub }), !compact && i.technician_notes ? el("span", { class: "cm-muted", text: i.technician_notes }) : null]), demo, statusBadge("completed")]));
      } else {
        box.appendChild(el("div", { class: "cm-hist is-draft" }, [
          el("span", { class: "cm-hist-b" }, [el("b", { text: title }), el("span", { text: sub })]), demo, statusBadge("draft"),
          compact ? null : el("button", { type: "button", class: "cm-btn cm-btn-primary cm-hist-go", text: "Draft continuation unavailable", disabled: true, onclick: function () { continueDraft(i); } })
        ]));
      }
    });
  }
  function continueDraft(i) {
    var eq = equipById(i.equipment_id); if (!eq) return;
    J.setEquipment(eq);
    askChecklist({ mode: "continue", equipment: eq, inspection: i });
  }
  // view a completed record: always re-fetched by id and checked against the active customer
  function viewRecord(id) {
    var c = J.get().customer, ok = fresh("record"); if (!c) return;
    D.getInspection(id).then(function (i) {
      if (!ok()) return;
      var ownEquip = i && equipCache.some(function (e) { return e.id === i.equipment_id && e.customer_id === c.id; });
      if (!i || !ownEquip || i.inspections_status !== "completed") return;
      currentRecord = i; renderRecord(i);
      if (location.hash === "#record") route(); else location.hash = "#record";
    }).catch(function () { /* stays on history */ });
  }
  function renderRecord(i) {
    var box = clear($("cm-record")), cs = i.customer_snapshot || {}, es = i.equipment_snapshot || {}, cl = CHECKLIST[i.checklist_type];
    box.appendChild(el("div", { class: "cm-locked" }, [el("b", { text: "Completed " + fmtDate(i.completed_at || i.inspection_date) + "." }), " Read-only: it can't be changed."]));
    if (i.demo && D.isDemo) box.appendChild(el("p", { class: "cm-msg cm-msg-info cm-pad", text: "Fictional demo record." }));
    var dl = el("dl", { class: "cm-contact cm-pad" });
    [["Checklist", cl ? cl.name : i.checklist_type], ["Date", fmtDate(i.inspection_date)], ["Customer (as of that day)", cs.full_name], ["Address", addr(cs)],
     ["Equipment", [es.manufacturer, es.model_number].filter(Boolean).join(" ")], ["Serial", es.serial_number], ["Location", es.equipment_location], ["Technician notes", i.technician_notes]]
      .forEach(function (r) { dl.appendChild(el("dt", { text: r[0] })); dl.appendChild(el("dd", { text: r[1] || "—" })); });
    box.appendChild(dl);
    if (!D.isDemo) {
      box.appendChild(el("p", {
        class: "cm-msg cm-msg-info cm-pad",
        text: "Summary only. Full inspection details are not available yet."
      }));
    }
    var data = i.checklist_data && typeof i.checklist_data === "object" ? i.checklist_data : null;
    if (data && Object.keys(data).length) {
      box.appendChild(el("h2", { class: "cm-rec-h cm-pad", text: "Checklist results" }));
      var rd = el("dl", { class: "cm-contact cm-pad cm-readonly" });
      Object.keys(data).forEach(function (k) { rd.appendChild(el("dt", { text: k })); rd.appendChild(el("dd", { text: String(data[k]) })); });
      box.appendChild(rd);
    }
  }

  /* ---------- wiring ---------- */
  function start() {
    $("cm-demo-note").hidden = false;
    $("cm-q").addEventListener("input", function () { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, 200); });
    $("cm-q").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); clearTimeout(searchTimer); runSearch(); } });
    $("cm-q-clear").addEventListener("click", function () { $("cm-q").value = ""; runSearch(); $("cm-q").focus(); });
    $("cm-customer-form").addEventListener("submit", function (e) { e.preventDefault(); saveCustomer(false); });
    $("cf-save-equip").addEventListener("click", function () { saveCustomer(true); });
    ["cf-full_name", "cf-phone", "cf-street_address"].forEach(function (id) { $(id).addEventListener("input", function () { clearTimeout(dupeTimer); dupeTimer = setTimeout(checkDupes, 500); }); });
    $("cm-edit").addEventListener("click", function () { location.hash = "#edit"; });
    $("cm-call").addEventListener("click", function () { callCustomer("tel"); });
    $("cm-text").addEventListener("click", function () { callCustomer("sms"); });
    $("cm-map").addEventListener("click", directions);
    $("ef-types").addEventListener("click", function (e) { var b = e.target.closest(".cm-choice"); if (b) setType(b.getAttribute("data-type")); });
    $("ef-bypass-yes").addEventListener("click", function () { setBypass(true); });
    $("ef-bypass-no").addEventListener("click", function () { setBypass(false); });
    $("ef-loc-chips").addEventListener("click", function (e) {
      var b = e.target.closest(".cm-chip"); if (!b) return;
      Array.prototype.forEach.call(this.querySelectorAll(".cm-chip"), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      $("ef-equipment_location").value = b.textContent; $("ef-equipment_location").focus();
    });
    $("cm-equipment-form").addEventListener("submit", saveEquipment);
    $("cm-confirm-yes").addEventListener("click", confirmYes);
    $("cm-confirm-no").addEventListener("click", closeConfirm);
    $("cm-confirm").addEventListener("click", function (e) { if (e.target === this) closeConfirm(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("cm-confirm").hidden) closeConfirm(); });
    window.addEventListener("hashchange", route);
    route();
  }
  document.addEventListener("DOMContentLoaded", function () { waitForAuth().then(function (allowed) {
      if (allowed === true) start();
    }); });
})();
