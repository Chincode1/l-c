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
// Firebase ล็อกอินต้องเขียน localStorage ได้ ถ้าเต็ม ให้ย้ายข้อมูลก้อนใหญ่ไป IndexedDB
let bigReady = null;
const canStore = () => {
  try { localStorage.setItem("_t", "x".repeat(200000)); localStorage.removeItem("_t"); return true; } catch (e) { return false; }
};
const freeStorage = () => {
  if (canStore() || !bigReady) return;
  try {
    Object.keys(localStorage)
      .filter(k => k.endsWith("_" + SHOP) && localStorage.getItem(k).length > 20000)
      .forEach(k => {
        const v = localStorage.getItem(k);
        if (!(k in bigMem)) bigMem[k] = v;
        const tx = bigReady.transaction("kv", "readwrite");
        tx.objectStore("kv").put(bigMem[k], k);
        tx.oncomplete = () => { try { localStorage.removeItem(k); } catch (e) {} };
        localStorage.removeItem(k);
      });
  } catch (e) {}
};
bigDB.then(db => { bigReady = db; freeStorage(); });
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
      const snap = await withTimeout(D("shares/" + p.shareId).get(), 8000);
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
  $("#vmsg").textContent = "กำลังโหลดหน้าเว็บ...";
  $("#vframe").hidden = true;
  try {
    let html = "";
    if (ref.type === "p") {
      if (!OK) throw Error("no db");
      const snap = await withTimeout(D("shares/" + ref.val).get(), 10000, "เชื่อมต่อฐานข้อมูลนานเกินไป");
      if (!snap.exists) throw Error("not found");
      if (snap.data().expireAt && Date.now() > snap.data().expireAt) throw Error("expired");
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
      giftedTo: o.giftedTo || "",
      builtAt: +(o.builtAt || 0),
      expireAt: +(o.expireAt || 0)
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
    editsUsed: +(x.editsUsed || 0), maxEdits: +(x.maxEdits || 1),
    extraQuota: +(x.extraQuota || 0), builtAt: +(x.builtAt || 0), expireAt: +(x.expireAt || 0)
  })) : [];
  return {
    credits: +(d.credits || 0),
    orders: sanitizeOrders(d.orders).slice(-200),
    editQuota: eq,
    transferredIn: tr
  };
}

async function load() {
  const g = async q => (await withTimeout(q.get(), 10000).catch(() => ({ docs: [] }))).docs.map(x => ({ id: x.id, ...x.data() }));
  const s = await withTimeout(D("settings/site").get(), 10000).catch(() => ({ exists: false }));
  site = s.exists ? s.data() : {};
  theme();
  [products, reviews, assets, anims] = await Promise.all([g(C("products")), g(C("reviews")), g(C("assets")), g(C("anims"))]);
  if (me && !isAdm()) {
    const a = await withTimeout(D("accounts/" + me.u).get(), 8000).catch(() => ({ exists: false }));
    if (a.exists) {
      const ad = a.data();
      me.dn = ad.dn; me.av = ad.av; me.badge = ad.badge; me.badgeLabel = ad.badgeLabel; me.frame = ad.frame; me.frameColor = ad.frameColor;
    }
    const w = await withTimeout(D("wallets/" + me.u).get(), 8000).catch(() => ({ exists: false }));
    wal = compactWalletDoc(w.exists ? w.data() : {});
    tops = (await g(C("topups").where("u", "==", me.u))).sort((a, b) => b.at - a.at);
  }
  if (isAdm()) {
    const a = await withTimeout(D("admins/admin").get(), 8000).catch(() => ({ exists: false }));
    if (a.exists && isMainAdm()) {
      const ad = a.data();
      me.dn = ad.dn; me.av = ad.av; me.badge = ad.badge || "admin"; me.badgeLabel = ad.badgeLabel || ""; me.frame = ad.frame || "none"; me.frameColor = ad.frameColor || "";
    }
    const jobs = [g(C("topups")), g(C("keys")), g(C("accounts")), g(C("wallets"))];
    if (isMainAdm()) jobs.push(g(C("subadmins")));
    const [tp, ky, ac, wl, sb] = await Promise.all(jobs);
    tops = tp.sort((a, b) => b.at - a.at);
    keys = ky; accts = ac;
    wals = wl.map(x => ({ id: x.id, ...compactWalletDoc(x) }));
    if (isMainAdm()) subadmins = sb;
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
  const L = plist();
  return L.length ? `<div class="g s-${site.cs || "plain"}">${L.map(card).join("")}</div>` : '<div class="c mu">ไม่พบสินค้า</div>';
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
  const custView = isAdm() && (mv || (CT().includes(tab) ? "c" : "a")) === "c";
  const actionBtns = custView
    ? `${prevBtn}<button class="b" onclick="ccStart('${p.id}')">ลองทำเลย</button>`
    : isAdm()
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
    }), 15000);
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
    }), 15000);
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
        const snap = await withTimeout(D("orderTpls/" + oid).get(), 8000);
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
        <details ontoggle="stkRow(this,'rt',${i})"><summary class="mu">ใช้สติกเกอร์ในร้าน</summary><div class="srow"></div></details>
      </div>`;
    }
    tabs.push(["img", "รูปภาพ", iHtml]);
  }
  if (f.video === true || (videoCount > 0 && f.video !== false)) {
    let vHtml = "";
    for (let i = 0; i < videoCount; i++) {
      const ph = i === 0 ? "{{VIDEO}}" : `{{VIDEO_${i + 1}}}`;
      const vm = mVideo[i] || {};
      vHtml += `<div class="tpl-meta-box">
        ${fieldHead(`วิดีโอที่ ${i + 1}`, vm.label || (i === 0 ? meta.videoLabel : ""), "", vm.note || (i === 0 ? meta.videoNote : ""), ph)}
        <input id="rt_video_${i}" value="${esc(rtState.vals.videos[i] || "")}" placeholder="${esc(vm.example || meta.videoExample || "ลิงก์ YouTube / .mp4 https://...")}" oninput="rtSync()">
      </div>`;
    }
    tabs.push(["video", "วิดีโอ", vHtml]);
  }
  if (f.music === true || (musicCount > 0 && f.music !== false)) {
    let mHtml = "";
    for (let i = 0; i < musicCount; i++) {
      const ph = i === 0 ? "{{MUSIC}}" : `{{MUSIC_${i + 1}}}`;
      const mm = mMusic[i] || {};
      mHtml += `<div class="tpl-meta-box">
        ${fieldHead(`เพลงที่ ${i + 1}`, mm.label || (i === 0 ? meta.musicLabel : ""), "", mm.note || (i === 0 ? meta.musicNote : ""), ph)}
        <input id="rt_music_${i}" value="${esc(rtState.vals.musics[i] || "")}" placeholder="${esc(mm.example || meta.musicExample || "ลิงก์เพลง / YouTube / .mp3 https://...")}" oninput="rtSync()">
      </div>`;
    }
    tabs.push(["music", "เพลง", mHtml]);
  }
  if (f.color || (detectPlaceholderMax(tplData.tpl, "COLOR") > 0 && f.color !== false)) tabs.push(["color", "สีธีม", fieldHead("สีธีมหลัก", meta.colorLabel, "", meta.colorNote, "{{COLOR}}") + `<input type="color" id="rt_color" value="${esc(hx(rtState.vals.color, "#0f766e"))}" oninput="rtSync()">`]);
  if (f.link === true || (linkCount > 0 && f.link !== false)) {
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
    }), 15000);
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
    const acc = await withTimeout(D("accounts/" + toU).get(), 10000);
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
    }), 15000);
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
    }), 15000);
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
    }), 15000);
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
    }), 15000);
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
    }), 15000);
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
  const admStyleBox = a ? `<label class="mu">เครื่องหมายโปรไฟล์</label><select id="p_badge"><option value="admin" ${bVal == "admin" ? "selected" : ""}>แอดมิน</option><option value="crown" ${bVal == "crown" ? "selected" : ""}>👑 เจ้าของ</option><option value="tick" ${bVal == "tick" ? "selected" : ""}>✓ ตรวจแล้ว</option><option value="vip" ${bVal == "vip" ? "selected" : ""}>VIP</option><option value="custom" ${bVal == "custom" ? "selected" : ""}>กำหนดเอง</option><option value="none" ${bVal == "none" ? "selected" : ""}>ไม่แสดง</option></select><input id="p_bl" placeholder="ข้อความเครื่องหมายกำหนดเอง" value="${esc(me.badgeLabel || "")}"><label class="mu">กรอบโปรไฟล์</label><select id="p_frame"><option value="none" ${fVal == "none" ? "selected" : ""}>ไม่มี</option><option value="color" ${fVal == "color" ? "selected" : ""}>สีเดี่ยว</option><option value="rainbow" ${fVal == "rainbow" ? "selected" : ""}>สีรุ้ง</option><option value="neon" ${fVal == "neon" ? "selected" : ""}>นีออน</option></select><label class="mu">สีกรอบโปรไฟล์</label><input id="p_fc" type="color" value="${esc(fcVal)}">` : "";
  return `<div class="c"><h3>${a ? "โปรไฟล์ผู้ดูแล" : "โปรไฟล์"}</h3><div style="text-align:center">${avBox(me, 84, fVal, fcVal)}</div><div class="mu" style="text-align:center">ชื่อผู้ใช้: ${esc(me.u)}${badgeHtml(me.role, me.badge, me.badgeLabel)}</div>${me.av ? `<div style="text-align:center;margin-top:6px"><button type="button" class="b d sm" onclick="clearAvatar()">ลบรูปโปรไฟล์</button></div>` : ""}<input id="pn" placeholder="ชื่อที่แสดง" value="${esc(me.dn || "")}">${admStyleBox}<label class="mu">รูปโปรไฟล์</label><input id="pf" type="file" accept="image/*"><label class="cl">ลบพื้นหลังรูปอัตโนมัติ<input type="checkbox" id="pr"></label><button class="b f" onclick="saveProfile()">บันทึกโปรไฟล์</button></div><div class="c"><h3>เปลี่ยนรหัสผ่าน</h3><input id="po" type="password" placeholder="รหัสผ่านเดิม"><input id="pw2" type="password" placeholder="รหัสผ่านใหม่"><button class="b f" onclick="changePw()">เปลี่ยนรหัสผ่าน</button></div>`;
}
window.clearAvatar = async () => {
  try {
    const ref = isMainAdm() ? D("admins/admin") : isSubAdm() ? D("subadmins/" + me.u) : D("accounts/" + me.u);
    await ref.set({ av: "" }, { merge: true });
    me.av = ""; LS.set("sess", JSON.stringify(me)); render(); say("ลบรูปโปรไฟล์แล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.saveProfile = async () => {
  try {
    const u = { dn: $("#pn").value.trim() };
    if (isAdm()) {
      u.badge = $("#p_badge")?.value || "admin";
      u.badgeLabel = ($("#p_bl")?.value || "").trim();
      u.frame = $("#p_frame")?.value || "none";
      u.frameColor = $("#p_fc")?.value || "#0f766e";
    }
    const f = $("#pf").files[0]; if (f) u.av = await pic(f, 200, $("#pr").checked);
    const ref = isMainAdm() ? D("admins/admin") : isSubAdm() ? D("subadmins/" + me.u) : D("accounts/" + me.u);
    await ref.set(u, { merge: true }); me = { ...me, ...u }; LS.set("sess", JSON.stringify(me)); render(); say("บันทึกแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};
window.changePw = async () => {
  try {
    const o = $("#po").value, n = $("#pw2").value; if (n.length < 4) return say("รหัสผ่านใหม่อย่างน้อย 4 ตัว");
    const ref = isMainAdm() ? D("admins/admin") : isSubAdm() ? D("subadmins/" + me.u) : D("accounts/" + me.u);
    const d = (await ref.get()).data();
    if (d.hash !== await sha(o, d.salt)) return say("รหัสผ่านเดิมไม่ถูกต้อง");
    const salt = rs(); await ref.update({ hash: await sha(n, salt), salt });
    $("#po").value = $("#pw2").value = ""; say("เปลี่ยนรหัสผ่านแล้ว", 1);
  } catch (e) { say(ERR(e)); }
};

let CU = null, UN = null, RE = null, RM = {}, TK = 0, adm = {}, cus = {};
const tm = t => new Date(t).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
const avh = (o, s) => o && o.av ? `<img class="ca" style="width:${s}px;height:${s}px" src="${esc(o.av)}">` : `<div class="ca" style="width:${s}px;height:${s}px;font-size:${Math.round(s * .42)}px">${esc(((o && (o.dn || o.u)) || "?")[0].toUpperCase())}</div>`;
async function getAv(u) {
  try {
    const s = await withTimeout(D(u == "admin" ? "admins/admin" : "accounts/" + u).get(), 6000), d = s.exists ? s.data() : {};
    return { u, av: d.av || (u == "admin" ? site.logo || "" : ""), dn: d.dn || "" };
  } catch (e) { return { u, av: "", dn: "" }; }
}
function shell(title, peer, back, inp) {
  UN && UN(); UN = null; $("#cp")?.remove(); TK++;
  const p = document.createElement("div"); p.id = "cp";
  p.innerHTML = `<div class="ch">${back ? `<button class="ib" onclick="chatList()">←</button>` : ""}<span style="display:flex;align-items:center;gap:10px;flex:1;min-width:0">${peer ? avh(peer, 36) : ""}<b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(title)}</b></span><button class="ib" onclick="chatClose()">${ico("close")}</button></div><div id="cm"></div>${inp ? `<div id="crp"></div><div class="cr"><label class="ib" style="cursor:pointer">${ico("tag")}<input type="file" id="cf" accept="image/*" hidden></label><input id="ci" placeholder="พิมพ์ข้อความ" onkeydown="if(event.key=='Enter')chatSend()"><button class="b sm" onclick="chatSend()">ส่ง</button></div>` : ""}`;
  document.body.appendChild(p);
}
window.chatClose = () => { UN && UN(); UN = null; $("#cp")?.remove(); };
window.chatOpen = async u => {
  CU = u; RE = null;
  const [A, P] = await Promise.all([getAv(isAdm() ? "admin" : me.u), getAv(isAdm() ? u : "admin")]);
  adm = isAdm() ? A : P; cus = isAdm() ? P : A;
  shell(P.dn || (isAdm() ? u : nm() || "แชท"), P, isAdm(), 1);
  const my = TK;
  UN = C("chat").where("u", "==", u).onSnapshot(s => {
    if (my != TK) return; const m = $("#cm"); if (!m) return;
    const L = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.at - b.at);
    RM = Object.fromEntries(L.map(x => [x.id, x]));
    m.innerHTML = L.map((x, i) => {
      const mine = (x.from == "admin") == isAdm(), who = x.from == "admin" ? adm : cus, n = L[i + 1], last = !n || n.from != x.from;
      return `<div class="mr ${mine ? "me" : ""}" onclick="chatRe('${x.id}')">${last ? avh(who, 28) : '<span style="width:28px;flex:none"></span>'}<div class="bb ${mine ? "me" : ""}">${x.re ? `<div class="rq">${esc(x.re.n)}: ${esc(x.re.t)}</div>` : ""}${x.img ? `<img src="${esc(x.img)}">` : ""}${x.t ? `<div>${esc(x.t)}</div>` : ""}<small>${tm(x.at)}</small></div></div>`;
    }).join("") || '<div class="mu" style="text-align:center">เริ่มคุยได้เลย</div>';
    m.scrollTop = m.scrollHeight;
  }, () => {});
};
window.chatRe = id => {
  const x = RM[id]; if (!x) return;
  const n = x.from == "admin" ? (adm.dn || "แอดมิน") : (cus.dn || x.u);
  RE = { n, t: (x.t || "[รูป]").slice(0, 60) };
  const r = $("#crp"); r.style.display = "flex";
  r.innerHTML = `<span class="mu">ตอบ ${esc(n)}: ${esc(RE.t)}</span><button class="ib" onclick="RE=null;$('#crp').style.display='none'">${ico("close")}</button>`;
  $("#ci").focus();
};
window.chatSend = async () => {
  try {
    const t = $("#ci").value.trim(), f = $("#cf").files[0]; if (!t && !f) return;
    const d = { u: CU, from: isAdm() ? "admin" : me.u, t, at: Date.now() };
    if (RE) d.re = RE; if (f) d.img = await pic(f, 700);
    await C("chat").add(d);
    $("#ci").value = ""; $("#cf").value = ""; RE = null; $("#crp").style.display = "none";
  } catch (e) { say(ERR(e)); }
};
window.chatList = () => {
  shell("แชทลูกค้า", null, 0, 0);
  const my = TK;
  UN = C("chat").onSnapshot(s => {
    if (my != TK) return; const m = $("#cm"); if (!m) return;
    const M = {}; s.docs.forEach(d => { const x = d.data(); if (!M[x.u] || x.at > M[x.u].at) M[x.u] = x; });
    const L = Object.values(M).sort((a, b) => b.at - a.at);
    m.innerHTML = L.map(x => `<div class="rw" style="cursor:pointer" onclick="chatOpen('${esc(x.u)}')"><div><b>${esc(x.u)}</b><div class="mu">${x.from == "admin" ? "คุณ: " : ""}${esc(x.t || "[รูป]")}</div></div><span class="mu">${tm(x.at)}</span></div>`).join("") || '<div class="mu" style="text-align:center">ยังไม่มีแชท</div>';
  }, () => {});
};
window.chatOpenBtn = () => { if (!me) { authUI(0); return say("เข้าสู่ระบบก่อนแชท"); } isAdm() ? chatList() : chatOpen(me.u); };
function chatBtn() {
  let b = $("#cb");
  if (!b) { b = document.createElement("button"); b.id = "cb"; b.onclick = chatOpenBtn; document.body.appendChild(b); }
  b.innerHTML = site.chatImg ? `<img src="${esc(site.chatImg)}">` : ico("chat");
}

function bottomNav() {
  $("#bn")?.remove(); return;
  let b = $("#bn");
  if (!b) { b = document.createElement("nav"); b.id = "bn"; document.body.appendChild(b); }
  const btn = (k, ic, l, ctr) => `<button class="${tab == k ? "on" : ""}${ctr ? " ctr" : ""}" onclick="goT('${k}')">${ctr ? `<span class="cc">${ic}</span>` : ic}<span>${l}</span></button>`;
  const av = me && me.av ? `<img src="${esc(me.av)}">` : ico("user");
  b.innerHTML = btn("shop", ico("shop"), "ร้าน") + btn("top", ico("bolt"), "เติมเงิน") +
    btn(isAdm() && canDo("prod") ? "a_prod" : "shop", ico(isAdm() && canDo("prod") ? "box" : "shop"), isAdm() && canDo("prod") ? "จัดการ" : "สินค้า", 1) +
    btn("his", ico("doc"), "ประวัติ") + btn("acct", av, "บัญชี");
}

function bgv() {
  const u = /^https:\/\/.+\.(mp4|webm|ogg)(\?.*)?$/i.test(site.bgv || "") ? site.bgv : "";
  let v = $("#bgv");
  if (!u) { v && v.remove(); document.body.classList.remove("hv"); return; }
  if (!v) { v = document.createElement("video"); v.id = "bgv"; v.muted = v.loop = v.autoplay = v.playsInline = true; document.body.prepend(v); }
  if (v.src !== u) { v.src = u; v.play?.().catch(() => {}); }
  document.body.classList.add("hv");
}
function fxInit() {
  let d = $("#fx"); if (!d) { d = document.createElement("div"); d.id = "fx"; document.body.appendChild(d); }
  d.innerHTML = "";
  if (site.fxs) for (let i = 0; i < 16; i++) {
    const s = document.createElement("span"); s.textContent = site.fxs;
    s.style.cssText = `left:${Math.random() * 100}%;font-size:${12 + Math.random() * 14}px;opacity:${.4 + Math.random() * .5};animation-duration:${7 + Math.random() * 9}s;animation-delay:-${Math.random() * 10}s`;
    d.appendChild(s);
  }
}
document.addEventListener("pointerdown", e => {
  if (!site.fxt) return;
  const s = document.createElement("span"); s.className = "sk"; s.textContent = "✨";
  s.style.left = e.clientX + "px"; s.style.top = e.clientY + "px";
  document.body.appendChild(s); setTimeout(() => s.remove(), 700);
});
function confetti() {
  if (site.cf === false) return;
  const d = document.createElement("div"); d.className = "cf";
  for (let i = 0; i < 50; i++) {
    const e = document.createElement("i");
    e.style.cssText = `left:${Math.random() * 100}%;background:hsl(${Math.random() * 360},85%,55%);animation-duration:${2 + Math.random() * 2}s;animation-delay:${Math.random() * .4}s`;
    d.appendChild(e);
  }
  document.body.appendChild(d); setTimeout(() => d.remove(), 4500);
}
function topDone(amt, hd) {
  if (Date.now() - lastTp < 1500) return; lastTp = Date.now();
  const o = document.createElement("div"); o.id = "tpo"; o.onclick = () => o.remove();
  o.innerHTML = `<div class="ci"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" width="60" height="60"><path d="M5 13l4 4L19 7"/></svg></div><h2>${esc(hd || "เติมเงินสำเร็จ")}</h2><div class="am">+${amt} บาท</div><div class="mu">แตะเพื่อปิด</div>`;
  document.body.appendChild(o); setTimeout(() => o.remove(), 4500); confetti();
}

const PG = {
  shop: ["สินค้า", shopUI], top: ["เติมเงิน", topUI], his: ["ประวัติสั่งซื้อ", hisUI], info: ["ข้อมูลร้าน / ติดต่อ", infoUI],
  codetool: ["วางโค้ด ได้ลิงก์ / ลงขายเว็บ", codeToolUI],
  a_dash: ["สรุปร้าน", dashUI], a_bg: ["พื้นหลัง", () => window.decoAdminUI("bg")], a_st: ["สติกเกอร์รูปนิ่ง", () => window.decoAdminUI("st")], a_anist: ["สติกเกอร์เคลื่อนไหว", () => window.decoAdminUI("anim")], a_qr: ["กรอบ QR", () => window.decoAdminUI("qr")], a_prod: ["จัดการสินค้า", prodUI], a_assets: ["คลังรูปสำเร็จรูป", assetsMgrUI], a_anims: ["คลังอนิเมชั่น", animMgrUI], a_top: ["รายการโอน", adTopUI], a_keys: ["คีย์เติมเงิน", keysUI], a_gift: ["จัดการเครดิต & สิทธิ์แต่งเว็บ", giftUI], a_staff: ["เครื่องหมาย & แอดมินรอง", staffUI],
  a_brand: ["ชื่อและโลโก้", () => form("brand")], a_cats: ["รูปภาพหมวดหมู่", catMgrUI], a_look: ["สี / ฟอนต์ / วิดีโอพื้นหลัง", () => form("look")], a_card: ["การ์ดสินค้า", () => form("card")], a_anim: ["เอฟเฟกต์", () => form("anim")], a_pay: ["การรับเงิน", () => form("pay")], a_info: ["ประกาศและติดต่อ", () => form("info")],
  acct: ["บัญชี / โปรไฟล์", acctUI]
};
function render() {
  if (me?.google && tab === "acct") tab = "shop";
  if (!isAdm() && tab.startsWith("a_") && !(isDecoHelper() && ["a_bg", "a_st", "a_anist"].includes(tab))) tab = "shop";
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
  try {
    await load();
    liveWallet();
    render();
  } catch (e) {
    $("#app").innerHTML = `<div class="c er"><h3>โหลดข้อมูลไม่สำเร็จ</h3><div>${esc(ERR(e))}</div><button class="b f" onclick="location.reload()">ลองใหม่</button></div>`;
  }
})();

/* ===== ตรวจสลิป ===== */

// เปลี่ยนเป็นลิงก์ .workers.dev ของคุณ
const SLIP_API = "https://chincode-slip.chincode4.workers.dev";

const oldSlip = window.sendSlip;
window.sendSlip = async function () {
  if (SLIP_API.includes("YOUR-NAME")) return oldSlip(); // ยังไม่ใส่ลิงก์ ใช้ระบบแจ้งโอนเดิม
  const amount = +($("#ta").value || 0);
  const file = $("#ts").files[0];
  if (!me) return authUI(0);
  if (!(amount > 0)) return say("กรอกจำนวนเงิน");
  if (!file) return say("แนบสลิป");
  if (busy) return;
  busy = true;
  const btn = $("#tb");
  if (btn) { btn.disabled = true; btn.textContent = "กำลังตรวจสลิป..."; }
  try {
    const body = new FormData();
    body.append("slip", file); // ส่งรูปเต็ม ให้อ่าน QR บนสลิปได้
    body.append("amount", amount);
    const res = await withTimeout(fetch(SLIP_API, { method: "POST", body }), 30000, "ตรวจสลิปนานเกินไป");
    const out = await res.json();
    if (!out.ok) return say(out.message);

    await D("topups/" + rs()).set({
      u: me.u, amount, img: await pic(file, 700), at: Date.now(),
      status: "pending", slipChecked: true, slipRef: out.ref || ""
    });
    await load();
    render();
    say("สลิปถูกต้อง รอแอดมินเติมเครดิต", 1);
  } catch (e) {
    say(ERR(e));
  } finally {
    busy = false;
    if (btn) { btn.disabled = false; btn.textContent = "แจ้งโอน"; }
  }
};

/* ===== หน้าแตะแต่งเว็บ ===== */
(() => {
let ed = null;
window.ccEdPid = () => (ed ? ed.p.id : "");
const RX = /\{\{\s*(TITLE|TEXT|IMG|VIDEO|MUSIC|LINK|COLOR)(?:_(\d+))?\s*\}\}/gi;
const NAME = { TITLE: "หัวข้อ", TEXT: "ข้อความ", IMG: "รูป", VIDEO: "ลิงก์วิดีโอ", MUSIC: "ลิงก์เพลง", LINK: "ลิงก์", COLOR: "สีธีม" };
const key = (k, n) => k.toUpperCase() + "_" + (n || 1);
const allowed = k => (ed.p.tplFields || {})[k.toLowerCase()] !== false;
const save = () => LS.set("draft_" + ed.p.id, JSON.stringify({ animId: rtState.animId, v: Object.fromEntries(Object.entries(ed.v).filter(([k]) => !k.startsWith("IMG"))) }));

// สคริปต์ที่ทำงานในกรอบเว็บ: แตะข้อความเพื่อพิมพ์ แตะรูปเพื่อเปลี่ยน
const inner = `<style>[data-k]{outline:1.5px dashed #d9536f;outline-offset:3px;min-width:3em;display:inline-block;-webkit-user-select:text;user-select:text;white-space:pre-wrap}[data-k]:empty:before{content:"แตะเพื่อพิมพ์";opacity:.45}[data-i]{outline:2px dashed #d9536f;cursor:pointer}</style><script>
document.addEventListener("click",function(e){
var t=e.target.closest("[data-k]"),m=e.target.closest("[data-i]");
if(!t&&!m)return;e.preventDefault();e.stopPropagation();
if(t){t.focus();return}
if(window.CCARM){parent.postMessage({cc:1,k:m.dataset.i,put:window.CCARM},"*");return}
if(window.CCLINK){parent.postMessage({cc:1,k:m.dataset.i,link:1},"*");return}var f=document.createElement("input");f.type="file";f.accept="image/*";
f.onchange=function(){if(f.files[0])parent.postMessage({cc:1,k:m.dataset.i,file:f.files[0]},"*")};f.click();
},true);
document.addEventListener("input",function(e){var t=e.target.closest("[data-k]");if(t)parent.postMessage({cc:1,k:t.dataset.k,v:t.innerText},"*")});
addEventListener("message",function(e){var d=e.data;if(!d)return;if("arm" in d)window.CCARM=d.arm;if(d.run){if(window.DECOOFF)window.DECOOFF();new Function(d.run)()}if(d.txt!==undefined)document.querySelectorAll('[data-k="'+d.k+'"]').forEach(function(x){if(x!==document.activeElement&&x.innerText!==d.txt)x.textContent=d.txt});if(d.stkDone&&window.STKP){window.STKP();window.STKP=null}if(d.drop){var m=document.elementsFromPoint(d.x,d.y).map(function(x){return x.closest("[data-i]")}).filter(Boolean)[0];parent.postMessage(m?{cc:1,k:m.dataset.i,put:d.st}:{cc:1,miss:1},"*")}});
window.CCNEW={};addEventListener("message",function(e){var d=e.data,u=d.url+"#cck-"+d.k;window.CCNEW[d.k]=u;document.querySelectorAll('[data-i="'+d.k+'"]').forEach(function(x){x.dataset.done=1;if(x.tagName=="IMG")x.src=u;else x.style.backgroundImage="url("+u+")"})});
<\/script>`;

// ป้ายชี้บอกจุดเพิ่มรูป/ข้อความ (โผล่เฉพาะจุดที่มองเห็นอยู่ เช่น หลังเปิดซองจดหมาย)
const guide = `<style>.cc-tip{position:absolute;margin:0;width:max-content;z-index:2147483000;transform:translate(-50%,-50%);background:#fff;color:#a3243d;border:2px dashed #d9536f;border-radius:99px;padding:7px 12px;font:600 13px/1.2 sans-serif;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.25);cursor:pointer}.cc-tip.up{transform:translate(-50%,-100%);margin-top:-9px}.cc-tip.up:after{content:"";position:absolute;left:50%;top:100%;margin-left:-6px;border:6px solid transparent;border-top-color:#d9536f}#cc-help{position:fixed;z-index:2147483000;left:50%;top:8px;transform:translateX(-50%);width:max-content;max-width:92%;background:rgba(40,20,28,.88);color:#fff;border-radius:12px;padding:8px 14px;font:500 13px/1.4 sans-serif;text-align:center;pointer-events:none}</style><script>
(function(){
var tips=new Map(),help;
function seen(el){
var r=el.getBoundingClientRect();if(r.width<8||r.height<8)return null;
for(var p=el;p&&p.nodeType==1;p=p.parentElement){var c=getComputedStyle(p);if(c.visibility=="hidden"||c.display=="none"||+c.opacity<.1)return null}
var x=r.left+r.width/2,y=r.top+r.height/2;if(x<0||y<0||x>innerWidth||y>innerHeight)return null;
var list=document.elementsFromPoint(x,y).filter(function(n){return !n.closest(".cc-tip,#cc-help")});
for(var i=0;i<list.length;i++){var n=list[i];if(n==el||el.contains(n))return r;var s=getComputedStyle(n);if(n.tagName=="IMG"||s.backgroundImage!="none"||!/rgba\\(.*, 0\\)|transparent/.test(s.backgroundColor))return null}
return null}
function tick(){
var all=document.querySelectorAll("[data-i],[data-k]"),hidden=0;
all.forEach(function(el){
var isImg=el.hasAttribute("data-i"),r=seen(el),t=tips.get(el);
if(!r)hidden++;
if(!r||!isImg){if(t)t.style.display="none";return}
if(!t){t=document.createElement("div");t.className="cc-tip"+(isImg?"":" up");t.onclick=function(e){e.stopPropagation();if(isImg)el.click();else el.focus()};document.body.appendChild(t);tips.set(el,t)}
var label=isImg?(el.dataset.done?"เปลี่ยนรูป":(r.width<110?"+ รูป":"+ เพิ่มรูป")):"+ เพิ่มข้อความ";
if(t.textContent!=label)t.textContent=label;
place(t,el,r,isImg)});
}
function scan(){
document.querySelectorAll("body *:not(script):not(style):not(.cc-tip)").forEach(function(x){
var img=x.tagName=="IMG",src=img?x.getAttribute("src")||"":getComputedStyle(x).backgroundImage;
var m=src.match(/#cck-(IMG_\\d+)/);if(!m)return;
if(x.getAttribute("data-i")!=m[1])x.setAttribute("data-i",m[1]);
var u=window.CCNEW[m[1]];if(u){x.dataset.done=1;if(src.indexOf(u)<0){if(img)x.src=u;else x.style.backgroundImage="url("+u+")"}}})}
// วางป้ายไว้ในกล่องที่เลื่อนได้กล่องเดียวกับช่อง ป้ายจึงเลื่อนติดไปด้วย
function hostOf(el){
for(var p=el.parentElement;p&&p!=document.body&&p!=document.documentElement;p=p.parentElement){
var c=getComputedStyle(p);if(/auto|scroll/.test(c.overflowY+c.overflowX)&&(p.scrollHeight>p.clientHeight+1||p.scrollWidth>p.clientWidth+1))return p;
if(c.position=="fixed")return p}
return document.body}
function place(t,el,r,isImg){
var h=hostOf(el),cs=getComputedStyle(h);if(h!=document.body&&cs.position=="static")h.style.position="relative";
if(t.parentNode!=h)h.appendChild(t);
t.style.display="";
var o=t.offsetParent||document.documentElement,b=o.getBoundingClientRect();
var x=r.left+r.width/2-b.left+(o==document.body||o==document.documentElement?0:o.scrollLeft-o.clientLeft);
var y=(isImg?r.top+r.height/2:r.top)-b.top+(o==document.body||o==document.documentElement?0:o.scrollTop-o.clientTop);
t.style.left=x+"px";t.style.top=y+"px"}
setInterval(scan,400);
setInterval(tick,300);
})();
<\/script>`;

function build(edit, sample) {
  const out = ed.code.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<title[\s\S]*?<\/title>|<textarea[\s\S]*?<\/textarea>|<[^>]*>|[^<]+/gi, seg => {
    const isText = seg[0] !== "<";
    let img = "";
    let s = seg.replace(RX, (m, kind, n) => {
      const K = kind.toUpperCase(), k = key(K, n), v = ed.v[k] || "";
      if (K === "IMG") { img = k; return (v || PH_IMG) + (edit && allowed(K) ? "#cck-" + k : ""); }
      if (K === "COLOR") return v || "#0f766e";
      const shown = esc(v || (sample && (K === "TEXT" || K === "TITLE") ? "ข้อความตัวอย่าง" : ""));
      if (edit && isText && (K === "TEXT" || K === "TITLE") && allowed(K)) return `<span data-k="${k}" contenteditable="true">${shown}</span>`;
      return shown;
    });
    if (edit && img && allowed("IMG") && /^<(?!script|style|\/)/i.test(seg)) s = s.replace(/^<([\w-]+)/, `<$1 data-i="${img}"`);
    return s;
  });
  return edit ? out + "<script>window.CCLINK=" + (ed.p.imgMode === "link" ? 1 : 0) + "<\/script>" + inner + guide : out;
}

function draw() {
  let el = $("#cce");
  if (!el) { el = document.createElement("div"); el.id = "cce"; document.body.appendChild(el); }
  const one = ed.step === 1;
  el.innerHTML = `<div class="top"><button class="b s sm" onclick="ccBack()">← กลับ</button><b style="flex:1;font-size:13px">ขั้น ${one ? 1 : 2}/3 · ${one ? "อนิเมชั่น" : "แต่งเว็บ"}</b>${one ? "" : `<label class="mu" style="display:flex;gap:4px;align-items:center;font-size:12px"><input type="checkbox" style="width:auto" ${ed.rm ? "checked" : ""} onchange="ccRm(this.checked)">ลบพื้นหลังรูป</label><button class="b s sm" onclick="ccMore()">เพิ่มเติม</button>`}</div>
    ${one ? `<div class="anim">${animBoxHtml({ pid: ed.p.id })}</div>` : ""}
    <iframe class="main" sandbox="allow-scripts"></iframe>
    <div class="stray" hidden></div>
    <div class="bot">${one ? '<button class="b s" onclick="ccStep(2);decoOpen()">พื้นหลัง/สติกเกอร์</button><button class="b" onclick="ccStep(2)">ถัดไป</button>' : '<button class="b s" onclick="ccMore()">เพลง/วิดีโอ/อื่นๆ</button><button class="b s" onclick="addOpen()">+ สินค้าเสริม</button><button class="b s" onclick="decoOpen()">พื้นหลัง/สติกเกอร์</button><button class="b s" onclick="ccPreview()">ดูตัวอย่าง</button><button class="b" onclick="ccDone()">เสร็จแล้ว</button>'}</div>`;
  if (!one) ed.snap = snap();
  el.querySelector("iframe.main").srcdoc = one ? injectAnim(build(false, true)) : (decoPid = ed.p.id, ed.deco = JSON.stringify(decoGet()), decoInject(build(true), true));
  if (!one) stkTray();
}

window.ccStart = async id => {
  const p = products.find(x => x.id === id);
  const raw = getRawPreviewSource(p);
  const code = p && (await ensureProdCode(p) || (/^\s*</.test(raw) ? raw : await codeFromLink(raw)));
  if (!code) return say("สินค้านี้มีแค่ลิงก์ตัวอย่าง แอดมินต้องวางโค้ด HTML ในหน้าจัดการสินค้าก่อน");
  let d = {};
  try { d = JSON.parse(LS.get("draft_" + id) || "{}"); } catch (e) {}
  ed = { p, code, v: d.v || {}, step: 1, rm: false };
  rtState = { animId: d.animId || "", animVals: {} };
  if (!allowedAnims(p).length) ed.step = 2;
  draw();
};
window.ccStep = n => { ed.step = n; save(); draw(); };
window.ccBack = () => {
  if (ed.step === 2 && allowedAnims(ed.p).length) return ccStep(1);
  save(); $("#cce").remove(); ed = null; rtState = null;
};
window.ccPreview = async () => (await addLoad()) && modal(`<iframe style="width:100%;height:72vh;border:0;background:#fff" sandbox="allow-scripts allow-popups" srcdoc="${esc(addStack())}"></iframe><button class="b s f" onclick="closeM()">ปิด</button>`, "wide");
const metaOf = (K, n) => {
  const m = (ed.p.tplFields || {}).meta || {};
  if (K === "TITLE") return { label: m.titleLabel, note: m.titleNote };
  const a = m[{ TEXT: "texts", IMG: "imgs", VIDEO: "videos", MUSIC: "musics", LINK: "links" }[K]];
  return (a && a[n - 1]) || {};
};
window.ccRm = v => { ed.rm = v; };
window.ccLink = k => {
  const host = safeUrl(ed.p.hostUrl) || "https://imgbb.com";
  modal(`<h3 style="margin:0">ใส่ลิงก์รูป</h3>${redNote(ed.p.hostNote || "นำรูปไปฝากที่เว็บฝากรูป แล้วคัดลอกลิงก์มาวาง", "วิธีใส่รูป")}<a class="b s f" href="${esc(host)}" target="_blank" rel="noopener">ไปเว็บฝากรูป</a><input id="cl_url" placeholder="วางลิงก์รูป https://..." value="${esc(ed.v[k] || "")}"><button class="b f" onclick="ccSetLink('${k}')">ตกลง</button>`);
};
window.ccSetLink = k => {
  const u = safeUrl($("#cl_url").value);
  if (!u) return say("ลิงก์ต้องขึ้นต้นด้วย https://");
  ed.v[k] = u; closeM();
  const f = $("#cce iframe.main"); if (f) f.contentWindow.postMessage({ k, url: u }, "*");
};
/* ===== สินค้าเสริม ===== */
window.ADDON_SERVER_READY = true; // เปลี่ยนเป็น true หลังเซิร์ฟเวอร์คิดราคารวมสินค้าเสริมแล้วเท่านั้น
const addCache = {}, vmem = {};
const R = () => ed.root || ed.p;
const addIds = () => { try { return JSON.parse(LS.get("add_" + R().id)) || []; } catch (e) { return []; } };
const addList = () => addIds().map(id => products.find(p => p.id === id)).filter(p => p && !oos(p));
const addTotal = () => pp(R()) + addList().reduce((s, p) => s + pp(p), 0);
async function addLoad() {
  for (const p of addList()) {
    if (addCache[p.id]) continue;
    let c = "";
    try {
      const raw = getRawPreviewSource(p) || "";
      c = await ensureProdCode(p) || (/^\s*</.test(raw) ? raw : raw ? await codeFromLink(raw) : "");
    } catch (e) {}
    // สินค้าที่ไม่มีโค้ดเว็บ แสดงเป็นหน้าชื่อสินค้าแทน
    if (!c) c = `<meta charset="utf-8"><div style="font-family:sans-serif;text-align:center;padding:40vh 20px 0"><h2>${esc(p.name)}</h2></div>`;
    addCache[p.id] = c;
  }
  return true;
}
window.addLoad = addLoad;
const pieceState = p => {
  let d = {}; try { d = JSON.parse(LS.get("draft_" + p.id) || "{}"); } catch (e) {}
  return { v: vmem[p.id] || d.v || {}, animId: d.animId || "" };
};
function addStack() {
  const keep = ed, keepRt = rtState, keepPid = decoPid, root = R();
  vmem[ed.p.id] = ed.v;
  const make = p => {
    const st = pieceState(p);
    ed = { p, root, code: p.id === root.id ? (keep.rootCode || keep.code) : addCache[p.id], v: st.v, step: 2, rm: false };
    rtState = p.id === keep.p.id ? keepRt : { animId: st.animId, animVals: {} };
    decoPid = p.id;
    return decoInject(injectAnim(build(false)));
  };
  const made = {};
  let main, list, seq;
  try {
    main = make(root); list = addList(); seq = addSeq();
    made[root.id] = main;
    for (const p of list) made[p.id] = make(p);
  } finally { ed = keep; rtState = keepRt; decoPid = keepPid; }
  if (!list.length) return main;
  const pages = seq.map(id => made[id]).filter(Boolean), nb = NEXT[nextKey()];
  const js = `var P=${JSON.stringify(pages).replace(/</g, "\\u003c")},i=0,f=document.querySelector("iframe"),B=document.querySelectorAll("button"),N=document.querySelector("span");
function go(n){i=n;f.srcdoc=P[i];N.textContent=(i+1)+" / "+P.length;B[0].disabled=i==0;B[1].disabled=i==P.length-1}
B[0].onclick=function(){go(i-1)};B[1].onclick=function(){go(i+1)};go(0)`;
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%}body{display:flex;flex-direction:column;font-family:sans-serif}iframe{flex:1;border:0;width:100%}nav{display:flex;align-items:center;justify-content:space-between;padding:8px 14px calc(8px + env(safe-area-inset-bottom))}button{font-size:16px;padding:12px 24px}.bk{background:none;border:0;padding:12px 4px;color:#666}button:disabled{visibility:hidden}</style></head><body><iframe sandbox="allow-scripts allow-popups"></iframe><nav><button class="bk">‹ กลับ</button><span></span><button style="' + nb[2] + '">' + nb[1] + '</button></nav><script>' + js + '<\/script></body></html>';
}
window.addLoad = addLoad; window.ADDON_SERVER_READY = ADDON_SERVER_READY;
const NEXT = { min: ["มินิมอล", "ไปต่อ", "background:none;border:0;color:#222"], pill: ["แคปซูล", "ไปต่อ", "background:#222;color:#fff;border:0;border-radius:99px"], line: ["เส้นขอบ", "ไปต่อ", "background:#fff;color:#222;border:1.5px solid #222;border-radius:10px"], heart: ["หัวใจ", "ไปต่อ ♥", "background:#ffe3ec;color:#c2185b;border:0;border-radius:99px"], arrow: ["ลูกศร", "→", "background:#3340f5;color:#fff;border:0;border-radius:50%;width:52px;height:52px;padding:0"] };
const nextKey = () => NEXT[LS.get("addbtn_" + R().id)] ? LS.get("addbtn_" + R().id) : "min";
function addSeq() {
  let o = []; try { o = JSON.parse(LS.get("ord_" + R().id)) || []; } catch (e) {}
  const all = [R().id, ...addList().map(p => p.id)];
  return [...o.filter(id => all.includes(id)), ...all.filter(id => !o.includes(id))];
}
window.addOpen = () => {
  const seq = addSeq(), name = id => esc(id === R().id ? R().name + " (สินค้าหลัก)" : products.find(p => p.id === id).name);
  modal(`<h3>สินค้าเสริม</h3>${products.filter(p => p.id !== R().id && !oos(p)).map(p => `<label class="cl">${esc(p.name)} +${pp(p)} บาท<input type="checkbox" ${addIds().includes(p.id) ? "checked" : ""} onchange="addToggle('${p.id}',this.checked)"></label>`).join("") || '<div class="mu">ยังไม่มีสินค้าอื่นที่เพิ่มได้</div>'}
  <b>ลำดับการแสดง</b>${seq.map((id, i) => `<div class="rw"><span>${i + 1}. ${name(id)} — ${pp(id === R().id ? R() : products.find(p => p.id === id))} บาท</span><span class="ac"><button class="b s sm" ${i ? "" : "disabled"} onclick="addMove(${i},-1)">↑</button><button class="b s sm" ${i < seq.length - 1 ? "" : "disabled"} onclick="addMove(${i},1)">↓</button></span></div>`).join("")}
  <label class="mu">แบบปุ่มไปต่อ<select onchange="LS.set('addbtn_'+'${R().id}',this.value)">${Object.entries(NEXT).map(([k, v]) => `<option value="${k}" ${k === nextKey() ? "selected" : ""}>${v[0]} — ${v[1]}</option>`).join("")}</select></label>
  <div><b>รวม ${addTotal()} บาท</b></div><button class="b f" onclick="addNext()">ไปต่อ: แต่งสินค้าทีละชิ้น</button>`);
};
window.addToggle = (id, on) => {
  const a = addIds().filter(x => x !== id); if (on) a.push(id);
  LS.set("add_" + R().id, JSON.stringify(a)); addOpen();
};
window.addMove = (i, step) => {
  const o = addSeq(); [o[i], o[i + step]] = [o[i + step], o[i]];
  LS.set("ord_" + R().id, JSON.stringify(o)); addOpen();
};
/* ---- แต่งสินค้าเสริมทีละชิ้น ---- */
window.ccPiece = async id => {
  await addLoad();
  if (!ed) return;
  const root = R(), p = id === root.id ? root : products.find(x => x.id === id);
  if (!p) return;
  save(); vmem[ed.p.id] = ed.v;
  const st = pieceState(p), rootCode = ed.rootCode || ed.code;
  ed = { p, root, rootCode, code: p.id === root.id ? rootCode : addCache[p.id], v: st.v, step: 2, rm: false };
  rtState = { animId: st.animId, animVals: {} };
  closeM(); document.getElementById("cc_tabs")?.remove(); draw();
};
window.addNext = () => (addList().length ? ccPiece(addSeq()[0]) : ccClose());
setInterval(() => {
  const host = document.getElementById("cce");
  let bar = document.getElementById("cc_tabs");
  if (!host || !ed || ed.step !== 2 || !addList().length) { if (bar) bar.remove(); return; }
  const seq = addSeq(), key = seq.join() + "|" + ed.p.id;
  if (bar && bar.parentNode === host && bar.dataset.k === key) return;
  if (bar) bar.remove();
  bar = document.createElement("div");
  bar.id = "cc_tabs"; bar.dataset.k = key;
  bar.style.cssText = "position:fixed;left:0;right:0;top:calc(62px + env(safe-area-inset-top,0px));z-index:2147482000;display:flex;gap:6px;overflow-x:auto;padding:6px 10px";
  const chip = (text, on, id) => {
    const c = document.createElement("button");
    c.className = "b sm" + (on ? "" : " s"); c.style.flex = "none"; c.textContent = text;
    c.onclick = () => ccPiece(id);
    bar.appendChild(c);
  };
  seq.forEach((id, n) => chip((n + 1) + ". " + (id === R().id ? R() : products.find(x => x.id === id)).name, id === ed.p.id, id));
  const next = seq[seq.indexOf(ed.p.id) + 1];
  if (next) chip("ชิ้นถัดไป →", true, next);
  host.appendChild(bar);
}, 400);
window.ccData = () => ({ pid: R().id, html: addStack(), addons: addList().map(p => p.id), total: addTotal() });
window.ccDone = () => { save(); say("บันทึกร่างแล้ว ขั้นสมัครและจ่ายเงินจะทำในรอบสอง", 1); };

window.ccSet = (k, v) => { ed.v[k] = v; save(); };
window.ccFile = async (k, inp) => {
  try { ed.v[k] = await pic(inp.files[0], 600); say("ใส่รูปแล้ว", 1); } catch (e) { say(ERR(e)); }
};
window.ccClose = () => {
  closeM();
  const f = $("#cce iframe.main");
  if (!f || ed.step !== 2 || ed.snap !== snap()) return draw();
  const send = m => f.contentWindow.postMessage(m, "*");
  Object.entries(ed.v).forEach(([k, v]) => {
    if (k.startsWith("IMG")) { if (v) send({ k, url: v }); }
    else if (/^(TEXT|TITLE)/.test(k)) send({ k, txt: v });
  });
  const dj = JSON.stringify(decoGet());
  if (dj !== ed.deco) { ed.deco = dj; send({ run: decoJs(decoGet(), true) }); }
};
/* ค่าที่เปลี่ยนสดในหน้าไม่ได้ (สี ลิงก์ เพลง หรือข้อความที่อยู่ในสคริปต์) ถ้าเปลี่ยนต้องโหลดหน้าใหม่ */
function snap() {
  const html = build(true);
  const live = k => {
    if (k.startsWith("IMG")) return true;
    if (!/^(TEXT|TITLE)/.test(k)) return false;
    const used = [...ed.code.matchAll(RX)].filter(m => key(m[1], m[2]) === k).length;
    return html.split(`data-k="${k}"`).length - 1 === used;
  };
  return JSON.stringify(Object.entries(ed.v).filter(([k]) => !live(k)).sort());
}

/* สติกเกอร์ในร้าน → ช่องรูปของสินค้า */
const stkCache = new Map();
function stkImg(x) {
  if (x.kind !== "video" && x.kind !== "frames") return Promise.resolve(x.url);
  if (!stkCache.has(x.url)) {
    const job = x.kind === "video" ? stkVideo(x) : new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(stkPng((g, k, w, h) => {
        const fw = x.fw || i.naturalHeight, fh = x.fh || i.naturalHeight, cols = x.cols || +x.n;
        g.drawImage(i, (k % cols) * fw, Math.floor(k / cols) * fh, fw, fh, 0, 0, w, h);
      }, x.fw || i.naturalHeight, x.fh || i.naturalHeight, +x.n, +x.ms));
      i.onerror = no; i.src = x.url;
    });
    job.catch(() => stkCache.delete(x.url));
    stkCache.set(x.url, job);
  }
  return stkCache.get(x.url);
}
/* แถบเฟรมเรียงแนวนอน → ไฟล์ PNG ขยับ (APNG) ใช้ในช่องรูปได้ */
function stkPng(draw, fw, fh, total, ms) {
  const k = Math.min(1, 200 / Math.max(fw, fh)), n = Math.min(total, 20);
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = Math.round(fw * k); c.height = Math.round(fh * k);
  const frames = [];
  for (let i = 0; i < n; i++) {
    g.clearRect(0, 0, c.width, c.height);
    draw(g, Math.floor(i * total / n), c.width, c.height);
    frames.push(c.toDataURL("image/png"));
  }
  return apng(frames, ms * total / n);
}
function apng(frames, ms) {
  const u32 = v => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255], u16 = v => [v >> 8 & 255, v & 255];
  const crc = a => { let c = -1; for (const b of a) { c ^= b; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (0xedb88320 & -(c & 1)); } return (c ^ -1) >>> 0; };
  const chunk = (type, data) => { const body = [...type].map(ch => ch.charCodeAt(0)).concat(Array.from(data)); return u32(data.length).concat(body, u32(crc(body))); };
  const parse = url => {
    const d = Uint8Array.from(atob(url.split(",")[1]), ch => ch.charCodeAt(0)), list = [];
    for (let p = 8; p < d.length;) {
      const len = ((d[p] << 24) | (d[p + 1] << 16) | (d[p + 2] << 8) | d[p + 3]) >>> 0;
      list.push([String.fromCharCode(...d.subarray(p + 4, p + 8)), d.subarray(p + 8, p + 8 + len)]);
      p += len + 12;
    }
    return list;
  };
  const all = frames.map(parse), head = all[0].find(x => x[0] === "IHDR")[1];
  const parts = [[137, 80, 78, 71, 13, 10, 26, 10], chunk("IHDR", head), chunk("acTL", u32(frames.length).concat(u32(0)))];
  let seq = 0;
  all.forEach((list, i) => {
    parts.push(chunk("fcTL", [].concat(u32(seq++), Array.from(head.subarray(0, 8)), u32(0), u32(0), u16(Math.round(ms)), u16(1000), [0, 0])));
    list.filter(x => x[0] === "IDAT").forEach(x => parts.push(i ? chunk("fdAT", u32(seq++).concat(Array.from(x[1]))) : chunk("IDAT", x[1])));
  });
  parts.push(chunk("IEND", []));
  let bin = "";
  parts.forEach(p => p.forEach(v => { bin += String.fromCharCode(v); }));
  return "data:image/png;base64," + btoa(bin);
}
async function stkVideo(x) {
  const a = await videoGrab(x.url, 200, x.key);
  return stkPng((g, i, w, h) => g.drawImage(a.frames[i], 0, 0, w, h), a.w, a.h, a.frames.length, a.dur * 1000 / a.frames.length);
}

let stkArmed = "";
function stkArm(url) {
  stkArmed = url;
  $("#cce iframe.main")?.contentWindow.postMessage({ arm: url }, "*");
  document.querySelectorAll("#cce .stray img").forEach(i => i.classList.toggle("on", i.src === url));
}
async function stkTray() {
  stkArmed = "";
  if (ed.p.imgMode === "link" || !(ed.code.match(RX) || []).some(t => /IMG/i.test(t))) return;
  const list = await window.stkAll(), box = $("#cce .stray"), frame = $("#cce iframe.main");
  if (!list.length || !box || box.childElementCount) return;
  box.hidden = false;
  box.innerHTML = '<div class="mu">ลากสติกเกอร์ไปวางบนกรอบรูป หรือแตะสติกเกอร์แล้วแตะกรอบรูป</div><div class="srow"></div>';
  frame.addEventListener("load", () => stkArmed && stkArm(stkArmed));
  list.forEach(x => {
    const img = new Image();
    stkImg(x).then(u => { img.src = u; }).catch(() => img.remove()); img.alt = "สติกเกอร์"; img.draggable = false;
    let start, ghost;
    const end = () => { ghost?.remove(); ghost = start = null; };
    img.onpointerdown = e => { start = [e.clientX, e.clientY]; img.setPointerCapture(e.pointerId); };
    img.onpointermove = e => {
      if (!start) return;
      if (!ghost) {
        if (Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 8) return;
        ghost = img.cloneNode(); ghost.className = "sghost"; document.body.appendChild(ghost);
      }
      ghost.style.left = e.clientX + "px"; ghost.style.top = e.clientY + "px";
    };
    img.onpointerup = e => {
      if (!start) return;
      if (!ghost) stkArm(stkArmed === img.src ? "" : img.src);
      else {
        const r = frame.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
        if (px >= 0 && py >= 0 && px <= r.width && py <= r.height) frame.contentWindow.postMessage({ drop: 1, x: px, y: py, st: img.src }, "*");
      }
      end();
    };
    img.onpointercancel = end;
    box.lastChild.appendChild(img);
  });
}
/* ช่องอัปโหลดแบบฟอร์ม: แตะสติกเกอร์เพื่อใส่ */
window.stkRow = async (el, mode, slot) => {
  const row = el.querySelector(".srow");
  if (!el.open || row.childElementCount) return;
  const list = await window.stkAll();
  if (row.childElementCount) return;
  if (!list.length) return void (row.textContent = "ยังไม่มีสติกเกอร์ในร้าน");
  list.forEach(x => {
    const img = new Image();
    stkImg(x).then(u => { img.src = u; }).catch(() => img.remove()); img.alt = "สติกเกอร์";
    img.onclick = () => {
      if (mode === "cc") ed.v[slot] = img.src;
      else {
        window.rtPickAsset(slot, img.src);
        const u = $("#rt_imgu_" + slot); if (u) u.value = "";
      }
      say("ใส่สติกเกอร์แล้ว", 1);
    };
    row.appendChild(img);
  });
};
window.ccMore = () => {
  const seen = new Map();
  ed.code.replace(RX, (m, k, n) => { if (allowed(k)) seen.set(key(k, n), [k.toUpperCase(), n || 1]); return m; });
  const rows = [...seen].map(([k, [K, n]]) => {
    const mm = metaOf(K, n); const label = `<label class="mu">${esc(mm.label || NAME[K] + " " + n)}</label>${mm.note ? `<div class="fld-note">${esc(mm.note)}</div>` : ""}`;
    if (K === "IMG" && ed.p.imgMode !== "link") return label + `<input type="file" accept="image/*" onchange="ccFile('${k}',this)"><details ontoggle="stkRow(this,'cc','${k}')"><summary class="mu">ใช้สติกเกอร์ในร้าน</summary><div class="srow"></div></details>`;
    return label + `<input ${K === "COLOR" ? 'type="color"' : ""} value="${esc(ed.v[k] || (K === "COLOR" ? "#0f766e" : ""))}" oninput="ccSet('${k}',this.value)">`;
  }).join("");
  modal(`${rows || '<div class="mu">ไม่มีช่องให้แต่ง</div>'}<button class="b f" onclick="ccClose()">ตกลง</button>`);
};

addEventListener("message", async e => {
  const f = $("#cce iframe.main"), d = e.data;
  if (!ed || !f || e.source !== f.contentWindow || !d || !d.cc) return;
  if (d.miss) return say("ลากไปวางตรงกรอบรูปนะ");
  if (d.st) {
    try { d.put = await stkImg(d.st); } catch (x) { return say("สติกเกอร์ตัวนี้แปลงไม่สำเร็จ"); }
    f.contentWindow.postMessage({ stkDone: 1 }, "*");
  }
  if (d.put) {
    ed.v[d.k] = d.put; stkArm("");
    f.contentWindow.postMessage({ k: d.k, url: d.put }, "*");
    return say("ใส่สติกเกอร์แล้ว", 1);
  }
  if (d.link) return ccLink(d.k);
  if (d.file) {
    try {
      ed.v[d.k] = await pic(d.file, 600, ed.rm);
      f.contentWindow.postMessage({ k: d.k, url: ed.v[d.k] }, "*");
    } catch (x) { say(ERR(x)); }
  } else { ed.v[d.k] = d.v; save(); }
});

const oldSync = window.rtSync;
window.rtSync = () => {
  if (!ed) return oldSync();
  const f = $("#cce iframe.main");
  if (f) f.srcdoc = injectAnim(build(false, true));
};

// เปลี่ยนปุ่ม "ซื้อ" เป็น "เริ่มทำ" สำหรับสินค้าที่แต่งเว็บได้
const oldPage = productDetailPageUI;
window.productDetailPageUI = id => {
  const html = oldPage(id), p = products.find(x => x.id === id);
  if (!p) return html;
  if (isAdm()) return html;
  return html.replace(/<button class="b s" onclick="addToCart\([\s\S]*?ซื้อเลย<\/button>/, `<button class="b" onclick="ccStart('${esc(id)}')">ลองทำเลย</button>`);
};
})();

/* ===== รอบสอง: ล็อกอิน Google เครดิต จ่ายเงิน ===== */
(() => {
const css = document.createElement("style");
css.textContent = `body.cust .cart-btn,body.cust header .bal,body.cust .hdr-right .b,body.cust [onclick^="addToCart"],body.cust #bb,body.cust #bn button[onclick="goT('top')"],body.cust #bn button[onclick="goT('his')"],body.cust #bn button[onclick="goT('acct')"]{display:none!important}`;
document.head.appendChild(css);

const oldRender = render;
window.render = () => {
  document.body.classList.toggle("cust", !isAdm());
  if (!isAdm() && ["top", "acct"].includes(tab)) tab = "shop";
  oldRender();
};
const oldNav = NAV;
window.NAV = () => isAdm() ? oldNav() : [["ร้านค้า", [["shop", "สินค้า", "shop"], ["his", "ประวัติการซื้อ", "doc"], ["info", "ข้อมูลร้าน / ติดต่อ", "info"]], "shop"]];

// อนิเมชั่น: ทุกสินค้าได้ครบ ยกเว้นอันที่แอดมินติ๊กปิด
window.allowedAnims = p => p ? anims.filter(a => !(Array.isArray(p.animOff) && p.animOff.includes(a.id))) : [];

// แอดมิน: ตั้งค่ารูป (อัปโหลด/ลิงก์) และปิดอนิเมชั่นบางอัน
const oldPF = window.prodForm;
window.prodForm = async id => {
  await oldPF(id);
  const p = products.find(x => x.id == id) || {};
  const old = $("#ean_all")?.closest(".tpl-meta-box"); if (old) old.style.display = "none";
  const btn = [...document.querySelectorAll(".md button.b.f")].pop(); if (!btn) return;
  btn.insertAdjacentHTML("beforebegin", `<div class="tpl-meta-box"><div class="fld-heading">รูปของลูกค้า</div>
    <select id="x_mode"><option value="upload" ${p.imgMode !== "link" ? "selected" : ""}>อัปโหลดรูปได้เลย</option><option value="link" ${p.imgMode === "link" ? "selected" : ""}>ให้วางลิงก์รูป (ไม่มีอัปโหลด)</option></select>
    <input id="x_host" placeholder="เว็บฝากรูป เช่น https://imgbb.com" value="${esc(p.hostUrl || "")}">
    <textarea id="x_note" placeholder="คำแนะนำ เช่น ลิงก์ต้องลงท้าย .jpg หรือ .png">${esc(p.hostNote || "")}</textarea>
    <div class="fld-heading" style="margin-top:8px">ปิดอนิเมชั่นเหล่านี้ (ไม่ติ๊ก = ใช้ได้ทุกอัน)</div>
    <div class="chk-list">${anims.map(a => `<label class="cl">${esc(a.name)}<input type="checkbox" class="aoff" value="${esc(a.id)}" ${(p.animOff || []).includes(a.id) ? "checked" : ""}></label>`).join("") || '<div class="mu">ยังไม่มีอนิเมชั่น</div>'}</div></div>`);
};
const oldSP = window.saveProd;
window.saveProd = async id => {
  const ex = { imgMode: $("#x_mode")?.value || "upload", hostUrl: ($("#x_host")?.value || "").trim(), hostNote: ($("#x_note")?.value || "").trim(), animOff: [...document.querySelectorAll(".aoff:checked")].map(e => e.value) };
  await oldSP(id);
  if ($("#x_mode")) return; // บันทึกไม่ผ่าน ฟอร์มยังเปิดอยู่
  const pid = id || (products[0] && products[0].id);
  if (!pid) return;
  try { await D("products/" + pid).update(ex); const p = products.find(x => x.id === pid); if (p) Object.assign(p, ex); } catch (e) { say(ERR(e)); }
};

// แอดมิน: แจกเครดิต (1 เครดิต = 1 เว็บ) เก็บที่เซิร์ฟเวอร์
PG.a_gift = ["แจกเครดิต", () => `<div class="c"><h3>แจกเครดิต (1 เครดิต = 1 เว็บ)</h3><input id="gc_e" type="email" placeholder="Gmail ของลูกค้า"><input id="gc_n" type="number" value="1"><div class="mu">ใส่เลขติดลบเพื่อดึงกลับ</div><button class="b f" onclick="gcGive()">ยืนยัน</button></div>`];
window.gcGive = async () => {
  let key = sessionStorage.getItem("adminKey") || prompt("รหัส ADMIN_KEY ของ Cloudflare");
  if (!key) return;
  const body = new FormData(); body.append("key", key); body.append("email", $("#gc_e").value); body.append("amount", $("#gc_n").value);
  try {
    const out = await (await fetch(SLIP_API + "/admin/credit", { method: "POST", body })).json();
    if (out.ok) sessionStorage.setItem("adminKey", key); else sessionStorage.removeItem("adminKey");
    say(out.message, out.ok);
  } catch (e) { say(ERR(e)); }
};

let user = null, order = null, paying = false;
window.ccDone = async () => { if (!await addLoad()) return; order = ccData(); user = loginAuth().currentUser; user ? payStep() : modal(`<h3 style="margin:0">ขั้น 3/3 · เข้าสู่ระบบ</h3><div class="mu">เข้าสู่ระบบก่อนจ่ายเงิน งานที่แต่งไว้ไม่หาย</div><button class="b f" onclick="ccGoogle()">เข้าสู่ระบบด้วย Google</button><button class="b s f" onclick="closeM()">← กลับไปแก้ไข</button>`);};
window.ccGoogle = async () => {
  const prov = new firebase.auth.GoogleAuthProvider().setCustomParameters({ prompt: "select_account" });
  freeStorage();
  try {
    // ใช้ popup ทุกเครื่อง และต้องเรียกทันทีหลังกดปุ่ม
    user = (await loginAuth().signInWithPopup(prov)).user;
    payStep();
  } catch (e) {
    say("[" + loginAuth().app.options.projectId + "] " + (e.code === "auth/unauthorized-domain" ? "ต้องเพิ่มโดเมนเว็บใน Firebase > Authentication > Authorized domains" : e.code === "auth/operation-not-allowed" ? "ยังไม่ได้เปิดล็อกอิน Google ใน Firebase" : e.code === "auth/popup-blocked" ? "เบราว์เซอร์บล็อกหน้าต่างล็อกอิน กรุณาอนุญาตป๊อปอัปแล้วกดใหม่" : ERR(e)));
  }
};
// กลับจาก Google แล้วต้องจ่ายต่อ
if (OK) loginAuth().getRedirectResult().then(res => {
  if (res && res.user && sessionStorage.getItem("cc_pending_pay")) {
    sessionStorage.removeItem("cc_pending_pay");
    user = res.user;
    if (typeof order !== "undefined" && order) payStep();
  }
}).catch(() => {});
async function payStep() {
  const p = products.find(x => x.id === order.pid);
  let credits = 0;
  try {
    const body = new FormData(); body.append("idToken", await user.getIdToken());
    credits = (await (await fetch(SLIP_API + "/me", { method: "POST", body })).json()).credits || 0;
  } catch (e) {}
  const bill = `<div class="c bill"><b>บิลรายการ</b>${[p, ...order.addons.map(id => products.find(x => x.id === id))].map((x, i) => `<div><span>${i ? "สินค้าเสริม: " : ""}${esc(x.name)}</span><span>${pp(x)} บาท</span></div>`).join("")}<div><b>รวมทั้งหมด</b><b>${order.total} บาท</b></div></div>`;
  if (order.addons.length && !ADDON_SERVER_READY) return modal(`${bill}<div class="mu">ยังไม่เปิดให้ชำระเงินแบบมีสินค้าเสริม กรุณาอย่าโอนเงิน</div><button class="b s f" onclick="closeM()">← กลับไปแก้ไข</button>`);
  modal(`<button class="b s f" onclick="closeM()">← กลับไปแก้ไข</button><h3 style="margin:0">ขั้น 3/3 · จ่ายเงิน ${order.total} บาท</h3>${bill}<div class="mu">${esc(user.email)}</div>${credits >= 1 + order.addons.length ? `<button class="b f" onclick="ccPay('credit')">ใช้ ${1 + order.addons.length} เครดิต (มี ${credits})</button><div class="mu" style="text-align:center;margin:8px 0">หรือสแกนจ่าย</div>` : ""}${ppPayload(site.ppid, order.total) ? `<div id="ppqr" style="width:236px;margin:8px auto;padding:8px;background:#fff"></div><div style="text-align:center">ยอดโอน ${pp(p)} บาท</div>` : site.qr ? `<img src="${esc(site.qr)}" style="display:block;max-width:220px;margin:8px auto">` : ""}<div class="mu" style="white-space:pre-wrap">${esc([site.bankNo && `${site.bankName || ""} ${site.bankNo}`, site.bankOwner && `ชื่อบัญชี ${site.bankOwner}`, site.pay].filter(Boolean).join("\n"))}</div><label class="mu">แนบสลิป</label><input id="slip" type="file" accept="image/*"><button class="b f" id="paybtn" onclick="ccPay('slip')">ส่งสลิป</button>`);
  drawPP(order.total);
}
window.ccPay = async mode => {
  const file = $("#slip")?.files[0];
  if (mode === "slip" && !file) return say("แนบสลิป");
  if (paying) return;
  paying = true;
  const btns = [...document.querySelectorAll(".md button.b.f")]; btns.forEach(b => b.disabled = true);
  try {
    const body = new FormData();
    body.append("idToken", await user.getIdToken());
    body.append("pid", order.pid); body.append("addons", JSON.stringify(order.addons)); body.append("html", order.html); body.append("pay", mode);
    if (file) body.append("slip", file);
    const out = await (await fetch(SLIP_API + "/order", { method: "POST", body })).json();
    if (!out.ok) { say(out.message); btns.forEach(b => b.disabled = false); return; }
    LS.set("lastsite", out.url);
    orderSave(user.uid, [{ pid: order.pid, addons: order.addons, total: order.total, url: out.url, pay: mode, at: Date.now() }]);
    modal(`<h3 style="margin:0">เว็บของคุณพร้อมแล้ว</h3><div id="dqr"></div><input readonly value="${esc(out.url)}" onclick="this.select()"><button class="b f" onclick="copyText('${esc(out.url)}','คัดลอกลิงก์แล้ว')">คัดลอกลิงก์</button><a class="b s f" href="${esc(out.url)}" target="_blank" rel="noopener">เปิดดูเว็บ</a>`);
    decoQR(out.url);
  } catch (e) { say("เชื่อมต่อไม่สำเร็จ ถ้าโอนแล้วให้ติดต่อร้าน"); btns.forEach(b => b.disabled = false); }
  finally { paying = false; }
};
})();

/* ===== รอบสาม: สมาชิก รายงาน แก้ช่องเทมเพลต อนิเมชั่นหน้าร้าน ความลื่น ===== */
(() => {
// ---- โหลดเร็วขึ้นสำหรับลูกค้า ----
const oldLoad = window.load;
window.load = async () => {
  if (isAdm()) return oldLoad();
  const g = async q => (await withTimeout(q.get(), 10000).catch(() => ({ docs: [] }))).docs.map(x => ({ id: x.id, ...x.data() }));
  const st = await withTimeout(D("settings/site").get(), 10000).catch(() => ({ exists: false }));
  site = st.exists ? st.data() : {};
  theme();
  [products, anims] = await Promise.all([g(C("products")), g(C("anims"))]);
  g(C("reviews")).then(r => { reviews = r; }); g(C("assets")).then(a => { assets = a; });
};
window.liveWallet = () => {};

// ---- ยศของลูกค้าที่ล็อกอิน Google ----
let gb = null;
loginAuth().onAuthStateChanged(async u => {
  gb = null; if (!u) return;
  try { const b = new FormData(); b.append("idToken", await u.getIdToken()); const r = await (await fetch(SLIP_API + "/me", { method: "POST", body: b })).json(); if (r.ok) gb = r; } catch (e) {}
});
window.canUseAnim = a => {
  if (!a || !a.reqRole || a.reqRole === "all") return true;
  if (isAdm()) return true;
  const b = (gb && gb.badge) || "";
  if (a.reqRole === "admin") return false;
  if (a.reqRole === "crown") return b === "crown";
  if (a.reqRole === "vip") return b === "vip" || b === "crown";
  if (a.reqRole === "tick") return ["tick", "vip", "crown"].includes(b);
  if (a.reqRole === "custom") { const l = (a.reqLabel || "").trim(); return !l || (b === "custom" && ((gb && gb.label) || "").trim() === l); }
  return true;
};

// ---- เรียกระบบแอดมินบน Worker ----
const askKey = () => sessionStorage.getItem("adminKey") || (() => { const k = prompt("รหัส ADMIN_KEY ของ Cloudflare"); if (k) sessionStorage.setItem("adminKey", k); return k; })();
const call = async (path, obj = {}) => {
  const k = askKey(); if (!k) throw Error("ยกเลิก");
  const b = new FormData(); b.append("key", k); for (const x in obj) b.append(x, obj[x]);
  const r = await (await fetch(SLIP_API + path, { method: "POST", body: b })).json();
  if (!r.ok) { if (/รหัสแอดมิน/.test(r.message)) sessionStorage.removeItem("adminKey"); throw Error(r.message); }
  return r;
};
const BADGE = { "": "สมาชิกทั่วไป", tick: "✓ ตรวจแล้ว", vip: "VIP", crown: "👑 เจ้าของ", custom: "กำหนดเอง" };
const pname = id => (products.find(p => p.id === id) || {}).name || "สินค้า";
const day = t => new Date(t).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "2-digit" });
const hm = t => new Date(t).toLocaleTimeString("th-TH", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit" });

// ---- สมาชิก ----
const box = html => { const el = $("#adm_box"); if (el) el.innerHTML = html; };
async function loadMembers() {
  try {
    const { users } = await call("/admin/users");
    users.sort((a, b) => (b.last || 0) - (a.last || 0));
    box(`<h3>สมาชิก (${users.length})</h3>` + (users.map(u => `<div class="rw" style="cursor:pointer" data-e="${esc(u.email)}" onclick="memOpen(this.dataset.e)"><span style="display:flex;gap:10px;align-items:center">${u.photo ? `<img class="ca" style="width:36px;height:36px" src="${esc(u.photo)}">` : `<div class="ca" style="width:36px;height:36px">${esc((u.email[0] || "?").toUpperCase())}</div>`}<span><b>${esc(u.name || u.email)}</b><div class="mu">${esc(u.email)}</div></span></span><span style="text-align:right"><span class="chip">${esc(u.badge === "custom" ? (u.label || "กำหนดเอง") : BADGE[u.badge || ""])}</span><div class="mu">${u.last ? fd(u.last) : "-"}</div></span></div>`).join("") || '<span class="mu">ยังไม่มีสมาชิก</span>'));
  } catch (e) { box(`<div class="er">${esc(e.message)}</div><button class="b sm" onclick="render()">ลองใหม่</button>`); }
}
const helperRef = async email => D("helpers/" + await sha(email.toLowerCase(), "helper"));
window.helperRef = helperRef;
const HELPER_PERMS = [["deco", "ทำสติกเกอร์/พื้นหลัง"], ["prod", "จัดการสินค้า"], ["code", "วางโค้ด/ลงขาย"], ["theme", "ปรับหน้าตาร้าน"]];
const helperBox = email => `<div class="fld-heading">ให้เป็นแอดมินช่วยงาน (ไม่ติ๊ก = สมาชิกธรรมดา)</div>${HELPER_PERMS.map(([k, v]) => `<label class="cl">${v}<input type="checkbox" class="hp" value="${k}" disabled></label>`).join("")}<button class="b sm f" id="hp_save" disabled data-e="${esc(email)}" onclick="helperSave(this.dataset.e)">บันทึกสิทธิ์แอดมิน</button>`;
async function helperLoad(email) {
  if (!$("#hp_save")) return;
  try {
    const s = await (await helperRef(email)).get(), perms = (s.exists && s.data().perms) || [];
    document.querySelectorAll(".hp").forEach(c => { c.checked = perms.includes(c.value); c.disabled = false; });
    $("#hp_save").disabled = false;
  } catch (e) { say("โหลดสิทธิ์ไม่สำเร็จ ตรวจกฎ Firestore ของ helpers"); }
}
window.helperSave = async email => {
  if (!isMainAdm()) return;
  const perms = [...document.querySelectorAll(".hp:checked")].map(c => c.value);
  try {
    const ref = await helperRef(email);
    await (perms.length ? ref.set({ perms, at: Date.now() }) : ref.delete());
    say(perms.length ? "บันทึกแล้ว ให้เขารีเฟรชหน้าเว็บ" : "ยกเลิกสิทธิ์แอดมินแล้ว", 1);
  } catch (e) { say("บันทึกสิทธิ์ไม่สำเร็จ ตรวจกฎ Firestore ของ helpers"); }
};
window.memOpen = async email => {
  try {
    const r = await call("/admin/user", { email });
    const m = r.meta || {};
    modal(`<div style="text-align:center">${m.photo ? `<img class="av" src="${esc(m.photo)}">` : ""}<b>${esc(m.name || "-")}</b><div class="mu">${esc(email)}</div><div class="mu">เข้าล่าสุด ${m.last ? fd(m.last) : "-"}</div></div>
      <div class="tpl-meta-box"><div class="fld-heading">ยศ</div><select id="mb_b">${Object.entries(BADGE).map(([k, v]) => `<option value="${k}" ${(m.badge || "") === k ? "selected" : ""}>${v}</option>`).join("")}</select><input id="mb_l" placeholder="ชื่อยศกำหนดเอง" value="${esc(m.label || "")}"><button class="b sm f" data-e="${esc(email)}" onclick="memBadge(this.dataset.e)">บันทึกยศ</button>${isMainAdm() ? helperBox(email) : ""}</div>
      <div class="tpl-meta-box"><div class="fld-heading">เครดิต: ${r.credits}</div><input id="mc_n" type="number" value="1"><button class="b sm f" data-e="${esc(email)}" onclick="memCredit(this.dataset.e)">เพิ่ม / ลดเครดิต</button></div>
      <div class="fld-heading">เว็บที่ซื้อ (${r.orders.length})</div>${r.orders.map(o => `<div class="rw"><span>${esc(pname(o.pid))}<div class="mu">${fd(o.at)} · ${o.pay === "credit" ? "เครดิต" : "โอน"}</div></span><a class="b s sm" href="${esc(SLIP_API + "/s/" + o.id)}" target="_blank" rel="noopener">เปิด</a></div>`).join("") || '<div class="mu">ยังไม่มี</div>'}
      <button class="b d f" data-e="${esc(email)}" onclick="memDel(this.dataset.e)">ลบสมาชิกนี้</button><button class="b s f" onclick="closeM()">ปิด</button>`);
    helperLoad(email);
} catch (e) { say(e.message); }
};
window.memBadge = async e => { try { await call("/admin/setbadge", { email: e, badge: $("#mb_b").value, label: $("#mb_l").value }); say("บันทึกยศแล้ว", 1); loadMembers(); } catch (x) { say(x.message); } };
window.memCredit = async e => { try { const r = await call("/admin/credit", { email: e, amount: $("#mc_n").value }); say(r.message, 1); memOpen(e); } catch (x) { say(x.message); } };
window.memDel = async e => { if (!confirm("ลบสมาชิก " + e + " ?")) return; try { await call("/admin/deluser", { email: e }); closeM(); say("ลบแล้ว", 1); loadMembers(); } catch (x) { say(x.message); } };

// ---- รายละเอียดสลิป / ยอดโอนรายวัน ----
async function loadReport() {
  try {
    const { items } = await call("/admin/report");
    items.sort((a, b) => b.at - a.at);
    const by = {}; items.forEach(i => (by[day(i.at)] = by[day(i.at)] || []).push(i));
    const sum = a => a.reduce((s, i) => s + (+i.price || 0), 0);
    const today = by[day(Date.now())] || [], week = items.filter(i => Date.now() - i.at < 7 * 864e5);
    const card = (n, v) => `<div class="c" style="margin:0"><div class="mu">${n}</div><h3 style="font-size:22px;margin:0">${v}</h3></div>`;
    box(`<div class="g" style="grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px">${card("วันนี้", sum(today) + " ฿")}${card("7 วัน", sum(week) + " ฿")}${card("ทั้งหมด", sum(items) + " ฿")}</div><div class="mu" style="margin-bottom:8px">นับเฉพาะยอดที่โอนผ่าน QR ของร้านและสลิปผ่านการตรวจ (ไม่รวมจ่ายด้วยเครดิต)</div>` +
      Object.entries(by).map(([d, a], i) => `<details ${i === 0 ? "open" : ""} style="margin-bottom:8px"><summary><b>${d}</b> · ${a.length} รายการ · ${sum(a)} ฿</summary>${a.map(x => `<div class="rw"><span>${esc(pname(x.pid))}<div class="mu">${esc(x.email)} · ${hm(x.at)}</div></span><b>${x.price} ฿</b></div>`).join("")}</details>`).join("") || '<span class="mu">ยังไม่มียอดโอน</span>');
  } catch (e) { box(`<div class="er">${esc(e.message)}</div><button class="b sm" onclick="render()">ลองใหม่</button>`); }
}

// ---- อนิเมชั่นหน้าร้านหลัก ----
PG.a_mainanim = ["อนิเมชั่นหน้าร้านหลัก", () => `<div class="c"><h3>เลือกอนิเมชั่นตอนเข้าร้าน</h3><div class="mu">แสดงครั้งเดียวต่อการเข้าเว็บ</div>${[{ id: "", name: "ไม่ใช้" }, ...anims].map(a => `<label class="cl">${esc(a.name)}<input type="radio" name="ma" value="${esc(a.id)}" ${(site.mainAnim || "") === a.id ? "checked" : ""} onchange="setMainAnim(this.value)" style="width:18px;height:18px"></label>`).join("")}<button class="b s f" onclick="previewMainAnim()">ดูตัวอย่าง</button></div>`];
window.setMainAnim = async id => { try { site.mainAnim = id; await D("settings/site").set({ mainAnim: id }, { merge: true }); say("บันทึกแล้ว", 1); } catch (e) { say(ERR(e)); } };
const playMain = a => {
  const sp = a.spec || {}, ms = a.kind === "builder" ? ((+sp.duration || 2.8) / (+sp.speed || 1) + .8) * 1000 : 5000;
  const o = document.createElement("div"); o.style.cssText = "position:fixed;inset:0;z-index:300";
  o.innerHTML = `<iframe sandbox="allow-scripts" style="width:100%;height:100%;border:0;background:transparent" srcdoc="${esc('<!DOCTYPE html><html><body style="margin:0;height:100vh">' + fillAnim(a, {}, false) + "</body></html>")}"></iframe>`;
  o.onclick = () => o.remove(); document.body.appendChild(o); setTimeout(() => o.remove(), ms);
};
window.previewMainAnim = () => { const a = anims.find(x => x.id === site.mainAnim); a ? playMain(a) : say("ยังไม่ได้เลือกอนิเมชั่น"); };

// ---- ช่อง {{ }} ของสินค้า แก้ง่าย ----
const detect = code => {
  const s = new Map(), rx = /\{\{\s*(TITLE|TEXT|IMG|VIDEO|MUSIC|LINK|COLOR)(?:_(\d+))?\s*\}\}/gi; let m;
  while ((m = rx.exec(code || ""))) { const K = m[1].toUpperCase(), n = m[2] ? +m[2] : 1; s.set(K + "_" + n, [K, n]); }
  const order = ["TITLE", "TEXT", "IMG", "VIDEO", "MUSIC", "LINK", "COLOR"];
  return [...s.values()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]) || a[1] - b[1]);
};
const MK = { TEXT: "texts", IMG: "imgs", VIDEO: "videos", MUSIC: "musics", LINK: "links" };
const TH = { TITLE: "หัวข้อ", TEXT: "ข้อความ", IMG: "รูป", VIDEO: "วิดีโอ", MUSIC: "เพลง", LINK: "ลิงก์", COLOR: "สีธีม" };
function fieldsHtml(code, tf) {
  tf = tf || {}; const m = tf.meta || {}, ks = detect(code);
  if (!ks.length) return '<div class="mu">ไม่พบช่อง {{ }} ในโค้ด</div>';
  const kinds = [...new Set(ks.map(k => k[0]))];
  return kinds.map(K => `<label class="cl"><b>${TH[K]} ({{${K}}})</b><span>ให้ลูกค้าแก้ <input type="checkbox" id="x_en_${K}" ${tf[K.toLowerCase()] !== false ? "checked" : ""}></span></label>` + ks.filter(k => k[0] === K && K !== "COLOR").map(([, n]) => {
    const o = K === "TITLE" ? { label: m.titleLabel, note: m.titleNote, example: m.titleExample } : ((m[MK[K]] || [])[n - 1] || {});
    return `<div class="mu" style="margin-top:6px">${TH[K]} ${n}</div><input id="m_l_${K}_${n}" placeholder="ชื่อช่อง" value="${esc(o.label || "")}"><input id="m_n_${K}_${n}" placeholder="คำแนะนำลูกค้า" value="${esc(o.note || "")}"><input id="m_e_${K}_${n}" placeholder="ตัวอย่าง" value="${esc(o.example || "")}">`;
  }).join("")).join("");
}
window.xRefresh = () => { const el = $("#x_fields"); if (el) el.innerHTML = fieldsHtml($("#etpl_code").value, {}); };
function readFields() {
  const ks = detect($("#etpl_code").value), cnt = {}, meta = { titleLabel: "", titleNote: "", titleExample: "", texts: [], imgs: [], videos: [], musics: [], links: [] };
  ks.forEach(([K, n]) => {
    const g = f => ($(`#m_${f}_${K}_${n}`)?.value || "").trim(), o = { label: g("l"), note: g("n"), example: g("e") };
    if (K === "TITLE") { meta.titleLabel = o.label; meta.titleNote = o.note; meta.titleExample = o.example; }
    else if (MK[K]) meta[MK[K]][n - 1] = o;
    cnt[K] = Math.max(cnt[K] || 0, n);
  });
  Object.values(MK).forEach(k => { meta[k] = Array.from(meta[k], x => x || { label: "", note: "", example: "" }); });
  const en = K => !!$("#x_en_" + K)?.checked;
  return { title: en("TITLE"), text: en("TEXT"), textCount: cnt.TEXT || 1, img: en("IMG"), imgCount: cnt.IMG || 1, imgRm: true, video: en("VIDEO"), videoCount: cnt.VIDEO || 1, music: en("MUSIC"), musicCount: cnt.MUSIC || 1, color: en("COLOR"), link: en("LINK"), linkCount: cnt.LINK || 1, meta };
}
const pf2 = window.prodForm;
window.prodForm = async id => {
  await pf2(id);
  const p = products.find(x => x.id == id) || {};
  const btn = [...document.querySelectorAll(".md button.b.f")].pop(); if (!btn) return;
  btn.insertAdjacentHTML("beforebegin", `<div class="tpl-meta-box"><div class="r"><div class="fld-heading">ช่องในโค้ด {{ }}</div><button type="button" class="b s sm" onclick="xRefresh()">ตรวจจากโค้ดใหม่</button></div><div class="mu">ตั้งชื่อช่อง คำแนะนำ และตัวอย่างที่ลูกค้าจะเห็น</div><div id="x_fields">${fieldsHtml($("#etpl_code")?.value || "", p.tplFields)}</div></div>`);
};
const sp2 = window.saveProd;
window.saveProd = async id => {
  const tf = $("#etpl_code") && $("#etpl_code").value.trim() ? readFields() : null;
  await sp2(id);
  if ($("#x_mode") || !tf) return;
  const pid = id || (products[0] && products[0].id); if (!pid) return;
  try { await D("products/" + pid).update({ tplFields: tf }); const p = products.find(x => x.id === pid); if (p) p.tplFields = tf; } catch (e) { say(ERR(e)); }
};

// ---- เมนูแอดมิน + ดึงข้อมูลหลังวาด ----
Object.assign(PG, {
  a_members: ["สมาชิก", () => '<div class="c" id="adm_box"><div class="mu">กำลังโหลด...</div></div>'],
  a_report: ["รายละเอียดสลิป / ยอดโอนรายวัน", () => '<div id="adm_box"><div class="mu">กำลังโหลด...</div></div>']
});
const nav3 = window.NAV;
window.NAV = () => {
  const g = nav3(); if (!isAdm()) return g;
  g.splice(g.length - 1, 0, ["สมาชิกและรายงาน", [["a_members", "สมาชิก", "user"], ["a_report", "สลิป / ยอดโอนรายวัน", "chart"], ["a_mainanim", "อนิเมชั่นหน้าร้านหลัก", "wand"]], "user"]);
  return g;
};
const r3 = window.render;
window.render = () => {
  r3();
  if (tab === "a_members") loadMembers();
  if (tab === "a_report") loadReport();
  if (!isAdm() && site.mainAnim && !sessionStorage.getItem("mainAnim") && tab === "shop" && !viewProdId && !activeEditorOrderId) {
    const a = anims.find(x => x.id === site.mainAnim);
    if (a) { sessionStorage.setItem("mainAnim", "1"); playMain(a); }
  }
};
})();

/* ===== พร้อมเพย์ QR ตามยอด ===== */
function ppPayload(id, amount) {
  const n = String(id || "").replace(/\D/g, "");
  if (!(n.length === 10 || n.length === 13) || !(+amount > 0)) return "";
  const f = (t, v) => t + String(v.length).padStart(2, "0") + v;
  const acc = n.length === 10 ? f("01", "0066" + n.slice(1)) : f("02", n);
  const s = f("00", "01") + f("01", "12") + f("29", f("00", "A000000677010111") + acc) +
    f("53", "764") + f("54", (+amount).toFixed(2)) + f("58", "TH") + "6304";
  let c = 0xFFFF;
  for (const ch of s) {
    c ^= ch.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xFFFF;
  }
  return s + c.toString(16).toUpperCase().padStart(4, "0");
}
function drawPP(amount) {
  const el = document.getElementById("ppqr");
  if (!el) return;
  if (!window.QRCode) { el.textContent = "โหลด QR ไม่สำเร็จ กรุณารีเฟรชหน้า"; return; }
  new QRCode(el, { text: ppPayload(site.ppid, amount), width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M });
}

/* ===== ปิดระบบเติมเงินเก่า (ข้อมูลในฐานข้อมูลยังอยู่ครบ) ===== */
(() => {
  delete PG.top; delete PG.a_top; delete PG.a_keys;
  const prev = window.NAV;
  window.NAV = () => prev().map(([g, items, ic]) => [
    g === "เติมเงินและการเงิน" ? "การเงินและเครดิต" : g,
    items.filter(x => !["top", "a_top", "a_keys"].includes(x[0]))
      .map(x => x[0] === "a_pay" ? ["a_pay", "บัญชีรับเงิน / พร้อมเพย์ QR", x[2]] : x),
    ic
  ]);
})();

/* ===== อ่านโค้ดจากลิงก์ตัวอย่างของเว็บเราเอง ===== */
async function codeFromLink(url) {
  try {
    const u = new URL(url), h = u.hash.slice(1);
    const id = u.searchParams.get("p") || (h.startsWith("p=") ? h.slice(2) : "");
    if (id) { const d = await D("shares/" + id).get(); return d.exists ? d.data().html || "" : ""; }
    return h && u.origin === location.origin ? await unpackCode(h) : "";
  } catch (e) { return ""; }
}

/* ===== หน้าตั้งบัญชีรับเงิน ===== */
PG.a_pay = ["บัญชีรับเงิน", () => {
  const row = (id, label, v, mode) => `<label class="mu">${label}</label><input id="${id}" inputmode="${mode || "text"}" value="${esc(v || "")}">`;
  return `<div class="c"><h3>1. พร้อมเพย์ (ทำ QR ใส่ยอดเงินให้เอง)</h3><div class="mu">ผูกพร้อมเพย์กับบัญชีกสิกรในแอป K PLUS ก่อน แล้วกรอกเบอร์หรือเลขบัตรที่ผูกไว้</div>${row("p_pp", "เบอร์มือถือหรือเลขบัตรประชาชน", site.ppid, "numeric")}</div>
  <div class="c"><h3>2. บัญชีธนาคาร (แสดงให้ลูกค้าเห็น)</h3>${row("p_bn", "ธนาคาร", site.bankName || "กสิกรไทย")}${row("p_no", "เลขบัญชี", site.bankNo, "numeric")}${row("p_ow", "ชื่อบัญชี", site.bankOwner)}</div>
  <button class="b f" onclick="savePay()">บันทึก</button>
  ${ppPayload(site.ppid, 1) ? '<div class="c"><h3>ทดสอบ QR ยอด 1 บาท</h3><div id="ppqr" style="width:236px;margin:8px auto;padding:8px;background:#fff"></div><div class="mu">สแกนแล้วเช็กชื่อผู้รับให้ตรง</div></div>' : ""}`;
}];
window.savePay = async () => {
  const v = id => $("#" + id).value.trim();
  const d = { ppid: v("p_pp").replace(/\D/g, ""), bankName: v("p_bn"), bankNo: v("p_no"), bankOwner: v("p_ow") };
  if (d.ppid && !ppPayload(d.ppid, 1)) return say("พร้อมเพย์ต้องเป็นเบอร์ 10 หลัก หรือเลขบัตร 13 หลัก");
  try { await D("settings/site").set(d, { merge: true }); Object.assign(site, d); render(); say("บันทึกแล้ว", 1); } catch (e) { say(ERR(e)); }
};
(() => { const r = window.render; window.render = () => { r(); if (tab === "a_pay") drawPP(1); }; })();

/* ===== ลูกค้า: สมัคร/เข้าสู่ระบบด้วยอีเมล Google อย่างเดียว ===== */
(() => {
  const OWNER_EMAIL = "wwe99849@gmail.com";
  const googleProv = () => new firebase.auth.GoogleAuthProvider().setCustomParameters({ prompt: "select_account" });
  const isMobileUA = () => /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));

  window.authUI = () => modal(
    '<h3 style="margin:0 0 8px">เข้าสู่ระบบด้วยอีเมล</h3>' +
    '<div class="mu">เลือกบัญชี Gmail ของคุณ ครั้งแรกจะสมัครให้อัตโนมัติ</div>' +
    '<button class="b f" onclick="emailLogin()">เข้าสู่ระบบด้วย Google</button>' +
    '<div class="mu" style="margin-top:10px;font-size:12px">บน iPhone ควรเปิดด้วย Safari (ไม่ใช่ในแอปไลน์/เฟส)</div>'
  );

  // ฟังก์ชันเดียว ใช้ทั้งหลัง redirect และ onAuthStateChanged
  async function applyGoogleUser(u, fromRedirect) {
    if (!u) return false;
    const email = (u.email || "").toLowerCase();
    const isOwner = email === OWNER_EMAIL.toLowerCase();
    me = {
      u: u.uid,
      google: true,
      role: isOwner ? "admin" : "user",
      email: u.email || "",
      dn: u.displayName || (isOwner ? "เจ้าของร้าน" : "สมาชิก"),
      av: u.photoURL || "",
      badge: isOwner ? "admin" : "",
      badgeLabel: isOwner ? "เจ้าของ" : ""
    };
    if (isOwner) {
      try {
        const a = await withTimeout(D("admins/admin").get(), 8000);
        if (a.exists) {
          const ad = a.data();
          me.dn = ad.dn || me.dn;
          me.av = ad.av || me.av;
          me.badge = ad.badge || "admin";
          me.badgeLabel = ad.badgeLabel || "เจ้าของ";
          me.frame = ad.frame || "none";
          me.frameColor = ad.frameColor || "";
        }
      } catch (e) {}
      tab = tab && String(tab).startsWith("a_") ? tab : "a_dash";
      try { await load(); } catch (e) {}
      liveWallet();
      LS.set("sess", JSON.stringify(me));
      closeM();
      render();
      say(fromRedirect ? "เข้าสู่ระบบเจ้าของร้านแล้ว" : "เข้าสู่ระบบเจ้าของร้านแล้ว", 1);
      return true;
    }
    // ลูกค้าปกติ
    try {
      const body = new FormData();
      body.append("idToken", await u.getIdToken());
      const r = await (await fetch(SLIP_API + "/me", { method: "POST", body })).json();
      if (r.ok) {
        wal.credits = r.credits;
        me.badge = r.badge;
        me.badgeLabel = r.label;
      }
    } catch (e) {}
    try {
      if (u.email && window.helperRef) {
        const s = await (await window.helperRef(u.email)).get();
        if (s && s.exists && s.data().perms && s.data().perms.length) {
          me.role = "subadmin";
          me.perms = s.data().perms;
          tab = "";
        }
      }
    } catch (e) {
      console.error(e);
    }
    LS.set("sess", JSON.stringify(me));
    closeM();
    try { await load(); } catch (e) {}
    liveWallet();
    render();
    say("เข้าสู่ระบบสำเร็จ", 1);
    return true;
  }

  window.emailLogin = async () => {
    if (location.protocol !== "http:" && location.protocol !== "https:") {
      return say("ต้องเปิดเว็บผ่าน https:// เท่านั้น");
    }
    freeStorage();
    try {
      // ห้ามมี await ก่อนบรรทัดนี้ ไม่งั้น Safari จะบล็อก popup
      const cred = await loginAuth().signInWithPopup(googleProv());
      if (cred && cred.user) await applyGoogleUser(cred.user, false);
    } catch (e) {
      console.error("emailLogin", e);
      const c = e && e.code;
      if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request") return;
      if (c === "auth/popup-blocked") return say("เบราว์เซอร์บล็อกป๊อปอัป — อนุญาตป๊อปอัปแล้วกดใหม่");
      if (c === "auth/unauthorized-domain") return say("ต้องเพิ่มโดเมน " + location.host + " ใน Firebase โปรเจกต์ chincode-login → Authentication → Authorized domains");
      say(ERR(e) + (c ? " (" + c + ")" : "") + (canStore() ? " [storage ปกติ]" : " [storage เขียนไม่ได้]"));
    }
  };

  // ล้าง session ลูกค้าแบบ username เก่า
  if (me && !isAdm() && !isDecoHelper() && !me.google) {
    me = null;
    LS.set("sess", "null");
  }

  if (OK) {
    // 1) รับผล redirect ก่อน (สำคัญบน iPhone)
    loginAuth().getRedirectResult()
      .then(async res => {
        if (res && res.user) {
          await applyGoogleUser(res.user, true);
        }
      })
      .catch(e => console.warn("getRedirectResult", e && e.code, e && e.message));

    // 2) ติดตามสถานะตลอด
    let authReady = false;
    loginAuth().onAuthStateChanged(async u => {
      // กันยิงซ้ำตอนเพิ่ง apply จาก redirect
      if (!u) {
        // ถ้าเคยล็อกอิน google แล้วหลุด — ไม่ล้างทันทีตอนโหลดหน้า
        if (authReady && me && me.google) {
          // session หลุดจริง
        }
        authReady = true;
        return;
      }
      authReady = true;
      // ถ้า me ตั้งเป็น admin จาก google อยู่แล้ว และ uid ตรง ข้าม
      if (me && me.google && me.u === u.uid && me.role === "admin") {
        return;
      }
      // ถ้าเป็น admin แบบ username เก่า (ไม่มี google) อย่าทับ
      if (me && isAdm() && !me.google) return;
      await applyGoogleUser(u, false);
    });

    // 3) เช็ก currentUser หลังโหลดสักพัก (กัน iOS ช้า)
    setTimeout(async () => {
      try {
        const u = loginAuth().currentUser;
        if (u && (!me || !me.google || me.u !== u.uid)) {
          await applyGoogleUser(u, false);
        }
      } catch (e) {}
    }, 1500);
  }

  const out = window.logout;
  window.logout = () => {
    if (OK) loginAuth().signOut().catch(() => {});
    me = null;
    LS.set("sess", "null");
    if (typeof out === "function") out();
    else { tab = "shop"; render(); }
  };

  const open = window.menuOpen;
  window.menuOpen = () => {
    open();
    if (isAdm()) return;
    const dsc = document.querySelector("#mo .dsc");
    if (!dsc) return;
    // ไม่ซ้ำปุ่ม
    if (dsc.querySelector("[data-auth-btn]")) return;
    if (me) {
      dsc.insertAdjacentHTML("beforeend",
        '<button class="di" data-auth-btn="1" onclick="closeM();logout()"><span class="dic">' +
        ico("user") + "</span><span>ออกจากระบบ (" + esc(me.email || me.dn || "") + ")</span></button>");
    } else {
      dsc.insertAdjacentHTML("beforeend",
        '<button class="di" data-auth-btn="1" onclick="authUI()"><span class="dic">' +
        ico("user") + "</span><span>เข้าสู่ระบบด้วยอีเมล</span></button>");
    }
  };
})();

/* ===== แจกเครดิต: แตะเลือกอีเมลได้เลย ===== */
(() => {
  let users = [], picked = "";
  const api = async (path, data = {}) => {
    const key = sessionStorage.getItem("adminKey") || prompt("รหัส ADMIN_KEY ของ Cloudflare");
    if (!key) throw Error("ยกเลิก");
    const body = new FormData(); body.append("key", key);
    for (const k in data) body.append(k, data[k]);
    const r = await (await fetch(SLIP_API + path, { method: "POST", body })).json();
    if (!r.ok) { sessionStorage.removeItem("adminKey"); throw Error(r.message); }
    sessionStorage.setItem("adminKey", key);
    return r;
  };
  PG.a_gift = ["แจกเครดิต", () => `<div class="c"><h3>แจกเครดิต (1 เครดิต = 1 เว็บ)</h3><label class="mu">จำนวน (ใส่ติดลบเพื่อดึงคืน)</label><input id="gc_n" type="number" value="1"><input placeholder="ค้นหาชื่อหรืออีเมล" oninput="gcList(this.value)"><div id="gc_list" class="mu">กำลังโหลด...</div><button class="b f" onclick="gcGive()">แจกให้คนที่เลือก</button></div>`];
  window.gcList = (q = "") => {
    const el = $("#gc_list"); if (!el) return;
    const t = q.toLowerCase();
    el.innerHTML = users.filter(u => (u.email + " " + (u.name || "")).toLowerCase().includes(t)).map(u => `<label class="cl"><span><b>${esc(u.name || "-")}</b><br>${esc(u.email)}</span><input type="radio" name="gc_u" value="${esc(u.email)}" ${picked === u.email ? "checked" : ""} onchange="gcPick(this.value)"></label>`).join("") || "ยังไม่มีสมาชิก (จะขึ้นหลังลูกค้าล็อกอินด้วย Google)";
  };
  window.gcPick = e => { picked = e; };
  window.gcGive = async () => {
    if (!picked) return say("แตะเลือกอีเมลก่อน");
    try { say((await api("/admin/credit", { email: picked, amount: $("#gc_n").value })).message, 1); } catch (e) { say(e.message); }
  };
  const r = window.render;
  window.render = () => {
    r();
    if (tab !== "a_gift" || !$("#gc_list")) return;
    picked = "";
    api("/admin/users").then(x => { users = x.users.sort((a, b) => (b.last || 0) - (a.last || 0)); gcList(); })
      .catch(e => { const el = $("#gc_list"); if (el) el.textContent = e.message; });
  };
})();

/* ===== พื้นหลัง / สติกเกอร์ / QR ===== */
let decos = null, decoPid = "";
const decoMem = {};
const decoGet = () => { try { return JSON.parse(decoMem[decoPid] || LS.get("deco_" + decoPid)) || { st: [] }; } catch (e) { return { st: [] }; } };
const decoPut = d => {
  decoMem[decoPid] = JSON.stringify(d);
  LS.set("deco_" + decoPid, decoMem[decoPid]);
};
async function decoLoad() {
  if (decos) return;
  try { decos = (await C("decos").get()).docs.map(x => ({ id: x.id, ...x.data() })); }
  catch (e) { say("โหลดคลังพื้นหลังไม่สำเร็จ"); }
}
/* เล่นเฟรมแบบนุ่ม: ผสมเฟรมปัจจุบันกับเฟรมถัดไป วนต่อเนื่อง */
function flip(img, n, ms, cols, fw, fh) {
  var c = document.createElement("canvas"), g = c.getContext("2d"), t0, seen;
  cols = cols || n; fw = fw || img.naturalHeight; fh = fh || img.naturalHeight;
  c.width = fw; c.height = fh; c.__bg = img.__bg;
  c.style.cssText = img.__bg ? img.style.cssText : "width:100%;display:block;pointer-events:none";
  function cell(k, a) { g.globalAlpha = a; g.drawImage(img, (k % cols) * fw, Math.floor(k / cols) * fh, fw, fh, 0, 0, fw, fh); }
  img.parentNode.insertBefore(c, img);
  img.style.display = "none";
  requestAnimationFrame(function draw(now) {
    if (c.isConnected) seen = 1; else if (seen) return;
    if (now - (c.last || 0) < 33) return requestAnimationFrame(draw);
    c.last = now; t0 = t0 || now;
    var p = ((now - t0) / ms) % n, i = Math.floor(p), f = p - i;
    g.clearRect(0, 0, fw, fh);
    g.globalCompositeOperation = "source-over"; cell(i, 1 - f);
    g.globalCompositeOperation = "lighter"; cell((i + 1) % n, f);
    requestAnimationFrame(draw);
  });
}
const framesHtml = x => `<img src="${esc(x.url)}" data-n="${x.n}" data-ms="${x.ms}" data-cols="${x.cols || ''}" data-fw="${x.fw || ''}" data-fh="${x.fh || ''}" style="object-fit:cover;object-position:left">`;
document.addEventListener("load", e => {
  const i = e.target;
  if (i.tagName === "IMG" && i.dataset.n && !i.dataset.on) { i.dataset.on = 1; flip(i, +i.dataset.n, +i.dataset.ms, +i.dataset.cols, +i.dataset.fw, +i.dataset.fh); }
}, true);
const decoThumb = x => x.kind === "frames" ? framesHtml(x) : x.kind === "video" ? `<video src="${esc(x.url)}" autoplay loop muted playsinline ${x.key ? 'data-key="1" crossorigin="anonymous"' : ""}></video>` : `<img src="${esc(x.url)}">`;
/* ลบพื้นหลังวิดีโอสด ๆ (พื้นหลังต้องเป็นสีเรียบ) */
function chroma(v) {
  var c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }), key, seen;
  c.style.cssText = "width:100%;display:block;pointer-events:none";
  v.parentNode.insertBefore(c, v);
  v.style.position = "absolute"; v.style.width = "1px"; v.style.opacity = "0";
  function fail() { c.remove(); v.style.position = v.style.opacity = ""; v.style.width = "100%"; }
  (function frame() {
    if (c.isConnected) seen = 1; else if (seen) return;
    if (v.videoWidth) try {
      var w = Math.min(240, v.videoWidth), h = Math.round(w * v.videoHeight / v.videoWidth);
      if (c.width != w) { c.width = w; c.height = h; }
      g.drawImage(v, 0, 0, w, h);
      var im = g.getImageData(0, 0, w, h), p = im.data;
      key = key || [p[0], p[1], p[2]];
      for (var i = 0; i < p.length; i += 4) if (Math.abs(p[i] - key[0]) + Math.abs(p[i + 1] - key[1]) + Math.abs(p[i + 2] - key[2]) < 90) p[i + 3] = 0;
      g.putImageData(im, 0, 0);
    } catch (e) { return fail(); }
    requestAnimationFrame(frame);
  })();
}
document.addEventListener("loadeddata", e => {
  const v = e.target;
  if (v.tagName !== "VIDEO" || !v.closest(".dc")) return;
  v.muted = true; v.play().catch(() => {});
  if (v.dataset.key && !v.dataset.on) { v.dataset.on = 1; chroma(v); }
}, true);
function decoJs(d, edit) {
  return `(function(d,E){${chroma.toString()}\n${flip.toString()}
var B=document.body,made=[],timers=[],cleared=[];
function mk(t,c){var e=document.createElement(t);e.style.cssText=c;B.appendChild(e);made.push(e);return e}
function every(f,ms){timers.push(setInterval(f,ms))}
function clear(x){cleared.push([x,x.getAttribute("style")]);x.style.setProperty("background","transparent","important")}
window.DECOOFF=function(){timers.forEach(clearInterval);made.forEach(function(e){if(e.previousSibling&&e.previousSibling.tagName=="CANVAS"&&e.__bg)e.previousSibling.remove();e.remove()});cleared.reverse().forEach(function(c){if(c[1]==null)c[0].removeAttribute("style");else c[0].setAttribute("style",c[1])})};
function src(u){if(u.slice(0,11)!="data:video/")return u;try{var p=u.split(","),s=atob(p[1]),a=new Uint8Array(s.length);for(var n=0;n<s.length;n++)a[n]=s.charCodeAt(n);return URL.createObjectURL(new Blob([a],{type:p[0].slice(5).split(";")[0]}))}catch(e){return u}}
function send(){parent.postMessage({deco:d.st},"*")}
if(d.bg){var q=d.bg,v=q.kind=="video",b=mk(v?"video":"img","position:fixed;left:0;top:0;width:100%;height:100%;object-fit:cover;z-index:-1;pointer-events:none");if(v){b.muted=b.loop=b.autoplay=true;b.setAttribute("playsinline","")}b.__bg=1;if(q.kind=="frames")b.onload=function(){b.onload=null;flip(b,q.n,q.ms,q.cols,q.fw,q.fh)};b.src=src(q.url);clear(document.documentElement);clear(B)}
var all=[];
function sig(){var o=[];(function walk(p,path,n){if(n>4)return;Array.prototype.forEach.call(p.children,function(c,i){if(c.__st||c.__bg||/^(SCRIPT|STYLE)$/.test(c.tagName))return;var cs=getComputedStyle(c);if(cs.display=="none"||cs.visibility=="hidden"||+cs.opacity<.1)return;var r=c.getBoundingClientRect();if(r.right<=5||r.left>=innerWidth-5)return;if(r.width>innerWidth*.5&&r.height>innerHeight*.3)o.push(path+i);walk(c,path+i+".",n+1)})})(B,"",0);return o.join("|")}
every(function(){var g=sig(),changed=0;all.forEach(function(w){var s=w.__st;if(E&&s.pg===undefined){s.pg=g;changed=1}w.style.display=s.pg===undefined||s.pg===g?"":"none"});if(changed)send()},500);
if(d.bg)every(function(){Array.prototype.forEach.call(document.querySelectorAll("body, body *"),function(x){if(x.__st||x.__bg||/^(IMG|VIDEO|CANVAS)$/.test(x.tagName))return;var r=x.getBoundingClientRect();if(x==B||(r.width>=innerWidth*.9&&r.height>=innerHeight*.8))clear(x)})},600);
d.st.forEach(function(s){var w=mk("div","position:fixed;z-index:9000;touch-action:none");w.__st=s;all.push(w);
function put(){w.style.left=s.x+"%";w.style.top=s.y+"%";w.style.width=s.w+"%";w.style.transform="rotate("+(s.r||0)+"deg)"}put();
var v=s.kind=="video",i=document.createElement(v?"video":"img"),o=i;if(s.kind=="frames"){o=document.createElement("div");o.style.cssText="overflow:hidden;pointer-events:none";o.appendChild(i);i.onload=function(){i.onload=null;flip(i,s.n,s.ms,s.cols,s.fw,s.fh)}}if(v){i.muted=i.loop=i.autoplay=true;i.setAttribute("playsinline","")}if(v&&s.key){i.crossOrigin="anonymous";i.onerror=function(){i.onerror=null;i.removeAttribute("crossorigin");i.src=src(s.url)}}i.src=src(s.url);i.draggable=false;i.style.cssText="width:100%;display:block;pointer-events:none";w.appendChild(o);if(v){i.play().catch(function(){});if(s.key)chroma(i)}
if(!E){w.style.pointerEvents="none";return}
w.style.outline="1px dashed #888";
[["✕","left:-12px;top:-12px",0],["＋","right:-12px;bottom:-12px",1.15],["－","left:-12px;bottom:-12px",.87]].forEach(function(k){var n=document.createElement("button");n.textContent=k[0];n.style.cssText="position:absolute;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:#222;color:#fff;"+k[1];w.appendChild(n);
n.onpointerdown=function(e){e.stopPropagation()};
n.onclick=function(){if(!k[2]){d.st.splice(d.st.indexOf(s),1);w.remove()}else{s.w=Math.max(6,Math.min(90,s.w*k[2]));put()}send()}});
var h=document.createElement("button"),a;h.textContent="⟳";h.style.cssText="position:absolute;right:-12px;top:-12px;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:#222;color:#fff;touch-action:none";w.appendChild(h);
function ang(e){var c=w.getBoundingClientRect();return Math.atan2(e.clientY-c.top-c.height/2,e.clientX-c.left-c.width/2)*180/Math.PI}
h.onpointerdown=function(e){e.stopPropagation();a=ang(e)-(s.r||0);h.setPointerCapture(e.pointerId)};
h.onpointermove=function(e){if(a==null)return;s.r=Math.round(ang(e)-a);put()};
h.onpointerup=h.onpointercancel=function(){a=null;send()};
var p;w.onpointerdown=function(e){p=[e.clientX,e.clientY,s.x,s.y];w.setPointerCapture(e.pointerId)};
w.onpointermove=function(e){if(!p)return;s.x=p[2]+(e.clientX-p[0])/innerWidth*100;s.y=p[3]+(e.clientY-p[1])/innerHeight*100;s.x=Math.max(0,Math.min(92,s.x));s.y=Math.max(0,Math.min(92,s.y));put()};
w.onpointercancel=function(){p=null;send()};
w.onpointerup=function(e){var moved=p&&Math.abs(e.clientX-p[0])+Math.abs(e.clientY-p[1])>8;p=null;
var m=moved&&document.elementsFromPoint(e.clientX,e.clientY).map(function(x){return x.closest("[data-i]")}).filter(Boolean)[0];
if(m){window.STKP=function(){d.st.splice(d.st.indexOf(s),1);w.remove();send()};parent.postMessage({cc:1,k:m.dataset.i,st:s},"*")}send()}})})(${JSON.stringify(d).replace(/</g, "\\u003c")},${!!edit})`;
}
function decoInject(html, edit) {
  const d = decoGet();
  if (!d.bg && !d.st.length) return html;
  const js = decoJs(d, edit);
  const tag = "<script>" + js + "<\/script>", i = html.lastIndexOf("</body>");
  return i < 0 ? html + tag : html.slice(0, i) + tag + html.slice(i);
}
addEventListener("message", e => {
  const f = document.querySelector("#cce iframe.main");
  if (!f || e.source !== f.contentWindow || !Array.isArray(e.data?.deco)) return;
  const d = decoGet(); d.st = e.data.deco; decoPut(d);
});
const favGet = () => { try { return JSON.parse(LS.get("deco_fav")) || []; } catch (e) { return []; } };
window.favToggle = (id, btn) => {
  const f = favGet(), on = !f.includes(id);
  LS.set("deco_fav", JSON.stringify(on ? [...f, id] : f.filter(x => x !== id)));
  btn.textContent = on ? "❤️" : "🤍";
};
let decoTabNow = "bg";
window.decoTab = t => {
  decoTabNow = t;
  document.querySelectorAll("[data-dtab]").forEach(b => b.classList.toggle("s", b.dataset.dtab !== t));
  document.querySelectorAll("[data-dpane]").forEach(p => p.hidden = !p.dataset.dpane.split(" ").includes(t));
};
window.decoOpen = async () => {
  await decoLoad();
  const fav = favGet();
  const list = (t, anim) => (decos || []).filter(x => x.type === t && (anim === undefined || isAnim(x) === anim)).sort((a, b) => fav.includes(b.id) - fav.includes(a.id)).map(x => `<div class="fw"><button class="dc" onclick="decoUse('${x.id}')">${decoThumb(x)}</button><button class="fh" aria-label="ถูกใจ" onclick="favToggle('${x.id}',this)">${fav.includes(x.id) ? "❤️" : "🤍"}</button></div>`).join("") || '<span class="mu">ยังไม่มีในคลัง</span>';
  const tab = (t, name) => `<button class="b sm" data-dtab="${t}" onclick="decoTab('${t}')">${name}</button>`;
  modal(`<div class="dhead">${tab("bg", "พื้นหลัง")}${tab("st", "สติกเกอร์")}${tab("anim", "สติกเกอร์ขยับ")}<button class="b s sm dclose" onclick="ccClose()">เสร็จ</button></div>
<div data-dpane="bg"><label class="mu">อัปโหลดพื้นหลังเอง (รูป หรือวิดีโอไม่เกิน 10 วิ)<input type="file" accept="image/*,video/*" onchange="decoUp('bg',this)"></label><label class="cl">ลบพื้นหลัง<input type="checkbox" id="dc_bgrm"></label><button class="b s sm" onclick="decoUse('')">เอาพื้นหลังออก</button><div class="dg">${list("bg")}</div></div>
<div data-dpane="st anim"><label class="mu">อัปโหลดสติกเกอร์เอง (รูป หรือวิดีโอไม่เกิน 10 วิ)<input type="file" accept="image/*,video/*" onchange="decoUp('st',this)"></label><label class="cl">ลบพื้นหลังสติกเกอร์<input type="checkbox" id="dc_rm" checked></label></div>
<div data-dpane="st"><div class="dg">${list("st", false)}</div></div>
<div data-dpane="anim"><div class="dg">${list("st", true)}</div></div>`);
  decoTab(decoTabNow);
};
function decoApply(type, url, kind, key, n, ms, grid = {}) {
  const d = decoGet();
  if (type === "bg") d.bg = url ? { url, kind, n, ms, ...grid } : null;
  else {
    d.st.push({ url, kind, key, n, ms, ...grid, x: 20 + d.st.length % 5 * 10, y: 20 + d.st.length % 6 * 8, w: 22 });
    if (JSON.stringify(d.st).length > STICKER_MAX) return say("สติกเกอร์เต็มแล้ว (1MB) ลบบางอันก่อน");
  }
  decoPut(d); ccClose(); say(type === "bg" ? "เปลี่ยนพื้นหลังแล้ว" : "เพิ่มสติกเกอร์แล้ว", 1);
}
window.stkAll = async () => { await decoLoad(); return (decos || []).filter(x => x.type === "st"); };
window.decoStickers = async () => { await decoLoad(); return (decos || []).filter(x => x.type === "st" && x.kind !== "video" && x.kind !== "frames"); };
window.decoUse = id => { const x = (decos || []).find(a => a.id === id); if (!id) decoApply("bg", ""); else if (x) decoApply(x.type, x.url, x.kind, x.key, x.n, x.ms, { cols: x.cols, fw: x.fw, fh: x.fh }); };
window.decoUp = async (type, inp) => {
  const f = inp.files[0]; if (!f || !/^(image|video)\//.test(f.type)) return say("เลือกไฟล์รูปหรือวิดีโอ");
  const rm = !!$(type === "st" ? "#dc_rm" : "#dc_bgrm")?.checked;
  try {
    if (f.type.startsWith("video/")) {
      say("กำลังแปลงวิดีโอ รอสักครู่...", 1);
      const r = await videoToFrames(f, rm, type === "bg" ? 700000 : 400000, type === "bg" ? 480 : 200);
      decoApply(type, r.url, "frames", false, r.n, r.ms, { cols: r.cols, fw: r.fw, fh: r.fh });
    } else decoApply(type, await pic(f, type === "bg" ? 700 : 260, rm), "img");
  } catch (e) { say("อัปโหลดไม่สำเร็จ: " + (e.message || "")); }
  inp.value = "";
};

/* วิดีโอ → เฟรม (ใช้ทั้งฝั่งแอดมินและลูกค้า) ใช้ช่วง 10 วินาทีแรก */
async function videoGrab(url, side, rm) {
  const v = document.createElement("video");
  v.muted = true; v.playsInline = true; v.preload = "auto";
  if (!/^(data|blob):/.test(url)) v.crossOrigin = "anonymous";
  const src = url.startsWith("data:") ? URL.createObjectURL(await (await fetch(url)).blob()) : url;
  const wait = ev => new Promise((ok, no) => {
    const t = setTimeout(() => no(Error("อ่านวิดีโอไม่ได้")), 8000);
    v.addEventListener(ev, () => { clearTimeout(t); ok(); }, { once: true });
  });
  try {
    const ready = wait("loadeddata");
    v.src = src; v.load();
    v.play().then(() => v.pause()).catch(() => {});
    await ready;
    v.pause();
    const dur = isFinite(v.duration) && v.duration > 0 ? Math.min(v.duration, 10) : 1;
    const n = Math.min(60, Math.max(8, Math.round(dur * 6)));
    const k = Math.min(1, side / Math.max(v.videoWidth, v.videoHeight)), w = Math.max(2, Math.round(v.videoWidth * k)), h = Math.max(2, Math.round(v.videoHeight * k));
    const frames = [];
    let key;
    for (let i = 0; i < n; i++) {
      const done = wait("seeked");
      v.currentTime = dur * (i + .5) / n;
      await done;
      const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
      c.width = w; c.height = h;
      g.drawImage(v, 0, 0, w, h);
      if (rm) {
        const im = g.getImageData(0, 0, w, h), p = im.data;
        key = key || [p[0], p[1], p[2]];
        for (let j = 0; j < p.length; j += 4) if (Math.abs(p[j] - key[0]) + Math.abs(p[j + 1] - key[1]) + Math.abs(p[j + 2] - key[2]) < 90) p[j + 3] = 0;
        g.putImageData(im, 0, 0);
      }
      frames.push(c);
    }
    return { frames, w, h, dur };
  } finally {
    if (src !== url) URL.revokeObjectURL(src);
  }
}
/* เรียงเฟรมเป็นตาราง แล้วลดจำนวนเฟรม/ขนาดทีละขั้นจนไฟล์ไม่เกิน limit */
async function videoToFrames(file, rm, limit, side) {
  const url = URL.createObjectURL(file);
  try {
    const a = await videoGrab(url, side, rm);
    for (const [max, scale] of [[60, 1], [50, .85], [40, .75], [30, .7], [24, .6], [20, .5], [16, .4]]) {
      const n = Math.min(max, a.frames.length), fw = Math.round(a.w * scale), fh = Math.round(a.h * scale);
      const cols = Math.min(n, Math.ceil(Math.sqrt(n * fh / fw)));
      const c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = cols * fw; c.height = Math.ceil(n / cols) * fh;
      for (let i = 0; i < n; i++) g.drawImage(a.frames[Math.floor(i * a.frames.length / n)], (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh);
      let out = c.toDataURL("image/webp", .7);
      if (!out.startsWith("data:image/webp")) out = rm ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", .65);
      if (out.length <= limit) return { url: out, n, ms: Math.round(a.dur * 1000 / n), cols, fw, fh };
    }
    throw Error("ไฟล์ยังใหญ่เกินไป ลองคลิปที่สั้นลง");
  } finally { URL.revokeObjectURL(url); }
}

/* แอดมิน */
const isAnim = x => x.kind === "frames" || x.kind === "video" || x.url.startsWith("data:image/gif");
window.decoAdminUI = page => {
  if (page === "qr" ? !canDo("prod") : !(canDo("deco") || canDo("prod"))) return '<div class="c">ไม่มีสิทธิ์ใช้หน้านี้</div>';
  if (!decos) decoLoad().then(() => decos && render());
  const type = page === "anim" ? "st" : page, anim = page === "anim", video = anim || page === "bg";
  const title = { bg: "พื้นหลัง", st: "สติกเกอร์รูปนิ่ง", anim: "สติกเกอร์เคลื่อนไหว", qr: "กรอบ QR" }[page];
  const help = anim ? "เลือกรูปเฟรม 2-24 รูปพร้อมกัน ตั้งชื่อ 1, 2, 3 ตามลำดับ จะได้สติกเกอร์ขยับ 1 อัน" + (video ? " หรือเลือกไฟล์วิดีโอ / GIF" : "") : "เลือกได้หลายรูปพร้อมกัน";
  const items = (decos || []).filter(x => x.type === type && (type !== "st" || isAnim(x) === anim));
  return `<div class="c"><h3>${title}</h3><div class="mu">${help}</div><input type="hidden" id="da_type" value="${type}"><input type="checkbox" id="da_join" hidden ${anim ? "checked" : ""}>
${page === "qr" ? `<label class="mu">ใช้กับสินค้า<select id="da_pid"><option value="">ทุกสินค้า</option>${products.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select></label>` : ""}
<input id="da_file" type="file" multiple accept="image/*${video ? ",video/mp4,video/webm" + ",video/quicktime" : ""}">
${anim ? '<label class="mu">ความเร็วต่อเฟรม<select id="da_ms"><option value="400">ช้า</option><option value="200" selected>ปกติ</option><option value="100">เร็ว</option></select></label>' : ""}
${page === "qr" ? "" : `<input id="da_url" placeholder="${video ? "หรือวางลิงก์รูป / วิดีโอ .mp4" : "หรือวางลิงก์รูป"}">`}
${video ? '<label class="cl">ลิงก์นี้เป็นวิดีโอ<input type="checkbox" id="da_vid"></label>' : ""}
<label class="cl">ลบพื้นหลังรูป<input type="checkbox" id="da_rm"></label><button class="b f" onclick="decoAdd()">เพิ่ม</button></div>
<div class="c"><b>ที่มีอยู่ ${items.length} รายการ</b><div class="dg">${items.map(x => `<div class="dc">${decoThumb(x)}${page === "qr" ? `<div class="mu">${esc(products.find(p => p.id === x.pid)?.name || "ทุกสินค้า")}</div>` : ""}${decoBtns(x)}</div>`).join("")}</div></div>`;
};
const readUrl = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
async function decoJoin(type, files, rm, ms) {
  const list = files.filter(f => f.type.startsWith("image/")).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  if (type !== "st" || list.length < 2 || list.length > 24) return say("เลือกประเภทสติกเกอร์ และเลือกรูป 2-24 รูป");
  try {
    const n = list.length, size = n <= 4 ? 260 : n <= 12 ? 180 : 130, c = document.createElement("canvas");
    c.width = size * n; c.height = size;
    const g = c.getContext("2d");
    for (let i = 0; i < n; i++) {
      const im = await loadImg(await pic(list[i], size, rm)), k = size / Math.max(im.width, im.height), w = im.width * k, h = im.height * k;
      g.drawImage(im, i * size + (size - w) / 2, (size - h) / 2, w, h);
    }
    let url = c.toDataURL("image/webp", .8);
    if (!url.startsWith("data:image/webp")) url = c.toDataURL("image/png");
    if (url.length > 600000) return say("ไฟล์รวมใหญ่เกินไป ลดจำนวนเฟรมหรือใช้รูปที่เรียบกว่านี้");
    const x = { type, kind: "frames", url, n, ms, by: me.u, at: Date.now() }, ref = await C("decos").add(x);
    (decos = decos || []).unshift({ id: ref.id, ...x }); render(); say(`รวม ${n} เฟรมแล้ว`, 1);
  } catch (e) { say("รวมรูปไม่สำเร็จ"); }
}
window.decoAdd = async () => {
  const type = $("#da_type").value, pid = type === "qr" ? $("#da_pid").value : "", rm = $("#da_rm").checked;
  if (!(canDo("deco") || canDo("prod"))) return say("ไม่มีสิทธิ์");
  const files = [...$("#da_file").files], link = safeUrl($("#da_url")?.value.trim() || ""), isVid = !!$("#da_vid")?.checked;
  if (!isMainAdm() && (files.some(f => f.type.startsWith("video/") && type === "qr") || isVid || /\.(mp4|webm)(\?|$)/i.test(link))) return say("ลิงก์วิดีโอใส่ได้เฉพาะเจ้าของเว็บ ให้เลือกเป็นไฟล์วิดีโอแทน");
  const items = files.length ? files : link ? [link] : [];
  if (!items.length) return say("เลือกไฟล์หรือใส่ลิงก์ก่อน");
  if ($("#da_join").checked && files.length && files.every(f => f.type.startsWith("image/") && f.type !== "image/gif")) return decoJoin(type, files, rm, +$("#da_ms").value);
  const max = type === "st" ? 260 : 700, failed = [];
  let done = 0;
  for (const it of items) {
    const f = typeof it === "string" ? null : it, label = f ? f.name : "ลิงก์";
    try {
      let url = f ? "" : it;
      const kind = (f ? f.type.startsWith("video/") : isVid || /\.(mp4|webm)(\?|$)/i.test(url)) ? "video" : "img";
      if (type === "qr" && (kind === "video" || !f)) { failed.push(label + " (กรอบ QR ต้องเป็นไฟล์รูป)"); continue; }
      if (f && kind === "video" && type !== "qr") {
        say("กำลังแปลงวิดีโอเป็นเฟรม...", 1);
        const x = { type, kind: "frames", ...await videoToFrames(f, rm, type === "bg" ? 850000 : 600000, type === "bg" ? 480 : 220), by: me.u, at: Date.now() }, ref = await C("decos").add(x);
        (decos = decos || []).unshift({ id: ref.id, ...x }); done++;
        continue;
      }
      if (f && kind === "video") {
        if (f.size > 500000) { failed.push(label + " (วิดีโอเกิน 500KB)"); continue; }
        url = await readUrl(f);
      } else if (f) {
        url = f.type === "image/gif" && !rm && f.size <= 500000 ? await readUrl(f) : await pic(f, max, rm);
      } else if (rm && kind === "img") {
        url = await pic(await (await fetch(url)).blob(), max, true);
      }
      const x = { type, kind, url, key: type === "st" && kind === "video" && rm, pid, by: me.u, at: Date.now() }, ref = await C("decos").add(x);
      (decos = decos || []).unshift({ id: ref.id, ...x }); done++;
    } catch (e) { failed.push(label + (f ? "" : " (เว็บต้นทางอาจไม่อนุญาตให้ดึงรูป)")); }
  }
  if (done) render();
  if (failed.length) alert(`เพิ่มได้ ${done} จาก ${items.length}\nไม่สำเร็จ:\n` + failed.join("\n"));
  else say(`เพิ่มแล้ว ${done} รายการ`, 1);
};
const canDelDeco = x => isMainAdm() || (!!me && x.by === me.u && !x.locked);
const decoBtns = x => (isMainAdm() ? `<button class="b s sm" onclick="decoLock('${x.id}')">${x.locked ? "🔒 ปลดล็อก" : "🔓 ล็อก"}</button>` : x.locked ? '<div class="mu">🔒 ถูกล็อก</div>' : "") +
  (canDelDeco(x) ? `<button class="b d sm" onclick="decoDel('${x.id}')">ลบ</button>` : "");
window.decoLock = async id => {
  const x = decos.find(a => a.id === id); if (!x || !isMainAdm()) return;
  try { await D("decos/" + id).set({ locked: !x.locked }, { merge: true }); x.locked = !x.locked; render(); }
  catch (e) { say("ล็อกไม่สำเร็จ"); }
};
window.decoDel = async id => {
  try {
    const snap = await D("decos/" + id).get();
    if (snap.exists && !canDelDeco(snap.data())) return say("ลบไม่ได้ (ไม่ใช่ของคุณ หรือถูกล็อกไว้)");
    await D("decos/" + id).delete(); decos = decos.filter(x => x.id !== id); render();
  } catch (e) { say("ลบไม่สำเร็จ"); }
};

/* QR */
let qrUrl = "", qrFrame = null, qrLogo = null, qrLogoFile = null;
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
window.decoQR = async url => {
  qrUrl = url; qrFrame = qrLogo = qrLogoFile = null;
  const el = $("#dqr"); if (!el || !window.QRCode) return;
  el.innerHTML = `<canvas id="qrc" width="600" height="600"></canvas><select id="qr_shape" onchange="qrDraw()"><option value="heart">หัวใจ</option><option value="circle">วงกลม</option><option value="square">สี่เหลี่ยม</option></select>
<select id="qr_style" onchange="qrDraw()"><option value="solid">สีเดียว</option><option value="rainbow">สีรุ้ง</option><option value="neon">นีออน</option></select>
<label class="cl">จุดกลม<input type="checkbox" id="qr_dot" onchange="qrDraw()"></label><label class="cl">สี QR / สีเรืองแสง<input type="color" id="qr_fg" value="#b0003a" oninput="qrDraw()"></label><label class="cl">สีพื้น<input type="color" id="qr_bg" value="#ffe3ec" oninput="qrDraw()"></label>
<label class="mu">โลโก้ตรงกลาง (ไม่เกิน 5MB)<input type="file" accept="image/*" onchange="qrPic(this)"></label><label class="cl">ลบพื้นหลังโลโก้<input type="checkbox" id="qr_rm" onchange="qrPic()"></label><button class="b f" onclick="qrSave()">บันทึกรูป QR</button>`;
  qrDraw();
  await decoLoad();
  const all = (decos || []).filter(x => x.type === "qr");
  const fr = all.find(x => x.pid === decoPid) || all.find(x => !x.pid);
  if (fr) try { qrFrame = await loadImg(fr.url); qrDraw(); } catch (e) {}
};
window.qrPic = async inp => {
  if (inp) qrLogoFile = inp.files[0] || null;
  try { qrLogo = qrLogoFile ? await loadImg(await pic(qrLogoFile, 300, $("#qr_rm").checked)) : null; qrDraw(); }
  catch (e) { say("ใส่โลโก้ไม่สำเร็จ"); }
};
window.qrDraw = () => {
  const cv = $("#qrc"); if (!cv) return;
  let q; try { q = new QRCode(document.createElement("div"), { text: qrUrl, correctLevel: QRCode.CorrectLevel.H })._oQRCode; } catch (e) { return say("ลิงก์ยาวเกินไป สร้าง QR ไม่ได้"); }
  const n = q.getModuleCount(), g = cv.getContext("2d"), fg = $("#qr_fg").value, bg = $("#qr_bg").value, shape = $("#qr_shape").value, style = $("#qr_style").value, dot = $("#qr_dot").checked;
  const path = () => {
    g.beginPath();
    if (shape === "circle") g.arc(300, 300, 290, 0, 7);
    else if (shape === "heart") { g.moveTo(300, 590); g.bezierCurveTo(-28, 390, -55, 92, 152, 28); g.bezierCurveTo(230, 8, 285, 48, 300, 92); g.bezierCurveTo(315, 48, 370, 8, 448, 28); g.bezierCurveTo(655, 92, 628, 390, 300, 590); }
    else g.rect(8, 8, 584, 584);
  };
  g.clearRect(0, 0, 600, 600); g.save(); path(); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, 600, 600);
  if (qrFrame) { const k = Math.max(600 / qrFrame.width, 600 / qrFrame.height), w = qrFrame.width * k, h = qrFrame.height * k; g.drawImage(qrFrame, (600 - w) / 2, (600 - h) / 2, w, h); }
  const size = shape === "square" ? 480 : shape === "circle" ? 360 : 290, c = size / n, x = 300 - size / 2, y = shape === "heart" ? 110 : x;
  g.fillStyle = bg; g.fillRect(x - c * 3, y - c * 3, size + c * 6, size + c * 6);
  let paint = fg;
  if (style !== "solid") {
    paint = g.createLinearGradient(x, y, x + size, y + size);
    (style === "rainbow" ? ["#c4001a", "#c25400", "#197a20", "#0057b8", "#6a00a8"] : ["#c4008f", "#5b00e6", "#0050d8"]).forEach((col, i, a) => paint.addColorStop(i / (a.length - 1), col));
  }
  g.fillStyle = paint;
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) {
    const finder = (r < 7 && (k < 7 || k >= n - 7)) || (r >= n - 7 && k < 7);
    if (dot && !finder) { g.beginPath(); g.arc(x + (k + .5) * c, y + (r + .5) * c, c * .47, 0, 7); g.fill(); }
    else g.fillRect(x + k * c, y + r * c, c + .5, c + .5);
  }
  if (qrLogo) {
    const m = size * .22, k = m / Math.max(qrLogo.width, qrLogo.height), w = qrLogo.width * k, h = qrLogo.height * k, cx = x + size / 2, cy = y + size / 2;
    g.fillStyle = "#fff"; g.fillRect(cx - m / 2 - 4, cy - m / 2 - 4, m + 8, m + 8);
    g.drawImage(qrLogo, cx - w / 2, cy - h / 2, w, h);
  }
  g.restore();
  if (style === "neon") { g.save(); path(); g.strokeStyle = fg; g.lineWidth = 10; g.shadowColor = fg; g.shadowBlur = 25; g.stroke(); g.stroke(); g.restore(); }
};
window.qrSave = () => { const a = document.createElement("a"); a.href = $("#qrc").toDataURL(); a.download = "qr.png"; a.click(); };

/* ===== จำกัดขนาดไฟล์รูป ===== */
const IMG_MAX = 5 * 1024 * 1024, STICKER_MAX = 1024 * 1024;
addEventListener("change", e => {
  const inp = e.target;
  if (inp?.type !== "file" || !(inp.getAttribute("onchange") || "").includes("'st'")) return;
  const f = [...inp.files].find(x => x.type.startsWith("image/") && x.size > IMG_MAX);
  if (!f) return;
  e.stopImmediatePropagation(); inp.value = "";
  alert(`ไฟล์ใหญ่เกินไป (${(f.size / 1048576).toFixed(1)}MB) อัปโหลดไม่ได้\nรูปต้องไม่เกิน 5MB ต่อไฟล์`);
}, true);

/* ===== เมนูคนช่วยทำสติกเกอร์ (ต้องอยู่ท้ายไฟล์ เพราะมีโค้ดเขียนทับเมนูลูกค้าก่อนหน้านี้) ===== */
const navBeforeHelper = window.NAV;
window.NAV = () => isDecoHelper() ? [...navBeforeHelper(), ["ช่วยทำสติกเกอร์และพื้นหลัง", [["a_bg", "พื้นหลัง", "pal"], ["a_st", "สติกเกอร์รูปนิ่ง", "tag"], ["a_anist", "สติกเกอร์เคลื่อนไหว", "wand"]], "tag"]] : navBeforeHelper();

/* ===== ประวัติการซื้อ ===== */
const orderGet = u => { try { return JSON.parse(LS.get("orders_" + u)) || []; } catch (e) { return []; } };
function orderSave(u, list) {
  const m = new Map();
  [...orderGet(u), ...list].forEach(o => { const k = o.url || o.pid + "_" + o.at; m.set(k, { ...m.get(k), ...o }); });
  LS.set("orders_" + u, JSON.stringify([...m.values()]));
}
let orderSynced = "";
async function orderSync() {
  const u = loginAuth().currentUser; if (!u || orderSynced === u.uid) return;
  orderSynced = u.uid;
  try {
    const body = new FormData(); body.append("idToken", await u.getIdToken());
    const r = await (await withTimeout(fetch(SLIP_API + "/me", { method: "POST", body }), 10000)).json();
    if (Array.isArray(r.orders)) { orderSave(u.uid, r.orders); if (tab === "his") render(); }
  } catch (e) { orderSynced = ""; }
}
PG.his = ["ประวัติการซื้อ", () => {
  if (!me) return '<div class="c">เข้าสู่ระบบก่อน</div>';
  orderSync();
  const name = id => esc((products.find(p => p.id === id) || {}).name || "สินค้า");
  const rows = orderGet(me.u).sort((a, b) => b.at - a.at).map(o => `<div class="rw"><div><b>${[o.pid, ...(Array.isArray(o.addons) ? o.addons : [])].map(name).join(" + ")}</b><div class="mu">${fd(o.at)} · ${o.total ?? o.price ?? "-"} บาท</div></div>${o.url ? `<span class="ac"><a class="b sm" href="${esc(safeUrl(o.url))}" target="_blank" rel="noopener">เปิดเว็บ</a></span>` : ""}</div>`).join("");
  const old = (wal.orders || []).length || (wal.transferredIn || []).length ? hisUI() : "";
  return `<div class="c"><h3>ประวัติการซื้อ</h3>${rows || '<span class="mu">ยังไม่มีรายการ</span>'}</div>` + old;
}];

/* ============================================================
   ENHANCE v1 — ปรับแต่งครบ / อายุเว็บ / สิทธิ์แก้ / เจ้าของอีเมล
   ไม่เปลี่ยนโครงสร้างหลัก แค่ครอบฟังก์ชันเดิม
   ============================================================ */
(() => {
  const OWNER_EMAIL = "wwe99849@gmail.com";
  const DAY_MS = 864e5;

  /* ---------- ตั้งค่าร้าน: วันแก้ / อายุเว็บ / ราคาแก้ซ้ำ ---------- */
  const siteCfg = () => ({
    editDays: Math.max(0, +(site.editDays ?? 1)),
    siteMonths: Math.max(0, +(site.siteMonths ?? 1)),
    reEditPrice: Math.max(0, +(site.reEditPrice ?? 15)),
    guideText: site.guideText || "✨ ลองใส่เพลงโปรด แล้วอัปรูปคู่กันดูสิ น่ารักมากเลย~",
    guideImg: site.guideImg || ""
  });

  PG.a_limits = ["อายุเว็บ / สิทธิ์ปรับแต่ง", () => {
    const c = siteCfg();
    return `<div class="c"><h3>ระยะเวลาและสิทธิ์หลังซื้อ</h3>
      <label class="mu">วันให้ปรับแต่งหลังซื้อ (0 = ไม่จำกัด)</label>
      <input id="lim_edit" type="number" min="0" value="${c.editDays}">
      <label class="mu">อายุเว็บหลังสร้าง (เดือน) 0 = ไม่หมดอายุ</label>
      <select id="lim_months">
        ${[0,1,2,3,4,6,12].map(m => `<option value="${m}" ${c.siteMonths===m?"selected":""}>${m===0?"ไม่หมดอายุ":m+" เดือน"}</option>`).join("")}
      </select>
      <label class="mu">ราคาซื้อสิทธิ์ปรับแต่งเพิ่ม (เครดิต)</label>
      <input id="lim_price" type="number" min="0" value="${c.reEditPrice}">
      <label class="mu">ข้อความแนะนำน่ารักตอนปรับแต่ง</label>
      <textarea id="lim_guide" rows="3">${esc(c.guideText)}</textarea>
      <label class="mu">ลิงก์รูปตัวละครข้างคำแนะนำ (ว่างได้)</label>
      <input id="lim_gimg" value="${esc(c.guideImg)}" placeholder="https://...">
      <button class="b f" onclick="saveLimits()">บันทึก</button>
    </div>`;
  }];
  window.saveLimits = async () => {
    const d = {
      editDays: +($("#lim_edit")?.value || 1),
      siteMonths: +($("#lim_months")?.value || 1),
      reEditPrice: +($("#lim_price")?.value || 15),
      guideText: $("#lim_guide")?.value || "",
      guideImg: safeUrl($("#lim_gimg")?.value || "")
    };
    try {
      await D("settings/site").set(d, { merge: true });
      Object.assign(site, d);
      say("บันทึกแล้ว", 1);
    } catch (e) { say(ERR(e)); }
  };

  /* แทรกเมนูตั้งค่าเข้า NAV แอดมิน */
  const navLim = window.NAV;
  window.NAV = () => {
    const g = navLim();
    if (!isAdm()) return g;
    for (const grp of g) {
      if (Array.isArray(grp[1]) && grp[0] && /สินค้า|เทมเพลต/.test(grp[0])) {
        grp[1].push(["a_limits", "อายุเว็บ / สิทธิ์ปรับแต่ง", "doc"]);
        break;
      }
    }
    return g;
  };

  /* ---------- เจ้าของเว็บ = อีเมล Google ---------- */
  const _isMainAdm = isMainAdm;
  window.isMainAdm = isMainAdm; // keep reference
  // ครอบการเช็ค: ถ้าล็อกอิน Google ด้วย OWNER_EMAIL ให้ถือเป็นแอดมินหลัก
  const origIsMain = () => me && me.role === "admin";
  // เขียนทับฟังก์ชัน isMainAdm ผ่านการ reassign ใน closure ที่ถูกใช้แล้วไม่ได้
  // ใช้วิธี: ตอน onAuthStateChanged ตั้ง role เป็น admin

  const prevOnAuthPatch = (() => {
    // ครอบ email login success ผ่าน re-hook onAuthStateChanged
    if (!OK) return;
    loginAuth().onAuthStateChanged(async u => {
      if (!u || !u.email) return;
      const email = (u.email || "").toLowerCase();
      if (email === OWNER_EMAIL.toLowerCase()) {
        me = {
          u: u.uid,
          google: true,
          role: "admin",
          email,
          dn: u.displayName || "เจ้าของร้าน",
          av: u.photoURL || "",
          badge: "admin",
          badgeLabel: "เจ้าของ"
        };
        // โหลดโปรไฟล์แอดมินจาก Firestore ถ้ามี
        try {
          const a = await withTimeout(D("admins/admin").get(), 8000);
          if (a.exists) {
            const ad = a.data();
            me.dn = ad.dn || me.dn;
            me.av = ad.av || me.av;
            me.badge = ad.badge || "admin";
            me.badgeLabel = ad.badgeLabel || "เจ้าของ";
            me.frame = ad.frame || "none";
            me.frameColor = ad.frameColor || "";
          }
        } catch (e) {}
        LS.set("sess", JSON.stringify(me));
        tab = "";
        try { await load(); } catch (e) {}
        liveWallet();
        render();
        say("เข้าสู่ระบบเจ้าของร้านแล้ว", 1);
      }
    });
  })();

  /* ---------- โควต้าปรับแต่ง: 1 วัน + ซื้อสิทธิ์เพิ่ม ---------- */
  const _getOrderQuota = getOrderQuota;
  window.getOrderQuota = function (entry) {
    if (!entry) return { used: 0, max: 0, left: 0, built: false, url: "", expired: false, editExpired: false, canEdit: false, siteExpireAt: 0 };
    const rec = entry.rec || {};
    const built = !!(rec.built || rec.builtUrl || +(rec.editsUsed || 0) > 0);
    const cfg = siteCfg();
    const extra = +(rec.extraQuota || 0);
    const used = +(rec.editsUsed || 0);
    // max = 1 ครั้งแรก + extra ที่ซื้อเพิ่ม (หรือจากโอน)
    const maxBase = entry.kind === "tr" ? Math.max(1, +(rec.maxEdits || 1)) : 1;
    const max = maxBase + extra;
    const left = Math.max(0, max - used);

    // หน้าต่างแก้: นับจากเวลาซื้อ (at)
    const editDeadline = cfg.editDays > 0 ? (+(rec.at || 0) + cfg.editDays * DAY_MS) : Infinity;
    const editExpired = Date.now() > editDeadline && left <= 0 ? true : (cfg.editDays > 0 && Date.now() > editDeadline && !left);

    // อายุเว็บ: นับจากตอนสร้าง (builtAt หรือ at ถ้ามี built)
    const builtAt = +(rec.builtAt || (built ? rec.at : 0) || 0);
    const siteExpireAt = cfg.siteMonths > 0 && builtAt ? builtAt + cfg.siteMonths * 30 * DAY_MS : 0;
    const siteExpired = siteExpireAt > 0 && Date.now() > siteExpireAt;

    // ยังแก้ได้ถ้า: ยังมี left และ (ยังไม่หมดวันแก้ หรือมี extraQuota เหลือ)
    const withinEditWindow = cfg.editDays <= 0 || Date.now() <= editDeadline;
    const canEdit = left > 0 && (withinEditWindow || extra > 0) && !siteExpired;

    return {
      used, max, left, built, url: rec.builtUrl || "",
      expired: siteExpired,
      editExpired: !withinEditWindow && left <= 0,
      canEdit,
      siteExpireAt,
      editDeadline: editDeadline === Infinity ? 0 : editDeadline,
      withinEditWindow
    };
  };

  /* ---------- hisUI: แสดงสถานะ + ปุ่มซื้อสิทธิ์แก้ ---------- */
  const _hisUI = hisUI;
  window.hisUI = function () {
    const cfg = siteCfg();
    const row = (o, kind) => {
      const q = getOrderQuota({ kind, rec: o });
      const status = q.expired
        ? '<span class="chip er">เว็บหมดอายุ</span>'
        : q.canEdit
          ? '<span class="chip ok">ปรับแต่งได้</span>'
          : q.built
            ? '<span class="chip">สร้างแล้ว</span>'
            : '<span class="chip er">หมดสิทธิ์แก้</span>';
      const expNote = q.siteExpireAt
        ? `<div class="mu">หมดอายุเว็บ: ${fd(q.siteExpireAt)}</div>`
        : "";
      const editNote = q.editDeadline
        ? `<div class="mu">หมดเวลาแก้ฟรี: ${fd(q.editDeadline)}</div>`
        : "";
      const actions = [];
      if (q.canEdit || (!q.built && q.left > 0 && q.withinEditWindow)) {
        actions.push(`<button class="b sm" onclick="openRealtimeTplEditor('${o.id}',${kind === "tr"})">ปรับแต่ง</button>`);
      }
      if (q.url && !q.expired) {
        actions.push(`<a class="b s sm" href="${esc(q.url)}" target="_blank" rel="noopener">เปิดเว็บ</a>`);
      }
      if ((!q.canEdit || q.editExpired) && !q.expired && cfg.reEditPrice > 0) {
        actions.push(`<button class="b sm" onclick="buyReEdit('${o.id}','${kind}')">ซื้อสิทธิ์แก้ (+${cfg.reEditPrice} เครดิต)</button>`);
      }
      return `<div class="rw"><div><b>${esc(o.name || "สินค้า")}</b>
        <div class="mu">${fd(o.at)} · ${o.price || 0} บาท · ใช้สิทธิ์ ${q.used}/${q.max}</div>
        ${editNote}${expNote}${status}
      </div><span class="ac">${actions.join("")}</span></div>`;
    };
    const own = (wal.orders || []).filter(o => o.isTpl).map(o => row(o, "own")).join("");
    const tr = (wal.transferredIn || []).map(o => row(o, "tr")).join("");
    if (!own && !tr) return "";
    return `<div class="c"><h3>เทมเพลตที่ซื้อ / ได้รับโอน</h3>${own}${tr}</div>`;
  };

  window.buyReEdit = async (oid, kind) => {
    if (!me) return say("เข้าสู่ระบบก่อน");
    const cfg = siteCfg();
    const price = cfg.reEditPrice;
    if (price <= 0) return say("ยังไม่ได้ตั้งราคาสิทธิ์แก้");
    if (+(wal.credits || 0) < price) return say("เครดิตไม่พอ (ต้องการ " + price + ")");
    try {
      const wr = D("wallets/" + me.u);
      await withTimeout(R.runTransaction(async t => {
        const ws = await t.get(wr);
        const d = compactWalletDoc(ws.exists ? ws.data() : {});
        if (d.credits < price) throw Error("เครดิตไม่พอ");
        d.credits -= price;
        if (kind === "tr") {
          d.transferredIn = d.transferredIn.map(o => o.id === oid ? { ...o, extraQuota: +(o.extraQuota || 0) + 1 } : o);
        } else {
          d.orders = d.orders.map(o => o.id === oid ? { ...o, extraQuota: +(o.extraQuota || 0) + 1 } : o);
        }
        t.set(wr, d);
      }), 15000);
      await load();
      say("ซื้อสิทธิ์ปรับแต่งเพิ่มแล้ว", 1);
      render();
    } catch (e) { say(ERR(e)); }
  };

  /* ---------- สร้างเว็บ: บันทึก builtAt + อนุญาตแก้ซ้ำถ้ามีโควต้า ---------- */
  const _rtGenerateLink = window.rtGenerateLink;
  window.rtGenerateLink = async () => {
    if (!rtState || !me) return;
    const btn = $("#rt_gen_btn");
    if (btn) btn.disabled = true;
    try {
      const entry = getOrderRecord(rtState.oid);
      if (!entry) return;
      const q = getOrderQuota(entry);
      if (q.expired) return say("เว็บนี้หมดอายุแล้ว สร้าง/แก้ไม่ได้");
      if (!q.canEdit && q.built) return say("หมดสิทธิ์ปรับแต่ง — ซื้อสิทธิ์เพิ่มได้ในประวัติ");
      if (!q.canEdit && !q.built) return say("หมดเวลาปรับแต่งแล้ว — ซื้อสิทธิ์เพิ่มได้ในประวัติ");

      const html = minifyCode(composeRealtimeHtml());
      // ฝัง meta อายุเว็บ (แสดงเตือนฝั่งลูกค้าถ้าต้องการ)
      const cfg = siteCfg();
      const expireAt = cfg.siteMonths > 0 ? Date.now() + cfg.siteMonths * 30 * DAY_MS : 0;
      const res = await createShortLink(html, rtState.title);

      const wr = D("wallets/" + me.u);
      await withTimeout(R.runTransaction(async t => {
        const ws = await t.get(wr);
        const d = compactWalletDoc(ws.exists ? ws.data() : {});
        const patch = o => o.id === rtState.oid
          ? { ...o, built: true, builtUrl: res.url, builtAt: Date.now(), editsUsed: +(o.editsUsed || 0) + 1, expireAt }
          : o;
        if (entry.kind === "own") d.orders = d.orders.map(patch);
        else d.transferredIn = d.transferredIn.map(patch);
        t.set(wr, d);
      }), 15000);

      // เก็บ snapshot โค้ดที่สร้างแล้ว
      try {
        await D("orderTpls/" + rtState.oid).set({
          u: me.u, pid: entry.rec.pid, tpl: rtState.baseTpl,
          tplFields: rtState.fields || {}, html, url: res.url, at: Date.now(), expireAt
        }, { merge: true });
      } catch (e) {}

      await load();
      const outEl = $("#rt_out");
      if (outEl) outEl.innerHTML = `<input value="${esc(res.url)}" readonly onclick="this.select()"><div class="ac" style="margin-top:6px"><button class="b sm" onclick="copyText('${esc(res.url)}','คัดลอกลิงก์แล้ว')">คัดลอกลิงก์</button><a class="b s sm" href="${esc(res.url)}" target="_blank" rel="noopener">เปิดดูเว็บ</a></div>`;
      if (btn) btn.style.display = "none";
      say("สร้าง/อัปเดตเว็บเรียบร้อย", 1);
      // รีเฟรชหน้า editor ให้สถานะใหม่
      setTimeout(() => { if (activeEditorOrderId) render(); }, 300);
    } catch (e) {
      say(ERR(e));
      if (btn) btn.disabled = false;
    }
  };

  /* ---------- ปรับ realtimeTplPageUI: ช่องครบ + คำแนะนำน่ารัก ---------- */
  const _realtimeTplPageUI = realtimeTplPageUI;
  window.realtimeTplPageUI = function () {
    // ก่อนเรียกของเดิม: บังคับเปิดช่องจาก placeholder ในโค้ดถ้ายังไม่ตั้ง
    const oid = activeEditorOrderId;
    const entry = getOrderRecord(oid);
    if (entry) {
      const tplData = getOrderTemplate(entry.rec);
      if (tplData && tplData.tpl) {
        const f = tplData.tplFields || (tplData.tplFields = {});
        const code = tplData.tpl;
        const has = (prefix) => detectPlaceholderMax(code, prefix) > 0 || new RegExp("\\{\\{\\s*" + prefix + "\\s*\\}\\}", "i").test(code);
        // ถ้ายังไม่เคยเซฟ tplFields เลย ให้เปิดตามที่มีในโค้ด
        if (f.video === undefined && has("VIDEO")) f.video = true;
        if (f.music === undefined && has("MUSIC")) f.music = true;
        if (f.color === undefined && has("COLOR")) f.color = true;
        if (f.link === undefined && has("LINK")) f.link = true;
        if (f.title === undefined && has("TITLE")) f.title = true;
        if (f.text === undefined && has("TEXT")) f.text = true;
        if (f.img === undefined && has("IMG")) f.img = true;
        // ถ้า admin ปิดชัดเจน (false) ไม่บังคับเปิด
      }
    }

    let html = _realtimeTplPageUI();
    if (!html) return html;

    // แทนที่ logic ปุ่มสร้าง: ใช้ canEdit
    const q = entry ? getOrderQuota(entry) : null;
    if (q) {
      // แทรกคำแนะนำน่ารัก
      const cfg = siteCfg();
      const guide = `<div class="cc-guide">${cfg.guideImg ? `<img src="${esc(cfg.guideImg)}" alt="" style="width:48px;height:48px;border-radius:50%;object-fit:cover;float:left;margin:0 10px 6px 0">` : ""}<b>คำแนะนำจากร้าน</b>${esc(cfg.guideText)}
        <div class="mu" style="margin-top:6px;clear:both">💡 ใส่ลิงก์ YouTube ได้ในช่องวิดีโอ/เพลง · อัปโหลดรูปแล้วลบพื้นหลังได้ · ลองขยับสติกเกอร์หลังสร้างเว็บด้วยปุ่มพื้นหลัง/สติกเกอร์</div>
      </div>`;
      html = html.replace(/<h3>[^<]*<\/h3>/, m => m + guide);

      // แสดงสถานะสิทธิ์ชัดขึ้น
      const chip = q.expired
        ? '<span class="chip er">เว็บหมดอายุแล้ว</span>'
        : q.canEdit
          ? `<span class="chip ok">เหลือสิทธิ์แก้ ${q.left} ครั้ง</span>`
          : '<span class="chip er">หมดสิทธิ์ปรับแต่ง</span>';
      html = html.replace(/<span class="chip[^"]*"[^>]*>[^<]*<\/span>/, chip);

      // ถ้าสร้างแล้วแต่ยังแก้ได้ → ปุ่มเป็น "อัปเดตเว็บ"
      if (q.built && q.canEdit) {
        html = html.replace(
          /รายการนี้สร้างเว็บไปแล้ว/,
          `ลิงก์ปัจจุบัน${q.url ? `: <a href="${esc(q.url)}" target="_blank">เปิด</a>` : ""}`
        );
        if (!html.includes("rt_gen_btn")) {
          html = html.replace(
            /<div id="rt_out"/,
            `<button class="b f" id="rt_gen_btn" onclick="rtGenerateLink()">อัปเดตเว็บอีกครั้ง</button><div id="rt_out"`
          );
        } else {
          html = html.replace(/>สร้างเว็บ</, ">อัปเดตเว็บ<");
        }
      } else if (!q.canEdit && q.built) {
        // หมดสิทธิ์: โชว์ปุ่มซื้อ
        const cfg2 = siteCfg();
        const buyBtn = cfg2.reEditPrice > 0
          ? `<button class="b f" onclick="buyReEdit('${oid}','${entry.kind}')">ซื้อสิทธิ์แก้ (+${cfg2.reEditPrice} เครดิต)</button>`
          : "";
        html = html.replace(/<button class="b f" id="rt_gen_btn"[^>]*>[^<]*<\/button>/, buyBtn);
      }
    }
    return html;
  };

  /* ---------- เปิด editor: เช็คสิทธิ์ก่อน ---------- */
  const _openRt = window.openRealtimeTplEditor;
  window.openRealtimeTplEditor = async function (oid, isTransferred) {
    const entry = getOrderRecord(oid);
    if (entry) {
      const q = getOrderQuota(entry);
      if (q.expired) return say("เว็บนี้หมดอายุแล้ว");
      if (!q.canEdit && !q.built) {
        const cfg = siteCfg();
        if (cfg.reEditPrice > 0) {
          return modal(`<h3>หมดเวลาปรับแต่งฟรีแล้ว</h3>
            <div class="mu">ซื้อสิทธิ์ปรับแต่งเพิ่มได้ในราคา ${cfg.reEditPrice} เครดิต</div>
            <button class="b f" onclick="closeM();buyReEdit('${oid}','${entry.kind}')">ซื้อสิทธิ์แก้</button>
            <button class="b s f" onclick="closeM()">ปิด</button>`);
        }
        return say("หมดเวลาปรับแต่งแล้ว");
      }
    }
    return _openRt(oid, isTransferred);
  };

  /* ---------- sanitizeOrders: เก็บ builtAt / expireAt / extraQuota ---------- */
  // compactWalletDoc เรียก sanitizeOrders อยู่แล้ว — ครอบ sanitizeOrders
  const _sanitize = sanitizeOrders;
  // sanitizeOrders ไม่ได้อยู่บน window — ต้อง monkey-patch ผ่าน compactWalletDoc
  const _compact = compactWalletDoc;
  // ไม่สามารถ reassign const ได้ — ใช้วิธีอัปเดตตอน map ใน getOrderQuota แทน (ทำแล้ว)

  /* ---------- คำแนะนำใน deco modal ---------- */
  const _decoOpen = window.decoOpen;
  window.decoOpen = async () => {
    await _decoOpen();
    const cfg = siteCfg();
    const mo = $("#mo .md");
    if (mo && cfg.guideText) {
      mo.insertAdjacentHTML("afterbegin", `<div class="cc-guide">${cfg.guideImg ? `<img src="${esc(cfg.guideImg)}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:8px">` : ""}<b>ทิปส์น่ารัก</b> ${esc(cfg.guideText)}</div>`);
    }
  };

  console.log("[enhance] โหลดระบบอายุเว็บ/สิทธิ์แก้/เจ้าของอีเมลแล้ว");
})();

/* ============================================================
   คำแนะนำลูกค้า — ลากวาง / เวลาโชว์ / ปุ่มข้าม / สติกเกอร์
   ============================================================ */
(() => {
  // ใช้ [] ทันที ไม่ค้างโหลด — ดึงจาก cache / site / firestore ทีหลัง
  let guides = [];
  let guidesReady = false;
  let guidesLoading = false;

  const cacheGet = () => {
    try {
      const raw = LS.get("guides_cache");
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  };
  const cachePut = list => {
    try { LS.set("guides_cache", JSON.stringify(list || [])); } catch (e) {}
  };

  // โหลดจาก cache ก่อนเพื่อไม่ให้หน้าขาว
  const cached = cacheGet();
  if (Array.isArray(cached)) guides = cached;

  const loadGuides = async (force) => {
    if (guidesLoading) return guides;
    if (guidesReady && !force) return guides;
    guidesLoading = true;
    try {
      // เก็บใน settings/site.guides (เขียนได้เหมือนตั้งค่าร้านอื่น)
      const s = await withTimeout(D("settings/site").get(), 6000);
      if (s.exists && Array.isArray(s.data().guides)) {
        guides = s.data().guides;
        cachePut(guides);
      } else if (!Array.isArray(guides)) {
        guides = [];
      }
      guidesReady = true;
    } catch (e) {
      // ถ้าโหลดไม่ได้ ใช้ cache / ว่าง — ไม่ค้าง
      if (!Array.isArray(guides)) guides = [];
      guidesReady = true;
      console.warn("[guides] load fail", e && e.message);
    }
    guidesLoading = false;
    return guides;
  };

  const saveGuides = async () => {
    cachePut(guides);
    try {
      await withTimeout(D("settings/site").set({ guides }, { merge: true }), 10000);
      site.guides = guides;
      say("บันทึกคำแนะนำแล้ว", 1);
      return true;
    } catch (e) {
      say("บันทึกไม่สำเร็จ: " + ERR(e) + " (เก็บในเครื่องชั่วคราวแล้ว)");
      return false;
    }
  };

  const rowHtml = () => {
    if (!guides.length) return '<div class="mu" style="padding:8px 0">ยังไม่มีคำแนะนำ กด「เพิ่ม」ด้านล่างได้เลย</div>';
    return guides.map((g, i) => {
      const trig = { enter: "ตอนเข้าเว็บ", delay: "หลังรอสักครู่", click: "ตอนแตะหน้าจอ" }[g.trigger] || (g.trigger || "enter");
      return `<div class="rw">
        <div style="display:flex;gap:10px;align-items:center;min-width:0">
          ${g.img ? `<img src="${esc(g.img)}" style="width:44px;height:44px;object-fit:contain;border-radius:8px;background:var(--bd)">` : '<div style="width:44px;height:44px;border-radius:8px;background:var(--bd);display:flex;align-items:center;justify-content:center;font-size:20px">💬</div>'}
          <div style="min-width:0"><b>${esc(String(g.text || "คำแนะนำ").slice(0, 42))}</b>
            <div class="mu">${esc(trig)} · โชว์ ${g.showAt ?? 0}s · หาย ${g.hideAfter ?? 0}s ${g.skip ? "· มีข้าม" : ""} · ${g.on === false ? "ปิดอยู่" : "เปิด"}</div>
          </div>
        </div>
        <span class="ac">
          <button class="b s sm" onclick="guideEdit(${i})">แก้</button>
          <button class="b s sm" onclick="guideToggle(${i})">${g.on === false ? "เปิด" : "ปิด"}</button>
          <button class="b d sm" onclick="guideDel(${i})">ลบ</button>
        </span>
      </div>`;
    }).join("");
  };

  PG.a_guides = ["คำแนะนำลูกค้า", () => {
    if (!isAdm()) return '<div class="c">ไม่มีสิทธิ์ — ล็อกอินด้วยอีเมลเจ้าของร้านก่อน</div>';
    // โหลดเบื้องหลัง ไม่บล็อก UI
    try {
      if (!guidesReady && !guidesLoading) loadGuides().then(() => { if (tab === "a_guides") render(); }).catch(() => {});
    } catch (e) {}
    return `<div class="c">
      <h3>คำแนะนำลูกค้า</h3>
      <div class="mu" style="margin-bottom:10px">ตั้งข้อความ / รูปสติกเกอร์ / ลากตำแหน่งบนพรีวิว / เวลาโชว์ / ปุ่มข้าม</div>
      <div id="guides_list">${rowHtml()}</div>
      <button class="b f" type="button" onclick="guideLive()">แก้บนหน้าจริง (สด)</button>
      <button class="b s f" type="button" onclick="guideEdit(-1)">+ เพิ่มคำแนะนำ</button>
      <button class="b s f" type="button" onclick="guidePreview()">ดูตัวอย่างแบบลูกค้า</button>
      <button class="b s f" type="button" onclick="guideReload()">รีเฟรชจากฐานข้อมูล</button>
      <div class="mu" style="margin-top:12px;font-size:11px">guides-v33 · รายการ ${guides.length} อัน</div>
    </div>`;
  }];

  window.guideReload = async () => {
    guidesReady = false;
    await loadGuides(true);
    render();
    say("รีเฟรชแล้ว", 1);
  };

  // แทรกเมนูแอดมิน
  const navG = window.NAV;
  window.NAV = () => {
    const g = navG();
    if (!isAdm()) return g;
    let placed = false;
    for (const grp of g) {
      if (Array.isArray(grp[1]) && /หน้าตา|ธีม|สิทธิ์/.test(String(grp[0] || ""))) {
        if (!grp[1].some(i => i[0] === "a_guides")) grp[1].push(["a_guides", "คำแนะนำลูกค้า", "chat"]);
        placed = true;
        break;
      }
    }
    if (!placed && !g.some(x => Array.isArray(x[1]) && x[1].some(i => i[0] === "a_guides"))) {
      g.splice(Math.max(0, g.length - 1), 0, ["คำแนะนำ", [["a_guides", "คำแนะนำลูกค้า", "chat"]], "chat"]);
    }
    return g;
  };

  window.guideToggle = async i => {
    if (!guides[i]) return;
    guides[i].on = guides[i].on === false;
    await saveGuides();
    render();
  };
  window.guideDel = async i => {
    if (!guides[i]) return;
    if (!confirm("ลบคำแนะนำนี้?")) return;
    guides.splice(i, 1);
    await saveGuides();
    render();
  };

  window.guideEdit = idx => {
    const isNew = idx < 0;
    const g = isNew
      ? { text: "สวัสดีค่า~ เลือกสินค้าที่ชอบได้เลยนะ 💖", img: "", x: 50, y: 68, w: 72, scale: 1, showAt: 0.5, hideAfter: 8, trigger: "enter", skip: true, on: true }
      : { ...guides[idx] };
    let draft = { ...g };

    const paint = () => {
      const bubble = $("#gd_bubble");
      if (!bubble) return;
      bubble.style.left = (draft.x || 50) + "%";
      bubble.style.top = (draft.y || 68) + "%";
      bubble.style.width = (draft.w || 72) + "%";
      bubble.style.transform = "translate(-50%,-50%) scale(" + (draft.scale || 1) + ")";
      const imgHtml = draft.img ? '<img src="' + esc(draft.img) + '" style="max-width:72px;max-height:72px;object-fit:contain;display:block;margin:0 auto 6px">' : "";
      const skipHtml = draft.skip ? '<button type="button" class="gd-skip">ข้าม</button>' : "";
      bubble.innerHTML = imgHtml + '<div class="gd-txt">' + esc(draft.text || "") + "</div>" + skipHtml;
    };

    modal(`<h3 style="margin:0 0 8px">${isNew ? "เพิ่ม" : "แก้"}คำแนะนำ</h3>
      <label class="mu">ข้อความแนะนำ</label>
      <textarea id="gd_text" rows="3">${esc(draft.text || "")}</textarea>
      <label class="mu">รูป / สติกเกอร์</label>
      <input type="file" accept="image/*" id="gd_file">
      <label class="cl">ลบพื้นหลังรูป<input type="checkbox" id="gd_rm" checked></label>
      <input id="gd_imgurl" placeholder="หรือวางลิงก์รูป https://..." value="${esc(draft.img || "")}">
      <div class="r" style="gap:8px;margin:8px 0">
        <label class="mu" style="flex:1">โชว์หลัง (วินาที)<input id="gd_show" type="number" min="0" step="0.5" value="${draft.showAt ?? 0.5}"></label>
        <label class="mu" style="flex:1">หายหลัง (วินาที, 0=ไม่หาย)<input id="gd_hide" type="number" min="0" step="0.5" value="${draft.hideAfter ?? 8}"></label>
      </div>
      <label class="mu">จังหวะโชว์</label>
      <select id="gd_trig">
        <option value="enter" ${draft.trigger === "enter" ? "selected" : ""}>ตอนเข้าเว็บ / หน้าร้าน</option>
        <option value="delay" ${draft.trigger === "delay" ? "selected" : ""}>หลังรอตามเวลาโชว์</option>
        <option value="click" ${draft.trigger === "click" ? "selected" : ""}>ตอนลูกค้าแตะหน้าจอครั้งแรก</option>
      </select>
      <label class="cl">มีปุ่ม「ข้าม」<input type="checkbox" id="gd_skip" ${draft.skip ? "checked" : ""}></label>
      <div class="mu" style="margin-top:8px">ลากฟองบนพรีวิว · ปรับซูมด้านล่าง</div>
      <label class="mu">ขนาด<input id="gd_scale" type="range" min="0.5" max="1.8" step="0.05" value="${draft.scale || 1}"></label>
      <label class="mu">ความกว้างฟอง<input id="gd_w" type="range" min="30" max="92" step="1" value="${draft.w || 72}"></label>
      <div id="gd_stage" class="gd-stage">
        <div class="gd-shop-fake">
          <div class="mu" style="padding:12px;text-align:center">พรีวิวหน้าร้าน (ลากฟองได้)</div>
          <div style="height:100px;margin:8px;border-radius:12px;background:color-mix(in srgb,var(--ac) 12%,var(--bg))"></div>
          <div style="height:70px;margin:8px;border-radius:12px;background:var(--bd)"></div>
        </div>
        <div id="gd_bubble" class="gd-bubble"></div>
      </div>
      <button class="b f" id="gd_save">บันทึก</button>
      <button class="b s f" onclick="closeM()">ยกเลิก</button>`, "wide");

    paint();

    const sync = () => {
      draft.text = $("#gd_text") ? $("#gd_text").value : draft.text;
      const url = $("#gd_imgurl") ? safeUrl($("#gd_imgurl").value) : "";
      if (url) draft.img = url;
      draft.showAt = $("#gd_show") ? +$("#gd_show").value : draft.showAt;
      draft.hideAfter = $("#gd_hide") ? +$("#gd_hide").value : draft.hideAfter;
      draft.trigger = $("#gd_trig") ? $("#gd_trig").value : draft.trigger;
      draft.skip = $("#gd_skip") ? $("#gd_skip").checked : draft.skip;
      draft.scale = $("#gd_scale") ? +$("#gd_scale").value : draft.scale;
      draft.w = $("#gd_w") ? +$("#gd_w").value : draft.w;
      paint();
    };
    ["gd_text", "gd_imgurl", "gd_show", "gd_hide", "gd_trig", "gd_skip", "gd_scale", "gd_w"].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", sync);
      el.addEventListener("change", sync);
    });

    const fileEl = $("#gd_file");
    if (fileEl) fileEl.addEventListener("change", async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        draft.img = await pic(f, 320, !!($("#gd_rm") && $("#gd_rm").checked));
        if ($("#gd_imgurl")) $("#gd_imgurl").value = "";
        paint();
        say("ใส่รูปแล้ว", 1);
      } catch (err) { say("อัปโหลดรูปไม่สำเร็จ"); }
    });

    const bubble = $("#gd_bubble");
    const stage = $("#gd_stage");
    let drag = null;
    if (bubble && stage) {
      bubble.addEventListener("pointerdown", ev => {
        ev.preventDefault();
        const t = ev.touches ? ev.touches[0] : ev;
        drag = { x: t.clientX, y: t.clientY, ox: draft.x || 50, oy: draft.y || 68 };
        try { bubble.setPointerCapture(ev.pointerId); } catch (e) {}
      });
      const move = ev => {
        if (!drag) return;
        const t = ev.touches ? ev.touches[0] : ev;
        const r = stage.getBoundingClientRect();
        draft.x = Math.max(8, Math.min(92, drag.ox + (t.clientX - drag.x) / r.width * 100));
        draft.y = Math.max(8, Math.min(92, drag.oy + (t.clientY - drag.y) / r.height * 100));
        paint();
      };
      const up = () => { drag = null; };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      const saveBtn = $("#gd_save");
      if (saveBtn) saveBtn.onclick = async () => {
        sync();
        draft.on = true;
        if (isNew) guides.push(draft);
        else guides[idx] = draft;
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        await saveGuides();
        closeM();
        render();
      };
    }
  };

  /* ---- แสดงฝั่งลูกค้า ---- */
  let guideShownKey = "";
  const hideGuideOverlay = () => document.querySelectorAll(".guide-ov").forEach(el => el.remove());
  window.guideSkip = () => {
    hideGuideOverlay();
    try { sessionStorage.setItem("guide_skip_" + guideShownKey, "1"); } catch (e) {}
  };

  const showGuideItem = g => {
    if (!g) return;
    const key = (g.text || "").slice(0, 24) + "_" + (g.showAt || 0) + "_" + (g.x || 0);
    guideShownKey = key;
    try { if (sessionStorage.getItem("guide_skip_" + key)) return; } catch (e) {}

    const ov = document.createElement("div");
    ov.id = "guide_ov";
    ov.className = "guide-ov";
    const imgHtml = g.img ? '<img src="' + esc(g.img) + '" alt="" class="guide-img">' : "";
    const skipHtml = g.skip !== false ? '<button type="button" class="gd-skip" onclick="guideSkip()">ข้าม</button>' : "";
    ov.innerHTML = '<div class="gd-bubble live" style="left:' + (+g.x || 50) + '%;top:' + (+g.y || 68) + '%;width:' + (+g.w || 72) + '%;transform:translate(-50%,-50%) scale(' + (+g.scale || 1) + ')">' +
      imgHtml + '<div class="gd-txt">' + esc(g.text || "") + "</div>" + skipHtml + "</div>";
    ov.style.zIndex = "2147483000";
    ov.style.pointerEvents = "none";
    document.body.appendChild(ov);
    ov.querySelectorAll(".gd-bubble").forEach(x => x.style.pointerEvents = "auto");
    const hideMs = (+g.hideAfter || 0) * 1000;
    if (hideMs > 0) setTimeout(() => { if (ov.parentNode) ov.remove(); }, hideMs);
  };

  const runGuidesForShop = async () => {
    return; // ใช้ตัวแสดงตามหน้าด้านล่างแทน
    if (isAdm() || activeEditorOrderId || document.body.classList.contains("view")) return;
    if (tab && tab !== "shop" && tab !== "") return;
    await loadGuides();
    const list = guides.filter(g => g.on !== false);
    list.forEach(g => {
      const delay = Math.max(0, +(g.showAt || 0)) * 1000;
      if (g.trigger === "click") {
        const once = () => {
          document.removeEventListener("pointerdown", once, true);
          setTimeout(() => showGuideItem(g), delay);
        };
        document.addEventListener("pointerdown", once, true);
      } else {
        setTimeout(() => showGuideItem(g), delay);
      }
    });
  };

  /* ---- คำแนะนำ: ข้อความล้วน สติกเกอร์ ลิงก์ และเล่นเป็นช็อต ---- */
  const curPage = () => document.getElementById("cce") ? "editor" : viewProdId ? "product" : (tab || "shop");
  let lastPage = "", edit = null, run = 0;
  const seen = new WeakSet(); // คำแนะนำที่ลูกค้าเห็นแล้ว (ล้างเองเมื่อเข้าเว็บใหม่)
  const shotOf = g => +g.shot || 1;
  const curPid = () => (document.getElementById("cce") ? window.ccEdPid() : viewProdId) || "";
  const fits = (g, id) => !(g.pids && g.pids.length) || !id || g.pids.includes(id);
  const href = u => { u = String(u || "").trim(); return !u ? "" : /^https?:\/\//i.test(u) ? u : /^[\w-]+(\.[\w-]+)+([\/?#].*)?$/.test(u) ? "https://" + u : ""; };
  const igBox = g => {
    const c = /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : "#111111";
    const base = "display:inline-block;padding:4px 12px;border-radius:10px;";
    return g.style === "white" ? base + "background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.15)" : g.style === "color" ? base + "background:" + c : g.style === "glass" ? base + "background:rgba(0,0,0,.5)" : "";
  };
  const textColor = g => {
    const c = /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : "#111111";
    if (g.style === "glass") return "#ffffff";
    if (g.style !== "color") return c;
    return parseInt(c.slice(1, 3), 16) * .299 + parseInt(c.slice(3, 5), 16) * .587 + parseInt(c.slice(5), 16) * .114 > 160 ? "#111111" : "#ffffff";
  };
  const makeItem = (g, cls) => {
    const el = document.createElement("div");
    el.className = cls;
    const stuck = curPage() !== "editor";
    const top = !stuck ? (g.y || 40) + "%" : (g.py != null ? g.py : (g.y || 40) / 100 * innerHeight) + "px";
    el.style.cssText = "position:" + (stuck ? "absolute" : "fixed") + ";z-index:2147483100;box-sizing:border-box;text-align:center;width:max-content;max-width:" + (g.w || 80) + "vw;left:" + (g.x || 50) + "%;top:" + top + ";transform:translate(-50%,-50%) scale(" + (g.scale || 1) + ") rotate(" + (g.tilt === "auto" ? ((g.x || 50) < 50 ? -10 : 10) : (+g.rot || 0)) + "deg)";
    const paint = g.rain && g.style !== "color" && g.style !== "glass" ? "background:linear-gradient(90deg,#ff3b30,#ff9500,#ffcc00,#34c759,#007aff,#af52de);-webkit-background-clip:text;background-clip:text;color:transparent" : "color:" + textColor(g) + ";text-shadow:" + (g.glow ? "0 0 6px #fff,0 0 12px #ffd54a" : "none");
    const inner = (g.img ? '<img src="' + esc(g.img) + '" draggable="false" style="max-width:110px;max-height:110px;display:block;margin:auto' + (g.flip ? ";transform:scaleX(-1)" : "") + '">' : "") +
      (g.text ? '<div style="' + igBox(g) + '"><div style="font-size:20px;line-height:1.5;white-space:pre-wrap;font-weight:' + (g.bold ? 800 : 500) + ";" + paint + (href(g.url) ? ";text-decoration:underline" : "") + '">' + esc(g.text) + "</div></div>" : "");
    el.innerHTML = cls === "gd-shot" && href(g.url) ? '<a href="' + esc(href(g.url)) + '" target="_blank" rel="noopener" style="display:block;color:inherit">' + inner + "</a>" : inner;
    return el;
  };
  const clearShots = () => { run++; document.querySelectorAll(".gd-shot,#gd_nav").forEach(el => el.remove()); };
  const showShots = (list, once) => {
    clearShots();
    const me0 = run, nums = [...new Set(list.map(shotOf))].sort((a, b) => a - b);
    const step = n => {
      document.querySelectorAll(".gd-shot,#gd_nav").forEach(el => el.remove());
      if (me0 !== run || n >= nums.length) return;
      list.filter(g => shotOf(g) === nums[n]).forEach(g => setTimeout(() => {
        if (me0 !== run || nav.parentNode === null) return;
        const el = makeItem(g, "gd-shot"); document.body.appendChild(el);
        if (once) list.forEach(x => seen.add(x));
        el.style.cursor = "pointer";
        el.addEventListener("click", () => setTimeout(clearShots, 0)); // แตะแล้วหายทั้งชุด
        if (+g.hideAfter > 0) setTimeout(() => el.remove(), g.hideAfter * 1000);
      }, Math.max(0, +g.showAt || 0) * 1000));
      const nav = document.createElement("div");
      nav.id = "gd_nav";
      nav.style.cssText = "position:fixed;left:12px;bottom:calc(" + (curPage() === "editor" ? 84 : 12) + "px + env(safe-area-inset-bottom,0px));z-index:2147483150;display:flex;gap:6px";
      const plain = "background:none;border:0;padding:10px 6px;font:500 15px inherit;font-family:inherit;text-decoration:underline;text-underline-offset:4px;color:inherit;text-shadow:0 0 4px var(--bg,#fff)";
      nav.innerHTML = '<button style="' + plain + '">' + (n < nums.length - 1 ? "ถัดไป " + (n + 1) + "/" + nums.length : "เข้าใจแล้ว") + '</button><button style="' + plain + ';opacity:.55">ข้าม</button>';
      nav.children[0].onclick = () => step(n + 1);
      nav.children[1].onclick = clearShots;
      document.body.appendChild(nav);
    };
    step(0);
  };
  window.guidePreview = async () => {
    await loadGuides();
    const list = guides.filter(g => g.on !== false && (g.page || "shop") === "shop");
    if (!list.length) return say("ยังไม่มีคำแนะนำของหน้าร้าน");
    showShots(list);
  };
  setInterval(async () => {
    const pg = curPage();
    const id = curPid(), key = pg + "|" + id;
    if (edit || isAdm() || key === lastPage) return;
    lastPage = key; clearShots();
    try { await loadGuides(); } catch (e) { return; }
    const list = guides.filter(g => g.on !== false && (g.page || "shop") === pg && fits(g, id) && !seen.has(g));
    if (list.length && curPage() === pg) showShots(list, true);
  }, 700);

  const paintLive = () => {
    document.querySelectorAll(".gd-live").forEach(el => el.remove());
    edit.list.forEach((g, i) => {
      if ((g.page || "shop") !== edit.page || shotOf(g) !== edit.shot || !fits(g, curPid())) return;
      const el = makeItem(g, "gd-live");
      el.style.touchAction = "none";
      el.style.outline = i === edit.sel ? "2px dashed #e5243b" : "none";
      el.onpointerdown = ev => {
        ev.preventDefault(); edit.sel = i; el.setPointerCapture(ev.pointerId); fill();
        el.style.outline = "2px dashed #e5243b";
        el.onpointermove = m => {
          g.x = Math.max(5, Math.min(95, m.clientX / innerWidth * 100));
          g.y = Math.max(5, Math.min(95, m.clientY / innerHeight * 100));
          g.py = Math.max(10, Math.round(m.pageY));
          el.style.left = g.x + "%"; el.style.top = curPage() === "editor" ? g.y + "%" : g.py + "px";
        };
        el.onpointerup = () => { el.onpointermove = null; paintLive(); };
      };
      document.body.appendChild(el);
    });
  };
  const fill = () => {
    const g = edit.list[edit.sel] || {};
    $("#gl_text").value = g.text || ""; $("#gl_url").value = g.url || "";
    document.querySelectorAll(".gl_p").forEach(c => c.checked = (g.pids || []).includes(c.value)); $("#gl_size").value = g.scale || 1; $("#gl_color").value = g.color || "#111111";
    ["rain", "bold", "glow", "flip"].forEach(k => $("#gl_" + k).checked = !!g[k]);
    $("#gl_in").value = g.showAt || 0; $("#gl_out").value = g.hideAfter || 0;
    $("#gl_style").value = g.style || ""; $("#gl_tilt").value = g.tilt || ""; $("#gl_rot").value = g.rot || 0;
  };
  const go = pg => {
    edit.page = pg; edit.sel = -1;
    const ed0 = document.getElementById("cce"); if (ed0 && pg !== "editor") ed0.remove();
    const p = products.find(x => x.id === edit.prod) || products[0];
    if (pg === "product" || pg === "editor") {
      if (!p) return say("ยังไม่มีสินค้า");
      if (pg === "editor") ccStart(p.id); else { goT("shop"); viewProdId = p.id; render(); }
    } else { viewProdId = null; goT(pg); }
    closeM(); fill(); paintLive();
  };
  const endLive = () => {
    edit = null; lastPage = "";
    document.querySelectorAll(".gd-live,#gl_bar").forEach(el => el.remove());
    const ed0 = document.getElementById("cce"); if (ed0) ed0.remove();
    viewProdId = null; goT("shop");
  };
  window.guideLive = async () => {
    await loadGuides(); clearShots();
    edit = { list: guides.map(g => ({ ...g })), page: "shop", shot: 1, sel: -1 };
    const pages = [["shop", "หน้าร้าน"], ["product", "หน้าสินค้า"], ["editor", "หน้าแต่งเว็บ"], ...CT().filter(k => k !== "shop" && PG[k]).map(k => [k, PG[k][0]])];
    const bar = document.createElement("div");
    bar.id = "gl_bar";
    bar.style.cssText = "position:fixed;left:0;right:0;bottom:0;max-height:46vh;overflow:auto;z-index:2147483200;background:var(--bg,#fff);border-top:2px solid var(--bd,#ddd);padding:8px 10px calc(8px + env(safe-area-inset-bottom,0px))";
    const row = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0">';
    bar.innerHTML = row + '<button class="b s sm" id="gl_hide">ย่อ/ขยาย</button><button class="b sm" id="gl_save">บันทึก</button><button class="b s sm" id="gl_x">ออก</button></div><div id="gl_body">' +
      row + '<select id="gl_page">' + pages.map(x => '<option value="' + x[0] + '">' + esc(x[1]) + "</option>").join("") + '</select><select id="gl_shot">' + [1, 2, 3, 4, 5, 6, 7, 8].map(n => '<option value="' + n + '">ช็อต ' + n + "</option>").join("") + "</select></div>" +
      row + 'ดูบนสินค้า <select id="gl_prod">' + products.map(p => '<option value="' + p.id + '">' + esc(p.name) + "</option>").join("") + '</select></div><details><summary>ใช้กับสินค้าไหน (ไม่ติ๊ก = ทุกสินค้า)</summary>' + products.map(p => '<label style="display:block"><input class="gl_p" type="checkbox" value="' + p.id + '"> ' + esc(p.name) + "</label>").join("") + "</details>" +
      '<textarea id="gl_text" rows="2" placeholder="ข้อความแนะนำ" style="font-size:16px;width:100%"></textarea><input id="gl_url" placeholder="ลิงก์เว็บ (ไม่ใส่ก็ได้)" style="font-size:16px;width:100%">' +
      row + 'สี <input id="gl_color" type="color"><label><input id="gl_rain" type="checkbox"> สีรุ้ง</label><label><input id="gl_bold" type="checkbox"> หนา</label><label><input id="gl_glow" type="checkbox"> เรืองแสง</label></div><input id="gl_size" type="range" min="0.5" max="2.5" step="0.05" style="width:100%">' +
      row + 'โชว์หลัง <input id="gl_in" type="number" inputmode="decimal" min="0" step="0.5" style="width:80px;font-size:16px"> วิ · ค้างไว้ <input id="gl_out" type="number" inputmode="decimal" min="0" step="0.5" style="width:80px;font-size:16px"> วิ (0 = จนกว่าจะแตะ)</div>' +
      row + 'แบบข้อความ <select id="gl_style"><option value="">ธรรมดา</option><option value="white">IG พื้นขาว</option><option value="color">IG พื้นสี</option><option value="glass">IG พื้นดำใส</option></select></div>' +
      row + 'การเอียง <select id="gl_tilt"><option value="">หมุนเอง</option><option value="auto">เอียงตามฝั่งซ้าย/ขวา</option></select><label><input id="gl_flip" type="checkbox"> กลับด้านรูป</label></div>' +
      'หมุน <input id="gl_rot" type="range" min="-180" max="180" step="1" style="width:100%">' +
      row + '<button class="b s sm" id="gl_add">+ ข้อความ</button><button class="b s sm" id="gl_lib">+ สติกเกอร์ในร้าน</button><button class="b s sm" id="gl_up">+ อัปโหลด</button><button class="b s sm" id="gl_cut">ลบพื้นหลัง</button><button class="b s sm" id="gl_del">ลบ</button></div><div id="gl_stk" style="display:flex;gap:8px;overflow-x:auto"></div><input id="gl_file" type="file" accept="image/*" hidden></div>';
    document.body.appendChild(bar);
    const add = o => {
      edit.list.push({ py: Math.round(scrollY + innerHeight * .3), pids: [], text: "", img: "", url: "", color: "#111111", x: 50, y: 35, w: 80, scale: 1, showAt: 0, hideAfter: 0, on: true, page: edit.page, shot: edit.shot, ...o });
      edit.sel = edit.list.length - 1; fill(); paintLive();
    };
    const set = (k, v) => { const g = edit.list[edit.sel]; if (!g) return say("แตะเลือกข้อความหรือสติกเกอร์ก่อน"); g[k] = v; paintLive(); };
    $("#gl_hide").onclick = () => { const b = $("#gl_body"); b.hidden = !b.hidden; };
    $("#gl_page").onchange = e => go(e.target.value);
    $("#gl_prod").onchange = e => { edit.prod = e.target.value; go(edit.page); };
    document.querySelectorAll(".gl_p").forEach(c => c.onchange = () => set("pids", [...document.querySelectorAll(".gl_p:checked")].map(x => x.value)));
    $("#gl_shot").onchange = e => { edit.shot = +e.target.value; edit.sel = -1; fill(); paintLive(); };
    ["text", "url", "color"].forEach(k => $("#gl_" + k).oninput = e => set(k, e.target.value));
    ["rain", "bold", "glow", "flip"].forEach(k => $("#gl_" + k).onchange = e => set(k, e.target.checked));
    $("#gl_size").oninput = e => set("scale", +e.target.value);
    $("#gl_in").oninput = e => set("showAt", Math.max(0, +e.target.value || 0));
    $("#gl_out").oninput = e => set("hideAfter", Math.max(0, +e.target.value || 0));
    $("#gl_style").onchange = e => set("style", e.target.value);
    $("#gl_tilt").onchange = e => set("tilt", e.target.value);
    $("#gl_rot").oninput = e => { $("#gl_tilt").value = ""; set("tilt", ""); set("rot", +e.target.value); };
    $("#gl_add").onclick = () => add({ text: "ข้อความแนะนำ" });
    $("#gl_lib").onclick = async () => {
      const box = $("#gl_stk"), list = await window.decoStickers();
      box.innerHTML = "";
      if (!list.length) return say("ยังไม่มีสติกเกอร์รูปในร้าน");
      list.forEach(x => {
        const i = document.createElement("img");
        i.src = x.url; i.style.cssText = "width:56px;height:56px;object-fit:contain;flex:none";
        i.onclick = () => { add({ img: x.url }); box.innerHTML = ""; };
        box.appendChild(i);
      });
    };
    $("#gl_up").onclick = () => $("#gl_file").click();
    $("#gl_file").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { add({ img: await pic(f, 240, true) }); } catch (x) { say("อัปโหลดรูปไม่สำเร็จ"); }
      e.target.value = "";
    };
    $("#gl_cut").onclick = () => {
      const g = edit.list[edit.sel];
      if (!g || !g.img) return say("เลือกสติกเกอร์ก่อน");
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.onload = () => {
        try {
          const k = Math.min(1, 240 / Math.max(i.width, i.height)), c = document.createElement("canvas");
          c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
          c.getContext("2d").drawImage(i, 0, 0, c.width, c.height);
          cut(c, 90); g.img = c.toDataURL("image/png"); paintLive();
        } catch (x) { say("ลบพื้นหลังรูปนี้ไม่ได้"); }
      };
      i.onerror = () => say("เปิดรูปไม่ได้");
      i.src = g.img;
    };
    $("#gl_del").onclick = () => { if (edit.sel < 0) return; edit.list.splice(edit.sel, 1); edit.sel = -1; fill(); paintLive(); };
    $("#gl_save").onclick = async () => {
      if (JSON.stringify(edit.list).length > 700000) return say("สติกเกอร์ใหญ่รวมกันเกินไป ลบบางอันก่อน");
      try { guides.splice(0, guides.length, ...edit.list); await saveGuides(); say("บันทึกแล้ว", 1); } catch (x) { say(ERR(x)); }
    };
    $("#gl_x").onclick = endLive;
    go("shop");
  };

  const rGuide = window.render;
  window.render = () => {
    rGuide();
    if (!isAdm() && (tab === "shop" || tab === "") && !viewProdId && !activeEditorOrderId) {
      if (!window.__guideRan) {
        window.__guideRan = 1;
        setTimeout(runGuidesForShop, 500);
      }
    }
  };

  const goG = window.goT;
  window.goT = k => {
    if (k === "shop") window.__guideRan = 0;
    hideGuideOverlay();
    return goG(k);
  };

  // โหลดเงียบ ๆ ตอนเริ่ม
  setTimeout(() => { loadGuides().catch(() => {}); }, 800);

  console.log("[guides] ระบบคำแนะนำลูกค้าพร้อม");
})();


/* ===== ตัวเลขแจ้งเตือนแชท + แจ้งเครดิตเข้าเต็มจอ ===== */
(() => {
  if (!OK) return;
  const read = k => { try { return JSON.parse(LS.get(k) || "{}") || {}; } catch (e) { return {}; } };
  let msgs = [], who = "", stop = null;
  const meKey = () => me ? (isAdm() ? "admin" : me.u) : "";
  const unread = () => {
    const seen = read("seen_" + who);
    return msgs.filter(x => (who === "admin" ? x.from !== "admin" : x.from === "admin") && x.at > (seen[x.u] || 0));
  };
  const paint = () => {
    const b = document.getElementById("cb"), r = b && b.getBoundingClientRect();
    let d = document.getElementById("nbadge");
    const n = unread().length;
    if (!n || !r || !r.width) { if (d) d.remove(); return; }
    if (!d) {
      d = document.createElement("span"); d.id = "nbadge";
      d.style.cssText = "position:fixed;z-index:2147483000;min-width:26px;height:26px;padding:0 6px;box-sizing:border-box;border-radius:13px;background:#ff3b30;border:2px solid #fff;color:#fff;font:700 13px/22px system-ui;text-align:center;pointer-events:none";
      document.body.appendChild(d);
    }
    d.textContent = n > 99 ? "99+" : String(n);
    d.style.left = (r.right - 24) + "px"; d.style.top = (r.top - 4) + "px";
  };
  const watch = () => {
    const k = meKey(); if (k === who) return;
    if (stop) stop();
    stop = null; msgs = []; who = k; if (!k) return;
    const q = k === "admin" ? C("chat") : C("chat").where("u", "==", k);
    stop = q.onSnapshot(s => { msgs = s.docs.map(d => d.data()); paint(); }, () => {});
  };
  const oldOpen = window.chatOpen;
  window.chatOpen = async u => {
    watch();
    const seen = read("seen_" + who);
    seen[u] = Math.max(Date.now(), ...msgs.filter(x => x.u === u).map(x => x.at));
    LS.set("seen_" + who, JSON.stringify(seen));
    paint();
    return oldOpen(u);
  };

  const popup = (got, total) => {
    const old = document.getElementById("crpop"); if (old) old.remove();
    const el = document.createElement("div"); el.id = "crpop";
    el.style.cssText = "position:fixed;inset:0;z-index:2147483600;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:rgba(20,16,70,.96);color:#fff;text-align:center;padding:24px";
    el.innerHTML = `<div style="font-size:72px">🎉</div><div style="font-size:30px;font-weight:700">ได้รับ ${+got} เครดิต</div><div>ตอนนี้คุณมีทั้งหมด ${+total} เครดิต</div><button class="b" style="min-width:200px">รับทราบ</button>`;
    el.querySelector("button").onclick = () => el.remove();
    document.body.appendChild(el);
  };
  let busy = false;
  const checkCredit = async () => {
    const u = loginAuth().currentUser; if (!u || busy || document.hidden) return;
    busy = true;
    try {
      const f = new FormData(); f.append("idToken", await u.getIdToken());
      const r = await (await fetch(SLIP_API + "/me", { method: "POST", body: f })).json();
      if (r.ok) {
        const n = +r.credits || 0, k = "credit_seen_" + u.uid, last = +(LS.get(k) || 0);
        LS.set(k, String(n));
        if (n > last) popup(n - last, n);
      }
    } catch (e) {}
    busy = false;
  };
  loginAuth().onAuthStateChanged(() => setTimeout(checkCredit, 1500));
  document.addEventListener("visibilitychange", checkCredit);
  setInterval(checkCredit, 60000);
  setInterval(() => { watch(); paint(); }, 1500);
})();

/* ===== เลือกไฟล์โค้ดมาใส่ช่องวางโค้ด ===== */
setInterval(() => {
  document.querySelectorAll("textarea.code-area, #ct_code").forEach(t => {
    if (t.dataset.pick) return;
    t.dataset.pick = 1;
    const f = document.createElement("input");
    f.type = "file"; f.accept = ".html,.htm,.txt,.js,.css,text/*";
    f.onchange = async () => {
      if (!f.files[0]) return;
      t.value = await f.files[0].text();
      t.dispatchEvent(new Event("input", { bubbles: true }));
      say("ใส่โค้ดจากไฟล์แล้ว", 1);
    };
    const at = t.closest(".ed") || t;
    at.parentNode.insertBefore(f, at);
  });
}, 700);
