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

  /* ---------- 2. Gold Pan ---------- */
  var PAN = { cx: 160, cy: 160, R: 140, settleY: 188, roundTime: 20, goldCount: 8 };
  var pan = { running: false, grains: [], holding: false, holdTime: 0, timeLeft: 0 };

  function panNewRound() {
    pan.grains = [];
    function place(gold) {
      var a = rnd(0, Math.PI * 2), d = Math.sqrt(Math.random()) * (PAN.R - 16);
      pan.grains.push({
        x: PAN.cx + Math.cos(a) * d, y: PAN.cy + Math.sin(a) * d,
        vx: 0, vy: 0, gold: gold, r: gold ? 3.4 : rnd(2, 4.2)
      });
    }
    for (var i = 0; i < 110; i++) place(false);
    for (var j = 0; j < PAN.goldCount; j++) place(true);
  }
  function panStep(dt) {
    var cx = PAN.cx, cy = PAN.cy, sy = PAN.settleY;
    var shake = pan.holdTime > 2.5 ? 6 : 2.4;   // shaking too long flings the gold out
    pan.grains.forEach(function (g) {
      if (pan.holding) {
        g.vx += (Math.random() - 0.5) * shake;
        g.vy += (Math.random() - 0.5) * shake;
        if (g.gold) { g.vx += (cx - g.x) * 0.004; g.vy += (sy - g.y) * 0.004; }
        else { g.vx += (g.x - cx) * 0.012; g.vy += (g.y - cy) * 0.012; }
      } else {
        if (g.gold) { g.vx += (cx - g.x) * 0.002; g.vy += (sy - g.y) * 0.002; }
        else { g.vy += 0.03; }
      }
      g.vx *= 0.9; g.vy *= 0.9;
      g.x += g.vx; g.y += g.vy;
    });
    pan.grains = pan.grains.filter(function (g) {
      return Math.hypot(g.x - cx, g.y - cy) < PAN.R - 5;
    });
    if (pan.holding) pan.holdTime += dt; else pan.holdTime = 0;
  }
  function panGoldLeft() {
    return pan.grains.filter(function (g) { return g.gold; }).length;
  }
  function panMeta() {
    var m = $("pan-meta");
    if (pan.running) {
      m.textContent = "Gold in pan: " + panGoldLeft() + " of " + PAN.goldCount +
        "   |   Time left: " + Math.max(0, Math.ceil(pan.timeLeft)) + "s" +
        (pan.holding ? "   |   Shaking..." : "   |   Hold the pan to shake");
    }
  }
  function panEnd() {
    pan.running = false;
    var kept = panGoldLeft();
    var best = getBest("wwPanBest");
    if (kept > best) { best = kept; setBest("wwPanBest", best); }
    $("pan-meta").textContent = "Round over. You kept " + kept + " of " + PAN.goldCount + " gold grains.";
    $("pan-best").textContent = "Best: " + best + " of " + PAN.goldCount;
    $("pan-start").textContent = "New round";
    panDraw();
    refreshActive();
  }
  function panStart() {
    panNewRound();
    pan.timeLeft = PAN.roundTime;
    pan.holding = false; pan.holdTime = 0;
    pan.running = true;
    $("pan-start").textContent = "Restart";
    $("pan-best").textContent = "Best: " + getBest("wwPanBest") + " of " + PAN.goldCount;
    panMeta();
    refreshActive();
  }
  function panDraw() {
    var c = $("pan-canvas"), ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.beginPath(); ctx.arc(PAN.cx, PAN.cy, PAN.R, 0, Math.PI * 2);
    var grad = ctx.createRadialGradient(PAN.cx, PAN.cy - 40, 20, PAN.cx, PAN.cy, PAN.R);
    grad.addColorStop(0, "#4a4742"); grad.addColorStop(1, "#1a1816");
    ctx.fillStyle = grad; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = "#8a7a62"; ctx.stroke();
    pan.grains.forEach(function (g) {
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      if (g.gold) {
        ctx.shadowColor = "rgba(255,210,90,.9)"; ctx.shadowBlur = 8;
        ctx.fillStyle = "#f2c14e"; ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = "rgba(128,100,72,.95)"; ctx.fill();
      }
    });
  }
  pan.frame = function (dt) {
    pan.timeLeft -= dt;
    panStep(dt);
    panDraw();
    panMeta();
    if (pan.timeLeft <= 0) panEnd();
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
    $("pan-start").addEventListener("click", panStart);
    $("run-start").addEventListener("click", runStart);

    var pc = $("pan-canvas");
    pc.addEventListener("pointerdown", function (e) {
      if (!pan.running) return;
      pan.holding = true; pc.setPointerCapture && pc.setPointerCapture(e.pointerId);
    });
    window.addEventListener("pointerup", function () { pan.holding = false; });
    window.addEventListener("pointercancel", function () { pan.holding = false; });

    var rc = $("run-canvas");
    rc.addEventListener("pointerdown", function (e) { e.preventDefault(); runJump(); });
    document.addEventListener("keydown", function (e) {
      if (!panelShown || !run.running) return;
      if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); runJump(); }
    });

    panDraw();
    runDraw();
  }

  window.wwGames = {
    show: function () { panelShown = true; refreshActive(); },
    hide: function () { panelShown = false; refreshActive(); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
