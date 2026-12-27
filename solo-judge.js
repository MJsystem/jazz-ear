/* 독주 연습(solo.html)의 채점. 화면과 떼어 둬서 node 로 시험한다(solo-judge.test.js).
   exp: [{t 초, q 박, m 음, h 손, g 채점할 음인지}], keys: [{t 초, m}]. t 는 그 바퀴의 첫 박에서 잰 초이고 keys 는 소리 지연을 빼지 않은 값이다.
   짝짓기는 반주 연습(play.html)의 follow1·pair 와 같은 방법이다. */
(function (root) {
  const HIT = 0.25; // 이 안에 같은 음을 치면 그 음을 친 것으로 본다
  const NEAR = 0.15;
  const TIM = 0.085; // 이보다 어긋나면 박자가 어긋난 음
  const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

  function match(keys, exp, lag, w) {
    const pairs = [];
    keys.forEach((k, i) => exp.forEach((e, j) => {
      if (e.m !== k.m) return;
      const d = k.t - e.t - lag;
      if (Math.abs(d) <= w) pairs.push([Math.abs(d), i, j, d]);
    }));
    pairs.sort((a, b) => a[0] - b[0]);
    const K = keys.map(() => null), E = exp.map(() => null);
    for (const [, i, j, d] of pairs) if (K[i] == null && E[j] == null) { K[i] = j; E[j] = d }
    return { K, E };
  }
  /* 소리 지연 어림(초). 음이 가장 많이 짝지어지는 곳. 절반 넘게 짝이 안 지어지면 null */
  function lagOf(keys, exp) {
    const g = exp.filter((e) => e.g);
    if (keys.length < 6) return null;
    let best = null;
    for (let lag = -0.1; lag <= 0.5; lag += 0.01) {
      const ds = match(keys, g, lag, NEAR).E.filter((d) => d != null);
      const v = ds.reduce((a, d) => a + 1 - 0.7 * (d / NEAR) ** 2, 0);
      if (!best || v > best.v) best = { v, lag, ds };
    }
    return best.ds.length < 6 || best.ds.length < keys.length * 0.5 ? null : best.lag + median(best.ds);
  }
  /* 박이 밀리면 그 뒤가 함께 밀린다. 순간마다 얼마나 밀렸는지를 이어지게 어림한다 */
  function drift(keys, exp, lag) {
    const mom = [];
    exp.map((e, j) => [e, j]).filter(([e]) => e.g).sort((a, b) => a[0].t - b[0].t).forEach(([e, j]) => {
      const z = mom.at(-1);
      if (z && Math.abs(z.t - e.t) < 0.01) z.j.push(j); else mom.push({ t: e.t, j: [j] });
    });
    const O = []; for (let o = -0.3; o < 0.46; o += 0.03) O.push(Math.round(o * 100) / 100);
    let c = O.map(() => 0); const back = [];
    for (const z of mom) {
      const near = keys.map((k) => ({ m: k.m, d: k.t - z.t - lag })).filter((k) => Math.abs(k.d) < 0.6), b = [];
      c = O.map((o, i) => {
        let best = 1e9;
        for (let h = 0; h < O.length; h++) { const v = c[h] + Math.abs(O[h] - o) * 6; if (v < best) { best = v; b[i] = h } }
        let got = 0;
        for (const j of z.j) {
          let g = 0;
          for (const k of near) { const w = Math.abs(k.d - o); if (w < 0.1 && (k.m - exp[j].m) % 12 === 0) g = Math.max(g, (k.m === exp[j].m ? 1 : 0.6) * (1 - w * 4)) }
          got += g;
        }
        return best - got + Math.abs(o) * 0.5;
      });
      back.push(b);
    }
    const D = exp.map(() => 0); let at = c.indexOf(Math.min(...c));
    for (let i = mom.length - 1; i >= 0; i--) { for (const j of mom[i].j) D[j] = O[at]; at = back[i][at] }
    return D;
  }
  /* K: 친 음 → 악보 음, E: 악보 음 → 어긋난 초, S: 악보 음 → 대신 친 음 */
  function pair(keys, exp, lag) {
    const D = drift(keys, exp, lag), K = keys.map(() => null), E = exp.map(() => null), S = exp.map(() => null);
    const run = (g, w) => {
      const c = [];
      keys.forEach((k, i) => K[i] == null && exp.forEach((e, j) => {
        if (!!e.g !== g || e.m !== k.m || E[j] != null) return;
        const d = k.t - e.t - lag, v = Math.min(Math.abs(d - D[j]), Math.abs(d) + (w === NEAR ? 1 : 0));
        if (v <= w) c.push([v, i, j, d]);
      }));
      c.sort((a, b) => a[0] - b[0]);
      for (const [, i, j, d] of c) if (K[i] == null && E[j] == null) { K[i] = j; E[j] = d }
    };
    run(true, NEAR); run(true, HIT); run(false, HIT);
    const join = (cost) => {
      const c = [];
      keys.forEach((k, i) => K[i] == null && exp.forEach((e, j) => {
        if (!e.g || E[j] != null || S[j] != null) return;
        const d = k.t - e.t - lag, v = cost(k, e, Math.min(Math.abs(d), Math.abs(d - D[j])));
        if (v != null) c.push([v, i, j]);
      }));
      c.sort((a, b) => a[0] - b[0]);
      for (const [, i, j] of c) if (K[i] == null && S[j] == null) { S[j] = i; K[i] = j }
    };
    join((k, e, d) => ((k.m - e.m) % 12 === 0 && d <= HIT ? d : null));
    join((k, e, d) => (d <= NEAR && Math.abs(k.m - e.m) <= 4 ? Math.abs(k.m - e.m) + d : null));
    return { K, E, S };
  }
  /* 실제로 친 빠르기. 어긋난 시간이 뒤로 갈수록 어떻게 바뀌는지의 기울기다. 음이 적거나 구간이 짧으면 null */
  function tempo(pts, bpm) {
    if (pts.length < 6) return null;
    const n = pts.length, mq = pts.reduce((a, p) => a + p.q, 0) / n, md = pts.reduce((a, p) => a + p.d, 0) / n;
    const vq = pts.reduce((a, p) => a + (p.q - mq) ** 2, 0), span = Math.max(...pts.map((p) => p.q)) - Math.min(...pts.map((p) => p.q));
    if (span < 2.5) return null;
    const slope = pts.reduce((a, p) => a + (p.q - mq) * (p.d - md), 0) / vq;
    return { real: 60 / (60 / bpm + slope), shift: slope * span };
  }
  function notes(keys, exp, lag, bpm) {
    const { K, E, S } = pair(keys, exp, lag), hands = {};
    let got = 0, n = 0;
    const cls = exp.map((e, j) => {
      if (!e.g) return null;
      const c = E[j] != null ? (Math.abs(E[j]) > TIM ? "tim" : "hit") : S[j] != null ? "bad" : "miss";
      const h = (hands[e.h] ||= { n: 0, got: 0, hit: 0, tim: 0, bad: 0, miss: 0 });
      h.n++; h[c]++; n++;
      const p = c === "hit" ? 1 : c === "tim" ? 0.5 : 0;
      h.got += p; got += p;
      return c;
    });
    const extra = K.filter((k) => k == null).length;
    const pts = exp.map((e, j) => ({ q: e.q, d: E[j], h: e.h, g: e.g })).filter((p) => p.g && p.d != null);
    return { K, E, S, cls, extra, pts, score: n ? Math.max(0, Math.round((100 * (got - extra * 0.5)) / n)) : 0,
      hand: Object.fromEntries(Object.entries(hands).map(([h, o]) => [h, { ...o, score: Math.round((100 * o.got) / o.n) }])),
      mean: pts.length ? pts.reduce((a, p) => a + p.d, 0) / pts.length : 0, tempo: tempo(pts, bpm) };
  }

  /* ---- 코드 */
  const CH = { "": [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], sus4: [0, 5, 7] };
  const NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  function pcs(name) {
    const m = /^([A-G])([♯♭]?)(M7|m7|m|7|sus4)?(?:\/([A-G])([♯♭]?))?$/.exec(name);
    if (!m) throw new Error("모르는 코드 " + name);
    const f = (l, a) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[l] + (a === "♯") - (a === "♭") + 12;
    const o = CH[m[3] || ""].map((i) => (f(m[1], m[2]) + i) % 12);
    if (m[4] && !o.includes(f(m[4], m[5]) % 12)) o.push(f(m[4], m[5]) % 12);
    return o;
  }
  /* 구간 [from, to) 을 코드로 자른 토막. mine: 내가 칠 음만 true. need 는 코드음 몇 가지를 쳐야 하는지로, 악보에 적힌 것보다 많이 바라지 않는다 */
  function segments(song, from, to, mine) {
    const C = song.chords, out = [];
    C.forEach(([q, name], i) => {
      const a = Math.max(q, from), z = Math.min(C[i + 1] ? C[i + 1][0] : 1e9, to);
      if (z - a < 0.2) return;
      let p = pcs(name); const w = song.notes.filter((n) => n[0] >= a - 0.01 && n[0] < z - 0.01), my = w.filter(mine);
      if (!my.length) return;
      let have = new Set(my.map((n) => n[1] % 12).filter((x) => p.includes(x))).size;
      /* 고른 층이 코드 밖의 음뿐인 자리(1마디 G 위의 멜로디 A). 건너뛰지 않고 적힌 음도 받는다 */
      if (!have) { have = 1; p = [...new Set([...p, ...my.map((n) => n[1] % 12)])] }
      out.push({ q: a, z, name, pcs: p, need: Math.min(3, have), my, first: my.find((n) => p.includes(n[1] % 12))[0], ok: new Set([...p, ...w.map((n) => n[1] % 12)]) });
    });
    return out;
  }
  function chordsOf(keys, segs, lag, spb, from) {
    const res = segs.map((g) => {
      const a = (g.q - from) * spb, z = (g.z - from) * spb, f = (g.first - from) * spb;
      const ks = keys.filter((k) => k.t - lag >= a - 0.2 && k.t - lag < z - 0.2 + (g === segs.at(-1) ? 0.45 : 0));
      const good = ks.filter((k) => g.pcs.includes(k.m % 12)), off = ks.filter((k) => !g.ok.has(k.m % 12));
      const got = new Set(good.map((k) => k.m % 12));
      const late = good.length ? good[0].t - lag - Math.max(a, f) : null;
      const on = good.length && Math.min(Math.abs(good[0].t - lag - a), Math.abs(late)) <= HIT;
      const c = got.size < g.need || off.length * 3 > ks.length ? "miss" : on ? "cho" : "tim";
      return { g, c, late, off: [...new Set(off.map((k) => NAMES[k.m % 12]))], lack: got.size < g.need ? g.pcs.filter((p) => !got.has(p)).map((p) => NAMES[p]) : [] };
    });
    return { res, score: res.length ? Math.round((100 * res.reduce((a, r) => a + (r.c === "cho" ? 1 : r.c === "tim" ? 0.5 : 0), 0)) / res.length) : 0 };
  }
  /* 기다려 주기: 단계마다 끝낸 때(초)로 멈칫한 곳과 이어지는 빠르기를 찾는다 */
  function hesitate(steps) {
    const r = steps.slice(1).map((s, i) => ({ q: s.q, a: steps[i].q, dt: s.t - steps[i].t, dq: s.q - steps[i].q }));
    if (r.length < 3) return { hes: [], bpm: null };
    const med = median(r.map((x) => x.dt / x.dq));
    return { bpm: Math.round(60 / med), hes: r.filter((x) => x.dt / x.dq > med * 1.9 && x.dt - med * x.dq > 0.4).map((x) => ({ ...x, over: x.dt - med * x.dq })).sort((a, b) => b.over - a.over) };
  }
  const api = { HIT, TIM, NAMES, median, match, lagOf, pair, notes, pcs, segments, chordsOf, hesitate, tempo };
  if (typeof module !== "undefined") module.exports = api; else root.Judge = api;
})(typeof self !== "undefined" ? self : this);
