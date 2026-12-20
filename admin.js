(async () => {
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)];
  const SESS = "nrh_sess",
    LOCK = "nrh_lock";
  let items = [],
    auth,
    view = "dash",
    fc = "all",
    fq = "",
    draft = null;

  /* ---------- helpers ---------- */
  let tt;
  function toast(m, bad) {
    const t = $("#toast");
    t.textContent = m;
    t.className = "show" + (bad ? " bad" : "");
    clearTimeout(tt);
    tt = setTimeout(() => (t.className = ""), 2600);
  }
  function save() {
    if (!store.set(KEY, items)) {
      toast("Storage is full. Remove some photos or export your menu.", true);
      return false;
    }
    return true;
  }
  function log(m) {
    const l = store.get(LOG, []);
    l.unshift({ t: Date.now(), m });
    store.set(LOG, l.slice(0, 40));
  }
  function ask(msg) {
    $("#cm").textContent = msg;
    return new Promise((ok) => {
      const d = $("#cf");
      d.onclose = () => ok(d.returnValue == "yes");
      d.showModal();
    });
  }
  const ago = (t) => {
    const s = (Date.now() - t) / 1000;
    return s < 60 ? "just now" : s < 3600 ? Math.floor(s / 60) + " min ago" : s < 86400 ? Math.floor(s / 3600) + " h ago" : Math.floor(s / 86400) + " d ago";
  };
  const thumb = (d) => (d.img ? `<img src="${d.img}" alt="" />` : d.emoji);
  const catOpts = (sel) => Object.entries(CATS).map(([k, v]) => `<option value="${k}"${k == sel ? " selected" : ""}>${v}</option>`).join("");
  const shown = () => items.filter((d) => (fc == "all" || d.cat == fc) && (d.name + " " + d.desc).toLowerCase().includes(fq));
  const chips = () =>
    `<div class="tabs">` +
    [["all", "All"], ...Object.entries(CATS)].map(([k, v]) => `<button class="tab${fc == k ? " on" : ""}" data-fc="${k}">${v}</button>`).join("") +
    `</div>`;

  // shrink uploaded photos so they fit in browser storage
  function fit(file, max = 720) {
    return new Promise((ok, no) => {
      const r = new FileReader();
      r.onerror = no;
      r.onload = () => {
        const i = new Image();
        i.onerror = no;
        i.onload = () => {
          const k = Math.min(1, max / Math.max(i.width, i.height)),
            c = document.createElement("canvas");
          c.width = Math.round(i.width * k);
          c.height = Math.round(i.height * k);
          const x = c.getContext("2d");
          x.fillStyle = "#fff";
          x.fillRect(0, 0, c.width, c.height);
          x.drawImage(i, 0, 0, c.width, c.height);
          ok(c.toDataURL("image/jpeg", 0.8));
        };
        i.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  /* ---------- 1 · login ---------- */
  auth = store.get(AUTH, null);
  if (!auth) {
    const salt = uid() + uid();
    auth = { user: "admin", salt, hash: await sha(salt + "neon1234"), changed: false };
    store.set(AUTH, auth);
  }
  $("#eye").onclick = () => {
    const p = $("#lp");
    p.type = p.type == "password" ? "text" : "password";
  };
  $("#lf").onsubmit = async (e) => {
    e.preventDefault();
    const lk = store.get(LOCK, { n: 0, until: 0 }),
      er = $("#le");
    if (Date.now() < lk.until) {
      er.textContent = `Too many attempts. Try again in ${Math.ceil((lk.until - Date.now()) / 1000)}s.`;
      return;
    }
    const ok = $("#lu").value.trim() == auth.user && (await sha(auth.salt + $("#lp").value)) == auth.hash;
    if (ok) {
      store.set(LOCK, { n: 0, until: 0 });
      sessionStorage.setItem(SESS, "1");
      $("#lp").value = "";
      er.textContent = "";
      start();
    } else {
      lk.n++;
      if (lk.n >= 5) {
        lk.n = 0;
        lk.until = Date.now() + 60000;
      }
      store.set(LOCK, lk);
      er.textContent = "Wrong username or password.";
    }
  };
  $("#out").onclick = () => {
    sessionStorage.removeItem(SESS);
    location.reload();
  };

  async function start() {
    items = await loadMenu();
    $("#login").hidden = true;
    $("#app").hidden = false;
    show("dash");
  }
  if (sessionStorage.getItem(SESS) == "1") start();

  $("#side").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) {
      fq = "";
      show(b.dataset.v);
    }
  };
  function show(v) {
    view = v;
    $$("#side button").forEach((b) => b.classList.toggle("on", b.dataset.v == v));
    V[v]();
  }
  const V = { dash, menu, price, img, avail, set };

  /* ---------- 2 · dashboard ---------- */
  function dash() {
    const av = items.filter((d) => d.avail).length,
      off = items.length - av,
      avg = items.length ? Math.round(items.reduce((s, d) => s + d.price, 0) / items.length) : 0,
      st = store.get(STAT, { views: 0, orders: {} }),
      oc = Object.values(st.orders).reduce((a, b) => a + b, 0),
      noimg = items.filter((d) => !d.img).length,
      mx = Math.max(1, ...Object.keys(CATS).map((k) => items.filter((d) => d.cat == k).length)),
      top = items
        .filter((d) => st.orders[d.id])
        .sort((a, b) => st.orders[b.id] - st.orders[a.id])
        .slice(0, 5),
      lg = store.get(LOG, []).slice(0, 8),
      al = [];
    if (!auth.changed) al.push(`<div class="alert bad">🔐 You are still using the default password. Change it in <b>Settings</b>.</div>`);
    if (off) al.push(`<div class="alert">⏸️ Sold out right now: ${items.filter((d) => !d.avail).map((d) => esc(d.name)).join(", ")}</div>`);
    if (noimg) al.push(`<div class="alert">🖼️ ${noimg} ${noimg == 1 ? "dish has" : "dishes have"} no photo yet. Add some in <b>Images</b>.</div>`);

    $("#pane").innerHTML = `
      <div class="head"><span class="tag">Overview</span><h2>Dashboard</h2></div>
      ${al.join("")}
      <div class="kpis">
        <div class="kpi"><b>${items.length}</b><span>Dishes on menu</span></div>
        <div class="kpi"><b>${av}</b><span>Available</span></div>
        <div class="kpi hot"><b>${off}</b><span>Sold out</span></div>
        <div class="kpi gold"><b>${money(avg)}</b><span>Average price</span></div>
        <div class="kpi"><b>${st.views}</b><span>Menu views*</span></div>
        <div class="kpi"><b>${oc}</b><span>Items sent to WhatsApp*</span></div>
      </div>
      <div class="cols">
        <div class="panel"><h3>Dishes by category</h3><div class="bars">
          ${Object.entries(CATS).map(([k, v]) => {
            const all = items.filter((d) => d.cat == k),
              on = all.filter((d) => d.avail).length;
            return `<div class="bar"><span>${v}</span><i><u style="width:${(all.length / mx) * 100}%"></u></i><em>${on}/${all.length}</em></div>`;
          }).join("")}
        </div><p class="mut" style="margin-top:12px;font-size:.8rem">available / total</p></div>
        <div class="panel"><h3>Most ordered*</h3>
          ${top.length ? `<ul class="feed">${top.map((d) => `<li><span>${d.emoji} ${esc(d.name)}</span><b>${st.orders[d.id]}×</b></li>`).join("")}</ul>` : `<p class="empty">No orders sent from the menu page yet.</p>`}
        </div>
      </div>
      <div class="panel"><h3>Recent changes</h3>
        ${lg.length ? `<ul class="feed">${lg.map((l) => `<li><span>${esc(l.m)}</span><time>${ago(l.t)}</time></li>`).join("")}</ul>` : `<p class="empty">Nothing yet. Your edits will show up here.</p>`}
      </div>
      <p class="mut" style="font-size:.8rem">* Counted in this browser only. A real online visitor count needs a server or analytics tool.</p>`;
  }

  /* ---------- 3 · menu management ---------- */
  function menu() {
    $("#pane").innerHTML = `
      <div class="head"><span class="tag">Add · edit · delete</span><h2>Menu management</h2></div>
      <div class="tool">${chips()}</div>
      <div class="tool"><input type="search" id="fs" placeholder="Search dishes…" value="${esc(fq)}" aria-label="Search dishes" /><button class="btn b1 sp" id="add">＋ Add dish</button></div>
      <div class="list" id="list"></div>`;
    drawMenu();
    $("#fs").oninput = (e) => {
      fq = e.target.value.trim().toLowerCase();
      drawMenu();
    };
    $("#add").onclick = () => openDish();
  }
  function drawMenu() {
    const l = shown();
    $("#list").innerHTML = l.length
      ? l.map((d) => `<div class="item${d.avail ? "" : " off"}"><div class="thumb">${thumb(d)}</div>
          <div><h3>${esc(d.name)}</h3><small>${CATS[d.cat]} · <span class="cur">${money(d.price)}</span> · <span class="pill${d.avail ? "" : " no"}">${d.avail ? "Available" : "Sold out"}</span></small><small>${esc(d.desc)}</small></div>
          <div class="btns"><button class="btn b2" data-e="${d.id}">Edit</button><button class="btn danger" data-x="${d.id}">Delete</button></div></div>`).join("")
      : `<p class="empty">No dishes found.</p>`;
  }
  function openDish(d) {
    draft = d ? { ...d } : { id: uid(), emoji: "🍜", name: "", cat: Object.keys(CATS).includes(fc) ? fc : "ramen", desc: "", price: "", avail: true, img: "" };
    $("#dt").textContent = d ? "Edit dish" : "Add dish";
    $("#dc").innerHTML = catOpts(draft.cat);
    $("#de").value = draft.emoji;
    $("#dn").value = draft.name;
    $("#dd").value = draft.desc;
    $("#dp").value = draft.price;
    $("#da").checked = draft.avail;
    $("#dth").innerHTML = thumb(draft);
    $("#dlg").showModal();
  }
  $("#dfile").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      draft.img = await fit(f);
      $("#dth").innerHTML = thumb(draft);
    } catch (x) {
      toast("Could not read that image.", true);
    }
    e.target.value = "";
  };
  $("#drm").onclick = () => {
    draft.img = "";
    $("#dth").innerHTML = thumb(draft);
  };
  $("#dx").onclick = () => $("#dlg").close();
  $("#df").onsubmit = (e) => {
    e.preventDefault();
    const nd = normalize({ ...draft, emoji: $("#de").value.trim(), name: $("#dn").value.trim(), cat: $("#dc").value, desc: $("#dd").value.trim(), price: $("#dp").value, avail: $("#da").checked });
    const i = items.findIndex((x) => x.id == nd.id),
      prev = items.slice();
    if (i < 0) items.push(nd);
    else items[i] = nd;
    if (!save()) {
      items = prev;
      return;
    }
    log((i < 0 ? "Added " : "Edited ") + nd.name);
    toast(i < 0 ? "Dish added" : "Dish updated");
    $("#dlg").close();
    show(view);
  };

  /* ---------- 4 · price management ---------- */
  function price() {
    $("#pane").innerHTML = `
      <div class="head"><span class="tag">Update food prices</span><h2>Price management</h2></div>
      <div class="tool">${chips()}</div>
      <div class="tool"><input type="search" id="fs" placeholder="Search dishes…" value="${esc(fq)}" aria-label="Search dishes" />
        <span class="pin sp"><span>Change shown by</span><input id="pct" type="number" step="1" placeholder="%" style="width:90px" aria-label="Percent change" /><button class="btn b2" id="apct">Apply</button></span></div>
      <div class="list" id="list"></div>
      <div class="savebar" id="sb" hidden><span id="sbt"></span><button class="btn b1" id="sbs">Save prices</button></div>`;
    drawPrice();
    $("#fs").oninput = (e) => {
      fq = e.target.value.trim().toLowerCase();
      drawPrice();
    };
    $("#apct").onclick = () => {
      const p = parseFloat($("#pct").value);
      if (!p) return toast("Enter a percentage like 10 or -5", true);
      $$("#list input").forEach((i) => {
        i.value = Math.max(0, Math.round(i.dataset.o * (1 + p / 100)));
        i.dispatchEvent(new Event("input"));
      });
    };
    $("#sbs").onclick = () => {
      const prev = JSON.stringify(items);
      let n = 0;
      $$("#list input.dirty").forEach((i) => {
        const d = items.find((x) => x.id == i.dataset.id),
          v = Math.max(0, Math.round(+i.value) || 0);
        if (d && d.price != v) {
          log(`Price of ${d.name}: ${money(d.price)} → ${money(v)}`);
          d.price = v;
          n++;
        }
      });
      if (!save()) {
        items = JSON.parse(prev);
        return;
      }
      toast(n + (n == 1 ? " price updated" : " prices updated"));
      drawPrice();
    };
  }
  function drawPrice() {
    const l = shown();
    $("#list").innerHTML = l.length
      ? l.map((d) => `<div class="item"><div class="thumb">${thumb(d)}</div><div><h3>${esc(d.name)}</h3><small>${CATS[d.cat]} · now <span class="cur">${money(d.price)}</span></small></div>
          <label class="pin"><span>₹</span><input type="number" min="0" step="1" value="${d.price}" data-id="${d.id}" data-o="${d.price}" aria-label="Price of ${esc(d.name)}" /></label></div>`).join("")
      : `<p class="empty">No dishes found.</p>`;
    dirty();
  }
  function dirty() {
    const n = $$("#list input.dirty").length;
    if ($("#sb")) {
      $("#sb").hidden = !n;
      $("#sbt").textContent = n + (n == 1 ? " unsaved change" : " unsaved changes");
    }
  }

  /* ---------- 5 · image management ---------- */
  function img() {
    $("#pane").innerHTML = `
      <div class="head"><span class="tag">Upload food photos</span><h2>Image management</h2></div>
      <div class="tool">${chips()}</div>
      <p class="mut" style="margin-bottom:16px">Photos are resized automatically. Wide, well-lit shots from above look best.</p>
      <div class="tiles" id="list"></div>`;
    drawImg();
  }
  function drawImg() {
    $("#list").innerHTML = shown()
      .map((d) => `<div class="tile"><div class="ph">${thumb(d)}</div><div class="bd"><h3>${esc(d.name)}</h3>
        <label class="btn b2" style="cursor:pointer">📷 ${d.img ? "Replace" : "Upload"} photo<input type="file" accept="image/*" hidden data-up="${d.id}" /></label>
        ${d.img ? `<button class="btn danger" data-rm="${d.id}">Remove photo</button>` : ""}</div></div>`).join("");
  }

  /* ---------- 6 · availability ---------- */
  function avail() {
    $("#pane").innerHTML = `
      <div class="head"><span class="tag">Enable / disable dishes</span><h2>Availability</h2></div>
      <div class="tool">${chips()}</div>
      <div class="tool"><span class="mut">Switch a dish off and it shows as “Sold out” on the menu card.</span>
        <span class="btns sp"><button class="btn b2" data-all="1">All on</button><button class="btn b2" data-all="0">All off</button></span></div>
      <div class="list" id="list"></div>`;
    drawAvail();
  }
  function drawAvail() {
    $("#list").innerHTML = shown()
      .map((d) => `<div class="item${d.avail ? "" : " off"}"><div class="thumb">${thumb(d)}</div><div><h3>${esc(d.name)}</h3><small>${CATS[d.cat]} · ${money(d.price)}</small></div>
        <label class="sw"><input type="checkbox" data-av="${d.id}" ${d.avail ? "checked" : ""} aria-label="${esc(d.name)} available" /><i></i></label></div>`).join("");
  }

  /* ---------- settings ---------- */
  function set() {
    $("#pane").innerHTML = `
      <div class="head"><span class="tag">Owner account · backup</span><h2>Settings</h2></div>
      <form class="panel" id="pf"><h3>Change login</h3>
        <label>Username<input id="nu" value="${esc(auth.user)}" required autocomplete="username" /></label>
        <label>Current password<input id="op" type="password" required autocomplete="current-password" /></label>
        <label>New password (min 8 characters)<input id="np" type="password" minlength="8" required autocomplete="new-password" /></label>
        <button class="btn b1">Update login</button></form>
      <div class="panel"><h3>Backup &amp; publish</h3>
        <p class="mut" style="margin-bottom:14px">Changes are saved in this browser. Download <b>menu.json</b> and upload it next to menu.html so every visitor sees your updates.</p>
        <div class="acts"><button class="btn b1" id="exp">⬇ Download menu.json</button>
        <label class="btn b2" style="cursor:pointer">⬆ Import menu.json<input type="file" id="imp" accept="application/json,.json" hidden /></label></div></div>
      <div class="panel"><h3>Danger zone</h3><div class="acts">
        <button class="btn danger" id="rs">Reset menu to defaults</button><button class="btn danger" id="cs">Clear view &amp; order counts</button></div></div>`;
    $("#pf").onsubmit = async (e) => {
      e.preventDefault();
      if ((await sha(auth.salt + $("#op").value)) != auth.hash) return toast("Current password is wrong.", true);
      const salt = uid() + uid();
      auth = { user: $("#nu").value.trim() || "admin", salt, hash: await sha(salt + $("#np").value), changed: true };
      store.set(AUTH, auth);
      log("Login details changed");
      toast("Login updated");
      e.target.reset();
      $("#nu").value = auth.user;
    };
    $("#exp").onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(items)], { type: "application/json" }));
      a.download = "menu.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $("#imp").onchange = async (e) => {
      try {
        const j = JSON.parse(await e.target.files[0].text());
        if (!Array.isArray(j) || !j.length) throw 0;
        items = j.map(normalize);
        if (save()) {
          log("Imported menu file");
          toast(items.length + " dishes imported");
        }
      } catch (x) {
        toast("That file isn't a valid menu.json", true);
      }
    };
    $("#rs").onclick = async () => {
      if (!(await ask("This replaces your whole menu with the 8 starter dishes."))) return;
      items = DEFAULTS.map(normalize);
      if (save()) {
        log("Menu reset to defaults");
        toast("Menu reset");
      }
    };
    $("#cs").onclick = async () => {
      if (await ask("Menu view and order counts will go back to zero.")) {
        store.set(STAT, { views: 0, orders: {} });
        toast("Counts cleared");
      }
    };
  }

  /* ---------- shared click / input handling ---------- */
  const pane = $("#pane");
  pane.addEventListener("click", async (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.fc) {
      fc = t.dataset.fc;
      return show(view);
    }
    if (t.dataset.e) return openDish(items.find((x) => x.id == t.dataset.e));
    if (t.dataset.x) {
      const d = items.find((x) => x.id == t.dataset.x);
      if (await ask(`Delete “${d.name}” from the menu? This can't be undone.`)) {
        items = items.filter((x) => x != d);
        if (save()) {
          log("Deleted " + d.name);
          toast("Dish deleted");
        }
        drawMenu();
      }
    }
    if (t.dataset.rm) {
      const d = items.find((x) => x.id == t.dataset.rm);
      d.img = "";
      save();
      log("Removed photo of " + d.name);
      drawImg();
    }
    if (t.dataset.all) {
      const on = t.dataset.all == "1",
        l = shown();
      l.forEach((d) => (d.avail = on));
      if (save()) {
        log(`${on ? "Enabled" : "Disabled"} ${l.length} dishes`);
        toast(on ? "All shown dishes enabled" : "All shown dishes disabled");
      }
      drawAvail();
    }
  });
  pane.addEventListener("input", (e) => {
    const i = e.target;
    if (i.dataset.id) {
      i.classList.toggle("dirty", +i.value != +i.dataset.o);
      dirty();
    }
  });
  pane.addEventListener("change", async (e) => {
    const i = e.target;
    if (i.dataset.av) {
      const d = items.find((x) => x.id == i.dataset.av);
      d.avail = i.checked;
      if (save()) {
        log(`${d.name} ${d.avail ? "enabled" : "disabled"}`);
        toast(`${d.name} is now ${d.avail ? "available" : "sold out"}`);
      }
      i.closest(".item").classList.toggle("off", !d.avail);
    }
    if (i.dataset.up) {
      const d = items.find((x) => x.id == i.dataset.up),
        f = i.files[0];
      if (!f) return;
      try {
        const old = d.img;
        d.img = await fit(f);
        if (save()) {
          log("Photo uploaded for " + d.name);
          toast("Photo saved");
        } else d.img = old;
      } catch (x) {
        toast("Could not read that image.", true);
      }
      drawImg();
    }
  });
})();
