/* =========================================================
   AIRTECH HVAC: Estimates: equipment, sizes and options
   ---------------------------------------------------------
   Change wording here; the form, preview and PDF follow.
   tiers: standard / plus / advanced  (the three options)
   included: [text, checked-by-default]
   noFreeUpgrade: the "Included with your package" switch is
                  not offered for this equipment
   ========================================================= */
window.EST_RULES = {
  longDays: 30,          // options under $1,500
  shortDays: 15,         // options of $1,500 or more
  threshold: 1500,       // price where the 15-day rule and 50% deposit start
  depositPct: 50,
  packageMin: 15000,     // "Included with your package" needs a package over this
  invoiceAsapUrl: "https://manage.invoiceasap.com/"
};

window.EST_TIERS = [
  { id: "standard", name: "Standard", level: 1 },
  { id: "plus",     name: "PLUS",     level: 2, badge: "POPULAR" },
  { id: "advanced", name: "Advanced", level: 3 }
];

window.EST_LOCATIONS = ["Basement", "Utility room", "Closet", "Garage", "Attic", "Crawlspace", "Outdoors", "Roof"];

window.EST_EQUIP = [
  {
    id: "furnace", name: "Gas furnace", noun: "gas furnace", sizeLabel: "Size",
    sizes: ["40,000 BTU", "60,000 BTU", "80,000 BTU", "100,000 BTU", "120,000 BTU"],
    bar: "GAS FURNACE REPLACEMENT", noFreeUpgrade: true,
    intro: "remove and replace the gas furnace in your {loc} with a new {size} gas furnace",
    included: [["Remove & dispose of old unit", 1], ["Permit", 1], ["Venting", 1], ["Start-up & test", 1], ["Gas line work", 0], ["New thermostat", 0]],
    tiers: {
      standard: { title: "96% AFUE single-stage", bullets: ["96% AFUE gas furnace", "Single-stage burner", "Standard blower"] },
      plus:     { title: "96% AFUE two-stage", bullets: ["96% AFUE gas furnace", "Two-stage burner for steadier comfort", "Variable-speed blower"] },
      advanced: { title: "98% AFUE modulating", bullets: ["98% AFUE gas furnace", "Modulating burner: the most even comfort", "Variable-speed blower"] }
    }
  },
  {
    id: "ac", name: "Air conditioner", noun: "air conditioner", sizeLabel: "Size",
    sizes: ["1.5 ton", "2 ton", "2.5 ton", "3 ton", "3.5 ton", "4 ton", "5 ton"],
    bar: "AIR CONDITIONER REPLACEMENT", noFreeUpgrade: true,
    intro: "remove and replace the air conditioner at your {loc} with a new {size} air conditioner",
    included: [["Remove & dispose of old unit", 1], ["New pad", 1], ["Line set flush", 1], ["Permit", 1], ["Start-up & test", 1], ["New line set", 0], ["New disconnect", 0]],
    tiers: {
      standard: { title: "14.3 SEER2 single-stage", bullets: ["14.3 SEER2 air conditioner", "Single-stage compressor"] },
      plus:     { title: "16 SEER2 two-stage", bullets: ["16 SEER2 air conditioner", "Two-stage compressor", "Better humidity control"] },
      advanced: { title: "18+ SEER2 variable-speed", bullets: ["18+ SEER2 air conditioner", "Variable-speed compressor", "Quietest, most efficient cooling"] }
    }
  },
  {
    id: "heatpump", name: "Heat pump", noun: "heat pump", sizeLabel: "Size",
    sizes: ["1.5 ton", "2 ton", "2.5 ton", "3 ton", "3.5 ton", "4 ton", "5 ton"],
    bar: "HEAT PUMP REPLACEMENT",
    intro: "remove and replace the heat pump at your {loc} with a new {size} heat pump",
    included: [["Remove & dispose of old unit", 1], ["New pad", 1], ["Line set flush", 1], ["Permit", 1], ["Start-up & test", 1], ["New line set", 0], ["New disconnect", 0]],
    tiers: {
      standard: { title: "14.3 SEER2 single-stage", bullets: ["14.3 SEER2 heat pump", "Single-stage compressor"] },
      plus:     { title: "16 SEER2 two-stage", bullets: ["16 SEER2 heat pump", "Two-stage compressor"] },
      advanced: { title: "18+ SEER2 variable-speed", bullets: ["18+ SEER2 heat pump", "Variable-speed compressor", "Cold-climate heating"] }
    }
  },
  {
    id: "waterheater", name: "Water heater", noun: "water heater", sizeLabel: "Size",
    sizes: ["40 gallon", "50 gallon", "75 gallon", "Tankless"],
    bar: "WATER HEATER REPLACEMENT",
    intro: "remove and replace the water heater in your {loc} ({size})",
    included: [["Remove & dispose of old unit", 1], ["Permit", 1], ["Venting", 1], ["Expansion tank", 1], ["Start-up & test", 1], ["Drain pan", 0], ["Gas line work", 0]],
    tiers: {
      standard: { title: "Standard gas tank", bullets: ["Standard atmospheric-vent gas tank"] },
      plus:     { title: "Power-vent / high-recovery tank", bullets: ["Power-vent or high-recovery gas tank", "Faster hot water recovery"] },
      advanced: { title: "Tankless condensing", bullets: ["High-efficiency condensing tankless", "Endless hot water"] }
    }
  },
  {
    id: "backflow", name: "Backflow preventer", noun: "backflow preventer", sizeLabel: "Size",
    sizes: ['3/4"', '1"', '1-1/4"', '1-1/2"', '2"'],
    bar: "BACKFLOW PREVENTER REPLACEMENT",
    intro: "replace the {size} backflow preventer in your {loc}",
    included: [["Remove old assembly", 1], ["Install new assembly", 1], ["Initial test & report filed", 1]],
    tiers: {
      standard: { title: "Same-type assembly", bullets: ["New assembly of the same type"] },
      plus:     { title: "Assembly + new shutoff valves", bullets: ["New assembly of the same type", "New shutoff valves"] },
      advanced: { title: "Assembly + valves + insulated enclosure", bullets: ["New assembly of the same type", "New shutoff valves", "Insulated enclosure for freeze protection"] }
    }
  },
  {
    id: "humidifier", name: "Humidifier", noun: "humidifier", sizeLabel: "Size", sizes: ["Whole-home"],
    bar: "HUMIDIFIER INSTALLATION",
    intro: "install a whole-home humidifier on the system in your {loc}",
    included: [["Install humidifier", 1], ["Water line & drain", 1], ["Wiring & humidistat", 1], ["Start-up & test", 1]],
    tiers: {
      standard: { title: "Bypass humidifier", bullets: ["Bypass humidifier"] },
      plus:     { title: "Fan-powered humidifier", bullets: ["Fan-powered humidifier", "More output than a bypass unit"] },
      advanced: { title: "Steam humidifier", bullets: ["Steam humidifier", "Most precise humidity control"] }
    }
  },
  {
    id: "pump", name: "Condensate pump", noun: "condensate pump", sizeLabel: "Size", sizes: ["Standard"],
    bar: "CONDENSATE PUMP REPLACEMENT",
    intro: "replace the condensate pump in your {loc}",
    included: [["Remove old pump", 1], ["Install & wire new pump", 1], ["Test", 1]],
    tiers: {
      standard: { title: "Standard pump", bullets: ["Standard condensate pump"] },
      plus:     { title: "Pump + safety overflow switch", bullets: ["Condensate pump", "Safety overflow switch wired in"] },
      advanced: { title: "High-capacity pump + switch + tubing", bullets: ["High-capacity condensate pump", "Safety overflow switch wired in", "New tubing and check valve"] }
    }
  },
  {
    id: "filtration", name: "Air filtration", noun: "air filtration", sizeLabel: "Filter size",
    sizes: ["16 x 20", "16 x 25", "20 x 20", "20 x 25"],
    bar: "AIR FILTRATION UPGRADE",
    intro: "improve the air filtration for the heating and cooling system in your {loc} ({size} return)",
    models: { "16 x 25": "AprilAire 2410 (16 x 25 x 4)", "20 x 20": "AprilAire 2310 (20 x 20 x 4)", "20 x 25": "AprilAire 2210 (20 x 25 x 4)" },
    hepaNote: true,
    included: [["Install cabinet / rack on return", 1], ["Duct modification & sealing", 1], ["First filter / media included", 1], ["Airflow (static pressure) check", 1], ["Electrical for HEPA / UV", 0]],
    tiers: {
      standard: { title: "1\" filter rack, standard", bullets: ["New 1\" filter rack on the return", "Standard 1\" pleated filter (MERV 8)", "Filter changed every 1–3 months"] },
      plus:     { title: "AprilAire 4\" media air cleaner", bullets: ["{model}", "MERV 13 media included", "**Media replaced every 6 months (twice a year)**", "Much more filter area than a 1\" filter"] },
      advanced: { title: "Whole-home HEPA (bypass) + UV light", bullets: ["HEPA unit beside the return duct with its own blower", "True HEPA: 99.97% at 0.3 micron", "Does not restrict your furnace's airflow", "Carbon pre-filter for odors", "**UV light integration (germicidal UV-C)**", "**Works together with your existing 1\" or 4\" furnace filter**"] }
    }
  },
  {
    id: "other", name: "Other", noun: "equipment", sizeLabel: "Size", sizes: [],
    bar: "EQUIPMENT REPLACEMENT",
    intro: "replace the equipment in your {loc}",
    included: [["Remove & dispose of old unit", 1], ["Start-up & test", 1]],
    tiers: { standard: { title: "", bullets: [] }, plus: { title: "", bullets: [] }, advanced: { title: "", bullets: [] } }
  }
];

window.EST_HEPA_NOTE = "IMPORTANT: THE HEPA SYSTEM DOES NOT REPLACE YOUR FURNACE FILTER.|The HEPA system is designed to clean the air you and your family breathe. Your furnace filter (1\" or 4\") protects the furnace and its blower motor. Keep the furnace filter in place and change it on schedule, even after a HEPA system is installed.";
