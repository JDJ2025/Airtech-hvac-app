/* REFRIGERANT INFO: Starter form: add refrigerant tracking fields here.
   Same layout and PDF heading as the other checklists.
   Add sections like the other forms (see gas-furnace.js) when the items are ready. */
window.CHECKLIST = {
  id: "refrigerant-info",
  title: "Refrigerant Info",
  subtitle: "Refrigerant Record",
  header: [
    { id: "date", label: "Date", type: "date", today: true },
    { id: "technician", label: "Technician" },
    { id: "license", label: "License #" },
    { id: "customer", label: "Customer / Address", wide: true },
    { id: "make_model", label: "Make / Model" },
    { id: "serial", label: "Serial #" },
    { id: "refrigerant", label: "Refrigerant Type" },
  ],
  sections: [],
  guide: "General professional guide — always follow manufacturer procedures and local codes.",
};
