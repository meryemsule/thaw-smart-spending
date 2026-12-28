require("tsx/cjs");
const test = require("node:test"),
  assert = require("node:assert/strict");
const { blank, change, merge, report } = require("../src/domain");
const { queryFor, summarize } = require("../src/insights");
const {
  putGoal,
  goalTotals,
  cents,
  assign,
  iceState,
} = require("../src/features");
const goal = { id: "goal-a", name: "Tatil", target: 100000, actual: 25000 };
const p = {
  id: "p",
  name: "Ayakkabı",
  kind: "shoe",
  price: 650,
  rate: 325,
  reason: "sale",
};
const active = change(blank(), p, "open", 0, 100);
const saved = change(active, active.products.p, "saved", 0, 60100);
test("goal amount parsing accepts decimal comma, rejects ambiguity", () => {
  assert.equal(cents("123,45"), 12345);
  assert.equal(cents("10.5"), 1050);
  for (const v of ["2.300", "-1", "1e4", "", "1,2.3"])
    assert.equal(cents(v), null);
});
test("assignment does not deposit money or move a decision date", () => {
  const data = putGoal(saved, goal, 70000),
    linked = assign(data, "p", goal.id, 864000000);
  assert.deepEqual(goalTotals(goal, report(linked).history), {
    potential: 65000,
    remaining: 75000,
    percent: 25,
  });
  assert.equal(linked.products.p.decidedAt, 60100);
  assert.deepEqual(
    queryFor(report(linked).history, 7, new Date(80000)),
    queryFor(report(saved).history, 7, new Date(80000)),
  );
});
test("moving between goals and detaching preserves total savings", () => {
  const b = { ...goal, id: "goal-b" };
  let data = assign(putGoal(putGoal(saved, goal), b), "p", goal.id);
  data = assign(data, "p", b.id);
  assert.equal(goalTotals(goal, report(data).history).potential, 0);
  assert.equal(goalTotals(b, report(data).history).potential, 65000);
  data = assign(data, "p", null);
  assert.equal(goalTotals(b, report(data).history).potential, 0);
  assert.equal(report(data).budget, 650);
});
test("old state and goal deletions survive merging", () => {
  const old = { settings: saved.settings, products: saved.products };
  const a = putGoal(old, goal, 1),
    b = putGoal(a, { id: goal.id, deleted: true }, 2);
  assert.equal(merge(b, a).goals[goal.id].deleted, true);
  assert.equal(assign(b, "p", goal.id), b);
  assert.equal(merge(old, a).goals[goal.id].name, "Tatil");
  assert.equal(assign(active, "p", goal.id), active);
});
test("goal completion is capped even above the target", () => {
  assert.equal(goalTotals({ ...goal, actual: 150000 }, []).percent, 100);
  assert.equal(putGoal(saved, { ...goal, target: 0 }), saved);
});
test("ice uses persisted time and cracks in the final quarter of the short demo", () => {
  const row = active.products.p;
  assert.equal(iceState(row, 100).progress, 0);
  assert.equal(iceState(row, 30100).stage, "Eriyor");
  assert.equal(iceState(row, 45100).stage, "Çatlıyor");
  assert.equal(iceState(row, 60100).stage, "Çözüldü");
});
test("extension resets the ice and respects the edited reason", () => {
  const extended = change(
    active,
    { ...active.products.p, reason: "like" },
    "open",
    7,
    50000,
  ).products.p;
  assert.equal(iceState(extended, 50000).progress, 0);
  assert.equal(extended.reason, "like");
  assert.equal(iceState(extended, extended.until - 86400000).cracked, true);
});
test("unlabelled decisions stay out of reason ratios", () => {
  const history = report(saved).history;
  const query = queryFor(
    history.concat(
      { ...history[0], reason: null },
      { ...history[0], status: "bought" },
    ),
    7,
    new Date(60100),
  );
  assert.deepEqual(summarize(query).reasons, { sale: { saved: 1, bought: 1 } });
});

test("jar deposits are explicit, reversible and idempotent",()=>{
 const {fund}=require("../src/features")
 const linked=assign(putGoal(saved,goal,70000),"p",goal.id,80000)
 const paid=fund(linked,"p",true)
 assert.equal(fund(paid,"p",true),paid)
 assert.deepEqual(goalTotals(goal,report(paid).history),{potential:0,remaining:10000,percent:90})
 assert.deepEqual(goalTotals(goal,report(fund(paid,"p",false)).history),goalTotals(goal,report(linked).history))
})
