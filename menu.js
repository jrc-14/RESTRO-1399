(async () => {
  const $ = (s) => document.querySelector(s);
  const items = await loadMenu();
  const cart = {};
  let cat = "all",
    q = "";

  // count a page view (this browser only)
  const st = store.get(STAT, { views: 0, orders: {} });
  st.views++;
  store.set(STAT, st);

  $("#tabs").innerHTML =
    `<button class="tab on" data-c="all">All</button>` +
    Object.entries(CATS)
      .map(([k, v]) => `<button class="tab" data-c="${k}">${v}</button>`)
      .join("");

  function card(d) {
    const n = cart[d.id] || 0;
    const ctl = !d.avail
      ? `<span class="na">Unavailable</span>`
      : n
        ? `<span class="qty"><button data-a="-" data-id="${d.id}" aria-label="Remove one ${esc(d.name)}">−</button><b>${n}</b><button data-a="+" data-id="${d.id}" aria-label="Add one ${esc(d.name)}">+</button></span>`
        : `<button class="add" data-a="+" data-id="${d.id}">Add</button>`;
    return `<article class="dish${d.avail ? "" : " off"}">
      <div class="ph">${d.img ? `<img src="${d.img}" alt="${esc(d.name)}" loading="lazy" />` : `<span class="e">${d.emoji}</span>`}${d.avail ? "" : `<b class="so">Sold out</b>`}</div>
      <div class="bd"><h3>${esc(d.name)}</h3><p>${esc(d.desc)}</p>
      <div class="row"><span class="pr">${money(d.price)}</span>${ctl}</div></div>
    </article>`;
  }

  function draw() {
    const list = items.filter(
      (d) => (cat == "all" || d.cat == cat) && (d.name + " " + d.desc).toLowerCase().includes(q),
    );
    const out = Object.entries(CATS)
      .map(([k, label]) => {
        const g = list.filter((d) => d.cat == k);
        return g.length
          ? `<div class="cat"><h2>${label}</h2><span>${g.length} ${g.length == 1 ? "dish" : "dishes"}</span></div><div class="grid">${g.map(card).join("")}</div>`
          : "";
      })
      .join("");
    $("#menu").innerHTML = out || `<p class="none">Nothing matches “${esc(q)}”. Try another word.</p>`;
    bar();
  }

  function bar() {
    const ids = Object.keys(cart).filter((id) => cart[id] > 0);
    $("#cartbar").hidden = !ids.length;
    if (!ids.length) return;
    let qty = 0,
      total = 0,
      lines = [];
    ids.forEach((id) => {
      const d = items.find((x) => x.id == id);
      if (!d) return;
      qty += cart[id];
      total += cart[id] * d.price;
      lines.push(`${cart[id]} × ${d.name} – ${money(cart[id] * d.price)}`);
    });
    $("#cartinfo").innerHTML = `${qty} ${qty == 1 ? "item" : "items"}<small>Total ${money(total)}</small>`;
    $("#send").href = `https://wa.me/${PHONE}?text=${encodeURIComponent(
      `Hi ${NAME}! I'd like to order:\n${lines.join("\n")}\nTotal: ${money(total)}`,
    )}`;
  }

  $("#menu").addEventListener("click", (e) => {
    const b = e.target.closest("[data-a]");
    if (!b) return;
    const id = b.dataset.id;
    cart[id] = Math.max(0, (cart[id] || 0) + (b.dataset.a == "+" ? 1 : -1));
    if (!cart[id]) delete cart[id];
    draw();
  });
  $("#tabs").addEventListener("click", (e) => {
    const t = e.target.closest(".tab");
    if (!t) return;
    cat = t.dataset.c;
    document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("on", x == t));
    draw();
  });
  $("#q").addEventListener("input", (e) => {
    q = e.target.value.trim().toLowerCase();
    draw();
  });
  $("#clear").onclick = () => {
    for (const k in cart) delete cart[k];
    draw();
  };
  $("#send").addEventListener("click", () => {
    // remember which dishes were ordered (shows on the admin dashboard)
    const s = store.get(STAT, { views: 0, orders: {} });
    Object.keys(cart).forEach((id) => (s.orders[id] = (s.orders[id] || 0) + cart[id]));
    store.set(STAT, s);
  });
  $("#print").onclick = () => window.print();
  draw();
})();
