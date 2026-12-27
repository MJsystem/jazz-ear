/* 연습 기록을 비공개 저장소 MJsystem/jazz-ear-log 에 보낸다. 열쇠(토큰)는 이 기기의 localStorage 에만 있다.
   한 묶음을 파일 하나로 올린다. 못 보낸 묶음은 남겨 두고 다음에 같은 이름으로 다시 보내서 두 번 쌓이지 않는다. */
window.earLog = (() => {
  const API = "https://api.github.com/repos/MJsystem/jazz-ear-log/contents/log/";
  const K = "ear.log", TK = "ear.token";
  const get = (k) => { try { return localStorage.getItem(k) } catch (e) { return null } };
  const put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch (e) {} };
  const rid = () => Math.random().toString(36).slice(2, 8);
  const load = () => { let o = {}; try { o = JSON.parse(get(K) || "{}") } catch (e) {} return { dev: o.dev || rid(), q: o.q || [], out: o.out || [], last: o.last || 0, err: o.err || "" } };
  const store = (o) => put(K, JSON.stringify(o));
  const two = (n) => String(n).padStart(2, "0");
  const day = (t) => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}` };
  const b64 = (s) => { let r = ""; for (const b of new TextEncoder().encode(s)) r += String.fromCharCode(b); return btoa(r) };
  const pack = (o, body) => { const t = Date.now(); o.out.push({ id: `${day(t)}/${t}-${o.dev}-${rid()}`, body: { dev: o.dev, sent: t, ...body } }) };
  let busy = false;

  async function flush(hide) {
    const token = get(TK);
    if (!token || busy) return;
    let o = load();
    if (o.q.length) { pack(o, { ev: o.q }); o.q = []; store(o) }
    if (!o.out.length) return;
    busy = true;
    try {
      for (const b of o.out.slice(0, 20)) {
        const send = () => fetch(API + b.id + ".json", {
          method: "PUT", keepalive: !!hide,
          headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
          body: JSON.stringify({ message: "연습 기록 " + b.id, content: b64(JSON.stringify(b.body)) }),
        });
        /* 맞는 열쇠도 잇달아 쓰면 잠깐 거절될 때가 있어 두 번 더 해 본다 */
        let res = await send();
        for (const wait of hide ? [] : [1500, 4000]) {
          if (res.ok || res.status === 422 || res.status === 401) break;
          await new Promise((r) => setTimeout(r, wait));
          res = await send();
        }
        /* 422 는 같은 이름이 이미 있다는 뜻이다. 지난번에 올라갔는데 답을 못 받은 묶음이다 */
        if (!res.ok && res.status !== 422) throw res.status;
        o = load(); o.out = o.out.filter((x) => x.id !== b.id); o.last = Date.now(); o.err = ""; store(o);
      }
    } catch (e) {
      o = load();
      o.err = e === 401 ? "열쇠가 틀렸거나 기한이 지났어요. 새로 만들어 넣어요." : (e === 403 || e === 404) && o.last ? `저장소가 잠깐 받지 않았어요(${e}). 열쇠는 맞아요. 기록은 남아 있고, 다음에 다시 보내요.` : e === 403 || e === 404 ? "이 열쇠로는 기록 저장소에 쓸 수 없어요. 저장소와 Contents 쓰기 권한을 확인해요. (" + e + ")" : "지금은 못 보냈어요" + (e > 0 ? `(${e})` : "") + ". 기록은 남아 있고, 다음에 다시 보내요.";
      store(o);
    }
    busy = false; draw();
  }

  function add(e) {
    const o = load(); o.q.push({ t: Date.now(), ...e }); store(o);
    if (o.q.length >= 10) flush(); else draw();
  }

  async function connect(token) {
    put(TK, token);
    const o = load(), read = (k) => { try { return JSON.parse(get(k) || "null") } catch (e) { return null } };
    o.err = ""; pack(o, { snap: { drill: read("drill.st"), quiz: read("degq.st"), course: read("course.st"), ear: read("ear.st"), play: read("play.st"), solo: read("solo.st"), scale: read("scale.st") } }); store(o);
    await flush();
    /* 한 번이라도 보냈으면 맞는 열쇠다. 지우지 않는다 */
    if (/^열쇠가|^이 열쇠/.test(load().err)) { const x = load(); x.out = x.out.filter((b) => !b.body.snap); store(x); put(TK, null) }
    else dispatchEvent(new Event("earlog"));
    draw();
  }

  /* 비공개 저장소의 파일을 받는다(반주 연습의 음원과 악보). 안 되면 상태 번호를 던진다 */
  async function file(path) {
    const res = await fetch(API.slice(0, -4) + path, { cache: "no-store", headers: { Authorization: "Bearer " + get(TK), Accept: "application/vnd.github.raw+json" } });
    if (!res.ok) throw res.status;
    return res;
  }

  /* 여러 기기가 같이 쓰는 작은 상태 파일(손번호). 없으면 null. write 는 그사이 다른 기기가 고쳤으면(409) 던진다 */
  async function read(path) {
    const res = await fetch(API.slice(0, -4) + path, { cache: "no-store", headers: { Authorization: "Bearer " + get(TK), Accept: "application/vnd.github+json" } });
    if (res.status === 404) return null;
    if (!res.ok) throw res.status;
    const j = await res.json();
    return { sha: j.sha, data: JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\s/g, "")), (c) => c.charCodeAt(0)))) };
  }
  async function write(path, data, sha, message) {
    const res = await fetch(API.slice(0, -4) + path, {
      method: "PUT", headers: { Authorization: "Bearer " + get(TK), Accept: "application/vnd.github+json", "Content-Type": "application/json" },
      body: JSON.stringify({ message, content: b64(JSON.stringify(data)), ...(sha ? { sha } : {}) }),
    });
    if (!res.ok) throw res.status;
  }

  let box;
  function draw() {
    if (!box) return;
    const o = load(), on = !!get(TK), n = o.q.length + o.out.reduce((s, b) => s + (b.body.ev ? b.body.ev.length : 0), 0), d = new Date(o.last);
    box.querySelector("p").textContent = (on ? "연결됨. 10문제마다, 그리고 화면을 닫을 때 자동으로 보내요." : "연결하면 연습 기록이 비공개 저장소로 자동으로 가요. 캡처할 필요가 없어요.") +
      (on && o.last ? ` 마지막으로 보낸 때 ${d.getMonth() + 1}월 ${d.getDate()}일 ${two(d.getHours())}:${two(d.getMinutes())}.` : "") + (n ? ` 아직 안 보낸 문제 ${n}개.` : "") + (o.err ? " " + o.err : "");
    box.querySelector("input").hidden = on;
    box.querySelector("button").textContent = on ? "지금 보내기" : "연결";
  }
  function mount() {
    const at = document.querySelector("section.stats .in"); if (!at) return;
    box = document.createElement("div");
    box.innerHTML = '<h3 style="font-size:16px;margin:22px 0 6px">기록 자동으로 보내기</h3><p role="status" style="max-width:70ch"></p><div style="display:flex;flex-wrap:wrap;gap:10px"><input type="password" autocomplete="off" aria-label="GitHub 열쇠" placeholder="github_pat_ 로 시작하는 열쇠" style="flex:1 1 240px;max-width:420px;min-width:0;min-height:44px;font:inherit;font-size:16px;color:inherit;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:0 12px"><button type="button"></button></div>';
    at.append(box);
    const i = box.querySelector("input");
    box.querySelector("button").onclick = () => { if (get(TK)) flush(); else if (i.value.trim()) { connect(i.value.trim()); i.value = "" } };
    draw(); flush();
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(true) });
  addEventListener("online", () => flush());
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", mount); else mount();
  return { add, flush, file, read, write, on: () => !!get(TK) };
})();
