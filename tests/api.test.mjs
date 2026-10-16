import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
const base = process.env.KITAP_TEST_URL || "http://localhost:5080";
async function request(path, body, cookie = "", key = crypto.randomUUID()) {
  const r = await fetch(base + "/api" + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Kitap-Request": "1",
      "Idempotency-Key": key,
      Cookie: cookie,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  return {
    status: r.status,
    data,
    cookie: r.headers.get("set-cookie")?.split(";")[0],
  };
}
async function demo(role, organizationId = 1) {
  const r = await request("/auth/demo", { role, organizationId });
  assert.equal(r.status, 200);
  return r.cookie;
}
test("Real SQL Server workflow: roles, organizations, FIFO, idempotency and concurrent checkout", async () => {
  const reader = await demo("reader"),
    admin = await demo("admin"),
    other = await demo("reader", 2);
  const me = (await request("/me", undefined, reader)).data;
  assert.equal((await request("/staff", undefined, reader)).status, 403);
  assert.equal((await request("/books")).status, 401);
  const blocked = await fetch(base + "/api/reservations", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: reader },
    body: '{"bookId":1}',
  });
  assert.equal(blocked.status, 403);
  const stamp = Date.now();
  const email = `test-${stamp}@example.invalid`,
    password = crypto.randomBytes(24).toString("base64");
  assert.equal(
    (
      await request(
        "/admin/users",
        { name: "Integration Test Reader", email, password, role: "reader" },
        admin,
      )
    ).status,
    200,
  );
  const newReader = (
    await request("/auth/login", { email, password, organizationId: 1 })
  ).cookie;
  assert.ok(newReader);
  const user2 = (await request("/me", undefined, newReader)).data;
  const created = await request(
    "/books",
    {
      title: `Integration test ${stamp}`,
      author: "KITAP automated test",
      isbn: null,
      category: "technology",
      language: "en",
      description: "Disposable integration fixture",
      cover: "blue",
      publishedYear: 2026,
      copies: 1,
      location: "TEST",
    },
    admin,
  );
  assert.equal(created.status, 200);
  const bookId = created.data.id;
  assert.equal(
    (await request(`/books/${bookId}/copies`, undefined, other)).data.length,
    0,
  );
  assert.equal((await request("/reservations", { bookId }, other)).status, 404);
  const key = crypto.randomUUID();
  const first = await request("/reservations", { bookId }, reader, key);
  assert.equal(first.status, 200);
  assert.deepEqual(
    (await request("/reservations", { bookId }, reader, key)).data,
    first.data,
  );
  assert.equal(
    (await request("/reservations", { bookId: 1 }, reader, key)).status,
    409,
  );
  assert.equal(
    (await request("/reservations", { bookId }, reader)).status,
    409,
  );
  assert.equal(
    (await request("/reservations", { bookId }, newReader)).status,
    200,
  );
  let activity = (await request("/me/activity", undefined, newReader)).data;
  assert.equal(
    activity.reservations.find((r) => r.bookId === bookId).state,
    "waiting",
  );
  const copyId = (await request(`/books/${bookId}/copies`, undefined, reader))
    .data[0].id;
  assert.equal(
    (await request("/loans", { copyId, userId: user2.id }, admin)).status,
    409,
  );
  assert.equal(
    (await request(`/reservations/${first.data.id}/cancel`, {}, reader)).status,
    200,
  );
  activity = (await request("/me/activity", undefined, newReader)).data;
  assert.equal(
    activity.reservations.find((r) => r.bookId === bookId).state,
    "ready",
  );
  const loan = await request("/loans", { copyId, userId: user2.id }, admin);
  assert.equal(loan.status, 200);
  assert.equal(
    (await request("/loans", { copyId, userId: me.id }, admin)).status,
    409,
  );
  assert.equal(
    (await request("/reservations", { bookId }, reader)).status,
    200,
  );
  assert.equal(
    (await request(`/loans/${loan.data.id}/return`, {}, admin)).status,
    200,
  );
  activity = (await request("/me/activity", undefined, reader)).data;
  const next = activity.reservations.find(
    (r) => r.bookId === bookId && r.active,
  );
  assert.equal(next.state, "ready");
  assert.equal(
    (await request(`/loans/${loan.data.id}/return`, {}, admin)).status,
    200,
  );
  assert.equal(
    (await request(`/reservations/${next.id}/cancel`, {}, reader)).status,
    200,
  );
  const outcomes = await Promise.all([
    request("/loans", { copyId, userId: me.id }, admin),
    request("/loans", { copyId, userId: user2.id }, admin),
  ]);
  assert.deepEqual(outcomes.map((r) => r.status).sort(), [200, 409]);
  const winner = outcomes.find((r) => r.status === 200);
  assert.equal(
    (await request(`/loans/${winner.data.id}/return`, {}, admin)).status,
    200,
  );
  console.log(
    `TEST_FIXTURE book=${bookId} user=${user2.id}; no outstanding loans or reservations`,
  );
});
