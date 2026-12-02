/* DUCTWORK DESIGN: Starter form: add duct design steps and measurements here.
   Same layout and PDF heading as the other checklists.
   Add sections like the other forms (see gas-furnace.js) when the items are ready. */
window.CHECKLIST = {
  id: "ductwork-design",
  title: "Ductwork Design",
  subtitle: "Duct Design Worksheet",
  header: [
    { id: "date", label: "Date", type: "date", today: true },
    { id: "technician", label: "Technician" },
    { id: "license", label: "License #" },
    { id: "customer", label: "Customer / Address", wide: true },
    { id: "system", label: "System / Equipment" },
    { id: "tonnage", label: "Tonnage / CFM" },
    { id: "area", label: "Area Served (sq ft)" },
  ],
  sections: [],
  guide: "General professional guide — always follow manufacturer procedures and local codes.",
};
