/* =========================================================
   AIRTECH HVAC — Customer Management: DATA LAYER (Phase 1)
   ---------------------------------------------------------
   The screens (customers-ui.js) only ever call the functions
   below. In Phase 1 they return FICTIONAL demo data. ChatGPT
   replaces each function body with the approved Supabase call
   in Phase 2/4; the names, arguments and returned shapes stay
   the same so the screens need no changes.

   Rules for whoever connects this:
   - All permissions are enforced by Supabase (RLS + functions).
   - Never write customer data to localStorage, the URL or the console.
   - Every function returns a Promise. On failure, throw an Error
     (the screens show a friendly message and a Retry button).
   ========================================================= */
(function () {
  "use strict";

  var DEMO = true; // Phase 1: everything below is made up.

  /* ---------- fictional demo records (remove before connecting) ---------- */
  var customers = [
    { id: 1042, created_at: "2025-03-03T14:10:00Z", full_name: "Dana Whitfield", phone: "(440) 555-0142", email: "dana.w@example.com", street_address: "418 Maple Ridge Dr", city: "Avon", state: "OH", zip: "44011" },
    { id: 1187, created_at: "2025-08-19T16:02:00Z", full_name: "Robert Whitfield", phone: "(440) 555-0198", email: "", street_address: "2260 Elm Hollow Ct", city: "Avon", state: "OH", zip: "44011" },
    { id: 1203, created_at: "2025-11-02T13:45:00Z", full_name: "Pine Court Apartments (demo)", phone: "(440) 555-0110", email: "office@example.com", street_address: "55 Whitmore Ave", city: "Elyria", state: "OH", zip: "44035" },
    { id: 1215, created_at: "2026-01-12T15:20:00Z", full_name: "Lakeview Grill (demo)", phone: "(440) 555-0126", email: "", street_address: "92 Harbor Point Rd", city: "Lorain", state: "OH", zip: "44052" },
    { id: 1230, created_at: "2026-04-08T12:00:00Z", full_name: "Marcus Reyes", phone: "(440) 555-0173", email: "m.reyes@example.com", street_address: "7 Quarry Ln", city: "Elyria", state: "OH", zip: "44035" },
    { id: 1244, created_at: "2026-06-21T18:30:00Z", full_name: "Kendra Ashby", phone: "(440) 555-0167", email: "", street_address: "31 Birch Bend", city: "Amherst", state: "OH", zip: "44001" }
  ];
  var equipment = [
    { id: 501, created_at: "2025-03-03T14:20:00Z", customer_id: 1042, equipment_type: "air_conditioner", manufacturer: "Carrier", model_number: "24ACC636", serial_number: "2317E0XXXX", installation_date: "2019-06-14", equipment_location: "Garage side", notes: "", backflow_assembly_type: null, bypass_assembly_type: null, bypass_manufacturer: null, bypass_model_number: null, bypass_serial_number: null, bypass_assembly_size: null },
    { id: 502, created_at: "2025-03-03T14:25:00Z", customer_id: 1042, equipment_type: "backflow", manufacturer: "Watts", model_number: "909", serial_number: "BF-0045XX", installation_date: "2018-04-02", equipment_location: "Basement, main line", notes: "Shutoff behind the water heater.", backflow_assembly_type: "RP", bypass_assembly_type: "DCVA", bypass_manufacturer: "Watts", bypass_model_number: "007M1", bypass_serial_number: "DC-1180XX", bypass_assembly_size: "3/4\"" },
    { id: 506, created_at: "2025-03-03T14:30:00Z", customer_id: 1042, equipment_type: "gas_furnace", manufacturer: "Carrier", model_number: "59SC5", serial_number: "4418A2XXXX", installation_date: "2019-06-14", equipment_location: "Basement", notes: "", backflow_assembly_type: null, bypass_assembly_type: null, bypass_manufacturer: null, bypass_model_number: null, bypass_serial_number: null, bypass_assembly_size: null },
    { id: 503, created_at: "2025-08-19T16:10:00Z", customer_id: 1187, equipment_type: "gas_furnace", manufacturer: "Lennox", model_number: "EL296V", serial_number: "5821H0XXXX", installation_date: "2016-10-01", equipment_location: "Basement", notes: "", backflow_assembly_type: null, bypass_assembly_type: null, bypass_manufacturer: null, bypass_model_number: null, bypass_serial_number: null, bypass_assembly_size: null },
    { id: 504, created_at: "2026-01-12T15:30:00Z", customer_id: 1215, equipment_type: "heat_pump", manufacturer: "Trane", model_number: "XR16", serial_number: "21334XXXX", installation_date: "2021-05-20", equipment_location: "Roof", notes: "Roof hatch key at the bar.", backflow_assembly_type: null, bypass_assembly_type: null, bypass_manufacturer: null, bypass_model_number: null, bypass_serial_number: null, bypass_assembly_size: null },
    { id: 505, created_at: "2026-04-08T12:10:00Z", customer_id: 1230, equipment_type: "water_heater", manufacturer: "A.O. Smith", model_number: "GCR-50", serial_number: "1919A0XXXX", installation_date: "2019-09-09", equipment_location: "Utility closet", notes: "", backflow_assembly_type: null, bypass_assembly_type: null, bypass_manufacturer: null, bypass_model_number: null, bypass_serial_number: null, bypass_assembly_size: null }
  ];
  // FICTIONAL demo inspections (demo: true). Covers: drafts, completed, several units, filters, read-only details.
  var inspections = [
    { id: 9001, demo: true, created_at: "2026-12-02T15:00:00Z", equipment_id: 502, inspection_date: "2026-12-02", checklist_type: "backflow", inspections_status: "draft", technician_notes: "", completed_at: null },
    { id: 9005, demo: true, created_at: "2026-11-18T15:00:00Z", equipment_id: 506, inspection_date: "2026-11-18", checklist_type: "gas_furnace", inspections_status: "draft", technician_notes: "Waiting on inducer motor.", completed_at: null },
    { id: 9002, demo: true, created_at: "2026-10-14T17:00:00Z", equipment_id: 501, inspection_date: "2026-10-14", checklist_type: "air_conditioner", inspections_status: "completed", technician_notes: "Demo record. Replaced 45/5 run capacitor. Coil rinsed.", completed_at: "2026-10-14T18:05:00Z",
      checklist_data: { "Supply air": "56 °F", "Return air": "75 °F", "Suction pressure": "128 psig", "Liquid pressure": "335 psig", "Capacitor": "Replaced (45/5 µF)" }, customer_snapshot: { full_name: "Dana Whitfield", street_address: "418 Maple Ridge Dr", city: "Avon", state: "OH", zip: "44011", phone: "(440) 555-0142" }, equipment_snapshot: { equipment_type: "air_conditioner", manufacturer: "Carrier", model_number: "24ACC636", serial_number: "2317E0XXXX", equipment_location: "Garage side" } },
    { id: 9006, demo: true, created_at: "2025-11-20T15:00:00Z", equipment_id: 506, inspection_date: "2025-11-20", checklist_type: "gas_furnace", inspections_status: "completed", technician_notes: "Demo record. Annual tune-up.", completed_at: "2025-11-20T16:10:00Z",
      checklist_data: { "Gas pressure (manifold)": "3.5 in. w.c.", "Temperature rise": "45 °F", "CO in flue": "12 ppm", "Flame sensor": "Cleaned" }, customer_snapshot: { full_name: "Dana Whitfield", street_address: "418 Maple Ridge Dr", city: "Avon", state: "OH", zip: "44011", phone: "(440) 555-0142" }, equipment_snapshot: { equipment_type: "gas_furnace", manufacturer: "Carrier", model_number: "59SC5", serial_number: "4418A2XXXX", equipment_location: "Basement" } },
    { id: 9007, demo: true, created_at: "2025-06-03T15:00:00Z", equipment_id: 501, inspection_date: "2025-06-03", checklist_type: "air_conditioner", inspections_status: "completed", technician_notes: "Demo record. Spring start-up.", completed_at: "2025-06-03T16:00:00Z",
      checklist_data: { "Supply air": "55 °F", "Return air": "74 °F", "Filter": "Replaced" }, customer_snapshot: { full_name: "Dana Whitfield", street_address: "418 Maple Ridge Dr", city: "Avon", state: "OH", zip: "44011", phone: "(440) 555-0142" }, equipment_snapshot: { equipment_type: "air_conditioner", manufacturer: "Carrier", model_number: "24ACC636", serial_number: "2317E0XXXX", equipment_location: "Garage side" } },
    { id: 9003, demo: true, created_at: "2025-04-22T14:00:00Z", equipment_id: 502, inspection_date: "2025-04-22", checklist_type: "backflow", inspections_status: "completed", technician_notes: "Demo record.", completed_at: "2025-04-22T14:40:00Z",
      checklist_data: { "Result": "Passed (demo values)" }, customer_snapshot: { full_name: "Dana Whitfield", street_address: "418 Maple Ridge Dr", city: "Avon", state: "OH", zip: "44011", phone: "(440) 555-0142" }, equipment_snapshot: { equipment_type: "backflow", manufacturer: "Watts", model_number: "909", serial_number: "BF-0045XX", equipment_location: "Basement, main line", backflow_assembly_type: "RP" } },
    { id: 9004, demo: true, created_at: "2025-11-20T15:00:00Z", equipment_id: 503, inspection_date: "2025-11-20", checklist_type: "gas_furnace", inspections_status: "completed", technician_notes: "Demo record. Annual tune-up.", completed_at: "2025-11-20T16:00:00Z",
      checklist_data: { "CO in flue": "8 ppm" },
      customer_snapshot: { full_name: "Robert Whitfield", street_address: "2260 Elm Hollow Ct", city: "Avon", state: "OH", zip: "44011", phone: "(440) 555-0198" },
      equipment_snapshot: { equipment_type: "gas_furnace", manufacturer: "Lennox", model_number: "EL296V", serial_number: "5821H0XXXX", equipment_location: "Basement" } }
  ];
  // code = the exact value stored in the database; label = what the technician sees
  var assemblyTypes = [
    { code: "RP", label: "RP — Reduced Pressure Principle Assembly" },
    { code: "DCVA", label: "DCVA — Double Check Valve Assembly" },
    { code: "PVB", label: "PVB — Pressure Vacuum Breaker" },
    { code: "SVB", label: "SVB — Spill-Resistant Vacuum Breaker" },
    { code: "RPDA", label: "RPDA — Reduced Pressure Detector Assembly" },
    { code: "DCDA", label: "DCDA — Double Check Detector Assembly" }
  ];

  /* ---------- helpers ---------- */
  function wait(v) { return new Promise(function (res) { setTimeout(function () { res(v); }, 250); }); }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function digits(s) { return String(s || "").replace(/\D/g, ""); }
  function notConnected() {
    return wait({ ok: false, error: "not_connected", message: "Saving isn't connected yet. This screen is a preview with demo data." });
  }
  function withCounts(c) {
    var eq = equipment.filter(function (e) { return e.customer_id === c.id; });
    var ids = eq.map(function (e) { return e.id; });
    var visits = inspections.filter(function (i) { return ids.indexOf(i.equipment_id) >= 0; }).map(function (i) { return i.inspection_date; }).sort();
    var out = copy(c); out.equipment_count = eq.length; out.last_visit = visits.length ? visits[visits.length - 1] : null;
    return out;
  }

  /* ---------- the API the screens use ---------- */
  window.AirtechCustomersData = {
    isDemo: DEMO,

    /** Search by name, phone, street, city or ZIP. Returns Customer[] (+ equipment_count, last_visit when available). */
    searchCustomers: function (query) {
      var q = String(query || "").trim().toLowerCase(), qd = digits(q);
      if (!q) return wait([]);
      var hits = customers.filter(function (c) {
        var text = [c.full_name, c.street_address, c.city, c.zip, c.email].join(" ").toLowerCase();
        return text.indexOf(q) >= 0 || (qd.length >= 3 && digits(c.phone).indexOf(qd) >= 0);
      });
      return wait(hits.map(withCounts));
    },

    /** Customers this technician opened most recently (future: kept on the server). */
    recentCustomers: function () { return wait([1042, 1215, 1230].map(function (id) { return withCounts(customers.filter(function (c) { return c.id === id; })[0]); })); },

    /** One customer by id, or null if not found / not allowed. */
    getCustomer: function (id) {
      var c = customers.filter(function (x) { return x.id === id; })[0];
      return wait(c ? withCounts(c) : null);
    },

    /** Equipment[] for one customer. */
    listEquipment: function (customerId) {
      return wait(copy(equipment.filter(function (e) { return e.customer_id === customerId; })));
    },

    /** Inspection[] for one customer (all equipment), newest first. */
    listInspections: function (customerId) {
      var ids = equipment.filter(function (e) { return e.customer_id === customerId; }).map(function (e) { return e.id; });
      return wait(copy(inspections.filter(function (i) { return ids.indexOf(i.equipment_id) >= 0; }).sort(function (a, b) { return a.inspection_date < b.inspection_date ? 1 : -1; })));
    },

    /** One inspection by id, or null. Used to view a completed record or continue a draft. */
    getInspection: function (id) {
      var i = inspections.filter(function (x) { return x.id === id; })[0];
      return wait(i ? copy(i) : null);
    },

    /** Options for the backflow assembly type list (from backflow_assembly_types). */
    listBackflowAssemblyTypes: function () { return wait(copy(assemblyTypes)); },

    /** Possible duplicates for a new customer: same phone, or same name + street. */
    findPossibleDuplicates: function (fields) {
      var ph = digits(fields.phone), name = String(fields.full_name || "").trim().toLowerCase(), st = String(fields.street_address || "").trim().toLowerCase();
      var hits = customers.filter(function (c) {
        return (ph.length >= 7 && digits(c.phone) === ph) || (name && st && c.full_name.toLowerCase() === name && c.street_address.toLowerCase() === st);
      });
      return wait(hits.map(withCounts));
    },

    /* Writes: Phase 4. Each returns { ok: true, id } or { ok: false, error, message }. */
    createCustomer: function (fields) { return notConnected(); },
    updateCustomer: function (id, fields) { return notConnected(); },
    createEquipment: function (customerId, fields) { return notConnected(); }
  };
})();
