const CFG = {
  apiKey: "AIzaSyASvuyhGLcblkYWRuHhXOuIi2Gj6zYtzJU",
  authDomain: "chingame-ae1ce.firebaseapp.com",
  projectId: "chingame-ae1ce",
  appId: "1:691058862335:web:4f4597ec07c7a7245bc4ca"
};
const MAIN = false, SHOP = "main", B = "";
const bigMem = {};
const bigDB = new Promise(ok => {
  try {
    const r = indexedDB.open("shopBig", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
  } catch (e) { ok(null); }
});
const bigOp = async (k, v) => {
  const db = await bigDB; if (!db) return;
  try { const st = db.transaction("kv", "readwrite").objectStore("kv"); v === undefined ? st.delete(k) : st.put(v, k); } catch (e) {}
};
bigDB.then(db => {
  if (!db) return;
  const q = db.transaction("kv").objectStore("kv").openCursor();
  q.onsuccess = () => { const c = q.result; if (c) { if (!(c.key in bigMem)) bigMem[c.key] = c.value; c.continue(); } };
});
const LS = {
  get: k => { const key = k + "_" + SHOP; if (key in bigMem) return bigMem[key]; try { return localStorage.getItem(key); } catch (e) { return null; } },
  set: (k, v) => {
    const key = k + "_" + SHOP;
    try { localStorage.setItem(key, v); delete bigMem[key]; bigOp(key); }
    catch (e) { bigMem[key] = String(v); bigOp(key, String(v)); }
  }
};
{
  const t = LS.get("theme");
  if (t) document.documentElement.setAttribute("data-theme", t);
}
const OK = !!(window.firebase && CFG.projectId);
if (OK) firebase.initializeApp(CFG);
// โปรเจกต์ใหม่ ใช้ล็อกอิน Google อย่างเดียว (ข้อมูลร้านยังอยู่โปรเจกต์เดิม)
const LOGIN_CFG = {
  apiKey: "AIzaSyBFaYR6kFnFKVi63D0BsNaknWNMYpOxDm8",
  authDomain: "chincode-login.firebaseapp.com",
  projectId: "chincode-login",
  appId: "1:184628714343:web:1aaa806b6db4df6135edc2"
};
if (OK) firebase.initializeApp(LOGIN_CFG, "login");
const loginAuth = () => firebase.app("login").auth();
const R = OK ? firebase.firestore() : null;
if (R) {
  try {
    // เปิดแคชออฟไลน์ของ Firestore ช่วยให้คนเน็ตช้าเข้าเว็บได้เร็วขึ้นและข้อมูลไม่หาย
    R.enablePersistence({ synchronizeTabs: true }).catch(() => {});
  } catch (e) {}
}
const D = p => R.doc(B + p);
const C = c => R.collection(B + c);

const withTimeout = (p, ms = 25000, msg = "หมดเวลาเชื่อมต่อฐานข้อมูล (Timeout)") =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rs = () => Math.random().toString(36).substring(2, 10);
const shortId = () => Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
const sha = async (p, s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(p + s)))).map(x => x.toString(16).padStart(2, "0")).join("");
const fd = t => new Date(t).toLocaleString("th-TH");
const hx = (c, d) => /^#[0-9a-f]{6}$/i.test(c || "") ? c : d;
const lum = h => {
  const n = parseInt(h.slice(1), 16);
  const f = x => { x /= 255; return x <= .04 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; };
  return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255);
};
const redNote = (txt, title = "หมายเหตุ") => txt ? `<div class="note-red"><b class="nh">${esc(title)}</b>${esc(txt)}</div>` : "";
const safeUrl = u => /^https?:\/\//i.test(u || "") ? u.trim() : "";

let me = null, site = {}, products = [], reviews = [], assets = [], cart = [];
let anims = [];
let wal = { credits: 0, orders: [], editQuota: {}, transferredIn: [] };
let tops = [], keys = [], accts = [], wals = [], subadmins = [];
let legacyTplCache = {};
let tab = "", viewProdId = "", activeImgIdx = 0, activeEditorOrderId = null, activeEditorTransferred = false;
let codeFullscreen = false, busy = false, qs = "", curCat = "", unW = null, prevC = null, lastTp = 0, popShown = false;
let prodLoaded = false, prodErr = false;

try { me = JSON.parse(LS.get("sess") || "null"); } catch (e) {}
try { cart = JSON.parse(LS.get("cart") || "[]"); } catch (e) {}
let codeHist = []; try { codeHist = JSON.parse(LS.get("codehist") || "[]"); } catch (e) {}
const saveCodeHist = () => LS.set("codehist", JSON.stringify(codeHist));

const isMainAdm = () => me && me.role === "admin";
// คนช่วยทำสติกเกอร์อย่างเดียว ไม่นับเป็นแอดมิน
const isDecoHelper = () => !!me && me.role === "subadmin" && Array.isArray(me.perms) && me.perms.join() === "deco";
const isSubAdm = () => me && me.role === "subadmin" && !isDecoHelper();
const isAdm = () => isMainAdm() || isSubAdm();
const canDo = p => isMainAdm() || (p === "deco" && isDecoHelper()) || (isSubAdm() && Array.isArray(me.perms) && me.perms.includes(p));
const nm = () => (site.name || "").trim();
const saveCart = () => LS.set("cart", JSON.stringify(cart));

const getProdTplCode = p => {
  if (!p) return "";
  const direct = String(p.tpl || p.html || p.code || p.template || p.previewHtml || "").trim();
  if (direct) return direct;
  if (p.shareId && codeHist.length) {
    const hit = codeHist.find(x => x && x.id === p.shareId && x.code);
    if (hit) return String(hit.code).trim();
  }
  return "";
};
async function ensureProdCode(p) {
  if (!p) return "";
  let c = getProdTplCode(p);
  if (c) return c;
  if (OK && p.shareId) {
    try {
      const snap = await withTimeout(D("shares/" + p.shareId).get(), 15000);
      if (snap.exists && snap.data().html) {
        c = snap.data().html;
        p.tpl = c;
        if (isAdm() && canDo("prod") && p.id) D("products/" + p.id).update({ tpl: c }).catch(() => {});
        return c;
      }
    } catch (e) {}
  }
  return "";
}
const getRawPreviewSource = p => {
  if (!p) return "";
  return String(p.demoUrl || p.previewUrl || p.url || p.link || p.demoLink || "").trim();
};
const getProdDemoUrl = p => safeUrl(getRawPreviewSource(p));
const isTplProduct = p => {
  if (!p) return false;
  if (p.isTpl === false) return false;
  if (getProdTplCode(p) || getProdDemoUrl(p) || p.shareId) return true;
  return !!(p.isTpl || p.customizable || (p.tplFields && Object.keys(p.tplFields).length));
};

const PH_IMG = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="100%" height="100%" fill="#d9d9d4"/><text x="50%" y="50%" fill="#8a8a85" font-size="28" font-family="sans-serif" text-anchor="middle" dominant-baseline="middle">รูปตัวอย่าง</text></svg>');
function buildPreviewHtml(code, p) {
  if (!code) return "";
  const f = (p && p.tplFields) || {}, meta = f.meta || {};
  const mText = Array.isArray(meta.texts) ? meta.texts : [];
  const mImg = Array.isArray(meta.imgs) ? meta.imgs : [];
  const mVideo = Array.isArray(meta.videos) ? meta.videos : [];
  const mMusic = Array.isArray(meta.musics) ? meta.musics : [];
  const mLink = Array.isArray(meta.links) ? meta.links : [];
  const tc = Math.max(1, +(f.textCount || 0), mText.length, detectPlaceholderMax(code, "TEXT"));
  const ic = Math.max(1, +(f.imgCount || 0), mImg.length, detectPlaceholderMax(code, "IMG"));
  const vc = Math.max(1, +(f.videoCount || 0), mVideo.length, detectPlaceholderMax(code, "VIDEO"));
  const mc = Math.max(1, +(f.musicCount || 0), mMusic.length, detectPlaceholderMax(code, "MUSIC"));
  const lc = Math.max(1, +(f.linkCount || 0), mLink.length, detectPlaceholderMax(code, "LINK"));
  let out = code;
  out = replacePlaceholder(out, "TITLE", esc(meta.titleExample || (p && p.name) || "หัวข้อตัวอย่าง"));
  for (let i = 0; i < tc; i++) {
    const v = esc((mText[i] && mText[i].example) || "ข้อความตัวอย่าง");
    if (i === 0) out = replacePlaceholder(out, "TEXT", v);
    out = replacePlaceholder(out, "TEXT_" + (i + 1), v);
  }
  for (let i = 0; i < ic; i++) {
    const ex = mImg[i] && safeUrl(mImg[i].example);
    const v = ex || PH_IMG;
    if (i === 0) out = replacePlaceholder(out, "IMG", v);
    out = replacePlaceholder(out, "IMG_" + (i + 1), v);
  }
  for (let i = 0; i < vc; i++) {
    const v = safeUrl((mVideo[i] && mVideo[i].example) || meta.videoExample) || "";
    if (i === 0) out = replacePlaceholder(out, "VIDEO", v);
    out = replacePlaceholder(out, "VIDEO_" + (i + 1), v);
  }
  for (let i = 0; i < mc; i++) {
    const v = safeUrl((mMusic[i] && mMusic[i].example) || meta.musicExample) || "";
    if (i === 0) out = replacePlaceholder(out, "MUSIC", v);
    out = replacePlaceholder(out, "MUSIC_" + (i + 1), v);
  }
  out = replacePlaceholder(out, "COLOR", "#0f766e");
  for (let i = 0; i < lc; i++) {
    const v = safeUrl((mLink[i] && mLink[i].example) || meta.linkExample) || "#";
    if (i === 0) out = replacePlaceholder(out, "LINK", v);
    out = replacePlaceholder(out, "LINK_" + (i + 1), v);
  }
  return out;
}

function say(m, ok) {
  if ([...$("#tw").children].some(x => x.textContent === String(m))) return;
  const t = document.createElement("div");
  t.className = "ts" + (ok ? "" : " er");
  t.textContent = m;
  $("#tw").appendChild(t);
  setTimeout(() => t.remove(), 3200);
}
const ERR = e => e && (e.code == "permission-denied" ? "ไม่มีสิทธิ์เขียนฐานข้อมูล (ตรวจ Firestore Rules)" : e.message || e.code) || "ผิดพลาด";
const closeM = () => { $("#mo").innerHTML = ""; };
const modal = (h, cls = "") => {
  $("#mo").innerHTML = `<div class="ov" onclick="if(event.target==this)closeM()"><div class="md ${cls}">${h}</div></div>`;
};

const ICO = {
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  shop: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  doc: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  pal: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7" r="1"/><circle cx="16" cy="10" r="1"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
  wand: '<path d="M5 19L19 5M14 4v3M20 8h-3M4 9h3M7 4v3"/>',
  code: '<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-5.5A8 8 0 1 1 21 12z"/>',
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.4 12.2a2 2 0 0 0 2 1.6h9.2a2 2 0 0 0 2-1.5L22 7H6"/>',
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>'
};
const ico = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="22" height="22">${ICO[n] || ""}</svg>`;

function cut(c, tol) {
  const x = c.getContext("2d"), w = c.width, h = c.height, im = x.getImageData(0, 0, w, h), d = im.data;
  const r0 = d[0], g0 = d[1], b0 = d[2];
  const near = i => Math.abs(d[i] - r0) + Math.abs(d[i + 1] - g0) + Math.abs(d[i + 2] - b0) <= tol;
  const seen = new Uint8Array(w * h), st = [];
  const push = p => { if (!seen[p] && near(p * 4)) { seen[p] = 1; st.push(p); } };
  for (let i = 0; i < w; i++) { push(i); push((h - 1) * w + i); }
  for (let j = 0; j < h; j++) { push(j * w); push(j * w + w - 1); }
  while (st.length) {
    const p = st.pop(), X = p % w, Y = (p - X) / w;
    d[p * 4 + 3] = 0;
    if (X > 0) push(p - 1);
    if (X < w - 1) push(p + 1);
    if (Y > 0) push(p - w);
    if (Y < h - 1) push(p + w);
  }
  x.putImageData(im, 0, 0);
}
function pic(file, max, rm) {
  return new Promise((ok, no) => {
    const fr = new FileReader();
    fr.onload = () => {
      const i = new Image();
      i.onload = () => {
        try {
          const k = Math.min(1, max / Math.max(i.width, i.height));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(i.width * k));
          c.height = Math.max(1, Math.round(i.height * k));
          c.getContext("2d").drawImage(i, 0, 0, c.width, c.height);
          if (rm) cut(c, 90);
          ok(c.toDataURL(rm || max <= 300 ? "image/png" : "image/jpeg", .78));
        } catch (e) { no(e); }
      };
      i.onerror = () => no(Error("เปิดรูปไม่ได้"));
      i.src = fr.result;
    };
    fr.onerror = () => no(Error("อ่านไฟล์ไม่ได้"));
    fr.readAsDataURL(file);
  });
}

function toB64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s), a = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
  return a;
}
function minifyCode(s) {
  return s.replace(/<!--[\s\S]*?-->/g, "").split("\n").map(l => l.trim()).filter(Boolean).join("\n");
}
async function packCode(str) {
  let bytes = new TextEncoder().encode(str), pre = "r";
  if (window.CompressionStream) {
    const cs = new CompressionStream("deflate-raw"), w = cs.writable.getWriter();
    w.write(bytes); w.close();
    bytes = new Uint8Array(await new Response(cs.readable).arrayBuffer());
    pre = "z";
  }
  return pre + toB64(bytes);
}
async function unpackCode(s) {
  const pre = s.charAt(0);
  let bytes = fromB64(s.slice(1));
  if (pre === "z") {
    const ds = new DecompressionStream("deflate-raw"), w = ds.writable.getWriter();
    w.write(bytes); w.close();
    bytes = new Uint8Array(await new Response(ds.readable).arrayBuffer());
  }
  return new TextDecoder().decode(bytes);
}
async function createShortLink(html, title) {
  const base = location.origin + location.pathname;
  if (OK) {
    try {
      const id = shortId();
      await withTimeout(D("shares/" + id).set({ html, title: title || "", at: Date.now() }), 15000);
      return { url: base + "#p=" + id, mode: "firestore", id };
    } catch (e) {}
  }
  const url = base + "#" + await packCode(html);
  return { url, mode: "hash", id: "" };
}
function extractShareRef() {
  const q = new URLSearchParams(location.search).get("p");
  if (q) return { type: "p", val: q.trim() };
  const h = location.hash.replace(/^#/, "").trim();
  if (!h) return null;
  if (h.startsWith("p=")) return { type: "p", val: h.slice(2).trim() };
  if (h.charAt(0) === "j") return { type: "j", val: h.slice(1).trim() };
  return { type: "pack", val: h };
}
async function routeHash() {
  const ref = extractShareRef();
  if (!ref) { document.body.classList.remove("view"); return false; }
  document.body.classList.add("view");
  $("#vmsg").hidden = false;
  $("#vmsg").textContent = "กำลังโหลดหน้าเว็บ...";
  $("#vframe").hidden = true;
  try {
    let html = "";
    if (ref.type === "p") {
      if (!OK) throw Error("no db");
      const snap = await withTimeout(D("shares/" + ref.val).get(), 20000, "เชื่อมต่อฐานข้อมูลนานเกินไป");
      if (!snap.exists) throw Error("not found");
      html = snap.data().html || "";
    } else if (ref.type === "j") {
      const r = await withTimeout(fetch("https://jsonblob.com/api/jsonBlob/" + ref.val, { headers: { Accept: "application/json" } }), 20000);
      if (!r.ok) throw Error("blob");
      html = (await r.json()).h || "";
    } else {
      html = await unpackCode(ref.val);
    }
    if (!html) throw Error("empty");
    const m = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    if (m && m[1].trim()) document.title = m[1].trim();
    $("#vframe").srcdoc = html;
    $("#vframe").hidden = false;
    $("#vmsg").hidden = true;
  } catch (e) {
    $("#vmsg").innerHTML = `<div style="max-width:360px;margin:40px auto;padding:20px;border:1px solid #e6e6e1;border-radius:14px"><b style="color:#c62828;display:block;margin-bottom:6px">หมายเหตุ: เปิดลิงก์ไม่สำเร็จ</b>${esc(e.message || "ลิงก์อาจหมดอายุหรือถูกลบออกจากฐานข้อมูล")}<div style="margin-top:12px"><a href="${esc(location.origin + location.pathname)}" style="color:#0f766e">กลับหน้าหลักร้านค้า</a></div></div>`;
  }
  return true;
}
window.addEventListener("hashchange", routeHash);

const FONTS = ["Noto Sans Thai", "Prompt", "Kanit", "Sarabun"];
const vr = (bg, tx, ac) => `--bg:${bg};--tx:${tx};--ac:${ac};--ac2:${lum(ac) > .45 ? "#111" : "#fff"};--mu:color-mix(in srgb,${tx} 50%,${bg});--bd:color-mix(in srgb,${tx} 12%,${bg})`;
function theme(t = site) {
  const ac = hx(t.ac, "#0f766e"), r = +(t.radius ?? 10), f = FONTS.includes(t.font) ? t.font : "Noto Sans Thai";
  const L = vr(hx(t.bgL, "#fafaf8"), hx(t.txL, "#161616"), ac);
  const K = vr(hx(t.bgD, "#121212"), hx(t.txD, "#f0f0ec"), hx(t.acD, ac));
  const css = `:root{${L};--cbd:${hx(t.cbd, "#0f766e")}}@media(prefers-color-scheme:dark){:root:not([data-theme=light]){${K}}}:root[data-theme=dark]{${K}}body{font-family:"${f}",system-ui,sans-serif}.c,.md{border-radius:${r + 4}px}.b,input,textarea,select{border-radius:${r}px}.p .im{border-radius:${r}px;aspect-ratio:${/^\d+\/\d+$/.test(t.ratio) ? t.ratio : "1/1"}}.g{grid-template-columns:repeat(auto-fill,minmax(${+t.tile || 156}px,1fr))}`;
  let el = $("#thm");
  if (!el) { el = document.createElement("style"); el.id = "thm"; document.head.appendChild(el); }
  el.textContent = css;
  let l = $("#fl");
  if (!l) { l = document.createElement("link"); l.id = "fl"; l.rel = "stylesheet"; document.head.appendChild(l); }
  l.href = "https://fonts.googleapis.com/css2?family=" + f.replace(/ /g, "+") + ":wght@400;500;600&display=swap";
  document.body.classList.toggle("gl", t.cs == "glass");
  document.title = nm() || "chincode";
}
function toggleTheme() {
  const c = document.documentElement.getAttribute("data-theme");
  const dark = c ? c == "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
  const n = dark ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", n);
  LS.set("theme", n);
}

function badgeHtml(role, badge, customLabel) {
  const b = badge || (role === "admin" ? "admin" : role === "subadmin" ? "vip" : "");
  if (!b || b === "none") return "";
  if (b === "custom") {
    const txt = (customLabel || "").trim();
    return txt ? `<span class="vbadge vb-admin">${esc(txt)}</span>` : "";
  }
  const map = { tick: ["✓ ตรวจแล้ว", "vb-tick"], vip: ["VIP", "vb-vip"], admin: ["แอดมิน", "vb-admin"], crown: ["👑 เจ้าของ", "vb-crown"] };
  const x = map[b];
  return x ? `<span class="vbadge ${x[1]}">${x[0]}</span>` : "";
}
function frameClass(fr) {
  if (!fr || fr === "none") return "";
  if (fr === "rainbow") return "fr-rainbow";
  if (fr === "neon") return "fr-neon";
  if (fr === "color") return "fr-color";
  return "";
}
function avBox(o, size, frame, color) {
  const cls = frameClass(frame);
  const style = color ? `style="--pfr:${esc(hx(color, "#0f766e"))}"` : "";
  const inner = o && o.av
    ? `<img class="av" style="width:${size}px;height:${size}px" src="${esc(o.av)}">`
    : `<div class="av" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .38)}px">${esc(((o && (o.dn || o.u)) || "?")[0].toUpperCase())}</div>`;
  return cls ? `<span class="av-wrap ${cls}" ${style}>${inner}</span>` : inner;
}

function sanitizeOrders(rawOrders) {
  const list = Array.isArray(rawOrders) ? rawOrders : [];
  return list.map(o => {
    if (!o || typeof o !== "object") return null;
    if (o.tpl) legacyTplCache[o.id] = { tpl: o.tpl, tplFields: o.tplFields || {} };
    return {
      id: o.id || rs(),
      name: o.name || "สินค้า",
      price: +(o.price || 0),
      at: +(o.at || Date.now()),
      pid: o.pid || "",
      isTpl: !!(o.isTpl || o.tpl),
      built: !!(o.built || (o.editsUsed && +o.editsUsed > 0) || o.builtUrl),
      builtUrl: o.builtUrl || "",
      editsUsed: +(o.editsUsed || 0),
      extraQuota: +(o.extraQuota || 0),
      giftedTo: o.giftedTo || ""
    };
  }).filter(Boolean);
}
function compactWalletDoc(raw) {
  const d = raw && typeof raw === "object" ? raw : {};
  const eq = {};
  if (d.editQuota && typeof d.editQuota === "object") {
    for (const [k, v] of Object.entries(d.editQuota)) eq[k] = +v || 0;
  }
  const tr = Array.isArray(d.transferredIn) ? d.transferredIn.slice(-50).map(x => ({
    id: x.id || rs(), name: x.name || "เทมเพลต", pid: x.pid || "", from: x.from || "",
    at: +(x.at || Date.now()),
    built: !!(x.built || (x.editsUsed && +x.editsUsed > 0) || x.builtUrl),
    builtUrl: x.builtUrl || "",
    editsUsed: +(x.editsUsed || 0), maxEdits: +(x.maxEdits || 1)
  })) : [];
  return {
    credits: +(d.credits || 0),
    orders: sanitizeOrders(d.orders).slice(-200),
    editQuota: eq,
    transferredIn: tr
  };
}

async function fetchCol(q, ms = 25000) {
  const snap = await withTimeout(q.get(), ms);
  return snap.docs.map(x => ({ id: x.id, ...x.data() }));
}
async function load() {
  const g = async q => {
    try { return await fetchCol(q, 25000); }
    catch (e) { return null; }
  };
  const s = await withTimeout(D("settings/site").get(), 20000).catch(() => null);
  if (s && s.exists) site = s.data();
  theme();
  const [pRes, rRes, aRes, anRes] = await Promise.all([
    g(C("products")), g(C("reviews")), g(C("assets")), g(C("anims"))
  ]);
  if (Array.isArray(pRes)) { products = pRes; prodLoaded = true; prodErr = false; }
  else if (!products.length) { prodErr = true; }
  if (Array.isArray(rRes)) reviews = rRes;
  if (Array.isArray(aRes)) assets = aRes;
  if (Array.isArray(anRes)) anims = anRes;
  if (me && !isAdm()) {
    const a = await withTimeout(D("accounts/" + me.u).get(), 15000).catch(() => ({ exists: false }));
    if (a.exists) {
      const ad = a.data();
      me.dn = ad.dn; me.av = ad.av; me.badge = ad.badge; me.badgeLabel = ad.badgeLabel; me.frame = ad.frame; me.frameColor = ad.frameColor;
    }
    const w = await withTimeout(D("wallets/" + me.u).get(), 15000).catch(() => ({ exists: false }));
    wal = compactWalletDoc(w.exists ? w.data() : {});
    const tp = await g(C("topups").where("u", "==", me.u));
    if (Array.isArray(tp)) tops = tp.sort((a, b) => b.at - a.at);
  }
  if (isAdm()) {
    const a = await withTimeout(D("admins/admin").get(), 15000).catch(() => ({ exists: false }));
    if (a.exists && isMainAdm()) {
      const ad = a.data();
      me.dn = ad.dn; me.av = ad.av; me.badge = ad.badge || "admin"; me.badgeLabel = ad.badgeLabel || ""; me.frame = ad.frame || "none"; me.frameColor = ad.frameColor || "";
    }
    const jobs = [g(C("topups")), g(C("keys")), g(C("accounts")), g(C("wallets"))];
    if (isMainAdm()) jobs.push(g(C("subadmins")));
    const [tp, ky, ac, wl, sb] = await Promise.all(jobs);
    if (Array.isArray(tp)) tops = tp.sort((a, b) => b.at - a.at);
    if (Array.isArray(ky)) keys = ky;
    if (Array.isArray(ac)) accts = ac;
    if (Array.isArray(wl)) wals = wl.map(x => ({ id: x.id, ...compactWalletDoc(x) }));
    if (isMainAdm() && Array.isArray(sb)) subadmins = sb;
  }
}
function liveWallet() {
  if (unW) { unW(); unW = null; }
  prevC = null;
  if (!me || isAdm()) return;
  try {
    unW = D("wallets/" + me.u).onSnapshot(s => {
      if (!s.exists) return;
      const d = compactWalletDoc(s.data());
      const c = d.credits;
      if (prevC !== null && c > prevC) topDone(c - prevC);
      prevC = c;
      wal = d;
      document.querySelectorAll(".bal").forEach(e => e.textContent = c + " บาท");
    }, () => {});
  } catch (e) {}
}

function authUI(up) {
  modal(`<div class="atb"><button class="b sm ${up ? "s" : ""}" onclick="authUI(0)">เข้าสู่ระบบ</button><button class="b sm ${up ? "" : "s"}" onclick="authUI(1)">สมัครสมาชิก</button></div><input id="au" placeholder="ชื่อผู้ใช้" autocapitalize="none"><input id="ap" type="password" placeholder="รหัสผ่าน (อย่างน้อย 4 ตัว)"><button class="b f" onclick="doAuth(${up})">${up ? "สมัครสมาชิก" : "เข้าสู่ระบบ"}</button>${redNote(site.authNote)}`);
}
async function doAuth(up) {
  const u = $("#au").value.trim(), pw = $("#ap").value, adm = u.toLowerCase() === "admin";
  if (!/^[A-Za-z0-9_.-]{4,30}$/.test(u)) return say("ชื่อผู้ใช้ 4-30 ตัว (A-Z a-z 0-9 _ . -)");
  if (pw.length < 4) return say("รหัสผ่านอย่างน้อย 4 ตัว");
  if (adm && up) return say("ชื่อนี้ใช้ไม่ได้");
  try {
    if (adm) {
      const s = await withTimeout(D("admins/admin").get(), 15000);
      if (!s.exists) return say("ยังไม่ได้ตั้งรหัสผู้ดูแล");
      const d = s.data();
      if (d.hash !== await sha(pw, d.salt)) return say("รหัสผ่านไม่ถูกต้อง");
      me = { u: "admin", role: "admin", badge: d.badge || "admin", badgeLabel: d.badgeLabel || "", frame: d.frame || "none", frameColor: d.frameColor || "", dn: d.dn || "", av: d.av || "" };
      tab = "";
    } else {
      const sub = await withTimeout(D("subadmins/" + u.toLowerCase()).get(), 15000);
      if (!up && sub.exists) {
        const d = sub.data();
        if (d.disabled) return say("บัญชีแอดมินรองนี้ถูกปิดใช้งาน");
        if (d.hash !== await sha(pw, d.salt)) return say("รหัสผ่านไม่ถูกต้อง");
        me = { u: u.toLowerCase(), role: "subadmin", perms: d.perms || [], badge: d.badge || "vip", badgeLabel: d.badgeLabel || "", frame: d.frame || "none", frameColor: d.frameColor || "", dn: d.dn || u, av: d.av || "" };
        tab = "";
      } else {
        const r = D("accounts/" + u), s = await withTimeout(r.get(), 15000);
        if (up) {
          if (s.exists || sub.exists) return say("ชื่อนี้ถูกใช้แล้ว");
          const salt = rs(), w = +site.welcome || 0;
          await r.set({ hash: await sha(pw, salt), salt, at: Date.now() });
          await D("wallets/" + u).set({ credits: w, orders: [], editQuota: {}, transferredIn: [] });
          if (w > 0) setTimeout(() => topDone(w, site.welcomeMsg || "ยินดีต้อนรับสมาชิกใหม่"), 400);
        } else {
          if (!s.exists) return say("ไม่พบชื่อผู้ใช้");
          const d = s.data();
          if (d.hash !== await sha(pw, d.salt)) return say("รหัสผ่านไม่ถูกต้อง");
          if (d.banned) return say("บัญชีนี้ถูกระงับ");
        }
        const ad = s.exists ? s.data() : {};
        me = { u, role: "user", badge: ad.badge || "", badgeLabel: ad.badgeLabel || "", frame: ad.frame || "none", frameColor: ad.frameColor || "", dn: ad.dn || "", av: ad.av || "" };
      }
    }
    LS.set("sess", JSON.stringify(me));
    closeM(); await load(); liveWallet(); render();
    say(up ? "สมัครสำเร็จ" : "เข้าสู่ระบบสำเร็จ", 1);
  } catch (e) { say(ERR(e)); }
}
function logout() {
  if (unW) { unW(); unW = null; }
  me = null; wal = { credits: 0, orders: [], editQuota: {}, transferredIn: [] };
  cart = []; saveCart(); viewProdId = ""; activeEditorOrderId = null; codeFullscreen = false;
  LS.set("sess", ""); tab = ""; closeM(); chatClose(); render();
}

let mv = null;
const CT = () => ["shop", "top", "his", "info"];
function NAV() {
  const pt = tops.filter(t => t.status == "pending").length || "";
  if (isAdm()) {
    const prodItems = [];
    if (canDo("prod")) {
      prodItems.push(["a_prod", "จัดการสินค้า / สต็อก / ดูตัวอย่าง", "box"]);
      prodItems.push(["a_qr", "กรอบ QR", "tag"]);
prodItems.push(["a_assets", "คลังรูปสำเร็จรูปในร้าน", "tag"]);
      prodItems.push(["a_anims", "คลังอนิเมชั่น (เลือกผูกสินค้าได้)", "wand"]);
    }
    if (canDo("code")) prodItems.push(["codetool", "วางโค้ด ได้ลิงก์ / ลงขายเว็บ", "code"]);
    prodItems.push(["shop", "ดูหน้าร้านลูกค้า", "shop"]);
    const finItems = [];
    if (canDo("top")) {
      finItems.push(["a_top", "รายการโอน / ตรวจสลิป", "bolt", pt]);
      finItems.push(["a_pay", "บัญชีรับโอน / QR / หมายเหตุเติมเงิน", "card"]);
      finItems.push(["a_keys", "คีย์เติมเงิน", "key"]);
    }
    if (canDo("gift")) finItems.push(["a_gift", "แจก / ดึงกลับ / รีเซ็ตเครดิต & สิทธิ์แต่งเว็บ", "star"]);
    const lookItems = [];
    if (canDo("theme")) {
      lookItems.push(
        ["a_brand", "ชื่อ / โลโก้ / ตำแหน่งโลโก้", "star"],
        ["a_cats", "รูปภาพหมวดหมู่", "tag"],
        ["a_look", "สี / ฟอนต์ / วิดีโอพื้นหลัง", "pal"],
        ["a_card", "การ์ดสินค้า", "card"],
        ["a_anim", "เอฟเฟกต์ / ลูกเล่น", "wand"],
        ["a_info", "ประกาศ / ติดต่อ / หมายเหตุแดง", "info"]
      );
    }
    if (canDo("staff")) lookItems.push(["a_staff", "เครื่องหมาย / กรอบ / แอดมินรอง", "user"]);
    const out = [["ภาพรวม", [["a_dash", "สรุปร้าน", "chart"]], "chart"], ["สินค้าและเทมเพลต", prodItems, "box"]];
    if (finItems.length) out.push(["เติมเงินและการเงิน", finItems, "bolt"]);
    if (lookItems.length) out.push(["หน้าตาและสิทธิ์", lookItems, "pal"]);
    out.push(["บัญชี", [["acct", "บัญชี / โปรไฟล์ / รหัสผ่าน", "user"]], "user"]);
const decoItems = [["a_bg", "พื้นหลัง", "pal"], ["a_st", "สติกเกอร์รูปนิ่ง", "tag"], ["a_anist", "สติกเกอร์เคลื่อนไหว", "wand"]];
if (canDo("deco") || canDo("prod")) out.splice(1, 0, ["สติกเกอร์และพื้นหลัง", decoItems, "tag"]);
    return out;
  }
  const nav = [
    ["ร้านค้า", [["shop", "สินค้า", "shop"], ["info", "ข้อมูลร้าน / ติดต่อ", "info"]], "shop"],
    ["เติมเงินและบัญชี", [["top", "เติมเงิน", "bolt"], ["his", "ประวัติสั่งซื้อ", "doc"]], "bolt"],
    ...(me ? [["บัญชี", [["acct", "บัญชี / โปรไฟล์ / รหัสผ่าน", "user"]], "user"]] : [])
  ];
return nav;
}
window.__mg = window.__mg || {};
window.mvSet = v => { mv = v; menuOpen(); };
function menuOpen() {
  const G = NAV();
  const showToggle = isAdm();
  const isCustView = isAdm() && (mv || (CT().includes(tab) ? "c" : "a")) == "c";
  const custList = [["shop", "สินค้า", "shop"], ["info", "ข้อมูลร้าน / ติดต่อ", "info"], ["acct", "บัญชี / โปรไฟล์", "user"]];
  $("#mo").innerHTML = `<div class="ov dr" onclick="if(event.target==this)closeM()"><div class="dw"><div class="dh">${site.logo ? `<img src="${esc(site.logo)}">` : ""}<b>${esc(nm())}</b><button class="ib" onclick="closeM()">${ico("close")}</button></div>${me ? `<div class="dme">${isAdm() ? (me.dn || me.u) : esc(me.u)}${badgeHtml(me.role, me.badge, me.badgeLabel)}${!isAdm() ? ` · <span class="bal">${wal.credits || 0} บาท</span>` : ""}</div>` : ""}${showToggle ? `<div class="mvt"><button class="b sm ${isCustView ? "" : "s"}" onclick="mvSet('c')">เมนูลูกค้า</button><button class="b sm ${isCustView ? "s" : ""}" onclick="mvSet('a')">เมนูแอดมิน</button></div>` : ""}<div class="dsc">${isCustView ? custList.map(([k, l, ic]) => `<button class="di ${tab == k ? "on" : ""}" onclick="goT('${k}')"><span class="dic">${ico(ic)}</span><span>${l}</span></button>`).join("") : G.map(([g, L, ic], gi) => { const has = L.some(x => x[0] == tab), op = window.__mg[gi] !== undefined ? window.__mg[gi] : true, bd = L.reduce((s, x) => s + (+x[3] || 0), 0); return `<details ${op || has ? "open" : ""} ontoggle="__mg[${gi}]=this.open"><summary><span class="gi">${ico(ic || "info")}</span>${g}${bd ? `<span class="gb">${bd}</span>` : ""}</summary><div class="gl">${L.map(([k, l, i2, b]) => `<button class="di ${tab == k ? "on" : ""}" onclick="goT('${k}')"><span class="dic">${ico(i2)}</span><span>${l}</span>${b ? `<span class="er ml">${b}</span>` : ""}</button>`).join("")}</div></details>`; }).join("")}</div><div class="dq"><button class="di" onclick="toggleTheme()"><span class="dic">${ico("moon")}</span><span>สลับโหมดมืด / สว่าง</span></button>${me ? `<button class="di" onclick="logout()"><span class="dic">${ico("out")}</span><span>ออกจากระบบ</span></button>` : `<button class="di" onclick="authUI(0)"><span class="dic">${ico("login")}</span><span>เข้าสู่ระบบ / สมัครสมาชิก</span></button>`}</div></div></div>`;
}
function goT(k) {
  if (k === "codetool" && !canDo("code")) return say("ไม่มีสิทธิ์เข้าใช้งานเครื่องมือโค้ด");
  if (["a_prod", "a_assets", "a_anims"].includes(k) && !canDo("prod")) return say("ไม่มีสิทธิ์จัดการสินค้า");
  if (["a_top", "a_pay", "a_keys"].includes(k) && !canDo("top")) return say("ไม่มีสิทธิ์จัดการการเงิน");
  if (k === "a_gift" && !canDo("gift")) return say("ไม่มีสิทธิ์จัดการเครดิต");
  if (["a_brand", "a_cats", "a_look", "a_card", "a_anim", "a_info"].includes(k) && !canDo("theme")) return say("ไม่มีสิทธิ์ปรับหน้าตาเว็บ");
  if (k === "a_staff" && !canDo("staff")) return say("ไม่มีสิทธิ์จัดการเครื่องหมายและแอดมินรอง");
  if (!me && ["top", "his", "acct"].includes(k)) { authUI(0); return say("เข้าสู่ระบบก่อน"); }
  viewProdId = ""; activeImgIdx = 0; activeEditorOrderId = null; codeFullscreen = false;
  tab = k; closeM(); render(); scrollTo(0, 0);
}

function SCH() {
  return {
    brand: [
      ["t", "name", "ชื่อร้าน (เว้นว่างได้ ไม่ต้องแสดง)"],
      ["s", "logoAlign", "ตำแหน่งโลโก้หน้าแรก", [["left", "ซ้าย"], ["center", "กลาง"], ["right", "ขวา"]]],
      ["r", "logoSize", "ขนาดโลโก้ (px)", 28, 20, 84, 2],
      ["s", "rtLayout", "ตำแหน่งกรอบตัวอย่างเรียลไทม์ (หน้าแต่งเว็บ)", [["right", "ด้านขวา (ค่าเริ่มต้น)"], ["bottom", "ด้านล่าง"], ["left", "ด้านซ้าย"], ["top", "ด้านบน"], ["tabs", "แยกแท็บ (ฟอร์ม / ตัวอย่าง)"]]],
      ["k", "rtShowAnimFields", "แสดงช่องตั้งค่าเฉพาะของอนิเมชั่น (ข้อความ/สี/ความเร็ว)", 1],
      ["n", "defaultEditLimit", "จำนวนครั้งที่ลูกค้าปรับแต่งเว็บได้ต่อบิล (ค่าเริ่มต้น)", 1, 1, 50],
      ["a", "editLimitNote", "หมายเหตุสีแดงเรื่องสิทธิ์/จำนวนครั้งปรับแต่งเว็บ"],
      ["t", "imgHostUrl", "ลิงก์เว็บฝากรูป / แปลงรูปเป็นลิงก์ (เช่น https://imgbb.com)"],
      ["t", "imgHostLabel", "ข้อความปุ่มกดไปเว็บฝากรูป"],
      ["a", "imgHostNote", "หมายเหตุสีแดงแนะนำวิธีแปลงรูปเป็นลิงก์"],
      ["f", "logo", "โลโก้", 300, 1],
      ["f", "banner", "แบนเนอร์หน้าแรก", 900],
      ["f", "chatImg", "รูปปุ่มแชทลอย", 200, 1]
    ],
    look: [
      ["c", "bgL", "พื้นหลัง · โหมดสว่าง", "#fafaf8"],
      ["c", "txL", "ตัวอักษร · โหมดสว่าง", "#161616"],
      ["c", "ac", "สีหลัก · โหมดสว่าง", "#0f766e"],
      ["c", "bgD", "พื้นหลัง · โหมดมืด", "#121212"],
      ["c", "txD", "ตัวอักษร · โหมดมืด", "#f0f0ec"],
      ["c", "acD", "สีหลัก · โหมดมืด", site.ac || "#0f766e"],
      ["s", "font", "ฟอนต์", FONTS.map(f => [f, f])],
      ["r", "radius", "ความโค้งมุม (px)", 10, 0, 24],
      ["t", "bgv", "ลิงก์วิดีโอพื้นหลัง (.mp4 https://...)"]
    ],
    card: [
      ["s", "cs", "สไตล์การ์ดสินค้า", [["plain", "ธรรมดา"], ["color", "ขอบสี"], ["rb", "ขอบรุ้งเคลื่อนไหว"], ["glass", "โดมแก้ว"], ["ios", "แบบ iPhone"]]],
      ["c", "cbd", "สีขอบ (ใช้กับสไตล์ขอบสี)", "#0f766e"],
      ["r", "tile", "ขนาดการ์ด (px)", 156, 110, 260, 10],
      ["s", "ratio", "สัดส่วนรูป", [["1/1", "1:1"], ["4/5", "4:5"], ["3/4", "3/4"], ["16/9", "16/9"]]],
      ["s", "sort", "เรียงสินค้า", [["new", "ล่าสุดก่อน"], ["hot", "มาแรงก่อน"], ["lo", "ราคาต่ำ → สูง"], ["hi", "ราคาสูง → ต่ำ"]]]
    ],
    anim: [
      ["s", "fxs", "เอฟเฟกต์ตกลงมา", [["", "ปิด"], ["❄️", "หิมะ"], ["🌸", "ซากุระ"], ["✨", "ประกาย"], ["🍂", "ใบไม้"], ["💖", "หัวใจ"]]],
      ["k", "fxt", "ประกายเวลาแตะหน้าจอ", 0],
      ["k", "cf", "พลุกระดาษตอนสำเร็จ", 1]
    ],
    pay: [
      ["a", "pay", "ข้อมูลบัญชีรับโอน"],
      ["f", "qr", "รูป QR", 500],
      ["a", "twPay", "TrueMoney: เบอร์ / ชื่อ (ว่าง = ปิด)"],
      ["f", "twQr", "รูป QR TrueMoney", 500],
      ["t", "ppid", "เลขพร้อมเพย์สำหรับ QR (เบอร์มือถือ 10 หลัก หรือเลขบัตร 13 หลัก)"],
      ["a", "topNote", "หมายเหตุสีแดงหน้าเติมเงิน"],
      ["k", "topDoneOn", "เปิดป๊อปอัปหมายเหตุหลังส่งสลิป / เติมเงิน", 1],
      ["a", "topDoneNote", "ข้อความหมายเหตุสีแดงหลังส่งสลิป / เติมเงิน"],
      ["t", "topDoneLink", "ลิงก์ปุ่มกดไปแอปอื่น (https://...)"],
      ["t", "topDoneLinkLabel", "ข้อความบนปุ่มลิงก์ (เช่น เปิดแอป LINE)"],
      ["f", "topDoneImg", "รูปภาพประกอบหลังส่งสลิป / เติมเงิน", 600]
    ],
    info: [
      ["t", "notice", "ข้อความแถบประกาศวิ่ง"],
      ["a", "pop", "ป๊อปอัปตอนเข้าเว็บ (ว่าง = ไม่แสดง)"],
      ["a", "about", "เกี่ยวกับร้าน / กฎ"],
      ["t", "line", "ลิงก์ LINE (https://...)"],
      ["t", "ig", "ลิงก์ Instagram (https://...)"],
      ["a", "authNote", "หมายเหตุสีแดงหน้าเข้าสู่ระบบ / สมัครสมาชิก"],
      ["a", "buyNote", "หมายเหตุสีแดงหน้าสั่งซื้อสินค้า"]
    ]
  };
}
function fld(t, k, l, a, mn, mx, st) {
  const id = "f_" + k, v = site[k];
  if (t == "c") return `<label class="mu">${l}</label><input type="color" id="${id}" value="${esc(hx(v, a))}">`;
  if (t == "t") return `<label class="mu">${l}</label><input id="${id}" value="${esc(v || "")}">`;
  if (t == "a") return `<label class="mu">${l}</label><textarea id="${id}">${esc(v || "")}</textarea>`;
  if (t == "n") return `<label class="mu">${l}</label><input type="number" id="${id}" value="${v ?? a}">`;
  if (t == "s") return `<label class="mu">${l}</label><select id="${id}">${a.map(([x, n]) => `<option value="${esc(x)}" ${String(v ?? a[0][0]) == x ? "selected" : ""}>${n}</option>`).join("")}</select>`;
  if (t == "k") return `<label class="cl">${l}<input type="checkbox" id="${id}" ${(v ?? a) ? "checked" : ""}></label>`;
  if (t == "r") {
    const x = v ?? a;
    return `<label class="mu">${l}: <b id="${id}v">${x}</b></label><input type="range" id="${id}" min="${mn}" max="${mx}" step="${st || 1}" value="${x}" oninput="document.getElementById('${id}v').textContent=this.value">`;
  }
  if (t == "f") {
    return `<label class="mu">${l}${v ? " (มีอยู่แล้ว)" : ""}</label>` +
      (v ? `<div class="img-preview-row"><img src="${esc(v)}"><button type="button" class="b d sm" onclick="clearSiteImg('${esc(k)}')">ลบรูป</button></div>` : "") +
      `<input type="file" id="${id}" accept="image/*">` +
      (mn ? `<label class="cl">ลบพื้นหลังรูปอัตโนมัติ<input type="checkbox" id="${id}_rm" checked></label>` : "");
  }
  return "";
}
window.clearSiteImg = async k => {
  try {
    site = { ...site, [k]: "" };
    await D("settings/site").set({ [k]: "" }, { merge: true });
    render(); say("ลบรูปแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
const form = k => `<div class="c">${SCH()[k].map(f => fld(f[0], f[1], f[2], f[3], f[4], f[5], f[6])).join("")}</div><button class="b f" onclick="saveForm('${k}')">บันทึก</button>`;
function readForm(k) {
  const d = {};
  for (const [t, key] of SCH()[k]) {
    const e = $("#f_" + key);
    if (!e || t == "f") continue;
    d[key] = t == "k" ? e.checked : t == "r" || t == "n" ? +e.value : t == "t" || t == "a" ? e.value.trim() : e.value;
  }
  return d;
}
async function saveForm(k) {
  try {
    const patch = readForm(k);
    for (const [t, key, l, mx, rm] of SCH()[k]) {
      if (t == "f") {
        const f = $("#f_" + key)?.files[0];
        if (f) patch[key] = await pic(f, mx, rm && $("#f_" + key + "_rm")?.checked);
      }
    }
    site = { ...site, ...patch };
    theme(site); bgv(); fxInit(); chatBtn();
    render();
    say("บันทึกแล้ว", 1);
    await D("settings/site").set(patch, { merge: true });
  } catch (e) { say(ERR(e)); }
}

let editAnimId = "";
const ANIM_DEF = { TEXT: "ข้อความตัวอย่าง", COLOR: "#ff5f9e" };
function animKeys(code) {
  const s = new Set();
  String(code || "").replace(/\{\{\s*ANIM_(TEXT|IMG|COLOR|SPEED|STYLE)\s*\}\}/gi, (_, k) => { s.add(k.toUpperCase()); });
  return [...s];
}
function animSpec(a) {
  if (a && a.kind === "builder" && a.spec && typeof a.spec === "object") return a.spec;
  return null;
}
function buildVisualAnimCode(spec) {
  const s = spec || {};
  const imgs = Array.isArray(s.imgs) ? s.imgs.filter(Boolean) : [];
  const bg = hx(s.bg, "#fafaf8");
  const textColor = hx(s.textColor, "#161616");
  const speed = Math.min(3, Math.max(.3, +s.speed || 1));
  const motion = s.motion || "zoom";
  const dur = Math.max(1.2, (+(s.duration ?? 2.8)) / speed);
  const autoClose = s.autoClose !== false;
  const skippable = s.skippable !== false;
  const title = esc(s.title || "");
  const fontSize = Math.min(48, Math.max(16, +(s.fontSize || 22)));
  const imgSize = Math.min(320, Math.max(110, +(s.imgSize || 190)));
  const radius = Math.min(999, Math.max(0, +(s.radius || 18)));

  const motionCss = {
    zoom: "@keyframes ccMin{0%{opacity:0;transform:scale(.78)}35%{opacity:1;transform:scale(1.03)}80%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.12)}}",
    fade: "@keyframes ccMin{0%{opacity:0}30%{opacity:1}80%{opacity:1}100%{opacity:0}}",
    float: "@keyframes ccMin{0%{opacity:0;transform:translateY(14px)}25%{opacity:1;transform:translateY(0)}55%{transform:translateY(-8px)}80%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-14px)}}",
    slide: "@keyframes ccMin{0%{opacity:0;transform:translateY(26px)}25%{opacity:1;transform:translateY(0)}80%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-22px)}}"
  }[motion] || "@keyframes ccMin{0%{opacity:0;transform:scale(.85)}35%{opacity:1;transform:scale(1)}80%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.08)}}";

  const imgsHtml = imgs.length
    ? imgs.map((u, idx) => `<img src="${esc(u)}" style="width:${imgSize}px;height:${imgSize}px;border-radius:${radius}px;animation-delay:${(idx * .15).toFixed(2)}s">`).join("")
    : "";

  return `<div id="cc_v_anim" style="position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;background:${bg};cursor:pointer;transition:opacity .55s ease">
  <style>
    .cc-m-box{display:flex;flex-direction:column;align-items:center;gap:14px;max-width:90vw;text-align:center}
    .cc-m-imgs{display:flex;flex-wrap:wrap;justify-content:center;gap:12px}
    .cc-m-imgs img{object-fit:contain;animation:ccMin ${dur.toFixed(2)}s ease-in-out both}
    .cc-m-txt{color:${textColor};font-size:${fontSize}px;font-weight:500;letter-spacing:.01em;animation:ccMin ${dur.toFixed(2)}s ease-in-out both}
    .cc-m-skip{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));background:transparent;color:${textColor};border:1px solid rgba(0,0,0,.16);border-radius:999px;padding:6px 14px;font:13px/1 system-ui;cursor:pointer;opacity:.75}
    ${motionCss}
  </style>
  <div class="cc-m-box">
    ${imgsHtml ? `<div class="cc-m-imgs">${imgsHtml}</div>` : ""}
    ${title ? `<div class="cc-m-txt">${title}</div>` : ""}
  </div>
  ${skippable ? `<button type="button" class="cc-m-skip" id="cc_v_skip">ข้าม</button>` : ""}
</div>
<script>(function(){
  var el=document.getElementById('cc_v_anim');if(!el)return;
  function closeAnim(){
    if(el.dataset.done)return;el.dataset.done='1';
    el.style.opacity='0';el.style.pointerEvents='none';
    setTimeout(function(){el.remove();},600);
  }
  el.addEventListener('click',closeAnim);
  var sk=document.getElementById('cc_v_skip');if(sk)sk.addEventListener('click',function(e){e.stopPropagation();closeAnim();});
  ${autoClose ? `setTimeout(closeAnim,${Math.round(dur * 1000)});` : ""}
})();<\/script>`;
}
function fillAnim(a, v, demo) {
  v = v || {};
  const spec = animSpec(a);
  if (spec) {
    const merged = {
      ...spec,
      title: (v.TEXT !== undefined && String(v.TEXT).trim()) ? v.TEXT : (spec.title || (demo ? "ข้อความตัวอย่าง" : "")),
      imgs: (v.IMG && (safeUrl(v.IMG) || /^data:image\//.test(v.IMG))) ? [v.IMG, ...(spec.imgs || [])] : (spec.imgs || (demo ? [PH_IMG] : [])),
      speed: v.SPEED ? +v.SPEED : (spec.speed || 1),
      motion: v.STYLE || spec.motion || "zoom"
    };
    return buildVisualAnimCode(merged);
  }
  let c = a.code || "";
  const so = (a.styleOpts || "").split(",").map(x => x.trim()).filter(Boolean), im = v.IMG || "";
  const val = {
    TEXT: esc(v.TEXT !== undefined ? v.TEXT : (demo ? ANIM_DEF.TEXT : "")),
    IMG: (safeUrl(im) || /^data:image\//.test(im)) ? im : (demo ? PH_IMG : ""),
    COLOR: hx(v.COLOR, ANIM_DEF.COLOR),
    SPEED: String(Math.min(3, Math.max(.3, +v.SPEED || 1))),
    STYLE: esc(so.includes(v.STYLE) ? v.STYLE : (so[0] || ""))
  };
  for (const k in val) c = replacePlaceholder(c, "ANIM_" + k, val[k]);
  return c;
}
let builderImgs = [];
let animCreateMode = "builder";
window.setAnimMode = m => { animCreateMode = m; render(); };
window.saveAnimCardLayout = async () => {
  try {
    const patch = {
      animCardDir: $("#ac_dir")?.value || "grid",
      animCardRatio: $("#ac_ratio")?.value || "4/3",
      animCardMinW: +($("#ac_minw")?.value || 132),
      animCardMaxH: +($("#ac_maxh")?.value || 140),
      animCardScale: $("#ac_scale")?.value || "0.25",
      animThumbMode: $("#ac_thumb_mode")?.value || "click",
      rtLayout: $("#ac_rt_pos")?.value || site.rtLayout || "right"
    };
    site = { ...site, ...patch };
    await D("settings/site").set(patch, { merge: true });
    render();
    say("บันทึกกรอบโชว์อนิเมชั่นแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};

function getAnimBoundProdIds(animId) {
  return products.filter(p => p.animAll === false && Array.isArray(p.animIds) && p.animIds.includes(animId)).map(p => p.id);
}

function animMgrUI() {
  const a = anims.find(x => x.id === editAnimId) || {};
  const sp = animSpec(a) || {};
  if (window.__builderLoadedId !== (a.id || "")) {
    builderImgs = Array.isArray(sp.imgs) ? [...sp.imgs] : [];
    animCreateMode = a.id && a.kind === "code" ? "code" : "builder";
    window.__builderLoadedId = a.id || "";
  }
  const isBuilder = animCreateMode === "builder";
  const reqRole = a.reqRole || "all";
  const isAllProds = a.id ? (a.applyAll === true) : true;
  const boundIds = a.id ? getAnimBoundProdIds(a.id) : [];
  const tplProds = products.filter(isTplProduct);
  const prodChoiceList = tplProds.length ? tplProds : products;
  const curDir = ["grid", "row", "col"].includes(site.animCardDir) ? site.animCardDir : "grid";
  const curRatio = /^\d+\/\d+$/.test(site.animCardRatio || "") ? site.animCardRatio : "4/3";
  const curMinW = Math.min(340, Math.max(96, +(site.animCardMinW || 132)));
  const curMaxH = Math.min(320, Math.max(72, +(site.animCardMaxH || 140)));
  const curScale = ["0.25", "0.35", "0.5", "0.75", "1"].includes(String(site.animCardScale || "")) ? String(site.animCardScale) : "0.25";
  const curThumbMode = site.animThumbMode === "live" ? "live" : "click";
  const curRtPos = ["right", "bottom", "left", "top", "tabs"].includes(site.rtLayout) ? site.rtLayout : "right";

  const rows = anims.map(x => {
    const cnt = getAnimBoundProdIds(x.id).length;
    const bindTag = x.applyAll === true
      ? `<span class="chip ok">ใช้ได้ทุกสินค้า</span>`
      : (cnt ? `<span class="chip ok">ผูก ${cnt} สินค้า</span>` : `<span class="chip">ยังไม่ผูกสินค้า</span>`);
    const roleTag = x.reqRole && x.reqRole !== "all"
      ? ` <span class="chip ok">ยศ: ${esc(x.reqRole === "custom" ? (x.reqLabel || "กำหนดเอง") : x.reqRole.toUpperCase())}</span>`
      : ` <span class="chip">ทุกคนใช้ได้</span>`;
    return `<div class="rw"><div><b>${esc(x.name)}</b> <span class="chip">${x.kind === "code" ? "โค้ด" : "มินิมอล"}</span> ${bindTag}${roleTag}<div class="mu">ช่อง: ${x.kind === "code" ? (animKeys(x.code).join(", ") || "ไม่มี (เล่นอย่างเดียว)") : (((x.spec && x.spec.imgs && x.spec.imgs.length) || 0) + " รูป · " + esc((x.spec && x.spec.motion) || "zoom"))}</div></div><span class="ac"><button class="b s sm" onclick="prevAnim('${esc(x.id)}')">ตัวอย่าง</button><button class="b s sm" onclick="editAnim('${esc(x.id)}')">แก้ไข</button><button class="b d sm" onclick="delAnim('${esc(x.id)}')">ลบ</button></span></div>`;
  }).join("") || '<span class="mu">ยังไม่มีอนิเมชั่น</span>';

  return `<div class="c"><h3>${a.id ? "แก้ไขอนิเมชั่น" : "เพิ่มอนิเมชั่นใหม่"}</h3>
    <div class="atb" style="margin-bottom:10px">
      <button type="button" class="b sm ${isBuilder ? "" : "s"}" onclick="setAnimMode('builder')">แบบรูปภาพมินิมอล</button>
      <button type="button" class="b sm ${!isBuilder ? "" : "s"}" onclick="setAnimMode('code')">แบบเขียนโค้ด (HTML/CSS/JS)</button>
    </div>
    <input id="an_name" placeholder="ชื่ออนิเมชั่น" value="${esc(a.name || "")}">
    <label class="mu">รูปปกอนิเมชั่น (ภาพนิ่งสำหรับให้ลูกค้าเลือก)</label>
    ${a.thumb ? `<div class="img-preview-row"><img src="${esc(a.thumb)}"><button type="button" class="b d sm" onclick="clearAnimThumb()">ลบรูปปก</button></div>` : ""}
    <input id="an_thumb_file" type="file" accept="image/*">
    <label class="cl">ลบพื้นหลังรูปปกอัตโนมัติ<input type="checkbox" id="an_thumb_rm"></label>
    <div class="tpl-meta-box">
      <div class="fld-heading">การใช้งานกับสินค้า & สิทธิ์ยศ</div>
      <label class="cl"><b>ใช้ได้กับทุกสินค้า (แนะนำ - ไม่ต้องไล่ติ๊กทีละชิ้น)</b><input type="checkbox" id="an_apply_all" ${isAllProds ? "checked" : ""} onchange="const el=document.getElementById('an_prod_wrap');if(el)el.style.display=this.checked?'none':'block'"></label>
      <div id="an_prod_wrap" style="display:${isAllProds ? "none" : "block"}">
        <div class="mu" style="margin:4px 0">หรือเลือกผูกเฉพาะสินค้าที่ต้องการ:</div>
        <div class="chk-list">${prodChoiceList.map(p => `<label class="cl">${esc(p.name)} <span class="mu" style="font-size:12px">${isTplProduct(p) ? "เทมเพลต" : "สินค้า"}</span><input type="checkbox" class="an_prod" value="${esc(p.id)}" ${boundIds.includes(p.id) ? "checked" : ""}></label>`).join("") || '<div class="mu">ยังไม่มีสินค้าในร้าน</div>'}</div>
      </div>
      <label class="mu" style="display:block;margin-top:8px">สิทธิ์ยศที่ใช้อนุมัติได้</label>
      <select id="an_role">
        <option value="all" ${reqRole === "all" ? "selected" : ""}>ทุกคนใช้ได้</option>
        <option value="vip" ${reqRole === "vip" ? "selected" : ""}>เฉพาะยศ VIP ขึ้นไป</option>
        <option value="tick" ${reqRole === "tick" ? "selected" : ""}>เฉพาะยศ ✓ ตรวจแล้ว ขึ้นไป</option>
        <option value="crown" ${reqRole === "crown" ? "selected" : ""}>เฉพาะยศ 👑 เจ้าของ / แอดมิน</option>
        <option value="admin" ${reqRole === "admin" ? "selected" : ""}>เฉพาะแอดมิน</option>
        <option value="custom" ${reqRole === "custom" ? "selected" : ""}>เฉพาะยศกำหนดเอง</option>
      </select>
      <input id="an_role_lbl" placeholder="ชื่อยศกำหนดเอง (ถ้าเลือกยศกำหนดเอง)" value="${esc(a.reqLabel || "")}">
    </div>
    ${isBuilder ? `<div class="tpl-meta-box">
      <div class="fld-heading">โหมดรูปภาพมินิมอล (พื้นหลังชาขาว · ไม่มีเอฟเฟกต์รก)</div>
      <input id="ab_title" placeholder="ข้อความสั้นๆ (เว้นว่างได้)" value="${esc(sp.title || "")}">
      <div class="g" style="grid-template-columns:repeat(2,1fr);gap:8px">
        <div><label class="mu">สีพื้นหลัง</label><input id="ab_bg" type="color" value="${esc(hx(sp.bg, "#fafaf8"))}"></div>
        <div><label class="mu">สีตัวอักษร</label><input id="ab_tcolor" type="color" value="${esc(hx(sp.textColor, "#161616"))}"></div>
        <div><label class="mu">ท่าทางเข้า-ออก</label><select id="ab_motion">${[["zoom", "ซูมเข้า-ออก"], ["fade", "เฟดเข้า-ออก"], ["float", "ลอยเบาๆ"], ["slide", "เลื่อนเข้า-ออก"]].map(([k, l]) => `<option value="${k}" ${(sp.motion || "zoom") === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div><label class="mu">ขนาดรูป (px)</label><input id="ab_isize" type="number" min="110" max="320" value="${sp.imgSize || 190}"></div>
        <div><label class="mu">ความโค้งรูป (px)</label><input id="ab_radius" type="number" min="0" max="999" value="${sp.radius ?? 18}"></div>
        <div><label class="mu">ขนาดตัวอักษร (px)</label><input id="ab_fsize" type="number" min="16" max="48" value="${sp.fontSize || 22}"></div>
        <div><label class="mu">ความเร็ว (0.3-3)</label><input id="ab_speed" type="number" step="0.1" min="0.3" max="3" value="${sp.speed || 1}"></div>
        <div><label class="mu">เวลาเล่น (วินาที)</label><input id="ab_dur" type="number" step="0.5" min="1.2" max="10" value="${sp.duration || 2.8}"></div>
      </div>
      <label class="cl">ลบพื้นหลังรูปอัตโนมัติตอนอัปโหลด<input type="checkbox" id="ab_rm" checked></label>
      <label class="cl">ปิดอัตโนมัติเมื่อจบ<input type="checkbox" id="ab_auto" ${sp.autoClose !== false ? "checked" : ""}></label>
      <label class="cl">มีปุ่มข้าม<input type="checkbox" id="ab_skip" ${sp.skippable !== false ? "checked" : ""}></label>
      <label class="mu">อัปโหลดรูปภาพ (เลือกได้หลายรูป)</label>
      <input id="ab_files" type="file" accept="image/*" multiple onchange="addBuilderImgs(this)">
      <div id="ab_thumbs" class="thumbs">${builderImgs.map((u, i) => `<div class="thumb-box"><img src="${esc(u)}"><button type="button" class="thumb-del" onclick="delBuilderImg(${i})">✕</button></div>`).join("")}</div>
    </div>` : `<div class="tpl-meta-box">
      <div class="fld-heading">โหมดเขียนโค้ด (HTML/CSS/JS)</div>
      <input id="an_style" placeholder="ตัวเลือกแบบ สำหรับ {{ANIM_STYLE}} คั่นด้วย , เช่น หมุน,ซูม,เฟด" value="${esc(a.styleOpts || "")}">
      <textarea id="an_code" class="code-area" style="height:220px" spellcheck="false" placeholder="วางโค้ดอนิเมชั่น (HTML/CSS/JS) ใช้ {{ANIM_TEXT}} {{ANIM_IMG}} {{ANIM_COLOR}} {{ANIM_SPEED}} {{ANIM_STYLE}}" oninput="$('#an_keys').textContent='ช่องที่ตรวจเจอ: '+(animKeys(this.value).join(', ')||'ไม่มี (เล่นอย่างเดียว)')">${esc(a.code || "")}</textarea>
      <div class="mu" id="an_keys">ช่องที่ตรวจเจอ: ${animKeys(a.code).join(", ") || "-"}</div>
    </div>`}
    <div class="ac" style="margin-top:10px"><button class="b" onclick="saveAnim()">บันทึกอนิเมชั่น</button><button class="b s" onclick="prevAnim('')">ดูตัวอย่าง</button>${a.id ? `<button class="b s" onclick="editAnimId='';window.__builderLoadedId='';builderImgs=[];render()">เลิกแก้ไข</button>` : ""}</div></div>
    <div class="c"><h3>คลังอนิเมชั่น (${anims.length})</h3>${rows}</div>
    <details class="c"><summary style="cursor:pointer;font-weight:600">ตั้งค่ากรอบโชว์อนิเมชั่น (ตอนลูกค้าเลือก)</summary>
      <div class="g" style="grid-template-columns:repeat(2,1fr);gap:8px;margin-top:10px">
        <div><label class="mu">การเรียงการ์ด</label><select id="ac_dir">${[["grid", "ตาราง"], ["row", "แนวนอน"], ["col", "แนวตั้ง"]].map(([k, l]) => `<option value="${k}" ${curDir === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div><label class="mu">อัตราส่วนภาพ</label><select id="ac_ratio">${[["4/3", "4:3"], ["16/9", "16:9"], ["1/1", "1:1"], ["3/4", "3/4"], ["9/16", "9/16"]].map(([k, l]) => `<option value="${k}" ${curRatio === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div><label class="mu">ความกว้างการ์ดขั้นต่ำ (px)</label><input id="ac_minw" type="number" min="96" max="340" value="${curMinW}"></div>
        <div><label class="mu">ความสูงสูงสุดของกรอบ (px)</label><input id="ac_maxh" type="number" min="72" max="320" value="${curMaxH}"></div>
        <div><label class="mu">ขนาดย่อสเกลพรีวิว</label><select id="ac_scale">${[["0.25", "เล็ก (25%)"], ["0.35", "กลาง (35%)"], ["0.5", "ใหญ่ (50%)"], ["0.75", "ใหญ่มาก (75%)"], ["1", "เต็ม (100%)"]].map(([k, l]) => `<option value="${k}" ${curScale === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div><label class="mu">โหมดการ์ดอนิเมชั่น</label><select id="ac_thumb_mode">${[["click", "ภาพนิ่ง/เบลอ กดแล้วเล่น"], ["live", "เล่นเรียลไทม์ตลอด"]].map(([k, l]) => `<option value="${k}" ${curThumbMode === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div style="grid-column:1/-1"><label class="mu">ตำแหน่งกรอบตัวอย่างเรียลไทม์ใหญ่</label><select id="ac_rt_pos">${[["bottom", "ด้านล่าง"], ["right", "ด้านขวา"], ["left", "ด้านซ้าย"], ["top", "ด้านบน"], ["tabs", "แยกแท็บ"]].map(([k, l]) => `<option value="${k}" ${curRtPos === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      </div>
      <button class="b f" onclick="saveAnimCardLayout()">บันทึกกรอบโชว์อนิเมชั่น</button>
    </details>`;
}
window.addBuilderImgs = async inp => {
  try {
    const files = [...(inp.files || [])];
    if (!files.length) return;
    const rm = !!$("#ab_rm")?.checked;
    const added = await Promise.all(files.slice(0, 8).map(f => pic(f, 700, rm)));
    builderImgs = [...builderImgs, ...added].slice(0, 12);
    const el = $("#ab_thumbs");
    if (el) el.innerHTML = builderImgs.map((u, i) => `<div class="thumb-box"><img src="${esc(u)}"><button type="button" class="thumb-del" onclick="delBuilderImg(${i})">✕</button></div>`).join("");
    say(rm ? "ลบพื้นหลังและเพิ่มรูปแล้ว" : "เพิ่มรูปลงอนิเมชั่นแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.delBuilderImg = i => {
  builderImgs.splice(i, 1);
  const el = $("#ab_thumbs");
  if (el) el.innerHTML = builderImgs.map((u, idx) => `<div class="thumb-box"><img src="${esc(u)}"><button type="button" class="thumb-del" onclick="delBuilderImg(${idx})">✕</button></div>`).join("");
};
function readBuilderSpec() {
  return {
    title: ($("#ab_title")?.value || "").trim(),
    bg: $("#ab_bg")?.value || "#fafaf8",
    textColor: $("#ab_tcolor")?.value || "#161616",
    motion: $("#ab_motion")?.value || "zoom",
    imgSize: Math.min(320, Math.max(110, +($("#ab_isize")?.value || 190))),
    radius: Math.min(999, Math.max(0, +($("#ab_radius")?.value ?? 18))),
    fontSize: Math.min(48, Math.max(16, +($("#ab_fsize")?.value || 22))),
    speed: Math.min(3, Math.max(.3, +($("#ab_speed")?.value || 1))),
    duration: Math.max(1.2, +($("#ab_dur")?.value || 2.8)),
    autoClose: !!$("#ab_auto")?.checked,
    skippable: !!$("#ab_skip")?.checked,
    imgs: [...builderImgs]
  };
}
window.clearAnimThumb = async () => {
  if (!editAnimId) return say("เลือกรายการอนิเมชั่นที่กำลังแก้ไขก่อน");
  try {
    await D("anims/" + editAnimId).set({ thumb: "" }, { merge: true });
    await load(); render(); say("ลบรูปปกแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.saveAnim = async () => {
  try {
    const name = $("#an_name").value.trim();
    if (!name) return say("กรอกชื่ออนิเมชั่น");
    const reqRole = $("#an_role")?.value || "all";
    const reqLabel = ($("#an_role_lbl")?.value || "").trim();
    const applyAll = !!$("#an_apply_all")?.checked;
    const existing = anims.find(x => x.id === editAnimId) || {};
    let thumb = existing.thumb || "";
    const thumbFile = $("#an_thumb_file")?.files?.[0];
    if (thumbFile) thumb = await pic(thumbFile, 600, !!$("#an_thumb_rm")?.checked);
    let animId = editAnimId || "";
    if (animCreateMode === "code") {
      const code = ($("#an_code")?.value || "").trim();
      if (!code) return say("วางโค้ดอนิเมชั่นก่อน");
      const d = { name, thumb, kind: "code", spec: null, code, styleOpts: ($("#an_style")?.value || "").trim(), reqRole, reqLabel, applyAll, at: Date.now() };
      if (editAnimId) await D("anims/" + editAnimId).set(d, { merge: true });
      else { const ref = await C("anims").add(d); animId = ref.id; }
    } else {
      const spec = readBuilderSpec();
      const code = buildVisualAnimCode(spec);
      if (!code) return say("สร้างอนิเมชั่นไม่สำเร็จ");
      const d = { name, thumb, kind: "builder", spec, code, styleOpts: "", reqRole, reqLabel, applyAll, at: Date.now() };
      if (editAnimId) await D("anims/" + editAnimId).set(d, { merge: true });
      else { const ref = await C("anims").add(d); animId = ref.id; }
    }
    if (!applyAll) {
      const selectedProdIds = new Set([...document.querySelectorAll(".an_prod:checked")].map(e => e.value));
      for (const p of products) {
        const curIds = Array.isArray(p.animIds) ? p.animIds.filter(id => id !== animId) : [];
        if (selectedProdIds.has(p.id)) {
          curIds.push(animId);
          await D("products/" + p.id).update({ animAll: false, animIds: curIds });
        } else if (p.animAll === false && Array.isArray(p.animIds) && p.animIds.includes(animId)) {
          await D("products/" + p.id).update({ animIds: curIds });
        }
      }
    }
    editAnimId = ""; window.__builderLoadedId = ""; builderImgs = [];
    await load(); render(); say("บันทึกอนิเมชั่นแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.editAnim = id => { editAnimId = id; window.__builderLoadedId = ""; render(); scrollTo(0, 0); };
window.delAnim = async id => {
  try {
    await D("anims/" + id).delete();
    for (const p of products) {
      if (Array.isArray(p.animIds) && p.animIds.includes(id)) {
        await D("products/" + p.id).update({ animIds: p.animIds.filter(x => x !== id) }).catch(() => {});
      }
    }
    if (editAnimId === id) { editAnimId = ""; window.__builderLoadedId = ""; builderImgs = []; }
    await load(); render(); say("ลบอนิเมชั่นแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.prevAnim = id => {
  const a = id ? anims.find(x => x.id === id) : (animCreateMode === "code"
    ? { kind: "code", code: ($("#an_code")?.value || ""), styleOpts: ($("#an_style")?.value || "") }
    : { kind: "builder", spec: readBuilderSpec() });
  if (!a || (!String(a.code || "").trim() && !a.spec)) return say("ยังไม่มีข้อมูลอนิเมชั่น");
  const doc = '<!DOCTYPE html><html><body style="margin:0;height:100vh;background:#fff">' + fillAnim(a, {}, true) + '</body></html>';
  modal(`<h3 style="margin:0 0 8px">ตัวอย่างอนิเมชั่น</h3><iframe style="width:100%;height:70vh;border:1px solid var(--bd);border-radius:10px;background:#fff" sandbox="allow-scripts allow-forms allow-modals allow-popups" srcdoc="${esc(doc)}"></iframe><button class="b s f" onclick="closeM()">ปิด</button>`, "wide");
};

function allowedAnims(p) {
  if (!anims.length || !p) return [];
  if (p.animAll === true) return anims;
  const ids = Array.isArray(p.animIds) ? p.animIds : [];
  return anims.filter(a => a.applyAll === true || ids.includes(a.id));
}
function canUseAnim(a) {
  if (!a || !a.reqRole || a.reqRole === "all") return true;
  if (!me) return false;
  if (isAdm()) return true;
  const b = me.badge || "";
  if (a.reqRole === "admin") return false;
  if (a.reqRole === "crown") return b === "crown";
  if (a.reqRole === "vip") return b === "vip" || b === "crown";
  if (a.reqRole === "tick") return b === "tick" || b === "vip" || b === "crown";
  if (a.reqRole === "custom") {
    const lbl = (a.reqLabel || "").trim();
    return !lbl || (b === "custom" && (me.badgeLabel || "").trim() === lbl);
  }
  return true;
}
function animThumbDoc(a, active) {
  const spec = animSpec(a);
  const body = spec
    ? fillAnim({ ...a, spec: { ...spec, imgSize: Math.min(240, +(spec.imgSize || 190)), fontSize: Math.min(34, +(spec.fontSize || 22)), duration: 999, autoClose: false } }, {}, true).replace(/position:fixed/g, "position:absolute")
    : fillAnim(a, {}, true).replace(/position:fixed/g, "position:absolute");
  const pauseCss = active ? "" : "*,*::before,*::after{animation-play-state:paused!important;-webkit-animation-play-state:paused!important}";
  return `<!DOCTYPE html><html><head><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#fafaf8}#cc_v_skip,.cc-m-skip{display:none!important}${pauseCss}</style></head><body>${body}</body></html>`;
}
function animBoxHtml(rec) {
  const ok = allowedAnims(products.find(p => p.id === rec.pid));
  if (!ok.length) return "";
  const cur = anims.find(x => x.id === rtState.animId);
  const liveMode = site.animThumbMode === "live";
  const dirCls = site.animCardDir === "row" ? "dir-row" : (site.animCardDir === "col" ? "dir-col" : "");
  const ratio = /^\d+\/\d+$/.test(site.animCardRatio || "") ? site.animCardRatio : "4/3";
  const minW = Math.min(340, Math.max(96, +(site.animCardMinW || 132)));
  const maxH = Math.min(320, Math.max(72, +(site.animCardMaxH || 140)));
  const scale = ["0.25", "0.35", "0.5", "0.75", "1"].includes(String(site.animCardScale || "")) ? String(site.animCardScale) : "0.25";
  return `<div class="anim-box"><div class="fld-heading">เลือกแอนิเมชันตอนเข้าเว็บ</div><div class="mu" style="margin-bottom:6px">${liveMode ? "กำลังเล่นตัวอย่างเรียลไทม์" : "แตะการ์ดเพื่อดูตัวอย่างเรียลไทม์ด้านล่าง"}</div><div class="anim-cards ${dirCls}" style="--ac-min:${minW}px;--ac-ratio:${ratio};--ac-maxh:${maxH}px;--ac-scale:${scale}"><div class="anim-card ${!rtState.animId ? "on" : ""}" data-aid="" onclick="rtAnimSelect('',this)"><div class="anim-stage"><div class="ac-ico">🚫</div></div></div>${ok.map(a => {
    const unlocked = canUseAnim(a);
    const on = a.id === rtState.animId;
    const playThumb = liveMode || on;
    const reqRole = String(a.reqRole || "all");
    const lbl = reqRole === "custom" ? (a.reqLabel || "ยศ") : reqRole.toUpperCase();
    const thumbContent = a.thumb
      ? `<img class="anim-thumb" src="${esc(a.thumb)}" alt="${esc(a.name || "")}" style="width:100%;height:100%;object-fit:contain">`
      : `<iframe class="anim-thumb" sandbox="allow-scripts" srcdoc="${esc(animThumbDoc(a, playThumb))}"></iframe>`;
    return `<div class="anim-card ${on ? "on play" : ""} ${liveMode ? "play" : ""} ${unlocked ? "" : "locked"}" data-aid="${esc(a.id)}" onclick="rtAnimSelect('${esc(a.id)}',this)">
      ${unlocked ? "" : `<span class="anim-lock">🔒 ${esc(lbl)}</span>`}
      <div class="anim-stage">${thumbContent}</div>
    </div>`;
  }).join("")}</div><div id="rt_anim_fields">${animFieldsHtml(cur)}</div></div>`;
}
window.rtAnimSelect = (id, el) => {
  if (!rtState) return;
  if (id) {
    const a = anims.find(x => x.id === id);
    if (a && !canUseAnim(a)) {
      const lbl = a.reqRole === "custom" ? (a.reqLabel || "ยศพิเศษ") : a.reqRole.toUpperCase();
      return say("อนิเมชั่นนี้ล็อกสำหรับยศ " + lbl);
    }
  }
  const liveMode = site.animThumbMode === "live";
  rtState.animId = id;
  rtState.animVals = {};
  document.querySelectorAll(".anim-card").forEach(c => {
    const isSel = c.dataset.aid === id;
    c.classList.toggle("on", isSel);
    c.classList.toggle("play", liveMode || (isSel && !!id));
    const fr = c.querySelector("iframe.anim-thumb");
    const ax = anims.find(x => x.id === c.dataset.aid);
    if (fr && ax) fr.srcdoc = animThumbDoc(ax, liveMode || (isSel && !!id));
  });
  const a = anims.find(x => x.id === id);
  const fEl = $("#rt_anim_fields");
  if (fEl) fEl.innerHTML = animFieldsHtml(a);
  rtSync();
};
function animFieldsHtml(a) {
  if (!a || site.rtShowAnimFields === false) return "";
  const v = (rtState && rtState.animVals) || {}, ks = animKeys(a.code);
  if (!ks.length) return "";
  let h = `<div class="tpl-meta-box" style="margin-top:8px"><div class="fld-heading">ตั้งค่าเฉพาะของอนิเมชั่นนี้</div>`;
  if (ks.includes("TEXT")) h += `<div class="fld-heading">ข้อความในอนิเมชั่น</div><textarea id="ra_TEXT" oninput="rtSync()">${esc(v.TEXT ?? "")}</textarea>`;
  if (ks.includes("IMG")) h += `<div class="fld-heading">รูปในอนิเมชั่น</div><input type="file" accept="image/*" onchange="rtAnimImg(this)"><input id="ra_IMGU" placeholder="หรือวางลิงก์รูป https://..." value="${esc(safeUrl(v.IMG) ? v.IMG : "")}" oninput="rtAnimUrl(this.value)">`;
  if (ks.includes("COLOR")) h += `<div class="fld-heading">สีในอนิเมชั่น</div><input type="color" id="ra_COLOR" value="${esc(hx(v.COLOR, ANIM_DEF.COLOR))}" oninput="rtSync()">`;
  if (ks.includes("SPEED")) h += `<div class="fld-heading">ความเร็วอนิเมชั่น</div><input type="range" id="ra_SPEED" min="0.5" max="2" step="0.1" value="${esc(v.SPEED || 1)}" oninput="rtSync()">`;
  if (ks.includes("STYLE")) {
    const so = (a.styleOpts || "").split(",").map(x => x.trim()).filter(Boolean);
    h += `<div class="fld-heading">แบบอนิเมชั่น</div><select id="ra_STYLE" onchange="rtSync()">${so.map(o => `<option ${v.STYLE === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  }
  return h + `</div>`;
}
window.rtAnimImg = async inp => {
  const f = inp.files && inp.files[0]; if (!f || !rtState) return;
  try { rtState.animVals.IMG = await pic(f, 700); const u = $("#ra_IMGU"); if (u) u.value = ""; rtSync(); say("อัปเดตรูปแล้ว", 1); } catch (e) { say(ERR(e)); }
};
window.rtAnimUrl = val => { if (!rtState) return; rtState.animVals.IMG = (val || "").trim(); rtSync(); };
function injectAnim(code) {
  const a = rtState && anims.find(x => x.id === rtState.animId);
  if (!a) return code;
  const v = rtState.animVals;
  ["TEXT", "COLOR", "SPEED", "STYLE"].forEach(k => { const e = document.getElementById("ra_" + k); if (e) v[k] = e.value; });
  const an = fillAnim(a, v, false), i = code.toLowerCase().lastIndexOf("</body>");
  return i < 0 ? code + an : code.slice(0, i) + an + code.slice(i);
}

function assetsMgrUI() {
  return `<div class="c"><h3>อัปโหลดรูปเข้าคลังสำเร็จรูปในร้าน</h3>
    <div class="mu">ลูกค้าสามารถเลือกรูปจากคลังนี้ไปใช้ในเทมเพลตเว็บได้เลย</div>
    <input id="as_name" placeholder="ชื่อรูป (เช่น กรอบหัวใจ, โบว์)">
    <input id="as_file" type="file" accept="image/*">
    <label class="cl">ลบพื้นหลังอัตโนมัติ<input type="checkbox" id="as_rm"></label>
    <button class="b f" onclick="uploadAsset()">เพิ่มลงคลังรูป</button>
  </div>
  <div class="c"><h3>รูปในคลัง (${assets.length})</h3>
    <div class="asset-grid">${assets.map(a => `<div class="asset-item"><img src="${esc(a.url)}"><span>${esc(a.name || "รูป")}</span><button class="b d sm" style="margin-top:4px;padding:3px 7px;font-size:11px" onclick="delAsset('${esc(a.id)}')">ลบ</button></div>`).join("") || '<span class="mu">ยังไม่มีรูปในคลัง</span>'}</div>
  </div>`;
}
window.uploadAsset = async () => {
  try {
    const f = $("#as_file")?.files[0]; if (!f) return say("เลือกรูปก่อน");
    const name = ($("#as_name")?.value || "").trim() || f.name;
    const url = await pic(f, 600, !!$("#as_rm")?.checked);
    const ref = await C("assets").add({ name, url, at: Date.now() });
    assets.unshift({ id: ref.id, name, url, at: Date.now() });
    render(); say("เพิ่มรูปลงคลังแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.delAsset = async id => {
  try {
    await D("assets/" + id).delete();
    assets = assets.filter(a => a.id !== id);
    render(); say("ลบรูปแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};

function catMgrUI() {
  const cs = cats();
  const img = site.catImg || {};
  return `<div class="c"><h3>รูปภาพหมวดหมู่สินค้า</h3>
    <div class="mu" style="margin-bottom:8px">อัปโหลดรูปให้แต่ละหมวดหมู่ที่แสดงบนแถบด้านบนหน้าร้าน</div>
    ${cs.length ? cs.map(c => `<div class="rw">
      <div class="r" style="gap:10px">${img[c] ? `<img src="${esc(img[c])}" style="width:44px;height:44px;border-radius:50%;object-fit:cover">` : `<div class="ca" style="width:44px;height:44px">${esc(c[0].toUpperCase())}</div>`}<b>${esc(c)}</b></div>
      <div class="ac"><input type="file" id="ci_${esc(c)}" accept="image/*" style="width:180px;margin:0;padding:5px;font-size:12px"><button class="b sm" onclick="saveCatImg('${esc(c)}')">อัปโหลด</button>${img[c] ? `<button class="b d sm" onclick="delCatImg('${esc(c)}')">ลบรูป</button>` : ""}</div>
    </div>`).join("") : '<div class="mu">ยังไม่มีหมวดหมู่สินค้า (เพิ่มหมวดหมู่ตอนสร้าง/แก้ไขสินค้า)</div>'}
  </div>`;
}
window.saveCatImg = async c => {
  try {
    const f = document.getElementById("ci_" + c)?.files[0]; if (!f) return say("เลือกรูปก่อน");
    const dataUrl = await pic(f, 240);
    const next = { ...(site.catImg || {}), [c]: dataUrl };
    site.catImg = next;
    await D("settings/site").set({ catImg: next }, { merge: true });
    render(); say("บันทึกรูปหมวดหมู่แล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.delCatImg = async c => {
  try {
    const next = { ...(site.catImg || {}) }; delete next[c];
    site.catImg = next;
    await D("settings/site").set({ catImg: next }, { merge: true });
    render(); say("ลบรูปหมวดหมู่แล้ว", 1);
  } catch (e) { say(ERR(e)); }
};

const pp = p => (+p.sale > 0 && +p.sale < +p.price) ? +p.sale : +p.price;
const oos = p => p.stock != null && p.stock !== "" && +p.stock <= 0;
const priceH = p => pp(p) < +p.price ? `<s>${p.price}</s><span class="sl">${pp(p)}</span> <small>บาท</small>` : `${p.price} <small>บาท</small>`;
const prodImgs = p => {
  const arr = Array.isArray(p.imgs) ? p.imgs.filter(Boolean) : [];
  if (p.img && !arr.includes(p.img)) arr.unshift(p.img);
  return arr;
};
function card(p) {
  const sale = pp(p) < +p.price, pc = sale ? Math.round((1 - pp(p) / p.price) * 100) : 0;
  const pf = p.frame && p.frame !== "none" ? " pf-" + p.frame : "";
  const imgs = prodImgs(p);
  return `<div class="p${pf}" ${p.id ? `onclick="openProductPage('${p.id}')"` : ""}><div class="im">${imgs[0] ? `<img src="${esc(imgs[0])}" loading="lazy">` : ""}${p.hot ? '<span class="bdg hotb">มาแรง</span>' : ""}${sale ? `<span class="bdg sb">-${pc}%</span>` : ""}${oos(p) ? '<span class="bdg ob">หมด</span>' : ""}${isTplProduct(p) ? '<span class="bdg tb">แต่งเว็บได้</span>' : ""}</div><div class="t"><b>${esc(p.name)}</b><span class="pr">${priceH(p)}</span></div></div>`;
}
const cats = () => [...new Set(products.map(p => p.cat).filter(Boolean))];
function plist() {
  const L = products.filter(p => !p.hide && (!curCat || p.cat == curCat) && (!qs || (p.name || "").toLowerCase().includes(qs.toLowerCase())));
  const so = site.sort || "new";
  return L.sort((a, b) => so == "lo" ? pp(a) - pp(b) : so == "hi" ? pp(b) - pp(a) : so == "hot" ? (!!b.hot - !!a.hot) || (b.at || 0) - (a.at || 0) : (b.at || 0) - (a.at || 0));
}
function grid() {
  if (!prodLoaded && !products.length) {
    return prodErr
      ? `<div class="c" style="text-align:center"><div class="mu" style="margin-bottom:8px">การเชื่อมต่อช้า โหลดสินค้าไม่สำเร็จ</div><button class="b sm" onclick="retryLoad()">ลองโหลดใหม่</button></div>`
      : `<div class="spn"></div>`;
  }
  const L = plist();
  return L.length ? `<div class="g s-${site.cs || "plain"}">${L.map(card).join("")}</div>` : '<div class="c mu">ไม่พบสินค้า</div>';
}
window.retryLoad = async () => {
  prodErr = false;
  const gr = $("#gr"); if (gr) gr.innerHTML = `<div class="spn"></div>`;
  await load();
  render();
};
function shopUI() {
  const cs = cats(), cImg = site.catImg || {};
  const tile = (c, l) => `<button class="${curCat == c ? "on" : ""}" data-c="${esc(c)}" onclick="setCat(this.dataset.c)"><div class="ci2">${c && cImg[c] ? `<img src="${esc(cImg[c])}">` : (!c ? "★" : esc(l[0].toUpperCase()))}</div>${esc(l)}</button>`;
  return (site.banner ? `<img src="${esc(site.banner)}" style="width:100%;border-radius:12px;margin-bottom:16px;display:block">` : "") +
    (cs.length ? `<div class="ct">${tile("", "ทั้งหมด")}${cs.map(c => tile(c, c)).join("")}</div>` : "") +
    `<input placeholder="ค้นหาสินค้า" value="${esc(qs)}" oninput="qs=this.value;$('#gr').innerHTML=grid()"><div id="gr">${grid()}</div>`;
}
const setCat = c => { curCat = c; render(); };

window.openProductPage = id => { viewProdId = id; activeImgIdx = 0; activeEditorOrderId = null; render(); scrollTo(0, 0); };
window.closeProductPage = () => { viewProdId = ""; activeImgIdx = 0; render(); scrollTo(0, 0); };
window.pickProdImg = idx => { activeImgIdx = idx; render(); };

window.previewProd = async id => {
  const p = products.find(x => x.id === id); if (!p) return;
  const tplCode = await ensureProdCode(p);
  const demoUrl = getProdDemoUrl(p);
  const rawSrc = getRawPreviewSource(p);
  const html = tplCode ? buildPreviewHtml(tplCode, p) : (/^\s*<(?:!doctype|html|body|div|section|style|canvas|svg)/i.test(rawSrc) ? rawSrc : "");
  if (html) {
    modal(`<h3 style="margin:0 0 8px">ตัวอย่างเว็บ: ${esc(p.name)}</h3><iframe style="width:100%;height:70vh;border:1px solid var(--bd);border-radius:10px;background:#fff" sandbox="allow-scripts allow-forms allow-modals allow-popups" srcdoc="${esc(html)}"></iframe><button class="b s f" onclick="closeM()">ปิด</button>`, "wide");
  } else if (demoUrl) {
    modal(`<h3 style="margin:0 0 8px">ตัวอย่างเว็บ</h3><iframe style="width:100%;height:70vh;border:1px solid var(--bd);border-radius:10px;background:#fff" sandbox="allow-scripts allow-forms allow-modals allow-popups" src="${esc(demoUrl)}"></iframe><div class="ac" style="margin-top:10px"><a class="b s sm" href="${esc(demoUrl)}" target="_blank" rel="noopener">เปิดในแท็บใหม่</a></div>`, "wide");
  } else {
    say("สินค้านี้ยังไม่ได้บันทึกโค้ดตัวอย่างเว็บ");
  }
};
async function hydrateProdPreview() {
  const fr = $("#pv_frame"); if (!fr || !viewProdId) return;
  const id = viewProdId;
  const p = products.find(x => x.id === id); if (!p) return;
  const code = await ensureProdCode(p);
  if (viewProdId !== id) return;
  const fr2 = $("#pv_frame"); if (!fr2) return;
  const msg = $("#pv_msg");
  if (code) { fr2.srcdoc = buildPreviewHtml(code, p); if (msg) msg.remove(); return; }
  const demoUrl = getProdDemoUrl(p);
  if (demoUrl) { fr2.src = demoUrl; if (msg) msg.remove(); return; }
  const raw = getRawPreviewSource(p);
  if (/^\s*<(?:!doctype|html|body|div|section|style|canvas|svg)/i.test(raw)) { fr2.srcdoc = raw; if (msg) msg.remove(); return; }
  fr2.style.display = "none";
  if (msg) msg.textContent = "สินค้านี้ยังไม่ได้บันทึกโค้ดตัวอย่างเว็บ";
}

function productDetailPageUI(id) {
  const p = products.find(x => x.id == id);
  if (!p) return `<div class="c">ไม่พบสินค้า <button class="b sm" onclick="closeProductPage()">กลับ</button></div>`;
  const imgs = prodImgs(p);
  const mainImg = imgs[activeImgIdx] || imgs[0] || "";
  const bn = redNote(site.buyNote);
  const revs = reviews.filter(r => r.pid === id).sort((a, b) => b.at - a.at);
  const avg = revs.length ? (revs.reduce((s, r) => s + (+r.rating || 5), 0) / revs.length).toFixed(1) : "ใหม่";

  const revListHtml = revs.map(r => {
    const uObj = { u: r.u, dn: r.dn || r.u, av: r.av || "" };
    const replies = Array.isArray(r.replies) ? r.replies : [];
    const replyHtml = replies.map(rp => `<div class="rev-reply"><b>${esc(rp.by || "ผู้ดูแล")}</b>${badgeHtml(rp.role, rp.badge, rp.badgeLabel)} <span class="mu">· ${fd(rp.at)}</span><div>${esc(rp.text || "")}</div></div>`).join("");
    return `<div class="rev-item">
      <div class="rev-head">
        <div class="rev-user">
          ${avBox(uObj, 34, r.frame, r.frameColor)}
          <div>
            <b>${esc(r.dn || r.u)}</b>${badgeHtml(r.role, r.badge, r.badgeLabel)}
            <div style="color:#f59e0b;font-size:13px">${"★".repeat(+r.rating || 5)} <span class="mu">· ${fd(r.at)}</span></div>
          </div>
        </div>
      </div>
      <div style="margin-top:6px;white-space:pre-wrap">${esc(r.text || "")}</div>
      ${replyHtml}
      ${me ? `<div class="ac" style="margin-top:8px"><input id="rep_${esc(r.id)}" placeholder="ตอบกลับรีวิวนี้..." style="flex:1;margin:0;padding:8px 11px;font-size:13px"><button class="b s sm" onclick="sendReviewReply('${esc(id)}','${esc(r.id)}')">ตอบกลับ</button></div>` : ""}
    </div>`;
  }).join("") || '<div class="mu">ยังไม่มีรีวิวสำหรับสินค้านี้</div>';

  const hasPreview = !!(isTplProduct(p) || getProdTplCode(p) || p.shareId || getProdDemoUrl(p) || /^\s*<(?:!doctype|html|body|div|section|style|canvas|svg)/i.test(getRawPreviewSource(p)));
  const prevBtn = hasPreview ? `<button class="b s" onclick="previewProd('${p.id}')">ดูตัวอย่างเต็มจอ</button>` : "";
  const actionBtns = isAdm()
    ? `${prevBtn}<button class="b" onclick="goT('a_prod');prodForm('${p.id}')">แก้ไขสินค้า</button>`
    : (oos(p) ? '<button class="b" disabled>สินค้าหมด</button>' : `${prevBtn}<button class="b s" onclick="addToCart('${p.id}')">เพิ่มลงตะกร้า</button><button class="b" id="bb" onclick="buy('${p.id}')">ซื้อเลย</button>`);

  const liveBox = hasPreview ? `<div class="c">
      <div class="r" style="margin-bottom:8px"><h3 style="margin:0">ตัวอย่างหน้าตาเว็บ (เรียลไทม์)</h3><button class="b s sm" onclick="previewProd('${p.id}')">${ico("expand")} เต็มจอ</button></div>
      <div id="pv_msg" class="mu">กำลังโหลดตัวอย่าง...</div>
      <iframe id="pv_frame" class="pv-frame" sandbox="allow-scripts allow-forms allow-modals allow-popups" title="ตัวอย่างเว็บ"></iframe>
      <div class="mu" style="margin-top:6px">ตัวอย่างนี้คือเว็บเดียวกับที่คุณจะได้รับ หลังซื้อจะแก้ข้อความ/รูปเองได้</div>
    </div>` : "";

  return `<div class="r" style="margin-bottom:12px">
      <button class="b s sm" onclick="closeProductPage()">← กลับหน้าร้าน</button>
      <span class="chip">${avg} ★ · ${revs.length} รีวิว</span>
    </div>
    <div class="c">
      ${mainImg ? `<img class="big" src="${esc(mainImg)}">` : ""}
      ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((u, i) => `<div class="thumb-box"><img src="${esc(u)}" class="${i === activeImgIdx ? "on" : ""}" onclick="pickProdImg(${i})"></div>`).join("")}</div>` : ""}
      <div class="r" style="flex-wrap:wrap">
        <h2 style="margin:0;font-size:21px">${esc(p.name)}</h2>
        <span class="pr" style="font-size:24px">${priceH(p)}</span>
      </div>
      <div class="ac" style="margin:8px 0">
        ${p.cat ? `<span class="chip">${esc(p.cat)}</span>` : ""}
        ${p.hot ? '<span class="chip ok">มาแรง</span>' : ""}
        ${isTplProduct(p) ? '<span class="chip ok">แต่งเว็บได้</span>' : ""}
        ${p.stock != null && p.stock !== "" ? `<span class="chip">คงเหลือ ${oos(p) ? 0 : p.stock} ชิ้น</span>` : '<span class="chip">ไม่จำกัดสต็อก</span>'}
      </div>
      <p class="mu" style="white-space:pre-wrap">${esc(p.desc || "ไม่มีคำอธิบายเพิ่มเติม")}</p>
      ${me && !isAdm() ? `<div class="mu">เครดิตของคุณ: <b>${wal.credits || 0} เครดิต</b></div>` : ""}
      ${bn}
      <div class="ac" style="margin-top:14px">${actionBtns}</div>
    </div>
    ${liveBox}
    <div class="c">
      <h3>รีวิวสินค้า (${revs.length})</h3>
      ${me ? `<div style="margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--bd)">
        <div class="r"><span class="mu">ให้คะแนนของคุณ:</span><div class="stars" id="rv_stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star-btn ${n <= 5 ? "on" : ""}" data-v="${n}" onclick="setRvStar(${n})">★</button>`).join("")}</div></div>
        <input id="rv_txt" placeholder="เขียนรีวิวสินค้านี้...">
        <button class="b sm f" onclick="addReview('${esc(id)}')">ส่งรีวิว</button>
      </div>` : `<div class="mu" style="margin-bottom:10px"><button class="b s sm" onclick="authUI(0)">เข้าสู่ระบบ</button> เพื่อเขียนรีวิวหรือตอบกลับ</div>`}
      ${revListHtml}
    </div>`;
}
window.setRvStar = n => {
  window.__rvStar = n;
  document.querySelectorAll("#rv_stars .star-btn").forEach(b => b.classList.toggle("on", +b.dataset.v <= n));
};
window.addReview = async id => {
  if (!me) return authUI(0);
  try {
    const text = ($("#rv_txt")?.value || "").trim(); if (!text) return say("กรอกข้อความรีวิว");
    const doc = {
      pid: id, u: me.u, dn: me.dn || me.u, av: me.av || "",
      role: me.role, badge: me.badge || "", badgeLabel: me.badgeLabel || "",
      frame: me.frame || "none", frameColor: me.frameColor || "",
      rating: window.__rvStar || 5, text, replies: [], at: Date.now()
    };
    const ref = await C("reviews").add(doc);
    reviews.unshift({ id: ref.id, ...doc });
    render(); say("บันทึกรีวิวแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.sendReviewReply = async (pid, rid) => {
  if (!me) return authUI(0);
  try {
    const inp = document.getElementById("rep_" + rid);
    const text = (inp?.value || "").trim(); if (!text) return say("กรอกข้อความตอบกลับ");
    const rv = reviews.find(x => x.id === rid); if (!rv) return;
    const reply = { by: me.dn || me.u, role: me.role, badge: me.badge || "", badgeLabel: me.badgeLabel || "", text, at: Date.now() };
    const nextReplies = [...(Array.isArray(rv.replies) ? rv.replies : []), reply];
    await D("reviews/" + rid).update({ replies: nextReplies });
    rv.replies = nextReplies;
    render(); say("ตอบกลับรีวิวแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};

window.handleCartIconClick = () => {
  if (!me) { authUI(0); return say("เข้าสู่ระบบก่อนใช้งานตะกร้า"); }
  openCartModal();
};
window.addToCart = id => {
  if (!me) { authUI(0); return say("เข้าสู่ระบบก่อนเพิ่มลงตะกร้า"); }
  const p = products.find(x => x.id === id); if (!p || oos(p)) return say("สินค้าหมด");
  const ex = cart.find(x => x.id === id);
  if (ex) ex.qty += 1; else cart.push({ id, qty: 1 });
  saveCart(); render(); say("เพิ่มลงตะกร้าแล้ว", 1);
};
window.openCartModal = () => {
  if (!me) { authUI(0); return say("เข้าสู่ระบบก่อน"); }
  if (!cart.length) return modal(`<h3 style="margin:0 0 8px">ตะกร้าสินค้า</h3><div class="mu">ยังไม่มีสินค้าในตะกร้า</div><button class="b s f" onclick="closeM()">ปิด</button>`);
  let total = 0;
  const rows = cart.map(it => {
    const p = products.find(x => x.id === it.id); if (!p) return "";
    const sub = pp(p) * it.qty; total += sub;
    return `<div class="rw"><div><b>${esc(p.name)}</b><div class="mu">${pp(p)} × ${it.qty} = ${sub} บาท</div></div><div class="ac"><button class="b s sm" onclick="chgCart('${it.id}',-1)">-</button><button class="b s sm" onclick="chgCart('${it.id}',1)">+</button></div></div>`;
  }).join("");
  modal(`<h3 style="margin:0 0 8px">ตะกร้าสินค้า (${total} บาท)</h3><div class="mu">เครดิตคงเหลือ: <b>${wal.credits || 0} บาท</b></div>${rows}<button class="b f" onclick="payCartWithCredits(${total})">ซื้อทั้งหมดด้วยเครดิต</button><button class="b s f" onclick="cart=[];saveCart();closeM();render()">ล้างตะกร้า</button>`, "wide");
};
window.chgCart = (id, d) => {
  const it = cart.find(x => x.id === id); if (!it) return;
  it.qty += d; if (it.qty <= 0) cart = cart.filter(x => x.id !== id);
  saveCart(); render(); if (cart.length) openCartModal(); else closeM();
};

function goTopUpInsufficient() {
  closeM(); viewProdId = ""; activeEditorOrderId = null; tab = "top"; render(); scrollTo(0, 0);
  say("เครดิตไม่พอ ระบบพาไปหน้าเติมเงิน");
}

async function lockOrderTpl(ord, code, fields) {
  if (!OK || !me || !ord || !code) return;
  legacyTplCache[ord.id] = { tpl: code, tplFields: fields || {} };
  try {
    await D("orderTpls/" + ord.id).set({ u: me.u, pid: ord.pid, tpl: code, tplFields: fields || {}, at: Date.now() });
  } catch (e) {}
}

async function buy(id) {
  if (!me) { authUI(0); return say("เข้าสู่ระบบก่อนสั่งซื้อ"); }
  if (busy) return; busy = true; const b = $("#bb"); if (b) b.disabled = true;
  let noMoney = false;
  try {
    const lp = products.find(x => x.id === id);
    const localCode = lp ? await ensureProdCode(lp) : "";
    let bought = null, boughtCode = "", boughtFields = {};
    await withTimeout(R.runTransaction(async t => {
      bought = null;
      const pr = D("products/" + id), wr = D("wallets/" + me.u);
      const [ps, ws] = await Promise.all([t.get(pr), t.get(wr)]);
      if (!ps.exists) throw Error("ไม่พบสินค้า");
      const p = ps.data(), d = compactWalletDoc(ws.exists ? ws.data() : {}), price = pp(p);
      if (p.stock != null && p.stock !== "" && +p.stock <= 0) throw Error("สินค้าหมด");
      if (d.credits < price) { noMoney = true; throw Error("ยอดเงินไม่พอ"); }
      const tplCode = getProdTplCode(p) || localCode;
      const tplFlag = isTplProduct(p) || !!tplCode;
      const ord = { id: rs(), name: p.name, price, at: Date.now(), pid: id, isTpl: tplFlag, editsUsed: 0, extraQuota: 0 };
      const compactOrders = [...d.orders, ord].slice(-200);
      t.set(wr, { credits: d.credits - price, orders: compactOrders, editQuota: d.editQuota, transferredIn: d.transferredIn });
      if (p.stock != null && p.stock !== "") t.update(pr, { stock: +p.stock - 1 });
      bought = ord; boughtCode = tplCode; boughtFields = p.tplFields || {};
    }), 20000);
    if (bought && boughtCode) await lockOrderTpl(bought, boughtCode, boughtFields);
    closeM(); await load();
    if (bought && bought.isTpl) {
      viewProdId = "";
      activeImgIdx = 0;
      openRealtimeTplEditor(bought.id, false);
    } else {
      render();
    }
  } catch (e) {
    if (noMoney) goTopUpInsufficient();
    else { if (b) b.disabled = false; say(ERR(e)); }
  } finally { busy = false; }
}

window.payCartWithCredits = async total => {
  if (!me) { authUI(0); return say("เข้าสู่ระบบก่อนสั่งซื้อ"); }
  if (+(wal.credits || 0) < total) return goTopUpInsufficient();
  if (busy) return; busy = true;
  let noMoney = false;
  try {
    const localCodes = {};
    for (const it of cart) {
      const lp = products.find(z => z.id === it.id);
      if (lp) localCodes[it.id] = await ensureProdCode(lp);
    }
    const bought = [], codes = {};
    await withTimeout(R.runTransaction(async t => {
      bought.length = 0;
      const wr = D("wallets/" + me.u), ws = await t.get(wr);
      const d = compactWalletDoc(ws.exists ? ws.data() : {});
      const newOrders = [...d.orders];
      let sum = 0;
      const prodSnapshots = [];
      for (const it of cart) {
        const p = products.find(z => z.id === it.id); if (!p) continue;
        const pr = D("products/" + p.id), ps = await t.get(pr);
        if (!ps.exists) throw Error("ไม่พบสินค้า: " + p.name);
        const pd = ps.data();
        const unit = (+pd.sale > 0 && +pd.sale < +pd.price) ? +pd.sale : +pd.price;
        sum += unit * it.qty;
        if (pd.stock != null && pd.stock !== "" && +pd.stock < it.qty) throw Error("สต็อกไม่พอ: " + p.name);
        prodSnapshots.push({ pr, pd, qty: it.qty, unit, localId: it.id });
      }
      if (d.credits < sum) { noMoney = true; throw Error("ยอดเงินไม่พอ"); }
      for (const entry of prodSnapshots) {
        const { pr, pd, qty, unit, localId } = entry;
        if (pd.stock != null && pd.stock !== "") t.update(pr, { stock: +pd.stock - qty });
        const tplCode = getProdTplCode(pd) || localCodes[localId] || "";
        for (let q = 0; q < qty; q++) {
          const tplFlag = isTplProduct(pd) || !!tplCode;
          const ord = { id: rs(), name: pd.name, price: unit, at: Date.now(), pid: pr.id, isTpl: tplFlag, editsUsed: 0, extraQuota: 0 };
          newOrders.push(ord); bought.push(ord);
          if (tplCode) codes[ord.id] = { code: tplCode, fields: pd.tplFields || {} };
        }
      }
      t.set(wr, { credits: d.credits - sum, orders: newOrders.slice(-200), editQuota: d.editQuota, transferredIn: d.transferredIn });
    }), 20000);
    for (const o of bought) if (codes[o.id]) await lockOrderTpl(o, codes[o.id].code, codes[o.id].fields);
    cart = []; saveCart(); closeM(); await load();
    const firstTpl = bought.find(x => x.isTpl);
    if (firstTpl) {
      viewProdId = "";
      activeImgIdx = 0;
      openRealtimeTplEditor(firstTpl.id, false);
    } else {
      render();
    }
  } catch (e) {
    if (noMoney) goTopUpInsufficient();
    else say(ERR(e));
  } finally { busy = false; }
};

function getOrderRecord(id) {
  const own = (wal.orders || []).find(o => o.id === id);
  if (own) return { kind: "own", rec: own };
  const tr = (wal.transferredIn || []).find(o => o.id === id);
  if (tr) return { kind: "tr", rec: tr };
  return null;
}
function getOrderQuota(entry) {
  if (!entry) return { used: 0, max: 0, left: 0, built: false, url: "" };
  const rec = entry.rec || {};
  const built = !!(rec.built || rec.builtUrl || +(rec.editsUsed || 0) > 0);
  return { used: built ? 1 : 0, max: 1, left: built ? 0 : 1, built, url: rec.builtUrl || "" };
}
function getOrderTemplate(rec) {
  if (legacyTplCache[rec.id] && legacyTplCache[rec.id].tpl) return legacyTplCache[rec.id];
  const prod = products.find(p => p.id === rec.pid);
  const code = getProdTplCode(prod);
  if (code) return { tpl: code, tplFields: (prod && prod.tplFields) || {} };
  return null;
}
function detectPlaceholderMax(code, prefix) {
  let max = 0;
  const rx = new RegExp("\\{\\{\\s*" + prefix + "(?:_(\\d+))?\\s*\\}\\}", "gi");
  let m;
  while ((m = rx.exec(code || ""))) {
    const idx = m[1] ? +m[1] : 1;
    if (idx > max) max = idx;
  }
  return max;
}

let rtState = null;
function replacePlaceholder(code, key, value) {
  const safeKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const val = String(value ?? "");
  return code.replace(new RegExp("\\{\\{\\s*" + safeKey + "\\s*\\}\\}", "gi"), () => val);
}
window.openRealtimeTplEditor = async function (oid, isTransferred) {
  activeEditorOrderId = oid;
  activeEditorTransferred = !!isTransferred;
  viewProdId = "";
  rtState = null;
  const entry = getOrderRecord(oid);
  if (entry && OK) {
    if (entry.kind === "own" && !legacyTplCache[oid]) {
      try {
        const snap = await withTimeout(D("orderTpls/" + oid).get(), 15000);
        if (snap.exists && snap.data().tpl) legacyTplCache[oid] = { tpl: snap.data().tpl, tplFields: snap.data().tplFields || {} };
      } catch (e) {}
    }
    const prod = products.find(p => p.id === entry.rec.pid);
    if (prod) await ensureProdCode(prod);
  }
  render();
  scrollTo(0, 0);
};
window.closeRealtimeTplEditor = function () {
  activeEditorOrderId = null;
  rtState = null;
  tab = "his";
  render();
  scrollTo(0, 0);
};
function realtimeTplPageUI() {
  const oid = activeEditorOrderId;
  const entry = getOrderRecord(oid);
  if (!entry) return `<div class="c">ไม่พบรายการสินค้า <button class="b sm" onclick="closeRealtimeTplEditor()">กลับ</button></div>`;
  const rec = entry.rec;
  const tplData = getOrderTemplate(rec);
  if (!tplData || !tplData.tpl) return `<div class="c">ไม่พบโค้ดเทมเพลตในสินค้านี้ <button class="b sm" onclick="closeRealtimeTplEditor()">กลับ</button></div>`;
  const q = getOrderQuota(entry);
  const f = tplData.tplFields || {};
  const meta = f.meta || {};
  const mText = Array.isArray(meta.texts) ? meta.texts : [];
  const mImg = Array.isArray(meta.imgs) ? meta.imgs : [];
  const mVideo = Array.isArray(meta.videos) ? meta.videos : [];
  const mMusic = Array.isArray(meta.musics) ? meta.musics : [];
  const mLink = Array.isArray(meta.links) ? meta.links : [];
  const textCount = Math.max(1, +(f.textCount || 0), mText.length, detectPlaceholderMax(tplData.tpl, "TEXT"));
  const imgCount = Math.max(1, +(f.imgCount || 0), mImg.length, detectPlaceholderMax(tplData.tpl, "IMG"));
  const videoCount = Math.max(1, +(f.videoCount || 0), mVideo.length, detectPlaceholderMax(tplData.tpl, "VIDEO"));
  const musicCount = Math.max(1, +(f.musicCount || 0), mMusic.length, detectPlaceholderMax(tplData.tpl, "MUSIC"));
  const linkCount = Math.max(1, +(f.linkCount || 0), mLink.length, detectPlaceholderMax(tplData.tpl, "LINK"));
  const hasAnims = allowedAnims(products.find(p => p.id === rec.pid)).length > 0;

  if (!rtState || rtState.oid !== oid) {
    rtState = {
      oid, isTransferred: activeEditorTransferred, baseTpl: tplData.tpl, fields: f, title: rec.name,
      activeTab: hasAnims ? "anim" : (f.title !== false ? "title" : (f.text !== false ? "text" : (f.img !== false ? "img" : "title"))),
      animId: "", animVals: {},
      vals: {
        title: "",
        texts: Array.from({ length: textCount }, () => ""),
        imgs: Array.from({ length: imgCount }, () => ""),
        imgRms: Array.from({ length: imgCount }, () => f.imgRm !== false),
        imgRm: f.imgRm !== false,
        videos: Array.from({ length: videoCount }, () => ""),
        musics: Array.from({ length: musicCount }, () => ""),
        links: Array.from({ length: linkCount }, () => ""),
        color: "#0f766e"
      }
    };
  }

  const hostUrl = safeUrl(site.imgHostUrl) || "https://imgbb.com";
  const hostBtn = `<a class="b f" style="margin-top:6px" href="${esc(hostUrl)}" target="_blank" rel="noopener">${esc(site.imgHostLabel || "ไปเว็บฝากรูป / แปลงรูปเป็นลิงก์")}</a>`;
  const hostNote = redNote(site.imgHostNote || "หากรูปมีขนาดใหญ่หรือใส่หลายรูป กดปุ่มด้านล่างเพื่อไปแปลงรูปเป็นลิงก์แล้วนำมาวางได้ทันที", "หมายเหตุการใส่รูป & ลิงก์");

  const fieldHead = (defaultTitle, customTitle, defaultNote, customNote, tag) => {
    const t = (customTitle || "").trim() || defaultTitle;
    const n = (customNote || "").trim() || defaultNote;
    return `<div class="fld-heading">${esc(t)} <span class="mu" style="font-size:11.5px;font-weight:400">(${esc(tag)})</span></div>${n ? `<div class="fld-note">${esc(n)}</div>` : ""}`;
  };

  const tabs = [];
  if (hasAnims) tabs.push(["anim", "แอนิเมชัน", animBoxHtml(rec)]);
  if (f.title !== false) {
    tabs.push(["title", "หัวข้อ", fieldHead("หัวข้อ / ชื่อหลัก", meta.titleLabel, "", meta.titleNote, "{{TITLE}}") + `<input id="rt_title" value="${esc(rtState.vals.title)}" placeholder="${esc(meta.titleExample || "เช่น ชื่อเรื่อง")}" oninput="rtSync()">`]);
  }
  if (f.text !== false) {
    let tHtml = "";
    for (let i = 0; i < textCount; i++) {
      const ph = i === 0 ? "{{TEXT}}" : `{{TEXT_${i + 1}}}`;
      const tm = mText[i] || {};
      tHtml += `<div class="tpl-meta-box">
        ${fieldHead(`ข้อความที่ ${i + 1}`, tm.label, "", tm.note, ph)}
        <textarea id="rt_txt_${i}" placeholder="${esc(tm.example || "ข้อความ")}" oninput="rtSync()">${esc(rtState.vals.texts[i] || "")}</textarea>
      </div>`;
    }
    tabs.push(["text", "ข้อความ", tHtml]);
  }
  if (f.img !== false) {
    let iHtml = `<div class="c" style="padding:12px;margin:0 0 10px">${hostNote}${hostBtn}</div>`;
    for (let i = 0; i < imgCount; i++) {
      const ph = i === 0 ? "{{IMG}}" : `{{IMG_${i + 1}}}`;
      const im = mImg[i] || {};
      const curImg = rtState.vals.imgs[i] || "";
      const rmOn = rtState.vals.imgRms ? !!rtState.vals.imgRms[i] : true;
      const assetPick = assets.length
        ? `<details style="margin-top:6px"><summary class="mu" style="cursor:pointer">เลือกรูปสำเร็จรูปในร้าน (${assets.length})</summary><div class="asset-grid">${assets.map(a => `<div class="asset-item" onclick="rtPickAsset(${i},'${esc(a.url)}')"><img src="${esc(a.url)}"><span>${esc(a.name || "รูป")}</span></div>`).join("")}</div></details>`
        : "";
      iHtml += `<div class="tpl-meta-box">
        ${fieldHead(`รูปที่ ${i + 1}`, im.label, "", im.note, ph)}
        <label class="cl" style="padding:4px 0"><span>ลบพื้นหลังรูปนี้ (ช่องที่ ${i + 1})</span><input type="checkbox" id="rt_rm_${i}" ${rmOn ? "checked" : ""} onchange="if(rtState&&rtState.vals.imgRms)rtState.vals.imgRms[${i}]=this.checked"></label>
        <input type="file" accept="image/*" onchange="rtUploadImg(${i},this)">
        <input id="rt_imgu_${i}" value="${esc(safeUrl(curImg) ? curImg : "")}" placeholder="${esc(im.example || "หรือวางลิงก์รูป https://...")}" oninput="rtSetImgUrl(${i},this.value)">
        <div id="rt_img_prev_${i}" class="img-preview-row">${curImg ? `<img src="${esc(curImg)}"><button type="button" class="b d sm" onclick="rtClearImg(${i})">ลบรูป</button>` : ""}</div>
        ${assetPick}
      </div>`;
    }
    tabs.push(["img", "รูปภาพ", iHtml]);
  }
  if (f.video) {
    let vHtml = "";
    for (let i = 0; i < videoCount; i++) {
      const ph = i === 0 ? "{{VIDEO}}" : `{{VIDEO_${i + 1}}}`;
      const vm = mVideo[i] || {};
      vHtml += `<div class="tpl-meta-box">
        ${fieldHead(`วิดีโอที่ ${i + 1}`, vm.label || (i === 0 ? meta.videoLabel : ""), "", vm.note || (i === 0 ? meta.videoNote : ""), ph)}
        <input id="rt_video_${i}" value="${esc(rtState.vals.videos[i] || "")}" placeholder="${esc(vm.example || meta.videoExample || "https://...")}" oninput="rtSync()">
      </div>`;
    }
    tabs.push(["video", "วิดีโอ", vHtml]);
  }
  if (f.music) {
    let mHtml = "";
    for (let i = 0; i < musicCount; i++) {
      const ph = i === 0 ? "{{MUSIC}}" : `{{MUSIC_${i + 1}}}`;
      const mm = mMusic[i] || {};
      mHtml += `<div class="tpl-meta-box">
        ${fieldHead(`เพลงที่ ${i + 1}`, mm.label || (i === 0 ? meta.musicLabel : ""), "", mm.note || (i === 0 ? meta.musicNote : ""), ph)}
        <input id="rt_music_${i}" value="${esc(rtState.vals.musics[i] || "")}" placeholder="${esc(mm.example || meta.musicExample || "https://...")}" oninput="rtSync()">
      </div>`;
    }
    tabs.push(["music", "เพลง", mHtml]);
  }
  if (f.color) tabs.push(["color", "สีธีม", fieldHead("สีธีมหลัก", meta.colorLabel, "", meta.colorNote, "{{COLOR}}") + `<input type="color" id="rt_color" value="${esc(hx(rtState.vals.color, "#0f766e"))}" oninput="rtSync()">`]);
  if (f.link) {
    let lHtml = "";
    for (let i = 0; i < linkCount; i++) {
      const ph = i === 0 ? "{{LINK}}" : `{{LINK_${i + 1}}}`;
      const lm = mLink[i] || {};
      lHtml += `<div class="tpl-meta-box">
        ${fieldHead(`ลิงก์ที่ ${i + 1}`, lm.label || (i === 0 ? meta.linkLabel : ""), "", lm.note || (i === 0 ? meta.linkNote : ""), ph)}
        <input id="rt_link_${i}" value="${esc(rtState.vals.links[i] || "")}" placeholder="${esc(lm.example || meta.linkExample || "https://...")}" oninput="rtSync()">
      </div>`;
    }
    tabs.push(["link", "ลิงก์", lHtml]);
  }

  if (!tabs.some(t => t[0] === rtState.activeTab) && tabs.length) rtState.activeTab = tabs[0][0];

  const rtPos = ["right", "bottom", "left", "top", "tabs"].includes(site.rtLayout) ? site.rtLayout : "right";
  const showPrevTab = rtPos !== "tabs" || rtState.activeTab === "preview";
  const showEditTab = rtPos !== "tabs" || rtState.activeTab !== "preview";

  const tabBar = tabs.length
    ? `<div class="rt-tabs">${tabs.map(([k, label], i) => `${i > 0 ? '<span class="rt-sep">|</span>' : ""}<button type="button" class="rt-tab ${rtState.activeTab === k ? "on" : ""}" data-t="${k}" onclick="rtSwitchTab('${k}')">${esc(label)}</button>`).join("")}${rtPos === "tabs" ? `<span class="rt-sep">|</span><button type="button" class="rt-tab ${rtState.activeTab === "preview" ? "on" : ""}" data-t="preview" onclick="rtSwitchTab('preview')">ตัวอย่างเรียลไทม์</button>` : ""}</div>`
    : "";
  const panes = tabs.map(([k, , content]) => `<div class="rt-pane ${rtState.activeTab === k ? "on" : ""}" id="rt_pane_${k}">${content}</div>`).join("");

  return `<div class="r" style="margin-bottom:12px">
    <button class="b s sm" onclick="closeRealtimeTplEditor()">← กลับประวัติสั่งซื้อ</button>
    <span class="chip ${q.left > 0 ? "ok" : "er"}">${q.built ? "สร้างเว็บแล้ว" : "พร้อมสร้างเว็บ"}</span>
  </div>
  ${tabBar}
  <div class="rt-grid pos-${rtPos}" style="margin-top:8px">
    <div class="c rt-edit-col ${showEditTab ? "" : "hide-tab"}" style="margin:0">
      <h3>${esc(rec.name)}</h3>
      ${panes || '<div class="mu">สินค้านี้ไม่มีช่องให้ปรับแต่งเพิ่มเติม</div>'}
      ${q.built
        ? `<div id="rt_out" style="margin-top:8px">${q.url ? `<input value="${esc(q.url)}" readonly onclick="this.select()"><div class="ac" style="margin-top:6px"><button class="b sm" onclick="copyText('${esc(q.url)}','คัดลอกลิงก์แล้ว')">คัดลอกลิงก์</button><a class="b s sm" href="${esc(q.url)}" target="_blank" rel="noopener">เปิดดูเว็บ</a></div>` : '<div class="mu">รายการนี้สร้างเว็บไปแล้ว</div>'}</div>`
        : `<button class="b f" id="rt_gen_btn" onclick="rtGenerateLink()">สร้างเว็บ</button><div id="rt_out" style="margin-top:8px"></div>`
      }
    </div>
    <div class="c rt-prev-col ${showPrevTab ? "" : "hide-tab"}" style="margin:0">
      <h3>ตัวอย่างเว็บแบบเรียลไทม์</h3>
      <iframe id="rt_frame" class="rt-frame" sandbox="allow-scripts allow-forms allow-modals allow-popups"></iframe>
    </div>
  </div>`;
}
window.rtSwitchTab = k => {
  if (!rtState) return;
  rtState.activeTab = k;
  const rtPos = ["right", "bottom", "left", "top", "tabs"].includes(site.rtLayout) ? site.rtLayout : "right";
  if (rtPos === "tabs") {
    render();
    return;
  }
  document.querySelectorAll(".rt-tab").forEach(b => b.classList.toggle("on", b.dataset.t === k));
  document.querySelectorAll(".rt-pane").forEach(p => p.classList.toggle("on", p.id === "rt_pane_" + k));
};
window.rtUploadImg = async (idx, inp) => {
  const f = inp.files && inp.files[0]; if (!f || !rtState) return;
  try {
    const rmEl = document.getElementById("rt_rm_" + idx);
    const rm = rmEl ? rmEl.checked : (rtState.vals.imgRms ? !!rtState.vals.imgRms[idx] : true);
    const dataUrl = await pic(f, 700, rm);
    rtState.vals.imgs[idx] = dataUrl;
    const uEl = document.getElementById("rt_imgu_" + idx);
    if (uEl) uEl.value = "";
    const prev = document.getElementById("rt_img_prev_" + idx);
    if (prev) prev.innerHTML = `<img src="${dataUrl}"><button type="button" class="b d sm" onclick="rtClearImg(${idx})">ลบรูป</button>`;
    rtSync();
    say(rm ? "ลบพื้นหลังและอัปเดตรูปแล้ว" : "อัปเดตรูปแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.rtClearImg = idx => {
  if (!rtState) return;
  rtState.vals.imgs[idx] = "";
  const uEl = document.getElementById("rt_imgu_" + idx);
  if (uEl) uEl.value = "";
  const prev = document.getElementById("rt_img_prev_" + idx);
  if (prev) prev.innerHTML = "";
  rtSync();
  say("ลบรูปแล้ว", 1);
};
window.rtSetImgUrl = (idx, val) => {
  if (!rtState) return;
  rtState.vals.imgs[idx] = (val || "").trim();
  const prev = document.getElementById("rt_img_prev_" + idx);
  if (prev) prev.innerHTML = rtState.vals.imgs[idx] ? `<img src="${esc(rtState.vals.imgs[idx])}"><button type="button" class="b d sm" onclick="rtClearImg(${idx})">ลบรูป</button>` : "";
  rtSync();
};
window.rtPickAsset = (idx, url) => {
  if (!rtState) return;
  rtState.vals.imgs[idx] = url;
  const uEl = document.getElementById("rt_imgu_" + idx);
  if (uEl) uEl.value = url;
  const prev = document.getElementById("rt_img_prev_" + idx);
  if (prev) prev.innerHTML = `<img src="${esc(url)}"><button type="button" class="b d sm" onclick="rtClearImg(${idx})">ลบรูป</button>`;
  rtSync();
  say("เลือกรูปจากคลังแล้ว", 1);
};
function composeRealtimeHtml() {
  if (!rtState) return "";
  let code = rtState.baseTpl;
  const v = rtState.vals;
  const title = $("#rt_title") ? $("#rt_title").value : v.title;
  v.title = title;
  code = replacePlaceholder(code, "TITLE", esc(title));
  v.texts.forEach((t, i) => {
    const el = document.getElementById("rt_txt_" + i);
    const val = el ? el.value : t;
    v.texts[i] = val;
    if (i === 0) code = replacePlaceholder(code, "TEXT", esc(val));
    code = replacePlaceholder(code, "TEXT_" + (i + 1), esc(val));
  });
  v.imgs.forEach((im, i) => {
    const uEl = document.getElementById("rt_imgu_" + i);
    const val = (uEl && uEl.value.trim()) ? uEl.value.trim() : im;
    v.imgs[i] = val;
    if (i === 0) code = replacePlaceholder(code, "IMG", val);
    code = replacePlaceholder(code, "IMG_" + (i + 1), val);
  });
  (v.videos || []).forEach((vd, i) => {
    const el = document.getElementById("rt_video_" + i);
    const val = el ? el.value.trim() : vd;
    v.videos[i] = val;
    if (i === 0) code = replacePlaceholder(code, "VIDEO", val);
    code = replacePlaceholder(code, "VIDEO_" + (i + 1), val);
  });
  (v.musics || []).forEach((ms, i) => {
    const el = document.getElementById("rt_music_" + i);
    const val = el ? el.value.trim() : ms;
    v.musics[i] = val;
    if (i === 0) code = replacePlaceholder(code, "MUSIC", val);
    code = replacePlaceholder(code, "MUSIC_" + (i + 1), val);
  });
  if ($("#rt_color")) { v.color = $("#rt_color").value || "#0f766e"; code = replacePlaceholder(code, "COLOR", v.color); }
  (v.links || []).forEach((lk, i) => {
    const el = document.getElementById("rt_link_" + i);
    const val = el ? el.value.trim() : lk;
    v.links[i] = val;
    if (i === 0) code = replacePlaceholder(code, "LINK", val);
    code = replacePlaceholder(code, "LINK_" + (i + 1), val);
  });
  code = injectAnim(code);
  return code;
}
window.rtSync = () => {
  const fr = $("#rt_frame"); if (!fr || !rtState) return;
  fr.srcdoc = composeRealtimeHtml();
};
window.rtGenerateLink = async () => {
  if (!rtState || !me) return;
  const btn = $("#rt_gen_btn");
  if (btn) btn.disabled = true;
  try {
    const entry = getOrderRecord(rtState.oid); if (!entry) return;
    const q = getOrderQuota(entry);
    if (q.built) return say("รายการนี้สร้างเว็บไปแล้ว");
    const html = minifyCode(composeRealtimeHtml());
    const res = await createShortLink(html, rtState.title);

    const wr = D("wallets/" + me.u);
    await withTimeout(R.runTransaction(async t => {
      const ws = await t.get(wr);
      const d = compactWalletDoc(ws.exists ? ws.data() : {});
      if (entry.kind === "own") {
        d.orders = d.orders.map(o => o.id === rtState.oid ? { ...o, built: true, builtUrl: res.url, editsUsed: +(o.editsUsed || 0) + 1 } : o);
      } else {
        d.transferredIn = d.transferredIn.map(o => o.id === rtState.oid ? { ...o, built: true, builtUrl: res.url, editsUsed: +(o.editsUsed || 0) + 1 } : o);
      }
      t.set(wr, d);
    }), 20000);
    await load();
    const outEl = $("#rt_out");
    if (outEl) outEl.innerHTML = `<input value="${esc(res.url)}" readonly onclick="this.select()"><div class="ac" style="margin-top:6px"><button class="b sm" onclick="copyText('${esc(res.url)}','คัดลอกลิงก์แล้ว')">คัดลอกลิงก์</button><a class="b s sm" href="${esc(res.url)}" target="_blank" rel="noopener">เปิดดูเว็บ</a></div>`;
    if (btn) btn.style.display = "none";
    say("สร้างเว็บเรียบร้อย", 1);
  } catch (e) {
    say(ERR(e));
    if (btn) btn.disabled = false;
  }
};

window.openGiftEditModal = oid => {
  const own = (wal.orders || []).find(o => o.id === oid); if (!own) return;
  modal(`<h3 style="margin:0 0 8px">โอนสิทธิ์แต่งเว็บ: ${esc(own.name)}</h3>
    <input id="ge_to" placeholder="ชื่อผู้ใช้ผู้รับสิทธิ์">
    <input id="ge_max" type="number" min="1" max="20" value="1" placeholder="จำนวนครั้งที่ให้ผู้รับแต่งได้">
    <button class="b f" onclick="confirmGiftEdit('${esc(oid)}')">โอนสิทธิ์ให้ผู้ใช้นี้</button>`);
};
window.confirmGiftEdit = async oid => {
  const toU = ($("#ge_to")?.value || "").trim();
  const maxEdits = Math.max(1, Math.min(20, +($("#ge_max")?.value || 1)));
  if (!toU || toU === me.u) return say("กรอกชื่อผู้ใช้ผู้รับให้ถูกต้อง");
  try {
    const acc = await withTimeout(D("accounts/" + toU).get(), 15000);
    if (!acc.exists) return say("ไม่พบบัญชีผู้รับ");
    const own = (wal.orders || []).find(o => o.id === oid); if (!own) return;
    await withTimeout(R.runTransaction(async t => {
      const myRef = D("wallets/" + me.u), toRef = D("wallets/" + toU);
      const [myS, toS] = await Promise.all([t.get(myRef), t.get(toRef)]);
      const myD = compactWalletDoc(myS.exists ? myS.data() : {});
      const toD = compactWalletDoc(toS.exists ? toS.data() : {});
      myD.orders = myD.orders.map(o => o.id === oid ? { ...o, giftedTo: toU } : o);
      toD.transferredIn.push({ id: "tr_" + rs(), name: own.name, pid: own.pid, from: me.u, at: Date.now(), editsUsed: 0, maxEdits });
      t.set(myRef, myD);
      t.set(toRef, toD);
    }), 20000);
    closeM(); await load(); render(); say("โอนสิทธิ์แต่งเว็บให้ " + toU + " แล้ว", 1);
  } catch (e) { say(ERR(e)); }
};

function hisUI() {
  const ownRows = (wal.orders || []).slice().reverse().map(o => {
    const q = getOrderQuota({ kind: "own", rec: o });
    const btns = o.isTpl
      ? (q.built
          ? `${q.url ? `<a class="b sm" href="${esc(q.url)}" target="_blank" rel="noopener">เปิดดูเว็บ</a><button class="b s sm" onclick="copyText('${esc(q.url)}','คัดลอกลิงก์แล้ว')">คัดลอก</button>` : '<span class="chip">สร้างแล้ว</span>'}`
          : `<button class="b sm" onclick="openRealtimeTplEditor('${esc(o.id)}',false)">แต่ง / สร้างเว็บ</button><button class="b s sm" onclick="openGiftEditModal('${esc(o.id)}')">โอนสิทธิ์</button>`)
      : "";
    return `<div class="rw"><div><b>${esc(o.name)}</b><div class="mu">${fd(o.at)}${o.giftedTo ? ` · โอนสิทธิ์ให้ ${esc(o.giftedTo)}` : ""}</div></div><span class="ac">${btns}<b>${o.price} บาท</b></span></div>`;
  }).join("");
  const trRows = (wal.transferredIn || []).slice().reverse().map(o => {
    const q = getOrderQuota({ kind: "tr", rec: o });
    const btns = q.built
      ? `${q.url ? `<a class="b sm" href="${esc(q.url)}" target="_blank" rel="noopener">เปิดดูเว็บ</a><button class="b s sm" onclick="copyText('${esc(q.url)}','คัดลอกลิงก์แล้ว')">คัดลอก</button>` : '<span class="chip">สร้างแล้ว</span>'}`
      : `<button class="b sm" onclick="openRealtimeTplEditor('${esc(o.id)}',true)">แต่ง / สร้างเว็บ</button>`;
    return `<div class="rw"><div><b>${esc(o.name)}</b> <span class="chip ok">รับสิทธิ์จาก ${esc(o.from)}</span><div class="mu">${fd(o.at)}</div></div><span class="ac">${btns}</span></div>`;
  }).join("");
  return `<div class="c"><h3>ประวัติสั่งซื้อ</h3>${ownRows || '<span class="mu">ยังไม่มี</span>'}</div>` +
    (trRows ? `<div class="c"><h3>สิทธิ์แต่งเว็บที่ได้รับจากผู้อื่น</h3>${trRows}</div>` : "");
}

function infoUI() {
  const ln = u => /^https:\/\//.test(u || "") ? esc(u) : "";
  return (site.about ? `<div class="c" style="white-space:pre-wrap">${esc(site.about)}</div>` : "") +
    `<div class="c"><h3>ติดต่อร้าน</h3><div class="ac" style="margin-top:8px">${ln(site.line) ? `<a class="b" style="background:#06C755;border-color:#06C755;color:#fff" href="${ln(site.line)}" target="_blank" rel="noopener">LINE</a>` : ""}${ln(site.ig) ? `<a class="b s" href="${ln(site.ig)}" target="_blank" rel="noopener">Instagram</a>` : ""}${!ln(site.line) && !ln(site.ig) ? '<span class="mu">ร้านยังไม่ได้ใส่ช่องทางติดต่อ</span>' : ""}</div></div>`;
}

function topUI() {
  const tn = redNote(site.topNote);
  const tw = (site.twPay || site.twQr) ? `<div class="c"><h3>เติมผ่าน TrueMoney</h3>${site.twQr ? `<img src="${esc(site.twQr)}" style="max-width:200px;border-radius:10px;display:block;margin-bottom:10px">` : ""}<div class="mu" style="white-space:pre-wrap">${esc(site.twPay || "")}</div><input id="tma" type="number" min="1" placeholder="จำนวนเงิน (บาท)"><input id="tml" placeholder="ลิงก์ซองอั่งเปา (ถ้ามี)"><input id="tms" type="file" accept="image/*"><button class="b f" onclick="sendTM()">แจ้งเติมเงิน TrueMoney</button></div>` : "";
  return `${tn}${tw}<div class="c"><h3>เติมเงินด้วยสลิป</h3>${site.qr || site.pay ? `${site.qr ? `<img src="${esc(site.qr)}" style="max-width:200px;border-radius:10px;display:block;margin-bottom:10px">` : ""}<div class="mu" style="white-space:pre-wrap">${esc(site.pay || "")}</div><input id="ta" type="number" min="1" placeholder="จำนวนเงินที่โอน (บาท)"><input id="ts" type="file" accept="image/*"><button class="b f" id="tb" onclick="sendSlip()">แจ้งโอน</button>` : '<div class="mu">ร้านนี้ยังไม่เปิดเติมเงินด้วยสลิป</div>'}</div><div class="c"><h3>ใส่คีย์เติมเงิน</h3><input id="k" placeholder="XXXX-XXXX-XXXX" autocapitalize="characters"><button class="b f" onclick="redeem()">ยืนยัน</button></div>${tops.length ? `<div class="c"><h3>ประวัติแจ้งโอน</h3>${tops.map(t => `<div class="rw"><span>${t.amount} บาท<div class="mu">${fd(t.at)}</div></span>${stChip(t.status)}</div>`).join("")}</div>` : ""}`;
}
const SN = { pending: ["รอตรวจสอบ", ""], approved: ["อนุมัติแล้ว", "ok"], rejected: ["ไม่อนุมัติ", "er"] };
const stChip = s => `<span class="chip ${(SN[s] || ["", ""])[1]}">${(SN[s] || [s, ""])[0]}</span>`;
function showTopDonePopup(title) {
  if (site.topDoneOn === false) return;
  const note = site.topDoneNote || "", img = site.topDoneImg || "", lnk = /^https?:\/\//.test(site.topDoneLink || "") ? site.topDoneLink : "", lbl = site.topDoneLinkLabel || "เปิดลิงก์ / แอปอื่น";
  if (!note && !img && !lnk) return;
  modal(`<h3 style="margin:0 0 8px">${esc(title || "แจ้งทำรายการสำเร็จ")}</h3>${img ? `<img src="${esc(img)}" style="width:100%;height:auto;border-radius:10px;display:block;margin-bottom:10px">` : ""}${redNote(note)}${lnk ? `<a class="b f" style="display:block;text-align:center" href="${esc(lnk)}" target="_blank" rel="noopener">${esc(lbl)}</a>` : ""}<button class="b s f" onclick="closeM()">ปิด</button>`);
}
async function sendSlip() {
  const a = +($("#ta").value || 0), f = $("#ts").files[0];
  if (!(a > 0)) return say("กรอกจำนวนเงิน"); if (!f) return say("แนบสลิป");
  if (busy) return; busy = true; const b = $("#tb"); if (b) b.disabled = true;
  try {
    await D("topups/" + rs()).set({ u: me.u, amount: a, img: await pic(f, 700), at: Date.now(), status: "pending" });
    await load(); render(); say("แจ้งโอนแล้ว รอแอดมินตรวจสอบ", 1); showTopDonePopup("ส่งสลิปเรียบร้อยแล้ว");
  } catch (e) { if (b) b.disabled = false; say(ERR(e)); } finally { busy = false; }
}
window.sendTM = async () => {
  const a = +($("#tma").value || 0), f = $("#tms").files[0], l = ($("#tml").value || "").trim();
  if (!(a > 0)) return say("กรอกจำนวนเงิน"); if (!f) return say("แนบสลิป");
  if (busy) return; busy = true;
  try {
    await D("topups/" + rs()).set({ u: me.u, amount: a, link: l, img: await pic(f, 700), at: Date.now(), status: "pending", method: "truemoney" });
    await load(); render(); say("แจ้งเติมเงิน TrueMoney แล้ว", 1); showTopDonePopup("ส่งข้อมูลเรียบร้อยแล้ว");
  } catch (e) { say(ERR(e)); } finally { busy = false; }
};
async function redeem() {
  const c = $("#k").value.trim().toUpperCase(); if (!c) return say("กรอกคีย์");
  if (busy) return; busy = true;
  try {
    let val = 0;
    await withTimeout(R.runTransaction(async t => {
      const kr = D("keys/" + c), wr = D("wallets/" + me.u);
      const [k, w] = await Promise.all([t.get(kr), t.get(wr)]);
      if (!k.exists || k.data().used) throw Error("คีย์ไม่ถูกต้องหรือถูกใช้แล้ว");
      val = k.data().credits; const x = compactWalletDoc(w.exists ? w.data() : {});
      t.update(kr, { used: true, usedBy: me.u, usedAt: Date.now() });
      t.set(wr, { credits: x.credits + val, orders: x.orders, editQuota: x.editQuota, transferredIn: x.transferredIn });
    }), 20000);
    await load(); render(); topDone(val); confetti(); setTimeout(() => showTopDonePopup("เติมเงินสำเร็จแล้ว"), 1800);
  } catch (e) { say(ERR(e)); } finally { busy = false; }
}

const RX = /(\/\/[^\n]*|<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(<\/?[a-zA-Z][\w-]*|\/?>)|\b(function|var|let|const|return|if|else|for|while|new|async|await|class|try|catch|throw|switch|case|break|true|false|null|this|document|window)\b|(\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|ms|s)?|#[0-9a-fA-F]{3,8}\b)|([\w-]+)(?=\s*[:=](?!=))/g;
function hlCode(code) {
  let out = "", last = 0, m; RX.lastIndex = 0;
  while ((m = RX.exec(code))) {
    if (!m[0]) { RX.lastIndex++; continue; }
    out += esc(code.slice(last, m.index));
    const c = m[1] ? "cm" : m[2] ? "st" : m[3] ? "tg" : m[4] ? "kw" : m[5] ? "nu" : "at";
    out += `<span class="c-${c}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}

function codeToolUI() {
  return `<div class="c code-stage ${codeFullscreen ? "is-fs" : ""}">
    <div class="r" style="margin-bottom:6px">
      <h3 style="margin:0">โค้ดเว็บ (HTML, CSS, JavaScript)</h3>
      <button class="b s sm" onclick="toggleCodeFullscreen()">${ico("expand")} ${codeFullscreen ? "ออกจากเต็มจอ" : "เต็มจอ"}</button>
    </div>
    <div class="mu" style="margin-bottom:6px">หลังบ้านลิงก์สั้น: <b>Firebase Firestore (shares/รหัส 6 ตัว)</b> — รองรับ {{TITLE}} {{TEXT_1..N}} {{IMG_1..N}} {{VIDEO_1..N}} {{MUSIC_1..N}} {{COLOR}} {{LINK_1..N}}</div>
    <div class="ed ${codeFullscreen ? "fs" : ""}"><pre id="hl"></pre><textarea id="ct_code" spellcheck="false" placeholder="วางโค้ดตรงนี้..."></textarea></div>
    <label class="cl">ย่อโค้ดก่อนบันทึก<input type="checkbox" id="ct_mini" checked></label>
    <div class="ac" style="margin-top:8px">
      <button class="b" onclick="ctMakeLink()">สร้างลิงก์สั้น</button>
      <button class="b s" onclick="ctPrev()">ดูตัวอย่าง</button>
      <button class="b s" onclick="openSellTpl()">+ ลงขายเป็นสินค้า (ให้ลูกค้าแต่งเอง)</button>
      <button class="b d sm" onclick="$('#ct_code').value='';ctPaint()">ล้าง</button>
    </div>
    <div id="ct_linkbox" style="margin-top:10px"></div>
  </div>
  <div class="c"><h3>ประวัติลิงก์ที่สร้าง</h3><div id="ct_hist">${codeHist.map((x, i) => `<div class="rw">
    <div><b>${esc(x.title)}</b><div class="mu">${esc(x.time)}</div></div>
    <span class="ac">
      <button class="b sm" onclick="copyText('${esc(x.link)}','คัดลอกลิงก์แล้ว')">คัดลอก</button>
      <button class="b s sm" onclick="ctLoad(${i})">โหลด</button>
      <button class="b s sm" onclick="ctRename(${i})">แก้ชื่อ</button>
      <button class="b d sm" onclick="ctDelete(${i})">ลบ</button>
    </span>
  </div>`).join("") || '<span class="mu">ยังไม่มีประวัติ</span>'}</div></div>`;
}
window.toggleCodeFullscreen = () => {
  const curCode = $("#ct_code")?.value;
  codeFullscreen = !codeFullscreen;
  render();
  if (typeof curCode === "string") {
    const el = $("#ct_code"); if (el) { el.value = curCode; ctPaint(); }
  }
};
window.ctPaint = () => { const t = $("#ct_code"), h = $("#hl"); if (!t || !h) return; h.innerHTML = hlCode(t.value) + "\n"; h.scrollTop = t.scrollTop; h.scrollLeft = t.scrollLeft; };
window.ctPrev = () => { const v = $("#ct_code")?.value || ""; modal(`<h3 style="margin:0 0 8px">ตัวอย่างเว็บ</h3><iframe style="width:100%;height:400px;border:1px solid var(--bd);border-radius:10px;background:#fff" sandbox="allow-scripts allow-forms allow-modals allow-popups" srcdoc="${esc(v)}"></iframe>`, "wide"); };
window.ctMakeLink = async () => {
  try {
    const raw = $("#ct_code")?.value || ""; if (!raw.trim()) return say("ยังไม่มีโค้ด");
    const src = $("#ct_mini")?.checked ? minifyCode(raw) : raw;
    const title = (raw.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || "เว็บไม่มีชื่อ";
    const res = await createShortLink(src, title);
    window.__lastShareId = res.id || "";
    codeHist = [{ id: res.id || "", title, code: raw, link: res.url, time: new Date().toLocaleString("th-TH") }, ...codeHist].slice(0, 50);
    saveCodeHist();
    render();
    const lb = $("#ct_linkbox");
    if (lb) lb.innerHTML = `<input value="${esc(res.url)}" readonly onclick="this.select()"><div class="mu" style="margin-top:4px">โหมด: ${res.mode === "firestore" ? "Firestore (รหัส " + esc(res.id) + ")" : "ลิงก์บีบอัดสำรอง"}</div><button class="b sm" onclick="copyText('${esc(res.url)}','คัดลอกลิงก์แล้ว')">คัดลอกลิงก์</button>`;
    say("สร้างลิงก์สั้นแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.ctLoad = i => {
  const x = codeHist[i]; if (!x) return;
  tab = "codetool"; viewProdId = ""; render();
  setTimeout(() => { const el = $("#ct_code"); if (el) { el.value = x.code; ctPaint(); } }, 50);
};
window.ctRename = i => {
  const x = codeHist[i]; if (!x) return;
  modal(`<h3 style="margin:0 0 8px">แก้ไขชื่อลิงก์</h3>
    <input id="rn_title" value="${esc(x.title || "")}" placeholder="ชื่อใหม่">
    <button class="b f" onclick="confirmCtRename(${i})">บันทึกชื่อ</button>`);
};
window.confirmCtRename = async i => {
  const x = codeHist[i]; if (!x) return;
  const nextTitle = ($("#rn_title")?.value || "").trim() || "เว็บไม่มีชื่อ";
  x.title = nextTitle;
  saveCodeHist();
  if (OK && x.id) { try { await D("shares/" + x.id).set({ title: nextTitle }, { merge: true }); } catch (e) {} }
  closeM(); render(); say("แก้ไขชื่อแล้ว", 1);
};
window.ctDelete = async i => {
  const x = codeHist[i]; if (!x) return;
  if (OK && x.id) { try { await D("shares/" + x.id).delete(); } catch (e) {} }
  codeHist.splice(i, 1);
  saveCodeHist();
  render(); say("ลบประวัติลิงก์แล้ว", 1);
};

window.openSellTpl = () => {
  const code = $("#ct_code")?.value || ""; if (!code.trim()) return say("วางโค้ดก่อนลงขาย");
  window.__pendingTpl = code;
  const tCnt = Math.max(1, detectPlaceholderMax(code, "TEXT"));
  const iCnt = Math.max(1, detectPlaceholderMax(code, "IMG"));
  const vCnt = Math.max(1, detectPlaceholderMax(code, "VIDEO"));
  const mCnt = Math.max(1, detectPlaceholderMax(code, "MUSIC"));
  const lCnt = Math.max(1, detectPlaceholderMax(code, "LINK"));
  renderSellTplModal(tCnt, iCnt, vCnt, mCnt, lCnt);
};
function renderSellTplModal(textCount, imgCount, videoCount, musicCount, linkCount) {
  textCount = Math.max(1, Math.min(10, +textCount || 1));
  imgCount = Math.max(1, Math.min(12, +imgCount || 1));
  videoCount = Math.max(1, Math.min(10, +videoCount || 1));
  musicCount = Math.max(1, Math.min(10, +musicCount || 1));
  linkCount = Math.max(1, Math.min(10, +linkCount || 1));
  const prevName = $("#sp_name")?.value || "";
  const prevPrice = $("#sp_price")?.value || "";
  const prevStock = $("#sp_stock")?.value || "";
  const prevCat = $("#sp_cat")?.value || "";
  const tMeta = Array.from({ length: textCount }, (_, i) => `<div class="tpl-meta-box">
    <div class="fld-heading">ข้อความที่ ${i + 1} (${i === 0 ? "{{TEXT}}" : `{{TEXT_${i + 1}}}`})</div>
    <input id="tml_${i}" placeholder="หัวข้อใหญ่">
    <input id="tmn_${i}" placeholder="หมายเหตุแนะนำลูกค้า">
    <input id="tme_${i}" placeholder="ตัวอย่างในช่องกรอก">
  </div>`).join("");
  const iMeta = Array.from({ length: imgCount }, (_, i) => `<div class="tpl-meta-box">
    <div class="fld-heading">รูปที่ ${i + 1} (${i === 0 ? "{{IMG}}" : `{{IMG_${i + 1}}}`})</div>
    <input id="iml_${i}" placeholder="หัวข้อใหญ่">
    <input id="imn_${i}" placeholder="หมายเหตุแนะนำลูกค้า">
    <input id="ime_${i}" placeholder="ตัวอย่างลิงก์ https://...">
  </div>`).join("");
  const vMeta = Array.from({ length: videoCount }, (_, i) => `<div class="tpl-meta-box">
    <div class="fld-heading">วิดีโอที่ ${i + 1} (${i === 0 ? "{{VIDEO}}" : `{{VIDEO_${i + 1}}}`})</div>
    <input id="vml_${i}" placeholder="หัวข้อใหญ่">
    <input id="vmn_${i}" placeholder="หมายเหตุแนะนำลูกค้า">
    <input id="vme_${i}" placeholder="ตัวอย่างลิงก์ https://...">
  </div>`).join("");
  const mMeta = Array.from({ length: musicCount }, (_, i) => `<div class="tpl-meta-box">
    <div class="fld-heading">เพลงที่ ${i + 1} (${i === 0 ? "{{MUSIC}}" : `{{MUSIC_${i + 1}}}`})</div>
    <input id="mml_${i}" placeholder="หัวข้อใหญ่">
    <input id="mmn_${i}" placeholder="หมายเหตุแนะนำลูกค้า">
    <input id="mme_${i}" placeholder="ตัวอย่างลิงก์ https://...">
  </div>`).join("");
  const lMeta = Array.from({ length: linkCount }, (_, i) => `<div class="tpl-meta-box">
    <div class="fld-heading">ลิงก์ที่ ${i + 1} (${i === 0 ? "{{LINK}}" : `{{LINK_${i + 1}}}`})</div>
    <input id="lml_${i}" placeholder="หัวข้อใหญ่">
    <input id="lmn_${i}" placeholder="หมายเหตุแนะนำลูกค้า">
    <input id="lme_${i}" placeholder="ตัวอย่างลิงก์ https://...">
  </div>`).join("");

  const re = `renderSellTplModal($('#tf_textCount').value,$('#tf_imgCount').value,$('#tf_videoCount').value,$('#tf_musicCount').value,$('#tf_linkCount').value)`;

  modal(`<h3 style="margin:0 0 8px">ลงขายเทมเพลตเว็บ</h3>
    <input id="sp_name" placeholder="ชื่อสินค้า" value="${esc(prevName)}">
    <input id="sp_price" type="number" placeholder="ราคา (บาท)" value="${esc(prevPrice)}">
    <input id="sp_stock" type="number" placeholder="สต็อก (ว่าง = ไม่จำกัด)" value="${esc(prevStock)}">
    <input id="sp_cat" placeholder="หมวดหมู่" value="${esc(prevCat)}">
    <div class="mu" style="margin-top:8px"><b>ติ๊กเลือกช่องที่อนุญาตให้ลูกค้าปรับแต่ง:</b></div>
    <label class="cl">หัวข้อ / ชื่อ ({{TITLE}})<input type="checkbox" id="tf_title" checked></label>
    <input id="m_title_l" placeholder="หัวข้อใหญ่ {{TITLE}}">
    <input id="m_title_n" placeholder="หมายเหตุแนะนำ {{TITLE}}">
    <input id="m_title_e" placeholder="ตัวอย่าง {{TITLE}}">
    <label class="cl">ข้อความ ({{TEXT}})<input type="checkbox" id="tf_text" checked></label>
    <input id="tf_textCount" type="number" min="1" max="10" value="${textCount}" placeholder="จำนวนช่องข้อความ" onchange="${re}">
    ${tMeta}
    <label class="cl">รูปภาพ ({{IMG}})<input type="checkbox" id="tf_img" checked></label>
    <input id="tf_imgCount" type="number" min="1" max="12" value="${imgCount}" placeholder="จำนวนช่องรูปภาพ" onchange="${re}">
    ${iMeta}
    <label class="cl">อนุญาตให้ลูกค้าลบพื้นหลังรูป (เลือกทีละรูปได้)<input type="checkbox" id="tf_imgRm" checked></label>
    <label class="cl">วิดีโอ ({{VIDEO}})<input type="checkbox" id="tf_video"></label>
    <input id="tf_videoCount" type="number" min="1" max="10" value="${videoCount}" placeholder="จำนวนช่องวิดีโอ" onchange="${re}">
    ${vMeta}
    <label class="cl">เพลง ({{MUSIC}})<input type="checkbox" id="tf_music"></label>
    <input id="tf_musicCount" type="number" min="1" max="10" value="${musicCount}" placeholder="จำนวนช่องเพลง" onchange="${re}">
    ${mMeta}
    <label class="cl">สีธีม ({{COLOR}})<input type="checkbox" id="tf_color"></label>
    <label class="cl">ลิงก์ ({{LINK}})<input type="checkbox" id="tf_link"></label>
    <input id="tf_linkCount" type="number" min="1" max="10" value="${linkCount}" placeholder="จำนวนช่องลิงก์" onchange="${re}">
    ${lMeta}
    <button class="b f" onclick="saveSellTpl()">บันทึกเป็นสินค้า</button>`, "wide");
}
window.renderSellTplModal = renderSellTplModal;

window.saveSellTpl = async () => {
  try {
    const name = $("#sp_name").value.trim(), price = +$("#sp_price").value, stock = $("#sp_stock").value.trim();
    if (!name || !(price > 0)) return say("กรอกชื่อและราคา");
    const tplCode = String(window.__pendingTpl || "").trim();
    if (!tplCode) return say("ไม่พบโค้ดเทมเพลต วางโค้ดแล้วกดลงขายใหม่");
    const textCount = Math.max(1, Math.min(10, +$("#tf_textCount").value || 1));
    const imgCount = Math.max(1, Math.min(12, +$("#tf_imgCount").value || 1));
    const videoCount = Math.max(1, Math.min(10, +$("#tf_videoCount").value || 1));
    const musicCount = Math.max(1, Math.min(10, +$("#tf_musicCount").value || 1));
    const linkCount = Math.max(1, Math.min(10, +$("#tf_linkCount").value || 1));
    const meta = {
      titleLabel: ($("#m_title_l")?.value || "").trim(),
      titleNote: ($("#m_title_n")?.value || "").trim(),
      titleExample: ($("#m_title_e")?.value || "").trim(),
      texts: Array.from({ length: textCount }, (_, i) => ({
        label: (document.getElementById("tml_" + i)?.value || "").trim(),
        note: (document.getElementById("tmn_" + i)?.value || "").trim(),
        example: (document.getElementById("tme_" + i)?.value || "").trim()
      })),
      imgs: Array.from({ length: imgCount }, (_, i) => ({
        label: (document.getElementById("iml_" + i)?.value || "").trim(),
        note: (document.getElementById("imn_" + i)?.value || "").trim(),
        example: (document.getElementById("ime_" + i)?.value || "").trim()
      })),
      videos: Array.from({ length: videoCount }, (_, i) => ({
        label: (document.getElementById("vml_" + i)?.value || "").trim(),
        note: (document.getElementById("vmn_" + i)?.value || "").trim(),
        example: (document.getElementById("vme_" + i)?.value || "").trim()
      })),
      musics: Array.from({ length: musicCount }, (_, i) => ({
        label: (document.getElementById("mml_" + i)?.value || "").trim(),
        note: (document.getElementById("mmn_" + i)?.value || "").trim(),
        example: (document.getElementById("mme_" + i)?.value || "").trim()
      })),
      links: Array.from({ length: linkCount }, (_, i) => ({
        label: (document.getElementById("lml_" + i)?.value || "").trim(),
        note: (document.getElementById("lmn_" + i)?.value || "").trim(),
        example: (document.getElementById("lme_" + i)?.value || "").trim()
      }))
    };
    const tplFields = {
      title: $("#tf_title").checked, text: $("#tf_text").checked, textCount,
      img: $("#tf_img").checked, imgCount, imgRm: $("#tf_imgRm").checked,
      video: $("#tf_video").checked, videoCount,
      music: $("#tf_music").checked, musicCount,
      color: $("#tf_color").checked,
      link: $("#tf_link").checked, linkCount,
      meta
    };
    const hit = codeHist.find(x => x && x.id && String(x.code || "").trim() === tplCode);
    const shareId = hit ? hit.id : "";
    await C("products").add({ name, price, sale: 0, stock: stock === "" ? null : Math.max(0, +stock), cat: $("#sp_cat").value.trim(), hot: false, frame: "none", desc: "เว็บสำเร็จรูป ปรับแต่งเรียลไทม์ได้", img: "", imgs: [], isTpl: true, tpl: tplCode, shareId, tplFields, animAll: true, animIds: [], at: Date.now() });
    window.__pendingTpl = "";
    closeM(); await load(); tab = "a_prod"; render(); say("ลงขายเทมเพลตแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
function copyText(txt, ok) {
  const fb = () => {
    const t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select();
    let r = false; try { r = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(t); say(r ? ok : "คัดลอกไม่ได้");
  };
  try { navigator.clipboard.writeText(txt).then(() => say(ok), fb); } catch (e) { fb(); }
}

function dashUI() {
  const ap = tops.filter(t => t.status == "approved").reduce((s, t) => s + t.amount, 0);
  const ord = wals.reduce((s, w) => s + (w.orders || []).length, 0);
  const sold = wals.reduce((s, w) => s + (w.orders || []).reduce((x, o) => x + o.price, 0), 0);
  const cd = (n, v) => `<div class="c" style="margin:0"><div class="mu">${n}</div><h3 style="font-size:22px;margin:0">${v}</h3></div>`;
  return `<div class="g" style="grid-template-columns:repeat(2,1fr);gap:12px">${cd("สมาชิก", accts.length)}${cd("สินค้า", products.length)}${cd("ออเดอร์", ord)}${cd("ยอดขาย (บาท)", sold)}${cd("ยอดเติมเงิน (บาท)", ap)}${cd("รอตรวจสลิป", tops.filter(t => t.status == "pending").length)}${cd("คีย์ที่ยังไม่ใช้", keys.filter(k => !k.used).length)}${cd("สินค้าหมด", products.filter(oos).length)}</div>` +
    (isMainAdm() ? `<div class="c" style="margin-top:14px"><h3>รีเซ็ตสถิติร้าน</h3><div class="mu" style="margin-bottom:8px">ต้องยืนยันรหัสผ่านแอดมินหลักก่อนรีเซ็ตประวัติการแจ้งโอนและออเดอร์ในกระเป๋าเงิน</div><button class="b d" onclick="openResetDashModal()">รีเซ็ตสถิติร้าน (ต้องใส่รหัสผ่าน)</button></div>` : "");
}
window.openResetDashModal = () => {
  modal(`<h3 style="margin:0 0 8px">ยืนยันรหัสผ่านแอดมินเพื่อรีเซ็ตสถิติ</h3><input id="rd_pw" type="password" placeholder="กรอกรหัสผ่านแอดมินหลัก"><button class="b d f" onclick="confirmResetDash()">ยืนยันและรีเซ็ต</button><button class="b s f" onclick="closeM()">ยกเลิก</button>`);
};
window.confirmResetDash = async () => {
  try {
    const pw = ($("#rd_pw")?.value || ""); if (!pw) return say("กรอกรหัสผ่านแอดมิน");
    const snap = await D("admins/admin").get();
    if (!snap.exists || snap.data().hash !== await sha(pw, snap.data().salt)) return say("รหัสผ่านแอดมินไม่ถูกต้อง");
    const topDocs = await C("topups").get();
    for (const d of topDocs.docs) await d.ref.delete();
    const walDocs = await C("wallets").get();
    for (const d of walDocs.docs) await d.ref.update({ orders: [] });
    closeM(); await load(); render(); say("รีเซ็ตสถิติร้านแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};

function prodUI() {
  return `<div class="ac" style="margin-bottom:14px"><button class="b" style="flex:1" onclick="prodForm('')">+ เพิ่มสินค้า</button><button class="b s" onclick="goT('a_anims')">คลังอนิเมชั่น</button><button class="b s" onclick="goT('shop')">ดูหน้าร้านจริง</button></div><div class="c"><h3>สินค้าที่ลงขายทั้งหมด (${products.length})</h3>${products.map(p => {
    const acnt = allowedAnims(p).length;
    return `<div class="rw"><span><b>${esc(p.name)}</b> ${priceH(p)} · <b>สต็อก: ${p.stock == null || p.stock === "" ? "ไม่จำกัด" : p.stock}</b><div>${isTplProduct(p) ? '<span class="chip ok">แต่งเว็บได้</span> ' : ""}${acnt ? `<span class="chip ok">อนิเมชั่น ${acnt}</span> ` : ""}${p.hot ? '<span class="chip ok">มาแรง</span> ' : ""}${p.hide ? '<span class="chip">ซ่อน</span> ' : ""}${p.frame && p.frame !== "none" ? `<span class="chip">กรอบ ${esc(p.frame)}</span>` : ""}</div></span><span class="ac"><button class="b s sm" onclick="openProductPage('${p.id}')">ดูสินค้า</button><button class="b s sm" onclick="prodForm('${p.id}')">แก้ไข</button><button class="b d sm" onclick="delProd('${p.id}')">ลบ</button></span></div>`;
  }).join("") || '<span class="mu">ยังไม่มีสินค้า</span>'}</div>`;
}
let editProdImgs = [];
async function prodForm(id) {
  const p = products.find(x => x.id == id) || {};
  editProdImgs = [...prodImgs(p)];
  const code = id ? await ensureProdCode(p) : "";
  const isAll = p.animAll !== false;
  const bound = Array.isArray(p.animIds) ? p.animIds : [];
  modal(`<h3 style="margin:0 0 6px">${id ? "แก้ไขสินค้า" : "เพิ่มสินค้า"}</h3>
    <input id="en" placeholder="ชื่อสินค้า" value="${esc(p.name || "")}">
    <input id="eq" type="number" placeholder="ราคา (บาท)" value="${p.price || ""}">
    <input id="es" type="number" placeholder="ราคาลด (บาท)" value="${p.sale || ""}">
    <input id="ek" type="number" placeholder="สต็อก (ว่าง = ไม่จำกัด)" value="${p.stock ?? ""}">
    <input id="ec" placeholder="หมวดหมู่" value="${esc(p.cat || "")}">
    <select id="efr"><option value="none" ${!p.frame || p.frame == "none" ? "selected" : ""}>กรอบสินค้า: ไม่มี</option><option value="color" ${p.frame == "color" ? "selected" : ""}>กรอบสีหลัก</option><option value="rainbow" ${p.frame == "rainbow" ? "selected" : ""}>กรอบรุ้ง</option><option value="neon" ${p.frame == "neon" ? "selected" : ""}>กรอบไฟนีออน</option></select>
    <label class="cl">มาแรง<input type="checkbox" id="eh" ${p.hot ? "checked" : ""}></label>
    <label class="cl">แต่งเว็บได้ (เปิดโหมดเทมเพลต)<input type="checkbox" id="etpl_on" ${isTplProduct(p) ? "checked" : ""}></label>
    <label class="mu">โค้ดเทมเพลตของสินค้า (ตัวอย่าง + ที่ลูกค้าจะได้รับ ใช้โค้ดนี้ที่เดียว)</label>
    <textarea id="etpl_code" class="code-area" spellcheck="false" placeholder="วางโค้ดเว็บ HTML ที่นี่ (ใช้ {{TITLE}} {{TEXT_1..N}} {{IMG_1..N}} {{VIDEO_1..N}} {{MUSIC_1..N}} {{LINK_1..N}})">${esc(code)}</textarea>
    <div class="tpl-meta-box">
      <div class="fld-heading">อนิเมชั่นที่ลูกค้าเลือกได้ในสินค้านี้</div>
      <label class="cl">เปิดทุกอันในคลัง (แนะนำ)<input type="checkbox" id="ean_all" ${isAll ? "checked" : ""}></label>
      <div class="chk-list">${anims.map(a => `<label class="cl">${esc(a.name)}${a.reqRole && a.reqRole !== "all" ? ` <span class="chip">${esc(a.reqRole.toUpperCase())}</span>` : ""}<input type="checkbox" class="ean" value="${esc(a.id)}" ${bound.includes(a.id) ? "checked" : ""}></label>`).join("") || '<div class="mu">ยังไม่มีอนิเมชั่นในคลัง</div>'}</div>
    </div>
    <label class="cl">ซ่อนสินค้า<input type="checkbox" id="ehide" ${p.hide ? "checked" : ""}></label>
    <label class="mu">รูปภาพสินค้า (เลือกได้หลายรูป)</label>
    <input id="ei" type="file" accept="image/*" multiple>
    <div id="prod_img_thumbs" class="thumbs">${renderProdFormThumbs()}</div>
    <textarea id="ed" placeholder="คำอธิบาย">${esc(p.desc || "")}</textarea>
    <button class="b f" onclick="saveProd('${id}')">บันทึก</button>`, "wide");
}
window.prodForm = prodForm;
function renderProdFormThumbs() {
  return editProdImgs.map((u, i) => `<div class="thumb-box"><img src="${esc(u)}"><button type="button" class="thumb-del" onclick="removeProdFormImg(${i})">✕</button></div>`).join("");
}
window.removeProdFormImg = i => {
  editProdImgs.splice(i, 1);
  const el = $("#prod_img_thumbs"); if (el) el.innerHTML = renderProdFormThumbs();
};
async function saveProd(id) {
  try {
    const price = +$("#eq").value, name = $("#en").value.trim(), sk = $("#ek").value.trim(), sale = +$("#es").value || 0;
    if (!name || !(price > 0)) return say("กรอกชื่อและราคา");
    const existing = products.find(x => x.id == id) || {};
    const tplOn = $("#etpl_on").checked;
    const tplCode = ($("#etpl_code")?.value || "").trim();
    let imgs = [...editProdImgs];
    const files = [...($("#ei").files || [])];
    if (files.length) {
      const uploaded = await Promise.all(files.slice(0, 8).map(f => pic(f, 700)));
      imgs = [...uploaded, ...imgs].slice(0, 8);
    }
    const animAll = $("#ean_all").checked;
    const animIds = [...document.querySelectorAll(".ean:checked")].map(e => e.value);
    const d = {
      name, price, sale, stock: sk === "" ? null : Math.max(0, +sk), cat: $("#ec").value.trim(),
      frame: $("#efr").value, hot: $("#eh").checked, hide: $("#ehide").checked,
      desc: $("#ed").value.trim(),
      img: imgs[0] || "", imgs,
      isTpl: tplOn,
      animAll, animIds,
      tpl: tplCode,
      tplFields: existing.tplFields && Object.keys(existing.tplFields).length ? existing.tplFields : {
        title: true,
        text: true, textCount: Math.max(1, detectPlaceholderMax(tplCode, "TEXT")),
        img: true, imgCount: Math.max(1, detectPlaceholderMax(tplCode, "IMG")), imgRm: true,
        video: detectPlaceholderMax(tplCode, "VIDEO") > 0, videoCount: Math.max(1, detectPlaceholderMax(tplCode, "VIDEO")),
        music: detectPlaceholderMax(tplCode, "MUSIC") > 0, musicCount: Math.max(1, detectPlaceholderMax(tplCode, "MUSIC")),
        link: detectPlaceholderMax(tplCode, "LINK") > 0, linkCount: Math.max(1, detectPlaceholderMax(tplCode, "LINK")),
        meta: {}
      }
    };
    if (id) { await D("products/" + id).update(d); Object.assign(existing, d); }
    else { const ref = await C("products").add({ ...d, at: Date.now() }); products.unshift({ id: ref.id, ...d, at: Date.now() }); }
    closeM(); render(); say("บันทึกแล้ว", 1);
  } catch (e) { say(ERR(e)); }
}
async function delProd(id) {
  try {
    await D("products/" + id).delete();
    await load(); render();
    say("ลบสินค้าแล้ว", 1);
  } catch (e) { say(ERR(e)); }
}

function adTopUI() {
  return `<div class="c"><h3>รายการแจ้งโอน</h3>${tops.slice(0, 60).map(t => `<div class="rw"><div><b>${esc(t.u)}</b> · ${t.amount} บาท<div class="mu">${fd(t.at)}</div>${t.link ? `<div class="mu" style="word-break:break-all">${esc(t.link)}</div>` : ""}</div><span class="ac">${t.img ? `<button class="b s sm" onclick="showImg('${t.id}')">สลิป</button>` : ""}${t.status == "pending" ? `<button class="b sm" onclick="decide('${t.id}',1)">อนุมัติ</button><button class="b d sm" onclick="decide('${t.id}',0)">ปฏิเสธ</button>` : stChip(t.status)}</span></div>`).join("") || '<span class="mu">ไม่มี</span>'}</div>`;
}
function showImg(id) { const t = tops.find(x => x.id == id); if (t && t.img) modal(`<img src="${esc(t.img)}" style="width:100%;height:auto;border-radius:10px;display:block"><button class="b s f" onclick="closeM()">ปิด</button>`); }
async function decide(id, ok) {
  try {
    await withTimeout(R.runTransaction(async t => {
      const tr = D("topups/" + id), s = await t.get(tr);
      if (!s.exists || s.data().status !== "pending") throw Error("ดำเนินการแล้ว");
      const x = s.data(), wr = D("wallets/" + x.u), w = ok ? await t.get(wr) : null;
      t.update(tr, { status: ok ? "approved" : "rejected" });
      if (ok) {
        const d = compactWalletDoc(w.exists ? w.data() : {});
        t.set(wr, { credits: d.credits + x.amount, orders: d.orders, editQuota: d.editQuota, transferredIn: d.transferredIn });
      }
    }), 20000);
    await load(); render(); say(ok ? "อนุมัติแล้ว" : "ปฏิเสธแล้ว", 1);
  } catch (e) { say(ERR(e)); }
}
function keysUI() {
  const U = keys.filter(k => !k.used);
  return `<div class="c"><h3>สร้างคีย์เติมเงิน</h3><input id="ka" type="number" placeholder="จำนวนเงินต่อคีย์ (บาท)"><input id="kn" type="number" value="1"><button class="b f" onclick="genKeys()">สร้างคีย์</button><div id="ko" class="msg" style="display:none;user-select:all"></div></div><div class="c"><h3>คีย์ที่ยังไม่ใช้ (${U.length})</h3>${U.slice(0, 100).map(k => `<div class="rw"><span><b>${esc(k.id)}</b> ${k.credits} บาท</span></div>`).join("") || '<span class="mu">ไม่มี</span>'}</div>`;
}
async function genKeys() {
  try {
    const a = +$("#ka").value, n = Math.min(100, +$("#kn").value || 1); if (!(a > 0)) return say("กรอกจำนวนเงิน");
    const seg = () => Math.random().toString(36).substring(2, 6).toUpperCase().padEnd(4, "X"), out = [];
    for (let i = 0; i < n; i++) { const c = seg() + "-" + seg() + "-" + seg(); await D("keys/" + c).set({ credits: a, used: false }); out.push(c); }
    $("#ko").style.display = "block"; $("#ko").textContent = out.join("\n"); say("สร้าง " + n + " คีย์", 1);
  } catch (e) { say(ERR(e)); }
}

let gQ = "";
function giftUI() {
  const q = gQ.toLowerCase(), L = accts.filter(a => !q || a.id.toLowerCase().includes(q)).slice(0, 50);
  const tplProds = products.filter(isTplProduct);
  return `<div class="c"><h3>เครดิตต้อนรับสมาชิกใหม่</h3><input type="number" min="0" value="${+site.welcome || 0}" onchange="cuSet('welcome',+this.value||0)" placeholder="จำนวนเครดิต (บาท)"><input value="${esc(site.welcomeMsg || "")}" onchange="cuSet('welcomeMsg',this.value.trim())" placeholder="หัวข้อต้อนรับ"></div>
  <div class="c"><h3>จัดการเครดิตลูกค้า (ให้ / ดึงกลับ / รีเซ็ต)</h3>
    <input placeholder="ค้นหาชื่อผู้ใช้" oninput="gQ=this.value;render()">
    <div style="margin-top:8px">${L.map(a => {
      const w = wals.find(x => x.id == a.id);
      const bal = +(w?.credits || 0);
      return `<div class="rw">
        <div><b>${esc(a.id)}</b>${badgeHtml("user", a.badge, a.badgeLabel)} <span class="mu">(${bal} บาท)</span></div>
        <div class="ac">
          <input id="amt_${esc(a.id)}" type="number" min="1" placeholder="บาท" style="width:82px;margin:0;padding:6px 9px;font-size:13px">
          <button class="b sm" onclick="adjCredits('${esc(a.id)}','add')">ให้</button>
          <button class="b s sm" onclick="adjCredits('${esc(a.id)}','pull')">ดึงกลับ</button>
          <button class="b d sm" onclick="adjCredits('${esc(a.id)}','reset')">รีเซ็ต</button>
        </div>
      </div>`;
    }).join("") || '<span class="mu">ไม่พบสมาชิก</span>'}</div>
  </div>
  ${tplProds.length ? `<div class="c"><h3>เพิ่มสิทธิ์แต่งเว็บให้ลูกค้า</h3>
    <input id="eq_u" placeholder="ชื่อผู้ใช้ลูกค้า">
    <select id="eq_p">${tplProds.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select>
    <input id="eq_n" type="number" min="1" max="50" value="1" placeholder="จำนวนครั้งที่เพิ่ม">
    <button class="b f" onclick="grantEditQuota()">เพิ่มสิทธิ์แต่งเว็บ</button>
  </div>` : ""}`;
}
window.cuSet = async (k, v) => {
  try {
    await D("settings/site").set({ [k]: v }, { merge: true });
    await load(); render(); say("บันทึกแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.adjCredits = async (u, mode) => {
  const inp = document.getElementById("amt_" + u);
  const amt = Math.max(0, +(inp?.value || 0));
  if (mode !== "reset" && !(amt > 0)) return say("กรอกจำนวนเงิน (บาท)");
  try {
    await withTimeout(R.runTransaction(async t => {
      const wr = D("wallets/" + u), s = await t.get(wr);
      const d = compactWalletDoc(s.exists ? s.data() : {});
      let next = d.credits;
      if (mode === "add") next = d.credits + amt;
      else if (mode === "pull") next = Math.max(0, d.credits - amt);
      else if (mode === "reset") next = 0;
      t.set(wr, { credits: next, orders: d.orders, editQuota: d.editQuota, transferredIn: d.transferredIn });
    }), 20000);
    await load(); render();
    say(mode === "add" ? `ให้เครดิต ${u} +${amt} บาทแล้ว` : mode === "pull" ? `ดึงเงินกลับจาก ${u} ${amt} บาทแล้ว` : `รีเซ็ตยอดเงินของ ${u} เป็น 0 บาทแล้ว`, 1);
  } catch (e) { say(ERR(e)); }
};
window.grantEditQuota = async () => {
  const u = ($("#eq_u")?.value || "").trim(), pid = $("#eq_p")?.value, n = Math.max(1, +($("#eq_n")?.value || 1));
  if (!u || !pid) return say("กรอกชื่อผู้ใช้และเลือกเทมเพลต");
  try {
    await withTimeout(R.runTransaction(async t => {
      const wr = D("wallets/" + u), s = await t.get(wr);
      const d = compactWalletDoc(s.exists ? s.data() : {});
      d.editQuota[pid] = +(d.editQuota[pid] || 0) + n;
      t.set(wr, d);
    }), 20000);
    await load(); render(); say(`เพิ่มสิทธิ์แต่งเว็บให้ ${u} +${n} ครั้งแล้ว`, 1);
  } catch (e) { say(ERR(e)); }
};

function staffUI() {
  if (!isMainAdm()) return `<div class="c er">เฉพาะแอดมินหลักเท่านั้นที่จัดการเครื่องหมายและแอดมินรองได้</div>`;
  const perms = [["prod", "จัดการสินค้า"], ["top", "ตรวจสลิป/การเงิน"], ["code", "วางโค้ด/ลงขาย"], ["gift", "จัดการเครดิต"], ["theme", "ปรับหน้าตา"], ["staff", "แอดมินรอง"], ["deco", "ทำสติกเกอร์/พื้นหลัง"]];
  return `<div class="c"><h3>สร้าง / อัปเดตบัญชีแอดมินรอง</h3>
    <input id="sa_u" placeholder="ชื่อผู้ใช้แอดมินรอง">
    <input id="sa_p" type="password" placeholder="รหัสผ่าน (เว้นว่างถ้าอัปเดตสิทธิ์)">
    <select id="sa_b"><option value="vip">เครื่องหมาย VIP</option><option value="tick">✓ ตรวจแล้ว</option><option value="admin">แอดมิน</option><option value="crown">👑 เจ้าของ</option><option value="custom">กำหนดเอง</option><option value="none">ไม่มี</option></select>
    <input id="sa_bl" placeholder="ข้อความเครื่องหมายกำหนดเอง">
    <select id="sa_f"><option value="none">กรอบโปรไฟล์: ไม่มี</option><option value="color">สีเดี่ยว</option><option value="rainbow">สีรุ้ง</option><option value="neon">นีออน</option></select>
    <input id="sa_fc" type="color" value="#0f766e">
    <div class="mu" style="margin-top:6px"><b>สิทธิ์ที่อนุญาต (ติ๊กถูก):</b></div>
    ${perms.map(([k, l]) => `<label class="cl">${l}<input type="checkbox" class="sa_perm" value="${k}" checked></label>`).join("")}
    <button class="b f" onclick="saveSubAdmin()">บันทึกแอดมินรอง</button>
  </div>
  <div class="c"><h3>รายชื่อแอดมินรอง (${subadmins.length})</h3>${subadmins.map(s => `<div class="rw"><span><b>${esc(s.id)}</b>${badgeHtml("subadmin", s.badge, s.badgeLabel)}<div class="mu">สิทธิ์: ${(s.perms || []).join(", ") || "ไม่มี"}</div></span><button class="b d sm" onclick="delSubAdmin('${esc(s.id)}')">ลบ</button></div>`).join("") || '<span class="mu">ยังไม่มีแอดมินรอง</span>'}</div>
  <div class="c"><h3>ตั้งค่าเครื่องหมาย & กรอบให้สมาชิก</h3>
    <input id="mb_u" placeholder="ชื่อผู้ใช้สมาชิก">
    <select id="mb_b"><option value="none">ไม่มีเครื่องหมาย</option><option value="tick">✓ ตรวจแล้ว</option><option value="vip">VIP</option><option value="crown">👑 เจ้าของ</option><option value="custom">กำหนดเอง</option></select>
    <input id="mb_bl" placeholder="ข้อความเครื่องหมายกำหนดเอง">
    <select id="mb_f"><option value="none">กรอบโปรไฟล์: ไม่มี</option><option value="color">สีเดี่ยว</option><option value="rainbow">สีรุ้ง</option><option value="neon">นีออน</option></select>
    <input id="mb_fc" type="color" value="#0f766e">
    <button class="b f" onclick="saveMemberBadge()">บันทึกเครื่องหมายสมาชิก</button>
  </div>`;
}
window.saveSubAdmin = async () => {
  try {
    const u = ($("#sa_u").value || "").trim().toLowerCase(), pw = $("#sa_p").value;
    if (!/^[a-z0-9_.-]{4,30}$/.test(u) || u === "admin") return say("ชื่อผู้ใช้ไม่ถูกต้อง");
    const perms = [...document.querySelectorAll(".sa_perm:checked")].map(e => e.value);
    const ref = D("subadmins/" + u), old = await ref.get();
    const data = { dn: u, perms, badge: $("#sa_b").value, badgeLabel: ($("#sa_bl")?.value || "").trim(), frame: $("#sa_f").value, frameColor: $("#sa_fc").value, disabled: false, at: Date.now() };
    if (pw) { if (pw.length < 4) return say("รหัสผ่านอย่างน้อย 4 ตัว"); const salt = rs(); data.salt = salt; data.hash = await sha(pw, salt); }
    else if (!old.exists) return say("กรอกรหัสผ่านสำหรับบัญชีใหม่");
    await ref.set(data, { merge: true }); await load(); render(); say("บันทึกแอดมินรองแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.delSubAdmin = async u => {
  try {
    await D("subadmins/" + u).delete(); await load(); render(); say("ลบแอดมินรองแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.saveMemberBadge = async () => {
  try {
    const u = ($("#mb_u").value || "").trim(); if (!u) return say("กรอกชื่อผู้ใช้");
    await D("accounts/" + u).set({ badge: $("#mb_b").value, badgeLabel: ($("#mb_bl")?.value || "").trim(), frame: $("#mb_f").value, frameColor: $("#mb_fc").value }, { merge: true });
    await load(); render(); say("อัปเดตเครื่องหมายสมาชิกแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};

function acctUI() {
  const a = isAdm();
  const bVal = me.badge || (isMainAdm() ? "admin" : "none");
  const fVal = me.frame || "none";
  const fcVal = hx(me.frameColor, "#0f766e");
  const admStyleBox = a ? `<label class="mu">เครื่องหมายโปรไฟล์</label><select id="p_badge"><option value="admin" ${bVal == "admin" ? "selected" : ""}>แอดมิน</option><option value="crown" ${bVal == "crown" ? "selected" : ""}>👑 เจ้าของ</option><option value="tick" ${bVal == "tick" ? "selected" : ""}>✓ ตรวจแล้ว</option><option value="vip" ${bVal == "vip" ? "selected" : ""}>VIP</option><option value="custom" ${bVal == "custom" ? "selected" : ""}>กำหนดเอง</option><option value="none" ${bVal == "none" ? "selected" : ""}>ไม่แสดง</option></select><input id="p_bl" placeholder="ข้อความเครื่องหมายกำหนดเอง" value="${esc(me.badgeLabel || "")}"><label class="mu">กรอบโปรไฟล์</label><select id="p_frame"><option value="none" ${fVal == "none" ? "selected" : ""}>ไม่มีกรอบ</option><option value="color" ${fVal == "color" ? "selected" : ""}>สีเดี่ยว</option><option value="rainbow" ${fVal == "rainbow" ? "selected" : ""}>สีรุ้ง</option><option value="neon" ${fVal == "neon" ? "selected" : ""}>นีออน</option></select><input id="p_fc" type="color" value="${esc(fcVal)}">` : "";
  return `<div class="c" style="text-align:center">${avBox(me, 84, me.frame, me.frameColor)}<h3 style="margin:8px 0 2px">${esc(me.dn || me.u)}${badgeHtml(me.role, me.badge, me.badgeLabel)}</h3><div class="mu">@${esc(me.u)} · ${isMainAdm() ? "แอดมินหลัก" : isSubAdm() ? "แอดมินรอง" : "สมาชิก"}</div></div>` +
    `<div class="c"><h3>โปรไฟล์</h3><input id="p_dn" placeholder="ชื่อที่แสดง" value="${esc(me.dn || "")}">${admStyleBox}<label class="mu">รูปโปรไฟล์</label><input id="p_av" type="file" accept="image/*"><button class="b f" onclick="saveProf()">บันทึกโปรไฟล์</button></div>` +
    `<div class="c"><h3>เปลี่ยนรหัสผ่าน</h3><input id="p_old" type="password" placeholder="รหัสผ่านเดิม"><input id="p_new" type="password" placeholder="รหัสผ่านใหม่"><button class="b f" onclick="chPw()">เปลี่ยนรหัสผ่าน</button></div>` +
    `<div class="c"><h3>ตั้งค่าทั่วไป</h3><button class="b s f" onclick="toggleTheme()">สลับโหมดมืด / สว่าง</button><button class="b d f" onclick="logout()">ออกจากระบบ</button></div>`;
}
async function saveProf() {
  try {
    const f = $("#p_av").files[0], av = f ? await pic(f, 200) : (me.av || ""), dn = $("#p_dn").value.trim();
    const d = { dn, av };
    if (isAdm()) { d.badge = $("#p_badge").value; d.badgeLabel = ($("#p_bl")?.value || "").trim(); d.frame = $("#p_frame").value; d.frameColor = $("#p_fc").value; }
    const col = isMainAdm() ? "admins/admin" : isSubAdm() ? "subadmins/" + me.u : "accounts/" + me.u;
    await D(col).set(d, { merge: true }); Object.assign(me, d); LS.set("sess", JSON.stringify(me)); render(); say("บันทึกโปรไฟล์แล้ว", 1);
  } catch (e) { say(ERR(e)); }
}
async function chPw() {
  try {
    const o = $("#p_old").value, n = $("#p_new").value; if (n.length < 4) return say("รหัสผ่านใหม่อย่างน้อย 4 ตัว");
    const col = isMainAdm() ? "admins/admin" : isSubAdm() ? "subadmins/" + me.u : "accounts/" + me.u;
    const r = D(col), s = await r.get();
    if (!s.exists || s.data().hash !== await sha(o, s.data().salt)) return say("รหัสผ่านเดิมไม่ถูกต้อง");
    const salt = rs(); await r.update({ hash: await sha(n, salt), salt }); $("#p_old").value = $("#p_new").value = ""; say("เปลี่ยนรหัสผ่านแล้ว", 1);
  } catch (e) { say(ERR(e)); }
}

let cPeer = null, cUn = null, cRep = null, cM = [];
function chatBtn() {
  let b = $("#cb");
  if (!me || isAdm()) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement("button"); b.id = "cb"; b.onclick = () => chatOpen(me.u); document.body.appendChild(b); }
  b.innerHTML = site.chatImg ? `<img src="${esc(site.chatImg)}">` : ico("chat");
}
function chatOpen(peer) {
  if (!me) return authUI(0);
  cPeer = peer; cRep = null; chatClose(1);
  const el = document.createElement("div"); el.id = "cp";
  el.innerHTML = `<div class="ch"><button class="ib" onclick="chatClose()">${ico("close")}</button><b>${isAdm() ? "แชทกับ " + esc(peer) : "แชทกับแอดมิน"}</b></div><div id="cm"></div><div id="crp"></div><div class="cr"><label class="ib" style="margin:0"><input type="file" accept="image/*" hidden onchange="chatImg(this)">${ico("tag")}</label><input id="ci" placeholder="พิมพ์ข้อความ..." onkeydown="if(event.key=='Enter')chatSend()"><button class="b sm" onclick="chatSend()">ส่ง</button></div>`;
  document.body.appendChild(el);
  try {
    cUn = C("chats/" + peer + "/msgs").orderBy("at").limitToLast(100).onSnapshot(s => { cM = s.docs.map(d => ({ id: d.id, ...d.data() })); chatDraw(); }, () => {});
  } catch (e) {}
}
function chatClose(k) { if (cUn) { cUn(); cUn = null; } const e = $("#cp"); if (e) e.remove(); if (!k) cPeer = null; }
function chatDraw() {
  const b = $("#cm"); if (!b) return;
  b.innerHTML = cM.map(m => {
    const mine = m.from == (isAdm() ? "admin" : me.u);
    return `<div class="mr ${mine ? "me" : ""}" onclick="chatAct('${m.id}')"><div class="bb ${mine ? "me" : ""}">${m.rep ? `<div class="rq">${esc(m.rep.text || "รูปภาพ")}</div>` : ""}${m.img ? `<img src="${esc(m.img)}">` : ""}${m.text ? `<div>${esc(m.text)}</div>` : ""}<small>${new Date(m.at).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}</small></div></div>`;
  }).join("") || '<div class="mu" style="text-align:center;margin-top:20px">ยังไม่มีข้อความ</div>';
  b.scrollTop = b.scrollHeight;
}
function chatAct(id) {
  const m = cM.find(x => x.id == id); if (!m) return;
  cRep = { id, text: (m.text || "").slice(0, 60) };
  $("#crp").style.display = "flex";
  $("#crp").innerHTML = `<span>ตอบกลับ: ${esc(cRep.text || "รูปภาพ")}</span><button class="ib" onclick="cRep=null;$('#crp').style.display='none'">${ico("close")}</button>`;
  $("#ci").focus();
}
async function chatSend(img) {
  const text = ($("#ci")?.value || "").trim(); if (!text && !img) return;
  const from = isAdm() ? "admin" : me.u;
  try {
    await C("chats/" + cPeer + "/msgs").add({ from, text: text || "", img: img || "", rep: cRep, at: Date.now() });
    await D("chats/" + cPeer).set({ last: text || "รูปภาพ", at: Date.now() }, { merge: true });
    if ($("#ci")) $("#ci").value = "";
    cRep = null; if ($("#crp")) $("#crp").style.display = "none";
  } catch (e) { say(ERR(e)); }
}
async function chatImg(el) { const f = el.files[0]; if (!f) return; try { await chatSend(await pic(f, 700)); } catch (e) { say(ERR(e)); } el.value = ""; }

function bgv() {
  let v = $("#bgv"); const u = /^https:\/\//.test(site.bgv || "") ? site.bgv : "";
  if (!u) { if (v) v.remove(); document.body.classList.remove("hv"); return; }
  if (!v) { v = document.createElement("video"); v.id = "bgv"; v.muted = v.loop = v.autoplay = v.playsInline = true; document.body.prepend(v); }
  if (v.src != u) v.src = u; document.body.classList.add("hv");
}
function fxInit() {
  let e = $("#fx"); if (e) e.remove(); if (!site.fxs) return;
  e = document.createElement("div"); e.id = "fx";
  e.innerHTML = Array.from({ length: 18 }, () => `<span style="left:${Math.random() * 100}%;font-size:${14 + Math.random() * 14}px;animation-duration:${5 + Math.random() * 6}s;animation-delay:${Math.random() * 5}s">${site.fxs}</span>`).join("");
  document.body.appendChild(e);
}
document.addEventListener("pointerdown", e => {
  if (!site.fxt || Date.now() - lastTp < 140) return; lastTp = Date.now();
  const s = document.createElement("span"); s.className = "sk"; s.textContent = "✨"; s.style.left = e.clientX + "px"; s.style.top = e.clientY + "px";
  document.body.appendChild(s); setTimeout(() => s.remove(), 700);
});
function confetti() {
  if (site.cf === false) return;
  const e = document.createElement("div"); e.className = "cf";
  e.innerHTML = Array.from({ length: 40 }, () => `<i style="left:${Math.random() * 100}%;background:hsl(${Math.random() * 360},80%,60%);animation-duration:${2 + Math.random() * 2}s"></i>`).join("");
  document.body.appendChild(e); setTimeout(() => e.remove(), 4200);
}
function topDone(am, ti) {
  const o = document.createElement("div"); o.id = "tpo"; o.onclick = () => o.remove();
  o.innerHTML = `<div class="ci"><svg viewBox="0 0 60 60" width="60" height="60"><path d="M16 31l10 10 18-20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg></div><h2>${esc(ti || "เติมเงินสำเร็จ")}</h2><div class="am">+${am} บาท</div><div class="mu">แตะเพื่อปิด</div>`;
  document.body.appendChild(o); setTimeout(() => o.remove(), 3200);
}

function render() {
  document.body.classList.toggle("wide-mode", !!(activeEditorOrderId || tab === "codetool"));
  if (activeEditorOrderId) {
    const out = realtimeTplPageUI();
    $("#app").innerHTML = out;
    setTimeout(rtSync, 40);
    return;
  }
  if (!tab) tab = isAdm() ? "a_dash" : "shop";
  if (tab === "codetool" && !canDo("code")) tab = isAdm() ? "a_dash" : "shop";
  const align = ["left", "center", "right"].includes(site.logoAlign) ? site.logoAlign : "left";
  const lsz = Math.min(84, Math.max(20, +(site.logoSize || 28)));
  const pt = isAdm() && canDo("top") ? tops.filter(t => t.status == "pending").length : 0;
  const cartQty = cart.reduce((s, it) => s + it.qty, 0);
  const logoHtml = `${site.logo ? `<img src="${esc(site.logo)}" style="height:${lsz}px">` : ""}${nm() ? `<span>${esc(nm())}</span>` : ""}`;
  const hdr = `<header>
    <button class="ib hdr-menu" onclick="menuOpen()">${ico("menu")}${pt ? '<span class="dt"></span>' : ""}</button>
    <div class="hdr-brand pos-${align}"><span class="lg" onclick="goT('shop')" style="cursor:pointer">${logoHtml}</span></div>
    <div class="hdr-right">
      ${!isAdm() ? `<button class="ib cart-btn" onclick="handleCartIconClick()" title="ตะกร้าสินค้า">${ico("cart")}${me && cartQty ? `<span class="cart-cnt">${cartQty}</span>` : ""}</button>` : ""}
      ${me ? (!isAdm() ? `<span class="bal" onclick="goT('top')" style="cursor:pointer">${wal.credits || 0} บาท</span>` : `<span class="chip">${isMainAdm() ? "แอดมิน" : "รอง"}</span>`) : `<button class="b sm" onclick="authUI(0)">เข้าสู่ระบบ</button>`}
    </div>
  </header>`;

  let body = "";
  if (viewProdId) {
    body = productDetailPageUI(viewProdId);
  } else {
    const V = {
      shop: shopUI, top: topUI, his: hisUI, info: infoUI, acct: acctUI,
      codetool: codeToolUI,
      a_dash: dashUI, a_prod: prodUI, a_assets: assetsMgrUI, a_anims: animMgrUI, a_cats: catMgrUI, a_top: adTopUI, a_keys: keysUI, a_gift: giftUI, a_staff: staffUI,
      a_brand: () => form("brand"), a_look: () => form("look"), a_card: () => form("card"),
      a_anim: () => form("anim"), a_pay: () => form("pay"), a_info: () => form("info")
    };
    const T = {
      top: "เติมเงิน", his: "ประวัติสั่งซื้อ", info: "ข้อมูลร้าน", acct: "บัญชีของฉัน",
      codetool: "วางโค้ดเว็บ / ลงขาย",
      a_dash: "สรุปร้าน", a_prod: "จัดการสินค้า", a_assets: "คลังรูปสำเร็จรูปในร้าน", a_anims: "คลังอนิเมชั่น", a_cats: "รูปภาพหมวดหมู่", a_top: "รายการโอน / สลิป", a_keys: "คีย์เติมเงิน",
      a_gift: "จัดการเครดิตลูกค้า", a_staff: "เครื่องหมาย & แอดมินรอง", a_brand: "ชื่อ / โลโก้", a_look: "สี / ฟอนต์",
      a_card: "การ์ดสินค้า", a_anim: "เอฟเฟกต์", a_pay: "บัญชีรับโอน / QR", a_info: "ประกาศ / ติดต่อ"
    };
    body = (tab == "shop" && site.notice ? `<div class="nb"><span>${esc(site.notice)}</span></div>` : "") +
      (T[tab] ? `<h2 class="ph">${T[tab]}</h2>` : "") +
      (V[tab] || shopUI)();
  }
  $("#app").innerHTML = hdr + body;
  if (tab === "codetool") {
    const ta = $("#ct_code"), hl = $("#hl");
    if (ta && hl) {
      ta.oninput = ctPaint;
      ta.onscroll = () => { hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; };
      ctPaint();
    }
  }
  if (viewProdId) setTimeout(hydrateProdPreview, 30);
  bgv(); fxInit(); chatBtn();
  if (!popShown && site.pop && !isAdm() && tab == "shop" && !viewProdId) {
    popShown = true;
    modal(`<h3 style="margin:0 0 8px">ประกาศ</h3><div style="white-space:pre-wrap">${esc(site.pop)}</div><button class="b f" onclick="closeM()">รับทราบ</button>`);
  }
}

(async () => {
  try {
    if (await routeHash()) return;
    if (!OK) return $("#app").innerHTML = '<div class="c er">Firebase ไม่พร้อมใช้งาน</div>';
    if (me && me.role !== "admin" && me.role !== "subadmin") {
      try {
        const s = await withTimeout(D("accounts/" + me.u).get(), 15000);
        if (!s.exists || s.data().banned) { me = null; LS.set("sess", ""); }
      } catch (e) {}
    }
    await load();
    liveWallet();
    render();
  } catch (e) {
    $("#app").innerHTML = `<div class="c" style="text-align:center;margin-top:40px"><div class="er" style="margin-bottom:10px">การเชื่อมต่อช้า หรือโหลดข้อมูลไม่สำเร็จ: ${esc(ERR(e))}</div><button class="b sm" onclick="location.reload()">ลองโหลดใหม่</button></div>`;
  }
})();

/* =========================================================
   chincode · ชุดเสริม: แตะแต่งเว็บ + QR พร้อมเพย์ + พื้นหลัง/สติกเกอร์
   (โหลดต่อท้าย app.js เดิม ไม่ต้องแก้ของเดิม)
   ========================================================= */
(() => {
  const S = { bg: [], st: [], an: [], qr: [] }, DNAME = { bg: "พื้นหลัง", st: "สติกเกอร์รูปนิ่ง", an: "สติกเกอร์เคลื่อนไหว", qr: "กรอบ QR" };
  let dLoaded = 0;

  /* ---------- บอกสถานะบนจอแทน error ---------- */
  const wait = m => modal(`<div style="text-align:center;padding:18px"><div class="spn-inline"></div><div>${esc(m)}</div></div>`);

  /* ---------- แก้ปุ่ม: เปิดไฟล์ได้ / ไม่ซ้อนหน้าซ้อนหลัง / ใช้ได้ทั้งตอนกำลังสร้างเว็บ ---------- */
  const escA = s => esc(s);
  const addDecoCSS = () => {};
  const loadDeco = async force => {
    if (dLoaded && !force) return;
    const cols = [["bg", "deco_bg"], ["st", "deco_st"], ["an", "deco_an"], ["qr", "deco_qr"]];
    await Promise.all(cols.map(async ([k, c]) => {
      try { const sn = await withTimeout(C(c).get(), 20000); S[k] = sn.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.at || 0) - (a.at || 0)); } catch (e) {}
    }));
    dLoaded = 1;
  };
  const decoCol = k => ({ bg: "deco_bg", st: "deco_st", an: "deco_an", qr: "deco_qr" }[k]);

  /* ---------- บีบอัดรูปสำหรับสติกเกอร์/พื้นหลัง ---------- */
  const upFile = (file, max, keepBg) => new Promise((ok, no) => {
    const isVid = /^video\//.test(file.type), isGif = file.type === "image/gif";
    if (isVid || isGif) {
      if (file.size > 900 * 1024) return no(Error("ไฟล์ใหญ่เกิน 900KB กรุณาย่อขนาดไฟล์ก่อน"));
      const r = new FileReader(); r.onload = () => ok({ url: r.result, video: isVid }); r.onerror = () => no(Error("อ่านไฟล์ไม่ได้")); r.readAsDataURL(file); return;
    }
    pic(file, max, !keepBg).then(url => ok({ url, video: false }), no);
  });

  /* ---------- หน้าแอดมินจัดการ พื้นหลัง / สติกเกอร์ / กรอบ QR ---------- */
  const decoMgr = k => {
    if (!dLoaded) loadDeco().then(() => { if (tab === "a_" + k) render(); });
    const list = S[k] || [];
    const hint = k === "bg" ? "รูปพื้นหลัง (PNG/JPG)" : k === "an" ? "GIF / MP4 เคลื่อนไหว (ไม่เกิน 900KB)" : k === "qr" ? "กรอบ QR (PNG พื้นใส)" : "สติกเกอร์รูปนิ่ง (PNG พื้นใส)";
    return `<div class="c"><h3>เพิ่ม${DNAME[k]}</h3><div class="mu">${hint}</div>
      <input id="dc_n" placeholder="ชื่อรายการ">
      <input id="dc_f" type="file" accept="${k === "an" ? "image/gif,video/mp4,video/webm,image/*" : "image/*"}">
      ${k === "bg" || k === "an" ? "" : `<label class="cl">ลบพื้นหลังสีเรียบอัตโนมัติ<input type="checkbox" id="dc_rm" checked></label>`}
      <button class="b f" onclick="decoAdd('${k}')">อัปโหลด${DNAME[k]}</button>
    </div>
    <div class="c"><h3>รายการทั้งหมด (${list.length})</h3>
      <div class="dg">${list.map(x => `<div class="fw"><div class="dc">${x.video ? `<video src="${escA(x.url)}" autoplay loop muted playsinline></video>` : `<img src="${escA(x.url)}" loading="lazy">`}</div><button class="fh" onclick="decoDel('${k}','${escA(x.id)}')" title="ลบ">×</button></div>`).join("") || `<div class="mu" style="grid-column:1/-1">ยังไม่มีรายการ</div>`}</div>
    </div>`;
  };
  window.decoAdd = async k => {
    const f = $("#dc_f")?.files?.[0]; if (!f) return say("เลือกไฟล์ก่อน");
    const name = ($("#dc_n")?.value || "").trim() || f.name;
    wait("กำลังอัปโหลด...");
    try {
      const keep = k === "bg" || k === "an" || !$("#dc_rm")?.checked;
      const r = await upFile(f, k === "bg" ? 900 : 500, keep);
      const d = { name, url: r.url, video: !!r.video, at: Date.now() };
      const ref = await C(decoCol(k)).add(d);
      S[k].unshift({ id: ref.id, ...d });
      closeM(); render(); say("เพิ่มเรียบร้อย", 1);
    } catch (e) { closeM(); say(ERR(e)); }
  };
  window.decoDel = async (k, id) => {
    try { await D(decoCol(k) + "/" + id).delete(); S[k] = S[k].filter(x => x.id !== id); render(); say("ลบแล้ว", 1); } catch (e) { say(ERR(e)); }
  };

  /* ---------- พร้อมเพย์ QR มาตรฐาน EMVCo ---------- */
  const crc16 = s => { let c = 0xffff; for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1; } return (c & 0xffff).toString(16).toUpperCase().padStart(4, "0"); };
  const tlv = (t, v) => t + String(v.length).padStart(2, "0") + v;
  const ppPayload = (id, amt) => {
    id = String(id || "").replace(/\D/g, "");
    const target = id.length >= 13 ? tlv("02", id) : tlv("01", "0066" + id.replace(/^0/, ""));
    let s = tlv("00", "01") + tlv("01", amt > 0 ? "12" : "11") + tlv("29", tlv("00", "A000000677010111") + target) + tlv("53", "764") + tlv("58", "TH");
    if (amt > 0) s += tlv("54", Number(amt).toFixed(2));
    s += "6304"; return s + crc16(s);
  };
  window.makePPQR = () => {
    const id = (site.ppid || "").trim(), amt = +($("#ta")?.value || 0), box = $("#qrc");
    if (!id || !box || !window.QRCode) return;
    box.innerHTML = ""; new QRCode(box, { text: ppPayload(id, amt), width: 240, height: 240 });
  };

  /* ---------- เสียบฟังก์ชันเสริมเข้ากับ render เดิมโดยไม่เปลี่ยนโครงสร้างเว็บ ---------- */
  const origRender = window.render;
  window.render = function () {
    origRender();
    if (["a_bg", "a_st", "a_anist", "a_qr"].includes(tab)) {
      const k = tab === "a_anist" ? "an" : tab.slice(2);
      const app = $("#app"), hdr = app.querySelector("header");
      app.innerHTML = (hdr ? hdr.outerHTML : "") + `<h2 class="ph">${DNAME[k]}</h2>` + decoMgr(k);
    }
    if (tab === "top" && site.ppid && !$("#qrc")) {
      const inp = $("#ta");
      if (inp) {
        const d = document.createElement("div"); d.id = "qrc"; inp.before(d);
        inp.addEventListener("input", makePPQR); makePPQR();
      }
    }
  };
  addDecoCSS();
})();
