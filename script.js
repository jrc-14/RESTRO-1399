// ✏️ EDIT THESE with your real details
// PHONE and NAME are now set at the top of shared.js
const EMAIL = "hello@neonramen.example",
  DEST = "Agartala, Tripura, India";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const wa = (t) => `https://wa.me/${PHONE}?text=${encodeURIComponent(t)}`,
  tel = `tel:+${PHONE}`;
$("#heroWa").href = wa(`Hi ${NAME}! I'd like to order.`);
$("#fabWa").href = wa(`Hi ${NAME}! I have a question.`);
$("#fabCall").href = tel;
$("#fCall").href = tel;
$("#phTxt").href = tel;
$("#phTxt").textContent =
  "+" + PHONE.replace(/^(\d{2})(\d{5})(\d+)/, "$1 $2 $3");
$("#emTxt").href = "mailto:" + EMAIL;
$("#emTxt").textContent = EMAIL;
function upd() {
  const n = $("#nm").value.trim() || "a guest",
    g = $("#gs").value || "-",
    m = $("#ms").value.trim() || "(no extra details)",
    b = `Hello ${NAME},\nName: ${n}\nGuests/Qty: ${g}\nMessage: ${m}`;
  $("#fWa").href = wa(b);
  $("#fMail").href =
    `mailto:${EMAIL}?subject=${encodeURIComponent("Table booking / order – " + n)}&body=${encodeURIComponent(b)}`;
}
["#nm", "#gs", "#ms"].forEach((s) => $(s).addEventListener("input", upd));
upd();
// directions
let mode = "driving";
function dir() {
  const o = $("#from").value.trim(),
    d = encodeURIComponent(DEST);
  $("#gdir").href =
    `https://www.google.com/maps/dir/?api=1&destination=${d}&travelmode=${mode}` +
    (o ? `&origin=${encodeURIComponent(o)}` : "");
  $("#gmap").href = `https://www.google.com/maps/search/?api=1&query=${d}`;
  $("#amap").href =
    `https://maps.apple.com/?daddr=${d}&dirflg=${mode == "walking" ? "w" : mode == "transit" ? "r" : "d"}`;
}
$("#chips").onclick = (e) => {
  const c = e.target.closest(".chip");
  if (!c) return;
  mode = c.dataset.m;
  $$(".chip").forEach((x) => x.classList.toggle("on", x == c));
  dir();
};
$("#from").addEventListener("input", dir);
dir();
// mobile menu
const nv = $("#nav"),
  bg = $("#burger");
bg.onclick = () => {
  const o = nv.classList.toggle("open");
  bg.textContent = o ? "✕" : "☰";
  bg.setAttribute("aria-expanded", o);
};
$$("nav ul a").forEach(
  (a) =>
    (a.onclick = () => {
      nv.classList.remove("open");
      bg.textContent = "☰";
    }),
);
// split title letters (live drop-in)
(function () {
  let i = 0;
  $("#ttl").childNodes.forEach((n) => {
    if (n.nodeType == 3) {
      const f = document.createDocumentFragment();
      [...n.textContent].forEach((ch) => {
        const s = document.createElement("span");
        s.textContent = ch == " " ? " " : ch;
        s.style.setProperty("--i", i++);
        f.append(s);
      });
      n.replaceWith(f);
    } else {
      const t = n.textContent;
      n.textContent = "";
      [...t].forEach((ch) => {
        const s = document.createElement("span");
        s.textContent = ch;
        s.style.setProperty("--i", i++);
        n.append(s);
      });
    }
  });
})();
// marquee
$("#mq").innerHTML = Array(8)
  .fill(
    ["RAMEN", "SUSHI", "GYOZA", "TAKOYAKI", "MATCHA", "ラーメン"]
      .map((w) => `<span style="margin:0 24px">${w} ◆</span>`)
      .join(""),
  )
  .join("");
// journey panels
const J = [
  ["🍖", "Simmer the broth", "18 hours of pork bones and kombu."],
  ["🍜", "Pull the noodles", "Fresh every morning, firm and springy."],
  ["🥚", "Top it right", "Chashu, ajitama egg, nori and scallions."],
  ["😋", "Slurp loudly", "It’s polite. Eat while it’s hot!"],
];
$("#tk").innerHTML = J.map(
  (j, i) =>
    `<div class="pn" data-n="0${i + 1}"><span class="e" style="animation-delay:-${i}s">${j[0]}</span><div><h3>${j[1]}</h3><p>${j[2]}</p></div></div>`,
).join("");
// menu: reads the dishes saved in the admin panel (or menu.json)
async function buildMenu() {
  const D = await loadMenu();
  $("#grid").innerHTML = D.map(
    (d, i) =>
      `<div class="dish rv${d.avail ? "" : " off"}" data-c="${d.cat}" style="--d:${(i % 4) * 0.1}s">${
        d.img
          ? `<img class="im" src="${d.img}" alt="${esc(d.name)}" loading="lazy">`
          : `<span class="e">${d.emoji}</span>`
      }<h3>${esc(d.name)}</h3><p>${esc(d.desc)}</p><div class="row"><span class="pr">${money(d.price)}</span>${
        d.avail
          ? `<a target="_blank" rel="noopener" href="${wa("Hi! I'd like to order: " + d.name)}">Order ›</a>`
          : `<span class="so">Sold out</span>`
      }</div></div>`,
  ).join("");
  $("#tabs").onclick = (e) => {
    const t = e.target.closest(".tab");
    if (!t) return;
    $$(".tab").forEach((x) => x.classList.toggle("on", x == t));
    $$(".dish").forEach((d) =>
      d.classList.toggle("hide", t.dataset.c != "all" && d.dataset.c != t.dataset.c),
    );
  };
  // 3D tilt on pointer / touch-drag
  $$(".dish").forEach((c) => {
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5;
      c.style.transform = `rotateY(${x * 18}deg) rotateX(${-y * 18}deg)`;
    });
    ["pointerleave", "pointerup", "pointercancel"].forEach((ev) =>
      c.addEventListener(ev, () => (c.style.transform = "")),
    );
    io.observe(c);
  });
}
// reveal + rings + counters
const io = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      io.unobserve(e.target);
      const b = e.target.querySelector("[data-n]");
      if (b) {
        const n = +b.dataset.n,
          t0 = performance.now(),
          rg = b.parentElement;
        (function s(t) {
          const p = Math.min((t - t0) / 1600, 1),
            v = n * (1 - Math.pow(1 - p, 3));
          b.textContent = Math.round(v);
          rg.style.setProperty("--v", v);
          if (p < 1) requestAnimationFrame(s);
        })(t0);
      }
    }),
  { threshold: 0.2 },
);
$$(".rv").forEach((el) => io.observe(el));
buildMenu();
// scroll: progress bar, nav, horizontal journey scrubbing
const hs = $("#hs"),
  tk = $("#tk");
function size() {
  hs.style.height = tk.scrollWidth - innerWidth + innerHeight + 60 + "px";
  sc();
}
function sc() {
  const y = scrollY,
    h = document.documentElement.scrollHeight - innerHeight;
  $("#bar").style.width = (y / h) * 100 + "%";
  nv.classList.toggle("s", y > 40);
  $$(".rv:not(.in)").forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight * 0.92)
      el.classList.add("in");
  });
  const r = hs.getBoundingClientRect(),
    p = cl(-r.top / (r.height - innerHeight));
  tk.style.transform = `translateX(${-p * (tk.scrollWidth - innerWidth + 40)}px)`;
  $("#nd").style.strokeDashoffset = 1 - p;
  $("#cnt").textContent = "0" + (Math.min(3, Math.floor(p * 4)) + 1) + "/04";
}
addEventListener("scroll", sc, { passive: true });
addEventListener("resize", size);
addEventListener("load", size);
size();
// live: falling sakura petals
const cv = $("#fx"),
  cx = cv.getContext("2d");
let W,
  H,
  P = [];
function rs() {
  W = cv.width = cv.offsetWidth;
  H = cv.height = cv.offsetHeight;
}
addEventListener("resize", rs);
rs();
const mk = (top) => ({
  x: Math.random() * W,
  y: top ? -10 : Math.random() * H,
  s: Math.random() * 7 + 4,
  v: Math.random() * 1 + 0.5,
  w: Math.random() * 2,
  a: Math.random() * 6,
  c: Math.random() < 0.7 ? "#ff7ab8" : "#19e3ff",
});
for (let i = 0; i < (innerWidth < 760 ? 22 : 50); i++) P.push(mk());
(function loop() {
  if (scrollY > innerHeight * 1.2) {
    requestAnimationFrame(loop);
    return;
  }
  cx.clearRect(0, 0, W, H);
  P.forEach((p, i) => {
    p.y += p.v;
    p.a += 0.03;
    p.x += Math.sin(p.a) * 0.8 + p.w * 0.2;
    if (p.y > H + 10) P[i] = mk(1);
    cx.save();
    cx.translate(p.x, p.y);
    cx.rotate(p.a);
    cx.fillStyle = p.c;
    cx.globalAlpha = 0.75;
    cx.shadowBlur = 8;
    cx.shadowColor = p.c;
    cx.beginPath();
    cx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, 7);
    cx.fill();
    cx.restore();
  });
  requestAnimationFrame(loop);
})();
