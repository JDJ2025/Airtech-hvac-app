/* WATER HEATER: Starter form: add water heater checklist items here.
   Same layout and PDF heading as the other checklists.
   Add sections like the other forms (see gas-furnace.js) when the items are ready. */
window.CHECKLIST = {
  id: "water-heater",
  title: "Water Heater",
  subtitle: "Annual Service & Tune-Up Checklist",
  header: [
    { id: "date", label: "Date", type: "date", today: true },
    { id: "technician", label: "Technician" },
    { id: "license", label: "License #" },
    { id: "customer", label: "Customer / Address", wide: true },
    { id: "make_model", label: "Make / Model" },
    { id: "serial", label: "Serial #" },
    { id: "fuel_capacity", label: "Fuel / Capacity (gal) / Age" },
  ],
  sections: [],
  guide: "General professional guide — always follow manufacturer procedures and local codes.",
};
