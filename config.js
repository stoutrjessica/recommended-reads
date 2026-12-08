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

  // Logo shown in the header, e.g. "assets/logo.png". Leave blank for the RR badge.
  logo: "assets/logo.jpg",

  // Text shown in the app.
  siteTitle: "Recommended Reads",
  orgName: "Hobbs Campaign for Grade-Level Reading",
  orgUrl: "https://hobbscampaignforgradelevelreading.com/",
  tagline: "Books for every moment of childhood, from birth to 3rd grade.",

  // Welcome section at the top of the home page.
  welcome: {
    eyebrow: "For Hobbs families",
    title: "Find the right book for every moment",
    text: "Starting school, making friends, big feelings, family traditions: childhood is full of moments a good book can help with. Recommended Reads helps Hobbs families find books for children from birth to 3rd grade, borrow them free, and turn reading time into real conversations.",
    // Photo: a web link or a file in /assets (e.g. "assets/welcome.jpg"). Leave blank to show the book illustration.
    // Current photo: Vitaly Gariev on Unsplash, free under the Unsplash License
    // https://unsplash.com/photos/mother-and-daughter-reading-a-book-together-on-couch-Ok4b3oDvcvM
    image: "https://images.unsplash.com/photo-1758598738003-3c2ea5c8b166?fm=jpg&q=70&w=1200&auto=format&fit=crop",
    imageAlt: "A mother reads a picture book with her young daughter on the couch",
    imageCredit: "Photo: Vitaly Gariev / Unsplash",
    imageCreditUrl: "https://unsplash.com/photos/mother-and-daughter-reading-a-book-together-on-couch-Ok4b3oDvcvM",
    steps: [
      { title: "Find", text: "Pick a topic or your child's age." },
      { title: "Borrow free", text: "Every book links to Hobbs Public Library." },
      { title: "Talk about it", text: "Use our questions to keep the conversation going." }
    ]
  },
};
