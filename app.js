/* Recommended Reads: a small, dependency-free book finder that reads the tracking sheet. */
(function () {
  "use strict";
  var C = window.RR_CONFIG || {};
  var AGE_BANDS = ["Babies 0-1", "Toddlers 1-3", "Preschool 3-5", "K-1st", "2nd-3rd"];
  var THEME_ORDER = [
    "Growing Up & Big Moments",
    "Feelings, Friendship & Social-Emotional Learning",
    "Our Families, Community & World",
    "Celebrations, Seasons & Special Months",
    "Building Strong Readers",
    "All themes"
  ];
  var COVER_COLORS = ["#968FC1", "#F8BA16", "#44439B", "#000000", "#A0DBE9"];
  var COVER_INK = { "#968FC1": "#000", "#F8BA16": "#000", "#44439B": "#fff", "#000000": "#fff", "#A0DBE9": "#000" };
  var state = { books: [], lists: [], age: "", lang: "", q: "" };

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) {
    u = String(u || "").trim();
    return /^https?:\/\//i.test(u) ? u : "";
  }
  function splitList(s) {
    return String(s || "").split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

  // RFC 4180 CSV parser (handles quotes, commas and line breaks inside cells).
  function parseCSV(text) {
    var rows = [], row = [], cell = "", i = 0, q = false;
    text = text.replace(/^﻿/, "");
    while (i < text.length) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += ch;
      i++;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    return rows.slice(1).filter(function (r) { return r.some(function (c) { return c.trim(); }); }).map(function (r) {
      var o = {}; head.forEach(function (h, k) { o[h] = (r[k] || "").trim(); }); return o;
    });
  }
  // Find a column by the start of its header, so small header edits don't break the app.
  function col(row, prefix) {
    prefix = prefix.toLowerCase();
    for (var k in row) if (k.indexOf(prefix) === 0) return row[k];
    return "";
  }

  function normalizeBook(r) {
    var title = col(r, "title"), author = col(r, "author"), isbn = col(r, "isbn").replace(/[^0-9Xx]/g, "");
    var lib = safeUrl(col(r, "library link"));
    if (!lib) lib = C.librarySearchUrl + encodeURIComponent(isbn || (title + " " + author).trim());
    return {
      id: col(r, "book id"), title: title, author: author, illustrator: col(r, "illustrator"), isbn: isbn,
      ages: splitList(col(r, "age")), language: col(r, "language"),
      listIds: [col(r, "list id")].concat(splitList(col(r, "also on"))).filter(Boolean),
      theme: col(r, "theme"), summary: col(r, "parent summary"),
      talk: col(r, "talk about").replace(/\?\s+/g, "?\n").split("\n").map(function (x) { return x.trim(); }).filter(Boolean),
      library: lib, myon: /^y/i.test(col(r, "myon")), cover: safeUrl(col(r, "cover")),
      status: col(r, "status"), pickedBy: col(r, "picked by"), quote: col(r, "pick quote"),
      amazon: safeUrl(col(r, "amazon"))
    };
  }
  function normalizeList(r) {
    return {
      id: col(r, "list id"), theme: col(r, "theme"), name: col(r, "individual book list"),
      es: col(r, "spanish"), desc: col(r, "description"), priority: col(r, "launch priority")
    };
  }

  // ---------- data ----------
  function load(url, fallback) {
    var src = url || fallback;
    return fetch(src, { cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error("Could not load " + src);
      return res.text();
    }).then(parseCSV);
  }

  // ---------- analytics ----------
  function initAnalytics() {
    if (!C.gaMeasurementId) return;
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(C.gaMeasurementId);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", C.gaMeasurementId, { send_page_view: false });
  }
  function track(name, params) { if (window.gtag) window.gtag("event", name, params || {}); }

  // ---------- rendering ----------
  function visibleBooks() {
    var q = state.q.toLowerCase();
    return state.books.filter(function (b) {
      if (state.age && b.ages.indexOf(state.age) < 0) return false;
      if (state.lang && b.language !== state.lang) return false;
      if (q) {
        var lists = b.listIds.map(listById).filter(Boolean).map(function (l) { return l.name + " " + l.es; }).join(" ");
        var hay = [b.title, b.author, b.illustrator, b.summary, b.theme, lists].join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }
  function listById(id) { for (var i = 0; i < state.lists.length; i++) if (state.lists[i].id === id) return state.lists[i]; return null; }
  function booksIn(listId, pool) { return pool.filter(function (b) { return b.listIds.indexOf(listId) >= 0; }); }

  function coverHTML(b, cls) {
    var color = COVER_COLORS[hash(b.title) % COVER_COLORS.length];
    var mini = cls === "mini";
    var fallback = '<div class="' + (mini ? "mini" : "cover-fallback") + '" style="background:' + color + ';color:' + COVER_INK[color] + '" aria-hidden="true"' +
      ' data-lookup-title="' + esc(b.title) + '" data-lookup-author="' + esc(b.author) + '" data-cls="' + (mini ? "mini" : "cover") + '">' +
      (mini ? "" : esc(b.title)) + "</div>";
    var src = b.cover || (b.isbn ? "https://covers.openlibrary.org/b/isbn/" + b.isbn + "-M.jpg?default=false" : "") || cachedCover(b.title, b.author);
    if (!src) return fallback;
    return '<img class="' + (cls || "cover") + '" src="' + esc(src) + '" alt="" loading="lazy" ' +
      'onerror="this.outerHTML=this.dataset.fb" data-fb="' + esc(fallback) + '">';
  }

  // Cover lookup for books with no cover link or ISBN: ask Open Library by title + author,
  // and remember the answer in this browser so each book is only looked up once.
  function coverKey(t, a) { return "rr-cover:" + (t + "|" + a).toLowerCase(); }
  function cachedCover(t, a) {
    try { var v = localStorage.getItem(coverKey(t, a)); return v && v !== "none" ? v : ""; } catch (e) { return ""; }
  }
  var pendingLookups = {};
  function lookupCover(t, a) {
    var key = coverKey(t, a);
    try { if (localStorage.getItem(key)) return Promise.resolve(cachedCover(t, a)); } catch (e) {}
    if (pendingLookups[key]) return pendingLookups[key];
    var url = "https://openlibrary.org/search.json?limit=1&fields=cover_i&title=" + encodeURIComponent(t) +
      (a ? "&author=" + encodeURIComponent(a) : "");
    pendingLookups[key] = fetch(url).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
      var id = j.docs && j.docs[0] && j.docs[0].cover_i;
      var src = id ? "https://covers.openlibrary.org/b/id/" + id + "-M.jpg" : "";
      try { localStorage.setItem(key, src || "none"); } catch (e) {}
      return src;
    }).catch(function () { return ""; });
    return pendingLookups[key];
  }
  function hydrateCovers(root) {
    root.querySelectorAll("[data-lookup-title]").forEach(function (el) {
      var t = el.getAttribute("data-lookup-title"), a = el.getAttribute("data-lookup-author");
      lookupCover(t, a).then(function (src) {
        if (!src || !el.isConnected) return;
        var img = new Image();
        img.className = el.getAttribute("data-cls"); img.alt = ""; img.loading = "lazy";
        img.onload = function () { if (el.isConnected) el.replaceWith(img); };
        img.src = src;
      });
    });
  }

  function chipRow(label, values, current, key) {
    return '<div class="filter-label">' + esc(label) + '</div><div class="chips" role="group" aria-label="' + esc(label) + '">' +
      ['<button class="chip" data-' + key + '="" aria-pressed="' + (current === "") + '">All</button>'].concat(values.map(function (v) {
        return '<button class="chip" data-' + key + '="' + esc(v) + '" aria-pressed="' + (current === v) + '">' + esc(v) + "</button>";
      })).join("") + "</div>";
  }

  function filtersHTML() {
    var langs = ["English", "Spanish", "Bilingual"].filter(function (l) { return state.books.some(function (b) { return b.language === l; }); });
    return '<div class="search"><input id="q" type="search" placeholder="Search books, authors or topics" aria-label="Search books" value="' + esc(state.q) + '"></div>' +
      '<div class="filters">' + chipRow("Age", AGE_BANDS, state.age, "age") +
      (langs.length > 1 ? chipRow("Language / Idioma", langs, state.lang, "lang") : "") + "</div>";
  }

  function bookHTML(b) {
    var listNames = b.listIds.map(listById).filter(Boolean);
    var tags = b.ages.map(function (a) { return '<span class="tag">' + esc(a) + "</span>"; }).join("") +
      (b.language && b.language !== "English" ? '<span class="tag">' + esc(b.language) + "</span>" : "") +
      (b.myon ? '<span class="tag myon">Free on MyOn</span>' : "");
    var talk = b.talk.length ? '<details class="talk"><summary>Talk about it</summary><ul>' +
      b.talk.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></details>" : "";
    var pick = b.quote ? '<blockquote class="pick">“' + esc(b.quote) + "”" + (b.pickedBy ? "<cite>Community Pick from " + esc(b.pickedBy) + "</cite>" : "") + "</blockquote>"
      : (b.pickedBy ? '<p class="pick"><cite>Community Pick from ' + esc(b.pickedBy) + "</cite></p>" : "");
    return '<article class="book" id="book-' + esc(b.id) + '">' + coverHTML(b) +
      "<div><h3><a href=\"#/book/" + encodeURIComponent(b.id) + '">' + esc(b.title) + "</a></h3>" +
      '<p class="byline">by ' + esc(b.author) + (b.illustrator ? ", illustrated by " + esc(b.illustrator) : "") + "</p>" +
      '<div class="tags">' + tags + "</div>" +
      (b.summary ? '<p class="summary">' + esc(b.summary) + "</p>" : "") + talk + pick + "</div>" +
      '<div class="actions">' +
      '<a class="btn btn-free" href="' + esc(b.library) + '" target="_blank" rel="noopener" data-track="borrow" data-book="' + esc(b.id) + '">Borrow free</a>' +
      (b.amazon ? '<a class="btn btn-buy" href="' + esc(b.amazon) + '" target="_blank" rel="noopener" data-track="buy" data-book="' + esc(b.id) + '">Buy</a>' : "") +
      "</div></article>";
  }

  function welcomeHTML() {
    var w = C.welcome || {};
    var credit = w.imageCredit ? '<a class="credit" href="' + esc(safeUrl(w.imageCreditUrl) || "#") + '" target="_blank" rel="noopener">' + esc(w.imageCredit) + "</a>" : "";
    var art = w.image ? '<figure class="welcome-photo"><img class="welcome-img" src="' + esc(w.image) + '" alt="' + esc(w.imageAlt || "") + '">' + credit + "</figure>" :
      '<svg class="welcome-art" viewBox="0 0 220 160" aria-hidden="true">' +
      '<rect x="20" y="122" width="180" height="22" rx="4" class="b1"/><rect x="34" y="98" width="150" height="24" rx="4" class="b2"/>' +
      '<rect x="26" y="76" width="164" height="22" rx="4" class="b3"/><rect x="58" y="22" width="22" height="54" rx="3" class="b4"/>' +
      '<rect x="84" y="30" width="20" height="46" rx="3" class="b1"/><rect x="108" y="16" width="24" height="60" rx="3" class="b2"/>' +
      '<rect x="138" y="34" width="18" height="42" rx="3" class="b3" transform="rotate(12 147 55)"/></svg>';
    var steps = (w.steps || []).map(function (st, i) {
      return '<li><span class="step-n">' + (i + 1) + "</span><span><strong>" + esc(st.title) + "</strong> " + esc(st.text) + "</span></li>";
    }).join("");
    return '<section class="welcome"><div class="welcome-copy">' + (w.eyebrow ? '<p class="eyebrow">' + esc(w.eyebrow) + "</p>" : "") +
      "<h1>" + esc(w.title || C.siteTitle) + "</h1><p>" + esc(w.text || C.tagline) + "</p>" +
      (steps ? '<ol class="steps">' + steps + "</ol>" : "") + "</div>" + '<div class="welcome-media' + (w.image ? " has-photo" : "") + '">' + art + "</div></section>";
  }

  function renderHome(view) {
    var pool = visibleBooks();
    var filtering = state.age || state.lang || state.q;
    var html = welcomeHTML() + '<h2 class="browse-title" id="browse">Browse the lists</h2>' + filtersHTML();
    if (filtering) {
      html += '<p class="count" aria-live="polite">' + pool.length + (pool.length === 1 ? " book" : " books") + "</p>";
      html += pool.length ? '<div class="book-grid">' + pool.map(bookHTML).join("") + "</div>"
        : '<p class="empty">No books match yet. Try another age or search word.</p>';
    } else {
      THEME_ORDER.forEach(function (theme) {
        var lists = state.lists.filter(function (l) { return l.theme === theme && booksIn(l.id, pool).length; });
        if (!lists.length) return;
        html += '<section class="theme"><h2>' + esc(theme === "All themes" ? "From our community" : theme) + '</h2><div class="list-grid">' +
          lists.map(function (l) {
            var bs = booksIn(l.id, pool);
            return '<a class="list-card" href="#/list/' + encodeURIComponent(l.id) + '"><div class="list-covers">' +
              bs.slice(0, 3).map(function (b) { return coverHTML(b, "mini"); }).join("") + "</div><div><h3>" + esc(l.name) + "</h3>" +
              (l.desc ? "<p>" + esc(l.desc) + "</p>" : "") + '<span class="count">' + bs.length + (bs.length === 1 ? " book" : " books") + "</span></div></a>";
          }).join("") + "</div></section>";
      });
    }
    view.innerHTML = html;
    bindFilters(view);
    document.title = C.siteTitle + " | " + C.orgName;
  }

  function renderList(view, id) {
    var l = listById(id);
    if (!l) return renderNotFound(view);
    var bs = booksIn(id, state.books);
    view.innerHTML = '<a class="back" href="#/">← All lists</a><header class="list-head"><span class="theme-tag">' + esc(l.theme) + "</span><h1>" + esc(l.name) + "</h1>" +
      (l.es && l.es !== l.name ? '<p class="es">' + esc(l.es) + "</p>" : "") + (l.desc ? "<p>" + esc(l.desc) + "</p>" : "") + "</header>" +
      (bs.length ? '<div class="book-grid">' + bs.map(bookHTML).join("") + "</div>" : '<p class="empty">Books for this list are coming soon.</p>');
    document.title = l.name + " | " + C.siteTitle;
  }

  function renderBook(view, id) {
    var b = state.books.filter(function (x) { return x.id === id; })[0];
    if (!b) return renderNotFound(view);
    var l = listById(b.listIds[0]);
    view.innerHTML = '<a class="back" href="' + (l ? "#/list/" + encodeURIComponent(l.id) : "#/") + '">← ' + esc(l ? l.name : "All lists") + "</a>" +
      '<div class="book-grid">' + bookHTML(b) + "</div>";
    document.title = b.title + " | " + C.siteTitle;
  }

  function renderNotFound(view) {
    view.innerHTML = '<a class="back" href="#/">← All lists</a><p class="empty">We couldn\'t find that page.</p>';
  }

  function bindFilters(view) {
    var q = view.querySelector("#q");
    if (q) {
      q.addEventListener("input", function () {
        state.q = q.value.trim();
        clearTimeout(bindFilters.t);
        bindFilters.t = setTimeout(function () {
          var pos = q.selectionStart; route(); var nq = document.getElementById("q");
          if (nq) { nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (e) {} }
          if (state.q) track("search", { search_term: state.q });
        }, 250);
      });
    }
    view.querySelectorAll(".chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn.hasAttribute("data-age")) { state.age = btn.getAttribute("data-age"); track("filter_age", { value: state.age || "all" }); }
        if (btn.hasAttribute("data-lang")) { state.lang = btn.getAttribute("data-lang"); track("filter_language", { value: state.lang || "all" }); }
        route();
      });
    });
  }

  function route() {
    var view = document.getElementById("view");
    var parts = (location.hash.replace(/^#\/?/, "") || "").split("/");
    if (parts[0] === "list" && parts[1]) renderList(view, decodeURIComponent(parts[1]));
    else if (parts[0] === "book" && parts[1]) renderBook(view, decodeURIComponent(parts[1]));
    else renderHome(view);
    hydrateCovers(view);
  }

  function onRoute() {
    route();
    window.scrollTo(0, 0);
    track("page_view", { page_title: document.title, page_location: location.href, page_path: "/" + location.hash });
    postHeight();
  }

  // When embedded in a WordPress page, tell the parent how tall the app is.
  function postHeight() {
    if (window.parent === window) return;
    window.parent.postMessage({ type: "rr-height", height: document.documentElement.scrollHeight }, "*");
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-track]");
    if (a) track(a.getAttribute("data-track") === "buy" ? "buy_click" : "borrow_click", { book_id: a.getAttribute("data-book") });
  });

  // ---------- start ----------
  if (/[?&]embed=1/.test(location.search)) document.body.classList.add("embed");
  document.getElementById("brand-title").textContent = C.siteTitle || "Recommended Reads";
  document.getElementById("brand-org").textContent = C.orgName || "";
  if (C.logo) {
    var mark = document.querySelector(".brand-mark");
    var logo = new Image(); logo.className = "brand-logo"; logo.alt = C.orgName || ""; logo.src = C.logo;
    mark.replaceWith(logo);
    document.getElementById("brand-org").textContent = "Books for families, birth to 3rd grade";
  }
  initAnalytics();

  Promise.all([load(C.booksCsvUrl, "data/books.csv"), load(C.listsCsvUrl, "data/lists.csv")]).then(function (res) {
    var allowed = (C.showStatuses || ["Published"]).map(function (s) { return s.toLowerCase(); });
    state.books = res[0].map(normalizeBook).filter(function (b) { return b.title && allowed.indexOf(b.status.toLowerCase()) >= 0; });
    state.lists = res[1].map(normalizeList).filter(function (l) { return l.id && l.name; });
    document.getElementById("loading").remove();
    window.addEventListener("hashchange", onRoute);
    onRoute();
    new ResizeObserver(postHeight).observe(document.body);
  }).catch(function (err) {
    document.getElementById("loading").outerHTML = '<p class="error">Sorry, the book list could not load right now. Please try again in a minute.</p>';
    if (window.console) console.error(err);
  });
})();
