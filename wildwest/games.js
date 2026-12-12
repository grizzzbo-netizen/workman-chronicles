/* Wild West games: Read the Sign, Gold Pan, Trapline Run.
   Games only animate while the Games tab is open and a game is selected. */
(function () {
  "use strict";

  var current = null;   // the game chosen in the menu
  var active = null;    // the game whose animation loop is running
  var rafId = 0;
  var panelShown = false;
  var last = 0;

  function $(id) { return document.getElementById(id); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }
  function getBest(key) {
    try { return Number(localStorage.getItem(key)) || 0; } catch (e) { return 0; }
  }
  function setBest(key, value) {
    try { localStorage.setItem(key, String(value)); } catch (e) { /* private mode */ }
  }

  function loop(now) {
    rafId = 0;
    if (!active) return;
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (active.frame) active.frame(dt);
    rafId = requestAnimationFrame(loop);
  }
  function setActive(g) {
    active = g;
    if (g && g.frame && !rafId) {
      last = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }
  function refreshActive() {
    setActive(panelShown && current && current.running ? current : null);
  }

  /* ---------- 1. Read the Sign ---------- */
  var SIGNS = [
    { clue: "A smooth slide runs down the mud bank into the water, with a flat tail drag beside it.", answer: "Beaver", wrong: ["Muskrat", "Raccoon", "Deer"] },
    { clue: "Two split, pointed hoofprints in a line along the creek bank, with no claw marks at all.", answer: "Deer", wrong: ["Wolf", "Bear", "Beaver"] },
    { clue: "Four toe pads in a neat oval, with claw marks showing in front of every toe, in a straight line.", answer: "Wolf", wrong: ["Bear", "Bobcat", "Deer"] },
    { clue: "Five toes with long claws, and a broad heel pad that looks a little like a human footprint.", answer: "Bear", wrong: ["Wolf", "Deer", "Beaver"] },
    { clue: "Four toes with no claw marks, and a small round pad, set in a loose, tidy line.", answer: "Bobcat", wrong: ["Wolf", "Fox", "Raccoon"] },
    { clue: "A thin tail drag between small handprint marks, along the edge of a marsh.", answer: "Muskrat", wrong: ["Beaver", "Otter", "Deer"] }
  ];
  // Three photos per animal: 18 questions in all.
  var SIGN_PICS = [];
  SIGNS.forEach(function (base) {
    var slug = base.answer.toLowerCase();
    for (var n = 1; n <= 3; n++) {
      SIGN_PICS.push({ clue: base.clue, answer: base.answer, wrong: base.wrong,
        img: "images/tracks/track-" + slug + "-" + n + ".jpg" });
    }
  });
  var sign = { running: false, qs: [], index: 0, score: 0, streak: 0, answered: false, token: 0 };

  function signShow() {
    var q = sign.qs[sign.index];
    $("sign-progress").textContent = "Track " + (sign.index + 1) + " of " + sign.qs.length +
      "   |   Score " + sign.score + "   |   Streak " + sign.streak;
    var clue = $("sign-clue");
    clue.textContent = "";
    var photo = document.createElement("img");
    photo.src = q.img;
    photo.alt = "Animal track: " + q.clue;
    photo.className = "sign-photo";
    clue.appendChild(photo);
    $("sign-feedback").textContent = "";
    var box = $("sign-choices");
    box.innerHTML = "";
    sign.answered = false;
    shuffle([q.answer].concat(q.wrong)).forEach(function (name) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "wood sign-choice";
      b.textContent = name;
      b.addEventListener("click", function () { signAnswer(name); });
      box.appendChild(b);
    });
  }
  function signAnswer(name) {
    if (sign.answered) return;
    sign.answered = true;
    var q = sign.qs[sign.index];
    var token = sign.token;
    if (name === q.answer) {
      sign.streak += 1;
      var pts = 10 + (sign.streak - 1) * 5;
      sign.score += pts;
      $("sign-feedback").textContent = "Right! It was a " + q.answer.toLowerCase() + ". +" + pts + " points.";
    } else {
      sign.streak = 0;
      $("sign-feedback").textContent = "Not quite. It was a " + q.answer.toLowerCase() + ".";
    }
    setTimeout(function () {
      if (token !== sign.token) return;
      sign.index += 1;
      if (sign.index >= sign.qs.length) signEnd(); else signShow();
    }, 1500);
  }
  function signEnd() {
    sign.running = false;
    var best = getBest("wwSignBest");
    if (sign.score > best) { best = sign.score; setBest("wwSignBest", best); }
    $("sign-progress").textContent = "Best score: " + best;
    $("sign-clue").textContent = "You read all the tracks. Final score: " + sign.score + ".";
    $("sign-choices").innerHTML = "";
    $("sign-feedback").textContent = "";
    $("sign-start").textContent = "Read again";
    refreshActive();
  }
  function signStart() {
    sign.token += 1;
    sign.qs = shuffle(SIGN_PICS.slice());
    sign.index = 0; sign.score = 0; sign.streak = 0;
    sign.running = true;
    $("sign-start").textContent = "Restart";
    signShow();
    refreshActive();
  }

  /* ---------- 2. Gold Pan (incremental) ----------
     Tap the pan to wash dust. Buy tools for more dust per wash and for
     automatic gold. Reach Dawson to buy the claim. Costs are tuned so a
     steady player finishes in about 45 minutes. */
  var PAN_K = 0.6;                 // cost scale (tuned for ~45 minutes)
  var PAN_GOAL = 1000000;          // total dust to buy the Dawson claim
  var PAN_SAVE = "wwPanSave";
  var PAN_STAGES = [
    { at: 0,      name: "Bonanza Creek", bg: "bg-pan-bonanza.jpg" },
    { at: 25000,  name: "Eldorado Creek", bg: "bg-pan-eldorado.jpg" },
    { at: 150000, name: "Dominion Creek", bg: "bg-pan-dominion.jpg" },
    { at: 500000, name: "Dawson City", bg: "bg-pan-dawson.jpg" }
  ];
  var PAN_UPGRADES = [
    { id: "pan",    name: "Better pan",       kind: "click", val: 1,     base: 15,     growth: 1.22, note: "+1 dust per wash" },
    { id: "sluice", name: "Sluice box",       kind: "auto",  val: 1,     base: 120,    growth: 1.20, note: "+1 dust per second" },
    { id: "rocker", name: "Rocker box",       kind: "auto",  val: 5,     base: 900,    growth: 1.19, note: "+5 dust per second" },
    { id: "hand",   name: "Hired hand",       kind: "auto",  val: 25,    base: 6000,   growth: 1.20, note: "+25 dust per second" },
    { id: "hydro",  name: "Hydraulic sluice", kind: "auto",  val: 120,   base: 40000,  growth: 1.20, note: "+120 dust per second" },
    { id: "wheel",  name: "Water wheel",      kind: "auto",  val: 600,   base: 250000, growth: 1.20, note: "+600 dust per second" }
  ];
  var pan = { running: true, popAt: {}, bgName: null, time: 0, ripples: [], toasts: [], drips: [], tilt: 0, tiltV: 0, dripAcc: 0, lastStage: null, dust: 0, total: 0, washes: 0, lv: {}, won: false,
              floaters: [], sparks: [], saveT: 0, textT: 0, shopBuilt: false };

  function panLevel(u) { return pan.lv[u.id] || 0; }
  function panCost(u) { return Math.ceil(u.base * PAN_K * Math.pow(u.growth, panLevel(u))); }
  function panWashValue() {
    var v = 1;
    PAN_UPGRADES.forEach(function (u) { if (u.kind === "click") v += panLevel(u) * u.val; });
    return v;
  }
  function panAutoRate() {
    var r = 0;
    PAN_UPGRADES.forEach(function (u) { if (u.kind === "auto") r += panLevel(u) * u.val; });
    return r;
  }
  function panStage() {
    var s = PAN_STAGES[0];
    PAN_STAGES.forEach(function (st) { if (pan.total >= st.at) s = st; });
    return s;
  }
  function fmt(n) {
    n = Math.floor(n);
    if (n >= 1000000) return String(Number((n / 1000000).toFixed(2))) + " million";
    return n.toLocaleString("en-US");
  }
  function panSave() {
    var best = getBest("wwPanBest"); if (pan.total > best) setBest("wwPanBest", Math.floor(pan.total));
    try { localStorage.setItem(PAN_SAVE, JSON.stringify({ dust: pan.dust, total: pan.total, washes: pan.washes, lv: pan.lv, won: pan.won })); } catch (e) { /* private mode */ }
  }
  function panLoad() {
    try {
      var d = JSON.parse(localStorage.getItem(PAN_SAVE) || "null");
      if (d) { pan.dust = d.dust || 0; pan.total = d.total || 0; pan.washes = d.washes || 0; pan.lv = d.lv || {}; pan.won = !!d.won; }
    } catch (e) { /* ignore bad save */ }
  }
  function panWash(e) {
    var c = $("pan-canvas"), r = c.getBoundingClientRect();
    var x = (e.clientX - r.left) * (c.width / r.width), y = (e.clientY - r.top) * (c.height / r.height);
    var v = panWashValue();
    pan.dust += v; pan.total += v; pan.washes++;
    pan.floaters.push({ x: x, y: y, t: 0, text: "+" + v });
    pan.ripples.push({ x: x, y: y, t: 0 });
    pan.tiltV += (Math.random() < 0.5 ? -1 : 1) * rnd(1.6, 2.6);
    for (var i = 0; i < 10; i++) {
      var water = i % 3 !== 0;
      pan.sparks.push({ x: x, y: y, vx: rnd(-110, 110), vy: rnd(-170, -50), t: 0, r: water ? rnd(1.2, 2) : rnd(1.5, 3),
        c: water ? "rgba(190,225,240,A)" : "rgba(110,90,62,A)" });
    }
    checkWin();
  }
  function checkWin() {
    if (!pan.won && pan.total >= PAN_GOAL) {
      pan.won = true;
      panToast("New claim bought: Dawson City!", true);
      pan.toasts[pan.toasts.length - 1].dur = 5;
      var note = $("claim-note");
      if (note) note.hidden = false;
      panSave();
    }
  }
  function panBuy(u) {
    var c = panCost(u);
    if (pan.dust < c) return;
    pan.dust -= c;
    pan.lv[u.id] = panLevel(u) + 1;
    pan.popAt[u.id] = pan.time;
    panToast("Bought " + u.name + " (level " + panLevel(u) + ")", false);
    for (var k = 0; k < 16; k++) {
      pan.sparks.push({ x: 160, y: 160, vx: rnd(-120, 120), vy: rnd(-160, 30), t: 0, r: rnd(2, 3), c: "rgba(255,215,90,A)" });
    }
    panSave();
    panUpdateText();
  }
  function panBuildShop() {
    var shop = $("pan-shop");
    shop.innerHTML = "";
    PAN_UPGRADES.forEach(function (u) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "pan-buy"; b.dataset.id = u.id;
      b.addEventListener("click", function () { panBuy(u); });
      shop.appendChild(b);
    });
    pan.shopBuilt = true;
  }
  function panUpdateText() {
    if (!pan.shopBuilt) panBuildShop();
    var st = panStage();
    $("pan-stage").textContent = "Location: " + st.name;
    if (pan.bgName !== st.bg) {
      pan.bgName = st.bg;
      $("game-pan").style.backgroundImage =
        "linear-gradient(rgba(20,13,6,.35),rgba(20,13,6,.6)), url('images/games/" + st.bg + "')";
      $("game-pan").style.backgroundSize = "cover";
      $("game-pan").style.backgroundPosition = "center";
    }
    $("pan-stats").textContent = "Score: " + fmt(pan.total) + "   |   Best: " + fmt(Math.max(getBest("wwPanBest"), pan.total)) + "   |   Dust: " + fmt(pan.dust) + "   |   Per wash: " + panWashValue() +
      "   |   Per second: " + panAutoRate() + "   |   Washes: " + fmt(pan.washes);
    var pct = Math.min(100, (pan.total / PAN_GOAL) * 100);
    $("pan-bar").style.width = pct.toFixed(2) + "%";
    $("pan-goal").textContent = pan.won
      ? "You bought the claim at Dawson. Keep building your fortune."
      : "Goal: buy the Dawson claim for " + fmt(PAN_GOAL) + " dust earned. " + fmt(pan.total) + " so far.";
    document.querySelectorAll(".pan-buy").forEach(function (b) {
      var u = PAN_UPGRADES.filter(function (x) { return x.id === b.dataset.id; })[0];
      var c = panCost(u);
      b.innerHTML = "<strong>" + u.name + "</strong> (" + panLevel(u) + ")<br><span>" + u.note + "</span><br>Cost: " + fmt(c);
      b.disabled = pan.dust < c;
    });
  }
  var PAN_GRAVEL = null, PAN_FLECKS = null;
  function panPrepare() {
    if (PAN_GRAVEL) return;
    var seed = 11;
    function rr() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var palette = ["#6f655a", "#8a7e6d", "#4f4740", "#a39378", "#5c5148", "#b8a88a", "#3e3731", "#978a74"];
    PAN_GRAVEL = [];
    for (var i = 0; i < 420; i++) {
      var a = rr() * Math.PI * 2, d = Math.sqrt(rr()) * 118;
      PAN_GRAVEL.push({ x: 160 + Math.cos(a) * d, y: 160 + Math.sin(a) * d,
        r: 1.2 + rr() * 3.2, rot: rr() * Math.PI, order: rr(),
        c: palette[Math.floor(rr() * palette.length)] });
    }
    PAN_FLECKS = [];
    for (var j = 0; j < 40; j++) {
      var b = rr() * Math.PI * 2, e = Math.sqrt(rr()) * 100;
      PAN_FLECKS.push({ x: 160 + Math.cos(b) * e, y: 160 + Math.sin(b) * e,
        ph: rr() * 6.28, sp: 1.5 + rr() * 2.5, s: 1.6 + rr() * 1.8, order: rr() });
    }
  }
  // share of the gravel already washed away (0 to 0.9), grows with total dust
  function panWashedFrac() {
    var f = Math.min(1, pan.total / PAN_GOAL);
    return Math.min(0.9, Math.sqrt(f) * 0.9);
  }
  // how much gold has settled in the bottom of the pan (0 to 1)
  function panPile() {
    return Math.min(1, Math.sqrt(pan.total) / 900);
  }
  function panToast(text, big) {
    pan.toasts.push({ text: text, t: 0, big: !!big });
  }
  function panDraw() {
    var c = $("pan-canvas"), ctx = c.getContext("2d");
    panPrepare();
    var frac = panWashedFrac();
    var stageIdx = 0;
    PAN_STAGES.forEach(function (st, i) { if (pan.total >= st.at) stageIdx = i; });
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#1d1408"; ctx.fillRect(0, 0, c.width, c.height);

    // progress ring toward the Dawson claim (drawn upright, outside the pan)
    var prog = Math.min(1, pan.total / PAN_GOAL);
    ctx.beginPath(); ctx.arc(160, 160, 157, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(60,40,20,.85)"; ctx.lineWidth = 5; ctx.stroke();
    if (prog > 0) {
      ctx.beginPath(); ctx.arc(160, 160, 157, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
      var pg = ctx.createLinearGradient(0, 0, 320, 320);
      pg.addColorStop(0, "#fff1b8"); pg.addColorStop(0.5, "#e0b048"); pg.addColorStop(1, "#b9801f");
      ctx.strokeStyle = pg; ctx.lineWidth = 5; ctx.stroke();
    }

    // the pan tilts with each wash, then settles back
    ctx.save();
    ctx.translate(160, 160); ctx.rotate(pan.tilt); ctx.translate(-160, -160);

    var steel = ctx.createLinearGradient(30, 20, 290, 300);
    steel.addColorStop(0, "#e4e4e0"); steel.addColorStop(0.35, "#8b8b88");
    steel.addColorStop(0.6, "#4b4b49"); steel.addColorStop(1, "#b5b5b1");
    ctx.beginPath(); ctx.arc(160, 160, 150, 0, Math.PI * 2); ctx.fillStyle = steel; ctx.fill();
    ctx.beginPath(); ctx.arc(160, 160, 142, 0, Math.PI * 2); ctx.fillStyle = "#3c3c3a"; ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(160, 160, 132, 0, Math.PI * 2); ctx.clip();
    var wet = ctx.createRadialGradient(150, 140, 16, 160, 160, 132);
    wet.addColorStop(0, "#5a4b3a"); wet.addColorStop(0.65, "#33291f"); wet.addColorStop(1, "#17120c");
    ctx.fillStyle = wet; ctx.fillRect(0, 0, 320, 320);

    // gravel: grains wash away as progress grows
    PAN_GRAVEL.forEach(function (g) {
      if (g.order < frac) return;
      ctx.beginPath(); ctx.ellipse(g.x + 1, g.y + 1.4, g.r * 1.25, g.r * 0.85, g.rot, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fill();
      ctx.beginPath(); ctx.ellipse(g.x, g.y, g.r * 1.25, g.r * 0.85, g.rot, 0, Math.PI * 2);
      ctx.fillStyle = g.c; ctx.fill();
      ctx.beginPath(); ctx.ellipse(g.x - g.r * 0.25, g.y - g.r * 0.3, g.r * 0.5, g.r * 0.3, g.rot, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,250,235,.12)"; ctx.fill();
    });

    // gold settling in the bottom of the pan
    var pile = panPile();
    if (pile > 0.01) {
      var px = 160, py = 214, rx = 22 + pile * 100, ry = 7 + pile * 20;
      var gg = ctx.createRadialGradient(px - rx * 0.3, py - ry * 0.5, 2, px, py, rx);
      gg.addColorStop(0, "#fff0a0"); gg.addColorStop(0.4, "#e4b444"); gg.addColorStop(1, "#8a5f14");
      ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = gg; ctx.globalAlpha = 0.55 + pile * 0.45; ctx.fill(); ctx.globalAlpha = 1;
    }

    // wet sheen
    var sx = 60 + Math.sin(pan.time * 0.4) * 60;
    var sheen = ctx.createLinearGradient(sx - 90, 40, sx + 90, 280);
    sheen.addColorStop(0, "rgba(200,230,240,0)");
    sheen.addColorStop(0.5, "rgba(200,230,240,.13)");
    sheen.addColorStop(1, "rgba(200,230,240,0)");
    ctx.fillStyle = sheen; ctx.fillRect(0, 0, 320, 320);

    // gold flecks: more of them, and brighter, with each new location
    var fleckCount = 12 + stageIdx * 9;
    PAN_FLECKS.forEach(function (f, i) {
      if (i >= fleckCount) return;
      var tw = 0.5 + 0.5 * Math.sin(pan.time * f.sp + f.ph);
      ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, Math.PI * 2);
      ctx.fillStyle = "#b8862a"; ctx.fill();
      ctx.beginPath(); ctx.arc(f.x - f.s * 0.3, f.y - f.s * 0.3, f.s * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,236,150," + (0.55 + tw * 0.45) + ")"; ctx.fill();
      if (tw > 0.94) {
        ctx.strokeStyle = "rgba(255,255,230,.9)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(f.x - 5, f.y); ctx.lineTo(f.x + 5, f.y);
        ctx.moveTo(f.x, f.y - 5); ctx.lineTo(f.x, f.y + 5); ctx.stroke();
      }
    });

    // gold drips falling in from the sluice
    pan.drips.forEach(function (d) {
      var y = d.y0 + (200 - d.y0) * Math.min(1, d.t / 0.7);
      ctx.beginPath(); ctx.arc(d.x, y, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd766"; ctx.fill();
    });

    // ripples from each wash
    pan.ripples.forEach(function (r) {
      ctx.beginPath(); ctx.arc(r.x, r.y, r.t * 110, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(200,228,240," + (0.5 * (1 - r.t)) + ")"; ctx.lineWidth = 2; ctx.stroke();
    });

    // splashes: muddy grit and water droplets
    pan.sparks.forEach(function (s) {
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.c.replace("A", (1 - s.t / 0.9).toFixed(2)); ctx.fill();
    });
    ctx.restore();

    ctx.beginPath(); ctx.arc(160, 160, 140, Math.PI * 1.1, Math.PI * 1.6);
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();

    // toasts: new location, new tool
    pan.toasts.forEach(function (tt) {
      var life = tt.dur || 2.6;
      var a = Math.min(1, tt.t * 4, (life - tt.t) * 2);
      if (a <= 0) return;
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = (tt.big ? "bold 19px" : "bold 15px") + " Georgia, serif";
      ctx.textAlign = "center";
      var y = 36 + Math.min(tt.t, 0.3) * 20;
      var w = ctx.measureText(tt.text).width + 26;
      ctx.fillStyle = "rgba(30,18,8,.85)"; ctx.strokeStyle = "#c99a2e"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(160 - w / 2, y - 18, w, 26, 8) : ctx.rect(160 - w / 2, y - 18, w, 26);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffe39a"; ctx.fillText(tt.text, 160, y);
      ctx.globalAlpha = 1;
    });

    // floating amounts
    pan.floaters.forEach(function (f) {
      ctx.globalAlpha = Math.max(0, 1 - f.t);
      ctx.font = (f.big ? "bold 26px" : "bold 18px") + " Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe39a"; ctx.strokeStyle = "#2a1a0c"; ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y - f.t * 40); ctx.fillText(f.text, f.x, f.y - f.t * 40);
      ctx.globalAlpha = 1;
    });
  }
  /* ---------- Equipment scene (sluice, rocker box, hand, hydraulic sluice, wheel) ---------- */
  function panLv(id) { return pan.lv[id] || 0; }
  function popScale(id) {
    var at = pan.popAt[id];
    if (at === undefined) return 1;
    var t = Math.min(1, (pan.time - at) / 0.5);
    return 1 + (t < 1 ? Math.sin(t * Math.PI) * 0.12 : 0);
  }
  function withPop(ctx, id, ax, ay, fn) {
    var s = popScale(id);
    ctx.save(); ctx.translate(ax, ay); ctx.scale(s, s); ctx.translate(-ax, -ay);
    fn(); ctx.restore();
  }
  function drawSluice(ctx, x, y, w, n) {
    withPop(ctx, "sluice", x + w / 2, y + 12, function () {
      ctx.fillStyle = "#5e4223"; ctx.fillRect(x, y + 20, 8, 22); ctx.fillRect(x + w - 8, y + 20, 8, 22);
      ctx.fillStyle = "#7a5a33"; ctx.fillRect(x, y, w, 22);
      ctx.fillStyle = "#4a3420";
      for (var i = 8; i < w; i += 18) ctx.fillRect(x + i, y + 4, 4, 14);
      ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, w - 4, 18); ctx.clip();
      var wat = ctx.createLinearGradient(0, y, 0, y + 22);
      wat.addColorStop(0, "#7fb6c8"); wat.addColorStop(1, "#2d5a6a");
      ctx.fillStyle = wat; ctx.fillRect(x + 2, y + 4, w - 4, 16);
      ctx.fillStyle = "rgba(230,250,255,.55)";
      for (var k = 0; k < w; k += 14) {
        var sx = x + ((k + pan.time * 70) % w);
        ctx.fillRect(sx, y + 8 + (k % 3) * 3, 9, 2);
      }
      ctx.restore();
      for (var g = 0; g < 4; g++) {
        var gx = x + 26 + g * 44, gy = y + 14;
        ctx.beginPath(); ctx.arc(gx, gy, 2, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,210,80," + (0.5 + 0.5 * Math.sin(pan.time * 3 + g)) + ")"; ctx.fill();
      }
      ctx.font = "13px Georgia, serif"; ctx.textAlign = "center"; ctx.fillStyle = "#f3d78a";
      ctx.fillText("Sluice box" + (n > 1 ? " x" + n : ""), x + w / 2, y - 6);
    });
  }
  function drawRocker(ctx, x, y) {
    withPop(ctx, "rocker", x + 30, y, function () {
      ctx.save(); ctx.translate(x + 30, y + 16); ctx.rotate(Math.sin(pan.time * 3) * 0.12);
      ctx.fillStyle = "#6e4c2a"; ctx.fillRect(-30, -12, 60, 24);
      ctx.fillStyle = "#4a3420"; ctx.fillRect(-26, -8, 52, 4);
      ctx.strokeStyle = "#4a3420"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 18, 26, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.restore();
      ctx.font = "13px Georgia, serif"; ctx.textAlign = "center"; ctx.fillStyle = "#f3d78a";
      ctx.fillText("Rocker box", x + 30, y - 22);
    });
  }
  function drawHand(ctx, x, y) {
    withPop(ctx, "hand", x + 10, y, function () {
      var swing = Math.sin(pan.time * 2.6) * 0.5;
      ctx.fillStyle = "#c69a72"; ctx.beginPath(); ctx.arc(x + 10, y - 22, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#6a3e1e"; ctx.beginPath(); ctx.arc(x + 10, y - 26, 6, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#4b5a6a"; ctx.fillRect(x + 4, y - 16, 12, 22);
      ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 10, y - 12);
      ctx.lineTo(x + 10 + Math.cos(swing - 0.6) * 26, y - 12 + Math.sin(swing - 0.6) * 26); ctx.stroke();
      ctx.fillStyle = "#8a8a8a";
      ctx.fillRect(x + 10 + Math.cos(swing - 0.6) * 26 - 4, y - 12 + Math.sin(swing - 0.6) * 26 - 2, 9, 6);
      ctx.font = "13px Georgia, serif"; ctx.textAlign = "center"; ctx.fillStyle = "#f3d78a";
      ctx.fillText("Hired hand", x + 10, y - 40);
    });
  }
  function drawHydro(ctx, x, y) {
    withPop(ctx, "hydro", x + 40, y, function () {
      ctx.fillStyle = "#5c5c5a"; ctx.fillRect(x, y - 8, 64, 10);
      ctx.fillStyle = "#8a8a88"; ctx.fillRect(x + 56, y - 12, 12, 18);
      for (var k = 0; k < 14; k++) {
        var t = (pan.time * 1.6 + k / 14) % 1;
        var px = x + 68 + t * 46, py = y + 6 + t * t * 70;
        ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(190,230,245," + (1 - t * 0.5) + ")"; ctx.fill();
      }
      ctx.font = "13px Georgia, serif"; ctx.textAlign = "center"; ctx.fillStyle = "#f3d78a";
      ctx.fillText("Hydraulic sluice", x + 40, y - 20);
    });
  }
  function drawWheel(ctx, cx, cy, r) {
    withPop(ctx, "wheel", cx, cy, function () {
      ctx.fillStyle = "#4a3420";
      ctx.fillRect(cx - r - 6, cy + r - 4, 6, 26); ctx.fillRect(cx + r, cy + r - 4, 6, 26);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(pan.time * 1.1);
      ctx.strokeStyle = "#8a6a40"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke();
        ctx.fillStyle = "#6a4c2a";
        ctx.fillRect(Math.cos(a) * r - 4, Math.sin(a) * r - 4, 8, 8);
      }
      ctx.restore();
      ctx.font = "13px Georgia, serif"; ctx.textAlign = "center"; ctx.fillStyle = "#f3d78a";
      ctx.fillText("Water wheel", cx, cy - r - 8);
    });
  }
  function panDrawScene() {
    var c = $("pan-scene");
    if (!c) return;
    var ctx = c.getContext("2d"), W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#2a1c10"; ctx.fillRect(0, H - 34, W, 34);
    ctx.fillStyle = "#2b4a58"; ctx.fillRect(0, H - 24, W, 14);
    for (var x = 0; x < W; x += 22) {
      var sx = (x + pan.time * 40) % W;
      ctx.fillStyle = "rgba(190,230,240,.35)"; ctx.fillRect(sx, H - 18 + (x % 3) * 3, 10, 2);
    }
    if (panLv("sluice") > 0) drawSluice(ctx, 20, 88, 200, panLv("sluice"));
    if (panLv("rocker") > 0) drawRocker(ctx, 250, 118);
    if (panLv("hand") > 0) drawHand(ctx, 330, 128);
    if (panLv("hydro") > 0) drawHydro(ctx, 380, 88);
    if (panLv("wheel") > 0) drawWheel(ctx, 548, 96, 40);
    if (!PAN_UPGRADES.some(function (u) { return panLv(u.id) > 0; })) {
      ctx.font = "13px Georgia, serif"; ctx.textAlign = "center"; ctx.fillStyle = "#c9b68a";
      ctx.fillText("Buy tools below to set up your claim.", W / 2, 60);
    }
  }

  pan.frame = function (dt) {
    pan.time += dt;
    var st = panStage();
    if (pan.lastStage === null) pan.lastStage = st.name;
    if (st.name !== pan.lastStage) {
      pan.lastStage = st.name;
      panToast("Now working: " + st.name, true);
      $("loc-title").textContent = "New location: " + st.name;
      $("loc-text").textContent = "Your claim moves on to " + st.name + ". The scenery changes around you.";
      $("location-note").hidden = false;
      pan.sparks = [];
      for (var k = 0; k < 24; k++) {
        pan.sparks.push({ x: 160, y: 160, vx: rnd(-150, 150), vy: rnd(-180, 40), t: 0, r: rnd(2, 3.4), c: "rgba(255,215,90,A)" });
      }
    }
    // tilt spring: each wash kicks the pan, then it settles
    pan.tiltV += (-pan.tilt * 46 - pan.tiltV * 3.2) * dt;
    pan.tilt += pan.tiltV * dt;
    // gold drips from the sluice, faster with more automatic income
    var rate = panAutoRate();
    if (rate > 0) {
      pan.dripAcc += Math.min(8, rate / 25) * dt;
      while (pan.dripAcc >= 1) {
        pan.dripAcc -= 1;
        pan.drips.push({ x: 150 + rnd(-14, 14), y0: 20, t: 0 });
      }
    }
    pan.drips.forEach(function (d) { d.t += dt; });
    pan.drips = pan.drips.filter(function (d) { return d.t < 0.7; });
    var auto = rate * dt;
    pan.dust += auto; pan.total += auto;
    pan.sparks.forEach(function (s) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 300 * dt; });
    pan.sparks = pan.sparks.filter(function (s) { return s.t < 0.9; });
    pan.ripples.forEach(function (r) { r.t += dt; });
    pan.ripples = pan.ripples.filter(function (r) { return r.t < 1; });
    pan.floaters.forEach(function (f) { f.t += dt; });
    pan.floaters = pan.floaters.filter(function (f) { return f.t < 1.0; });
    pan.toasts.forEach(function (tt) { tt.t += dt; });
    pan.toasts = pan.toasts.filter(function (tt) { return tt.t < (tt.dur || 2.6); });
    checkWin();
    panDraw();
    panDrawScene();
    pan.textT += dt;
    if (pan.textT >= 0.2) { pan.textT = 0; panUpdateText(); }
    pan.saveT += dt;
    if (pan.saveT >= 5) { pan.saveT = 0; panSave(); }
  };

  /* ---------- 3. Trapline Run ---------- */
  var RUN = { W: 640, H: 240, GROUND: 190, PX: 80 };
  var run = { running: false, over: false };

  function runReset() {
    run.player = { y: RUN.GROUND, vy: 0, onGround: true };
    run.obstacles = []; run.pelts = [];
    run.speed = 4; run.dist = 0; run.pelletCount = 0; run.lives = 3;
    run.obsTimer = 60; run.peltTimer = 50; run.invul = 0; run.frames = 0;
    run.over = false;
  }
  function runJump() {
    if (!run.running || run.over || !run.player.onGround) return;
    run.player.vy = -12.5; run.player.onGround = false;
  }
  function runScore() {
    return Math.floor(run.dist / 10) + run.pelletCount * 25;
  }
  function runStep() {
    var p = run.player;
    if (!p.onGround) {
      p.vy += 0.7; p.y += p.vy;
      if (p.y >= RUN.GROUND) { p.y = RUN.GROUND; p.vy = 0; p.onGround = true; }
    }
    run.frames += 1;
    run.speed = Math.min(9, 4 + run.dist / 900);
    run.dist += run.speed;
    run.obsTimer -= 1; run.peltTimer -= 1;
    if (run.obsTimer <= 0) {
      var rock = Math.random() < 0.5;
      run.obstacles.push({ x: RUN.W + 10, w: rock ? rnd(26, 36) : rnd(44, 60), h: rock ? rnd(20, 30) : rnd(16, 22), rock: rock });
      run.obsTimer = rnd(55, 95);
    }
    if (run.peltTimer <= 0) {
      run.pelts.push({ x: RUN.W + 10, y: RUN.GROUND - rnd(70, 120), taken: false });
      run.peltTimer = rnd(45, 85);
    }
    run.obstacles.forEach(function (o) { o.x -= run.speed; });
    run.pelts.forEach(function (q) { q.x -= run.speed; });

    if (run.invul > 0) run.invul -= 1;
    var px1 = RUN.PX, px2 = RUN.PX + 26, py1 = p.y - 40, py2 = p.y;
    if (run.invul === 0) {
      for (var i = run.obstacles.length - 1; i >= 0; i--) {
        var o = run.obstacles[i];
        if (px2 > o.x && px1 < o.x + o.w && py2 > RUN.GROUND - o.h) {
          run.lives -= 1; run.obstacles.splice(i, 1); run.invul = 45;
          if (run.lives <= 0) { runEnd(); return; }
          break;
        }
      }
    }
    run.pelts.forEach(function (q) {
      if (!q.taken && Math.hypot(q.x - (RUN.PX + 13), q.y - (p.y - 22)) < 24) {
        q.taken = true; run.pelletCount += 1;
      }
    });
    run.obstacles = run.obstacles.filter(function (o) { return o.x + o.w > -10; });
    run.pelts = run.pelts.filter(function (q) { return q.x > -20 && !q.taken; });
  }
  function runEnd() {
    run.running = false; run.over = true;
    var score = runScore();
    var best = getBest("wwRunBest");
    if (score > best) { best = score; setBest("wwRunBest", best); }
    $("run-meta").textContent = "Trapline over. Score " + score + "   |   Best " + best;
    $("run-start").textContent = "Run again";
    runDraw();
    refreshActive();
  }
  function runStart() {
    runReset();
    run.running = true;
    $("run-start").textContent = "Restart";
    refreshActive();
  }
  function runDraw() {
    var c = $("run-canvas"), ctx = c.getContext("2d"), W = RUN.W, H = RUN.H, G = RUN.GROUND;
    var sky = ctx.createLinearGradient(0, 0, 0, G);
    sky.addColorStop(0, "#8fc3de"); sky.addColorStop(1, "#f3d9a0");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // distant mountains
    ctx.fillStyle = "#7d8fa6";
    ctx.beginPath(); ctx.moveTo(0, G - 30);
    for (var x = 0; x <= W; x += 80) ctx.lineTo(x + 40, G - 70 - ((x / 80) % 2) * 25);
    ctx.lineTo(W, G); ctx.lineTo(0, G); ctx.closePath(); ctx.fill();
    // ground and river
    ctx.fillStyle = "#7a5a33"; ctx.fillRect(0, G, W, H - G);
    ctx.fillStyle = "#5b8ea6"; ctx.fillRect(0, G + 14, W, 8);
    ctx.fillStyle = "#4e7a2c"; ctx.fillRect(0, G, W, 4);
    if (!run.player) {
      ctx.fillStyle = "rgba(20,13,6,.7)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#f6ead0"; ctx.font = "18px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("Press Start run, then tap or press Space to jump.", W / 2, H / 2);
      return;
    }
    // obstacles
    run.obstacles.forEach(function (o) {
      if (o.rock) {
        ctx.fillStyle = "#7d7d7d";
        ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, G - o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = "#8a5a2b"; ctx.fillRect(o.x, G - o.h, o.w, o.h);
        ctx.strokeStyle = "#5a3a1b"; ctx.strokeRect(o.x, G - o.h, o.w, o.h);
      }
    });
    // pelts
    run.pelts.forEach(function (q) {
      if (q.taken) return;
      ctx.fillStyle = "#8b5e3c";
      ctx.beginPath(); ctx.ellipse(q.x + 9, q.y, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#5a3a1b"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(q.x + 19, q.y); ctx.lineTo(q.x + 25, q.y + 2); ctx.stroke();
    });
    // trapper
    var p = run.player, bx = RUN.PX, by = p.y - 40;
    var blink = run.invul > 0 && Math.floor(run.invul / 4) % 2 === 0;
    if (!blink) {
      ctx.fillStyle = "#6a4b2a"; ctx.fillRect(bx, by + 12, 26, 28);          // body
      ctx.fillStyle = "#e2c39a"; ctx.beginPath(); ctx.arc(bx + 13, by + 6, 8, 0, Math.PI * 2); ctx.fill(); // head
      ctx.fillStyle = "#3b2a18"; ctx.fillRect(bx + 3, by - 1, 20, 5);      // hat
      ctx.fillStyle = "#2b2b2b";                                            // rifle
      ctx.fillRect(bx + 14, by + 20, 30, 3);
      var step = Math.floor(run.frames / 6) % 2;                            // legs
      ctx.fillStyle = "#3b2a18";
      if (p.onGround) {
        ctx.fillRect(bx + 4, p.y - 12, 6, 12 + (step ? 2 : 0));
        ctx.fillRect(bx + 16, p.y - 12, 6, 12 + (step ? 0 : 2));
      } else {
        ctx.fillRect(bx + 4, p.y - 12, 6, 10); ctx.fillRect(bx + 16, p.y - 12, 6, 6);
      }
    }
    // HUD
    ctx.fillStyle = "#f6ead0"; ctx.font = "16px Georgia, serif"; ctx.textAlign = "left";
    ctx.fillText("Pelts: " + run.pelletCount + "   Lives: " + run.lives, 12, 24);
    ctx.textAlign = "right";
    ctx.fillText("Score: " + runScore(), W - 12, 24);
    if (run.over) {
      ctx.fillStyle = "rgba(20,13,6,.7)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#f3d78a"; ctx.font = "26px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("The trapline is over", W / 2, H / 2 - 4);
      ctx.font = "18px Georgia, serif"; ctx.fillStyle = "#f6ead0";
      ctx.fillText("Score " + runScore(), W / 2, H / 2 + 26);
    }
  }
  run.frame = function () {
    if (!run.player) return;
    if (run.running && !run.over) {
      runStep();
      $("run-meta").textContent = "Score " + runScore() + "   |   Pelts " + run.pelletCount + "   |   Lives " + run.lives;
    }
    runDraw();
  };

  /* ---------- Full screen (all games) ---------- */
  function fsTarget(id) { return document.getElementById(id); }
  function isFull(el) { return el.classList.contains("pseudo-full") || document.fullscreenElement === el; }
  function setFullLabels() {
    document.querySelectorAll(".game-full").forEach(function (b) {
      var el = fsTarget(b.dataset.full);
      b.textContent = el && isFull(el) ? "Exit full screen" : "Full screen";
    });
  }
  function exitFull(el) {
    el.classList.remove("pseudo-full");
    document.body.style.overflow = "";
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    setFullLabels();
  }
  function toggleFull(id) {
    var el = fsTarget(id);
    if (!el) return;
    if (isFull(el)) { exitFull(el); return; }
    var useNative = document.fullscreenEnabled && el.requestFullscreen;
    if (useNative) {
      el.requestFullscreen().then(function () {
        if (id === "game-run" && screen.orientation && screen.orientation.lock) {
          screen.orientation.lock("landscape").catch(function () { /* not supported here */ });
        }
        setFullLabels();
      }).catch(function () { pseudoFull(el); });
    } else {
      pseudoFull(el);
    }
  }
  function pseudoFull(el) {
    el.classList.add("pseudo-full");
    document.body.style.overflow = "hidden";
    setFullLabels();
    window.scrollTo(0, 0);
  }
  function wireFullScreen() {
    document.querySelectorAll(".game-full").forEach(function (b) {
      b.addEventListener("click", function () { toggleFull(b.dataset.full); });
    });
    document.addEventListener("fullscreenchange", function () {
      if (!document.fullscreenElement) {
        document.querySelectorAll(".game-box").forEach(function (el) { el.classList.remove("pseudo-full"); });
        if (screen.orientation && screen.orientation.unlock) { try { screen.orientation.unlock(); } catch (e) { /* ignore */ } }
      }
      document.body.style.overflow = "";
      setFullLabels();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      document.querySelectorAll(".game-box.pseudo-full").forEach(function (el) { exitFull(el); });
    });
  }

  /* ---------- Menu, input, and wiring ---------- */
  var games = { sign: sign, pan: pan, run: run };
  var boxes = { sign: "game-sign", pan: "game-pan", run: "game-run" };

  function selectGame(key) {
    current = games[key];
    Object.keys(boxes).forEach(function (k) {
      $(boxes[k]).hidden = (k !== key);
    });
    document.querySelectorAll(".game-pick").forEach(function (b) {
      b.classList.toggle("active", b.dataset.game === key);
    });
    refreshActive();
  }

  function init() {
    document.querySelectorAll(".game-pick").forEach(function (b) {
      b.addEventListener("click", function () { selectGame(b.dataset.game); });
    });
    $("sign-start").addEventListener("click", signStart);
    $("pan-canvas").addEventListener("pointerdown", function (e) { e.preventDefault(); panWash(e); });
    $("claim-ok").addEventListener("click", function () { $("claim-note").hidden = true; });
    $("loc-ok").addEventListener("click", function () { $("location-note").hidden = true; });
    $("pan-reset").addEventListener("click", function () {
      if (!window.confirm("Start the claim over from Bonanza Creek? Your dust and tools will be lost.")) return;
      panSave();
      pan.dust = 0; pan.total = 0; pan.washes = 0; pan.lv = {}; pan.won = false;
      pan.floaters = []; pan.sparks = []; pan.ripples = []; panSave(); panUpdateText();
    });
    panLoad();
    panUpdateText();

    var rc = $("run-canvas");
    rc.addEventListener("pointerdown", function (e) { e.preventDefault(); runJump(); });
    document.addEventListener("keydown", function (e) {
      if (!panelShown || !run.running) return;
      if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); runJump(); }
    });

    wireFullScreen();
    panDraw();
    runDraw();
  }

  window.wwGames = {
    show: function () { panelShown = true; refreshActive(); },
    hide: function () { panelShown = false; refreshActive(); panSave(); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
