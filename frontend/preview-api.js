// Explicit browser-only showcase. Never used when runtime-config.mode is "server".
export class PreviewApi {
  static async create() {
    const seed = await fetch("/books.json").then((r) => r.json());
    return new PreviewApi(seed);
  }
  constructor(seed) {
    this.seed = seed;
    this.db = JSON.parse(
      localStorage.getItem("kitap.preview.v1") || "null",
    ) || { orgs: {}, user: null };
  }
  save() {
    localStorage.setItem("kitap.preview.v1", JSON.stringify(this.db));
  }
  init(org) {
    if (this.db.orgs[org]) return;
    const books = this.seed.map((b, i) => ({
      ...b,
      id: i + 1,
      organizationId: org,
      archived: false,
    }));
    const copies = [];
    for (const b of books)
      for (let i = 0; i < b.copies; i++)
        copies.push({
          id: copies.length + 1,
          bookId: b.id,
          inventoryNumber: `K-${String(b.id).padStart(4, "0")}-${i + 1}`,
          location: "Оқу залы / Читальный зал · A1",
          state: "available",
        });
    this.db.orgs[org] = {
      books,
      copies,
      loans: [],
      reservations: [],
      notifications: [],
      favorites: [],
      reviews: [
        {
          id: 1,
          userId: 1,
          authorName: "Айдана Нұрланқызы (3-курс, АЖ)",
          role: "reader",
          bookId: 1,
          bookTitle: "Абай жолы",
          rating: 5,
          comment:
            "Сайт өте ыңғайлы! Телефоннан кіріп «Абай жолы» кітабын 1 минутта брондап алдым, кітапханада кезекте тұрмадым.",
          createdAt: "2026-10-18T09:15:00.000Z",
        },
        {
          id: 2,
          userId: 1,
          authorName: "Данияр Қасымов (2-курс, ВТиПО)",
          role: "reader",
          bookId: 5,
          bookTitle: "Clean Code",
          rating: 5,
          comment:
            "Очень удобно искать учебники по программированию и сразу видеть, сколько экземпляров свободно в читальном зале. Печать квитанции и календарь возврата супер!",
          createdAt: "2026-10-22T14:40:00.000Z",
        },
        {
          id: 3,
          userId: 1,
          authorName: "Мәдина Ерболқызы (Магистратура)",
          role: "reader",
          bookId: 2,
          bookTitle: "Қара сөздер",
          rating: 5,
          comment:
            "Қазақша және орысша тіл ауыстыруы өте таза істейді. Мобильді нұсқасы кәдімгі қосымша сияқты ашылады.",
          createdAt: "2026-10-27T11:05:00.000Z",
        },
        {
          id: 4,
          userId: 1,
          authorName: "Әлібек Серіков (1-курс, ФИТ)",
          role: "reader",
          bookId: null,
          bookTitle: "",
          rating: 4,
          comment:
            "Поиск по каталогу быстрый, сразу показывает статус книги и срок возврата. Хотелось бы ещё больше новых учебников по AI и Python.",
          createdAt: "2026-11-01T16:20:00.000Z",
        },
        {
          id: 5,
          userId: 2,
          authorName: "Аружан Төлегенова (Кітапханашы)",
          role: "librarian",
          bookId: null,
          bookTitle: "",
          rating: 5,
          comment:
            "Кітап беру, қайтару және есептерді басып шығару жұмысымызды әлдеқайда жеңілдетті.",
          createdAt: "2026-11-04T08:50:00.000Z",
        },
      ],
      readers: ["reader", "librarian", "admin"].map((role, i) => ({
        id: i + 1,
        name: ["Айдана", "Аружан", "KITAP Admin"][i],
        email: `${role}@demo.kitap`,
        role,
        active: true,
      })),
      loanDays: 14,
      holdHours: 48,
    };
  }
  allocate(d, book) {
    const now = Date.now();
    for (const r of d.reservations.filter(
      (r) =>
        r.bookId === book &&
        r.state === "ready" &&
        new Date(r.expiresAt) <= now,
    )) {
      r.state = "expired";
      r.active = false;
      d.copies.find((c) => c.id === r.copyId).state = "available";
    }
    for (const r of d.reservations
      .filter((r) => r.bookId === book && r.state === "waiting")
      .sort((a, b) => a.id - b.id)) {
      const c = d.copies.find(
        (c) => c.bookId === book && c.state === "available",
      );
      if (!c) break;
      c.state = "held";
      Object.assign(r, {
        state: "ready",
        copyId: c.id,
        readyAt: new Date().toISOString(),
        expiresAt: new Date(now + d.holdHours * 3600000).toISOString(),
      });
      d.notifications.push({
        id: d.notifications.length + 1,
        userId: r.userId,
        bookId: book,
        title: d.books.find((b) => b.id === book).title,
        createdAt: new Date().toISOString(),
        seen: false,
      });
    }
  }
  async request(path, body) {
    if (path === "/config")
      return {
        demo: true,
        version: "0.1.0",
        assistant: "catalog",
        photoRecognition: true,
      };
    if (path === "/organizations")
      return [
        { id: 1, name: "KITAP University" },
        { id: 2, name: "Демо мектеп / Демо школа" },
      ];
    if (path === "/auth/logout") {
      this.db.user = null;
      this.save();
      return {};
    }
    if (path === "/auth/login")
      throw Error("Демонстрация: выберите роль ниже / Демо рөлді таңдаңыз");
    if (path === "/auth/demo") {
      this.init(body.organizationId);
      this.db.user = { role: body.role, org: body.organizationId };
      this.save();
      return {};
    }
    if (!this.db.user) throw Error("UNAUTHORIZED");
    const { org, role } = this.db.user;
    const d = this.db.orgs[org],
      u = d.readers.find((u) => u.role === role);
    for (const b of d.books) this.allocate(d, b.id);
    const user = {
      ...u,
      organizationId: org,
      organization: org === 1 ? "KITAP University" : "Демо мектеп / Демо школа",
      loanDays: d.loanDays,
      holdHours: d.holdHours,
    };
    const books = () =>
      d.books.map((b) => ({
        ...b,
        available: d.copies.filter(
          (c) => c.bookId === b.id && c.state === "available",
        ).length,
        total: d.copies.filter((c) => c.bookId === b.id).length,
        queueCount: d.reservations.filter(
          (r) => r.bookId === b.id && r.state === "waiting",
        ).length,
        favorite: d.favorites.includes(`${u.id}:${b.id}`),
      }));
    const loan = (l) => ({
      ...l,
      ...{
        title: d.books.find(
          (b) => b.id === d.copies.find((c) => c.id === l.copyId).bookId,
        ).title,
        author: d.books.find(
          (b) => b.id === d.copies.find((c) => c.id === l.copyId).bookId,
        ).author,
        bookId: d.copies.find((c) => c.id === l.copyId).bookId,
        inventoryNumber: d.copies.find((c) => c.id === l.copyId)
          .inventoryNumber,
        reader: d.readers.find((r) => r.id === l.userId).name,
      },
    });
    const reservation = (r) => ({
      ...r,
      title: d.books.find((b) => b.id === r.bookId).title,
      author: d.books.find((b) => b.id === r.bookId).author,
      reader: d.readers.find((u) => u.id === r.userId).name,
      location: r.copyId
        ? d.copies.find((c) => c.id === r.copyId).location
        : "",
      queuePosition: d.reservations.filter(
        (q) => q.bookId === r.bookId && q.state === "waiting" && q.id <= r.id,
      ).length,
    });
    let result = { success: true };
    const id = Number(path.split("/")[2]);
    if (path === "/me") return user;
    if (path === "/books" && !body) return books().filter((b) => !b.archived);
    if (path.match(/^\/books\/\d+\/edit$/)) {
      if (role === "reader") throw Error("FORBIDDEN");
      Object.assign(
        d.books.find((b) => b.id === id),
        body,
      );
      this.save();
      return result;
    }
    if (path.match(/^\/books\/\d+\/archive$/)) {
      if (role === "reader") throw Error("FORBIDDEN");
      if (
        d.reservations.some((r) => r.bookId === id && r.active) ||
        d.loans.some(
          (l) =>
            !l.returnedAt &&
            d.copies.find((c) => c.id === l.copyId).bookId === id,
        )
      )
        throw Error(
          "Есть активная выдача или бронь / Белсенді беру немесе бронь бар",
        );
      d.books.find((b) => b.id === id).archived = true;
      this.save();
      return result;
    }
    if (path.match(/^\/admin\/users\/\d+$/)) {
      if (role !== "admin") throw Error("FORBIDDEN");
      const target = d.readers.find((r) => r.id === Number(path.split("/")[3]));
      if (target) {
        target.role = body.role;
        target.active = body.active;
      }
      this.save();
      return result;
    }
    if (path.match(/^\/books\/\d+\/copies$/))
      return d.copies.filter((c) => c.bookId === id);
    if (path.match(/^\/books\/\d+\/favorite$/)) {
      const key = `${u.id}:${id}`;
      d.favorites = d.favorites.filter((k) => k !== key);
      if (body.enabled) d.favorites.push(key);
    } else if (path === "/me/activity")
      return {
        loans: d.loans.filter((l) => l.userId === u.id).map(loan),
        reservations: d.reservations
          .filter((r) => r.userId === u.id)
          .map(reservation),
        notifications: d.notifications.filter((n) => n.userId === u.id),
      };
    else if (path === "/notifications/read")
      d.notifications
        .filter((n) => n.userId === u.id)
        .forEach((n) => (n.seen = true));
    else if (path === "/reservations") {
      if (
        d.reservations.some(
          (r) => r.bookId === body.bookId && r.userId === u.id && r.active,
        )
      )
        throw Error("Уже в очереди / Кезекте тұрсыз");
      if (
        d.loans.some(
          (l) =>
            l.userId === u.id &&
            !l.returnedAt &&
            d.copies.find((c) => c.id === l.copyId).bookId === body.bookId,
        )
      )
        throw Error("Книга уже на руках / Кітап қолыңызда");
      const r = {
        id: d.reservations.length + 1,
        bookId: body.bookId,
        userId: u.id,
        state: "waiting",
        active: true,
        requestedAt: new Date().toISOString(),
      };
      d.reservations.push(r);
      this.allocate(d, r.bookId);
      result = { id: r.id };
    } else if (path.match(/^\/reservations\/\d+\/cancel$/)) {
      const r = d.reservations.find((r) => r.id === id && r.userId === u.id);
      if (!r) throw Error("NOT_FOUND");
      if (r.state === "ready")
        d.copies.find((c) => c.id === r.copyId).state = "available";
      r.state = "cancelled";
      r.active = false;
      this.allocate(d, r.bookId);
    } else if (path === "/staff") {
      if (role === "reader") throw Error("FORBIDDEN");
      return {
        readers: d.readers,
        copies: d.copies.map((c) => ({
          ...c,
          title: d.books.find((b) => b.id === c.bookId).title,
        })),
        loans: d.loans.filter((l) => !l.returnedAt).map(loan),
        reservations: d.reservations.filter((r) => r.active).map(reservation),
      };
    } else if (path === "/loans") {
      if (role === "reader") throw Error("FORBIDDEN");
      const c = d.copies.find((c) => c.id === body.copyId),
        r = d.reservations.find(
          (r) => r.copyId === c.id && r.state === "ready",
        );
      if (
        c.state === "loaned" ||
        (c.state === "held" && r?.userId !== body.userId)
      )
        throw Error("Экземпляр недоступен / Дана қолжетімсіз");
      c.state = "loaned";
      if (r) {
        r.state = "completed";
        r.active = false;
      }
      d.loans.push({
        id: d.loans.length + 1,
        copyId: c.id,
        userId: body.userId,
        issuedAt: new Date().toISOString(),
        dueAt: new Date(Date.now() + d.loanDays * 86400000).toISOString(),
        returnedAt: null,
      });
    } else if (path.match(/^\/loans\/\d+\/return$/)) {
      if (role === "reader") throw Error("FORBIDDEN");
      const l = d.loans.find((l) => l.id === id);
      if (!l.returnedAt) {
        l.returnedAt = new Date().toISOString();
        const c = d.copies.find((c) => c.id === l.copyId);
        c.state = "available";
        this.allocate(d, c.bookId);
      }
    } else if (path === "/books" && body) {
      if (role === "reader") throw Error("FORBIDDEN");
      const b = { ...body, id: d.books.length + 1 };
      d.books.push(b);
      for (let i = 0; i < b.copies; i++)
        d.copies.push({
          id: d.copies.length + 1,
          bookId: b.id,
          inventoryNumber: `K-${b.id}-${i + 1}`,
          location: body.location,
          state: "available",
        });
      result = { id: b.id };
    } else if (path === "/admin/settings") {
      if (role !== "admin") throw Error("FORBIDDEN");
      Object.assign(d, body);
    } else if (path === "/reviews") {
      d.reviews = Array.isArray(d.reviews) ? d.reviews : [];
      if (body === undefined) {
        result = [...d.reviews].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        );
      } else {
        const rating = Number(body.rating);
        const comment = String(body.comment ?? "").trim();
        const authorName = (
          String(body.authorName ?? "").trim() || u.name
        ).slice(0, 80);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5)
          throw Error("INVALID_INPUT");
        if (comment.length < 5 || comment.length > 600)
          throw Error("INVALID_INPUT");
        const bookId = body.bookId ? Number(body.bookId) : null;
        const book = bookId
          ? d.books.find((b) => b.id === bookId && !b.archived)
          : null;
        result = {
          id: Math.max(0, ...d.reviews.map((r) => r.id)) + 1,
          userId: u.id,
          authorName,
          role: u.role,
          bookId: book?.id ?? null,
          bookTitle: book?.title ?? "",
          rating,
          comment,
          createdAt: new Date().toISOString(),
        };
        d.reviews.push(result);
      }
    } else if (path === "/admin/users") {
      if (role !== "admin") throw Error("FORBIDDEN");
      d.readers.push({
        id: d.readers.length + 1,
        name: body.name,
        email: body.email,
        role: body.role,
        active: true,
      });
    }
    this.save();
    return result;
  }
}
