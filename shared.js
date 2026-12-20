// ✏️ Same details as script.js
const PHONE = "919999999999",
  NAME = "Neon Ramen House";

const KEY = "nrh_menu_v1", // menu items
  AUTH = "nrh_auth_v1", // admin login (salted hash)
  STAT = "nrh_stats_v1", // views + order clicks (this browser only)
  LOG = "nrh_log_v1"; // recent admin activity

const CATS = { ramen: "Ramen", sushi: "Sushi", bites: "Bites", drinks: "Drinks" };

const DEFAULTS = [
  ["🍜", "Tonkotsu Ramen", "ramen", "Creamy pork broth, chashu, egg", 399],
  ["🌶️", "Spicy Miso Ramen", "ramen", "Fiery miso, corn, butter", 379],
  ["🍣", "Salmon Nigiri (4)", "sushi", "Silky salmon on seasoned rice", 349],
  ["🐉", "Dragon Roll", "sushi", "Prawn tempura, avocado, eel sauce", 429],
  ["🥟", "Pork Gyoza", "bites", "Pan-seared, crisp-bottomed", 199],
  ["🐙", "Takoyaki", "bites", "Crispy balls, bonito flakes", 229],
  ["🍵", "Matcha Latte", "drinks", "Whisked ceremonial matcha", 149],
  ["🥤", "Iced Ramune", "drinks", "Fizzy Japanese soda marble", 119],
].map((d, i) => ({
  id: "d" + (i + 1),
  emoji: d[0],
  name: d[1],
  cat: d[2],
  desc: d[3],
  price: d[4],
  avail: true,
  img: "",
}));

const store = {
  get(k, f) {
    try {
      const v = JSON.parse(localStorage.getItem(k));
      return v == null ? f : v;
    } catch (e) {
      return f;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch (e) {
      return false;
    }
  },
};

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const money = (n) => "₹" + Number(n).toLocaleString("en-IN");
const uid = () => Math.random().toString(36).slice(2, 10);

function normalize(d) {
  return {
    id: d.id || uid(),
    emoji: d.emoji || "🍽️",
    name: String(d.name || "Untitled dish"),
    cat: CATS[d.cat] ? d.cat : "bites",
    desc: String(d.desc || ""),
    price: Math.max(0, Math.round(Number(d.price)) || 0),
    avail: d.avail !== false,
    img: typeof d.img === "string" ? d.img : "",
  };
}

// Order of preference: this browser's saved menu → menu.json next to the page → built-in defaults
async function loadMenu() {
  const saved = store.get(KEY, null);
  if (Array.isArray(saved)) return saved.map(normalize);
  try {
    const r = await fetch("menu.json", { cache: "no-store" });
    if (r.ok) {
      const j = await r.json();
      if (Array.isArray(j)) return j.map(normalize);
    }
  } catch (e) {}
  return DEFAULTS.map(normalize);
}

async function sha(s) {
  if (window.crypto && crypto.subtle) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  let h = 5381; // fallback for very old browsers
  for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
  return "f" + (h >>> 0).toString(16);
}
