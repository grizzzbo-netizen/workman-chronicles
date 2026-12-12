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
    lbSubmit("sign", sign.score);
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
    lbSubmit("pan", pan.total);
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
    document.querySelectorAll("#pan-shop .pan-buy").forEach(function (b) {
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
  var RUN = { W: 800, H: 300, GROUND: 236, PX: 120, GRAV: 0.78, STEP: 1 / 60 };
  var RUN_UP = [
    { id: "legs",  name: "Strong legs",  note: "Jump higher",                base: 10, max: 5 },
    { id: "coat",  name: "Thick coat",   note: "+1 life",                    base: 25, max: 2 },
    { id: "quiet", name: "Quiet steps",  note: "Speeds up later",            base: 15, max: 5 },
    { id: "lamp",  name: "Trap lantern", note: "Easier to grab pelts",       base: 20, max: 5 }
  ];
  var run = { running: false, over: false, bank: 0, lv: {}, acc: 0, shopBuilt: false, bgX: 0,
              clouds: [], msg: "", msgT: 0 };
  for (var ci = 0; ci < 4; ci++) {
    run.clouds.push({ x: ci * 230 + 40, y: 36 + (ci % 2) * 26, s: 0.8 + (ci % 3) * 0.25 });
  }

  function runLv(id) { return run.lv[id] || 0; }
  function runLoadData() {
    try {
      var d = JSON.parse(localStorage.getItem("wwRunSave") || "null");
      if (d) { run.bank = d.bank || 0; run.lv = d.lv || {}; }
    } catch (e) { /* ignore */ }
  }
  function runSaveData() {
    try { localStorage.setItem("wwRunSave", JSON.stringify({ bank: run.bank, lv: run.lv })); } catch (e) { /* private mode */ }
  }
  function runUpCost(u) { return u.base * (runLv(u.id) + 1); }
  function runBuy(u) {
    if (runLv(u.id) >= u.max) return;
    var c = runUpCost(u);
    if (run.bank < c) return;
    run.bank -= c;
    run.lv[u.id] = runLv(u.id) + 1;
    runSaveData();
    runUpdateShop();
  }
  function runBuildShop() {
    var shop = $("run-shop");
    shop.innerHTML = "";
    RUN_UP.forEach(function (u) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "pan-buy"; b.dataset.id = u.id;
      b.addEventListener("click", function () { runBuy(u); });
      shop.appendChild(b);
    });
    run.shopBuilt = true;
  }
  function runUpdateShop() {
    if (!run.shopBuilt) runBuildShop();
    document.querySelectorAll("#run-shop .pan-buy").forEach(function (b) {
      var u = RUN_UP.filter(function (x) { return x.id === b.dataset.id; })[0];
      var maxed = runLv(u.id) >= u.max;
      var c = runUpCost(u);
      b.innerHTML = "<strong>" + u.name + "</strong> (" + runLv(u.id) + "/" + u.max + ")<br><span>" + u.note + "</span><br>" +
        (maxed ? "Maxed" : "Cost: " + c + " pelts");
      b.disabled = maxed || run.bank < c;
    });
    $("run-bank").textContent = "Pelt bank: " + run.bank + " (pelts from your runs are saved here)";
  }

  function runReset() {
    run.player = { y: RUN.GROUND, vy: 0, onGround: true, coyote: 0, buffer: 0, hold: false, step: 0 };
    run.obstacles = []; run.pelts = []; run.dust = []; run.floaters = [];
    run.speed = 4.2; run.dist = 0; run.pelletCount = 0;
    run.maxLives = 3 + runLv("coat");
    run.lives = run.maxLives;
    run.obsTimer = 110; run.peltTimer = 60; run.invul = 0; run.frames = 0;
    run.counting = 150; run.shake = 0; run.flash = 0; run.acc = 0;
    run.over = false; run.msg = "Get ready..."; run.msgT = 2.5;
  }
  function runPress() {
    if (!run.running) { if (!run.over) runStart(); return; }
    if (run.over || !run.player) return;
    run.player.hold = true;
    run.player.buffer = 8;
  }
  function runRelease() { if (run.player) run.player.hold = false; }
  function runJumpVel() { return 12.5 + runLv("legs") * 0.8; }
  function runScore() { return Math.floor(run.dist) + run.pelletCount * 25; }
  function runPuff(x, y, n) {
    for (var i = 0; i < n; i++) {
      run.dust.push({ x: x + rnd(-6, 6), y: y - rnd(0, 4), vx: rnd(-1.2, -0.2), vy: rnd(-1.4, -0.3), t: 0, r: rnd(3, 6) });
    }
  }
  function runSpawnObstacle() {
    var rock = Math.random() < 0.55;
    run.obstacles.push({ x: RUN.W + 10, w: rock ? rnd(28, 36) : rnd(50, 62), h: rock ? rnd(22, 30) : rnd(16, 20), rock: rock });
  }
  function runStep() {
    var p = run.player;
    // ground and air
    if (p.onGround) p.coyote = 6; else if (p.coyote > 0) p.coyote -= 1;
    if (p.buffer > 0) p.buffer -= 1;
    if (p.buffer > 0 && (p.onGround || p.coyote > 0)) {
      p.vy = -runJumpVel(); p.onGround = false; p.coyote = 0; p.buffer = 0;
      runPuff(RUN.PX + 13, RUN.GROUND, 4);
    }
    if (!p.onGround) {
      p.vy += RUN.GRAV;
      if (!p.hold && p.vy < -5) p.vy = -5;       // let go early for a short hop
      p.y += p.vy;
      if (p.y >= RUN.GROUND) {
        p.y = RUN.GROUND; p.vy = 0; p.onGround = true;
        runPuff(RUN.PX + 13, RUN.GROUND, 5);
      }
    } else {
      p.step += run.speed * 0.13;
    }
    // speed: the game stays slow for longer when you have quiet steps
    var ramp0 = 260 + runLv("quiet") * 90;
    run.speed = run.dist < ramp0 ? 4.2 : Math.min(9.5, 4.2 + (run.dist - ramp0) * 0.012);
    run.dist += run.speed * 0.05;
    run.frames += 1;
    run.bgX += run.speed * 0.5;
    run.obsTimer -= 1; run.peltTimer -= 1;
    if (run.obsTimer <= 0) { runSpawnObstacle(); run.obsTimer = rnd(80, 120); }
    if (run.peltTimer <= 0) {
      run.pelts.push({ x: RUN.W + 10, y: RUN.GROUND - rnd(70, 120), taken: false, ph: rnd(0, 6) });
      run.peltTimer = rnd(55, 90);
    }
    run.obstacles.forEach(function (o) { o.x -= run.speed; });
    run.pelts.forEach(function (q) { q.x -= run.speed; });
    run.dust.forEach(function (d) { d.t += RUN.STEP; d.x += d.vx; d.y += d.vy; d.vy += 0.02; });
    run.dust = run.dust.filter(function (d) { return d.t < 0.5; });

    // hits: a forgiving box, smaller than the trapper
    if (run.invul > 0) run.invul -= 1;
    if (run.flash > 0) run.flash -= 1;
    if (run.shake > 0) run.shake -= 1;
    if (run.invul === 0) {
      var px1 = RUN.PX + 5, px2 = RUN.PX + 21, py1 = p.y - 28, py2 = p.y - 2;
      for (var i = run.obstacles.length - 1; i >= 0; i--) {
        var o = run.obstacles[i];
        var ox1 = o.x + 4, ox2 = o.x + o.w - 4, oy1 = RUN.GROUND - o.h + 4, oy2 = RUN.GROUND;
        if (px2 > ox1 && px1 < ox2 && py2 > oy1 && py1 < oy2) {
          run.lives -= 1; run.obstacles.splice(i, 1); run.invul = 80; run.shake = 12; run.flash = 12;
          runSay("Ouch! " + run.lives + (run.lives === 1 ? " life left" : " lives left"), 1.6);
          if (run.lives <= 0) { runEnd(); return; }
          break;
        }
      }
    }
    // pelts: the lantern pulls them in from further away
    var magnet = 26 + runLv("lamp") * 12;
    run.pelts.forEach(function (q) {
      if (!q.taken && Math.hypot(q.x - (RUN.PX + 13), q.y - (p.y - 20)) < magnet) {
        q.taken = true; run.pelletCount += 1;
        run.floaters.push({ x: q.x, y: q.y, t: 0, text: "+1 pelt" });
        runPuff(q.x, q.y, 3);
      }
    });
    run.floaters.forEach(function (f) { f.t += RUN.STEP; });
    run.floaters = run.floaters.filter(function (f) { return f.t < 0.8; });
    run.obstacles = run.obstacles.filter(function (o) { return o.x + o.w > -10; });
    run.pelts = run.pelts.filter(function (q) { return q.x > -20 && !q.taken; });
    if (run.msgT > 0) run.msgT -= RUN.STEP;
  }
  function runSay(text, secs) { run.msg = text; run.msgT = secs; }
  function runEnd() {
    run.running = false; run.over = true;
    var score = runScore();
    run.bank += run.pelletCount;
    runSaveData();
    var best = getBest("wwRunBest");
    if (score > best) { best = score; setBest("wwRunBest", best); }
    lbSubmit("run", score);
    $("run-meta").textContent = "Trapline over. Score " + score + "   |   Pelts this run +" + run.pelletCount + "   |   Best " + best;
    $("run-start").textContent = "Run again";
    runUpdateShop();
    runDraw();
    refreshActive();
  }
  function runStart() {
    runLoadData();
    runReset();
    run.running = true;
    $("run-start").textContent = "Restart";
    $("run-meta").textContent = "Jump over the rocks and logs. Grab the pelts.";
    runUpdateShop();
    refreshActive();
  }

  /* drawing */
  function runSky(ctx, W, G) {
    var sky = ctx.createLinearGradient(0, 0, 0, G);
    sky.addColorStop(0, "#2d3f5a"); sky.addColorStop(0.55, "#7d8fa6"); sky.addColorStop(1, "#f0b96b");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, RUN.H);
    var sun = ctx.createRadialGradient(640, 70, 6, 640, 70, 60);
    sun.addColorStop(0, "rgba(255,236,170,.95)"); sun.addColorStop(1, "rgba(255,236,170,0)");
    ctx.fillStyle = sun; ctx.fillRect(560, 0, 160, 150);
    ctx.beginPath(); ctx.arc(640, 70, 22, 0, Math.PI * 2); ctx.fillStyle = "#ffe9a8"; ctx.fill();
    run.clouds.forEach(function (c) {
      var x = ((c.x - run.bgX * 0.12) % (W + 200) + W + 200) % (W + 200) - 100;
      ctx.fillStyle = "rgba(255,255,255,.28)";
      ctx.beginPath(); ctx.ellipse(x, c.y, 46 * c.s, 12 * c.s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 26 * c.s, c.y - 6, 26 * c.s, 10 * c.s, 0, 0, Math.PI * 2); ctx.fill();
    });
  }
  function runMountains(ctx, W, G) {
    var off = (run.bgX * 0.15) % 260;
    ctx.fillStyle = "#6d7f99";
    ctx.beginPath(); ctx.moveTo(-260, G);
    for (var x = -260; x <= W + 260; x += 130) {
      var peak = ((Math.round(x / 130) % 3) === 0) ? 110 : 80;
      ctx.lineTo(x + 65 - off, G - peak);
      ctx.lineTo(x + 130 - off, G - 40);
    }
    ctx.lineTo(W + 260, G); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.55)";
    for (var sx = -260; sx <= W + 260; sx += 130) {
      if (((Math.round(sx / 130) % 3) === 0)) {
        ctx.beginPath(); ctx.moveTo(sx + 65 - off, G - 110); ctx.lineTo(sx + 52 - off, G - 92); ctx.lineTo(sx + 78 - off, G - 92); ctx.closePath(); ctx.fill();
      }
    }
  }
  function runTrees(ctx, W, G) {
    var spacing = 34, off = (run.bgX * 0.35) % spacing;
    ctx.fillStyle = "#3e5a46";
    for (var i = -1; i * spacing < W + spacing; i++) {
      var x = i * spacing - off, h = 34 + ((i * 7 + 13) % 5) * 6;
      ctx.beginPath(); ctx.moveTo(x, G - 6); ctx.lineTo(x + 12, G - h); ctx.lineTo(x + 24, G - 6); ctx.closePath(); ctx.fill();
    }
  }
  function runHills(ctx, W, G) {
    var off = (run.bgX * 0.6) % 220;
    ctx.fillStyle = "#5b6d3e";
    for (var x = -220; x < W + 220; x += 220) {
      ctx.beginPath(); ctx.ellipse(x + 110 - off, G + 4, 130, 26, 0, Math.PI, 0); ctx.fill();
    }
  }
  function runGround(ctx, W, G) {
    ctx.fillStyle = "#6e5030"; ctx.fillRect(0, G, W, RUN.H - G);
    ctx.fillStyle = "#4e7a2c"; ctx.fillRect(0, G - 2, W, 6);
    var off = (run.bgX) % 40;
    ctx.fillStyle = "rgba(0,0,0,.14)";
    for (var x = -40; x < W + 40; x += 40) {
      ctx.fillRect(x - off, G + 14, 16, 3);
      ctx.fillRect(x + 18 - off, G + 30, 10, 3);
    }
    // river
    ctx.fillStyle = "#3f7f9a"; ctx.fillRect(0, G + 42, W, 14);
    ctx.fillStyle = "rgba(220,240,246,.55)";
    var roff = (run.bgX * 1.4) % 36;
    for (var rx = -36; rx < W + 36; rx += 36) ctx.fillRect(rx - roff, G + 47, 14, 2);
  }
  function drawRock(ctx, o, G) {
    var cx = o.x + o.w / 2, cy = G - o.h / 2;
    var g = ctx.createRadialGradient(cx - o.w * 0.2, cy - o.h * 0.25, 2, cx, cy, o.w * 0.6);
    g.addColorStop(0, "#b9b9b5"); g.addColorStop(0.7, "#7b7b78"); g.addColorStop(1, "#55554f");
    ctx.beginPath(); ctx.ellipse(cx, cy, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(o.x + 2, G - 1, o.w - 4, 3);
  }
  function drawLog(ctx, o, G) {
    var x = o.x, y = G - o.h, w = o.w, h = o.h;
    ctx.fillStyle = "#8a5a2b";
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 6) : ctx.rect(x, y, w, h); ctx.fill();
    ctx.strokeStyle = "#5a3a1b"; ctx.lineWidth = 1.5;
    for (var i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 8, y + i * h / 4); ctx.lineTo(x + w - 8, y + i * h / 4); ctx.stroke(); }
    ctx.fillStyle = "#c9a56a"; ctx.beginPath(); ctx.ellipse(x + 2, y + h / 2, 4, h / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#8a5a2b"; ctx.beginPath(); ctx.ellipse(x + 2, y + h / 2, 2, h / 4, 0, 0, Math.PI * 2); ctx.stroke();
  }
  function drawPelt(ctx, q, t) {
    var bob = Math.sin(t * 3 + q.ph) * 3;
    var x = q.x, y = q.y + bob;
    ctx.save(); ctx.translate(x + 12, y); ctx.rotate(Math.sin(t * 2 + q.ph) * 0.12);
    ctx.fillStyle = "#8f5f3a";
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#b47c4f";
    ctx.beginPath(); ctx.ellipse(-2, -2, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#5a3a1b"; ctx.lineWidth = 1.5;
    for (var i = -9; i <= 9; i += 6) { ctx.beginPath(); ctx.moveTo(i, -6); ctx.lineTo(i * 0.8, 6); ctx.stroke(); }
    ctx.restore();
    var tw = 0.5 + 0.5 * Math.sin(t * 5 + q.ph);
    ctx.fillStyle = "rgba(255,240,170," + tw + ")";
    ctx.beginPath(); ctx.arc(x + 22, y - 8, 2, 0, Math.PI * 2); ctx.fill();
  }
  function drawTrapper(ctx, p, invulOn) {
    var x = RUN.PX, fy = p.y;
    var airborne = !p.onGround;
    var swing = Math.sin(p.step) * 4;
    ctx.save();
    if (invulOn) ctx.globalAlpha = 0.45;
    // legs
    ctx.fillStyle = "#3b2a18";
    if (airborne) {
      ctx.fillRect(x + 6, fy - 14, 6, 12); ctx.fillRect(x + 16, fy - 10, 6, 10);
    } else {
      ctx.fillRect(x + 6, fy - 14, 6, 14 + swing * 0.3);
      ctx.fillRect(x + 16, fy - 14, 6, 14 - swing * 0.3);
    }
    // coat
    ctx.fillStyle = "#5b3d22";
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + 3, fy - 34, 22, 22, 5) : ctx.rect(x + 3, fy - 34, 22, 22); ctx.fill();
    ctx.fillStyle = "#2b1d10"; ctx.fillRect(x + 3, fy - 20, 22, 3);
    // scarf
    ctx.fillStyle = "#a33a2e"; ctx.fillRect(x + 6, fy - 38, 16, 4);
    // rifle on the back
    ctx.strokeStyle = "#2b2b2b"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 5, fy - 40); ctx.lineTo(x + 25, fy - 22); ctx.stroke();
    // arm
    ctx.strokeStyle = "#4a3320"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 20, fy - 28);
    ctx.lineTo(x + 20 + (airborne ? 6 : -swing * 0.8), fy - 20 + (airborne ? -4 : 2)); ctx.stroke();
    // head and hat
    ctx.fillStyle = "#e2c39a"; ctx.beginPath(); ctx.arc(x + 13, fy - 44, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3b2a18"; ctx.fillRect(x + 4, fy - 49, 20, 3);
    ctx.fillRect(x + 8, fy - 58, 12, 10);
    ctx.fillStyle = "#6b4a2a"; ctx.fillRect(x + 8, fy - 52, 12, 2);
    ctx.restore();
  }
  function runDraw() {
    var c = $("run-canvas"), ctx = c.getContext("2d"), W = RUN.W, H = RUN.H, G = RUN.GROUND;
    ctx.save();
    if (run.shake > 0) ctx.translate(rnd(-3, 3), rnd(-3, 3));
    runSky(ctx, W, G);
    runMountains(ctx, W, G);
    runTrees(ctx, W, G);
    runHills(ctx, W, G);
    runGround(ctx, W, G);
    if (run.player) {
      run.obstacles.forEach(function (o) { if (o.rock) drawRock(ctx, o, G); else drawLog(ctx, o, G); });
      var t = run.frames / 60;
      run.pelts.forEach(function (q) { if (!q.taken) drawPelt(ctx, q, t); });
      run.dust.forEach(function (d) {
        ctx.fillStyle = "rgba(230,215,185," + (0.6 * (1 - d.t / 0.5)) + ")";
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
      });
      drawTrapper(ctx, run.player, run.invul > 0 && Math.floor(run.invul / 6) % 2 === 0);
      run.floaters.forEach(function (f) {
        ctx.globalAlpha = Math.max(0, 1 - f.t / 0.8);
        ctx.font = "bold 15px Georgia, serif"; ctx.textAlign = "center";
        ctx.fillStyle = "#ffe39a"; ctx.strokeStyle = "#2a1a0c"; ctx.lineWidth = 3;
        ctx.strokeText(f.text, f.x, f.y - f.t * 40); ctx.fillText(f.text, f.x, f.y - f.t * 40);
        ctx.globalAlpha = 1;
      });
    }
    // hit flash
    if (run.flash > 0) { ctx.fillStyle = "rgba(200,40,30," + (run.flash / 24) + ")"; ctx.fillRect(0, 0, W, H); }
    ctx.restore();

    // HUD panels
    if (run.player) {
      hudPanel(ctx, 10, 10, 210, 56);
      ctx.font = "15px Georgia, serif"; ctx.textAlign = "left"; ctx.fillStyle = "#f6ead0";
      ctx.fillText("Pelts " + run.pelletCount, 22, 33);
      ctx.fillText("Lives " + run.lives + " / " + run.maxLives, 22, 55);
      hudPanel(ctx, W - 170, 10, 160, 34);
      ctx.textAlign = "right"; ctx.fillStyle = "#ffe39a";
      ctx.fillText("Score " + runScore(), W - 22, 33);
      if (run.counting > 0 && run.running) {
        var n = Math.ceil(run.counting / 60);
        ctx.font = "bold 72px Georgia, serif"; ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,236,170,.95)";
        ctx.fillText(String(n), W / 2, 150);
      }
      if (run.msgT > 0 && run.msg) {
        ctx.globalAlpha = Math.min(1, run.msgT * 2);
        ctx.font = "bold 18px Georgia, serif"; ctx.textAlign = "center"; ctx.fillStyle = "#ffe39a";
        ctx.fillText(run.msg, W / 2, 84);
        ctx.globalAlpha = 1;
      }
    } else {
      ctx.fillStyle = "rgba(20,13,6,.55)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#f6ead0"; ctx.font = "20px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("Press Start run, then tap or press Space to jump.", W / 2, H / 2);
    }
    if (run.over) {
      ctx.fillStyle = "rgba(20,13,6,.7)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#f3d78a"; ctx.font = "bold 30px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("The trapline is over", W / 2, H / 2 - 16);
      ctx.font = "18px Georgia, serif"; ctx.fillStyle = "#f6ead0";
      ctx.fillText("Score " + runScore() + "   |   Pelts +" + run.pelletCount + " to your bank", W / 2, H / 2 + 16);
    }
  }
  function hudPanel(ctx, x, y, w, h) {
    ctx.fillStyle = "rgba(20,13,6,.62)";
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 8) : ctx.rect(x, y, w, h); ctx.fill();
  }
  run.frame = function (dt) {
    if (!run.player) return;
    if (run.running && !run.over) {
      run.acc += dt;
      while (run.acc >= RUN.STEP && run.running) {
        run.acc -= RUN.STEP;
        if (run.counting > 0) { run.counting -= 1; if (run.counting === 0) runSay("Run!", 1); }
        else runStep();
      }
      if (run.running) $("run-meta").textContent = "Score " + runScore() + "   |   Pelts " + run.pelletCount + "   |   Lives " + run.lives;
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

  /* ---------- Leaderboards (saved in this browser) ---------- */
  var lbKey = "sign";
  var LB_NAMES = { sign: "Read the Sign", pan: "Gold Pan", run: "Trapline Run" };
  function lbName() { try { return localStorage.getItem("wwLBName") || "Trapper"; } catch (e) { return "Trapper"; } }
  function lbGet(g) { try { return JSON.parse(localStorage.getItem("wwLB_" + g) || "[]"); } catch (e) { return []; } }
  function lbSubmit(g, score) {
    score = Math.floor(score || 0);
    if (score <= 0) return;
    var name = lbName(), list = lbGet(g), mine = null;
    list.forEach(function (x) { if (x.name === name) mine = x; });
    if (mine) { if (score <= mine.score) return; mine.score = score; }
    else list.push({ name: name, score: score });
    list.sort(function (a, b) { return b.score - a.score; });
    list = list.slice(0, 10);
    try { localStorage.setItem("wwLB_" + g, JSON.stringify(list)); } catch (e) { /* private mode */ }
    if (g === lbKey) lbRender();
  }
  function lbRender() {
    var box = $("lb-list");
    if (!box) return;
    $("lb-title").textContent = "Leaderboard: " + LB_NAMES[lbKey];
    var list = lbGet(lbKey);
    box.innerHTML = "";
    if (!list.length) {
      var empty = document.createElement("li");
      empty.className = "lb-empty"; empty.textContent = "No scores yet. Play to get on the board.";
      box.appendChild(empty); return;
    }
    list.forEach(function (x, i) {
      var li = document.createElement("li");
      var n = document.createElement("span"); n.className = "lb-name"; n.textContent = (i + 1) + ". " + x.name;
      var sc = document.createElement("span"); sc.className = "lb-score"; sc.textContent = x.score.toLocaleString("en-US");
      li.appendChild(n); li.appendChild(sc); box.appendChild(li);
    });
  }

  /* ---------- Menu, input, and wiring ---------- */
  var games = { sign: sign, pan: pan, run: run };
  var boxes = { sign: "game-sign", pan: "game-pan", run: "game-run" };

  function selectGame(key) {
    current = games[key];
    lbKey = key;
    lbRender();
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

    $("run-start").addEventListener("click", runStart);
    var rc = $("run-canvas");
    rc.addEventListener("pointerdown", function (e) { e.preventDefault(); runPress(); });
    window.addEventListener("pointerup", runRelease);
    window.addEventListener("pointercancel", runRelease);
    document.addEventListener("keydown", function (e) {
      if (!panelShown || current !== games.run) return;
      if ((e.target && e.target.tagName === "INPUT")) return;
      if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); if (!e.repeat) runPress(); }
    });
    document.addEventListener("keyup", function (e) {
      if (e.code === "Space" || e.code === "ArrowUp") runRelease();
    });
    runLoadData();
    runUpdateShop();
    $("lb-name").value = lbName();
    $("lb-name").addEventListener("change", function () {
      var v = $("lb-name").value.trim().slice(0, 14) || "Trapper";
      $("lb-name").value = v;
      try { localStorage.setItem("wwLBName", v); } catch (e) { /* private mode */ }
    });
    lbRender();

    wireFullScreen();
    panDraw();
    runDraw();
  }

  window.wwGames = {
    runState: function () { return run; },
    show: function () { panelShown = true; refreshActive(); },
    hide: function () { panelShown = false; refreshActive(); panSave(); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
