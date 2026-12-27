/* node solo-judge.test.js  — 악보는 비공개 저장소(../jazz-ear-log)의 것을 쓴다 */
const J = require("./solo-judge.js"), assert = require("node:assert"), song = require("../jazz-ear-log/songs/secondrun.json");
const mk = (a, b, bpm, f = () => true) => song.notes.filter((n) => n[0] >= a && n[0] < b).map((n) => ({ q: n[0], t: ((n[0] - a) * 60) / bpm, m: n[1], h: n[2], g: n[2] !== "X" && f(n) }));
const play = (exp, f = (t) => t) => exp.filter((e) => e.g).map((e) => ({ t: f(e.t, e), m: e.m }));
let r, e;
for (const lag of [0, 0.12, 0.235]) for (const bpm of [40, 60, 95]) {
  e = mk(0, 16, bpm); const ks = play(e, (t) => t + lag);
  assert.ok(Math.abs(J.lagOf(ks, e) - lag) < 0.02, "지연 " + lag);
  r = J.notes(ks, e, lag, bpm); assert.equal(r.score, 100); assert.equal(r.extra, 0);
}
e = mk(0, 16, 60);
r = J.notes(play(e, (t) => t * 1.02), e, 0, 60); assert.ok(Math.abs(r.tempo.real - 58.8) < 0.3, "느려진 빠르기 " + r.tempo.real);
r = J.notes(play(e, (t) => t + 0.12), e, 0, 60); assert.equal(r.score, 50); assert.ok(r.mean > 0.11);
r = J.notes(play(e).map((k, i) => (i === 5 ? { ...k, m: k.m + 1 } : k)), e, 0, 60); assert.equal(r.cls.filter((c) => c === "bad").length, 1); assert.equal(r.extra, 0);
r = J.notes(play(e).map((k) => ({ ...k, m: k.m - 12 })), e, 0, 60); assert.ok(r.score < 25, "옥타브가 틀리면 맞다고 하지 않는다 " + r.score);
e = mk(0, 16, 60, (n) => n[2] === "L"); r = J.notes(play(mk(0, 16, 60)), e, 0, 60); assert.equal(r.score, 100); assert.deepEqual(Object.keys(r.hand), ["L"]);
r = J.notes(play(e).slice(3), e, 0, 60); assert.equal(r.cls.filter((c) => c === "miss").length, 3);
/* 악보대로 치면 어느 손으로 골라도 코드가 전부 맞아야 한다 */
const lay = { RL: (n) => n[2] !== "X", L: (n) => n[2] === "L", R: (n) => n[2] === "R", M: (n) => n[6] === "M" && n[2] !== "X", MB: (n) => "MB".includes(n[6]) && n[2] !== "X" };
for (const k in lay) { const g = J.segments(song, -0.5, 178, lay[k]), ks = song.notes.filter(lay[k]).map((n) => ({ t: n[0] + 0.5, m: n[1] })), c = J.chordsOf(ks, g, 0, 1, -0.5); const bad = c.res.filter((x) => x.c !== "cho"); if (bad.length) console.log("코드", k, c.score, bad.map((x) => x.g.q + x.g.name + x.c + x.off + x.lack).join(" ")); assert.ok(c.score === 100, k + c.score) }
/* 악보와 다른 자리바꿈으로 쳐도 코드만 맞으면 된다. 다른 코드면 틀린다 */
let g = J.segments(song, 0, 4, lay.L);
assert.equal(J.chordsOf([{ t: 0, m: 55 }, { t: 0, m: 59 }, { t: 0, m: 62 }, { t: 2, m: 57 }, { t: 2, m: 61 }, { t: 2, m: 64 }], g, 0, 1, 0).score, 100);
assert.equal(J.chordsOf([{ t: 0, m: 53 }, { t: 0, m: 56 }, { t: 0, m: 60 }], g, 0, 1, 0).score, 0);
const h = J.hesitate([0, 0.5, 1, 1.5, 3.2, 3.7, 4.2].map((t, i) => ({ t, q: i / 2 }))); assert.equal(h.bpm, 60); assert.equal(h.hes.length, 1); assert.equal(h.hes[0].q, 2);
for (const p of song.pats) for (const q of p.at) assert.ok(song.notes.some((n) => n[0] >= q && n[0] < q + p.len && n[2] === p.hand), p.id + q);
console.log("통과");
/* 멜로디가 코드 밖의 음뿐이어도 그 코드 자리를 건너뛰지 않는다 */
{ const s = require("../jazz-ear-log/songs/secondrun.json"), J = require("./solo-judge.js"); require("assert").strictEqual(J.segments(s, 0, 8, (n) => n[6] === "M")[0].name, "G") }
