"""Suggest book covers in Airtable so they can be approved before the app shows them.

For each book whose "Cover status" is empty, look for a cover on Open Library
(by ISBN first, then by title and author) and write it back to Airtable:
  Cover image link  the suggested cover's web address
  Cover preview     the same image as an attachment, so it shows in the Book gallery
  Cover status      "Suggested" (or "Not found")

It also refreshes "Cover preview" whenever someone pastes a different Cover image
link by hand, using the hidden helper field "Preview of" to know what it last showed.

The app only shows a cover when Cover status is "Approved" (see airtable_to_csv.py).
Needs the token to have the data.records:write scope. Standard library only.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

TOKEN = os.environ.get("AIRTABLE_TOKEN", "").strip()
BASE = os.environ.get("AIRTABLE_BASE_ID", "").strip()
BOOKS_TABLE = os.environ.get("AIRTABLE_BOOKS_TABLE", "Books")
SKIP_STATUSES = {"not a fit", "duplicate"}
MAX_LOOKUPS = 40  # per run, to stay gentle on Open Library and Airtable's free limits
UA = "HCGLR-RecommendedReads/1.0 (cover suggestions)"


def airtable(method, path, body=None):
    url = "https://api.airtable.com/v0/%s/%s" % (BASE, path)
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={
        "Authorization": "Bearer " + TOKEN, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as res:
        return json.load(res)


def fetch_books():
    rows, offset = [], None
    table = urllib.parse.quote(BOOKS_TABLE, safe="")
    while True:
        q = {"pageSize": "100"}
        if offset:
            q["offset"] = offset
        body = airtable("GET", table + "?" + urllib.parse.urlencode(q))
        rows.extend(body.get("records", []))
        offset = body.get("offset")
        if not offset:
            return rows


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    return urllib.request.urlopen(req, timeout=20)


def exists(url):
    try:
        with get(url) as res:
            return res.status == 200
    except urllib.error.HTTPError:
        return False


def find_cover(isbn, title, author):
    isbn = "".join(ch for ch in (isbn or "") if ch.isdigit() or ch in "Xx")
    if isbn:
        url = "https://covers.openlibrary.org/b/isbn/%s-L.jpg" % isbn
        if exists(url + "?default=false"):
            return url
    if not title:
        return ""
    q = {"title": title, "limit": "1", "fields": "cover_i"}
    if author:
        q["author"] = author
    try:
        with get("https://openlibrary.org/search.json?" + urllib.parse.urlencode(q)) as res:
            docs = json.load(res).get("docs") or []
    except (urllib.error.URLError, ValueError):
        return None  # Open Library unavailable: try again next run
    cover_id = docs[0].get("cover_i") if docs else None
    return "https://covers.openlibrary.org/b/id/%s-L.jpg" % cover_id if cover_id else ""


def text(v):
    if isinstance(v, dict):
        v = v.get("name", "")
    return str(v or "").strip()


def main():
    if not TOKEN or not BASE:
        sys.exit("AIRTABLE_TOKEN and AIRTABLE_BASE_ID must be set as repository secrets.")
    updates, lookups = [], 0
    for rec in fetch_books():
        f = rec["fields"]
        if text(f.get("Status")).lower() in SKIP_STATUSES or not text(f.get("Title")):
            continue
        link = text(f.get("Cover image link"))
        cover_status = text(f.get("Cover status"))
        change = {}
        if not cover_status:
            if not link:
                if lookups >= MAX_LOOKUPS:
                    continue
                lookups += 1
                found = find_cover(f.get("ISBN"), text(f.get("Title")), text(f.get("Author")))
                time.sleep(0.5)
                if found is None:
                    continue
                link = found
                if found:
                    change["Cover image link"] = found
            change["Cover status"] = "Suggested" if link else "Not found"
        if link and text(f.get("Preview of")) != link:
            change["Cover preview"] = [{"url": link}]
            change["Preview of"] = link
        if change:
            updates.append({"id": rec["id"], "fields": change})

    table = urllib.parse.quote(BOOKS_TABLE, safe="")
    for i in range(0, len(updates), 10):  # Airtable accepts 10 records per request
        airtable("PATCH", table, {"records": updates[i:i + 10], "typecast": True})
    print("Looked up %d covers; updated %d books." % (lookups, len(updates)))


if __name__ == "__main__":
    main()
