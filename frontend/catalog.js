export function normalize(value) {
  return String(value || "")
    .toLocaleLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const topics = {
  technology: [
    "python",
    "программ",
    "бағдарлам",
    "алгоритм",
    "код",
    "computer",
    "технолог",
    "информат",
  ],
  literature: [
    "әдеби",
    "литератур",
    "роман",
    "қазақ",
    "казах",
    "поэз",
    "әңгім",
  ],
  psychology: ["психолог", "мышлен", "ойлау", "адам", "человек", "decision"],
  philosophy: ["философ", "өмір", "смысл"],
  design: ["дизайн", "design", "интерфейс", "ux", "ui"],
  history: ["истори", "тарих", "қазақ ханды", "казахстан"],
  science: ["наук", "ғылым", "физик", "космос", "ғарыш", "вселен"],
};
export function recommend(books, query) {
  const words = normalize(query)
    .split(" ")
    .filter((w) => w.length > 2);
  if (!words.length) return [];
  return books
    .map((b) => {
      const text = normalize(
        [b.title, b.author, b.description, b.category].join(" "),
      );
      let score = words.reduce((s, w) => s + (text.includes(w) ? 2 : 0), 0);
      if (topics[b.category]?.some((w) => normalize(query).includes(w)))
        score += 8;
      return { b, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.b);
}
export function searchBooks(
  books,
  {
    query = "",
    category = "",
    language = "",
    available = false,
    favorites = false,
  } = {},
) {
  const words = normalize(query).split(" ").filter(Boolean);
  return books.filter(
    (b) =>
      (!category || b.category === category) &&
      (!language || b.language === language) &&
      (!available || b.available > 0) &&
      (!favorites || b.favorite) &&
      words.every((w) =>
        normalize(
          [b.title, b.author, b.isbn, b.description].join(" "),
        ).includes(w),
      ),
  );
}
export function matchCover(books, text) {
  const words = normalize(text)
    .split(" ")
    .filter((w) => w.length >= 3);
  return books
    .map((b) => ({
      b,
      score: words.reduce(
        (n, w) =>
          n +
          (normalize(b.title).includes(w)
            ? 3
            : normalize(b.author).includes(w)
              ? 1
              : 0),
        0,
      ),
    }))
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.b);
}
