const CFG = {
  apiKey: "AIzaSyASvuyhGLcblkYWRuHhXOuIi2Gj6zYtzJU",
  authDomain: "chingame-ae1ce.firebaseapp.com",
  projectId: "chingame-ae1ce",
  appId: "1:691058862335:web:4f4597ec07c7a7245bc4ca"
};
const MAIN = false, SHOP = "main", B = "";
const LS = {
  get: k => { try { return localStorage.getItem(k + "_" + SHOP); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k + "_" + SHOP, v); } catch (e) {} }
};
{
  const t = LS.get("theme");
  if (t) document.documentElement.setAttribute("data-theme", t);
}
const OK = !!(window.firebase && CFG.projectId);
if (OK) firebase.initializeApp(CFG);
const R = OK ? firebase.firestore() : null;
const D = p => R.doc(B + p);
const C = c => R.collection(B + c);

const withTimeout = (p, ms = 12000, msg = "หมดเวลาเชื่อมต่อฐานข้อมูล (Timeout)") =>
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

/* ===== ตัวช่วยความเสถียร & วงกลมหมุนตอนเน็ตช้า ===== */
const CACHE_TTL = 1000 * 60 * 30;
let slowTimer = null, isSyncing = false;

function readCache(key) {
  try {
    const raw = LS.get("cache_" + key);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== "object") return null;
    return obj.data;
  } catch (e) { return null; }
}
function writeCache(key, data) {
  try {
    LS.set("cache_" + key, JSON.stringify({ at: Date.now(), data }));
  } catch (e) {}
}
function setNetSpinner(show, text = "เน็ตช้า กำลังโหลดข้อมูล...") {
  let el = $("#net_loader");
  if (!show) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement("div");
    el.id = "net_loader";
    el.className = "net-banner";
    document.body.appendChild(el);
  }
  el.innerHTML = `<span class="mini-spn"></span><span>${esc(text)}</span>`;
}
function startSlowWatch(label = "เน็ตช้า กำลังโหลดข้อมูล...") {
  clearTimeout(slowTimer);
  slowTimer = setTimeout(() => {
    if (isSyncing) setNetSpinner(true, label);
  }, 1800);
}
function stopSlowWatch() {
  clearTimeout(slowTimer);
  slowTimer = null;
  setNetSpinner(false);
}
function spinnerBox(label = "กำลังโหลด...") {
  return `<div class="slow-loader"><div class="spn"></div><div class="mu">${esc(label)}</div></div>`;
}
async function safeGetDoc(ref, ms = 9000) {
  try {
    const snap = await withTimeout(ref.get(), ms);
    return snap && snap.exists ? snap.data() : null;
  } catch (e) {
    return null;
  }
}
async function safeGetCol(colRef, ms = 9000) {
  try {
    const snap = await withTimeout(colRef.get(), ms);
    return (snap && snap.docs ? snap.docs : []).map(x => ({ id: x.id, ...x.data() }));
  } catch (e) {
    return null;
  }
}

let me = null, site = {}, products = [], reviews = [], assets = [], cart = [];
let anims = [];
let wal = { credits: 0, orders: [], editQuota: {}, transferredIn: [] };
let tops = [], keys = [], accts = [], wals = [], subadmins = [];
let legacyTplCache = {};
let tab = "", viewProdId = "", activeImgIdx = 0, activeEditorOrderId = null, activeEditorTransferred = false;
let codeFullscreen = false, busy = false, qs = "", curCat = "", unW = null, prevC = null, lastTp = 0, popShown = false;

try { me = JSON.parse(LS.get("sess") || "null"); } catch (e) {}
try { cart = JSON.parse(LS.get("cart") || "[]"); } catch (e) {}
let codeHist = []; try { codeHist = JSON.parse(LS.get("codehist") || "[]"); } catch (e) {}
const saveCodeHist = () => LS.set("codehist", JSON.stringify(codeHist));

const isMainAdm = () => me && me.role === "admin";
const isSubAdm = () => me && me.role === "subadmin";
const isAdm = () => isMainAdm() || isSubAdm();
const canDo = p => isMainAdm() || (isSubAdm() && Array.isArray(me.perms) && me.perms.includes(p));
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
    isSyncing = true;
    startSlowWatch("เน็ตช้า กำลังดึงโค้ดตัวอย่าง...");
    try {
      const snap = await withTimeout(D("shares/" + p.shareId).get(), 8000);
      if (snap.exists && snap.data().html) {
        c = snap.data().html;
        p.tpl = c;
        if (isAdm() && canDo("prod") && p.id) D("products/" + p.id).update({ tpl: c }).catch(() => {});
        return c;
      }
    } catch (e) {} finally {
      isSyncing = false;
      stopSlowWatch();
    }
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
      await withTimeout(D("shares/" + id).set({ html, title: title || "", at: Date.now() }), 10000);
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
  $("#vmsg").innerHTML = spinnerBox("กำลังโหลดหน้าเว็บ...");
  $("#vframe").hidden = true;
  try {
    let html = "";
    if (ref.type === "p") {
      if (!OK) throw Error("no db");
      const snap = await withTimeout(D("shares/" + ref.val).get(), 10000, "เชื่อมต่อฐานข้อมูลนานเกินไป");
      if (!snap.exists) throw Error("not found");
      html = snap.data().html || "";
    } else if (ref.type === "j") {
      const r = await withTimeout(fetch("https://jsonblob.com/api/jsonBlob/" + ref.val, { headers: { Accept: "application/json" } }), 10000);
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

function hydrateFromCache() {
  const cSite = readCache("site");
  const cProds = readCache("products");
  const cRevs = readCache("reviews");
  const cAssets = readCache("assets");
  const cAnims = readCache("anims");
  let had = false;
  if (cSite) { site = cSite; theme(); had = true; }
  if (Array.isArray(cProds)) { products = cProds; had = true; }
  if (Array.isArray(cRevs)) { reviews = cRevs; had = true; }
  if (Array.isArray(cAssets)) { assets = cAssets; had = true; }
  if (Array.isArray(cAnims)) { anims = cAnims; had = true; }
  if (me && !isAdm()) {
    const cWal = readCache("wal_" + me.u);
    if (cWal) wal = compactWalletDoc(cWal);
    const cTops = readCache("tops_" + me.u);
    if (Array.isArray(cTops)) tops = cTops;
  }
  return had;
}

async function load(options = {}) {
  const silent = !!options.silent;
  if (!silent) { isSyncing = true; startSlowWatch("เน็ตช้า กำลังซิงก์ข้อมูลร้าน..."); }
  try {
    const sData = await safeGetDoc(D("settings/site"), 9000);
    if (sData) { site = sData; writeCache("site", site); }
    theme();

    const [pDocs, rDocs, aDocs, anDocs] = await Promise.all([
      safeGetCol(C("products"), 9000),
      safeGetCol(C("reviews"), 9000),
      safeGetCol(C("assets"), 9000),
      safeGetCol(C("anims"), 9000)
    ]);
    if (pDocs) { products = pDocs; writeCache("products", products); }
    if (rDocs) { reviews = rDocs; writeCache("reviews", reviews); }
    if (aDocs) { assets = aDocs; writeCache("assets", assets); }
    if (anDocs) { anims = anDocs; writeCache("anims", anims); }

    if (me && !isAdm()) {
      const ad = await safeGetDoc(D("accounts/" + me.u), 8000);
      if (ad) {
        me.dn = ad.dn; me.av = ad.av; me.badge = ad.badge; me.badgeLabel = ad.badgeLabel; me.frame = ad.frame; me.frameColor = ad.frameColor;
      }
      const wd = await safeGetDoc(D("wallets/" + me.u), 8000);
      if (wd) {
        wal = compactWalletDoc(wd);
        writeCache("wal_" + me.u, wal);
      }
      const tpDocs = await safeGetCol(C("topups").where("u", "==", me.u), 8000);
      if (tpDocs) {
        tops = tpDocs.sort((a, b) => b.at - a.at);
        writeCache("tops_" + me.u, tops);
      }
    }
    if (isAdm()) {
      const ad = await safeGetDoc(D("admins/admin"), 8000);
      if (ad && isMainAdm()) {
        me.dn = ad.dn; me.av = ad.av; me.badge = ad.badge || "admin"; me.badgeLabel = ad.badgeLabel || ""; me.frame = ad.frame || "none"; me.frameColor = ad.frameColor || "";
      }
      const jobs = [
        safeGetCol(C("topups"), 9000),
        safeGetCol(C("keys"), 9000),
        safeGetCol(C("accounts"), 9000),
        safeGetCol(C("wallets"), 9000)
      ];
      if (isMainAdm()) jobs.push(safeGetCol(C("subadmins"), 9000));
      const [tp, ky, ac, wl, sb] = await Promise.all(jobs);
      if (tp) tops = tp.sort((a, b) => b.at - a.at);
      if (ky) keys = ky;
      if (ac) accts = ac;
      if (wl) wals = wl.map(x => ({ id: x.id, ...compactWalletDoc(x) }));
      if (sb) subadmins = sb;
    }
  } finally {
    if (!silent) { isSyncing = false; stopSlowWatch(); }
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
      writeCache("wal_" + me.u, d);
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
  isSyncing = true; startSlowWatch("เน็ตช้า กำลังตรวจสอบบัญชี...");
  try {
    if (adm) {
      const s = await withTimeout(D("admins/admin").get(), 10000);
      if (!s.exists) return say("ยังไม่ได้ตั้งรหัสผู้ดูแล");
      const d = s.data();
      if (d.hash !== await sha(pw, d.salt)) return say("รหัสผ่านไม่ถูกต้อง");
      me = { u: "admin", role: "admin", badge: d.badge || "admin", badgeLabel: d.badgeLabel || "", frame: d.frame || "none", frameColor: d.frameColor || "", dn: d.dn || "", av: d.av || "" };
      tab = "";
    } else {
      const sub = await withTimeout(D("subadmins/" + u.toLowerCase()).get(), 10000);
      if (!up && sub.exists) {
        const d = sub.data();
        if (d.disabled) return say("บัญชีแอดมินรองนี้ถูกปิดใช้งาน");
        if (d.hash !== await sha(pw, d.salt)) return say("รหัสผ่านไม่ถูกต้อง");
        me = { u: u.toLowerCase(), role: "subadmin", perms: d.perms || [], badge: d.badge || "vip", badgeLabel: d.badgeLabel || "", frame: d.frame || "none", frameColor: d.frameColor || "", dn: d.dn || u, av: d.av || "" };
        tab = "";
      } else {
        const r = D("accounts/" + u), s = await withTimeout(r.get(), 10000);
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
  finally { isSyncing = false; stopSlowWatch(); }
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
    return out;
  }
  return [
    ["ร้านค้า", [["shop", "สินค้า", "shop"], ["info", "ข้อมูลร้าน / ติดต่อ", "info"]], "shop"],
    ["เติมเงินและบัญชี", [["top", "เติมเงิน", "bolt"], ["his", "ประวัติสั่งซื้อ", "doc"]], "bolt"],
    ...(me ? [["บัญชี", [["acct", "บัญชี / โปรไฟล์ / รหัสผ่าน", "user"]], "user"]] : [])
  ];
}
window.__mg = window.__mg || {};
window.mvSet = v => { mv = v; menuOpen(); };
function menuOpen() {
  const G = NAV();
  const showToggle = isAdm();
  const isCustView = isAdm() && (mv || (CT().includes(tab) ? "c" : "a")) == "c";
  const custList = [["shop", "สินค้า", "shop"], ["top", "เติมเงิน", "bolt"], ["his", "ประวัติสั่งซื้อ", "doc"], ["info", "ข้อมูลร้าน / ติดต่อ", "info"], ["acct", "บัญชี / โปรไฟล์", "user"]];
  $("#mo").innerHTML = `<div class="ov dr" onclick="if(event.target==this)closeM()"><div class="dw"><div class="dh">${site.logo ? `<img src="${esc(site.logo)}">` : ""}<b>${esc(nm())}</b><button class="ib" onclick="closeM()">${ico("close")}</button></div>${me ? `<div class="dme">${isAdm() ? (me.dn || me.u) : esc(me.u)}${badgeHtml(me.role, me.badge, me.badgeLabel)}${!isAdm() ? ` · <span class="bal">${wal.credits || 0} บาท</span>` : ""}</div>` : ""}${showToggle ? `<div class="mvt"><button class="b sm ${isCustView ? "" : "s"}" onclick="mvSet('c')">เมนูลูกค้า</button><button class="b sm ${isCustView ? "" : "s"}" onclick="mvSet('a')">เมนูแอดมิน</button></div>` : ""}<div class="dsc">${isCustView ? custList.map(([k, l, ic]) => `<button class="di ${tab == k ? "on" : ""}" onclick="goT('${k}')"><span class="dic">${ico(ic)}</span><span>${l}</span></button>`).join("") : G.map(([g, L, ic], gi) => { const has = L.some(x => x[0] == tab), op = window.__mg[gi] !== undefined ? window.__mg[gi] : true, bd = L.reduce((s, x) => s + (+x[3] || 0), 0); return `<details ${op || has ? "open" : ""} ontoggle="__mg[${gi}]=this.open"><summary><span class="gi">${ico(ic || "info")}</span>${g}${bd ? `<span class="gb">${bd}</span>` : ""}</summary><div class="gl">${L.map(([k, l, i2, b]) => `<button class="di ${tab == k ? "on" : ""}" onclick="goT('${k}')"><span class="dic">${ico(i2)}</span><span>${l}</span>${b ? `<span class="er ml">${b}</span>` : ""}</button>`).join("")}</div></details>`; }).join("")}</div><div class="dq"><button class="di" onclick="toggleTheme()"><span class="dic">${ico("moon")}</span><span>สลับโหมดมืด / สว่าง</span></button>${me ? `<button class="di" onclick="logout()"><span class="dic">${ico("out")}</span><span>ออกจากระบบ</span></button>` : `<button class="di" onclick="authUI(0)"><span class="dic">${ico("login")}</span><span>เข้าสู่ระบบ / สมัครสมาชิก</span></button>`}</div></div></div>`;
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

/* ... คงโครงสร้างและฟังก์ชันทั้งหมดเหมือนเดิม ... */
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
      ["s", "ratio", "สัดส่วนรูป", [["1/1", "1:1"], ["4/5", "4:5"], ["3/4", "3:4"], ["16/9", "16/9"]]],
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
    writeCache("site", site);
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
    writeCache("site", site);
    theme(site); bgv(); fxInit(); chatBtn();
    render();
    say("บันทึกแล้ว", 1);
    await D("settings/site").set(patch, { merge: true });
  } catch (e) { say(ERR(e)); }
}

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
  const L = plist();
  if (L.length) return `<div class="g s-${site.cs || "plain"}">${L.map(card).join("")}</div>`;
  if (isSyncing) return `<div class="c">${spinnerBox("เน็ตช้า กำลังโหลดสินค้า...")}</div>`;
  return '<div class="c mu">ไม่พบสินค้า</div>';
}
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

const PG = {
  shop: ["สินค้า", shopUI], top: ["เติมเงิน", topUI], his: ["ประวัติสั่งซื้อ", hisUI], info: ["ข้อมูลร้าน / ติดต่อ", infoUI],
  codetool: ["วางโค้ด ได้ลิงก์ / ลงขายเว็บ", codeToolUI],
  a_dash: ["สรุปร้าน", dashUI], a_prod: ["จัดการสินค้า", prodUI], a_assets: ["คลังรูปสำเร็จรูป", assetsMgrUI], a_anims: ["คลังอนิเมชั่น", animMgrUI], a_top: ["รายการโอน", adTopUI], a_keys: ["คีย์เติมเงิน", keysUI], a_gift: ["จัดการเครดิต & สิทธิ์แต่งเว็บ", giftUI], a_staff: ["เครื่องหมาย & แอดมินรอง", staffUI],
  a_brand: ["ชื่อและโลโก้", () => form("brand")], a_cats: ["รูปภาพหมวดหมู่", catMgrUI], a_look: ["สี / ฟอนต์ / วิดีโอพื้นหลัง", () => form("look")], a_card: ["การ์ดสินค้า", () => form("card")], a_anim: ["เอฟเฟกต์", () => form("anim")], a_pay: ["การรับเงิน", () => form("pay")], a_info: ["ประกาศและติดต่อ", () => form("info")],
  acct: ["บัญชี / โปรไฟล์", acctUI]
};
function render() {
  if (!tab) tab = isAdm() ? "a_dash" : "shop";
  if (!PG[tab]) tab = "shop";
  const wide = !!activeEditorOrderId || tab === "codetool";
  document.body.classList.toggle("wide-mode", wide);
  const pt = isAdm() ? tops.filter(t => t.status == "pending").length : 0;
  const cartTotalQty = cart.reduce((s, x) => s + (+x.qty || 1), 0);
  const logoAlign = ["left", "center", "right"].includes(site.logoAlign) ? site.logoAlign : "left";
  const logoSize = Math.min(84, Math.max(20, +(site.logoSize || 28)));
  const brandHtml = (site.logo || nm()) ? `<span class="lg">${site.logo ? `<img src="${esc(site.logo)}" style="height:${logoSize}px">` : ""}${nm() ? `<span>${esc(nm())}</span>` : ""}</span>` : "";

  const header = `<header>
    <div class="hdr-menu"><button class="ib" onclick="menuOpen()" aria-label="เมนู">${ico("menu")}${pt ? '<span class="dt"></span>' : ""}</button></div>
    <div class="hdr-brand pos-${logoAlign}">${brandHtml}</div>
    <div class="hdr-right">
      ${me && !isAdm() ? `<span class="bal">${wal.credits || 0} บาท</span>` : ""}
      ${!isAdm() ? `<button class="ib cart-btn" onclick="handleCartIconClick()" aria-label="ตะกร้า">${ico("cart")}${cartTotalQty ? `<span class="cart-cnt">${cartTotalQty}</span>` : ""}</button>` : ""}
      ${!me ? `<button class="b sm" onclick="authUI(0)">เข้าสู่ระบบ</button>` : ""}
    </div>
  </header>`;

  const body = activeEditorOrderId
    ? realtimeTplPageUI()
    : (viewProdId ? productDetailPageUI(viewProdId) : `<div class="ph">${PG[tab][0]}</div>${PG[tab][1]()}`);

  $("#app").innerHTML = header + (site.notice ? `<div class="nb"><span>${esc(site.notice)}</span></div>` : "") + body;
  bgv(); fxInit(); chatBtn(); bottomNav();
  if (tab === "codetool" && $("#ct_code")) {
    $("#ct_code").addEventListener("input", ctPaint);
    $("#ct_code").addEventListener("scroll", ctPaint);
    ctPaint();
  }
  if (activeEditorOrderId) rtSync();
  if (viewProdId) hydrateProdPreview();
  if (site.pop && !popShown && !viewProdId && !activeEditorOrderId) {
    popShown = true;
    modal(`<div style="white-space:pre-wrap">${esc(site.pop)}</div><button class="b f" onclick="closeM()">ตกลง</button>`);
  }
}

(async () => {
  if (await routeHash()) return;
  if (!OK) { $("#app").innerHTML = '<div class="c er">กรุณาตรวจสอบค่า Firebase</div>'; return; }
  const hadCache = hydrateFromCache();
  if (hadCache) {
    liveWallet();
    render();
    try {
      await load({ silent: false });
      render();
    } catch (e) {}
    return;
  }
  try {
    await load();
    liveWallet();
    render();
  } catch (e) {
    $("#app").innerHTML = `<div class="c er"><h3>โหลดข้อมูลไม่สำเร็จ</h3><div>${esc(ERR(e))}</div><button class="b f" onclick="location.reload()">ลองใหม่</button></div>`;
  }
})();
