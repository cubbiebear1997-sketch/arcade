/* Cubbiebear Arcade — result cards and the daily seed.
   One file, no dependencies. Each game keeps its own copy (games/<id>/cbshare.js); this is the master.

   CBShare.open({ ... })   shows a result card the player can save, copy or post
   CBShare.today()         { key:"2027-01-01", label:"Jan 1, 2027", seed:20270101 }  same day for everyone (Chicago time)
   CBShare.rng(seed)       seeded random number function
   CBShare.hit(key)        count an event on the arcade traffic page
*/
(function () {
  "use strict";
  var ARCADE = "https://cubbiebear1997-sketch.github.io/arcade/";
  var SHOWN = "cubbiebear1997-sketch.github.io/arcade";
  var COUNTER = "https://abacus.jasoncameron.dev/hit/cubbiebear-arcade/";
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function today() {
    var d = new Date(), key;
    try { key = d.toLocaleDateString("en-CA", { timeZone: "America/Chicago" }); } catch (e) { key = ""; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) key = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    var y = +key.slice(0, 4), m = +key.slice(5, 7), dd = +key.slice(8, 10);
    return { key: key, label: MON[m - 1] + " " + dd + ", " + y, seed: y * 10000 + m * 100 + dd };
  }
  function rng(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function hit(key) {
    try { if (localStorage.getItem("cb-owner") === "1") return; } catch (e) {}
    try { if (sessionStorage.getItem("ct-" + key)) return; sessionStorage.setItem("ct-" + key, "1"); } catch (e) {}
    try { fetch(COUNTER + key).catch(function () {}); } catch (e) {}
  }
  /* daily history: best result per day and the current streak, kept per game in this browser */
  function dnum(key) { return Math.round(Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10)) / 864e5); }
  function dkey(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
  var daily = {
    get: function (id) { try { return JSON.parse(localStorage.getItem("cb-daily-" + id) || "{}") || {}; } catch (e) { return {}; } },
    info: function (id) {
      var d = daily.get(id).days || {}, t = dnum(today().key), n = d[dkey(t)] ? t : t - 1, s = 0;
      while (d[dkey(n)]) { s++; n--; }
      return { streak: s, played: Object.keys(d).length, today: d[today().key] || null };
    },
    record: function (id, score, higherWins, label) {
      var k = today().key, all = daily.get(id), d = all.days || {}, e = d[k] || { tries: 0, best: null, label: "" };
      e.tries++; if (e.best === null || (higherWins ? score > e.best : score < e.best)) { e.best = score; e.label = label == null ? String(score) : String(label); }
      d[k] = e; var keys = Object.keys(d).sort(); while (keys.length > 90) delete d[keys.shift()];
      all.days = d; try { localStorage.setItem("cb-daily-" + id, JSON.stringify(all)); } catch (x) {}
      return daily.info(id);
    },
    line: function (id) { var i = daily.info(id); return i.streak > 1 ? i.streak + "-day streak" : ""; }
  };
  function link(id) { return ARCADE + "?from=share" + (id ? "#play-" + id : ""); }

  /* ---------- drawing ---------- */
  function fit(ctx, text, maxW, size, min, font) {
    var s = size;
    for (; s > min; s -= 2) { ctx.font = font(s); if (ctx.measureText(text).width <= maxW) break; }
    ctx.font = font(s); return s;
  }
  function wrap(ctx, text, maxW, maxLines) {
    var words = String(text).split(/\s+/), lines = [], cur = "";
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + " " + words[i] : words[i];
      if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = words[i]; }
    }
    if (cur) lines.push(cur);
    return lines.length <= maxLines ? lines : null;
  }
  function spaced(ctx, px) { try { ctx.letterSpacing = px + "px"; } catch (e) {} }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function draw(o) {
    var T = Object.assign({ bg: "#0b1626", bg2: "#12263f", ink: "#eef3fa", dim: "#8fa3bf", accent: "#2dd4bf", panel: "rgba(255,255,255,.05)",
      font: 'system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif', display: "", mono: 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace' }, o.theme || {});
    var disp = T.display ? T.display + "," + T.font : T.font;
    var W = 1200, H = 630, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var c = cv.getContext("2d");
    var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, T.bg); g.addColorStop(1, T.bg2); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = T.accent; c.fillRect(0, 0, W, 10);
    c.textBaseline = "alphabetic"; c.textAlign = "left";

    var L = 64, colW = 690, RX = 812, RW = 324;

    /* kicker */
    spaced(c, 4); c.fillStyle = T.accent; c.font = "800 26px " + T.font;
    var kick = String(o.game || "").toUpperCase(); c.fillText(kick, L, 86);
    if (o.daily) {
      var kx = L + c.measureText(kick).width + 18, room = L + colW - kx, when = String(o.daily).toUpperCase(), tag = "DAILY CHALLENGE · " + when;
      c.fillStyle = T.dim; c.font = "700 22px " + T.font; spaced(c, 3);
      if (c.measureText(tag).width > room) { tag = "DAILY · " + when; fit(c, tag, room, 22, 14, function (s) { return "700 " + s + "px " + T.font; }); }
      c.fillText(tag, kx, 85);
    }
    spaced(c, 0);

    /* headline: up to three lines, shrinks to fit */
    var hs = 64, lines = null;
    for (; hs >= 34; hs -= 2) { c.font = "800 " + hs + "px " + disp; lines = wrap(c, o.headline || "", colW, hs > 50 ? 2 : 3); if (lines) break; }
    if (!lines) { c.font = "800 34px " + disp; lines = (wrap(c, o.headline || "", colW, 99) || [String(o.headline || "")]).slice(0, 3); hs = 34; }
    c.fillStyle = T.ink; var y = 86 + 34 + hs;
    for (var i = 0; i < lines.length; i++) { c.fillText(lines[i], L, y); y += Math.round(hs * 1.12); }
    y -= Math.round(hs * 1.12);

    /* sub line */
    if (o.sub) { c.fillStyle = T.dim; fit(c, o.sub, colW, 28, 18, function (s) { return "500 " + s + "px " + T.font; }); y += 46; c.fillText(o.sub, L, y); }

    /* stat tiles */
    var stats = (o.stats || []).slice(0, 4);
    if (stats.length) {
      var gap = 14, tw = (colW - gap * (stats.length - 1)) / stats.length, ty = 398, th = 112;
      var ls = 17, lf = function (z) { return "700 " + z + "px " + T.font; };
      spaced(c, 2); for (var q = 0; q < stats.length; q++) ls = Math.min(ls, fit(c, String(stats[q][0]).toUpperCase(), tw - 32, 17, 11, lf)); spaced(c, 0);
      for (var k = 0; k < stats.length; k++) {
        var tx = L + k * (tw + gap);
        c.fillStyle = T.panel; rr(c, tx, ty, tw, th, 14); c.fill();
        c.fillStyle = T.dim; spaced(c, 2); c.font = lf(ls);
        c.fillText(String(stats[k][0]).toUpperCase(), tx + 16, ty + 36); spaced(c, 0);
        c.fillStyle = T.ink; fit(c, String(stats[k][1]), tw - 32, 42, 18, function (s) { return "800 " + s + "px " + disp; });
        c.fillText(String(stats[k][1]), tx + 16, ty + 88);
      }
    }

    /* the big number or grade */
    c.fillStyle = T.panel; rr(c, RX, 58, RW, 452, 22); c.fill();
    c.strokeStyle = o.bigColor || T.accent; c.lineWidth = 4; rr(c, RX, 58, RW, 452, 22); c.stroke();
    c.textAlign = "center"; c.fillStyle = o.bigColor || T.accent;
    var big = String(o.big == null ? "" : o.big);
    var bs = fit(c, big, RW - 48, 210, 56, function (s) { return "800 " + s + "px " + disp; });
    c.fillText(big, RX + RW / 2, 58 + 226 + bs * 0.34);
    if (o.bigLabel) { c.fillStyle = T.ink; spaced(c, 3); fit(c, String(o.bigLabel).toUpperCase(), RW - 40, 24, 13, function (s) { return "800 " + s + "px " + T.font; }); c.fillText(String(o.bigLabel).toUpperCase(), RX + RW / 2 + 1, 58 + 392); spaced(c, 0); }
    if (o.bigNote) { c.fillStyle = T.dim; fit(c, o.bigNote, RW - 40, 20, 12, function (s) { return "500 " + s + "px " + T.font; }); c.fillText(o.bigNote, RX + RW / 2, 58 + 426); }

    /* footer */
    c.textAlign = "right"; c.fillStyle = T.accent; c.font = "700 24px " + T.mono; c.fillText(SHOWN, W - 64, 578);
    var dare = o.dare || "Can you beat it? Free to play.", room = W - 64 - c.measureText(SHOWN).width - L - 28;
    c.textAlign = "left"; c.fillStyle = T.ink; fit(c, dare, room, 26, 15, function (s) { return "700 " + s + "px " + T.font; }); c.fillText(dare, L, 578);
    return cv;
  }

  /* ---------- the pop-up ---------- */
  var CSS = ".cbs-veil{position:fixed;inset:0;z-index:2147483000;background:rgba(4,8,14,.82);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased}" +
    ".cbs-box{width:min(680px,100%);max-height:100%;overflow:auto;background:#101a29;color:#eef3fa;border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:18px;box-shadow:0 24px 80px rgba(0,0,0,.6)}" +
    ".cbs-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}" +
    ".cbs-top b{font-size:15px;letter-spacing:.08em;text-transform:uppercase}" +
    ".cbs-x{all:unset;cursor:pointer;width:36px;height:36px;border-radius:10px;text-align:center;line-height:36px;font-size:20px;color:#b9c6d9}.cbs-x:hover,.cbs-x:focus-visible{background:rgba(255,255,255,.1);color:#fff}" +
    ".cbs-img{display:block;width:100%;height:auto;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:#0b1626}" +
    ".cbs-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}" +
    ".cbs-b{all:unset;box-sizing:border-box;cursor:pointer;flex:1 1 130px;text-align:center;padding:12px 14px;border-radius:10px;font-size:14px;font-weight:700;background:rgba(255,255,255,.08);color:#eef3fa;border:1px solid rgba(255,255,255,.14)}" +
    ".cbs-b:hover,.cbs-b:focus-visible{background:rgba(255,255,255,.16)}.cbs-b.cbs-pri{background:var(--cbs-acc,#2dd4bf);color:#071019;border-color:transparent}.cbs-b.cbs-pri:hover,.cbs-b.cbs-pri:focus-visible{filter:brightness(1.1)}" +
    ".cbs-txt{margin-top:12px;font-size:13px;line-height:1.45;color:#b9c6d9;background:rgba(255,255,255,.05);border-radius:10px;padding:10px 12px;word-break:break-word}" +
    ".cbs-msg{min-height:18px;margin-top:8px;font-size:13px;color:var(--cbs-acc,#2dd4bf)}";

  function open(o) {
    close();
    var id = o.id || "", url = link(id), streak = o.daily && id ? daily.line(id) : "";
    if (streak) o = Object.assign({}, o, { sub: (o.sub ? o.sub + " · " : "") + streak, text: (o.text || "").trim() + " " + streak.charAt(0).toUpperCase() + streak.slice(1) + "." });
    var text = (o.text || "").trim(), full = text ? text + " " + url : url;
    var cv = draw(o), file = (id || "result") + (o.daily ? "-daily-" + today().key : "") + ".png";
    if (!document.getElementById("cbs-css")) { var st = document.createElement("style"); st.id = "cbs-css"; st.textContent = CSS; document.head.appendChild(st); }
    var veil = document.createElement("div"); veil.className = "cbs-veil"; veil.id = "cbs-veil"; veil.setAttribute("role", "dialog"); veil.setAttribute("aria-modal", "true"); veil.setAttribute("aria-label", "Share your result");
    if (o.theme && o.theme.accent) veil.style.setProperty("--cbs-acc", o.theme.accent);
    var canShare = !!navigator.share, canImg = !!(navigator.clipboard && window.ClipboardItem);
    veil.innerHTML = '<div class="cbs-box"><div class="cbs-top"><b>Share your result</b><button class="cbs-x" type="button" aria-label="Close" data-a="close">×</button></div>' +
      '<img class="cbs-img" alt="Result card" width="1200" height="630">' +
      '<div class="cbs-row">' +
      (canShare ? '<button class="cbs-b cbs-pri" type="button" data-a="share">Share</button>' : '') +
      '<button class="cbs-b' + (canShare ? '' : ' cbs-pri') + '" type="button" data-a="save">Save image</button>' +
      (canImg ? '<button class="cbs-b" type="button" data-a="img">Copy image</button>' : '') +
      '<button class="cbs-b" type="button" data-a="text">Copy text</button>' +
      '<button class="cbs-b" type="button" data-a="x">Post on X</button></div>' +
      '<div class="cbs-txt"></div><div class="cbs-msg" role="status" aria-live="polite"></div></div>';
    veil.querySelector(".cbs-img").src = cv.toDataURL("image/png");
    veil.querySelector(".cbs-txt").textContent = full;
    var msg = veil.querySelector(".cbs-msg"), say = function (t) { msg.textContent = t; };
    var blob = function () { return new Promise(function (res) { cv.toBlob(res, "image/png"); }); };
    var done = function () { hit("card-share"); };
    var copyText = function () {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(full);
      return new Promise(function (res, rej) { var ta = document.createElement("textarea"); ta.value = full; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} ta.remove(); ok ? res() : rej(); });
    };
    var acts = {
      close: close,
      save: function () { var a = document.createElement("a"); a.download = file; a.href = cv.toDataURL("image/png"); document.body.appendChild(a); a.click(); a.remove(); say("Saved " + file + "."); done(); },
      img: function () { blob().then(function (b) { return navigator.clipboard.write([new ClipboardItem({ "image/png": b })]); }).then(function () { say("Image copied. Paste it anywhere."); done(); }, function () { say("Couldn't copy the image here. Use Save image."); }); },
      text: function () { copyText().then(function () { say("Text and link copied."); done(); }, function () { say("Couldn't copy. Select the text above."); }); },
      x: function () { window.open("https://twitter.com/intent/tweet?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(url), "_blank", "noopener"); done(); },
      share: function () {
        blob().then(function (b) {
          var f = null; try { f = new File([b], file, { type: "image/png" }); } catch (e) {}
          var d = { text: full };
          if (f && navigator.canShare && navigator.canShare({ files: [f] })) d.files = [f]; else d.url = url;
          return navigator.share(d);
        }).then(done, function (e) { if (!e || e.name !== "AbortError") say("Sharing isn't available here. Use Save image."); });
      }
    };
    veil.addEventListener("click", function (e) { if (e.target === veil) return close(); var b = e.target.closest ? e.target.closest("[data-a]") : null; if (b && acts[b.dataset.a]) acts[b.dataset.a](); });
    veil._key = function (e) { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    document.addEventListener("keydown", veil._key, true);
    veil._back = document.activeElement;
    (document.documentElement || document.body).appendChild(veil);   /* on <html>, so a game that scales its <body> for small screens does not move the pop-up */
    var first = veil.querySelector(".cbs-pri"); if (first) first.focus();
    hit("card-open");
    return veil;
  }
  function close() {
    var v = document.getElementById("cbs-veil"); if (!v) return;
    document.removeEventListener("keydown", v._key, true); v.remove();
    try { if (v._back && v._back.focus) v._back.focus(); } catch (e) {}
  }

  window.CBShare = { open: open, close: close, draw: draw, today: today, rng: rng, hit: hit, link: link, daily: daily };
})();
