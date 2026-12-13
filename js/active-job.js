/* =========================================================
   AIRTECH HVAC — Active customer / equipment (Phase 1)
   ---------------------------------------------------------
   Holds which customer and which piece of equipment the
   technician is working on, and draws the bar under the header.

   Phase 1: kept in page memory only (lost on reload or when
   leaving the page). Carrying it to the checklist pages is
   Phase 3 and waits for ChatGPT's decision (proposal: only the
   two ID numbers in sessionStorage, cleared on logout).
   Nothing here is written to localStorage, the URL or the console.
   ========================================================= */
(function () {
  "use strict";
  var state = { customer: null, equipment: null };
  var listeners = [];

  var TYPE_LABEL = {
    air_conditioner: "Air conditioner", heat_pump: "Heat pump", gas_furnace: "Gas furnace", air_handler: "Air handler",
    mini_split: "Mini split", water_heater: "Water heater", backflow: "Backflow assembly", other: "Equipment"
  };
  function typeLabel(t) { return TYPE_LABEL[t] || "Equipment"; }
  function equipLabel(e) {
    if (!e) return "";
    return [e.manufacturer, typeLabel(e.equipment_type).toLowerCase()].filter(Boolean).join(" ") + (e.equipment_location ? ", " + e.equipment_location : "");
  }

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  function render() {
    var bar = document.getElementById("cm-active");
    if (!bar) return;
    bar.textContent = "";
    if (!state.customer) { bar.hidden = true; return; }
    bar.hidden = false;
    var tag = el("span", "cm-active-tag", "Active");
    var txt = el("span", "cm-active-txt");
    var name = el("b", null, state.customer.full_name);
    txt.appendChild(name);
    if (state.customer.street_address) txt.appendChild(document.createTextNode(" · " + state.customer.street_address));
    var sub = el("span", "cm-active-sub", state.equipment ? "Equipment: " + equipLabel(state.equipment) : "No equipment selected");
    txt.appendChild(sub);
    var change = el("button", "cm-active-change", "Change");
    change.type = "button";
    change.addEventListener("click", function () { api.clear(); location.hash = "#search"; });
    bar.appendChild(tag); bar.appendChild(txt); bar.appendChild(change);
  }

  var api = {
    get: function () { return { customer: state.customer, equipment: state.equipment }; },
    setCustomer: function (c) {
      var changed = !state.customer || !c || state.customer.id !== c.id;
      state.customer = c || null;
      if (changed) state.equipment = null;   // a different customer never keeps the old unit
      render(); listeners.forEach(function (f) { f(api.get()); });
    },
    setEquipment: function (e) {
      if (e && (!state.customer || e.customer_id !== state.customer.id)) return false;   // equipment must belong to the active customer
      state.equipment = e || null;
      render(); listeners.forEach(function (f) { f(api.get()); });
      return true;
    },
    clear: function () { state.customer = null; state.equipment = null; render(); listeners.forEach(function (f) { f(api.get()); }); },
    onChange: function (f) { listeners.push(f); },
    typeLabel: typeLabel,
    equipLabel: equipLabel
  };
  window.AirtechActiveJob = api;

  document.addEventListener("click", function (ev) {
    if (ev.target.closest && ev.target.closest("[data-logout]")) api.clear();
  }, true);
  document.addEventListener("DOMContentLoaded", render);
})();
