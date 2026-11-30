const test = require("node:test"), assert = require("node:assert/strict"), M = require("./harness.js"), F = require("./fixtures.js");
const R = x => ({ ...M.RUMMY_RULES, ...x });
const G = (rows, x = {}) => { const ids = x.players || ["a", "b", "c"]; return { id: "r", groupId: "g1", gameType: "rummy", players: ids, dealer: 0, round: rows.length, rules: R(x.rules), status: "live", buys: {}, hands: {},
  scores: Object.fromEntries(rows.map((r, i) => [i, Object.fromEntries(ids.map((id, k) => [id, r[k]]))])), ...x, players: ids, rules: R(x.rules) }; };
const T = (g, id) => M.rmTotal(g, id);
const pile = (down, left) => ({ down: { n: down }, left: { n: left } });
const P = { a: pile(400, 0), b: pile(100, 60), c: pile(0, 250) };
const row = x => ({ out: "a", piles: P, adj: {}, ...x }), score = (rules, x) => M.rmRound(R(rules), ["a", "b", "c"], row(x));

test("the owner's card values", () => {
  const v = k => M.rmValue(R(), k);
  assert.deepEqual(["2r", "3r", "5r", "JOKER", "Ar", "Ab", "Kr", "10b", "2b", "3b", "5b", "9r"].map(v), [200, 300, 500, 50, 20, 20, 10, 5, 200, 300, 500, 5]);
  assert.equal(M.rmPile({ cards: { "5r": 2, "Ab": 1 } }, R()), 1020); assert.equal(M.rmPile({ cards: { "5r": 2 }, n: 0 }, R()), 0);
});
test("the four ways of scoring", () => {
  assert.deepEqual(score({}), { a: 400, b: 40, c: -250 });
  assert.deepEqual(score({ scoring: "laid" }), { a: 400, b: 100, c: 0 });
  assert.deepEqual(score({ scoring: "collect" }), { a: 310, b: 0, c: 0 });
  assert.deepEqual(score({ scoring: "collect" }, { out: null }), { a: 0, b: 0, c: 0 });
  assert.deepEqual(score({ scoring: "hands" }), { a: 0, b: 60, c: 250 });
});
test("whoever went out holds nothing, even if cards were tapped before", () => assert.equal(score({}, { piles: { ...P, a: pile(400, 90) } }).a, 400));
test("bonus, then adjustment, then the round floor", () => {
  assert.deepEqual(score({ outBonus: 50, floor: "round" }, { adj: { c: { n: 300 }, b: { n: -100 } } }), { a: 450, b: 0, c: 50 });
  assert.equal(score({ scoring: "hands", outBonus: 25 }).a, -25);
});
test("a total that can't go below zero is worked out round by round", () => {
  const g = G([[-100, 0, 0], [50, 0, 0]], { rules: { floor: "total" } });
  assert.equal(T(g, "a"), 50); assert.equal(g.scores[0].a, -100); assert.equal(T({ ...g, rules: R() }, "a"), -50);
});
test("first to the target, the highest if several pass", () => {
  assert.equal(M.rmResult(G([[2999, 0, 0]])).over, false);
  assert.deepEqual(M.rmResult(G([[3000, 0, 0]])).winners, ["a"]);
  assert.deepEqual(M.rmResult(G([[3100, 3200, 0]])).winners, ["b"]);
});
test("level at the top plays on, or is shared", () => {
  assert.deepEqual(M.rmResult(G([[3100, 3100, 0]])), { over: false, winners: [], why: "tie" });
  assert.deepEqual(M.rmResult(G([[3100, 3100, 0]], { rules: { tie: "share" } })).winners, ["a", "b"]);
});
test("two past the target", () => {
  const two = [[3100, 3200, 0]];
  assert.deepEqual(M.rmResult(G(two, { rules: { past: "out" }, out: { 0: "a" } })).winners, ["a"]);
  assert.deepEqual(M.rmResult(G(two, { rules: { past: "out" }, out: { 0: "c" } })).winners, ["b"]);
  assert.equal(M.rmResult(G(two, { rules: { past: "on" } })).over, false);
  assert.deepEqual(M.rmResult(G([...two, [500, 0, 0]], { rules: { past: "on" } })).winners, ["a"]);
});
test("must go out to win", () => {
  assert.equal(M.rmResult(G([[3100, 0, 0]], { rules: { mustOut: true }, out: { 0: "b" } })).over, false);
  assert.deepEqual(M.rmResult(G([[3100, 3500, 0]], { rules: { mustOut: true }, out: { 0: "a" } })).winners, ["a"]);
});
test("lowest wins when hands count against you", () => {
  assert.deepEqual(M.rmResult(G([[10, 120, 60]], { rules: { scoring: "hands", target: 100 } })).winners, ["a"]);
  assert.deepEqual(M.winnersOf(G([[10, 20, 60]], { rules: { scoring: "hands", target: 100 } })), ["a"]);
});
test("a set number of rounds, or when we stop", () => {
  assert.equal(M.rmResult(G([[1, 2, 3]], { rules: { ends: "rounds", rounds: 2 } })).over, false);
  assert.deepEqual(M.rmResult(G([[1, 2, 3], [9, 0, 0]], { rules: { ends: "rounds", rounds: 2 } })).winners, ["a"]);
  assert.equal(M.rmResult(G([[9999, 0, 0]], { rules: { ends: "stop" } })).over, false);
});
test("a saved round keeps the values it was counted under", () => {
  let g = M.rmSave(G([]), 0, { out: "a", piles: { a: { down: { cards: { "5r": 1 } } }, b: {}, c: {} }, adj: {} });
  assert.equal(g.scores[0].a, 500); assert.equal(g.round, 1);
  g = { ...g, rules: { ...g.rules, values: M.RM_PRESETS.face.v } };
  assert.equal(M.rmSave(g, 0, { out: "a", piles: g.piles[0], adj: {} }).scores[0].a, 500);
});
test("joining late, leaving and coming back", () => {
  const g = G([[300, 120, -40]]);
  assert.equal(M.rmStart(g), -40); assert.equal(M.rmStart({ ...g, rules: R({ late: "zero" }) }), 0); assert.equal(M.rmStart({ ...g, rules: R({ late: "average" }) }), 127);
  const gone = M.dropFromGame(g, "a"); assert.ok(!M.winnersOf(gone).includes("a"));
  const back = M.joinGame(gone, "a", { name: "Ana" }, null); assert.equal(T(back, "a"), 300); assert.deepEqual(M.winnersOf(back), ["a"]);
});
test("fixing a round after someone left keeps their score in it", () => {
  let g = M.rmSave(G([]), 0, row()); g = M.dropFromGame(g, "b");
  assert.equal(M.rmSave(g, 0, row({ out: "c" })).scores[0].b, 40);
});

// Money
const $ = (g, m) => ({ ...g, money: { on: true, buyIn: 10000, cur: "$", pay: [100], paid: Object.fromEntries(g.players.map(id => [id, true])), ...m } });
const four = (r, x) => G([r], { players: ["a", "b", "c", "d"], ...x });
const zero = g => assert.equal(Object.values(M.potResult(g).net).reduce((a, b) => a + b, 0), 0);
test("winner takes the pot", () => { const g = $(four([3100, 1, 2, 3])); assert.equal(M.potOf(g), 40000); assert.deepEqual(M.potResult(g).net, { a: 30000, b: -10000, c: -10000, d: -10000 }); });
test("someone unpaid owes the winner, and the pot is only what was collected", () => {
  const g = $(four([3100, 1, 2, 3]), { paid: { a: true, b: true, c: true } }), r = M.potResult(g);
  assert.equal(r.pot, 30000); assert.deepEqual(r.pays, [{ from: "pot", to: "a", n: 30000 }, { from: "d", to: "a", n: 10000 }]); assert.equal(r.net.a, 30000); zero(g);
});
test("an unpaid winner takes the pot and owes nobody", () => { const g = $(four([3100, 1, 2, 3]), { paid: { b: true, c: true, d: true } }); assert.deepEqual(M.potResult(g).pays, [{ from: "pot", to: "a", n: 30000 }]); zero(g); });
test("a shared win pays spare cents in seating order", () => {
  const g = $(G([[3100, 3100, 3100]], { rules: { tie: "share" } }), { buyIn: 3334, paid: { a: true, b: true } }); // 6668 over three
  const pot = M.potResult(g).pays.filter(p => p.from === "pot").map(p => p.n); assert.deepEqual(pot, [2223, 2223, 2222]); zero(g);
});
test("top three, with places sharing their prizes", () => {
  const g = $(four([3100, 900, 900, 3]), { pay: [50, 30, 20] }), n = M.potResult(g).net;
  assert.deepEqual(n, { a: 10000, b: 0, c: 0, d: -10000 }); zero(g);
  const two = $(G([[3100, 10]], { players: ["a", "b"] }), { pay: [50, 30, 20] }); zero(two); assert.equal(M.potResult(two).pays.reduce((s, p) => s + p.n, 0), 20000);
});
test("odd cents never go missing", () => [1, 333, 3333, 9999, 10001].forEach(b => [[100], [70, 30], [50, 30, 20], [34, 33, 33]].forEach(pay => [["a"], ["a", "c"], ["a", "b", "c", "d"]].forEach(p => {
  const g = $(four([3100, 900, 900, 3]), { buyIn: b, pay, paid: Object.fromEntries(p.map(x => [x, true])) }), r = M.potResult(g); zero(g); assert.equal(r.pays.filter(x => x.from === "pot").reduce((s, x) => s + x.n, 0), r.pot); }))));
test("a leaver's stake stays in, unless it was refunded", () => {
  const g = M.dropFromGame($(four([3100, 1, 2, 3])), "d"); assert.equal(M.potOf(g), 40000); zero(g);
  assert.equal(M.potOf({ ...g, money: { ...g.money, refunded: { d: true } } }), 30000);
});
test("a correction after settling shows only the difference", () => {
  let g = M.settle($(four([3100, 1, 2, 3])), "pot>a", 40000); assert.ok(M.potOwed(g).every(x => x.left === 0));
  g = { ...g, scores: { 0: { a: 1, b: 3100, c: 2, d: 3 } } };
  assert.deepEqual(M.potOwed(g).map(x => [x.key, x.left]).sort(), [["pot>a", -40000], ["pot>b", 40000]]);
});
test("money works on May I?, and up and down counts only its money games", () => {
  const g = $(F.gTie, { buyIn: 1000 }); assert.deepEqual(M.potResult(g).net, { a: 500, b: 500, c: -1000 });
  assert.deepEqual(M.upDown({ games: { x: g, y: F.h1 } }, "g1").n, 1); assert.deepEqual(M.upDown({ games: { x: { ...g, status: "abandoned" } } }, "g1").n, 0);
});

// Saves
test("a May I? store splits to itself", () => { const s = M.splitStore(F.state); assert.equal(JSON.stringify(s.main), JSON.stringify(F.state)); assert.equal(s.apart, null); });
const rg = { ...F.state.groups.g1, id: "rr", name: "Mates", gameType: "rummy" };
const mixed = () => ({ ...F.state, groups: { ...F.state.groups, rr: rg }, games: { ...F.state.games, r: { ...G([[1, 2, 3]]), groupId: "rr" } }, groupOrder: ["g1", "rr", "g2"] });
test("Rummy is saved apart and comes back where it was", () => {
  const s = M.splitStore(mixed()); assert.equal(JSON.stringify(s.main).includes("rummy"), false); assert.deepEqual(s.main.groupOrder, ["g1", "g2"]);
  assert.deepEqual(M.joinStore(s.main, s.apart), mixed());
});
test("one damaged half leaves the other alone", () => { const s = M.splitStore(mixed()); assert.deepEqual(M.joinStore(s.main, "x"), F.state); assert.deepEqual(Object.keys(M.joinStore(null, s.apart).groups), ["rr"]); });
test("a Rummy game past round seven is not sent back to round one", () => { const m = mixed(); m.games.r.round = 12; assert.equal(M.repairStore(m).store.games.r.round, 12); assert.equal(M.repairStore(m).mended, false); });
test("a May I? game past round seven still is", () => { const m = mixed(); m.games.h1 = { ...m.games.h1, round: 9 }; assert.equal(M.repairStore(m).store.games.h1.round, 0); });
test("a kind of game this version doesn't know is kept, unread", () => {
  const ap = { groups: { z: { ...rg, id: "z", gameType: "canasta" } }, games: { zz: { id: "zz", groupId: "z", gameType: "canasta", odd: 1 } }, groupOrder: ["g1", "z", "g2"] }, j = M.joinStore(F.state, ap);
  assert.equal(j.groups.z, undefined); assert.equal(j.later.groups.z.name, "Mates"); assert.deepEqual(M.splitStore(j).apart.games, ap.games);
});
test("a Rummy game with broken parts is mended, not dropped", () => { const m = mixed(); m.games.r = { ...m.games.r, rules: {}, scores: { 0: { a: "x", b: 2 } } }; const g = M.repairStore(m).store.games.r; assert.equal(g.rules.target, 3000); assert.deepEqual(g.scores[0], { b: 2 }); });
test("merging two copies keeps piles, who went out and what was paid", () => {
  const a = { ...$(G([[1, 2, 3]])), updatedAt: 1, out: { 0: "a" }, piles: { 0: { a: pile(1, 0) } } }, b = { ...a, updatedAt: 2, out: { 1: "b" }, piles: { 1: {} }, money: { ...a.money, paid: { d: true } } }, m = M.mergeGame(a, b);
  assert.deepEqual(m.out, { 0: "a", 1: "b" }); assert.ok(m.piles[0].a); assert.equal(m.money.paid.a && m.money.paid.d, true);
});
// Own goals
test("own goals set the rounds, and stay out of awards", () => {
  const g = { ...F.h1, rules: { ...F.RULES, contracts: [{ s: 2, r: 0, c: 10 }, { s: 1, r: 1, c: 11 }] } };
  assert.deepEqual(M.roundsOf(g).map(r => r.name), ["Two Sets", "One Set + One Run"]); assert.deepEqual(M.gameAwards(g), []); assert.ok(M.gameAwards(F.h1).length > 0);
});
test("the going-out bonus and the most-rounds tie rule for May I?", () => {
  assert.equal(M.totalsOf({ ...F.gTie, rules: { ...F.RULES, outBonus: 10 } }).find(x => x.id === "a").total, 35 - 30);
  assert.deepEqual(M.winnersOf(F.gTie), ["a", "b"]);
});
// Found by the review before release
test("joint winners who haven't paid don't owe each other, and nothing goes missing", () => {
  const r = M.potResult(G([[3100, 3100, 10]], { rules: { tie: "share" }, status: "done", money: { on: true, buyIn: 10000, cur: "$", pay: [100], paid: { c: true } } }));
  assert.deepEqual(r.pays, [{ from: "pot", to: "a", n: 5000 }, { from: "pot", to: "b", n: 5000 }]); assert.equal(Object.values(r.net).reduce((a, b) => a + b, 0), 0);
});
test("unpaid second and third don't pay each other in circles", () => {
  const r = M.potResult(G([[3100, 900, 400]], { status: "done", money: { on: true, buyIn: 10000, cur: "$", pay: [50, 30, 20], paid: {} } }));
  assert.equal(r.pays.filter(p => ["b", "c"].includes(p.from) && ["b", "c"].includes(p.to)).length < 2, true); assert.equal(Object.values(r.net).reduce((a, b) => a + b, 0), 0);
  const flow = { a: 0, b: 0, c: 0 }; r.pays.forEach(p => { if (p.from !== "pot") flow[p.from] -= p.n; flow[p.to] += p.n; }); assert.deepEqual(flow, r.net);
});
test("someone refunded who comes back owes again", () => {
  const g = G([[100, 50]], { players: ["b", "c"], left: { a: 0 }, names: {}, money: { on: true, buyIn: 10000, cur: "$", pay: [100], paid: { a: true, b: true, c: true }, refunded: { a: true } } }), j = M.joinGame(g, "a", { name: "A" });
  assert.deepEqual(j.money.refunded, {}); assert.equal(j.money.paid.a, undefined); assert.equal("a" in M.potResult(j).net, true);
});
test("one more round settles it, even if everyone drops back", () => {
  assert.deepEqual(M.rmResult(G([[3100, 3050, 0], [-300, -400, 0]], { rules: { past: "on" } })).winners, ["a"]);
});
test("fixing an old round keeps the count in progress", () => {
  const d = { round: 2, out: "a", piles: { a: pile(1, 0) }, adj: {} }, g = G([[1, 2, 3], [4, 5, 6]], { draft: d });
  assert.deepEqual(M.rmSave(g, 0, row({})).draft, d); assert.equal(M.rmSave(g, 2, row({})).draft, undefined);
});
test("values changed half way through a count wait for the next round", () => {
  const old = M.RUMMY_RULES.values, g = G([[1, 2, 3]], { rules: { values: { ...old, JOKER: [100] } }, draft: { round: 1, under: { values: old, outBonus: 0 } } });
  const jk = { a: { down: { cards: { JOKER: 1 } } }, b: {}, c: {} };
  assert.equal(M.rmSave(g, 1, { out: "a", piles: jk, adj: {} }).scores[1].a, 50);
});

test("one typed score stands in for both piles, minus included, before the bonus", () => {
  const piles = { a: { net: -855 }, b: { net: 495 }, c: pile(100, 30) }, s = M.rmRound(R({ outBonus: 50 }), ["a", "b", "c"], { out: "b", piles, adj: { a: { n: 5 } } });
  assert.deepEqual(s, { a: -850, b: 545, c: 70 });
  assert.equal(M.rmRound(R({ floor: "round" }), ["a"], { piles, adj: {} }).a, 0);
});
test("hands won counts who went out", () => {
  const g = G([[1, 2, 3], [1, 2, 3], [1, 2, 3]], { out: { 0: "a", 1: "c", 2: "a" } });
  assert.deepEqual(["a", "b", "c"].map(id => M.rmWon(g, id)), [2, 0, 1]);
});
