"""Copy books and lists from Airtable into data/books.csv and data/lists.csv.

Runs in GitHub Actions (see .github/workflows/airtable-sync.yml). It needs two
repository secrets:
  AIRTABLE_TOKEN    a read-only personal access token (scope data.records:read) for the base
  AIRTABLE_BASE_ID  the base ID, which starts with "app" (from the base's URL)

Only the fields the app shows are written, and only books whose Status is
Approved or Published. A cover is copied only when Cover status is Approved. Emails, reasons, review notes and internal notes stay in Airtable.
Uses only the Python standard library.
"""
import csv
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

TOKEN = os.environ.get("AIRTABLE_TOKEN", "").strip()
BASE = os.environ.get("AIRTABLE_BASE_ID", "").strip()
BOOKS_TABLE = os.environ.get("AIRTABLE_BOOKS_TABLE", "Books")
LISTS_TABLE = os.environ.get("AIRTABLE_LISTS_TABLE", "Lists")
EXPORT_STATUSES = {"approved", "published"}
COMMUNITY_PICKS_ID = "L00"
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")


HINTS = {
    401: "Airtable didn't accept the token. Check the AIRTABLE_TOKEN secret: paste the whole token again, with no spaces.",
    403: "The token can't reach this base. Check three things: the AIRTABLE_BASE_ID secret is only the part starting with app; the token has the scopes data.records:read and data.records:write; and the Recommended Reads base is added under the token's Access.",
    404: "Airtable couldn't find the base or table. Check the AIRTABLE_BASE_ID secret is only the part starting with app (like appXXXXXXXXXXXXXX), and the table is named exactly Books or Lists.",
    422: "Airtable rejected the data, usually because a field name doesn't match. Check the field names in the setup guide.",
}


def fail(err, what):
    detail = ""
    try:
        detail = err.read().decode("utf-8", "replace")[:500]
    except Exception:
        pass
    hint = HINTS.get(getattr(err, "code", 0), "")
    # ::error:: lines show up as a readable message on the run's summary page.
    print("::error::%s failed (HTTP %s). %s Airtable said: %s" % (what, getattr(err, "code", "?"), hint, detail))
    sys.exit(1)


def fetch_all(table):
    rows, offset = [], None
    while True:
        params = {"pageSize": "100"}
        if offset:
            params["offset"] = offset
        url = "https://api.airtable.com/v0/%s/%s?%s" % (
            BASE, urllib.parse.quote(table, safe=""), urllib.parse.urlencode(params))
        req = urllib.request.Request(url, headers={"Authorization": "Bearer " + TOKEN})
        with urllib.request.urlopen(req, timeout=30) as res:
            body = json.load(res)
        rows.extend(body.get("records", []))
        offset = body.get("offset")
        if not offset:
            return rows


def text(value):
    """Turn any Airtable cell into plain text for the CSV."""
    if value is None:
        return ""
    if isinstance(value, bool):
        return "Yes" if value else ""
    if isinstance(value, list):
        return ", ".join(text(v) for v in value if v not in (None, ""))
    if isinstance(value, dict):
        return text(value.get("name") or value.get("url") or value.get("text") or "")
    return str(value).strip()


def main():
    if not TOKEN or not BASE:
        sys.exit("::error::The AIRTABLE_TOKEN and AIRTABLE_BASE_ID repository secrets are missing or empty.")

    lists = fetch_all(LISTS_TABLE)
    books = fetch_all(BOOKS_TABLE)
    list_by_rec = {r["id"]: r["fields"] for r in lists}

    def list_ids(book):
        return [text(list_by_rec.get(rid, {}).get("List ID")) for rid in book.get("Lists", []) or []]

    book_rows = []
    counts = {}
    for rec in books:
        f = rec["fields"]
        status = text(f.get("Status"))
        if status.lower() not in EXPORT_STATUSES or not text(f.get("Title")):
            continue
        ids = [i for i in list_ids(f) if i]
        main_ids = [i for i in ids if i != COMMUNITY_PICKS_ID]
        primary = main_ids[0] if main_ids else (ids[0] if ids else "")
        also = [i for i in ids if i != primary]
        primary_fields = next((l for l in list_by_rec.values() if text(l.get("List ID")) == primary), {})
        for i in ids:
            c = counts.setdefault(i, [0, 0])
            c[0] += 1
            if status.lower() == "published":
                c[1] += 1
        book_rows.append([
            text(f.get("Book ID")) or rec["id"], text(f.get("Title")), text(f.get("Author")), text(f.get("Illustrator")),
            text(f.get("ISBN")), text(f.get("Age bands")), text(f.get("Language")),
            primary, text(primary_fields.get("List name")), text(primary_fields.get("Theme")), ", ".join(also),
            text(f.get("Parent summary")), text(f.get("Talk about it")), text(f.get("Library link (override)")),
            "Yes" if text(f.get("MyOn?")) else "",
            text(f.get("Cover image link")) if text(f.get("Cover status")).lower() == "approved" else "", status, text(f.get("Picked by")),
            text(f.get("Pick quote")), text(f.get("Amazon link")),
        ])
    book_rows.sort(key=lambda r: r[0])

    list_rows = []
    for l in lists:
        lid = text(l["fields"].get("List ID"))
        if not lid:
            continue
        f = l["fields"]
        c = counts.get(lid, [0, 0])
        list_rows.append([
            lid, text(f.get("Theme")), text(f.get("List name")), text(f.get("Spanish name")),
            text(f.get("Description")), text(f.get("Launch priority")), text(f.get("Season / timing")),
            text(f.get("List status")), text(f.get("Go-live date")), c[0], c[1],
        ])
    list_rows.sort(key=lambda r: r[0])

    with open(os.path.join(OUT_DIR, "books.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["Book ID", "Title", "Author", "Illustrator", "ISBN", "Age bands", "Language", "List ID",
                    "List name", "Theme", "Also on lists", "Parent summary", "Talk about it (2-3 questions)",
                    "Library Link (used by app)", "MyOn?", "Cover image link", "Status", "Picked by",
                    "Pick quote (as it will appear)", "Amazon Link (Buy button in app)"])
        w.writerows(book_rows)
    with open(os.path.join(OUT_DIR, "lists.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["List ID", "Theme", "Individual Book List", "Spanish name", "Description / Focus",
                    "Launch Priority", "Season / Timing", "Status", "Go-live date",
                    "Books approved or published", "Books published"])
        w.writerows(list_rows)
    print("Wrote %d books and %d lists." % (len(book_rows), len(list_rows)))


if __name__ == "__main__":
    try:
        main()
    except urllib.error.HTTPError as e:
        fail(e, "Talking to Airtable")
