/* =========================================================
   BackFlowServ.com: State of Ohio Backflow Test Report
   (The BackFlow tab is branded BackFlowServ.com, not AIRTECH HVAC.)
   "Annual Test & Maintenance Report for Backflow Prevention Assemblies"
   ---------------------------------------------------------
   Every field on the State form is here. Taps instead of typing:
   - pick the assembly type → only its tests show
   - type a reading → Pass/Fail is suggested from the standard
     minimum (tech can change it)
   - Re-Test After Repair only appears when something fails
   - tester name / Ohio cert / contractor # remembered on device
   The PDF prints a State-style grid with all three assemblies.
   ========================================================= */
(function () {
  "use strict";
  var root = document.getElementById("checklist-root");
  if (!root) return;

  var KEY = "airtech_draft_backflow-testing";
  var TESTER_KEY = "airtech_tester_profile";
  // BackFlowServ.com branding (BackFlow tab only). Add the email and logo file here.
  var CO = {
    name: "BackFlowServ.com",
    website: "BackFlowServ.com",
    email: "info@backflowserv.com",
    phone: "440.252.0018",
    logo: "../assets/backflowserv-logo.png"
  };
  var TARGET_MIN = 30;   // backflow goal: 30 minutes

  /* ---------- the State form's assemblies and tests ---------- */
  var TYPES = {
    dc: { name: "Double Check Assembly", short: "Double Check", tests: [
      { id: "outlet", label: "Outlet Valve" },
      { id: "check1", label: "1st Check Valve", unit: "psid", min: 1.0 },
      { id: "check2", label: "2nd Check Valve", unit: "psid", min: 1.0 },
    ]},
    rp: { name: "Reduced Pressure Assembly", short: "Reduced Pressure", tests: [
      { id: "check1", label: "1st Check Valve", unit: "psid", min: 5.0, note: "and 3 psi above relief" },
      { id: "relief", label: "Relief Valve Opening Point", unit: "psid", min: 2.0 },
      { id: "check2", label: "2nd Check Valve" },
      { id: "outlet", label: "Outlet Valve" },
    ]},
    pvb: { name: "Pressure Vacuum Breaker", short: "Vacuum Breaker", tests: [
      { id: "airinlet", label: "Air Inlet Valve", unit: "psig", min: 1.0 },
      { id: "check", label: "Check Valve", unit: "psig", min: 1.0 },
    ]},
  };
  var LOCATIONS = ["Meter Pit", "Penthouse", "Mechanical Room", "Basement", "Boiler Room"];
  var MAKES = ["Watts", "Febco", "Wilkins / Zurn", "Ames", "Apollo", "Other"];
  var SIZES = ['3/4"', '1"', '1-1/4"', '1-1/2"', '2"', '2-1/2"', '3"', '4"', '6"', '8"', '10"', "Other"];
  var PROTECTION = ["Domestic", "Fire Line", "Irrigation", "Boiler Feed", "Process", "Other"];
  var REPAIRS = ["Rubber kit installed", "1st check rebuilt", "2nd check rebuilt", "Relief valve rebuilt", "Air inlet kit", "Springs replaced", "Debris cleaned", "Shutoff valve replaced"];

  /* ---------- Ohio DOC Backflow Prevention Manual: procedure (verbatim) ---------- */
  var PRE = {
    rule: "ALL BACKFLOW ASSEMBLIES SHALL BE TESTED ON SITE WHILE INSTALLED IN THE PIPING SYSTEM AND SHALL NOT BE REMOVED FOR TESTING PURPOSES",
    intro: "When you test a backflow prevention assembly, you are certifying that a device is operating properly and that the readings that you indicate on the test sheet are accurate and true.",
    groups: [
      { title: "The following checklist is intended to assist you in preparing to perform a test:", items: [
        "check that you have the work order for the test location address",
        "check that your gauge is accurately calibrated",
        "check that you have the appropriate test form"] },
      { title: "Upon arrival at the premises, the first thing that you should do is contact the owner or maintenance man and remind him that you will have to turn the water off to perform the test.", items: [
        "Owner / maintenance contacted and reminded that the water will be turned off"] },
      { title: "The following checklist is intended to provide direction as you approach the device:", items: [
        "check the manufacturer, size and serial number on the device to ensure that you are at the right device",
        "check that all four test cocks are in place and accessible",
        "check that no connections have been made prior to the device",
        "check that a bypass has not been installed around the device",
        "check for signs of leakage on the floor if you are testing a reduced pressure principle backflow preventer"] },
      { title: "The first thing that you must do before beginning the test is to flush the test cocks. This removes any debris that may have accumulated in the test cock so that it does not enter the test gauge and damage the internal components. When flushing the test cocks on a testing a reduced pressure assembly, you should use the following procedure to ensure that you do not cause the differential relief valve to open prior to your test.", items: [
        "Slightly open test cock number 4 and let the water run",
        "Open and then close test cock number 2",
        "Open and then close test cock number 3",
        "Close test cock number 4"] },
    ],
  };
  var GAUGE_NOTES = [
    "To ensure the continued satisfactory operation of backflow prevention devices, the devices must be periodically inspected and tested by individuals who are approved by the supplier of water in the case of containment protection and by the Ohio DOC in the case of isolation protection.",
    "All backflow preventers are equipped with test cocks and must be tested before being put into service and at least every twelve months thereafter.",
    "If a device has been replaced or if the supply line piping is altered or changed, the device shall be tested before being returned to service.",
    "A device shall be tested after any routine maintenance, such as cleaning or internal inspection. If a device is repaired or overhauled, it shall be tested before returning to service.",
    "When testing an assembly, make sure that the high-pressure, low-pressure and vent hoses are connected to the proper test cocks. To avoid damage to the test gauge, open the test cocks slowly when bleeding air through the vent hose.",
    "The gauge most commonly used to test a backflow prevention device is a pressure differential gauge. This gauge compares the difference between two pressures and indicates the difference between the two pressures. The gauge indicates pressure in pounds and two tenths of a pound as pounds per square inch differential or psid.",
    "Gauge components: high pressure control valve, low pressure control valve, vent control valve, high pressure hose connector, low pressure hose connector, vent hose connector.",
  ];
  var ASSE1013 = [
    { id: "setup", title: "Setup", steps: [
      "Install hose adapters and flush test cocks #2, #3, #4",
      "Close all control valves on the test gauge",
      "Close shut-off valve #2"] },
    { id: "t1", title: "Test 1", purpose: "To test Check Valve #1",
      req: "Check Valve #1 must indicate a pressure differential equal to or greater than 5 psid to continue the test",
      steps: [
        "Connect the high pressure hose to test cock #2",
        "Connect the low pressure hose to test cock #3",
        "Open test cock #3",
        "Open test cock #2",
        "Open the vent control valve on the gauge",
        "Open the high control valve to bleed any air from the hose and gauge",
        "Close the high control valve",
        "Open the low control valve to bleed any air from the hose and gauge",
        "Close the low control valve",
        "Observe the gage to verify that Check Valve #1 is creating a minimum pressure differential equal to or greater than 5 psid in order to continue the test. Record the reading on the test form"],
      record: { test: "check1", label: "Check Valve #1 reading", unit: "psid" } },
    { id: "t2", title: "Test 2", purpose: "To test the Pressure Differential Relief Valve",
      req: "The Relief Valve must maintain a pressure differential of at least 2 psid between the Relief Valve Zone and the supply pressure",
      steps: [
        "Close the vent control valve",
        "Open the high control valve",
        "Slightly open the low control valve to slowly increase the water pressure in the intermediate pressure zone, the gauge needle should begin to drop toward zero and observe when water first begins to discharge from the relief port.",
        "Observe the gauge reading at which this discharge is first occurring and record the psid reading shown on the gauge.",
        "Record the Relief Valve as passed if water discharged at 2 psid or greater",
        "Compare the gauge reading obtained for Check Valve #1 and the Relief Valve. The Check Valve #1 psid must be 3psi or greater than the Relief Valve psid for Check Valve #1 to pass.",
        "Close the high and low control valves"],
      record: { test: "relief", label: "Relief Valve opening point", unit: "psid" }, compare: true },
    { id: "t3", title: "Test 3", purpose: "To test Check Valve #2",
      req: "Check Valve #2 must hold tightly against backpressure",
      steps: [
        "Open the vent control valve",
        "Open the high control valve to bleed any air from the hose and gauge",
        "Close the high control valve",
        "Open the low control valve to bleed any air from the hose and gauge",
        "Close the low control valve",
        "Connect the vent hose to test cock #4",
        "Open the high control valve",
        "While observing the gauge, open test cock #4. The gauge needle may drop slightly then should remain static if Check Valve #2 is holding tightly. If the gauge needle does not remain static and continues to drop downward and the relief valve starts to discharge water, then check valve #2 is leaking.",
        "Record Check Valve #2 as either pass or fail on the test form"],
      record: { test: "check2", label: "Check Valve #2" } },
    { id: "t4", title: "Test 4", purpose: "To test Shut-Off Valve #2",
      req: "Shut-Off Valve #2 must be drip-tight in order to obtain accurate test readings",
      steps: [
        "While observing the gauge, close test cock #2. The gauge needle may drop slightly then should remain static if Shut-Off Valve #2 is drip-tight. If the gauge needle continues to drop toward zero, then Shut-Off Valve #2 is leaking",
        "Open a fixture downstream of Shut-Off Valve #2 to create a flow and accurately determine if Shut-Off Valve #2 is holding tightly",
        "Record Shut-Off Valve #2 as pass or fail on the test form"],
      record: { test: "outlet", label: "Shut-Off Valve #2 (Outlet Valve)" },
      note: "Note: If Shut-Off Valve #2 is leaking, then you must repair or replace the valve and repeat all tests",
      after: [
        "Open Shut-Off Valve #2",
        "Close all test cocks",
        "Remove the high, low and vent pressure hoses",
        "Open all control valves to drain the test gauge",
        "Remove the hose adapters from the test cocks",
        "Make sure that the water is on to the building"] },
  ];

  var ASSE1015 = [
    { id: "setup", title: "Setup", steps: [
      "Install hose adapters and flush test cocks #1, #2, #3, #4",
      "Close all control valves on gauge",
      "Close shut-off valve #2"] },
    { id: "t1", title: "Test 1", purpose: "To test Shut-Off Valve #2",
      req: "Shut-Off Valve #2 must be drip-tight in order to obtain accurate results for Tests #2 and #3",
      steps: [
        "Connect the high pressure hose to test cock # 1",
        "Connect the low pressure hose to test cock # 4",
        "Open test cock #1 then open test cock #4",
        "Open the high control valve",
        "Open the vent control valve to bleed any air from the hose and gauge",
        "Close the high control valve",
        "Open the low control valve to bleed any air from the hose and gauge do not close low control valve",
        "Close the vent control valve",
        "Close Shut-off Valve #1",
        "Open the high control valve",
        "Observe the gauge reading, it should be zero (0 psi). If the needle on the gauge remains at zero, record Shut-off Valve #2 as holding tightly. If the needle on the gauge rises above zero, record Shut-off Valve #2 as leaking and it must be repaired before you can continue the test. A reading above zero is an indication that there is a pressure head loss through the gauge as the water flows past the leaking Shut-off Valve #2"],
      record: { test: "outlet", label: "Shut-Off Valve #2 (Outlet Valve)" },
      after: [
        "Open a fixture downstream of Shut-Off Valve #2 to create a flow and accurately determine if Shut-Off Valve #2 is holding tightly",
        "Close all control valves on the gauge",
        "Close test cocks #1 and #4 and disconnect the low and high pressure hoses",
        "Open Shut-off Valve #1"] },
    { id: "t2", title: "Test 2", purpose: "To test Check Valve #1",
      req: "Check Valve #1 must create a pressure differential of at least 1 psid",
      steps: [
        "Verify that all control valves and Shut-Off Valve #2 are closed",
        "Connect the high pressure hose to test cock #2",
        "Connect the low pressure hose to test cock #3",
        "Open test cock #3 then open test cock #2",
        "Open the high control valve",
        "Open the vent control valve to bleed any air from the hose and gauge",
        "Close the high control valve",
        "Open the low control valve to bleed any air from the hose and gauge",
        "Close the low control valve.",
        "Close the vent control valve",
        "Observe and record the gauge reading on the test form. The gauge reading must be 1 psid or greater for check valve #1 to pass. If the gauge needle reads less than 1 psid or continues to drop toward zero, then record check valve #1 as fail"],
      record: { test: "check1", label: "Check Valve #1 reading", unit: "psid" },
      after: ["Close test cocks #2 and #3 and disconnect the low and high pressure hoses"] },
    { id: "t3", title: "Test 3", purpose: "To test Check Valve #2",
      req: "Check Valve #2 must create a pressure differential of at least 1 psid",
      steps: [
        "Connect the high hose to test cock #3",
        "Connect the low hose to test cock #4",
        "Open test cock #4 then open test cock #3",
        "Open the high control valve",
        "Open the vent control valve to bleed any air from the hose and gauge",
        "Close the high control valve",
        "Open the low control valve to bleed any air from the hose and gauge",
        "Close the low control valve.",
        "Close the vent control valve",
        "Observe and record the gauge reading on the test form. The gauge reading must be 1 psi or greater for check valve #2 to pass. If the gauge needle reads less than 1.0 psi or drops toward zero, then record check valve #2 as fail"],
      record: { test: "check2", label: "Check Valve #2 reading", unit: "psid" },
      after: [
        "Close test cocks #3 and #4 and disconnect the low and high pressure hoses",
        "Open shut-off valve #2",
        "Open all of the control valves to drain the water in the gauge",
        "Remove the hose adapters",
        "Make sure that the water is back on to the building"] },
  ];
  var ASSE1020 = [
    { id: "setup", title: "Setup", steps: [
      "Install hose adapters and flush test cocks #1 and #2",
      "Close all control valves on test equipment",
      "Remove the air inlet canopy"] },
    { id: "t1", title: "Test 1", purpose: "To test the Air Inlet Valve",
      req: "The Air Inlet Valve must open when the pressure in the valve body drops to 1.0 psig above atmospheric pressure, and the air inlet valve must open fully when all of the water has drained from the valve body.",
      preNote: "Note: It is important that the test gauge be positioned at the same elevation as the vacuum breaker during test #1 in order to eliminate any effect from a water column created in the hose.",
      steps: [
        "Connect the high hose to test cock #2",
        "Slowly open test cock #2 so that you do not slam the gauge needle",
        "Open the high control valve",
        "Open the vent control valve to bleed any air from the hose and gauge",
        "Close the vent control valve",
        "Close Shut-Off Valve #2",
        "Close Shut-Off Valve #1",
        "Slightly open the low control valve to allow the water pressure in the body of the pressure vacuum breaker to fall slowly while observing the pressure differential gauge. You may touch (but do not push) the air inlet valve to feel for the first movement as it opens; in a quite area you can hear the air inlet valve open.",
        "Record the pressure differential, at which the air inlet valve opened, on the test form. The gauge reading at the point of opening must be 1 psig or greater for the air inlet valve to pass"],
      record: { test: "airinlet", label: "Air Inlet Valve opening point", unit: "psig" },
      after: [
        "Close the low control valve",
        "Close test cock #2 and disconnect the hose",
        "Open Shut-Off Valve #1 quickly in order to reseat the air inlet valve and re-pressurize the assembly"] },
    { id: "t2", title: "Test 2", purpose: "To test the Check Valve",
      req: "The Check Valve must be drip-tight in the normal direction of flow when the inlet pressure is 1.0 psig and the outlet pressure is atmospheric",
      steps: [
        "Connect the high hose to test cock #1",
        "Slowly open test cock #1 so that you do not slam the gauge needle",
        "Open the vent control valve to bleed any air from the hose and gauge",
        "Close the vent control valve",
        "Close Shut-Off Valve #1",
        "Fully open test cock #2. This will drain the water from the body of the vacuum breaker and open the air inlet valve. When the flow from test cock #2 stops, lift the gauge to place pressure against the check valve in the direction of flow. The pressure reading indicated on the gauge will be the pressure drop across the check valve.",
        "Record the gauge reading on the test form. The gauge reading must be 1 psig or greater for the check valve to pass."],
      record: { test: "check", label: "Check Valve reading", unit: "psig" },
      after: [
        "Close test cocks #1 and #2, then disconnect the hose",
        "Open Shut-off Valve #1 quickly in order to seat the air inlet valve and re-pressurize the assembly",
        "Open Shut-Off Valve #2",
        "Re-install the air inlet canopy",
        "Open all of the control valves to drain the water in the gauge",
        "Remove the hose adapters",
        "Make sure that the water is back on to the building"] },
  ];
  var ASSE1056 = [
    { id: "setup", title: "Setup", labels: "upper", steps: [
      "Before starting test close all valves on the test gauge",
      "Flush test cock before testing"] },
    { id: "t1", title: "Test No. #1 - Differential Test of Check Valve", labels: "step", start: 1,
      req: "Differential pressure across check must be 1.0 PSID or above",
      steps: [
        "Remove screws on top of hood then remove hood.",
        "Connect high hose of test gauge to test cock.",
        "Open test cock and high valve on test gauge.",
        "Open the vent (bypass) valve on the test gauge to bleed air from hose then close the vent (bypass) valve on the test gauge.",
        "Close shut-off valve #2 then close shut-off valve #1 on backflow assembly.",
        "Slowly unscrew bleed screw on spill proof vacuum breaker body to relieve pressure down stream of check and remove screw completely.",
        "When dripping from bleed screw stops elevate gauge about 1-2 feet above device to remove loop in high hose. While gauge is elevated observe and record the differential pressure."],
      result: "RESULT: Differential pressure on gauge must be 1.0 PSID or greater for check to test satisfactorily.",
      record: { test: "check", label: "Check Valve differential", unit: "psid" } },
    { id: "t2", title: "Test #2 - Air Inlet - Vent Opening", labels: "step", start: 8,
      preNote: "Note: For the following test the tester must be held at the same level as the assembly being tested.",
      req: "Air inlet must start to open when supply pressure is 1.0 PSI or above. Air inlet must be fully open when supply pressure is atmospheric",
      steps: [
        "Slowly open low (needle) valve until the vent opens slightly (1/32\") then close low (needle) valve. Observe gauge and record gauge PSID. Gauge PSID must be 1.0 or greater at which vent opens to pass test as opening.",
        "Open low (needle) valve fully until dripping from low hose stops. While opening low (needle) valve observe vent that it opens fully.",
        "Visually inspect that the vent is fully open. It must be open fully to pass test satisfactorily."],
      record: { test: "airinlet", label: "Air Inlet: vent opening point (must also open fully)", unit: "psid" },
      after: [
        "Replace and tighten bleed screw, close test cock and remove high hose.",
        "Open shut-off valve #1 and then open shut-off valve #2 to restore backflow device to original working condition. Replace hood and screws on top of assembly."],
      note: "Note: After test, all valves on test gauge must be fully open to prevent damage to test gauge" },
  ];
  var PROCS = {
    asse1013: { type: "rp", label: "ASSE 1013 Reduced Pressure Principle Assembly", steps: ASSE1013, preGroups: [0, 1, 2, 3] },
    asse1015: { type: "dc", label: "ASSE 1015 Double Check Valve Assembly", steps: ASSE1015, preGroups: [0, 1, 2] },
    asse1020: { type: "pvb", variant: "ASSE 1020 Pressure Vacuum Breaker", label: "ASSE 1020 Pressure Vacuum Breaker", steps: ASSE1020, preGroups: [0, 1, 2] },
    asse1056: { type: "pvb", variant: "ASSE 1056 Backsiphonage Vacuum Breaker", label: "ASSE 1056 Backsiphonage Vacuum Breaker", steps: ASSE1056, preGroups: [0, 1, 2] },
  };

  var TESTER_CERT = "I hereby certify that the above data is correct and that the backflow prevention device is in proper working condition.";
  var OWNER_CERT = "I hereby certify that the above backflow prevention device has been in constant use at this location during the entire prescribed interval between test periods and during that period this device was not bypassed, made inoperative, or removed without proper authorization. I further certify that I have the authority and responsibility to ensure the above.";

  /* ---------- state ---------- */
  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  var S = load(KEY) || { f: {}, sigs: {}, timer: {} };
  S.f = S.f || {}; S.sigs = S.sigs || {}; S.timer = S.timer || {}; S.steps = S.steps || {};
  S.view = S.view || "report"; S.phase = S.phase || "init";
  var tester = load(TESTER_KEY) || {};
  if (!S.f.date) S.f.date = today();
  if (!S.f.owner_date) S.f.owner_date = today();
  ["tester_name", "company", "ohio_cert", "contractor_no"].forEach(function (k) {
    if (!S.f[k] && tester[k]) S.f[k] = tester[k];
  });
  if (!S.f.company || /^AIRTECH HVAC$/i.test(S.f.company)) S.f.company = CO.name;

  var saveT;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      try {
        localStorage.setItem(KEY, JSON.stringify(S));
        localStorage.setItem(TESTER_KEY, JSON.stringify({ tester_name: S.f.tester_name || "", company: S.f.company || "", ohio_cert: S.f.ohio_cert || "", contractor_no: S.f.contractor_no || "" }));
        var el = document.getElementById("cl-saved"); el.classList.add("show");
        setTimeout(function () { el.classList.remove("show"); }, 1200);
      } catch (e) {}
    }, 300);
  }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function v(k) { return S.f[k] || ""; }

  /* ---------- small builders ---------- */
  function input(id, label, opts) {
    opts = opts || {};
    var el = '<input data-f="' + id + '" type="' + (opts.type || "text") + '"' + (opts.mode ? ' inputmode="' + opts.mode + '"' : "") +
      ' value="' + esc(v(id)) + '"' + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : "") + ">";
    return '<label class="cl-lbl' + (opts.wide ? " wide" : "") + '"><span>' + esc(label) + (opts.req ? ' <b class="bf-req">*</b>' : "") + "</span>" +
      (opts.scan ? '<span class="scan-wrap">' + el + scanBtn(id, label) + "</span>" : el) + "</label>";
  }
  function chips(id, label, options, opts) {
    opts = opts || {};
    var cur = v(id);
    var h = '<div class="bf-group' + (opts.wide ? " wide" : "") + '"><span class="bf-glabel">' + esc(label) + (opts.req ? ' <b class="bf-req">*</b>' : "") + '</span><div class="bf-chips">';
    options.forEach(function (o) {
      var on = opts.multi ? (cur ? cur.split("|").indexOf(o) >= 0 : false) : cur === o;
      h += '<button type="button" class="bf-chip' + (on ? " on" : "") + '" data-chip="' + id + '" data-val="' + esc(o) + '"' + (opts.multi ? ' data-multi="1"' : "") + ">" + esc(o) + "</button>";
    });
    h += "</div>";
    if (opts.other) h += '<input class="bf-other" data-f="' + id + '_other" placeholder="' + esc(opts.otherPh || "Type here") + '" value="' + esc(v(id + "_other")) + '"' + (cur === "Other" || opts.alwaysOther ? "" : " hidden") + ">";
    return h + "</div>";
  }
  function passFail(key) {
    var cur = v(key);
    return '<div class="cl-status bf-pf"><button type="button" class="cl-btn cl-btn-ok" data-pf="' + key + '" data-val="pass" aria-checked="' + (cur === "pass") + '">✓ Pass</button>' +
      '<button type="button" class="cl-btn cl-btn-issue" data-pf="' + key + '" data-val="fail" aria-checked="' + (cur === "fail") + '">✗ Fail</button></div>';
  }
  function testRows(phase) {
    var t = TYPES[v("type")];
    if (!t) return "";
    return t.tests.map(function (x) {
      if (v("type") === "rp" && x.id === "check2") return '<div class="bf-compare" data-compare="' + phase + '"></div>' + row(x);
      return row(x);
    }).join("");
    function row(x) {
      var base = phase + "_" + x.id;
      return '<div class="bf-test" data-test="' + base + '"><div class="bf-test-name">' + esc(x.label) +
        (x.min ? '<small>Min. ' + x.min.toFixed(1) + " " + unitOf(x) + (x.note ? " " + x.note : "") + "</small>" : "") + "</div>" +
        (x.unit ? '<span class="bf-reading"><input data-f="' + base + '_val" data-min="' + x.min + '" data-pfkey="' + base + '" inputmode="decimal" value="' + esc(v(base + "_val")) + '" aria-label="' + esc(x.label) + ' reading"><em>' + unitOf(x) + "</em></span>" : '<span class="bf-reading none"></span>') +
        passFail(base) + "</div>";
    }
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
  function alertScan(t) { say(t); }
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

  /* ---------- page ---------- */
  function render() {
    var t = TYPES[v("type")];
    var h = "";
    h += '<div class="print-head bfs-head"><div class="print-head-main">' +
      (CO.logo ? '<img class="bfs-logo" src="' + CO.logo + '" alt="' + CO.name + ' logo">' : "<strong>" + CO.name + "</strong>") +
      "<span>Backflow Prevention Assembly Test Report</span></div>" +
      '<div class="print-head-contact"><span><em>Visit us online:</em> ' + CO.website + "</span>" + (CO.email ? "<span>" + CO.email + "</span>" : "") + (CO.phone ? "<span>" + CO.phone + "</span>" : "") + "</div></div>";

    h += '<div class="cl-progress" role="status"><div class="cl-progress-bar"><span id="cl-bar"></span></div><div class="cl-progress-text"><span id="cl-count"></span><span id="cl-saved" class="cl-saved">Saved</span>' +
      '<span id="cl-timer" class="cl-timer"><span class="cl-timer-ico">⏱</span> <span id="cl-timer-val">00:00</span> <span class="cl-timer-goal">/ ' + TARGET_MIN + ':00</span></span></div></div>';
    h += '<nav class="bf-tabs bf-screen" role="tablist">' +
      '<button type="button" role="tab" class="bf-tab' + (S.view === "report" ? " on" : "") + '" data-view="report" aria-selected="' + (S.view === "report") + '">Test Report</button>' +
      Object.keys(PROCS).map(function (k) {
        return '<button type="button" role="tab" class="bf-tab' + (S.view === k ? " on" : "") + '" data-view="' + k + '" aria-selected="' + (S.view === k) + '">' + PROCS[k].label + "</button>";
      }).join("") + "</nav>";
    if (PROCS[S.view]) { h += renderProcedure(S.view) + '<div class="bf-print" id="bf-print"></div>'; root.innerHTML = h; refresh(); updateCompare(); return; }
    h += '<p class="cl-subtitle">State of Ohio • Annual Test & Maintenance Report for Backflow Prevention Assemblies</p>';

    // Facility
    h += '<section class="cl-card bf-screen"><h2 class="cl-h">Facility</h2><div class="cl-grid">' +
      input("date", "Test Date", { type: "date", req: true }) + input("facility", "Facility Name", { req: true }) + input("contact", "Contact Person") +
      input("address", "Complete Address", { wide: true, req: true }) + "</div></section>";

    // Assembly + installation info
    h += '<section class="cl-card bf-screen"><h2 class="cl-h">Assembly Information</h2><div class="bf-body">' +
      chips("make", "Make", MAKES, { other: true, otherPh: "Type the make", req: true }) +
      '<div class="cl-grid bf-tight">' + input("model", "Model", { req: true, scan: true }) + input("serial", "Serial Number", { req: true, scan: true }) + "</div>" +
      chips("size", "Size", SIZES, { other: true, otherPh: "Type the size", req: true }) + "</div></section>";

    h += '<section class="cl-card bf-screen"><h2 class="cl-h">Installation Information</h2><div class="bf-body">' +
      chips("protection_type", "Containment / Isolation", ["Containment", "Isolation"]) +
      chips("location", "Location", LOCATIONS) +
      '<div class="cl-grid bf-tight">' + input("floor", "Floor Number", { mode: "numeric" }) + input("room", "Room Number") + "</div>" +
      chips("protection", "Protection Provided", PROTECTION, { other: true, otherPh: "Describe protection provided" }) + "</div></section>";

    // Assembly type
    h += '<section class="cl-card bf-screen"><h2 class="cl-h">Assembly Type <b class="bf-req">*</b></h2><div class="bf-types">';
    Object.keys(TYPES).forEach(function (k) {
      h += '<button type="button" class="bf-type' + (v("type") === k ? " on" : "") + '" data-type="' + k + '"><strong>' + TYPES[k].name + "</strong><span>" +
        TYPES[k].tests.map(function (x) { return x.label; }).join(" • ") + "</span></button>";
    });
    h += "</div></section>";

    if (t) {
      if (v("type") === "pvb") h += '<section class="cl-card bf-screen"><div class="bf-body">' + chips("pvb_variant", "Vacuum breaker type", ["ASSE 1020 Pressure Vacuum Breaker", "ASSE 1056 Backsiphonage Vacuum Breaker"]) + "</div></section>";
      h += '<section class="cl-card bf-screen"><h2 class="cl-h"><span class="cl-num">1</span>Initial Test — ' + t.name + '</h2><div class="bf-tests">' + testRows("init") + "</div></section>";
      var failed = anyFail("init");
      h += '<section class="cl-card bf-screen' + (failed ? "" : " bf-collapsed") + '" id="bf-repair"><h2 class="cl-h"><span class="cl-num">2</span>Repairs & Materials Used</h2><div class="bf-body">' +
        '<p class="bf-hint">Only needed if a test fails.</p>' +
        chips("repairs", "Tap all that apply", REPAIRS, { multi: true }) +
        '<textarea class="cl-notes bf-text" data-f="repairs_other" rows="3" placeholder="Other repairs or materials (parts, quantities)…">' + esc(v("repairs_other")) + "</textarea></div></section>";
      h += '<section class="cl-card bf-screen" id="bf-retest"' + (failed ? "" : " hidden") + '><h2 class="cl-h"><span class="cl-num">3</span>Re-Test After Repair — ' + t.name + '</h2><div class="bf-tests">' + testRows("retest") + "</div></section>";
      h += '<div class="bf-result bf-screen" id="bf-result"></div>';
    }

    // Comments
    h += '<section class="cl-card bf-screen"><h2 class="cl-h">Comments</h2><textarea class="cl-notes" data-f="comments" rows="4" placeholder="Comments…">' + esc(v("comments")) + "</textarea></section>";

    // Tester certification
    h += '<section class="cl-card bf-screen"><h2 class="cl-h">Tester Certification</h2><div class="bf-body"><p class="bf-cert">' + TESTER_CERT + "</p>" +
      '<div class="cl-grid bf-tight">' + input("tester_name", "Tester Name (Printed)", { req: true }) + input("company", "Company Name", { req: true }) +
      input("ohio_cert", "Ohio Cert. No.", { req: true }) + input("contractor_no", "Contractor No.") + "</div>" +
      '<p class="bf-remember">Tester name, company, Ohio Cert. No. and Contractor No. are remembered on this device.</p>' +
      sig("sig_tester", "Tester Signature") + "</div></section>";

    // Owner certification
    h += '<section class="cl-card bf-screen"><h2 class="cl-h">Owner / Officer Certification</h2><div class="bf-body"><p class="bf-cert">' + OWNER_CERT + "</p>" +
      '<div class="cl-grid bf-tight">' + input("owner_name", "Owner / Officer (Printed)", { req: true }) + input("owner_title", "Title", { req: true }) +
      input("owner_date", "Date", { type: "date", req: true }) + "</div>" + sig("sig_owner", "Owner / Officer Signature") + "</div></section>";

    h += '<div class="cl-actions bf-screen"><button type="button" class="cl-action primary" id="cl-pdf">Save as PDF / Print</button>' +
      '<button type="button" class="cl-action secondary" id="cl-copy">Copy All Info</button>' +
      '<button type="button" class="cl-action danger" id="cl-delete">Delete Document</button></div><p class="cl-action-msg bf-screen" id="cl-msg" role="status"></p>' +
      '<p class="cl-guide bf-screen">Fields marked <b class="bf-req">*</b> are required by the State form before saving the PDF.</p>';

    h += '<div class="bf-print" id="bf-print"></div>';
    root.innerHTML = h;
    setupSigs();
    refresh();
    updateCompare();
  }

  var CUR_VIEW = "";
  function stepList(prefix, steps, start, style) {
    var letters = "abcdefghijklmnop";
    return '<ol class="bf-steps">' + steps.map(function (st, i) {
      var lab = style === "step" ? "Step " + ((start || 0) + i) : style === "upper" ? letters[(start || 0) + i].toUpperCase() + "." : letters[(start || 0) + i] + ".";
      var k = S.phase + "_" + CUR_VIEW + "_" + prefix + "_" + i, on = !!S.steps[k];
      return '<li><button type="button" class="bf-step' + (on ? " on" : "") + '" data-step="' + k + '" aria-pressed="' + on + '"><span class="bf-step-box">' + (on ? "✓" : "") + '</span><span class="bf-step-l' + (style === "step" ? " wide" : "") + '">' + lab + "</span><span>" + esc(st) + "</span></button></li>";
    }).join("") + "</ol>";
  }
  function renderProcedure(view) {
    var P = PROCS[view], ph = S.phase, failed = v("type") === P.type && anyFail("init");
    CUR_VIEW = view;
    if (!failed && ph === "retest") ph = S.phase = "init";
    var h = '<div class="bf-proc" data-proc-type="' + P.type + '"' + (P.variant ? ' data-variant="' + esc(P.variant) + '"' : "") + ">";
    h += '<div class="bf-proc-banner"><span>Ohio Department of Commerce</span><strong>Field Test Procedure Using ' + (P.gauge || "Three Valve Gauge") + "</strong><em>" + P.label + "</em></div>";
    if (v("type") && v("type") !== P.type) h += '<div class="cl-safety">This procedure is for a <strong>' + TYPES[P.type].name + '</strong>. Your Test Report is set to <strong>' + TYPES[v("type")].name + "</strong>. Recording a result here will switch the report to " + TYPES[P.type].name + ".</div>";
    if (failed) {
      h += '<div class="bf-phase"><span>Recording results for:</span><button type="button" class="bf-chip' + (ph === "init" ? " on" : "") + '" data-phase="init">Initial Test</button>' +
        '<button type="button" class="bf-chip' + (ph === "retest" ? " on" : "") + '" data-phase="retest">Re-Test After Repair</button></div>';
    }
    // Before you test (manual pages 1-2)
    h += '<details class="cl-card bf-details"' + (ph === "init" ? " open" : "") + '><summary class="cl-h">Before You Test: Ohio DOC Check List for Testing</summary><div class="bf-body">' +
      '<p class="bf-rule">' + PRE.rule + "</p><p class=\"bf-cert\">" + PRE.intro + "</p>";
    P.preGroups.forEach(function (gi) { var g = PRE.groups[gi]; h += '<p class="bf-ptitle">' + esc(g.title) + "</p>" + stepList("pre" + gi, g.items); });
    h += "</div></details>";
    h += '<details class="cl-card bf-details"><summary class="cl-h">Three-Valve Analog Test Gauge: Reference</summary><div class="bf-body">' +
      GAUGE_NOTES.map(function (n) { return '<p class="bf-cert">' + esc(n) + "</p>"; }).join("") + "</div></details>";
    // Setup + tests (manual pages 3-4)
    P.steps.forEach(function (t, ti) {
      h += '<section class="cl-card"><h2 class="cl-h">' + (ti ? '<span class="cl-num">' + ti + "</span>" : "") + esc(t.title) + "</h2><div class=\"bf-body\">";
      if (t.preNote && !t.purpose) h += '<div class="cl-safety">' + esc(t.preNote) + "</div>";
      if (t.req) h += '<div class="bf-pr">' + (t.purpose ? "<div><b>Purpose:</b> " + esc(t.purpose) + "</div>" : "") + "<div><b>Requirement:</b> " + esc(t.req) + "</div></div>" +
        (t.preNote && t.purpose ? '<div class="cl-safety">' + esc(t.preNote) + "</div>" : "") + '<p class="bf-ptitle">Procedure</p>';
      h += stepList(t.id, t.steps, t.labels === "step" ? t.start : 0, t.labels);
      if (t.result) h += '<div class="bf-pr"><b>' + esc(t.result) + "</b></div>";
      if (t.record) {
        var key = ph + "_" + t.record.test;
        h += '<div class="bf-record"><span class="bf-record-l">Record on test form: ' + esc(t.record.label) + (ph === "retest" ? " (Re-Test)" : "") + "</span>" +
          (t.record.unit ? '<span class="bf-reading"><input data-f="' + key + '_val" data-pfkey="' + key + '" data-proc="1" inputmode="decimal" value="' + esc(v(key + "_val")) + '"><em>' + t.record.unit + "</em></span>" : "") +
          passFail(key) + "</div>";
        if (t.compare) h += '<div class="bf-compare" data-compare="' + ph + '"></div>';
      }
      if (t.note && t.labels !== "step") h += '<div class="cl-safety"><strong>' + esc(t.note) + "</strong></div>";
      if (t.after) h += stepList(t.id + "after", t.after, t.labels === "step" ? t.start + t.steps.length : t.steps.length, t.labels);
      if (t.note && t.labels === "step") h += '<div class="cl-safety"><strong>' + esc(t.note) + "</strong></div>";
      h += "</div></section>";
    });
    h += '<div class="bf-end">END OF TEST PROCEDURE</div>';
    h += '<div class="cl-actions"><button type="button" class="cl-action primary" data-view="report">Go to Test Report →</button></div></div>';
    return h;
  }

  function sig(id, label) {
    return '<div class="cl-sig bf-sig"><div class="cl-sig-top"><span>' + label + ' <b class="bf-req">*</b></span><button type="button" class="cl-sig-clear" data-sig="' + id + '">Clear</button></div>' +
      '<canvas data-sig="' + id + '" aria-label="' + label + ' pad"></canvas><div class="cl-sig-hint">Sign with your finger or mouse</div></div>';
  }

  /* ---------- logic ---------- */
  function anyFail(phase) {
    var t = TYPES[v("type")]; if (!t) return false;
    return t.tests.some(function (x) { return v(phase + "_" + x.id) === "fail"; });
  }
  function phaseDone(phase) {
    var t = TYPES[v("type")]; if (!t) return false;
    return t.tests.every(function (x) { return v(phase + "_" + x.id) && (!x.unit || v(phase + "_" + x.id + "_val")); });
  }
  function complete() {
    return phaseDone("init") && (!anyFail("init") || phaseDone("retest"));
  }
  function overall() {
    if (!v("type") || !phaseDone("init")) return "";
    if (!anyFail("init")) return "pass";
    if (!phaseDone("retest")) return "pending";
    return anyFail("retest") ? "fail" : "pass";
  }

  function refresh() {
    // progress: required pieces
    var t = TYPES[v("type")], need = 0, have = 0;
    function chk(ok) { need++; if (ok) have++; }
    ["facility", "address", "model", "serial", "tester_name", "company", "ohio_cert", "owner_name", "owner_title", "owner_date"].forEach(function (k) { chk(!!v(k)); });
    chk(!!v("make") && (v("make") !== "Other" || !!v("make_other")));
    chk(!!v("size") && (v("size") !== "Other" || !!v("size_other")));
    chk(!!t); chk(!!S.sigs.sig_tester); chk(!!S.sigs.sig_owner);
    if (t) { var phases = ["init"].concat(anyFail("init") ? ["retest"] : []); phases.forEach(function (ph) { t.tests.forEach(function (x) { chk(!!v(ph + "_" + x.id)); if (x.unit) chk(!!v(ph + "_" + x.id + "_val")); }); }); }
    document.getElementById("cl-bar").style.width = Math.round((have / need) * 100) + "%";
    var res = overall();
    document.getElementById("cl-count").textContent = have + " of " + need + " required" + (res === "pass" ? " • Assembly PASSED" : res === "fail" ? " • Assembly FAILED" : "");
    var r = document.getElementById("bf-result");
    if (r) {
      r.className = "bf-result bf-screen" + (res ? " " + res : "");
      r.innerHTML = res === "pass" ? "✓ Assembly passed" + (anyFail("init") ? " after repair" : "") : res === "fail" ? "✗ Assembly failed re-test" : res === "pending" ? "Repair needed: complete the Re-Test After Repair" : "";
    }
    // timer: starts on first Pass/Fail, stops when the test results are complete
    if (S.timer.start) { if (complete()) S.timer.end = S.timer.end || Date.now(); else delete S.timer.end; }
    tick();
  }

  /* ---------- events ---------- */
  root.addEventListener("input", function (e) {
    var el = e.target, k = el.dataset.f;
    if (!k) return;
    S.f[k] = el.value;
    var prc = el.closest(".bf-proc");
    if (prc) setVariant(prc);
    // suggest Pass/Fail from the reading (Ohio DOC requirements)
    if (el.dataset.pfkey && el.value !== "") autoPF(el.dataset.pfkey.split("_")[0]);
    save(); refresh();
  });
  root.addEventListener("change", function (e) { if (e.target.dataset.f) { S.f[e.target.dataset.f] = e.target.value; save(); refresh(); } });

  function setVariant(pr) {
    if (v("type") !== pr.dataset.procType) S.f.type = pr.dataset.procType;
    if (pr.dataset.variant) S.f.pvb_variant = pr.dataset.variant;
  }
  // units: ASSE 1056 readings are in psid, ASSE 1020 in psig
  function unitOf(x) { return v("type") === "pvb" && /1056/.test(v("pvb_variant")) ? "psid" : x.unit; }
  function num(k) { var x = parseFloat(String(v(k)).replace(",", ".")); return isNaN(x) ? null : x; }
  function autoPF(phase) {
    var t = TYPES[v("type")]; if (!t) return;
    t.tests.forEach(function (x) {
      if (!x.unit) return;
      var r = num(phase + "_" + x.id + "_val"); if (r === null) return;
      var ok = r >= x.min;
      // RP: Check Valve #1 must also be 3 psi or greater than the Relief Valve reading
      if (v("type") === "rp" && x.id === "check1") { var rv = num(phase + "_relief_val"); if (rv !== null && r - rv < 3) ok = false; }
      setPF(phase + "_" + x.id, ok ? "pass" : "fail", true);
    });
    updateCompare();
  }
  function updateCompare() {
    root.querySelectorAll("[data-compare]").forEach(function (el) {
      var ph = el.dataset.compare, c = num(ph + "_check1_val"), r = num(ph + "_relief_val");
      if (c === null || r === null) { el.className = "bf-compare"; el.textContent = "Enter both readings to compare (Check #1 must be 3 psi or more above the Relief Valve)."; return; }
      var d = Math.round((c - r) * 10) / 10;
      el.className = "bf-compare " + (d >= 3 ? "ok" : "bad");
      el.textContent = "Check Valve #1 (" + c + ") − Relief Valve (" + r + ") = " + d + " psi " + (d >= 3 ? "✓ meets the 3 psi requirement" : "✗ less than 3 psi: Check Valve #1 fails");
    });
  }

  function setPF(key, val, auto) {
    var before = anyFail("init");
    if (!auto && S.f[key] === val) delete S.f[key]; else S.f[key] = val;
    if (!S.timer.start && S.f[key]) S.timer.start = Date.now();
    root.querySelectorAll('[data-pf="' + key + '"]').forEach(function (b) { b.setAttribute("aria-checked", String(b.dataset.val === S.f[key])); });
    var row = root.querySelector('[data-test="' + key + '"]');
    if (row) row.className = "bf-test" + (S.f[key] ? " is-" + S.f[key] : "");
    if (key.indexOf("init_") === 0 && before !== anyFail("init")) showRetest();
  }

  // show/hide Repairs + Re-Test in place (no rebuild, so typing isn't interrupted)
  function showRetest() {
    var failed = anyFail("init"), rt = document.getElementById("bf-retest"), rp = document.getElementById("bf-repair");
    if (rt) rt.hidden = !failed;
    if (rp) rp.classList.toggle("bf-collapsed", !failed);
  }

  root.addEventListener("click", function (e) {
    var b;
    if ((b = e.target.closest("[data-view]"))) { S.view = b.dataset.view; save(); render(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest("[data-phase]"))) { S.phase = b.dataset.phase; save(); render(); return; }
    if ((b = e.target.closest("[data-step]"))) {
      var sk = b.dataset.step; S.steps[sk] = !S.steps[sk]; if (!S.steps[sk]) delete S.steps[sk];
      if (!S.timer.start && S.steps[sk]) S.timer.start = Date.now();
      b.classList.toggle("on", !!S.steps[sk]); b.setAttribute("aria-pressed", String(!!S.steps[sk])); b.querySelector(".bf-step-box").textContent = S.steps[sk] ? "✓" : "";
      save(); refresh(); return;
    }
    if ((b = e.target.closest("[data-pf]"))) { var pr = b.closest(".bf-proc"); if (pr) setVariant(pr); setPF(b.dataset.pf, b.dataset.val, false); save(); refresh(); return; }
    if ((b = e.target.closest("[data-type]"))) {
      if (v("type") !== b.dataset.type) { S.f.type = b.dataset.type; save(); render(); }
      return;
    }
    if ((b = e.target.closest("[data-chip]"))) {
      var id = b.dataset.chip, val = b.dataset.val;
      if (b.dataset.multi) {
        var list = v(id) ? v(id).split("|") : [], i = list.indexOf(val);
        if (i >= 0) list.splice(i, 1); else list.push(val);
        S.f[id] = list.join("|"); b.classList.toggle("on");
      } else {
        S.f[id] = S.f[id] === val ? "" : val;
        b.parentNode.querySelectorAll(".bf-chip").forEach(function (c) { c.classList.toggle("on", c.dataset.val === S.f[id]); });
        var other = b.closest(".bf-group").querySelector(".bf-other");
        if (other) { other.hidden = S.f[id] !== "Other"; if (!other.hidden) other.focus(); }
      }
      save(); refresh(); return;
    }
    if ((b = e.target.closest(".cl-sig-clear"))) {
      var cv = root.querySelector('canvas[data-sig="' + b.dataset.sig + '"]');
      cv.getContext("2d").clearRect(0, 0, cv.width, cv.height); cv.parentNode.classList.remove("signed");
      delete S.sigs[b.dataset.sig]; save(); refresh(); return;
    }
    if (e.target.id === "cl-pdf") return doPDF();
    if (e.target.id === "cl-copy") return doCopy();
    if (e.target.id === "cl-delete") return doDelete();
  });

  /* ---------- signatures ---------- */
  function setupSigs() {
    root.querySelectorAll("canvas[data-sig]").forEach(function (cv) {
      var id = cv.dataset.sig, ctx = cv.getContext("2d"), drawing = false, last;
      var r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      cv.width = r.width * dpr; cv.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#0B2A4A";
      if (S.sigs[id]) { var img = new Image(); img.onload = function () { ctx.drawImage(img, 0, 0, r.width, r.height); }; img.src = S.sigs[id]; cv.parentNode.classList.add("signed"); }
      function pos(e) { var b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
      cv.addEventListener("pointerdown", function (e) { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); cv.parentNode.classList.add("signed"); });
      cv.addEventListener("pointermove", function (e) { if (!drawing) return; var p = pos(e); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; });
      function end() { if (!drawing) return; drawing = false; S.sigs[id] = cv.toDataURL("image/png"); save(); refresh(); }
      cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    });
  }

  /* ---------- timer ---------- */
  function fmt(ms) { var t = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(t / 60), s = t % 60; return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0"); }
  function tick() {
    var el = document.getElementById("cl-timer"); if (!el) return;
    var T = S.timer, ms = T.start ? (T.end || Date.now()) - T.start : 0, min = ms / 60000;
    document.getElementById("cl-timer-val").textContent = fmt(ms);
    el.className = "cl-timer" + (!T.start ? " idle" : T.end ? " done" : "") + (min >= TARGET_MIN ? " over" : min >= TARGET_MIN - 5 ? " warn" : "");
  }
  setInterval(function () { if (S.timer.start && !S.timer.end) tick(); }, 1000);

  /* ---------- messages ---------- */
  var msgT;
  function say(text, ok) {
    var m = document.getElementById("cl-msg"); m.textContent = text; m.className = "cl-action-msg bf-screen show" + (ok ? " ok" : "");
    clearTimeout(msgT); msgT = setTimeout(function () { m.className = "cl-action-msg bf-screen"; }, 6000);
  }

  /* ---------- required check before PDF ---------- */
  function missing() {
    var m = [], t = TYPES[v("type")];
    [["facility", "Facility Name"], ["address", "Complete Address"], ["model", "Model"], ["serial", "Serial Number"], ["tester_name", "Tester Name"], ["company", "Company Name"], ["ohio_cert", "Ohio Cert. No."], ["owner_name", "Owner/Officer Name"], ["owner_title", "Title"], ["owner_date", "Owner Date"]]
      .forEach(function (p) { if (!v(p[0])) m.push(p[1]); });
    if (!v("make") || (v("make") === "Other" && !v("make_other"))) m.push("Make");
    if (!v("size") || (v("size") === "Other" && !v("size_other"))) m.push("Size");
    if (!t) m.push("Assembly Type");
    else {
      if (!phaseDone("init")) m.push("Initial Test results");
      if (anyFail("init") && !phaseDone("retest")) m.push("Re-Test After Repair results");
    }
    if (!S.sigs.sig_tester) m.push("Tester Signature");
    if (!S.sigs.sig_owner) m.push("Owner/Officer Signature");
    return m;
  }

  /* ---------- State-style printout ---------- */
  function txt(k) { var x = v(k); return x === "Other" ? v(k + "_other") : x; }
  function box(on) { return '<span class="bf-box">' + (on ? "✓" : "") + "</span>"; }
  function cell(type, phase) {
    var t = TYPES[type], active = v("type") === type;
    if (!active) return '<td class="bf-na">Not applicable</td>';
    return "<td>" + (type === "pvb" && v("pvb_variant") ? '<div class="bf-pvariant">' + esc(v("pvb_variant")) + "</div>" : "") + t.tests.map(function (x) {
      var k = phase + "_" + x.id, pf = v(k);
      return '<div class="bf-prow"><span class="bf-pname">' + esc(x.label) + "</span>" +
        (x.unit ? '<span class="bf-pval">' + esc(v(k + "_val") || "____") + " " + unitOf(x) + "</span>" : '<span class="bf-pval"></span>') +
        '<span class="bf-ppf">Pass ' + box(pf === "pass") + " Fail " + box(pf === "fail") + "</span></div>";
    }).join("") + "</td>";
  }
  function buildPrint() {
    var reps = (v("repairs") ? v("repairs").split("|").join(", ") : "") + (v("repairs_other") ? (v("repairs") ? "; " : "") + v("repairs_other") : "");
    var retest = anyFail("init");
    var p = '<div class="bf-p-title"><strong>STATE OF OHIO</strong><span>Annual Test & Maintenance Report for Backflow Prevention Assemblies</span></div>';
    p += '<table class="bf-p-info"><tr><td><b>Facility Name:</b> ' + esc(v("facility")) + "</td><td><b>Contact Person:</b> " + esc(v("contact")) + "</td><td><b>Test Date:</b> " + esc(v("date")) + "</td></tr>" +
      '<tr><td colspan="3"><b>Complete Address:</b> ' + esc(v("address")) + "</td></tr></table>";
    p += '<table class="bf-p-info"><tr><th>Assembly Information</th><th colspan="2">Installation Information</th></tr><tr><td>' +
      "<b>Make:</b> " + esc(txt("make")) + "<br><b>Model:</b> " + esc(v("model")) + " &nbsp; <b>Size:</b> " + esc(txt("size")) + "<br><b>Serial Number:</b> " + esc(v("serial")) + "</td><td>" +
      "Containment " + box(v("protection_type") === "Containment") + " &nbsp; Isolation " + box(v("protection_type") === "Isolation") + "<br>" +
      LOCATIONS.map(function (l) { return l + " " + box(v("location") === l); }).join(" &nbsp; ") + "</td><td>" +
      "<b>Floor Number:</b> " + esc(v("floor")) + "<br><b>Room Number:</b> " + esc(v("room")) + "<br><b>Protection Provided:</b> " + esc(txt("protection")) + "</td></tr></table>";
    var cols = ["dc", "rp", "pvb"].map(function (k) { return '<col style="width:' + (v("type") === k ? "49%" : "19%") + '">'; }).join("");
    p += '<table class="bf-p-grid"><colgroup><col style="width:13%">' + cols + '</colgroup><tr><th></th><th>Double Check Assembly</th><th>Reduced Pressure Assembly</th><th>Pressure Vacuum Breaker</th></tr>' +
      '<tr><th class="bf-rowh">Initial Test</th>' + cell("dc", "init") + cell("rp", "init") + cell("pvb", "init") + "</tr>" +
      '<tr><th class="bf-rowh">Repairs &amp; Materials Used</th><td colspan="3">' + (esc(reps) || (retest ? "" : "None required")) + "</td></tr>" +
      '<tr><th class="bf-rowh">Re-Test After Repair</th>' + (retest ? cell("dc", "retest") + cell("rp", "retest") + cell("pvb", "retest") : '<td colspan="3" class="bf-na">Not required — assembly passed initial test</td>') + "</tr></table>";
    var res = overall();
    p += '<div class="bf-p-result ' + res + '">Assembly result: <b>' + (res === "pass" ? "PASSED" : res === "fail" ? "FAILED" : "INCOMPLETE") + "</b></div>";
    p += '<div class="bf-p-box"><b>Comments:</b> ' + esc(v("comments")) + "</div>";
    p += '<div class="bf-p-cert"><p><b>TESTER CERTIFICATION:</b> <i>' + TESTER_CERT + '</i></p><table class="bf-p-sig"><tr><td><b>Tester Name (Printed):</b> ' + esc(v("tester_name")) +
      '</td><td><b>Signature:</b> ' + (S.sigs.sig_tester ? '<img src="' + S.sigs.sig_tester + '">' : "") + "</td></tr><tr><td><b>Company Name:</b> " + esc(v("company")) +
      "</td><td><b>Ohio Cert. No.:</b> " + esc(v("ohio_cert")) + " &nbsp; <b>Contractor No.:</b> " + esc(v("contractor_no")) + "</td></tr></table>" +
      "<p><i>" + OWNER_CERT + '</i></p><table class="bf-p-sig"><tr><td><b>Owner/Officer (Printed):</b> ' + esc(v("owner_name")) + "</td><td><b>Signature:</b> " +
      (S.sigs.sig_owner ? '<img src="' + S.sigs.sig_owner + '">' : "") + "</td></tr><tr><td><b>Title:</b> " + esc(v("owner_title")) + "</td><td><b>Date:</b> " + esc(v("owner_date")) + "</td></tr></table></div>";
    document.getElementById("bf-print").innerHTML = p;
  }
  window.addEventListener("beforeprint", buildPrint);

  function doPDF() {
    var m = missing();
    if (m.length) { say("Still needed for the State form: " + m.join(", ") + "."); return; }
    buildPrint();
    var old = document.title;
    document.title = "BackFlowServ Backflow Test - " + (v("facility") || "Report") + " - " + v("date");
    window.print();
    setTimeout(function () { document.title = old; }, 1000);
  }

  /* ---------- copy ---------- */
  function doCopy() {
    var t = TYPES[v("type")], L = [];
    L.push(CO.name + " — State of Ohio Backflow Test Report", "Visit us online: " + CO.website + (CO.email ? " • " + CO.email : "") + (CO.phone ? " • " + CO.phone : ""), "");
    L.push("Test Date: " + v("date"), "Facility Name: " + v("facility"), "Contact Person: " + v("contact"), "Complete Address: " + v("address"), "");
    L.push("ASSEMBLY: Make: " + txt("make") + " | Model: " + v("model") + " | Size: " + txt("size") + " | Serial: " + v("serial"));
    L.push("INSTALLATION: " + [v("protection_type"), v("location"), v("floor") ? "Floor " + v("floor") : "", v("room") ? "Room " + v("room") : ""].filter(Boolean).join(" | ") + (txt("protection") ? " | Protection: " + txt("protection") : ""), "");
    if (t) {
      L.push("ASSEMBLY TYPE: " + t.name + (v("type") === "pvb" && v("pvb_variant") ? " (" + v("pvb_variant") + ")" : ""));
      ["init", "retest"].forEach(function (ph) {
        if (ph === "retest" && !anyFail("init")) return;
        L.push(ph === "init" ? "Initial Test:" : "Re-Test After Repair:");
        t.tests.forEach(function (x) { var k = ph + "_" + x.id; L.push("  " + x.label + ": " + (x.unit ? (v(k + "_val") || "___") + " " + unitOf(x) + " — " : "") + (v(k) ? v(k).toUpperCase() : "___")); });
      });
      if (anyFail("init")) L.push("Repairs & Materials: " + [v("repairs").split("|").join(", "), v("repairs_other")].filter(Boolean).join("; "));
      var res = overall(); L.push("RESULT: " + (res === "pass" ? "PASSED" : res === "fail" ? "FAILED" : "INCOMPLETE"));
    }
    L.push("", "Comments: " + v("comments"), "", "Tester: " + v("tester_name") + " | " + v("company") + " | Ohio Cert. No. " + v("ohio_cert") + " | Contractor No. " + v("contractor_no") + " | Signature: " + (S.sigs.sig_tester ? "signed" : "not signed"));
    L.push("Owner/Officer: " + v("owner_name") + " | Title: " + v("owner_title") + " | Date: " + v("owner_date") + " | Signature: " + (S.sigs.sig_owner ? "signed" : "not signed"));
    if (S.timer.start) L.push("Time on test: " + fmt((S.timer.end || Date.now()) - S.timer.start));
    var text = L.join("\n");
    var done = function () { say("Copied! Paste it into Notes, a text, an email or any other app.", true); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() {
      var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} document.body.removeChild(ta);
      ok ? done() : say("Couldn't copy on this device. Use Save as PDF instead.");
    }
  }

  /* ---------- delete (asks twice) ---------- */
  var modal = document.createElement("div");
  modal.className = "cl-modal"; modal.hidden = true;
  modal.innerHTML = '<div class="cl-modal-card" role="alertdialog" aria-modal="true" aria-labelledby="cl-modal-title"><div class="cl-modal-icon">!</div><h3 id="cl-modal-title"></h3><p id="cl-modal-text"></p>' +
    '<div class="cl-modal-btns"><button type="button" class="cl-action secondary" data-ans="no">Cancel</button><button type="button" class="cl-action danger-solid" data-ans="yes"></button></div></div>';
  document.body.appendChild(modal);
  function ask(title, text, yes) {
    return new Promise(function (resolve) {
      modal.querySelector("h3").textContent = title; modal.querySelector("#cl-modal-text").textContent = text;
      modal.querySelector('[data-ans="yes"]').textContent = yes; modal.hidden = false; modal.querySelector('[data-ans="no"]').focus();
      modal.onclick = function (e) { var b = e.target.closest("[data-ans]"); if (!b && e.target !== modal) return; modal.hidden = true; resolve(!!b && b.dataset.ans === "yes"); };
    });
  }
  function doDelete() {
    ask("Delete this backflow report?", "This removes everything entered on this report from this device, including signatures. (Your saved tester info is kept.)", "Yes, delete")
      .then(function (y) { return y && ask("Are you absolutely sure?", "This cannot be undone. The report will be permanently erased.", "Delete permanently"); })
      .then(function (y) { if (!y) return; try { localStorage.removeItem(KEY); } catch (e) {} window.scrollTo(0, 0); location.reload(); });
  }

  render();
  save();
})();
