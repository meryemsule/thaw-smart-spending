const assert = require("node:assert/strict");
const base =
  "http://127.0.0.1:8088/v1/projects/demo-thaw-mobile/databases/(default)/documents/users/";
async function account(name) {
  const r = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-thaw-local",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: name + Date.now() + "@example.org",
        password: "test-only-local-account",
        returnSecureToken: true,
      }),
    },
  );
  assert.equal(r.status, 200);
  return await r.json();
}
async function run() {
  const a = await account("alpha"),
    b = await account("beta");
  const url = base + a.localId + "/records/product1";
  const req = (user, body) =>
    fetch(url, {
      method: body ? "PATCH" : "GET",
      headers: {
        "Content-Type": "application/json",
        ...(user ? { Authorization: "Bearer " + user.idToken } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  const doc = {
    fields: {
      payload: { stringValue: "{}" },
      updated: { integerValue: "123" },
    },
  };
  assert.equal((await req(a, doc)).status, 200);
  assert.equal((await req(a)).status, 200);
  for (const other of [null, b]) {
    assert.equal((await req(other)).status, 403);
    assert.equal((await req(other, doc)).status, 403);
  }
  assert.equal(
    (await req(a, { fields: { unknown: { stringValue: "x" } } })).status,
    403,
  );
  console.log(
    "PASS Firebase Auth, own read/write, signed-out and cross-account denial, malformed write",
  );
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
