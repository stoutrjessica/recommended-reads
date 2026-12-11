# Recommended Reads

A mobile-friendly book finder for families in Hobbs, NM, from the Hobbs Campaign for Grade-Level Reading (HCGLR). Families browse curated lists by theme, filter by age and language, and get two buttons on every book: **Borrow free** (Hobbs Public Library / ELIN catalog) and **Buy** (Amazon).

The app reads its books and lists straight from the HCGLR tracking sheet in Google Sheets, so the team updates the app by editing the sheet. There's no build step, database or server.

## Files

| File | What it is |
| --- | --- |
| `config.js` | The settings: sheet links, which statuses to show, analytics ID, wording. The only file most people edit. |
| `index.html`, `styles.css`, `app.js` | The app. Brand colors are at the top of `styles.css`. |
| `data/books.csv`, `data/lists.csv` | Sample data used until the sheet links are added to `config.js`. |
| `embed.html` | Code your designer pastes into a WordPress page. |

## Connect Airtable (replaces the Google Sheet)

The books and lists now live in the HCGLR Airtable base. A GitHub job copies them into `data/books.csv` and `data/lists.csv` every 6 hours, and the app reads those files. Leave `booksCsvUrl` and `listsCsvUrl` in `config.js` blank.

One-time setup:

1. In Airtable, open **Builder hub > Personal access tokens > Create token**. Name it "Recommended Reads app", add the scopes **data.records:read** and **data.records:write**, add the Recommended Reads base, and copy the token.
2. In GitHub, open this project's **Settings > Secrets and variables > Actions > New repository secret**. Add `AIRTABLE_TOKEN` (the token) and `AIRTABLE_BASE_ID` (the part of the base's web address that starts with `app`).
3. Open the **Actions** tab, choose **Copy books from Airtable**, and click **Run workflow**. This is also the "Publish now" button whenever you want a change to show right away.

Only books with Status Approved or Published are copied, and only the fields the app shows. Emails, reasons, review notes and internal notes stay in Airtable.

## Connect the Google Sheet (old setup)

1. In the tracking sheet, open **File > Share > Publish to web**.
2. Choose the **App Feed** tab and **Comma-separated values (.csv)**, then click **Publish** and copy the link.
3. Do the same for the **Lists** tab.
4. Paste the two links into `booksCsvUrl` and `listsCsvUrl` in `config.js`.

Only publish **App Feed** and **Lists**. App Feed leaves out internal notes, and the JotForm tab with emails is never published. Google refreshes published data every few minutes.

## What families see

- Only books whose Status is in `showStatuses` (in `config.js`). Before launch this is `Approved` and `Published` so you can preview. At launch, change it to `["Published"]`.
- A list appears once it has at least one book.
- The **Borrow free** link uses the sheet's Library Link. If that's blank, it searches the ELIN catalog by ISBN, or by title and author.
- Covers: the copy job suggests a cover from Open Library for each new book in Airtable (Cover status = Suggested). The app shows a cover only after someone sets Cover status to Approved; until then it shows a colored placeholder.

## Put it online (GitHub Pages, free)

1. In GitHub, open this project's **Settings > General**, scroll to **Danger Zone**, and change visibility to **Public**. GitHub Pages is free only for public projects. The code contains no passwords or private data.
2. Open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then **main** and **/ (root)**, and click **Save**.
3. After a minute or two the app is live at `https://<your-github-name>.github.io/recommended-reads/`.

### Custom address (optional)

To use something like `reads.hobbscampaignforgradelevelreading.com`, add the address under **Settings > Pages > Custom domain**. Then ask whoever manages the domain to add a CNAME record pointing `reads` to `<your-github-name>.github.io`.

## Embed on the WordPress site

See `embed.html`. Adding `?embed=1` to the address hides the app's own header and footer so it blends into the page, and the frame resizes itself to fit.

## Analytics

Put the site's Google Analytics 4 ID (for example `G-XXXXXXX`) in `gaMeasurementId` in `config.js`. The app reports page views for each list and book, searches, filters, and clicks on Borrow free and Buy.

## Sharing links

Every list and book has its own link, which is useful in social posts:

- A list: `…/recommended-reads/#/list/L01`
- A book: `…/recommended-reads/#/book/B005`

The IDs are the List ID and Book ID columns in the sheet.
