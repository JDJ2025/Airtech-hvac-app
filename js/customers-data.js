/* =========================================================
   AIRTECH HVAC - Customer Management: DATA LAYER
   Supabase read-only integration.

   Permissions are enforced by Supabase.
   Customer data must not be stored in localStorage,
   URLs or console logs.

   Saving and checklist integration remain disabled.
   ========================================================= */
(function () {
  "use strict";

  var assemblyTypes = [
    { code: "RP", label: "RP — Reduced Pressure Principle Assembly" },
    { code: "DCVA", label: "DCVA — Double Check Valve Assembly" },
    { code: "PVB", label: "PVB — Pressure Vacuum Breaker" },
    { code: "SVB", label: "SVB — Spill-Resistant Vacuum Breaker" },
    { code: "RPDA", label: "RPDA — Reduced Pressure Detector Assembly" },
    { code: "DCDA", label: "DCDA — Double Check Detector Assembly" }
  ];


  async function readRecords(name) {
    if (await window.AirtechAuthReady !== true) {
      throw new Error("Access denied.");
    }

    var client = window.airtechSupabase;
    if (!client) {
      throw new Error("Database unavailable.");
    }

    var result = await client.rpc(name);

    if (result.error || !Array.isArray(result.data)) {
      throw new Error("Unable to retrieve records.");
    }

    return result.data;
  }

  function digits(value) {
    return String(value || "").replace(/[^0-9]/g, "");
  }

  function customerRow(row) {
    return Object.assign({}, row, {
      id: row.customer_id
    });
  }

  function equipmentRow(row) {
    return Object.assign({}, row, {
      id: row.equipment_id,
      backflow_assembly_type: row.assembly_type
    });
  }

  function inspectionRow(row) {
    return Object.assign({}, row, {
      id: row.inspection_id,
      inspections_status: row.inspection_status
    });
  }

  async function notConnected() {
    return {
      ok: false,
      error: "not_connected",
      message: "Database saving is not enabled yet."
    };
  }

  window.AirtechCustomersData = {
    isDemo: false,

    searchCustomers: async function (query) {
      var q = String(query || "").trim().toLowerCase();
      var qd = digits(q);

      if (!q) return [];

      var rows = await readRecords(
        "get_accessible_customers"
      );

      return rows.filter(function (c) {
        var text = [
          c.full_name, c.street_address,
          c.city, c.state, c.zip, c.email
        ].join(" ").toLowerCase();

        return text.indexOf(q) >= 0 ||
          (qd.length >= 3 &&
           digits(c.phone).indexOf(qd) >= 0);
      }).map(customerRow);
    },

    recentCustomers: async function () {
      return [];
    },

    getCustomer: async function (id) {
      var rows = await readRecords(
        "get_accessible_customers"
      );

      var row = rows.find(function (c) {
        return c.customer_id === id;
      });

      return row ? customerRow(row) : null;
    },

    listEquipment: async function (customerId) {
      var rows = await readRecords(
        "get_accessible_equipment"
      );

      return rows.filter(function (e) {
        return e.customer_id === customerId;
      }).map(equipmentRow);
    },

    listInspections: async function (customerId) {
      var rows = await readRecords(
        "get_accessible_inspections_v2"
      );

      return rows.filter(function (i) {
        return i.customer_id === customerId;
      }).map(inspectionRow);
    },

    getInspection: async function (id) {
      var rows = await readRecords(
        "get_accessible_inspections_v2"
      );

      var row = rows.find(function (i) {
        return i.inspection_id === id;
      });

      return row ? inspectionRow(row) : null;
    },

    listBackflowAssemblyTypes: async function () {
      return JSON.parse(JSON.stringify(assemblyTypes));
    },

    findPossibleDuplicates: async function () {
      return [];
    },

    createCustomer: notConnected,
    updateCustomer: notConnected,
    createEquipment: notConnected
  };
})();
