# How to edit Recommended Reads

## Books and lists: edit the Google Sheet

Most content lives in the tracking sheet, and the app picks up changes within a few minutes. You never need to touch the code for these.

| To change… | Do this in the sheet |
| --- | --- |
| Add a book | Add a row on **Books** and fill in Title, Author, Age bands, List ID and Status. Add the ISBN for the most accurate cover and library link. |
| Show or hide a book | Set Status to **Published** (or **Approved** during preview) to show it. Any other status hides it. |
| A book's summary, questions or quote | Edit Parent summary, Talk about it, or Pick quote on **Books**. |
| A wrong or missing cover | Add the ISBN, or paste an image link into **Cover image link**. |
| A list's name or description | Edit it on **Lists**. A list appears in the app once it has a book. |

## Welcome text, photo, colors and logo: edit on GitHub

These are in the code project, but you can change them in your browser without installing anything.

1. Go to github.com/stoutrjessica/recommended-reads and open **config.js**.
2. Click the pencil icon (**Edit this file**).
3. Change the words between the quotation marks. For example, `title: "Find the right book for every moment"` changes the welcome headline. Keep the quotation marks and the comma at the end of each line.
4. Click **Commit changes…**, then **Commit changes** again. The live site updates in a minute or two.

What's in **config.js**:

- `welcome`: the welcome headline, paragraph, three steps and photo.
- `logo`: the header logo file.
- `siteTitle`, `tagline`: the app's name and short description.
- `showStatuses`: which book statuses are shown. Change it to `["Published"]` at launch.
- `gaMeasurementId`: the Google Analytics ID.

### Changing the photo

- **Use a web image:** paste its link into `image:`, and update `imageAlt` (a short description for screen readers) and `imageCredit`.
- **Use your own file:** open the **assets** folder, click **Add file > Upload files**, upload the photo (for example `welcome.jpg`), then set `image: "assets/welcome.jpg"` in config.js.

Free stock photos: [Unsplash](https://unsplash.com) and [Pexels](https://www.pexels.com). Avoid photos marked Unsplash+ or Premium, which are paid.

### Colors

Brand colors are at the top of **styles.css** (`--lavender`, `--gold`, `--indigo`, `--sky`).

## If something breaks

Every change on GitHub is saved in its history. Open the file, click **History**, and you can see and restore earlier versions. You can also ask Claude in the project to make or undo a change.
