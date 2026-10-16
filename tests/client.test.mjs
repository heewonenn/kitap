import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { searchBooks, recommend, matchCover } from "../frontend/catalog.js";
import { texts } from "../frontend/i18n.js";
const books = JSON.parse(
  fs.readFileSync(new URL("../frontend/books.json", import.meta.url)),
).map((b, i) => ({ ...b, id: i, available: i % 2, favorite: i === 1 }));
test("Kazakh Unicode and case-insensitive search", () =>
  assert.equal(searchBooks(books, { query: "ӘУЕЗОВ" })[0].title, "Абай жолы"));
test("Combined filters do not leak unavailable or other-language books", () =>
  assert.ok(
    searchBooks(books, { language: "kk", available: true }).every(
      (b) => b.language === "kk" && b.available > 0,
    ),
  ));
test("Favorites select only saved books", () =>
  assert.equal(searchBooks(books, { favorites: true }).length, 1));
test("Topic recommendation uses real catalog IDs", () => {
  const r = recommend(books, "Хочу научиться программировать");
  assert.ok(r.length > 0);
  assert.ok(r.every((b) => books.some((x) => x.id === b.id)));
  assert.equal(r[0].category, "technology");
});
test("Cover text with noise matches a known title", () =>
  assert.equal(
    matchCover(books, "1990 МҰХТАР ӘУЕЗОВ АБАЙ ЖОЛЫ KITAP")[0].title,
    "Абай жолы",
  ));
test("Unknown topic does not hallucinate books", () =>
  assert.deepEqual(recommend(books, "xyzunknown"), []));
test("Russian and Kazakh UI dictionaries have identical keys", () =>
  assert.deepEqual(Object.keys(texts.kk).sort(), Object.keys(texts.ru).sort()));
