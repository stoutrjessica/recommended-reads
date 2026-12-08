// Recommended Reads settings. This is the only file most people need to edit.
window.RR_CONFIG = {
  // Where the app gets its data. In Google Sheets: File > Share > Publish to web,
  // pick the "App Feed" tab and "Comma-separated values (.csv)", copy the link, paste it here.
  // Do the same for the "Lists" tab. Leave blank to use the sample files in /data.
  booksCsvUrl: "",
  listsCsvUrl: "",

  // Which book statuses to show. Before launch, "Approved" lets you preview.
  // At launch, change this to ["Published"].
  showStatuses: ["Approved", "Published"],

  // Library catalog (ELIN / Hobbs Public Library, Aspen Discovery).
  librarySearchUrl: "https://elin.libdiscovery.org/Search/Results?searchIndex=Keyword&lookfor=",

  // Google Analytics 4 measurement ID, e.g. "G-ABC123XYZ". Leave blank to turn analytics off.
  gaMeasurementId: "",

  // Text shown in the app.
  siteTitle: "Recommended Reads",
  orgName: "Hobbs Campaign for Grade-Level Reading",
  orgUrl: "https://hobbscampaignforgradelevelreading.com/",
  tagline: "Books for every moment of childhood, from birth to 3rd grade.",
};
