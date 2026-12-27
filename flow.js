// ทำเว็บเซอร์ไพรส์: ลองแต่งฟรี > ดูตัวอย่าง > จ่ายด้วยเครดิต > ได้ลิงก์ + QR
// ต้องโหลดหลัง app.js
(() => {
  const PLANS = [{ d: 30, n: "1 เดือน", p: 60 }, { d: 365, n: "1 ปี", p: 140 }, { d: 730, n: "2 ปี", p: 190 }]; // แก้ราคาได้
  const PER_PAGE = 10;
  const THEMES = {
    "กลางคืน": ["#1d1b38", "#f3f0ff", "#ffd166"],
    "ซากุระ": ["#ffe3ec", "#4a1f33", "#d6336c"],
    "ทะเล": ["#dff4f5", "#0c3b44", "#0f766e"]
  };
  let S = { theme: "ซากุระ", to: "", code: "", msg: "", end: "", photos: [], plan: 1 };
  try { Object.assign(S, JSON.parse(LS.get("mkdraft") || "{}")); } catch (e) {}
  const save = () => { try { LS.set("mkdraft", JSON.stringify(S)); } catch (e) {} };

  const pages = () => {
    const p = [`<h1>ถึง ${esc(S.to || "คนสำคัญ")}</h1><p>มีบางอย่างอยากให้ดู</p><button onclick="go()">เปิดซอง</button>`];
    if (S.code) p.push(`<h2>ใส่รหัสของเรา</h2><input id="k"><p id="m"></p><button onclick="chk()">ปลดล็อก</button>`);
    if (S.msg) p.push(`<p class="t">${esc(S.msg)}</p><button onclick="go()">ต่อไป</button>`);
    S.photos.forEach(u => p.push(`<img src="${esc(u)}" alt=""><button onclick="go()">ต่อไป</button>`));
    p.push(`<h2 class="t">${esc(S.end || "รักนะ")}</h2>`);
    return p;
  };
  const build = () => {
    const [bg, tx, ac] = THEMES[S.theme] || THEMES["ซากุระ"];
    const code = JSON.stringify(S.code.trim()).replace(/</g, "\\u003c");
    return `<!DOCTYPE html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>เซอร์ไพรส์</title><style>body{margin:0;background:${bg};color:${tx};font:18px/1.7 system-ui;text-align:center}section{display:none;min-height:100vh;padding:24px;box-sizing:border-box;flex-direction:column;justify-content:center;align-items:center;gap:14px}section.on{display:flex}.t{white-space:pre-wrap}img{max-width:100%;max-height:70vh;border:8px solid #fff;transform:rotate(-1.5deg)}button,input{font:inherit;padding:10px 26px;border-radius:30px;border:2px solid ${ac}}button{background:${ac};color:${bg}}</style><body>${pages().map((h, i) => `<section class="${i ? "" : "on"}">${h}</section>`).join("")}<script>var i=0,s=document.querySelectorAll("section");function go(){if(i<s.length-1){s[i].className="";s[++i].className="on"}}function chk(){document.getElementById("k").value.trim()===${code}?go():document.getElementById("m").textContent="ยังไม่ใช่ ลองอีกที"}<\/script></body></html>`;
  };
  const price = () => pages().length * PER_PAGE + PLANS[S.plan].p;

  const st = document.createElement("style");
  st.textContent = `#mkbtn{position:fixed;right:14px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:50;border:0;border-radius:30px;padding:12px 18px;background:var(--ac);color:var(--ac2);font:600 15px inherit}body.view #mkbtn{display:none}
#mk{position:fixed;inset:0;z-index:60;overflow:auto;background:var(--bg);color:var(--tx);padding:calc(env(safe-area-inset-top,0px) + 14px) 16px 40px}#mk>div{max-width:480px;margin:auto}#mk input,#mk textarea,#mk select,#mk button{width:100%;margin:6px 0;padding:10px;border:1px solid var(--bd);border-radius:10px;font:inherit;background:var(--bg);color:var(--tx)}#mk .go{background:var(--ac);color:var(--ac2)}#mk iframe{width:100%;height:480px;border:1px solid var(--bd);border-radius:18px}#mkqr{display:flex;justify-content:center;padding:16px;background:#fff}`;
  document.head.appendChild(st);
  const btn = document.createElement("button");
  btn.id = "mkbtn"; btn.textContent = "ทำเว็บเซอร์ไพรส์";
  document.body.appendChild(btn);

  btn.onclick = () => {
    const o = document.createElement("div"); o.id = "mk";
    const field = (k, label, tag = "input") => `<label>${label}<${tag} data-k="${k}" maxlength="600" ${tag === "input" ? `value="${esc(S[k])}">` : `rows="4">${esc(S[k])}</textarea>`}</label>`;
    o.innerHTML = `<div><button id="x">ปิด (ร่างถูกเก็บไว้)</button><h2>แต่งเว็บของคุณ ลองได้ฟรี</h2>
      <select data-k="theme">${Object.keys(THEMES).map(t => `<option ${t === S.theme ? "selected" : ""}>${t}</option>`).join("")}</select>
      ${field("to", "ส่งถึง")}${field("code", "รหัสลับ (เว้นว่างได้)")}${field("msg", "ข้อความ", "textarea")}
      <label>รูปของเรา (สูงสุด 5 รูป)<input id="ph" type="file" accept="image/*" multiple></label><button id="clr">ลบรูปทั้งหมด</button>
      ${field("end", "คำลงท้าย")}
      <iframe id="pv" sandbox="allow-scripts" title="ตัวอย่าง"></iframe>
      <select data-k="plan">${PLANS.map((p, i) => `<option value="${i}" ${i === S.plan ? "selected" : ""}>เว็บอยู่ ${p.n}</option>`).join("")}</select>
      <button class="go" id="pay"></button><p id="note"></p><div id="out"></div></div>`;
    document.body.appendChild(o);
    const q = s => o.querySelector(s);
    const note = t => { q("#note").textContent = t; };
    const refresh = () => {
      save(); q("#pv").srcdoc = build();
      q("#pay").textContent = `สร้างลิงก์ ${pages().length} หน้า ใช้ ${price()} เครดิต`;
    };
    o.addEventListener("change", async e => {
      const k = e.target.dataset.k;
      if (k) S[k] = k === "plan" ? +e.target.value : e.target.value;
      if (e.target.id === "ph") {
        try {
          for (const f of [...e.target.files].slice(0, 5 - S.photos.length)) S.photos.push(await pic(f, 640));
        } catch (x) { note("อ่านรูปไม่ได้ ลองรูปอื่น"); }
      }
      refresh();
    });
    q("#x").onclick = () => o.remove();
    q("#clr").onclick = () => { S.photos = []; refresh(); };
    q("#pay").onclick = async () => {
      if (!me) { o.remove(); return authUI(0); }
      if (!OK) return note("เชื่อมต่อฐานข้อมูลไม่ได้");
      const html = build(), cost = price(), plan = PLANS[S.plan];
      if (new Blob([html]).size > 900000) return note("รูปใหญ่เกินไป ลดจำนวนรูป");
      if (!confirm(`ใช้ ${cost} เครดิต สร้างลิงก์อายุ ${plan.n}?`)) return;
      const id = shortId() + shortId(), url = location.origin + location.pathname + "#p=" + id;
      const expireAt = Date.now() + plan.d * 864e5;
      let short = false;
      q("#pay").disabled = true; note("กำลังสร้าง...");
      try {
        await withTimeout(R.runTransaction(async t => {
          short = false;
          const wr = D("wallets/" + me.u), ws = await t.get(wr);
          const d = compactWalletDoc(ws.exists ? ws.data() : {});
          if (d.credits < cost) { short = true; throw Error("ยอดเงินไม่พอ"); }
          const ord = { id: rs(), name: "เว็บเซอร์ไพรส์", price: cost, at: Date.now(), pid: "surprise", isTpl: false, built: true, builtUrl: url, expireAt };
          t.set(wr, { credits: d.credits - cost, orders: [...d.orders, ord].slice(-200), editQuota: d.editQuota, transferredIn: d.transferredIn });
          t.set(D("shares/" + id), { html, title: "เซอร์ไพรส์", at: Date.now(), expireAt });
        }), 15000);
      } catch (e) {
        q("#pay").disabled = false;
        if (short) { o.remove(); return goTopUpInsufficient(); }
        return note("สร้างไม่สำเร็จ: " + e.message);
      }
      note("เสร็จแล้ว หมดอายุ " + fd(expireAt));
      q("#out").innerHTML = `<input readonly value="${esc(url)}" onclick="this.select()"><select id="qc"><option value="#000000">QR สีดำ</option><option value="#a8124a">QR สีชมพูเข้ม</option><option value="#0f766e">QR สีเขียว</option></select><div id="mkqr"></div>`;
      const draw = c => { q("#mkqr").innerHTML = ""; new QRCode(q("#mkqr"), { text: url, width: 220, height: 220, colorDark: c }); };
      draw("#000000"); q("#qc").onchange = e => { e.stopPropagation(); draw(e.target.value); };
      try { await load(); } catch (e) {}
    };
    refresh();
  };
})();
