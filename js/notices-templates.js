/* =========================================================
   AIRTECH HVAC: Professional Notices: the letters
   ---------------------------------------------------------
   Each notice below becomes one letter. To change wording,
   edit the text here; the form and the PDF update by themselves.

   level:  "danger"   = immediate safety hazard (red)
           "warning"  = needs repair soon (orange)
           "advisory" = recommendation (blue)
   find / did / rec : tap choices the technician picks from
   readings         : optional measurement boxes
   risk             : "why this matters" paragraph in the letter
   safety           : boxed safety instructions (hazards only)

   IMPORTANT: these letters are a starting point, not legal
   advice. Have your attorney and insurance agent review them.
   ========================================================= */
window.NOTICE_COMPANY = {
  name: "AIRTECH HVAC",
  phone: "440.252.0018",
  email: "info@airtechohio.com",
  website: "airtechohio.com",
  license: "State License 29904  \u2022  Ohio Backflow Cert. A13874  \u2022  NATE ID: 7085641",
  address: ""            // e.g. "123 Main St, Elyria, OH 44035" (optional, shows on the letterhead)
};

/* Carbon monoxide levels and symptoms (shown in the CO letter).
   Source: OSHA, "Effects of Carbon Monoxide at Different Concentrations";
   EPA National Ambient Air Quality Standard (9 ppm, 8-hour average). */
window.CO_LEVELS = {
  source: "Sources: OSHA, Effects of Carbon Monoxide at Different Concentrations; U.S. EPA air quality standard.",
  pets: "Dogs, cats, birds and other pets are at risk too. Because they are smaller and breathe faster, pets \u2014 especially birds and small animals \u2014 can get sick sooner than people. Watch for weakness, unusual sleepiness, vomiting, trouble breathing, stumbling or collapse. If a pet shows these signs indoors, get the pet and everyone outside into fresh air and call your veterinarian or the Pet Poison Helpline at 1-800-213-6680.",
  petSource: "Pet information: VCA Animal Hospitals; ASPCA Animal Poison Control Center. EPA and OSHA do not set carbon monoxide limits for pets.",
  rows: [
    { ppm: 9,     time: "8 hours",    text: "EPA limit for **__outdoor air__** (8-hour average) \u2014 **NOT INDOOR**" },
    { ppm: 35,    time: "6\u20138 hours", text: "Headache and dizziness with constant exposure" },
    { ppm: 200,   time: "2\u20133 hours", text: "Headache, discomfort, loss of judgment" },
    { ppm: 400,   time: "1\u20132 hours", text: "Frontal headache and nausea; life-threatening after 3 hours" },
    { ppm: 800,   time: "45 minutes", text: "Dizziness, nausea, convulsions; collapse and possible death within 2 hours" },
    { ppm: 1600,  time: "20 minutes", text: "Headache, rapid heartbeat, confusion; death in less than 2 hours" },
    { ppm: 3200,  time: "5\u201310 minutes", text: "Unconscious in 10\u201315 minutes; death within 30 minutes" },
    { ppm: 12800, time: "2\u20133 breaths", text: "Unconscious after 2\u20133 breaths; death in less than 3 minutes" }
  ]
};

window.NOTICE_EQUIPMENT = ["Gas furnace", "Boiler", "Water heater", "Air conditioner", "Heat pump", "Air handler",
  "Ductless mini split", "Gas piping", "Gas range / oven", "Gas dryer", "Gas fireplace", "Venting / chimney",
  "Electrical supply", "Ductwork", "Other"];
window.NOTICE_LOCATIONS = ["Basement", "Utility room", "Closet", "Garage", "Attic", "Crawlspace", "Outdoors", "Roof"];
window.NOTICE_SERVICE = ["Maintenance / tune-up", "Repair / diagnostic call", "Installation", "Inspection", "Estimate", "Warranty visit"];

window.NOTICE_RESPONSES = [
  { id: "declined",  label: "Declined the repair",
    text: "You declined to have AIRTECH HVAC perform the recommended repair at this time." },
  { id: "self",      label: "Will fix it themselves / after we leave",
    text: "You told our technician that you intend to make the repair yourself, or arrange for it, after our visit. This work should be done only by a qualified, licensed professional, and it should be tested before the equipment is put back into service." },
  { id: "other",     label: "Will use another contractor",
    text: "You told our technician that you prefer to have another contractor make the repair. We recommend that the repair be completed as soon as possible by a qualified, licensed professional." },
  { id: "undecided", label: "Wants time to think about it",
    text: "You asked for time to consider our recommendation. Because of the nature of this condition, we encourage you to make a decision promptly." },
  { id: "absent",    label: "Customer was not present",
    text: "You were not present when this condition was found. This notice is being provided so that you are aware of it and can take action." }
];

window.NOTICES = [
  {
    id: "gas-leak", level: "danger", short: "Gas Leak",
    title: "Gas Leak Identified",
    blurb: "Gas leak found; customer declined the repair or will handle it later.",
    equip: "Gas furnace",
    find: [
      "A natural gas leak was detected at a pipe fitting or union",
      "A natural gas leak was detected at the gas valve on the {equip}",
      "A natural gas leak was detected at the flexible gas connector",
      "A natural gas leak was detected at the gas meter or regulator (utility side)",
      "The leak was confirmed with an electronic combustible gas detector",
      "The leak was confirmed with leak-detection solution (bubbles)",
      "An odor of natural gas was present"
    ],
    readings: [{ id: "gasppm", label: "Gas detector reading (ppm or %LEL)", unit: "" }],
    did: [
      "The gas supply to the {equip} was shut off",
      "The main gas supply was shut off at the meter",
      "The {equip} was tagged “Do Not Operate”",
      "The customer was advised to contact the gas utility",
      "The gas supply was left on at the customer’s request, against our advice"
    ],
    rec: [
      "Repair or replace the leaking fitting or component before using the {equip}",
      "Leak test / pressure test the gas piping after the repair is made",
      "Contact the gas utility about any leak at the meter or on the utility side",
      "Install natural gas and carbon monoxide alarms"
    ],
    risk: "A natural gas leak is a serious safety hazard. Leaking gas can build up and ignite, which can cause a fire or explosion, property damage, serious injury, or death.",
    safety: "IF YOU SMELL GAS: Do not use light switches, phones, or anything that could make a spark inside the building. Do not try to find the leak. Get everyone out of the building right away, then call 911 and your gas utility’s emergency number from a safe distance. Do not go back inside until you are told it is safe."
  },
  {
    id: "co", level: "danger", short: "Carbon Monoxide", chart: "co",
    title: "Carbon Monoxide Detected",
    blurb: "CO measured in the flue gas or living space.",
    equip: "Gas furnace",
    find: [
      "Elevated carbon monoxide (CO) was measured in the flue gases",
      "Carbon monoxide was detected in the living space",
      "Carbon monoxide was detected near the {equip}",
      "A carbon monoxide alarm in the home had activated",
      "Signs of incomplete combustion were observed (lifting, rolling or yellow flames)",
      "No working carbon monoxide alarm was found in the home"
    ],
    readings: [
      { id: "coroom", label: "CO in living space", unit: "ppm" },
      { id: "coflue", label: "CO in flue (air-free)", unit: "ppm" }
    ],
    did: [
      "The {equip} was shut off",
      "The gas supply to the {equip} was shut off",
      "The {equip} was tagged “Do Not Operate”",
      "The occupants were advised to ventilate the home and get fresh air",
      "The occupants were advised to call 911 / the fire department",
      "The {equip} was left in operation at the customer’s request, against our advice"
    ],
    rec: [
      "Do not operate the {equip} until it has been repaired and tested",
      "Have the cause of the carbon monoxide diagnosed and repaired",
      "Have the venting system inspected",
      "Install UL-listed carbon monoxide alarms on every level and near sleeping areas"
    ],
    risk: "Carbon monoxide is a colorless, odorless gas. Breathing it can cause headaches, dizziness, nausea, confusion, loss of consciousness, and death. Pets and people who are asleep may be affected before they notice any symptoms.",
    safety: "IF A CO ALARM SOUNDS, or anyone has a headache, dizziness, nausea or flu-like symptoms: get everyone out into fresh air right away and call 911. Do not go back inside until the fire department says it is safe."
  },
  {
    id: "heat-exchanger", level: "danger", short: "Heat Exchanger",
    title: "Cracked Heat Exchanger — Unsafe Furnace",
    blurb: "Crack, hole or rust-through found in the furnace heat exchanger.",
    equip: "Gas furnace",
    find: [
      "A crack or hole was visually observed in the heat exchanger",
      "A camera inspection confirmed a crack or hole in the heat exchanger",
      "The burner flame was disturbed when the blower started",
      "Carbon monoxide was measured in the supply air",
      "Rust-through or severe corrosion of the heat exchanger was observed",
      "Signs of overheating (discoloration or warping) were observed"
    ],
    readings: [{ id: "cosupply", label: "CO in supply air", unit: "ppm" }],
    did: [
      "The furnace was shut off",
      "The gas supply to the furnace was shut off",
      "The furnace was tagged “Do Not Operate”",
      "Photos of the heat exchanger were taken",
      "The furnace was left in operation at the customer’s request, against our advice"
    ],
    rec: [
      "Do not operate the furnace until the heat exchanger or furnace has been replaced",
      "Replace the heat exchanger (check manufacturer warranty coverage)",
      "Replace the furnace",
      "Install UL-listed carbon monoxide alarms on every level and near sleeping areas"
    ],
    risk: "A cracked heat exchanger can let combustion gases, including carbon monoxide, mix with the air that the furnace blows through the home. It can also let flames roll out of the furnace, which can start a fire. You are welcome to get a second opinion; we only ask that the furnace not be used in the meantime.",
    safety: "Do not operate this furnace. If you must have heat before the repair, use only safe, approved heat sources and follow their instructions. Make sure working carbon monoxide alarms are installed."
  },
  {
    id: "red-tag", level: "danger", short: "Unsafe Gas Furnace",
    title: "Unsafe Gas Furnace \u2014 Shut Off and Tagged",
    blurb: "Hazardous condition found; the gas furnace was shut off / red-tagged.",
    equip: "Gas furnace", lockEquip: true,
    find: [
      "Flame rollout was observed at the burners",
      "The vent pipe was missing, disconnected or improper",
      "The gas valve or a safety control was not operating properly",
      "A safety switch (limit, rollout or pressure switch) had been bypassed or jumped out",
      "Scorched or melted wiring was found inside the gas furnace",
      "The combustion air supply to the gas furnace was inadequate",
      "The gas furnace was installed in a hazardous location"
    ],
    readings: [],
    did: [
      "The gas furnace was shut off and tagged \u201CDo Not Operate\u201D",
      "The gas supply to the gas furnace was shut off",
      "Electrical power to the gas furnace was disconnected",
      "The customer was told the gas furnace must not be turned back on until it is repaired",
      "The gas furnace was left in operation at the customer\u2019s request, against our advice"
    ],
    rec: [
      "Have the condition repaired by a qualified, licensed professional before using the gas furnace",
      "Have the repair inspected by the gas utility or local building inspector if required",
      "Replace the gas furnace"
    ],
    risk: "The condition described above means the gas furnace cannot be operated safely. Operating it may result in fire, carbon monoxide exposure, explosion, property damage, serious injury, or death.",
    safety: "Do not remove the warning tag and do not turn this gas furnace back on. Only a qualified, licensed professional should restore it to service after the condition has been corrected."
  },
  {
    id: "red-tag-wh", level: "danger", short: "Unsafe Water Heater",
    title: "Unsafe Water Heater \u2014 Shut Off and Tagged",
    blurb: "Hazardous condition found; the water heater was shut off / red-tagged.",
    equip: "Water heater", lockEquip: true,
    find: [
      "Flame rollout was observed at the burner",
      "Flue gases were spilling (backdrafting) at the draft hood",
      "The vent pipe was missing, disconnected or improper",
      "The gas control valve or flame safety device (thermocouple) was not working properly",
      "The temperature and pressure (T&P) relief valve was missing, capped, plugged or defective",
      "The tank was leaking or severely corroded",
      "Scorched or melted wiring was found at the water heater",
      "The combustion air supply to the water heater was inadequate",
      "The water heater was installed in a hazardous location"
    ],
    readings: [{ id: "wtemp", label: "Water temperature", unit: "\u00B0F" }, { id: "codraft", label: "CO at draft hood", unit: "ppm" }],
    did: [
      "The water heater was shut off and tagged \u201CDo Not Operate\u201D",
      "The gas supply to the water heater was shut off",
      "Electrical power to the water heater was disconnected",
      "The cold water supply to the water heater was shut off",
      "The customer was told the water heater must not be turned back on until it is repaired",
      "The water heater was left in operation at the customer\u2019s request, against our advice"
    ],
    rec: [
      "Have the condition repaired by a qualified, licensed professional before using the water heater",
      "Replace the water heater",
      "Have the repair inspected by the gas utility or local building inspector if required"
    ],
    risk: "The condition described above means the water heater cannot be operated safely. Operating it may result in fire, carbon monoxide exposure, explosion, tank failure and flooding, scalding, serious injury, or death.",
    safety: "Do not remove the warning tag and do not turn this water heater back on. Only a qualified, licensed professional should restore it to service after the condition has been corrected."
  },
  {
    id: "red-tag-boiler", level: "danger", short: "Unsafe Boiler",
    title: "Unsafe Boiler \u2014 Shut Off and Tagged",
    blurb: "Hazardous condition found; the boiler was shut off / red-tagged.",
    equip: "Boiler", lockEquip: true,
    find: [
      "Flame rollout was observed at the burners",
      "The vent pipe was missing, disconnected or improper",
      "The gas valve or a safety control was not operating properly",
      "The low-water cutoff was missing, bypassed or not working",
      "The pressure relief valve was leaking, capped, plugged or defective",
      "Boiler pressure or temperature was above the safe operating limit",
      "The heat exchanger or a boiler section was cracked or leaking",
      "A safety switch or limit control had been bypassed or jumped out",
      "Scorched or melted wiring was found at the boiler",
      "The combustion air supply to the boiler was inadequate"
    ],
    readings: [{ id: "bpsi", label: "Boiler pressure", unit: "psi" }, { id: "btemp", label: "Boiler temperature", unit: "\u00B0F" }],
    did: [
      "The boiler was shut off and tagged \u201CDo Not Operate\u201D",
      "The gas supply to the boiler was shut off",
      "Electrical power to the boiler was disconnected",
      "The water supply (feed) to the boiler was shut off",
      "The customer was told the boiler must not be turned back on until it is repaired",
      "The boiler was left in operation at the customer\u2019s request, against our advice"
    ],
    rec: [
      "Have the condition repaired by a qualified, licensed professional before using the boiler",
      "Replace the boiler",
      "Have the repair inspected by the gas utility or local building inspector if required"
    ],
    risk: "The condition described above means the boiler cannot be operated safely. Operating it may result in fire, carbon monoxide exposure, explosion, scalding, water damage, serious injury, or death.",
    safety: "Do not remove the warning tag and do not turn this boiler back on. Only a qualified, licensed professional should restore it to service after the condition has been corrected."
  },
  {
    id: "venting", level: "danger", short: "Venting / Flue",
    title: "Venting / Flue Hazard",
    blurb: "Backdrafting, disconnected or blocked vent, chimney problems.",
    equip: "Venting / chimney",
    find: [
      "Flue gases were spilling (backdrafting) at the draft hood",
      "The vent pipe was disconnected or separated",
      "The vent connector was rusted or corroded through",
      "The chimney or flue was blocked or restricted",
      "The vent pipe did not have proper slope or support",
      "The vent terminates too close to a window, door or air intake",
      "A plastic (PVC) vent pipe was cracked or damaged",
      "The water heater is venting alone into an oversized chimney (orphaned water heater)",
      "Combustion air supply was inadequate"
    ],
    readings: [
      { id: "draft", label: "Draft reading", unit: "in. w.c." },
      { id: "codraft", label: "CO at draft hood", unit: "ppm" }
    ],
    did: [
      "The {equip} was shut off",
      "The {equip} was tagged “Do Not Operate”",
      "The occupants were advised to ventilate the home",
      "The {equip} was left in operation at the customer’s request, against our advice"
    ],
    rec: [
      "Repair or replace the vent piping",
      "Have the chimney inspected and a chimney liner installed",
      "Reconnect and properly secure all vent joints",
      "Install UL-listed carbon monoxide alarms on every level and near sleeping areas"
    ],
    risk: "When venting does not work properly, flue gases, including carbon monoxide, can spill into the home instead of going outside. This can cause carbon monoxide poisoning, illness, or death, and can damage the building.",
    safety: "If a CO alarm sounds or anyone feels ill (headache, dizziness, nausea), get everyone into fresh air right away and call 911."
  },
  {
    id: "electrical", level: "danger", short: "Electrical",
    title: "Electrical Hazard",
    blurb: "Exposed, burnt or improper wiring, wrong breaker, no disconnect.",
    equip: "Air conditioner",
    find: [
      "Exposed or damaged wiring was found",
      "Burnt or melted electrical connections were found",
      "The breaker or fuse is the wrong size for the {equip}",
      "There is no service disconnect at the {equip}",
      "The {equip} is not properly grounded",
      "Aluminum wiring connections were found that are not rated for aluminum",
      "Water was found on or near electrical components",
      "An electrical junction box was left open or uncovered"
    ],
    readings: [],
    did: [
      "Power was shut off at the breaker",
      "The disconnect was pulled",
      "The {equip} was tagged “Do Not Operate”",
      "Power was left on at the customer’s request, against our advice"
    ],
    rec: [
      "Have the wiring repaired by a licensed electrician",
      "Install the correct size breaker or fuse",
      "Install a service disconnect at the {equip}",
      "Correct the grounding"
    ],
    risk: "Electrical hazards can cause electric shock, electrocution, and fire.",
    safety: "Keep children and pets away from the {equip}. Do not touch damaged wiring or reset the breaker until a licensed electrician has made the repair."
  },
  {
    id: "refrigerant", level: "warning", short: "Refrigerant Leak",
    title: "Refrigerant Leak",
    blurb: "Leak found; repair declined, or refrigerant added as a temporary fix.",
    equip: "Air conditioner",
    find: [
      "A refrigerant leak was detected at the indoor (evaporator) coil",
      "A refrigerant leak was detected at the outdoor (condenser) coil",
      "A refrigerant leak was detected in the line set",
      "A refrigerant leak was detected at a service valve or Schrader core",
      "A refrigerant leak was detected at a brazed joint",
      "The system was low on refrigerant charge",
      "Oil residue indicating a leak was observed",
      "The system uses R-22, which is no longer produced; supply is limited and costly"
    ],
    readings: [
      { id: "rtype", label: "Refrigerant type", unit: "", text: true },
      { id: "radded", label: "Refrigerant added", unit: "lbs" }
    ],
    did: [
      "Refrigerant was added at the customer’s request as a temporary measure",
      "No refrigerant was added",
      "The system was left operating",
      "The system was shut off to prevent compressor damage"
    ],
    rec: [
      "Locate and repair the leak",
      "Replace the leaking coil",
      "Perform a nitrogen pressure test to locate the leak",
      "Replace the system"
    ],
    risk: "A system with a refrigerant leak will continue to lose refrigerant. Adding refrigerant without repairing the leak is only a temporary measure. A low charge reduces cooling and efficiency, raises energy costs, can cause the coil to freeze and leak water, and can damage the compressor, which is one of the most expensive parts of the system. Refrigerant that leaks out is also released into the environment."
  },
  {
    id: "water-heater", level: "warning", short: "Water Heater",
    title: "Water Heater Safety Concern",
    blurb: "T&P valve, leaking tank, high temperature, missing discharge pipe.",
    equip: "Water heater",
    find: [
      "The temperature and pressure (T&P) relief valve was leaking or defective",
      "The T&P relief valve has no discharge pipe, or the discharge pipe is improper",
      "The tank was leaking or severely corroded",
      "The water temperature was high enough to cause scalding",
      "Flue gases were spilling (backdrafting) at the draft hood",
      "The gas control or flame safety device was not working properly",
      "There is no thermal expansion tank on a closed water system",
      "There is no drain pan where a leak could cause damage"
    ],
    readings: [{ id: "wtemp", label: "Water temperature", unit: "°F" }],
    did: [
      "The water heater was shut off",
      "The water supply to the water heater was shut off",
      "The water heater was tagged “Do Not Operate”",
      "The water heater was left in operation at the customer’s request"
    ],
    rec: [
      "Replace the water heater",
      "Replace the T&P relief valve",
      "Install a proper T&P discharge pipe",
      "Set the water temperature to 120°F",
      "Install a thermal expansion tank",
      "Install a drain pan"
    ],
    risk: "These conditions can lead to scalding injuries, tank failure and flooding, water damage, and, on gas water heaters, carbon monoxide exposure. A T&P relief valve that does not work properly can allow pressure to build in the tank."
  },
  {
    id: "water-damage", level: "warning", short: "Water Leak",
    title: "Water Leak / Water Damage Risk",
    blurb: "Clogged condensate drain, full pan, no safety float switch.",
    equip: "Air handler",
    find: [
      "The condensate drain line was clogged",
      "The secondary drain pan was full of water or rusted through",
      "There is no safety float switch to shut the system off if the drain backs up",
      "The condensate pump was failing or not working",
      "The coil or drain pan was leaking",
      "The humidifier was leaking",
      "Equipment in the attic has no secondary drain pan"
    ],
    readings: [],
    did: [
      "The drain line was cleared as a temporary measure",
      "The system was shut off to prevent water damage",
      "The system was left operating"
    ],
    rec: [
      "Repair or replace the condensate drain",
      "Install a safety float switch",
      "Replace the secondary drain pan",
      "Replace the condensate pump"
    ],
    risk: "Water that backs up or overflows can damage ceilings, walls, floors and belongings, and can lead to mold growth. In attic or upper-floor installations, damage can happen quickly and may not be noticed right away."
  },
  {
    id: "code", level: "warning", short: "Code Deficiency",
    title: "Installation / Code Deficiency",
    blurb: "Equipment not installed to code or to the manufacturer’s instructions.",
    equip: "Gas furnace",
    find: [
      "The {equip} was installed by another contractor",
      "The {equip} is not installed according to the manufacturer’s instructions",
      "The installation does not meet local code requirements",
      "There is no visible permit or inspection approval for the installation",
      "Clearance to combustible materials is not adequate",
      "There is no sediment trap (drip leg) on the gas supply",
      "There is no gas shutoff valve at the {equip}",
      "Condensate is not properly drained",
      "Refrigerant piping is not properly sized or installed"
    ],
    readings: [],
    did: [
      "The deficiencies were explained to the customer",
      "Photos of the deficiencies were taken",
      "The {equip} was left in operation"
    ],
    rec: [
      "Correct the deficiencies listed above",
      "Obtain a permit and inspection for the installation",
      "Contact the original installer about correcting their work"
    ],
    risk: "Installation deficiencies can affect the safety and performance of the {equip}, and may affect the manufacturer’s warranty and your insurance coverage."
  },
  {
    id: "declined", level: "advisory", short: "Repair Declined",
    title: "Recommended Repair Declined",
    blurb: "General notice for any recommended repair the customer declined.",
    equip: "Air conditioner",
    find: [
      "A component is nearing failure",
      "A worn or failing part was found (capacitor, motor, contactor, igniter, etc.)",
      "A dirty coil is reducing efficiency",
      "The {equip} is past its expected service life",
      "Duct leakage or damaged ductwork was found",
      "An airflow problem was found (restricted or undersized return)"
    ],
    readings: [],
    did: [
      "The condition was explained to the customer",
      "A repair estimate was provided",
      "The {equip} was left operating"
    ],
    rec: [
      "Make the repair as quoted",
      "Replace the {equip}",
      "Schedule a follow-up visit"
    ],
    risk: "Putting off this repair may lead to an unexpected breakdown, higher operating costs, damage to other parts of the system, and a higher repair cost later."
  }
];
