require("tsx/cjs");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { destination, pending, shareText } = require("../src/domain/mobile.ts");
const { blank, merge } = require("../src/domain.ts");
test("native share receipt, quick actions and local product routing", () => {
  const url = "https://www.apple.com/item?name=A&B=2";
  for (const key of ["home", "profile", "goals"])
    assert.deepEqual(destination("thaw://" + key), { screen: key });
  assert.deepEqual(destination("thaw://product/123-xyz"), {
    screen: "product",
    id: "123-xyz",
  });
  for (const prefix of ["thaw-share://add/", "thaw://add?url="])
    assert.deepEqual(destination(prefix + encodeURIComponent(url)), {
      screen: "add",
      url,
    });
});
test("unsupported actions, credentials and malformed share targets are rejected", () => {
  for (const bad of [
    "thaw://delete",
    "thaw://product/abc%2Fsecret",
    "thaw://add?url=javascript:alert(1)",
    "thaw://add?url=https://me:password@example.org",
    "https://example.com",
    "thaw-share://add/%",
  ])
    assert.equal(destination(bad), null);
});
test("share excludes query, fragment, private fields and local IDs", () => {
  assert.equal(
    shareText({
      name: "Bag",
      id: "test",
      price: 20,
      note: "private",
      url: "https://example.org/bag?ref=abc#id",
    }),
    "Bag\nhttps://example.org/bag",
  );
});
test("offline deletes, goals and income reconcile without resurrecting an older version", () => {
  const remote = blank(),
    local = blank();
  remote.products.p = { id: "p", updated: 10, status: "open" };
  local.products.p = { id: "p", updated: 20, status: "deleted" };
  local.goals["goal-1"] = { id: "goal-1", updated: 40, deleted: true };
  local.settings.updated = 3;
  const next = merge(remote, local);
  assert.deepEqual(
    pending(next, remote).map((r) => r[0]),
    ["settings", "p", "goal-1"],
  );
  assert.deepEqual(pending(next, next), []);
  assert.deepEqual(pending(remote, next), []);
});
