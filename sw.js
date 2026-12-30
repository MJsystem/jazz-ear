// 새 판을 먼저 받고, 3초 안에 안 오거나 인터넷이 없으면 저장해 둔 것을 내준다. 고친 판이 바로 보인다.
const V = "jazz-ear-v24";
const FILES = ["./", "index.html", "course.html", "scale.html", "ear.html", "course.css", "quiz.html", "drill.html", "voicing.html", "play.html", "solo.html", "solo-judge.js", "count/1.mp3", "count/2.mp3", "count/3.mp3", "count/4.mp3", "log.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).host === "api.github.com") return; // 비공개 저장소의 곡은 play.html 과 solo.html 이 따로 넣어 둔다
  const mine = new URL(e.request.url).origin === location.origin;
  const net = (mine ? fetch(e.request.url, { cache: "no-cache" }) : fetch(e.request)).then((res) => {
    if (res.ok || res.type === "opaque") {
      const copy = res.clone();
      e.waitUntil(caches.open(V).then((c) => c.put(e.request, copy)));
    }
    return res;
  });
  e.respondWith(
    caches.match(e.request, { ignoreSearch: mine }).then((hit) => {
      if (!hit) return net;
      if (!mine) return net.catch(() => {}), hit;
      return Promise.race([net.catch(() => hit), new Promise((r) => setTimeout(() => r(hit), 3000))]);
    }),
  );
});
