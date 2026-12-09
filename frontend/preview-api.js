// Explicit browser-only showcase. Never used when runtime-config.mode is "server".
const organizations = [
  { id: 9, name: "Astana International University (AIU)" },
  { id: 1, name: "Әл-Фараби атындағы ҚазҰУ / КазНУ им. аль-Фараби (Al-Farabi KazNU)" },
  { id: 2, name: "Л.Н. Гумилев атындағы ЕҰУ / ЕНУ им. Л.Н. Гумилева (L.N. Gumilyov ENU)" },
  { id: 3, name: "Satbayev University (Сәтбаев университеті)" },
  { id: 4, name: "Astana IT University (AITU)" },
  { id: 5, name: "ҚБТУ / КБТУ (Kazakh-British Technical University)" },
  { id: 6, name: "Назарбаев Зияткерлік мектебі / НИШ (NIS)" },
  { id: 7, name: "РФММ / РФМШ (Физика-математика мектебі)" },
  { id: 8, name: "№159 Ы. Алтынсарин атындағы гимназия / Гимназия №159" },
];
const defaultPasswords = {
  "reader@demo.kitap": "Kitap2026!",
  "librarian@demo.kitap": "Librarian2026!",
  "admin@demo.kitap": "Admin2026!",
};
export class PreviewApi {
  static async create() {
    const seed = await fetch("./books.json").then((r) => r.json());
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
        demo: false,
        registration: true,
        version: "1.0.0",
        assistant: "catalog",
        photoRecognition: true,
      };
    if (path === "/organizations") return organizations.map((o) => ({ ...o }));
    if (path === "/auth/logout") {
      this.db.user = null;
      this.save();
      return {};
    }
    if (path === "/auth/login") {
      const orgId = Number(body?.organizationId || 1);
      const email = String(body?.email ?? "").trim().toLowerCase();
      const password = String(body?.password ?? "");
      this.init(orgId);
      const orgData = this.db.orgs[orgId];
      const actor = orgData.readers.find(
        (r) => String(r.email).toLowerCase() === email,
      );
      const creds = orgData.credentials || {};
      const ok =
        actor &&
        actor.active &&
        (creds[email]
          ? creds[email] === password
          : defaultPasswords[email] === password);
      if (!ok) throw Error("INVALID_CREDENTIALS");
      this.db.user = { role: actor.role, userId: actor.id, org: orgId };
      this.save();
      return { id: actor.id, role: actor.role };
    }
    if (path === "/auth/register") {
      const orgId = Number(body?.organizationId || 1);
      const name = String(body?.name ?? "").trim();
      const email = String(body?.email ?? "").trim().toLowerCase();
      const password = String(body?.password ?? "");
      if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8)
        throw Error("INVALID_INPUT");
      this.init(orgId);
      const orgData = this.db.orgs[orgId];
      if (orgData.readers.some((r) => String(r.email).toLowerCase() === email))
        throw Error("EMAIL_EXISTS");
      const reader = {
        id: Math.max(0, ...orgData.readers.map((r) => r.id)) + 1,
        name,
        email,
        role: "reader",
        active: true,
      };
      orgData.readers.push(reader);
      orgData.credentials = orgData.credentials || {};
      orgData.credentials[email] = password;
      this.db.user = { role: "reader", userId: reader.id, org: orgId };
      this.save();
      return { id: reader.id, role: "reader" };
    }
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
    } else if (/^\/reviews\/\d+\/like$/.test(path)) {
      d.reviews = Array.isArray(d.reviews) ? d.reviews : [];
      const post = d.reviews.find((r) => r.id === id);
      if (!post) throw Error("NOT_FOUND");
      post.likedBy = Array.isArray(post.likedBy) ? post.likedBy : [];
      const idx = post.likedBy.indexOf(u.id);
      if (idx >= 0) {
        post.likedBy.splice(idx, 1);
        post.likes = Math.max(0, Number(post.likes || 1) - 1);
      } else {
        post.likedBy.push(u.id);
        post.likes = Number(post.likes || 0) + 1;
      }
      result = { ...post, liked: post.likedBy.includes(u.id) };
    } else if (path === "/reviews") {
      d.reviews = Array.isArray(d.reviews) ? d.reviews : [];
      if (body === undefined) {
        result = [...d.reviews]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .map((r) => ({
            ...r,
            likes: Number(r.likes || 0),
            liked: Array.isArray(r.likedBy) && r.likedBy.includes(u.id),
          }));
      } else {
        const rating = Number(body.rating);
        const comment = String(body.comment ?? "").trim();
        const authorName = (
          String(body.authorName ?? "").trim() || u.name
        ).slice(0, 80);
        const postType = ["recommend", "review", "quote"].includes(
          body.postType,
        )
          ? body.postType
          : "review";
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
          postType,
          bookId: book?.id ?? null,
          bookTitle: book?.title ?? "",
          rating,
          likes: 0,
          likedBy: [],
          comment,
          createdAt: new Date().toISOString(),
        };
        d.reviews.push(result);
      }
    } else if (path === "/me/password") {
      const cur = String(body?.currentPassword ?? "");
      const nextPw = String(body?.newPassword ?? "");
      if (nextPw.length < 8) throw Error("INVALID_INPUT");
      const emailKey = String(u.email).toLowerCase();
      d.credentials = d.credentials || {};
      const ok = d.credentials[emailKey]
        ? d.credentials[emailKey] === cur
        : defaultPasswords[emailKey] === cur;
      if (!ok) throw Error("INVALID_CREDENTIALS");
      d.credentials[emailKey] = nextPw;
      d.audit = Array.isArray(d.audit) ? d.audit : [];
      d.audit.push({
        id: d.audit.length + 1,
        type: "security.password_changed",
        actorId: u.id,
        at: new Date().toISOString(),
      });
      result = { updated: true };
    } else if (path === "/me/email") {
      const cur = String(body?.currentPassword ?? "");
      const newEmail = String(body?.email ?? "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail))
        throw Error("INVALID_INPUT");
      const oldEmail = String(u.email).toLowerCase();
      d.credentials = d.credentials || {};
      const ok = d.credentials[oldEmail]
        ? d.credentials[oldEmail] === cur
        : defaultPasswords[oldEmail] === cur;
      if (!ok) throw Error("INVALID_CREDENTIALS");
      if (
        newEmail !== oldEmail &&
        d.readers.some(
          (r) => r.id !== u.id && String(r.email).toLowerCase() === newEmail,
        )
      )
        throw Error("EMAIL_EXISTS");
      const savedPw = d.credentials[oldEmail] || defaultPasswords[oldEmail];
      if (savedPw && newEmail !== oldEmail) {
        d.credentials[newEmail] = savedPw;
        delete d.credentials[oldEmail];
      }
      u.email = newEmail;
      d.audit = Array.isArray(d.audit) ? d.audit : [];
      d.audit.push({
        id: d.audit.length + 1,
        type: "security.email_changed",
        actorId: u.id,
        at: new Date().toISOString(),
      });
      result = { ...user, email: newEmail };
    } else if (path === "/admin/audit") {
      if (role !== "admin") throw Error("FORBIDDEN");
      result = Array.isArray(d.audit) ? [...d.audit] : [];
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
