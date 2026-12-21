@property --a{syntax:"<angle>";initial-value:0deg;inherits:false}
:root{--bg:#fafaf8;--tx:#161616;--mu:#7b7b76;--bd:#e6e6e1;--ac:#0f766e;--ac2:#fff;--ok:#15803d;--er:#c62828;--cbd:#0f766e;--logosz:28px;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px)}
html{scroll-padding-top:env(safe-area-inset-top,0px)}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--tx);font:15px/1.6 "Noto Sans Thai",system-ui,sans-serif}
body.gl{background:radial-gradient(circle at 12% 8%,color-mix(in srgb,var(--ac) 32%,transparent),transparent 45%),radial-gradient(circle at 88% 45%,color-mix(in srgb,#8b5cf6 24%,transparent),transparent 45%),var(--bg);background-attachment:fixed}
.w{max-width:780px;margin:0 auto;padding:0 18px calc(108px + env(safe-area-inset-bottom,0px))}
body.wide-mode .w{max-width:1180px}
header{display:flex;align-items:center;gap:8px;padding:14px 0;border-bottom:1px solid var(--bd);margin-bottom:18px}
.hdr-menu{flex:none}
.hdr-brand{flex:1;display:flex;align-items:center;min-width:0}
.hdr-brand.pos-left{justify-content:flex-start}
.hdr-brand.pos-center{justify-content:center}
.hdr-brand.pos-right{justify-content:flex-end}
.hdr-right{flex:none;display:flex;align-items:center;gap:6px}
.lg{font-weight:600;font-size:18px;display:inline-flex;align-items:center;gap:8px;min-width:0}
.lg img{height:var(--logosz,28px);max-width:200px;object-fit:contain;border-radius:6px}
.ib{background:none;border:0;color:var(--tx);cursor:pointer;padding:6px;display:flex;align-items:center;justify-content:center;position:relative;border-radius:8px}
.ib:hover{background:color-mix(in srgb,var(--tx) 6%,transparent)}
.ib .dt{position:absolute;top:3px;right:3px;width:9px;height:9px;border-radius:50%;background:var(--er)}
.cart-btn{position:relative}
.cart-cnt{position:absolute;top:-1px;right:-1px;min-width:17px;height:17px;padding:0 4px;border-radius:99px;background:var(--er);color:#fff;font-size:10px;font-weight:600;display:flex;align-items:center;justify-content:center;line-height:1}
.bal{font-weight:600;color:var(--ac);white-space:nowrap;font-size:14px}
.mu{color:var(--mu);font-size:14px}
.er{color:var(--er)}
.r{display:flex;justify-content:space-between;align-items:center;gap:10px}
.c{border:1px solid var(--bd);border-radius:14px;padding:18px;margin-bottom:14px;background:color-mix(in srgb,var(--bg) 96%,var(--tx) 4%)}
.c h3{margin:0 0 8px;font-size:16px;font-weight:600;letter-spacing:-.01em}
.ph{font-size:18px;font-weight:600;margin:0 0 14px;letter-spacing:-.01em}
input,textarea,select{width:100%;padding:11px 13px;margin:6px 0;border:1px solid var(--bd);border-radius:10px;background:transparent;color:var(--tx);font:inherit;outline:0;transition:border-color .15s}
select{background:var(--bg)}
input[type=color]{height:44px;padding:4px}
input:focus,textarea:focus,select:focus{border-color:var(--ac)}
input[type=checkbox]{width:18px;height:18px;margin:0;padding:0;accent-color:var(--ac);flex:none}
input[type=range]{padding:0;border:0;accent-color:var(--ac)}
.cl{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;cursor:pointer}
.b{padding:10px 18px;border:1px solid var(--ac);border-radius:10px;background:var(--ac);color:var(--ac2);font:inherit;font-weight:500;letter-spacing:.01em;cursor:pointer;transition:opacity .15s,transform .12s,background .15s;display:inline-flex;align-items:center;justify-content:center;gap:6px;text-decoration:none}
.b:hover{opacity:.92}
.b:active{transform:scale(.98)}
.b.s{background:transparent;color:var(--tx);border-color:var(--bd)}
.b.s:hover{background:color-mix(in srgb,var(--tx) 5%,transparent)}
.b.d{background:var(--er);border-color:var(--er);color:#fff}
.b.sm{padding:7px 13px;font-size:13px}
.b:disabled{opacity:.45;cursor:not-allowed}
.b.f{width:100%;margin-top:8px}
.note-red{margin-top:10px;padding:12px 14px;border-radius:10px;border:1px solid color-mix(in srgb,var(--er) 45%,transparent);background:color-mix(in srgb,var(--er) 7%,transparent);color:var(--er);font-size:13.5px;line-height:1.6;white-space:pre-wrap;word-break:break-word}
.note-red b.nh{display:block;font-size:13px;font-weight:600;margin-bottom:3px;letter-spacing:.02em}
.fld-heading{font-size:14.5px;font-weight:600;margin:4px 0 2px}
.fld-note{font-size:12.5px;color:var(--mu);margin:0 0 6px;white-space:pre-wrap}
.tpl-meta-box{border:1px dashed var(--bd);border-radius:12px;padding:12px;margin:8px 0;background:color-mix(in srgb,var(--bg) 90%,var(--tx) 10%)}
.chk-list{max-height:210px;overflow:auto;border:1px solid var(--bd);border-radius:10px;padding:4px 10px;margin:6px 0;background:color-mix(in srgb,var(--bg) 95%,var(--tx) 5%)}
.rw{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;padding:11px 0;border-bottom:1px solid var(--bd)}
.rw:last-child{border:0}
.ac{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.ov{position:fixed;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;z-index:55}
.md{background:var(--bg);border:1px solid var(--bd);border-radius:16px;max-width:460px;width:100%;max-height:90vh;overflow:auto;padding:20px;animation:pop .22s ease}
.md.wide{max-width:680px}
.big{width:100%;max-height:380px;object-fit:cover;border-radius:14px;margin-bottom:10px;background:var(--bd);display:block}
.thumbs{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;margin-bottom:12px}
.thumb-box{position:relative;flex:none}
.thumbs img{width:64px;height:64px;object-fit:cover;border-radius:10px;border:2px solid transparent;cursor:pointer;display:block;background:var(--bd)}
.thumbs img.on{border-color:var(--ac)}
.thumb-del{position:absolute;top:-5px;right:-5px;width:20px;height:20px;border-radius:50%;border:0;background:var(--er);color:#fff;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center}
.msg{padding:12px;border-radius:10px;background:var(--bd);white-space:pre-wrap;word-break:break-word;margin:10px 0}
.atb{display:flex;gap:6px;margin-bottom:14px}
.atb button{flex:1}
#tw{position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);left:50%;transform:translateX(-50%);width:min(92vw,380px);z-index:95;display:flex;flex-direction:column;gap:8px;pointer-events:none}
.ts{background:var(--bg);color:var(--tx);border:1px solid var(--ok);padding:11px 15px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.15);animation:pop .22s ease;font-size:14px}
.ts.er{border-color:var(--er);color:var(--er)}
.chip{font-size:12px;padding:2px 10px;border-radius:99px;border:1px solid var(--bd);white-space:nowrap;display:inline-flex;align-items:center;gap:4px}
.chip.ok{color:var(--ok);border-color:var(--ok)}
.chip.er{color:var(--er);border-color:var(--er)}
.nb{overflow:hidden;white-space:nowrap;border:1px solid var(--bd);border-radius:10px;padding:8px 0;margin-bottom:16px;font-size:14px}
.nb span{display:inline-block;padding-left:100%;animation:mq 14s linear infinite}
@keyframes mq{to{transform:translateX(-100%)}}
@keyframes pop{from{opacity:0;transform:scale(.96) translateY(8px)}to{opacity:1;transform:none}}
.ov.dr{justify-content:flex-start;align-items:stretch;padding:0}
.dw{background:var(--bg);width:min(84vw,320px);height:100%;display:flex;flex-direction:column;border-right:1px solid var(--bd);animation:din .22s ease}
@keyframes din{from{transform:translateX(-100%)}to{transform:none}}
.dh{display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 16px) 16px 12px;border-bottom:1px solid var(--bd)}
.dh b{flex:1;font-size:17px;font-weight:600}
.dh img{height:28px;max-width:80px;object-fit:contain}
.dme{padding:10px 18px;font-size:14px;color:var(--mu);border-bottom:1px solid var(--bd);display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dsc{flex:1;overflow:auto;padding:4px 12px 12px}
.dsc details{margin-top:6px}
.dsc summary{list-style:none;display:flex;align-items:center;gap:10px;padding:11px 10px;font-size:14px;font-weight:600;cursor:pointer;border-radius:12px;user-select:none}
.dsc summary::-webkit-details-marker{display:none}
.dsc summary .gi{display:flex;color:var(--ac)}
.dsc summary .gb{background:var(--er);color:#fff;font-size:11px;font-weight:600;padding:0 7px;border-radius:99px;line-height:18px}
.dsc summary::after{content:"";margin-left:auto;width:7px;height:7px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);transition:transform .2s;opacity:.5}
.dsc details[open]>summary::after{transform:rotate(-135deg)}
.dsc details>.gl{margin:0 0 4px 21px;padding-left:8px;border-left:2px solid color-mix(in srgb,var(--tx) 12%,transparent)}
.di{display:flex;align-items:center;gap:12px;width:100%;background:none;border:0;border-radius:11px;padding:10px;color:var(--tx);font:inherit;font-size:14.5px;text-align:left;cursor:pointer;margin-top:2px}
.di.on{background:color-mix(in srgb,var(--ac) 14%,transparent);color:var(--ac);font-weight:500}
.di .dic{display:flex;color:var(--mu)}
.di.on .dic{color:var(--ac)}
.di .ml{margin-left:auto}
.dq{padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 10px);border-top:1px solid var(--bd)}
.mvt{display:flex;gap:6px;padding:10px 12px;border-bottom:1px solid var(--bd)}
.mvt button{flex:1}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(156px,1fr));gap:18px 14px}
.p{cursor:pointer;position:relative;transition:transform .15s;border-radius:14px}
.p:hover{transform:translateY(-2px)}
.p:active{transform:scale(.98)}
.p .im{aspect-ratio:1;background:var(--bd);border-radius:10px;overflow:hidden;position:relative}
.p img{width:100%;height:100%;object-fit:cover;display:block}
.p .t{padding:8px 4px 2px}
.p .t b{display:block;font-weight:500;line-height:1.35}
.p.pf-color{border:2px solid var(--cbd);padding:6px;background:color-mix(in srgb,var(--cbd) 6%,transparent)}
.p.pf-rainbow{padding:5px;background:linear-gradient(135deg,#ff0080,#ff8c00,#ffe600,#00e676,#00b0ff,#d500f9)}
.p.pf-rainbow .t,.p.pf-rainbow .im{background:var(--bg);border-radius:10px}
.p.pf-neon{border:2px solid #22d3ee;box-shadow:0 0 14px rgba(34,211,238,.45);padding:6px}
.pr{display:block;font-size:18px;font-weight:600}
.pr small{font-size:12px;font-weight:400;color:var(--mu)}
.pr s{font-size:13px;font-weight:400;color:var(--mu);margin-right:5px}
.pr .sl{color:var(--er)}
.bdg{position:absolute;font-size:11px;font-weight:600;padding:3px 9px;border-radius:99px;color:#fff;z-index:3}
.hotb{top:8px;left:8px;background:linear-gradient(135deg,#ff512f,#f09819)}
.sb{top:8px;right:8px;background:var(--er)}
.ob{bottom:8px;left:8px;background:#444}
.tb{bottom:8px;right:8px;background:rgba(15,118,110,.92)}
.s-color .p{border:2px solid var(--cbd);padding:8px;border-radius:16px}
.s-rb .p{padding:8px;border-radius:18px}
.s-rb .p::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:3px;background:conic-gradient(from var(--a),#ff0080,#ff8c00,#ffe600,#00e676,#00b0ff,#d500f9,#ff0080);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:rot 4s linear infinite;pointer-events:none}
@keyframes rot{to{--a:360deg}}
.s-glass .p{padding:10px;border-radius:22px;background:linear-gradient(160deg,color-mix(in srgb,var(--tx) 8%,transparent),color-mix(in srgb,var(--tx) 2%,transparent));border:1px solid rgba(255,255,255,.35);backdrop-filter:blur(12px)}
.s-ios .p{background:color-mix(in srgb,var(--tx) 4%,var(--bg));border-radius:20px;padding:10px;border:1px solid var(--bd)}
.s-ios .im{border-radius:14px}
.s-ios .pr{display:inline-block;margin-top:6px;background:var(--ac);color:var(--ac2);padding:2px 12px;border-radius:99px;font-size:14px}
.stars{display:flex;gap:6px;margin:6px 0}
.star-btn{background:none;border:0;font-size:22px;cursor:pointer;color:#cbd5e1;padding:0}
.star-btn.on{color:#f59e0b}
.rev-item{padding:14px 0;border-bottom:1px solid var(--bd)}
.rev-item:last-child{border:0}
.rev-head{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap}
.rev-user{display:flex;align-items:center;gap:10px}
.rev-reply{margin-top:10px;margin-left:38px;padding:10px 12px;border-left:3px solid var(--ac);background:color-mix(in srgb,var(--ac) 6%,transparent);border-radius:0 10px 10px 0;font-size:13.5px}
.av{width:84px;height:84px;border-radius:50%;object-fit:cover;background:var(--bd);display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:600;margin:0 auto 10px;flex:none}
.av-wrap{position:relative;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;flex:none}
.av-wrap.fr-color{background:var(--pfr,var(--ac));padding:3px}
.av-wrap.fr-rainbow{background:conic-gradient(#ff0080,#ff8c00,#ffe600,#00e676,#00b0ff,#d500f9,#ff0080);padding:3px}
.av-wrap.fr-neon{box-shadow:0 0 0 3px #22d3ee,0 0 14px rgba(34,211,238,.65)}
.av-wrap .av{margin:0}
.vbadge{display:inline-flex;align-items:center;gap:3px;font-size:11px;font-weight:600;padding:1px 7px;border-radius:99px;vertical-align:middle;margin-left:4px}
.vb-tick{background:#1da1f2;color:#fff}
.vb-vip{background:#f59e0b;color:#111}
.vb-admin{background:#0f766e;color:#fff}
.vb-crown{background:linear-gradient(135deg,#f59e0b,#ec4899);color:#fff}
.ed{position:relative;height:260px;background:#14130f;border:1px solid var(--bd);border-radius:10px;overflow:hidden;margin:6px 0}
.ed.fs{height:72vh}
.ed pre,.ed textarea{margin:0;padding:10px;font:13px/1.5 ui-monospace,Menlo,monospace;white-space:pre;tab-size:2;letter-spacing:0;position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:0}
.ed pre{color:#f5f5f5;overflow:hidden;pointer-events:none}
.ed textarea{background:transparent;color:transparent;caret-color:#fff;resize:none;overflow:auto;outline:0}
.c-cm{color:#7c7a70}.c-st{color:#a5e075}.c-tg{color:#ff7b72}.c-kw{color:#d2a8ff}.c-nu{color:#ffb86c}.c-at{color:#79c0ff}
.code-stage.is-fs{position:fixed;inset:0;z-index:110;background:var(--bg);overflow:auto;padding:16px;margin:0;border-radius:0}
.code-area{font:12px/1.5 ui-monospace,Menlo,monospace;height:160px;white-space:pre;tab-size:2}
.rt-grid{display:grid;grid-template-columns:1fr 1.25fr;gap:14px;align-items:start}
.rt-grid.pos-bottom{grid-template-columns:1fr}
.rt-grid.pos-left{grid-template-columns:1.25fr 1fr}
.rt-grid.pos-left .rt-edit-col{order:2}
.rt-grid.pos-left .rt-prev-col{order:1}
.rt-grid.pos-top{grid-template-columns:1fr}
.rt-grid.pos-top .rt-prev-col{order:-1}
.rt-grid.pos-tabs .rt-prev-col.hide-tab{display:none}
.rt-grid.pos-tabs .rt-edit-col.hide-tab{display:none}
@media(max-width:780px){.rt-grid,.rt-grid.pos-left{grid-template-columns:1fr}.rt-grid.pos-left .rt-edit-col,.rt-grid.pos-left .rt-prev-col{order:unset}}
.rt-frame,.pv-frame{width:100%;height:520px;border:1px solid var(--bd);border-radius:12px;background:#fff}
.rt-tabs{display:flex;align-items:center;gap:6px;overflow-x:auto;padding:8px 12px;margin:10px 0 12px;border-radius:14px;border:1px solid color-mix(in srgb,var(--er) 20%,var(--bd));background:color-mix(in srgb,var(--er) 5%,var(--bg));scrollbar-width:none}
.rt-tabs::-webkit-scrollbar{display:none}
.rt-tab{background:none;border:0;color:var(--tx);font:inherit;font-size:13px;font-weight:500;padding:5px 8px;border-radius:8px;white-space:nowrap;cursor:pointer;opacity:.75;transition:all .15s}
.rt-tab.on{opacity:1;font-weight:600;color:var(--ac);text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:2px}
.rt-pane{display:none}
.rt-pane.on{display:block}
.anim-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--ac-min,132px),1fr));gap:10px;margin:8px 0}
.anim-cards.dir-row{display:flex;flex-direction:row;overflow-x:auto;padding-bottom:6px}
.anim-cards.dir-row .anim-card{flex:0 0 var(--ac-min,148px)}
.anim-cards.dir-col{grid-template-columns:1fr}
.anim-card{border:1.5px solid var(--bd);border-radius:12px;padding:6px;text-align:center;cursor:pointer;background:var(--bg);transition:border-color .15s,background .15s;overflow:hidden;position:relative}
.anim-card.on{border-color:var(--ac);background:color-mix(in srgb,var(--ac) 8%,transparent)}
.anim-card.locked{opacity:.82}
.anim-thumb{width:100%;height:100%;border:0;border-radius:9px;background:#fafaf8;display:block;pointer-events:none;filter:blur(2.5px) saturate(.75);transform:scale(1.03);transition:filter .35s ease,transform .35s ease}
.anim-card.play .anim-thumb,.anim-card.on .anim-thumb{filter:none;transform:none}
.anim-lock{position:absolute;top:10px;right:10px;background:rgba(22,22,22,.78);color:#fff;font-size:10px;padding:2px 7px;border-radius:99px;z-index:2}
.anim-card .ac-ico{font-size:18px;display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:color-mix(in srgb,var(--tx) 4%,transparent);border-radius:9px}
.anim-stage{position:relative;width:100%;aspect-ratio:var(--ac-ratio,4/3);height:auto;max-height:var(--ac-maxh,140px);border-radius:9px;overflow:hidden;background:#fafaf8}
.anim-stage iframe{position:absolute;top:0;left:0;width:calc(100% / var(--ac-scale,.25));height:calc(100% / var(--ac-scale,.25));transform:scale(var(--ac-scale,.25));transform-origin:top left;border:0;pointer-events:none}
.asset-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin-top:8px}
.asset-item{border:1px solid var(--bd);border-radius:10px;padding:6px;text-align:center;cursor:pointer;background:var(--bg)}
.asset-item:hover{border-color:var(--ac)}
.asset-item img{width:100%;height:64px;object-fit:cover;border-radius:7px;display:block}
.asset-item span{display:block;font-size:11px;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.img-preview-row{display:flex;align-items:center;gap:8px;margin-top:6px;flex-wrap:wrap}
.img-preview-row img{height:52px;width:52px;object-fit:cover;border-radius:8px;border:1px solid var(--bd)}
/* วงกลมหมุนโหลด (รองรับทั้งโหลดหน้าแรกและโหลดระหว่างเน็ตช้า) */
.spn{width:42px;height:42px;border-radius:50%;border:4px solid color-mix(in srgb,var(--ac) 22%,transparent);border-top-color:var(--ac);animation:spin .8s linear infinite;margin:60px auto}
.slow-loader{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px 12px;text-align:center}
.slow-loader .spn{width:34px;height:34px;border-width:3.5px;margin:0}
.net-banner{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 74px);transform:translateX(-50%);z-index:92;display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:color-mix(in srgb,var(--bg) 96%,#000 4%);border:1px solid var(--bd);box-shadow:0 8px 24px rgba(0,0,0,.16);font-size:12.5px;color:var(--tx)}
.net-banner .mini-spn{width:16px;height:16px;border-radius:50%;border:2.5px solid color-mix(in srgb,var(--ac) 25%,transparent);border-top-color:var(--ac);animation:spin .75s linear infinite;flex:none}
@keyframes spin{to{transform:rotate(360deg)}}
#bn{position:fixed;left:0;right:0;bottom:0;z-index:50;display:flex;justify-content:space-around;align-items:flex-end;padding:6px 4px calc(env(safe-area-inset-bottom,0px) + 6px);background:color-mix(in srgb,var(--bg) 94%,transparent);backdrop-filter:blur(12px);border-top:1px solid var(--bd)}
#bn button{flex:1;max-width:110px;background:none;border:0;color:var(--mu);font:inherit;font-size:11px;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 0;cursor:pointer}
#bn button.on{color:var(--ac);font-weight:500}
#bn img{width:22px;height:22px;border-radius:50%;object-fit:cover}
#bn .ctr{margin-top:-24px;color:var(--tx)}
#bn .cc{width:56px;height:56px;border-radius:50%;background:var(--ac);color:var(--ac2);display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(0,0,0,.22);border:4px solid var(--bg)}
#cb{position:fixed;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 82px);width:56px;height:56px;border-radius:50%;border:0;padding:0;z-index:49;background:var(--ac);color:var(--ac2);display:flex;align-items:center;justify-content:center;box-shadow:0 6px 20px rgba(0,0,0,.22);cursor:pointer;overflow:hidden}
#cb img{width:100%;height:100%;object-fit:cover}
#cp{position:fixed;inset:0;z-index:60;background:var(--bg);display:flex;flex-direction:column;max-width:780px;margin:0 auto}
#cp .ch{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 12px) 14px 12px;border-bottom:1px solid var(--bd)}
#cp .ch b{flex:1}
#cm{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:6px}
.mr{display:flex;align-items:flex-end;gap:6px;cursor:pointer}
.mr.me{flex-direction:row-reverse}
.bb{max-width:74%;background:var(--bd);border-radius:18px;padding:8px 13px;word-break:break-word}
.bb.me{background:var(--ac);color:var(--ac2)}
.bb img{max-width:100%;border-radius:10px;display:block;margin-bottom:4px}
.bb small{display:block;opacity:.6;font-size:10px;text-align:right}
.rq{font-size:12px;opacity:.75;border-left:3px solid currentColor;padding:2px 8px;margin-bottom:4px}
.ca{border-radius:50%;object-fit:cover;background:var(--bd);display:flex;align-items:center;justify-content:center;font-weight:600;flex:none}
#crp{padding:8px 14px;border-top:1px solid var(--bd);font-size:13px;display:none;justify-content:space-between;align-items:center;gap:8px}
#cp .cr{display:flex;gap:8px;align-items:center;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 10px);border-top:1px solid var(--bd)}
#cp .cr input{margin:0}
.ct{display:flex;gap:12px;overflow-x:auto;margin-bottom:14px;padding-bottom:4px}
.ct button{flex:none;width:78px;background:none;border:0;color:var(--tx);font:inherit;font-size:12.5px;text-align:center;cursor:pointer;padding:0}
.ct .ci2{width:64px;height:64px;border-radius:50%;background:var(--bd);display:flex;align-items:center;justify-content:center;margin:0 auto 4px;border:2px solid transparent;font-weight:600;overflow:hidden}
.ct .ci2 img{width:100%;height:100%;object-fit:cover;display:block}
.ct .on .ci2{border-color:var(--ac)}
#bgv{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}
body.hv{background:transparent}
.hv .c,.hv header,.hv .nb,.hv #bn{background:transparent!important;backdrop-filter:none!important}
#fx{position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden}
#fx span{position:absolute;top:-30px;animation:fall linear infinite}
@keyframes fall{to{transform:translateY(110vh) rotate(360deg)}}
.cf{position:fixed;inset:0;pointer-events:none;z-index:70;overflow:hidden}
.cf i{position:absolute;top:-10px;width:8px;height:12px;animation:fall linear forwards}
.sk{position:fixed;z-index:80;pointer-events:none;transform:translate(-50%,-50%);animation:sk .7s forwards}
@keyframes sk{to{opacity:0;transform:translate(-50%,-150%) scale(1.6)}}
#tpo{position:fixed;inset:0;z-index:120;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(10px);cursor:pointer;text-align:center;padding:24px}
#tpo .ci{width:110px;height:110px;border-radius:50%;background:var(--ok);display:flex;align-items:center;justify-content:center;margin-bottom:10px}
#tpo h2{margin:0;font-size:26px;font-weight:600}
#tpo .am{font-size:38px;font-weight:600;color:var(--ok)}
body.view #tw,body.view .w,body.view #mo,body.view #bn,body.view #cb,body.view #fx{display:none!important}
#viewer{display:none;position:fixed;inset:0;z-index:200;background:#fff}
body.view #viewer{display:block}
#vframe{width:100%;height:100%;border:0;display:block;background:#fff}
#vmsg{padding:28px;text-align:center;color:#555}
/* หน้าแตะแต่งเว็บ */
#cce{position:fixed;inset:0;z-index:54;background:var(--bg);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)}
#cce .top,#cce .bot{display:flex;gap:8px;align-items:center;padding:8px 12px}
#cce .bot{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 10px)}
#cce .bot .b{flex:1;border-radius:99px}
#cce iframe.main{flex:1;width:100%;min-height:0;border:0;background:#fff}
#cce .anim{max-height:42%;overflow:auto;padding:0 12px}
