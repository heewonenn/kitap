import { texts } from "./i18n.js";
import { searchBooks, recommend, matchCover } from "./catalog.js";
const $ = (s, root = document) => root.querySelector(s);
const escape = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const paths = {
  home: "m3 10 9-7 9 7v10H3Z M9 20v-7h6v7",
  catalog: "M4 4h16v16H4Z M8 4v16 M12 8h5 M12 12h5",
  book: "M3 4c4-1 7 0 9 3 2-3 5-4 9-3v15c-4-1-7 0-9 2-2-2-5-3-9-2Z M12 7v14",
  spark: "m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z",
  collections: "M3 5h7l2 3h9v12H3Z",
  heart: "M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-4 4 2 10 8 15 6-5 12-11 8-15Z",
  search: "M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14 M15 15l6 6",
  camera: "M3 7h4l2-3h6l2 3h4v13H3Z M16 13a4 4 0 1 0-8 0 4 4 0 0 0 8 0",
  arrow: "M4 12h16 M14 6l6 6-6 6",
  chevron: "m9 5 7 7-7 7",
  bell: "M5 17h14l-2-4V9a5 5 0 0 0-10 0v4Z M10 21h4",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0",
  clock: "M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0 M12 6v6l4 2",
  building: "m3 7 9-5 9 5Z M5 10v8 M10 10v8 M15 10v8 M20 10v8 M3 21h18",
  help: "M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0 M9 8a3 3 0 0 1 6 0c0 2-3 2-3 5 M12 17v.1",
  close: "m6 6 12 12 M18 6 6 18",
  menu: "M4 6h16 M4 12h16 M4 18h16",
  logout: "M9 3H3v18h6 M8 12h13 M16 7l5 5-5 5",
  users:
    "M15 7a3 3 0 1 0-6 0 3 3 0 0 0 6 0 M5 21v-3a7 7 0 0 1 14 0v3 M18 4a3 3 0 0 1 0 6 M21 19v-3",
  check: "m5 12 4 4L20 5",
  plus: "M12 4v16 M4 12h16",
  calendar: "M3 5h18v16H3Z M7 2v6 M17 2v6 M3 10h18",
  settings: "M4 7h16 M4 17h16 M8 4v6 M16 14v6",
  print:
    "M6 9V3h12v6 M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2 M6 14h12v7H6Z",
  star: "m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1Z",
  shield: "M12 2 4 5v6c0 5.5 3.4 10.4 8 11 4.6-.6 8-5.5 8-11V5Z M9 12l2 2 4-4",
  chart: "M4 20h16 M7 16v-5 M12 16V8 M17 16v-8",
  clipboard: "M9 3h6v3H9Z M7 5H5v16h14V5h-2 M9 12h6 M9 16h4",
};
const icon = (name, extra = "") =>
  `<svg class="icon ${extra}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name] || paths.book}"/></svg>`;
const state = {
  lang: ["kk", "ru", "en"].includes(localStorage.getItem("kitap.lang"))
    ? localStorage.getItem("kitap.lang")
    : "kk",
  authTab: "login",
  user: null,
  books: [],
  activity: { loans: [], reservations: [], notifications: [] },
  reviews: [],
  reviewBookId: "",
  staff: null,
  audit: [],
  config: {},
  organizations: [],
  page: "home",
  filter: { query: "", category: "", language: "", available: false },
  tab: "active",
  month: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  selected: new Date(),
  chat: [],
  settings: JSON.parse(localStorage.getItem("kitap.settings") || "{}"),
  preview: null,
};
const t = (k) => texts[state.lang]?.[k] || texts.ru[k] || k;
const locale = () =>
  state.lang === "kk" ? "kk-KZ" : state.lang === "en" ? "en-US" : "ru-RU";
const langSwitch = () =>
  `<div class="lang-switch" role="group" aria-label="${t("language")}">${[
    ["kk", "ҚАЗ"],
    ["ru", "РУС"],
    ["en", "ENG"],
  ]
    .map(
      ([code, label]) =>
        `<button type="button" class="lang-opt ${state.lang === code ? "active" : ""}" data-action="set-lang" data-lang="${code}" aria-pressed="${state.lang === code}">${label}</button>`,
    )
    .join("")}</div>`;
const date = (value, opts = { day: "numeric", month: "short" }) => {
  const d = new Date(value);
  if (state.lang !== "kk")
    return new Intl.DateTimeFormat(locale(), opts).format(d);
  const months = [
    "қаңтар",
    "ақпан",
    "наурыз",
    "сәуір",
    "мамыр",
    "маусым",
    "шілде",
    "тамыз",
    "қыркүйек",
    "қазан",
    "қараша",
    "желтоқсан",
  ];
  const days = [
    "жексенбі",
    "дүйсенбі",
    "сейсенбі",
    "сәрсенбі",
    "бейсенбі",
    "жұма",
    "сенбі",
  ];
  return [
    opts.weekday ? days[d.getDay()] + "," : "",
    opts.day ? d.getDate() : "",
    opts.month ? months[d.getMonth()] : "",
    opts.year ? d.getFullYear() : "",
    opts.hour
      ? `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
      : "",
  ]
    .filter((v) => v !== "")
    .join(" ");
};
let toastTimer, lastFocus, photoFile, photoUrl;
function toast(message) {
  $("#toast").textContent = message;
  $("#toast").classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 5000);
}
const pendingWrites = new Map();
async function api(path, body, method) {
  if (state.preview) return state.preview.request(path, body, method);
  const fingerprint = JSON.stringify([state.user?.id, path, body]);
  const options = {
    credentials: "same-origin",
    headers: { "X-Kitap-Request": "1" },
    method: method || (body === undefined ? "GET" : "POST"),
  };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    if (!pendingWrites.has(fingerprint))
      pendingWrites.set(fingerprint, crypto.randomUUID());
    options.headers["Idempotency-Key"] = pendingWrites.get(fingerprint);
    options.body = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetch("/api" + path, options);
  } catch {
    throw Error(t("networkError"));
  }
  let data;
  try {
    data = await response.json();
  } catch {
    data = {};
  }
  if (response.status < 500) pendingWrites.delete(fingerprint);
  if (!response.ok) {
    if (response.status === 401 && state.user) {
      state.user = null;
      render();
    }
    throw Error(
      texts[state.lang][data.code] ||
        (response.status === 401 ? t("sessionExpired") : t("error")),
    );
  }
  return data;
}
async function refresh() {
  [state.books, state.activity, state.reviews] = await Promise.all([
    api("/books"),
    api("/me/activity"),
    api("/reviews").catch(() => []),
  ]);
  if (state.user.role !== "reader") state.staff = await api("/staff");
  if (state.user.role === "admin")
    state.audit = await api("/admin/audit").catch(() => []);
  else state.audit = [];
}
function applySettings() {
  document.documentElement.lang = state.lang;
  const s = state.settings;
  document.documentElement.style.fontSize = 16 * Number(s.size || 1) + "px";
  document.body.classList.toggle("large", Number(s.size) > 1);
  document.body.classList.toggle("contrast", !!s.contrast);
  document.body.classList.toggle("reduce-motion", !!s.motion);
  document.body.classList.toggle("reading-mode", !!s.reading);
  localStorage.setItem("kitap.settings", JSON.stringify(s));
}
function ornament() {
  return `<svg class="ornament" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="8"><path d="M100 15v170M15 100h170M100 100C15 100 15 20 60 30s-5 65 40 70c0-85 80-85 70-40s-65-5-70 40c85 0 85 80 40 70s5-65-40-70c0 85-80 85-70 40s65 5 70-40Z"/></g></svg>`;
}
function art() {
  return `<div class="hero-art" aria-hidden="true"><div class="orb"></div><div class="art-book back"><small>ОҚЫ. СЕЗ. ӨС.</small><span>Өзіңе<br>жол</span><small>KITAP COLLECTION</small></div><div class="art-book"><small>МҰХТАР ӘУЕЗОВ</small><span>Абай<br>жолы</span><div class="cover-symbol">❋</div><small>ҚАЗАҚ ӘДЕБИЕТІ</small></div><span class="art-star">✧</span><span class="art-star second">✧</span></div>`;
}
function brand() {
  return `<a class="brand" href="#home"><img src="./assets/logo.svg" alt=""><span><strong>KITAP</strong><small>${t("brand")}</small></span></a>`;
}
function cover(b) {
  return `<div class="cover ${escape(b.cover)}"><span class="cover-author">${escape(b.author)}</span><strong class="cover-title">${escape(b.title)}</strong><span class="cover-symbol" aria-hidden="true">${b.cover === "ink" ? "❋" : b.cover === "amber" ? "◌" : "✧"}</span><span class="cover-bottom"><span>KITAP EDITION</span><span>${escape(b.language?.toUpperCase() || "")}</span></span></div>`;
}
function cards(books, extra = "") {
  return `<div class="book-grid ${extra}">${books.map((b) => `<article class="book-card"><button class="cover-button" data-action="detail" data-id="${b.id}" aria-label="${escape(b.title)} — ${t("details")}">${cover(b)}</button><div class="book-info"><h3 title="${escape(b.title)}">${escape(b.title)}</h3><p>${escape(b.author)}</p><div class="book-meta"><span class="book-status ${b.available ? "" : "wait"}">${b.available ? t("available") : t("waiting")}</span><button class="favorite ${b.favorite ? "selected" : ""}" data-action="favorite" data-id="${b.id}" aria-label="${t("favorites")}: ${escape(b.title)}" aria-pressed="${!!b.favorite}">${icon("heart")}</button></div></div></article>`).join("")}</div>`;
}
function empty(title, sub = "", type = "book") {
  return `<div class="empty">${icon(type)}<h2>${t(title)}</h2>${sub ? `<p>${t(sub)}</p>` : ""}<a class="btn secondary" href="#catalog">${t("explore")}${icon("arrow")}</a></div>`;
}
function searchbar() {
  return `<form class="search-row" id="search-form"><div class="searchbox">${icon("search")}<input id="search" name="query" type="search" value="${escape(state.filter.query)}" placeholder="${t("search")}" aria-label="${t("search")}" autocomplete="off"><span class="shortcut">Ctrl K</span></div><button type="button" class="camera-btn" data-action="photo" aria-label="${t("photo")}">${icon("camera")}</button></form>`;
}
function collectionCards() {
  return `<div class="collection-grid">${[
    ["technology", "collectionTech", "collectionTechSub", "spark"],
    ["literature", "collectionLit", "collectionLitSub", "book"],
    ["psychology", "collectionMind", "collectionMindSub", "heart"],
  ]
    .map(
      ([cat, title, sub, i]) =>
        `<button class="collection" data-action="collection" data-category="${cat}">${icon(i)}<strong>${t(title)}</strong><small>${t(sub)}</small></button>`,
    )
    .join("")}</div>`;
}
function calendar() {
  const y = state.month.getFullYear(),
    m = state.month.getMonth(),
    offset = (new Date(y, m, 1).getDay() + 6) % 7,
    days = new Date(y, m + 1, 0).getDate();
  const same = (a, b) => a.toDateString() === b.toDateString();
  const events = [
    ...state.activity.loans.filter((l) => !l.returnedAt).map((l) => l.dueAt),
    ...state.activity.reservations
      .filter((r) => r.state === "ready")
      .map((r) => r.expiresAt),
  ];
  return `<section class="calendar"><h2>${t("calendar")}</h2><div class="calendar-header"><button data-action="month-prev" aria-label="${t("back")}">${icon("chevron").replace("<svg", '<svg style="transform:rotate(180deg)"')}</button><span>${date(state.month, { month: "long", year: "numeric" })}</span><button data-action="month-next" aria-label="${t("calendar")}: +1">${icon("chevron")}</button></div><div class="calendar-grid">${(state.lang === "kk" ? ["Дс", "Сс", "Ср", "Бс", "Жм", "Сб", "Жс"] : ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]).map((d) => `<span class="weekday">${d}</span>`).join("")}${"<span></span>".repeat(offset)}${Array.from(
    { length: days },
    (_, i) => {
      const d = new Date(y, m, i + 1);
      return `<button class="day ${same(d, state.selected) ? "selected" : ""} ${same(d, new Date()) ? "today" : ""} ${events.some((e) => same(new Date(e), d)) ? "event" : ""}" data-action="day" data-day="${i + 1}" aria-label="${date(d, { day: "numeric", month: "long", year: "numeric" })}" aria-pressed="${same(d, state.selected)}">${i + 1}</button>`;
    },
  ).join(
    "",
  )}</div><div class="calendar-legend"><i></i>${t("calendarNote")}</div></section>`;
}
function starsHtml(n) {
  const v = Math.max(1, Math.min(5, Number(n) || 5));
  return `<span class="stars" aria-label="${v}/5">${"★".repeat(v)}${"☆".repeat(5 - v)}</span>`;
}
function avgRating() {
  if (!state.reviews.length) return "5.0";
  return (
    state.reviews.reduce((s, r) => s + Number(r.rating || 5), 0) /
    state.reviews.length
  ).toFixed(1);
}
function postTypeLabel(type) {
  return t(
    type === "recommend"
      ? "typeRecommend"
      : type === "quote"
        ? "typeQuote"
        : "typeReview",
  );
}
function attachedBookHtml(r) {
  const book = r.bookId
    ? state.books.find((b) => String(b.id) === String(r.bookId))
    : null;
  if (!book)
    return r.bookTitle
      ? `<span class="status completed review-book-tag">${escape(r.bookTitle)}</span>`
      : "";
  const avail = Number(book.available || 0);
  const total = Number(book.total || 0);
  return `<button type="button" class="attached-book" data-action="detail" data-id="${book.id}"><span class="attached-spine cover ${escape(book.cover || "lavender")}" aria-hidden="true">${escape(book.title.slice(0, 2).toUpperCase())}</span><span class="attached-info"><strong>${escape(book.title)}</strong><small>${escape(book.author)} · ${book.publishedYear}</small><span class="attached-avail ${avail > 0 ? "ok" : "wait"}">${avail > 0 ? `${t("copiesFree")}: ${avail}/${total} ${t("copyCount")}` : `${t("allCopiesBusy")}${book.queueCount ? ` (${book.queueCount})` : ""}`}</span></span><span class="attached-cta">${t("checkAvailability")}${icon("arrow")}</span></button>`;
}
function reviewCard(r) {
  const initials = String(r.authorName || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase();
  const meta = r.authorMeta || t(r.role || "reader");
  return `<article class="review-card feed-post"><div class="review-head"><div class="feed-author"><span class="feed-avatar" aria-hidden="true">${escape(initials)}</span><div><strong>${escape(r.authorName)}</strong><small class="muted">${escape(meta)} · ${date(r.createdAt, { day: "numeric", month: "short", year: "numeric" })}</small></div></div><div class="feed-badges"><span class="status completed">${postTypeLabel(r.postType)}</span>${starsHtml(r.rating)}</div></div><p class="review-text">${escape(r.comment)}</p>${attachedBookHtml(r)}<div class="feed-footer"><button type="button" class="like-btn ${r.liked ? "liked" : ""}" data-action="like-post" data-id="${r.id}" aria-pressed="${!!r.liked}">${icon("heart")}<span>${Number(r.likes || 0)}</span></button>${r.bookId ? `<button type="button" class="text-btn" data-action="detail" data-id="${r.bookId}">${t("details")}${icon("arrow")}</button>` : ""}</div></article>`;
}
function reviewsPage() {
  const avg = avgRating();
  const staffPrint =
    state.user.role !== "reader"
      ? `<button type="button" class="btn secondary" data-action="print-report" data-doc="readers">${icon("print")}${t("printReaders")}</button>`
      : "";
  return `<div class="page-intro"><h1>${t("reviews")}</h1><p>${t("reviewsSub")}</p></div><div class="rating-summary panel"><div class="rating-score"><strong>${avg}</strong><div>${starsHtml(Math.round(Number(avg)))}<small class="muted">${state.reviews.length} ${t("reviewCount")}</small></div></div>${staffPrint}</div><form id="review-form" class="panel feed-composer" aria-labelledby="review-form-title"><h2 id="review-form-title" style="margin-bottom:14px">${t("leaveReview")}</h2><div class="composer-row"><fieldset class="star-fieldset"><legend>${t("postType")}</legend><div class="star-options">${[
    ["recommend", "typeRecommend"],
    ["review", "typeReview"],
    ["quote", "typeQuote"],
  ]
    .map(
      ([val, key], i) =>
        `<label class="star-pill"><input type="radio" name="postType" value="${val}" ${i === 0 ? "checked" : ""}><span>${t(key)}</span></label>`,
    )
    .join("")}</div></fieldset><fieldset class="star-fieldset"><legend>${t("reviewRating")}</legend><div class="star-options">${[5, 4, 3, 2, 1].map((n) => `<label class="star-pill"><input type="radio" name="rating" value="${n}" ${n === 5 ? "checked" : ""}><span>${n} ★</span></label>`).join("")}</div></fieldset></div><div class="two-col">${field("authorName", "reviewAuthor", "text", state.user.name, 'required minlength="2" maxlength="80" autocomplete="name"')}<div class="field"><label for="review-book">${t("reviewBook")}</label><select id="review-book" name="bookId" class="form-control"><option value="">${t("generalLibrary")}</option>${state.books.map((b) => `<option value="${b.id}" ${String(state.reviewBookId) === String(b.id) ? "selected" : ""}>${escape(b.title)} — ${escape(b.author)} (${b.available}/${b.total})</option>`).join("")}</select></div></div><div class="field"><label for="comment">${t("reviewComment")}</label><textarea id="comment" name="comment" class="form-control" rows="3" required minlength="5" maxlength="600" placeholder="${t("reviewPlaceholder")}"></textarea></div><button class="btn" type="submit">${icon("star")}${t("reviewSubmit")}</button></form><section class="feed-stream">${state.reviews.map(reviewCard).join("")}</section>`;
}
function ensurePrintSheet() {
  let sheet = $("#print-sheet");
  if (!sheet) {
    sheet = document.createElement("section");
    sheet.id = "print-sheet";
    sheet.className = "print-sheet";
    sheet.setAttribute("aria-hidden", "true");
    document.body.append(sheet);
  }
  return sheet;
}
function printHeaderHtml(title, docNo) {
  const now = date(new Date(), {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `<div class="doc-header"><div class="doc-org"><strong>${escape(state.user.organization)}</strong><span>KITAP — ${t("brand")}</span></div><div class="doc-meta"><span>${t("docNumber")}: <b>${escape(docNo)}</b></span><span>${t("docGenerated")}: ${escape(now)}</span></div></div><h1 class="doc-title">${escape(title)}</h1>`;
}
function printFooterHtml(withReader = false) {
  return `<div class="doc-signatures"><div class="doc-sig"><span>${t("docSignatureLibrarian")}:</span><div class="sig-line"></div><small>${escape(state.user.name)}</small></div>${withReader ? `<div class="doc-sig"><span>${t("docSignatureReader")}:</span><div class="sig-line"></div><small>&nbsp;</small></div>` : ""}<div class="doc-stamp">${t("docStamp")}</div></div>`;
}
function openPrintDoc(modalTitle, docHtml) {
  ensurePrintSheet().innerHTML = docHtml;
  modal(
    modalTitle,
    `<div class="print-toolbar"><button type="button" class="btn" data-action="exec-print">${icon("print")}${t("printNow")}</button><button type="button" class="btn outline" data-action="close">${t("close")}</button></div><div class="print-preview">${docHtml}</div>`,
  );
}
function buildReportDoc(kind) {
  const code = `KITAP-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
  if (kind === "summary") {
    const s = state.staff || { loans: [], reservations: [], readers: [] };
    const totalCopies = state.books.reduce((a, b) => a + Number(b.total || 0), 0);
    const availCopies = state.books.reduce(
      (a, b) => a + Number(b.available || 0),
      0,
    );
    const overdue = s.loans.filter((l) => new Date(l.dueAt) < new Date()).length;
    const ready = s.reservations.filter((r) => r.state === "ready").length;
    const docHtml = `<article class="doc-page">${printHeaderHtml(t("docSummaryTitle"), code)}<table class="doc-table"><thead><tr><th>${t("totalBooks")}</th><th>${t("copies")}</th><th>${t("available")}</th><th>${t("activeLoans")}</th><th>${t("readyReservations")}</th><th>${t("overdue")}</th><th>${t("avgRating")}</th></tr></thead><tbody><tr><td><b>${state.books.length}</b></td><td><b>${totalCopies}</b></td><td><b>${availCopies}</b></td><td><b>${s.loans.length}</b></td><td><b>${ready}</b></td><td><b>${overdue}</b></td><td><b>${avgRating()} ★ (${state.reviews.length})</b></td></tr></tbody></table><h2>${t("activeLoans")}</h2><table class="doc-table"><thead><tr><th>№</th><th>${t("book")}</th><th>${t("readerName")}</th><th>${t("inventory")}</th><th>${t("due")}</th></tr></thead><tbody>${s.loans.length ? s.loans.map((l, i) => `<tr><td>${i + 1}</td><td>${escape(l.title)}</td><td>${escape(l.reader)}</td><td>${escape(l.inventoryNumber)}</td><td>${escape(date(l.dueAt, { day: "numeric", month: "short", year: "numeric" }))}</td></tr>`).join("") : `<tr><td colspan="5">${t("noActiveLoans")}</td></tr>`}</tbody></table><h2>${t("reservations")}</h2><table class="doc-table"><thead><tr><th>№</th><th>${t("book")}</th><th>${t("readerName")}</th><th>${t("status")}</th><th>${t("takeUntil")}</th></tr></thead><tbody>${s.reservations.length ? s.reservations.map((r, i) => `<tr><td>${i + 1}</td><td>${escape(r.title)}</td><td>${escape(r.reader)}</td><td>${escape(t(r.state))}</td><td>${r.expiresAt ? escape(date(r.expiresAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })) : "—"}</td></tr>`).join("") : `<tr><td colspan="5">${t("emptyReservations")}</td></tr>`}</tbody></table>${printFooterHtml(false)}</article>`;
    openPrintDoc(t("printSummary"), docHtml);
    return;
  }
  if (kind === "catalog") {
    const totalCopies = state.books.reduce((a, b) => a + Number(b.total || 0), 0);
    const availCopies = state.books.reduce(
      (a, b) => a + Number(b.available || 0),
      0,
    );
    const docHtml = `<article class="doc-page">${printHeaderHtml(t("docCatalogTitle"), code)}<p class="doc-lead">${t("totalBooks")}: <b>${state.books.length}</b> · ${t("copies")}: <b>${totalCopies}</b> · ${t("available")}: <b>${availCopies}</b></p><table class="doc-table"><thead><tr><th>№</th><th>${t("bookTitle")}</th><th>${t("author")}</th><th>${t("category")}</th><th>${t("language")}</th><th>${t("year")}</th><th>${t("copies")}</th></tr></thead><tbody>${state.books.map((b, i) => `<tr><td>${i + 1}</td><td>${escape(b.title)}</td><td>${escape(b.author)}</td><td>${escape(t(b.category))}</td><td>${escape(b.language.toUpperCase())}</td><td>${b.publishedYear}</td><td>${b.available}/${b.total}</td></tr>`).join("")}</tbody></table>${printFooterHtml(false)}</article>`;
    openPrintDoc(t("printCatalog"), docHtml);
    return;
  }
  if (kind === "readers") {
    const readers = state.staff?.readers || [];
    const docHtml = `<article class="doc-page">${printHeaderHtml(t("docReadersTitle"), code)}<p class="doc-lead">${t("avgRating")}: <b>${avgRating()} / 5 ★</b> · ${t("reviews")}: <b>${state.reviews.length}</b>${readers.length ? ` · ${t("readerName")}: <b>${readers.length}</b>` : ""}</p>${readers.length ? `<h2>${t("readerName")}</h2><table class="doc-table"><thead><tr><th>№</th><th>${t("name")}</th><th>${t("email")}</th><th>${t("role")}</th><th>${t("status")}</th></tr></thead><tbody>${readers.map((u, i) => `<tr><td>${i + 1}</td><td>${escape(u.name)}</td><td>${escape(u.email)}</td><td>${escape(t(u.role))}</td><td>${u.active ? t("available") : t("unavailable")}</td></tr>`).join("")}</tbody></table>` : ""}<h2>${t("reviews")}</h2><table class="doc-table"><thead><tr><th>№</th><th>${t("name")}</th><th>${t("book")}</th><th>${t("reviewRating")}</th><th>${t("reviews")}</th></tr></thead><tbody>${state.reviews.map((r, i) => `<tr><td>${i + 1}</td><td>${escape(r.authorName)}</td><td>${escape(r.bookTitle || t("generalLibrary"))}</td><td>${r.rating}/5 ★</td><td>${escape(r.comment)}</td></tr>`).join("")}</tbody></table>${printFooterHtml(false)}</article>`;
    openPrintDoc(t("printReaders"), docHtml);
    return;
  }
  if (kind === "my-form") {
    const loans = state.activity.loans.filter((l) => !l.returnedAt);
    const res = state.activity.reservations.filter((r) => r.active);
    const docHtml = `<article class="doc-page">${printHeaderHtml(t("docMyFormTitle"), code)}<table class="doc-table"><tbody><tr><th>${t("name")}</th><td><b>${escape(state.user.name)}</b></td><th>${t("email")}</th><td>${escape(state.user.email)}</td></tr><tr><th>${t("organization")}</th><td>${escape(state.user.organization)}</td><th>${t("role")}</th><td>${escape(t(state.user.role))}</td></tr></tbody></table><h2>${t("activeLoans")}</h2><table class="doc-table"><thead><tr><th>№</th><th>${t("book")}</th><th>${t("inventory")}</th><th>${t("returnUntil")}</th></tr></thead><tbody>${loans.length ? loans.map((l, i) => `<tr><td>${i + 1}</td><td>${escape(l.title)}</td><td>${escape(l.inventoryNumber)}</td><td>${escape(date(l.dueAt, { day: "numeric", month: "long", year: "numeric" }))}</td></tr>`).join("") : `<tr><td colspan="4">${t("noLoans")}</td></tr>`}</tbody></table><h2>${t("reservations")}</h2><table class="doc-table"><thead><tr><th>№</th><th>${t("book")}</th><th>${t("status")}</th><th>${t("takeUntil")}</th></tr></thead><tbody>${res.length ? res.map((r, i) => `<tr><td>${i + 1}</td><td>${escape(r.title)}</td><td>${escape(t(r.state))}</td><td>${r.expiresAt ? escape(date(r.expiresAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })) : "—"}</td></tr>`).join("") : `<tr><td colspan="4">${t("emptyReservations")}</td></tr>`}</tbody></table>${printFooterHtml(true)}</article>`;
    openPrintDoc(t("printMyForm"), docHtml);
    return;
  }
  if (kind === "overdue") {
    const overdue = (state.staff?.loans || []).filter(
      (l) => new Date(l.dueAt) < new Date(),
    );
    const docHtml = `<article class="doc-page">${printHeaderHtml(t("docOverdueTitle"), code)}<p class="doc-lead">${t("overdue")}: <b>${overdue.length}</b></p><table class="doc-table"><thead><tr><th>№</th><th>${t("book")}</th><th>${t("readerName")}</th><th>${t("inventory")}</th><th>${t("due")}</th></tr></thead><tbody>${overdue.length ? overdue.map((l, i) => `<tr><td>${i + 1}</td><td>${escape(l.title)}</td><td>${escape(l.reader)}</td><td>${escape(l.inventoryNumber)}</td><td>${escape(date(l.dueAt, { day: "numeric", month: "short", year: "numeric" }))}</td></tr>`).join("") : `<tr><td colspan="5">${t("noOverdue")}</td></tr>`}</tbody></table>${printFooterHtml(false)}</article>`;
    openPrintDoc(t("printOverdue"), docHtml);
    return;
  }
  if (kind === "analytics") {
    const totalCopies = state.books.reduce((a, b) => a + Number(b.total || 0), 0);
    const availCopies = state.books.reduce(
      (a, b) => a + Number(b.available || 0),
      0,
    );
    const util = totalCopies
      ? Math.round(((totalCopies - availCopies) / totalCopies) * 100)
      : 0;
    const cats = [
      "literature",
      "technology",
      "history",
      "science",
      "design",
      "psychology",
      "philosophy",
    ]
      .map((c) => ({ c, n: state.books.filter((b) => b.category === c).length }))
      .filter((x) => x.n > 0);
    const docHtml = `<article class="doc-page">${printHeaderHtml(t("docAnalyticsTitle"), code)}<table class="doc-table"><thead><tr><th>${t("totalBooks")}</th><th>${t("totalCopiesLabel")}</th><th>${t("availableCopiesLabel")}</th><th>${t("fundUtilization")}</th><th>${t("avgRating")}</th></tr></thead><tbody><tr><td><b>${state.books.length}</b></td><td><b>${totalCopies}</b></td><td><b>${availCopies}</b></td><td><b>${util}%</b></td><td><b>${avgRating()} ★ (${state.reviews.length})</b></td></tr></tbody></table><h2>${t("categoryStats")}</h2><table class="doc-table"><thead><tr><th>${t("category")}</th><th>${t("totalBooks")}</th></tr></thead><tbody>${cats.map((x) => `<tr><td>${escape(t(x.c))}</td><td><b>${x.n}</b></td></tr>`).join("")}</tbody></table>${printFooterHtml(false)}</article>`;
    openPrintDoc(t("printAnalytics"), docHtml);
  }
}
function buildLoanReceipt(loanId) {
  const loan =
    (state.staff?.loans || []).find((l) => String(l.id) === String(loanId)) ||
    state.activity.loans.find((l) => String(l.id) === String(loanId));
  if (!loan) return;
  const code = `KITAP-LN-${String(loan.id).padStart(4, "0")}`;
  const readerName = loan.reader || state.user.name;
  const docHtml = `<article class="doc-page">${printHeaderHtml(t("docReceiptTitle"), code)}<table class="doc-table"><tbody><tr><th>${t("bookTitle")}</th><td><b>${escape(loan.title)}</b></td></tr><tr><th>${t("inventory")}</th><td>${escape(loan.inventoryNumber)}</td></tr><tr><th>${t("readerName")}</th><td>${escape(readerName)}</td></tr><tr><th>${t("returnUntil")}</th><td><b>${escape(date(loan.dueAt, { day: "numeric", month: "long", year: "numeric" }))}</b></td></tr><tr><th>${t("docPreparedBy")}</th><td>${escape(state.user.name)} (${escape(t(state.user.role))})</td></tr></tbody></table><p class="doc-lead">${t("helpText")}</p>${printFooterHtml(true)}</article>`;
  openPrintDoc(t("printReceipt") + " · " + escape(loan.inventoryNumber), docHtml);
}
function home() {
  const loans = state.activity.loans.filter((l) => !l.returnedAt);
  const ready = state.activity.reservations.filter((r) => r.state === "ready");
  return `<div class="greeting"><div><h1>${t("greeting")}, ${escape(state.user.name.split(" ")[0])} <span aria-hidden="true">✧</span></h1><p>${t("greetingSub")}</p></div><span class="date-note">${date(new Date(), { day: "numeric", month: "long", weekday: "long" })}</span></div><section class="hero">${ornament()}<div class="hero-copy"><div class="eyebrow">${t("heroEyebrow")}</div><h2>${t("heroTitle")}</h2><p>${t("heroSub")}</p><a href="#catalog" class="btn">${t("explore")}${icon("arrow")}</a></div>${art()}</section>${searchbar()}${ready.length ? `<div class="notice"><a href="#mine">${icon("check")} ${t("readyNotice")}: ${escape(ready[0].title)} · ${t("takeUntil")} ${date(ready[0].expiresAt)}</a></div>` : ""}<div class="dashboard"><div><section><div class="section-head"><h2>${t("recommended")}</h2><a href="#catalog" class="text-btn">${t("all")}${icon("arrow")}</a></div>${cards(state.books.slice(0, 4))}</section><section class="assistant-banner"><div class="assistant-symbol" aria-hidden="true">✧</div><div><h3>${t("assistantBanner")}</h3><p>${t("assistantBannerSub")}</p></div><a href="#assistant" class="icon-btn" aria-label="${t("assistant")}">${icon("arrow")}</a></section><section class="collection-section"><div class="section-head"><h2>${t("collectionsTitle")}</h2></div>${collectionCards()}</section><section class="home-reviews"><div class="section-head"><h2>${t("latestReviews")} <span class="rating-pill">★ ${avgRating()}</span></h2><a href="#reviews" class="text-btn">${t("allReviews")}${icon("arrow")}</a></div><div class="reviews-grid compact">${state.reviews.slice(0, 3).map(reviewCard).join("")}</div></section></div><aside class="right-rail">${calendar()}<section class="rail-block"><h2>${t("currentLoans")}</h2>${
    loans.length
      ? loans
          .slice(0, 3)
          .map(
            (l) =>
              `<a class="loan-mini" href="#mine"><span class="icon-box">${icon("clock")}</span><span><strong>${escape(l.title)}</strong><small>${t("returnUntil")} ${date(l.dueAt)}</small></span></a>`,
          )
          .join("")
      : `<div class="small-empty">${icon("book")}<p><strong>${t("noLoans")}</strong></p><p>${t("noLoansSub")}</p><a class="text-btn" href="#catalog">${t("explore")}${icon("arrow")}</a></div>`
  }</section></aside></div>`;
}
function catalog(favorites = false) {
  const books = searchBooks(state.books, { ...state.filter, favorites });
  return `<div class="page-intro"><h1>${t(favorites ? "favorites" : "catalog")}</h1><p>${t(favorites ? "emptyFavoritesSub" : "catalogSub")}</p></div>${searchbar()}<div class="filters"><div class="filter-chips">${["", "literature", "technology", "history", "design"].map((cat) => `<button class="chip ${state.filter.category === cat ? "active" : ""}" data-action="filter" data-category="${cat}">${t(cat || "allCategories")}</button>`).join("")}</div><div class="filter-controls"><select id="filter-language" class="chip" aria-label="${t("language")}"><option value="">${t("allLanguages")}</option>${["kk", "ru", "en"].map((l) => `<option ${state.filter.language === l ? "selected" : ""} value="${l}">${{ kk: "Қазақша", ru: "Русский", en: "English" }[l]}</option>`).join("")}</select><label class="chip filter-check"><input id="filter-available" type="checkbox" ${state.filter.available ? "checked" : ""}> ${t("onlyAvailable")}</label></div></div><div class="section-head"><small id="result-count">${books.length} ${t("found")}</small><button class="text-btn" data-action="reset-filter">${t("reset")}</button></div><div id="catalog-results">${books.length ? cards(books, "catalog-grid") : empty(favorites ? "emptyFavorites" : "noResults", favorites ? "emptyFavoritesSub" : "noResultsSub", favorites ? "heart" : "search")}</div>`;
}
function activityCard(row, isReservation) {
  const b = state.books.find((b) => b.id == row.bookId) || {
    ...row,
    language: "",
  };
  return `<article class="activity-card">${cover(b)}<div class="activity-info"><h3>${escape(row.title)}</h3><p>${escape(row.author || "")}</p><span class="status ${row.state || ""}">${t(isReservation ? row.state : row.returnedAt ? "returned" : "loaned")}</span><p>${isReservation ? (row.state === "ready" ? `${t("takeUntil")}: ${date(row.expiresAt, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} · ${escape(row.location || "")}` : row.state === "waiting" ? `${t("position")}: ${row.queuePosition}` : "") : `${t("returnUntil")}: ${date(row.dueAt)} · ${escape(row.inventoryNumber)}`}</p></div>${isReservation && row.active ? `<button class="btn outline small" data-action="cancel" data-id="${row.id}">${t("cancel")}</button>` : !isReservation && !row.returnedAt ? `<button class="btn outline small" data-action="print-loan" data-id="${row.id}">${icon("print")}${t("printReceipt")}</button>` : ""}</article>`;
}
function mine() {
  const tab = state.tab;
  const reservations = state.activity.reservations.filter((r) => r.active);
  const loans = state.activity.loans.filter((l) => !l.returnedAt);
  const history = [
    ...state.activity.loans
      .filter((l) => l.returnedAt)
      .map((l) => activityCard(l, false)),
    ...state.activity.reservations
      .filter((r) => !r.active)
      .map((r) => activityCard(r, true)),
  ];
  return `<div class="page-intro page-intro-row"><div><h1>${t("mine")}</h1><p>${t("mineSub")}</p></div><button type="button" class="btn secondary" data-action="print-report" data-doc="my-form">${icon("print")}${t("printMyForm")}</button></div><div class="tabs">${["active", "reservations", "historyTab"].map((key) => `<button class="chip ${tab === key ? "active" : ""}" data-action="tab" data-tab="${key}">${t(key)} ${key === "active" ? loans.length : key === "reservations" ? reservations.length : ""}</button>`).join("")}</div>${tab === "active" ? (loans.length ? loans.map((l) => activityCard(l, false)).join("") : empty("noLoans", "noLoansSub")) : tab === "reservations" ? (reservations.length ? reservations.map((r) => activityCard(r, true)).join("") : empty("emptyReservations", "emptyReservationsSub")) : history.length ? history.join("") : empty("emptyHistory")}<p class="muted" style="font-size:.7rem;margin-top:15px">${t("localTime")}</p>`;
}
function assistant() {
  return `<div class="chat-layout"><div class="chat-welcome"><div class="assistant-symbol" aria-hidden="true">✧</div><h1>${t("assistantTitle")}</h1><p>${t("assistantSub")}</p><div class="suggestions">${["prompt1", "prompt2", "prompt3"].map((k) => `<button class="chip" data-action="prompt" data-prompt="${k}">${t(k)}</button>`).join("")}</div></div><div class="notice">${t("assistantNote")}</div><div class="chat-feed" aria-live="polite">${state.chat.map((m) => `<div class="message ${m.role}">${escape(m.text)}${m.books?.length ? cards(m.books) : ""}</div>`).join("")}</div><form id="chat-form" class="chat-form"><input name="message" required maxlength="500" placeholder="${t("askPlaceholder")}" aria-label="${t("askPlaceholder")}"><button class="btn" aria-label="${t("send")}">${icon("arrow")}</button></form></div>`;
}
function staff() {
  const s = state.staff;
  if (!s) return "";
  return `<div class="page-intro"><h1>${t("staff")}</h1><p>${t("staffSub")}</p></div><div class="stats">${[
    [state.books.length, "totalBooks"],
    [s.loans.length, "activeLoans"],
    [
      s.reservations.filter((r) => r.state === "ready").length,
      "readyReservations",
    ],
    [s.loans.filter((l) => new Date(l.dueAt) < new Date()).length, "overdue"],
  ]
    .map(
      ([n, label]) =>
        `<div class="stat"><small>${t(label)}</small><strong>${n}</strong></div>`,
    )
    .join(
      "",
    )}</div><section class="print-panel panel"><div><h2>${t("printDocs")}</h2><p class="muted">${t("printDocsSub")}</p></div><div class="print-buttons"><button type="button" class="btn" data-action="print-report" data-doc="summary">${icon("print")}${t("printSummary")}</button><button type="button" class="btn secondary" data-action="print-report" data-doc="catalog">${icon("print")}${t("printCatalog")}</button><button type="button" class="btn outline" data-action="print-report" data-doc="readers">${icon("print")}${t("printReaders")}</button></div></section><div class="section-head staff-actions-head"><h2>${t("activeLoans")}</h2><div class="staff-actions"><button class="btn secondary" data-action="add-book">${icon("plus")}${t("addBook")}</button> <button class="btn" data-action="issue">${icon("plus")}${t("issue")}</button></div></div><div class="table-wrap" tabindex="0" role="region" aria-label="${t("activeLoans")}"><table><thead><tr>${["book", "readerName", "inventory", "due", "actions"].map((k) => `<th scope="col">${t(k)}</th>`).join("")}</tr></thead><tbody>${s.loans.map((l) => `<tr><td data-label="${escape(t("book"))}"><strong>${escape(l.title)}</strong></td><td data-label="${escape(t("readerName"))}">${escape(l.reader)}</td><td data-label="${escape(t("inventory"))}">${escape(l.inventoryNumber)}</td><td data-label="${escape(t("due"))}">${date(l.dueAt)}${new Date(l.dueAt) < new Date() ? `<br><span class="status expired">${t("overdue")}</span>` : ""}</td><td data-label="${escape(t("actions"))}"><div class="row-actions"><button class="btn outline small" data-action="print-loan" data-id="${l.id}">${icon("print")}${t("printReceipt")}</button><button class="btn secondary small" data-action="return" data-id="${l.id}">${t("returnBook")}</button></div></td></tr>`).join("") || `<tr class="empty-row"><td colspan="5">${t("noActiveLoans")}</td></tr>`}</tbody></table></div><div class="section-head" style="margin-top:28px"><h2>${t("reservations")}</h2></div><div class="table-wrap" tabindex="0" role="region" aria-label="${t("reservations")}"><table><thead><tr>${["book", "readerName", "status", "takeUntil"].map((k) => `<th scope="col">${t(k)}</th>`).join("")}</tr></thead><tbody>${s.reservations.map((r) => `<tr><td data-label="${escape(t("book"))}"><strong>${escape(r.title)}</strong></td><td data-label="${escape(t("readerName"))}">${escape(r.reader)}</td><td data-label="${escape(t("status"))}"><span class="status ${r.state}">${t(r.state)}</span></td><td data-label="${escape(t("takeUntil"))}">${r.expiresAt ? date(r.expiresAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}</td></tr>`).join("") || `<tr class="empty-row"><td colspan="4">${t("emptyReservations")}</td></tr>`}</tbody></table></div>`;
}
function field(name, label, type = "text", value = "", extra = "") {
  return `<div class="field"><label for="${name}">${t(label)}</label><input class="form-control" id="${name}" name="${name}" type="${type}" value="${escape(value)}" ${extra}></div>`;
}
function admin() {
  return `<div class="page-intro"><h1>${t("admin")}</h1><p>${t("adminSub")}</p></div><div class="two-col"><form class="panel" id="settings-form"><h2 style="margin-bottom:22px">${t("rules")}</h2>${field("loanDays", "loanDays", "number", state.user.loanDays, 'min="1" max="90" required')}${field("holdHours", "holdHours", "number", state.user.holdHours, 'min="1" max="168" required')}<p class="notice">${t("rulesHint")}</p><button class="btn">${t("save")}</button></form><form class="panel" id="user-form"><h2 style="margin-bottom:22px">${t("newUser")}</h2>${field("name", "name", "text", "", 'required minlength="2" maxlength="160"')}${field("email", "email", "email", "", 'required maxlength="180" autocomplete="off"')}${field("password", "password", "password", "", 'required minlength="12" maxlength="256" autocomplete="new-password"')}<p class="muted" style="font-size:.7rem;margin-bottom:16px">${t("passwordHint")}</p><div class="field"><label for="role">${t("role")}</label><select id="role" name="role" class="form-control">${["reader", "librarian", "admin"].map((r) => `<option value="${r}">${t(r)}</option>`).join("")}</select></div><button class="btn">${t("save")}</button></form></div>`;
}
function settingsView() {
  const s = state.settings;
  return `<div class="page-intro"><h1>${t("settingsPage")}</h1><p>${t("settingsSub")}</p></div><div class="two-col"><form class="panel" id="password-form" aria-labelledby="pw-heading"><h2 id="pw-heading" class="sec-head">${icon("shield")}${t("changePassword")}</h2>${field("currentPassword", "currentPassword", "password", "", 'required autocomplete="current-password" maxlength="256"')}${field("newPassword", "newPassword", "password", "", 'required minlength="8" maxlength="256" autocomplete="new-password"')}${field("confirmPassword", "confirmPassword", "password", "", 'required minlength="8" maxlength="256" autocomplete="new-password"')}<div class="error" id="password-error" role="alert"></div><button class="btn" type="submit">${t("save")}</button></form><form class="panel" id="email-form" aria-labelledby="em-heading"><h2 id="em-heading" class="sec-head">${icon("shield")}${t("changeEmail")}</h2><p class="muted" style="font-size:.78rem;margin-bottom:14px">${t("email")}: <b>${escape(state.user.email)}</b></p><div class="field"><label for="new-email">${t("newEmail")}</label><input class="form-control" id="new-email" name="email" type="email" value="${escape(state.user.email)}" required maxlength="180" autocomplete="email"></div><div class="field"><label for="email-cur-pw">${t("currentPassword")}</label><input class="form-control" id="email-cur-pw" name="currentPassword" type="password" required autocomplete="current-password" maxlength="256"></div><div class="error" id="email-error" role="alert"></div><button class="btn" type="submit">${t("save")}</button></form></div><div class="two-col" style="margin-top:22px"><section class="panel"><h2 style="margin-bottom:12px">${t("interfacePrefs")}</h2><div class="setting-row"><span>${t("language")}</span>${langSwitch()}</div>${[
    ["contrast", "contrast"],
    ["motion", "motion"],
    ["reading", "readingMode"],
    ["notifyDue", "notifyDue"],
    ["notifyReady", "notifyReady"],
  ]
    .map(
      ([key, label]) =>
        `<label class="setting-row">${t(label)}<input data-setting="${key}" type="checkbox" ${s[key] === undefined && key.startsWith("notify") ? "checked" : s[key] ? "checked" : ""}></label>`,
    )
    .join("")}</section><section class="panel"><h2 style="margin-bottom:12px">${t("sessionInfo")}</h2><p class="status" style="margin-bottom:14px">${t("sessionActive")}</p><p style="font-size:.86rem;margin-bottom:6px"><b>${escape(state.user.name)}</b> · ${t(state.user.role)}</p><p class="muted" style="font-size:.8rem;margin-bottom:6px">${escape(state.user.email)}</p><p class="muted" style="font-size:.78rem;margin-bottom:20px">${escape(state.user.organization)}</p><div class="detail-actions"><button type="button" class="btn danger" data-action="logout">${icon("logout")}${t("logout")}</button></div></section></div>`;
}
function deskView() {
  const s = state.staff;
  if (!s) return "";
  const ready = s.reservations.filter((r) => r.state === "ready");
  const waiting = s.reservations.filter((r) => r.state === "waiting");
  const overdue = s.loans.filter((l) => new Date(l.dueAt) < new Date());
  const nowMs = Date.now();
  return `<div class="page-intro page-intro-row"><div><h1>${t("desk")}</h1><p>${t("deskSub")}</p></div><button type="button" class="btn secondary" data-action="print-report" data-doc="overdue">${icon("print")}${t("printOverdue")}</button></div><div class="stats"><div class="stat"><small>${t("readyPickups")}</small><strong>${ready.length}</strong></div><div class="stat"><small>${t("overdue")}</small><strong>${overdue.length}</strong></div><div class="stat"><small>${t("waitlistQueue")}</small><strong>${waiting.length}</strong></div><div class="stat"><small>${t("activeLoans")}</small><strong>${s.loans.length}</strong></div></div><div class="section-head"><h2>${t("readyPickups")}</h2></div><div class="table-wrap" tabindex="0" role="region" aria-label="${t("readyPickups")}"><table><thead><tr><th scope="col">${t("book")}</th><th scope="col">${t("readerName")}</th><th scope="col">${t("takeUntil")}</th><th scope="col">${t("actions")}</th></tr></thead><tbody>${ready.length ? ready.map((r) => `<tr><td data-label="${escape(t("book"))}"><strong>${escape(r.title)}</strong></td><td data-label="${escape(t("readerName"))}">${escape(r.reader)}</td><td data-label="${escape(t("takeUntil"))}">${r.expiresAt ? date(r.expiresAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}</td><td data-label="${escape(t("actions"))}">${r.copyId ? `<button class="btn small" data-action="issue-reserved" data-copy-id="${r.copyId}" data-user-id="${r.userId}">${icon("check")}${t("issueReserved")}</button>` : "—"}</td></tr>`).join("") : `<tr class="empty-row"><td colspan="4">${t("emptyReservations")}</td></tr>`}</tbody></table></div><div class="section-head" style="margin-top:26px"><h2>${t("overdueList")}</h2></div><div class="table-wrap" tabindex="0" role="region" aria-label="${t("overdueList")}"><table><thead><tr><th scope="col">${t("book")}</th><th scope="col">${t("readerName")}</th><th scope="col">${t("inventory")}</th><th scope="col">${t("due")}</th><th scope="col">${t("actions")}</th></tr></thead><tbody>${overdue.length ? overdue.map((l) => { const days = Math.max(1, Math.floor((nowMs - new Date(l.dueAt).getTime()) / 86400000)); return `<tr><td data-label="${escape(t("book"))}"><strong>${escape(l.title)}</strong></td><td data-label="${escape(t("readerName"))}">${escape(l.reader)}</td><td data-label="${escape(t("inventory"))}">${escape(l.inventoryNumber)}</td><td data-label="${escape(t("due"))}"><span class="status expired">${days} ${t("daysOverdue")}</span></td><td data-label="${escape(t("actions"))}"><div class="row-actions"><button class="btn outline small" data-action="print-loan" data-id="${l.id}">${icon("print")}${t("printReceipt")}</button><button class="btn secondary small" data-action="return" data-id="${l.id}">${t("returnBook")}</button></div></td></tr>`; }).join("") : `<tr class="empty-row"><td colspan="5">${t("noOverdue")}</td></tr>`}</tbody></table></div>`;
}
function analyticsView() {
  const totalCopies = state.books.reduce((a, b) => a + Number(b.total || 0), 0);
  const availCopies = state.books.reduce(
    (a, b) => a + Number(b.available || 0),
    0,
  );
  const util = totalCopies
    ? Math.round(((totalCopies - availCopies) / totalCopies) * 100)
    : 0;
  const cats = [
    "literature",
    "technology",
    "history",
    "science",
    "design",
    "psychology",
    "philosophy",
  ]
    .map((c) => ({ c, n: state.books.filter((b) => b.category === c).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const maxCat = Math.max(1, ...cats.map((x) => x.n));
  const langs = [
    ["kk", "Қазақша"],
    ["ru", "Русский"],
    ["en", "English"],
  ].map(([code, label]) => ({
    label,
    n: state.books.filter((b) => b.language === code).length,
  }));
  const maxLang = Math.max(1, ...langs.map((x) => x.n));
  const shortage = state.books
    .filter((b) => Number(b.available || 0) <= 1 || Number(b.queueCount || 0) > 0)
    .slice(0, 10);
  const audit = [...(state.audit || [])]
    .filter((e) => e && e.type)
    .slice(-25)
    .reverse();
  return `<div class="page-intro page-intro-row"><div><h1>${t("analytics")}</h1><p>${t("analyticsSub")}</p></div><button type="button" class="btn secondary" data-action="print-report" data-doc="analytics">${icon("print")}${t("printAnalytics")}</button></div><div class="stats"><div class="stat"><small>${t("totalBooks")}</small><strong>${state.books.length}</strong></div><div class="stat"><small>${t("totalCopiesLabel")}</small><strong>${totalCopies}</strong></div><div class="stat"><small>${t("availableCopiesLabel")}</small><strong>${availCopies}</strong></div><div class="stat"><small>${t("fundUtilization")}</small><strong>${util}%</strong></div></div><div class="two-col" style="margin-bottom:24px"><section class="panel"><h2 style="margin-bottom:14px">${t("categoryStats")}</h2><div class="bar-list">${cats.map((x) => `<div class="bar-row"><div class="bar-meta"><span>${t(x.c)}</span><b>${x.n}</b></div><div class="bar-track"><div class="bar-fill" style="width:${Math.round((x.n / maxCat) * 100)}%"></div></div></div>`).join("")}</div></section><section class="panel"><h2 style="margin-bottom:14px">${t("langStats")}</h2><div class="bar-list">${langs.map((x) => `<div class="bar-row"><div class="bar-meta"><span>${x.label}</span><b>${x.n}</b></div><div class="bar-track"><div class="bar-fill alt" style="width:${Math.round((x.n / maxLang) * 100)}%"></div></div></div>`).join("")}</div></section></div><div class="section-head"><h2>${t("procurementTitle")}</h2></div><div class="table-wrap" tabindex="0" role="region" aria-label="${t("procurementTitle")}"><table><thead><tr><th scope="col">${t("book")}</th><th scope="col">${t("author")}</th><th scope="col">${t("copies")}</th><th scope="col">${t("queue")}</th></tr></thead><tbody>${shortage.length ? shortage.map((b) => `<tr><td data-label="${escape(t("book"))}"><strong>${escape(b.title)}</strong></td><td data-label="${escape(t("author"))}">${escape(b.author)}</td><td data-label="${escape(t("copies"))}"><span class="status ${b.available ? "" : "expired"}">${b.available}/${b.total}</span></td><td data-label="${escape(t("queue"))}">${b.queueCount || 0}</td></tr>`).join("") : `<tr class="empty-row"><td colspan="4">${t("noShortage")}</td></tr>`}</tbody></table></div><div class="section-head" style="margin-top:26px"><h2>${t("auditLogTitle")}</h2></div><div class="table-wrap" tabindex="0" role="region" aria-label="${t("auditLogTitle")}"><table><thead><tr><th scope="col">${t("auditEvent")}</th><th scope="col">${t("auditTime")}</th><th scope="col">${t("auditActor")}</th></tr></thead><tbody>${audit.length ? audit.map((e) => `<tr><td data-label="${escape(t("auditEvent"))}"><code>${escape(e.type)}</code></td><td data-label="${escape(t("auditTime"))}">${e.at ? date(e.at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}</td><td data-label="${escape(t("auditActor"))}">${escape(e.actorId ?? "system")}</td></tr>`).join("") : `<tr class="empty-row"><td colspan="3">${t("noAudit")}</td></tr>`}</tbody></table></div>`;
}
function render() {
  applySettings();
  if (!state.user) {
    renderLogin();
    return;
  }
  const role = state.user.role;
  const nav =
    role === "reader"
      ? [
          ["home", "home"],
          ["catalog", "catalog"],
          ["reviews", "star"],
          ["mine", "book"],
          ["assistant", "spark"],
          ["collections", "collections"],
          ["favorites", "heart"],
          ["settingsPage", "shield"],
        ]
      : role === "librarian"
        ? [
            ["staff", "users"],
            ["desk", "clipboard"],
            ["catalog", "catalog"],
            ["reviews", "star"],
            ["settingsPage", "shield"],
          ]
        : [
            ["admin", "settings"],
            ["analytics", "chart"],
            ["staff", "users"],
            ["catalog", "catalog"],
            ["reviews", "star"],
            ["settingsPage", "shield"],
          ];
  const defaultPage =
    role === "reader" ? "home" : role === "admin" ? "admin" : "staff";
  if (!nav.some((n) => n[0] === state.page)) state.page = defaultPage;
  const unread = state.activity.notifications.filter((n) => !n.seen).length;
  const activeLoanCount = state.activity.loans.filter(
    (l) => !l.returnedAt,
  ).length;
  const mobileNav =
    role === "reader"
      ? [
          ["home", "home", "navHome"],
          ["catalog", "catalog", "navCatalog"],
          ["reviews", "star", "navFeed"],
          ["mine", "book", "navMine"],
          ["settingsPage", "shield", "settingsPage"],
        ]
      : role === "librarian"
        ? [
            ["staff", "building", "navStaff"],
            ["desk", "clipboard", "desk"],
            ["catalog", "catalog", "navCatalog"],
            ["reviews", "star", "navFeed"],
            ["settingsPage", "shield", "settingsPage"],
          ]
        : [
            ["admin", "settings", "admin"],
            ["analytics", "chart", "analytics"],
            ["staff", "building", "navStaff"],
            ["reviews", "star", "navFeed"],
            ["settingsPage", "shield", "settingsPage"],
          ];
  $("#app").innerHTML =
    `<div class="shell"><div class="sidebar-backdrop" data-action="close-menu" aria-hidden="true"></div><aside class="sidebar" aria-label="${t("menu")}"><div class="sidebar-head">${brand()}<button class="icon-btn mobile-close" data-action="close-menu" aria-label="${t("close")}">${icon("close")}</button></div><div class="nav-label">${t("menu")}</div><nav class="nav">${nav.map(([name, i]) => `<a href="#${name}" class="${state.page === name ? "active" : ""}" ${state.page === name ? 'aria-current="page"' : ""}>${icon(i)}${t(name)}${name === "mine" && activeLoanCount ? `<span class="pill">${activeLoanCount}</span>` : name === "reviews" && state.reviews.length ? `<span class="pill">${state.reviews.length}</span>` : ""}</a>`).join("")}</nav><div class="sidebar-bottom"><div class="library-badge">${icon("building")}<span><small>${t("organization")}</small><strong>${escape(state.user.organization)}</strong></span></div><button class="side-help" data-action="access">${icon("eye")}${t("settings")}</button><button class="side-help" data-action="help">${icon("help")}${t("help")}</button></div></aside><div class="content-wrap"><header class="topbar"><div class="topbar-left"><button class="icon-btn mobile-toggle" data-action="menu" aria-label="${t("menu")}" aria-expanded="false">${icon("menu")}</button><a class="mobile-title" href="#${defaultPage}"><img src="./assets/logo.svg" alt="" width="26" height="26"><span><strong>KITAP</strong><small>${t(state.page)}</small></span></a><span class="breadcrumb">${escape(state.user.organization)} <span style="padding:0 10px">/</span> <b>${t(state.page)}</b></span></div><div class="top-actions">${langSwitch()}<button class="icon-btn" data-action="access" aria-label="${t("settings")}">${icon("eye")}</button><button class="icon-btn" data-action="notifications" aria-label="${t("notifications")}${unread ? " (" + unread + ")" : ""}">${icon("bell")}${unread ? '<span class="dot"></span>' : ""}</button><button class="profile" data-action="profile" aria-label="${escape(state.user.name)}"><span class="avatar">${escape(state.user.name[0])}</span><span class="profile-text"><strong>${escape(state.user.name)}</strong><small>${t(state.user.role)}</small></span></button></div></header><main class="main" id="main" tabindex="-1">${{ home, catalog: () => catalog(), favorites: () => catalog(true), mine, reviews: reviewsPage, assistant, collections: () => `<div class="page-intro"><h1>${t("collections")}</h1><p>${t("collectionsTitle")}</p></div>${collectionCards()}<div style="margin-top:30px">${cards(state.books.slice(4, 8))}</div>`, staff, desk: deskView, analytics: analyticsView, settingsPage: settingsView, admin: () => admin() + management() }[state.page]()}<footer class="footer"><span>© ${new Date().getFullYear()} KITAP · ${t("footer")}</span><span>Қазақша · Русский · English · ${t("brand")}</span></footer></main></div><nav class="bottom-nav" aria-label="${t("mobileNav")}" style="grid-template-columns:repeat(${mobileNav.length},minmax(0,1fr))">${mobileNav.map(([name, i, labelKey]) => `<a href="#${name}" class="bottom-nav-item ${state.page === name ? "active" : ""}" ${state.page === name ? 'aria-current="page"' : ""}><span class="bottom-nav-icon">${icon(i)}${name === "mine" && activeLoanCount ? `<span class="bottom-badge">${activeLoanCount}</span>` : ""}</span><span class="bottom-nav-label">${t(labelKey)}</span></a>`).join("")}</nav></div>`;
  document.title = `${t(state.page)} · KITAP`;
}
function renderLogin() {
  document.title = "KITAP — " + t("brand");
  const isReg = state.authTab === "register";
  const orgSelect = `<div class="field"><label for="organization">${t("organization")}</label><select class="form-control" id="organization" name="organizationId">${state.organizations.map((o) => `<option value="${o.id}">${escape(o.name)}</option>`).join("")}</select></div>`;
  $("#app").innerHTML =
    `<main class="auth-page" id="main"><section class="auth-visual">${ornament()}${brand()}<div><div class="eyebrow">${t("heroEyebrow")}</div><h1>${t("loginVisual")}</h1><p>${t("loginVisualSub")}</p>${art()}</div><small>${t("footer")}</small></section><section class="auth-form-wrap"><div class="auth-top"><div class="auth-mobile-brand"><img src="./assets/logo.svg" alt="" width="34" height="34"><span><strong>KITAP</strong><small>${t("brand")}</small></span></div><div class="auth-top-actions">${langSwitch()}<button class="icon-btn" data-action="access" aria-label="${t("settings")}">${icon("eye")}</button></div></div><div class="auth-tabs" role="tablist"><button type="button" role="tab" class="auth-tab ${!isReg ? "active" : ""}" aria-selected="${!isReg}" data-action="auth-tab" data-tab="login">${t("signInTab")}</button><button type="button" role="tab" class="auth-tab ${isReg ? "active" : ""}" aria-selected="${isReg}" data-action="auth-tab" data-tab="register">${t("registerTab")}</button></div><h2>${t(isReg ? "registerTitle" : "loginTitle")}</h2><p>${t(isReg ? "registerSub" : "loginSub")}</p>${isReg ? `<form id="register-form">${orgSelect}${field("name", "name", "text", "", 'required minlength="2" maxlength="160" autocomplete="name"')}${field("email", "email", "email", "", 'required maxlength="180" autocomplete="email"')}${field("password", "password", "password", "", 'required minlength="8" maxlength="256" autocomplete="new-password"')}<p class="muted" style="font-size:.75rem;margin:-8px 0 14px">${t("registerPassHint")}</p><div class="error" id="register-error" role="alert"></div><button class="btn" type="submit">${t("registerBtn")}${icon("arrow")}</button></form>` : `<form id="login-form">${orgSelect}${field("email", "email", "email", "", 'required autocomplete="username" maxlength="180"')}${field("password", "password", "password", "", 'required autocomplete="current-password" maxlength="256"')}<div class="error" id="login-error" role="alert"></div><button class="btn" type="submit">${t("login")}${icon("arrow")}</button><button type="button" class="text-btn" data-action="forgot" style="margin:12px auto">${t("forgot")}</button></form><p class="muted auth-note">${t("staffLoginNote")}</p>`}</section></main>`;
}
function modal(title, html) {
  lastFocus = document.activeElement;
  const d = $("#dialog");
  d.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2><button class="icon-btn" data-action="close" aria-label="${t("close")}">${icon("close")}</button></div><div class="dialog-body">${html}</div>`;
  if (!d.open) d.showModal();
}
$("#dialog").addEventListener("close", () => {
  if (photoUrl) {
    URL.revokeObjectURL(photoUrl);
    photoUrl = null;
  }
  lastFocus?.focus?.();
});
$("#dialog").addEventListener("click", (e) => {
  if (e.target === $("#dialog")) $("#dialog").close();
});
function setMenuOpen(open) {
  const sb = $(".sidebar");
  const bd = $(".sidebar-backdrop");
  const btn = $(".mobile-toggle");
  if (!sb) return;
  sb.classList.toggle("open", open);
  bd?.classList.toggle("open", open);
  btn?.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("menu-open", open);
}
function access() {
  modal(
    t("accessTitle"),
    `<p class="muted" style="font-size:.8rem">${t("accessSub")}</p>${[
      ["contrast", "contrast"],
      ["motion", "motion"],
      ["reading", "readingMode"],
    ]
      .map(
        ([key, label]) =>
          `<label class="setting-row">${t(label)}<input data-setting="${key}" type="checkbox" ${state.settings[key] ? "checked" : ""}></label>`,
      )
      .join(
        "",
      )}<label class="setting-row">${t("textSize")}<select data-setting="size" class="form-control">${[
      [1, "normal"],
      [1.25, "large"],
      [1.5, "extraLarge"],
      [2, "200%"],
    ]
      .map(
        ([n, label]) =>
          `<option value="${n}" ${Number(state.settings.size || 1) === n ? "selected" : ""}>${t(label)}</option>`,
      )
      .join(
        "",
      )}</select></label><div class="detail-actions"><button class="btn" data-action="speak">${t("readAloud")}</button><button class="btn secondary" data-action="stop-speak">${t("stopReading")}</button></div>`,
  );
}
async function detail(id) {
  const b = state.books.find((b) => b.id == id);
  if (!b) return;
  const copies = await api(`/books/${id}/copies`);
  modal(
    t("details"),
    `<div class="detail-layout">${cover(b)}<div><h3>${escape(b.title)}</h3><p>${escape(b.author)}</p><div class="detail-meta"><span class="status completed">${t(b.category)}</span><span class="status completed">${escape(b.language.toUpperCase())}</span><span class="status completed">${b.publishedYear}</span></div><p>${escape(b.description)}</p><p>${b.available}/${b.total} ${t("copyCount")} · ${t("queue")}: ${b.queueCount}</p><div class="detail-actions"><button class="btn" data-action="reserve" data-id="${b.id}">${t(b.available ? "reserve" : "joinQueue")}</button><button class="btn outline" data-action="favorite" data-id="${b.id}" aria-label="${t("favorites")}">${icon("heart")}</button></div></div></div><section class="copy-list"><h3>${t("copies")}</h3>${copies.map((c) => `<div class="copy-row"><span>${escape(c.inventoryNumber)} · ${escape(c.location)}</span><span class="status ${c.state === "available" ? "" : "waiting"}">${t({ held: "ready", loaned: "loaned", available: "available", withdrawn: "unavailable" }[c.state])}</span></div>`).join("")}</section>`,
  );
}
function photo() {
  photoFile = null;
  modal(
    t("photoTitle"),
    `<p class="muted" style="font-size:.85rem;margin-bottom:20px">${t("photoSub")}</p><div class="upload"><div id="photo-preview">${icon("camera")}</div><p>${t("photoHint")}</p><input id="photo-file" type="file" accept="image/jpeg,image/png" aria-label="${t("photo")}"></div><p id="ocr-status" role="status" class="muted" style="font-size:.75rem;margin:12px 0"></p><button class="btn" data-action="recognize">${t("recognize")}</button><div class="field" style="margin-top:20px"><label for="photo-text">${t("photoFallback")}</label><textarea id="photo-text" class="form-control" rows="3" maxlength="3000"></textarea></div><button class="btn secondary" data-action="photo-search">${t("searchCatalog")}</button><div id="photo-results" style="margin-top:20px"></div>`,
  );
}
async function recognize(button) {
  if (!photoFile) {
    toast(t("chooseFile"));
    return;
  }
  button.disabled = true;
  $("#ocr-status").textContent = t("recognizing");
  try {
    if (!window.Tesseract)
      await new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "./vendor/tesseract.min.js";
        s.onload = resolve;
        s.onerror = reject;
        document.head.append(s);
      });
    const worker = await window.Tesseract.createWorker("eng+rus", 1, {
      workerPath: "./vendor/worker.min.js",
      corePath: "./vendor/core",
      langPath: "./vendor/lang",
      logger: (m) => {
        const el = $("#ocr-status");
        if (el)
          el.textContent =
            t("recognizing") + " " + Math.round((m.progress || 0) * 100) + "%";
      },
    });
    try {
      const { data } = await worker.recognize(photoFile);
      if ($("#photo-text")) {
        $("#photo-text").value = data.text;
        $("#ocr-status").textContent = data.text.trim()
          ? t("photoFallback")
          : t("photoError");
      }
    } finally {
      await worker.terminate();
    }
  } catch {
    $("#ocr-status") && ($("#ocr-status").textContent = t("photoError"));
  } finally {
    button.disabled = false;
  }
}
function issue() {
  const s = state.staff;
  modal(
    t("issueTitle"),
    `<form id="issue-form"><div class="field"><label for="userId">${t("chooseReader")}</label><select id="userId" name="userId" class="form-control" required>${s.readers
      .filter((r) => r.active)
      .map(
        (r) =>
          `<option value="${r.id}">${escape(r.name)} · ${escape(r.email)}</option>`,
      )
      .join(
        "",
      )}</select></div><div class="field"><label for="copyId">${t("chooseCopy")}</label><select id="copyId" name="copyId" class="form-control" required>${s.copies
      .filter((c) => ["available", "held"].includes(c.state))
      .map(
        (c) =>
          `<option value="${c.id}">${escape(c.inventoryNumber)} · ${escape(c.title)} · ${t(c.state === "held" ? "ready" : "available")}</option>`,
      )
      .join(
        "",
      )}</select></div><button class="btn">${t("confirmIssue")}</button></form>`,
  );
}
function addBook() {
  modal(
    t("addBook"),
    `<form id="book-form">${field("title", "bookTitle", "text", "", 'required maxlength="200"')}${field("author", "author", "text", "", 'required maxlength="180"')}<div class="two-col"><div class="field"><label for="category">${t("category")}</label><select id="category" name="category" class="form-control">${["literature", "technology", "history", "science", "design", "psychology", "philosophy"].map((k) => `<option value="${k}">${t(k)}</option>`).join("")}</select></div><div class="field"><label for="language">${t("language")}</label><select id="language" name="language" class="form-control"><option value="kk">Қазақша</option><option value="ru">Русский</option><option value="en">English</option></select></div>${field("publishedYear", "publishedYear", "number", 2026, 'min="1000" max="2100" required')}${field("copies", "numberCopies", "number", 1, 'min="1" max="30" required')}</div>${field("location", "location", "text", "Оқу залы / Читальный зал", 'required maxlength="180"')}<div class="field"><label for="description">${t("description")}</label><textarea class="form-control" id="description" name="description" maxlength="3000" rows="3"></textarea></div><button class="btn">${t("save")}</button></form>`,
  );
}
async function ask(text) {
  if (!text.trim()) return;
  state.chat.push({ role: "user", text });
  const books = recommend(state.books, text);
  state.chat.push({
    role: "assistant",
    text: t(books.length ? "assistantResult" : "assistantEmpty"),
    books,
  });
  render();
  $("#chat-form input")?.focus();
}
async function login(role) {
  const organizationId = Number($("#organization")?.value || 1);
  await api("/auth/demo", { role, organizationId });
  state.user = await api("/me");
  await refresh();
  state.page =
    role === "reader" ? "home" : role === "admin" ? "admin" : "staff";
  location.hash = state.page;
  render();
}
document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  try {
    switch (action) {
      case "language": {
        const order = ["kk", "ru", "en"];
        state.lang = order[(order.indexOf(state.lang) + 1) % 3];
        localStorage.setItem("kitap.lang", state.lang);
        $("#dialog").close();
        render();
        break;
      }
      case "set-lang":
        if (["kk", "ru", "en"].includes(button.dataset.lang)) {
          state.lang = button.dataset.lang;
          localStorage.setItem("kitap.lang", state.lang);
          $("#dialog").close();
          render();
        }
        break;
      case "auth-tab":
        state.authTab = button.dataset.tab === "register" ? "register" : "login";
        render();
        break;
      case "menu":
        setMenuOpen(!$(".sidebar")?.classList.contains("open"));
        break;
      case "close-menu":
        setMenuOpen(false);
        break;
      case "access":
        access();
        break;
      case "close":
        $("#dialog").close();
        break;
      case "help":
        modal(t("helpTitle"), `<p>${t("helpText")}</p>`);
        break;
      case "forgot":
        modal(t("forgot"), `<p>${t("forgotHelp")}</p>`);
        break;
      case "demo-login":
        button.disabled = true;
        await login(button.dataset.role);
        break;
      case "profile":
        modal(
          escape(state.user.name),
          `<p class="muted">${escape(state.user.email)} · ${t(state.user.role)}</p><div class="detail-actions"><button class="btn secondary" data-action="logout">${icon("logout")}${t("logout")}</button></div>`,
        );
        break;
      case "logout":
        await api("/auth/logout", {});
        state.user = null;
        state.chat = [];
        state.filter = {
          query: "",
          category: "",
          language: "",
          available: false,
        };
        $("#dialog").close();
        render();
        break;
      case "favorite": {
        const b = state.books.find((b) => b.id == button.dataset.id);
        await api(`/books/${b.id}/favorite`, { enabled: !b.favorite });
        b.favorite = !b.favorite;
        render();
        toast(t("saved"));
        break;
      }
      case "detail":
        await detail(button.dataset.id);
        break;
      case "reserve":
        button.disabled = true;
        await api("/reservations", { bookId: Number(button.dataset.id) });
        await refresh();
        $("#dialog").close();
        render();
        toast(t("reserved"));
        break;
      case "cancel":
        modal(
          t("cancel"),
          `<p>${t("cancelConfirm")}</p><div class="detail-actions"><button class="btn danger" data-action="cancel-confirm" data-id="${button.dataset.id}">${t("cancel")}</button><button class="btn outline" data-action="close">${t("back")}</button></div>`,
        );
        break;
      case "cancel-confirm":
        button.disabled = true;
        await api(`/reservations/${button.dataset.id}/cancel`, {});
        await refresh();
        $("#dialog").close();
        render();
        toast(t("cancelSuccess"));
        break;
      case "tab":
        state.tab = button.dataset.tab;
        render();
        break;
      case "filter":
        state.filter.category = button.dataset.category;
        render();
        break;
      case "collection":
        state.filter = {
          query: "",
          category: button.dataset.category,
          language: "",
          available: false,
        };
        state.page = "catalog";
        location.hash = "catalog";
        render();
        break;
      case "reset-filter":
        state.filter = {
          query: "",
          category: "",
          language: "",
          available: false,
        };
        render();
        break;
      case "month-prev":
        state.month = new Date(
          state.month.getFullYear(),
          state.month.getMonth() - 1,
          1,
        );
        render();
        break;
      case "month-next":
        state.month = new Date(
          state.month.getFullYear(),
          state.month.getMonth() + 1,
          1,
        );
        render();
        break;
      case "day": {
        state.selected = new Date(
          state.month.getFullYear(),
          state.month.getMonth(),
          Number(button.dataset.day),
        );
        render();
        const same = (d) =>
          new Date(d).toDateString() === state.selected.toDateString();
        const rows = [
          ...state.activity.loans
            .filter((l) => !l.returnedAt && same(l.dueAt))
            .map((l) => `<p>${t("returnUntil")}: ${escape(l.title)}</p>`),
          ...state.activity.reservations
            .filter((r) => r.state === "ready" && same(r.expiresAt))
            .map((r) => `<p>${t("takeUntil")}: ${escape(r.title)}</p>`),
        ];
        modal(
          date(state.selected, {
            day: "numeric",
            month: "long",
            year: "numeric",
          }),
          rows.join("") || `<p>${t("noEvents")}</p>`,
        );
        break;
      }
      case "notifications":
        modal(
          t("notifications"),
          `${state.activity.notifications.map((n) => `<div class="loan-mini"><span class="icon-box">${icon("bell")}</span><span><strong>${t("readyNotice")}</strong><small>${escape(n.title)} · ${date(n.createdAt)}</small></span></div>`).join("") || `<p>${t("noNotifications")}</p>`}<div class="detail-actions"><button class="btn secondary" data-action="read-notifications">${t("markRead")}</button></div>`,
        );
        break;
      case "read-notifications":
        await api("/notifications/read", {});
        await refresh();
        $("#dialog").close();
        render();
        break;
      case "prompt":
        await ask(t(button.dataset.prompt));
        break;
      case "photo":
        photo();
        break;
      case "recognize":
        await recognize(button);
        break;
      case "photo-search": {
        const results = matchCover(state.books, $("#photo-text").value);
        $("#photo-results").innerHTML = results.length
          ? cards(results)
          : `<p class="notice">${t("noResultsSub")}</p>`;
        break;
      }
      case "speak":
        if (!("speechSynthesis" in window)) {
          toast(t("speechUnavailable"));
          break;
        }
        speechSynthesis.cancel();
        {
          const u = new SpeechSynthesisUtterance($("#main").innerText);
          u.lang = locale();
          speechSynthesis.speak(u);
        }
        break;
      case "stop-speak":
        window.speechSynthesis?.cancel();
        break;
      case "edit-user":
        editUser(Number(button.dataset.id));
        break;
      case "edit-book":
        editBook(Number(button.dataset.id));
        break;
      case "archive-book":
        await api("/books/" + button.dataset.id + "/archive", {});
        await refresh();
        $("#dialog").close();
        render();
        toast(t("saved"));
        break;
      case "issue":
        issue();
        break;
      case "add-book":
        addBook();
        break;
      case "return":
        modal(
          t("returnBook"),
          `<p>${t("returnConfirm")}</p><div class="detail-actions"><button class="btn" data-action="return-confirm" data-id="${button.dataset.id}">${t("returnBook")}</button><button class="btn outline" data-action="close">${t("back")}</button></div>`,
        );
        break;
      case "return-confirm":
        button.disabled = true;
        await api(`/loans/${button.dataset.id}/return`, {});
        await refresh();
        $("#dialog").close();
        render();
        toast(t("returnedSuccess"));
        break;
      case "print-report":
        buildReportDoc(button.dataset.doc);
        break;
      case "print-loan":
        buildLoanReceipt(button.dataset.id);
        break;
      case "exec-print": {
        const prev = $(".print-preview");
        if (prev) ensurePrintSheet().innerHTML = prev.innerHTML;
        window.print();
        break;
      }
      case "write-book-review":
        state.reviewBookId = button.dataset.id;
        $("#dialog").close();
        state.page = "reviews";
        location.hash = "reviews";
        render();
        break;
      case "like-post": {
        const updated = await api(`/reviews/${button.dataset.id}/like`, {});
        const idx = state.reviews.findIndex(
          (r) => String(r.id) === String(updated.id),
        );
        if (idx >= 0) state.reviews[idx] = updated;
        render();
        break;
      }
      case "issue-reserved":
        button.disabled = true;
        await api("/loans", {
          copyId: Number(button.dataset.copyId),
          userId: Number(button.dataset.userId),
        });
        await refresh();
        render();
        toast(t("issued"));
        break;
    }
  } catch (error) {
    toast(error.message);
    button.disabled = false;
  }
});
document.addEventListener("submit", async (event) => {
  const form = event.target;
  if (!form.id) return;
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const submit = form.querySelector(
    '[type="submit"],button:not([type="button"])',
  );
  try {
    if (submit) submit.disabled = true;
    switch (form.id) {
      case "login-form":
        await api("/auth/login", {
          ...data,
          organizationId: Number(data.organizationId),
        });
        state.user = await api("/me");
        await refresh();
        state.page =
          state.user.role === "reader"
            ? "home"
            : state.user.role === "admin"
              ? "admin"
              : "staff";
        location.hash = state.page;
        render();
        break;
      case "register-form":
        await api("/auth/register", {
          ...data,
          organizationId: Number(data.organizationId),
        });
        state.user = await api("/me");
        await refresh();
        state.page = "home";
        location.hash = "home";
        render();
        toast(t("registerSuccess"));
        break;
      case "search-form":
        state.filter.query = data.query;
        state.page = "catalog";
        location.hash = "catalog";
        render();
        break;
      case "chat-form":
        await ask(data.message);
        break;
      case "issue-form":
        await api("/loans", {
          copyId: Number(data.copyId),
          userId: Number(data.userId),
        });
        await refresh();
        $("#dialog").close();
        render();
        toast(t("issued"));
        break;
      case "book-form":
        await api("/books", {
          ...data,
          publishedYear: Number(data.publishedYear),
          copies: Number(data.copies),
          cover: ["lavender", "rose", "green", "blue", "amber", "ink"][
            state.books.length % 6
          ],
          isbn: null,
        });
        await refresh();
        $("#dialog").close();
        render();
        toast(t("bookSaved"));
        break;
      case "settings-form":
        await api("/admin/settings", {
          loanDays: Number(data.loanDays),
          holdHours: Number(data.holdHours),
        });
        state.user = await api("/me");
        render();
        toast(t("saved"));
        break;
      case "user-form":
        await api("/admin/users", data);
        await refresh();
        form.reset();
        toast(t("accountCreated"));
        break;
      case "edit-user-form":
        await api("/admin/users/" + form.dataset.id, {
          role: data.role,
          active: data.active === "on",
          password: data.password || null,
        });
        await refresh();
        $("#dialog").close();
        render();
        toast(t("saved"));
        break;
      case "review-form":
        await api("/reviews", {
          authorName: data.authorName,
          bookId: data.bookId ? Number(data.bookId) : null,
          rating: Number(data.rating),
          postType: data.postType || "review",
          comment: data.comment,
        });
        state.reviewBookId = "";
        await refresh();
        render();
        toast(t("reviewSaved"));
        break;
      case "password-form":
        if (data.newPassword !== data.confirmPassword) {
          $("#password-error").textContent = t("passwordMismatch");
          break;
        }
        $("#password-error").textContent = "";
        await api("/me/password", {
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        });
        form.reset();
        toast(t("passwordChanged"));
        break;
      case "email-form":
        $("#email-error").textContent = "";
        state.user = await api("/me/email", {
          email: data.email,
          currentPassword: data.currentPassword,
        });
        await refresh();
        render();
        toast(t("emailChanged"));
        break;
      case "edit-book-form": {
        const b = state.books.find((b) => b.id == form.dataset.id);
        await api("/books/" + b.id + "/edit", {
          ...b,
          ...data,
          publishedYear: Number(data.publishedYear),
          copies: 1,
          location: "",
        });
        await refresh();
        $("#dialog").close();
        render();
        toast(t("saved"));
        break;
      }
    }
  } catch (error) {
    if (form.id === "login-form") $("#login-error").textContent = error.message;
    else if (form.id === "register-form")
      $("#register-error").textContent = error.message;
    else if (form.id === "password-form")
      $("#password-error").textContent = error.message;
    else if (form.id === "email-form")
      $("#email-error").textContent = error.message;
    else toast(error.message);
  } finally {
    if (submit) submit.disabled = false;
  }
});
document.addEventListener("change", (event) => {
  const el = event.target;
  if (el.dataset.setting) {
    state.settings[el.dataset.setting] =
      el.type === "checkbox" ? el.checked : Number(el.value);
    applySettings();
  }
  if (el.id === "filter-language") {
    state.filter.language = el.value;
    render();
  }
  if (el.id === "filter-available") {
    state.filter.available = el.checked;
    render();
  }
  if (el.id === "photo-file") {
    const f = el.files[0];
    if (!f) return;
    if (
      !["image/jpeg", "image/png"].includes(f.type) ||
      f.size > 8 * 1024 * 1024
    ) {
      toast(t("photoTooLarge"));
      el.value = "";
      return;
    }
    photoFile = f;
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = URL.createObjectURL(f);
    $("#photo-preview").innerHTML =
      `<img src="${photoUrl}" alt="${t("photo")}">`;
  }
});
document.addEventListener("input", (event) => {
  if (
    event.target.id === "search" &&
    ["catalog", "favorites"].includes(state.page)
  ) {
    state.filter.query = event.target.value;
    const results = searchBooks(state.books, {
      ...state.filter,
      favorites: state.page === "favorites",
    });
    $("#catalog-results").innerHTML = results.length
      ? cards(results, "catalog-grid")
      : empty("noResults", "noResultsSub");
    $("#result-count").textContent = `${results.length} ${t("found")}`;
  }
});
window.addEventListener("hashchange", () => {
  setMenuOpen(false);
  state.page = location.hash.slice(1) || "home";
  render();
  $("#main")?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $(".sidebar")?.classList.contains("open")) {
    setMenuOpen(false);
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (!$("#search")) {
      state.page = "catalog";
      location.hash = "catalog";
      render();
    }
    $("#search")?.focus();
  }
});
async function start() {
  applySettings();
  try {
    const runtime = await fetch("./runtime-config.json").then((r) => r.json());
    if (runtime.mode === "preview") {
      const { PreviewApi } = await import("./preview-api.js");
      state.preview = await PreviewApi.create();
    }
    state.config = await api("/config");
    state.organizations = await api("/organizations");
    try {
      state.user = await api("/me");
    } catch {
      state.user = null;
    }
    if (state.user) await refresh();
    state.page = location.hash.slice(1) || "home";
    render();
  } catch (error) {
    $("#app").innerHTML =
      `<main class="initial" id="main"><img src="./assets/logo.svg" alt="" width="56"><h1>KITAP</h1><p>${escape(t("networkError"))}</p><button class="btn" id="retry-start">${t("back")}</button></main>`;
    $("#retry-start").onclick = start;
  }
}
function management() {
  return `<section style="margin-top:25px"><h2 style="margin-bottom:15px">${t("readerName")}</h2><div class="table-wrap" tabindex="0" role="region" aria-label="${t("readerName")}"><table><thead><tr><th scope="col">${t("name")}</th><th scope="col">${t("email")}</th><th scope="col">${t("role")}</th><th scope="col">${t("actions")}</th></tr></thead><tbody>${state.staff.readers.map((u) => `<tr><td data-label="${escape(t("name"))}"><strong>${escape(u.name)}</strong></td><td data-label="${escape(t("email"))}">${escape(u.email)}</td><td data-label="${escape(t("role"))}">${t(u.role)}${u.active ? "" : " · " + t("unavailable")}</td><td data-label="${escape(t("actions"))}">${u.id === state.user.id ? "—" : `<button class="btn outline small" data-action="edit-user" data-id="${u.id}">${t("edit")}</button>`}</td></tr>`).join("")}</tbody></table></div><h2 style="margin:25px 0 15px">${t("catalog")}</h2><div class="table-wrap" tabindex="0" role="region" aria-label="${t("catalog")}"><table><thead><tr><th scope="col">${t("book")}</th><th scope="col">${t("author")}</th><th scope="col">${t("actions")}</th></tr></thead><tbody>${state.books.map((b) => `<tr><td data-label="${escape(t("book"))}"><strong>${escape(b.title)}</strong></td><td data-label="${escape(t("author"))}">${escape(b.author)}</td><td data-label="${escape(t("actions"))}"><button class="btn outline small" data-action="edit-book" data-id="${b.id}">${t("edit")}</button></td></tr>`).join("")}</tbody></table></div></section>`;
}
function editUser(id) {
  const u = state.staff.readers.find((u) => u.id === id);
  modal(
    t("edit") + " · " + escape(u.name),
    `<form id="edit-user-form" data-id="${id}"><div class="field"><label for="role">${t("role")}</label><select class="form-control" id="role" name="role">${["reader", "librarian", "admin"].map((r) => `<option ${u.role === r ? "selected" : ""} value="${r}">${t(r)}</option>`).join("")}</select></div><label class="setting-row">${t("accountActive")}<input type="checkbox" name="active" ${u.active ? "checked" : ""}></label>${field("password", "resetPassword", "password", "", 'minlength="12" maxlength="256" autocomplete="new-password"')}<p class="notice">${t("resetPasswordHint")}</p><button class="btn">${t("save")}</button></form>`,
  );
}
function editBook(id) {
  const b = state.books.find((b) => b.id === id);
  modal(
    t("edit") + " · " + escape(b.title),
    `<form id="edit-book-form" data-id="${id}">${field("title", "bookTitle", "text", b.title, 'required maxlength="200"')}${field("author", "author", "text", b.author, 'required maxlength="180"')}${field("publishedYear", "publishedYear", "number", b.publishedYear, 'min="1000" max="2100" required')}<div class="field"><label for="description">${t("description")}</label><textarea class="form-control" id="description" name="description" maxlength="3000">${escape(b.description)}</textarea></div><div class="detail-actions"><button class="btn">${t("save")}</button><button type="button" class="btn danger" data-action="archive-book" data-id="${id}">${t("archive")}</button></div><p class="muted" style="font-size:.75rem;margin-top:12px">${t("archiveHint")}</p></form>`,
  );
}
document.querySelector(".skip").addEventListener("click", (e) => {
  e.preventDefault();
  $("#main")?.focus();
});
start();
