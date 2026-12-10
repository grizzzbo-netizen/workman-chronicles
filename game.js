/* Harvest Race: gather every barley sheaf before the alligator reaches you. */
(function () {
  var canvas = document.getElementById("game-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;
  var BANK = 104;                 // river bank line
  var LEVELS = 3;
  var overlay = document.getElementById("game-overlay");
  var goTitle = document.getElementById("go-title");
  var goText = document.getElementById("go-text");
  var goBtn = document.getElementById("go-btn");
  var hud = document.getElementById("game-hud");

  var state = "menu";            // menu | playing | levelup | over | won
  var level = 1, sheaves = [], gators = [], player, keys = {}, pointer = null;
  var frame = 0, levelTimer = 0, startedAt = 0, elapsed = 0, waves = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function setupLevel() {
    var count = 8 + level * 4;
    sheaves = [];
    for (var i = 0; i < count; i++) {
      sheaves.push({ x: rand(30, W - 30), y: rand(BANK + 26, H - 24), got: false, spin: rand(0, 6) });
    }
    player = { x: W / 2, y: H - 60, face: 1 };
    gators = [];
    for (var g = 0; g < level; g++) {
      var gx, gy, tries = 0;
      do {
        gx = rand(60, W - 60);
        gy = rand(10, BANK - 30);
        tries++;
      } while (Math.hypot(gx - player.x, gy - player.y) < 220 && tries < 50);
      gators.push({ x: gx, y: gy, speed: 0.5 + level * 0.12 + g * 0.04, phase: rand(0, 6) });
    }
    pointer = null;
  }

  function startGame() {
    level = 1;
    elapsed = 0;
    setupLevel();
    state = "playing";
    startedAt = performance.now();
    overlay.hidden = true;
    loopTimes();
  }

  function showOverlay(title, text, btn) {
    goTitle.textContent = title;
    goText.textContent = text;
    goBtn.textContent = btn;
    overlay.hidden = false;
  }

  // ---- input ----
  function setKey(e, down) {
    var panel = document.getElementById("tab-game");
    if (!panel || panel.hidden) { keys = {}; return; }
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT")) return;
    var k = e.key.toLowerCase();
    var map = { arrowleft: "l", a: "l", arrowright: "r", d: "r", arrowup: "u", w: "u", arrowdown: "d", s: "d" };
    if (map[k]) {
      keys[map[k]] = down;
      if (k.indexOf("arrow") === 0) e.preventDefault();
    }
  }
  window.addEventListener("keydown", function (e) { setKey(e, true); });
  window.addEventListener("keyup", function (e) { setKey(e, false); });

  function canvasPoint(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
  }
  // On-screen arrow buttons (for phones and tablets)
  var pad = document.querySelectorAll(".dpad button[data-dir]");
  Array.prototype.forEach.call(pad, function (btn) {
    var dir = btn.getAttribute("data-dir");
    var on = function (e) { e.preventDefault(); keys[dir] = true; };
    var off = function () { keys[dir] = false; };
    btn.addEventListener("pointerdown", on);
    btn.addEventListener("pointerup", off);
    btn.addEventListener("pointerleave", off);
    btn.addEventListener("pointercancel", off);
  });

  canvas.addEventListener("pointerdown", function (e) {
    if (state !== "playing") return;
    pointer = canvasPoint(e);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", function (e) {
    if (pointer) pointer = canvasPoint(e);
  });
  function endPointer() { pointer = null; }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  goBtn.addEventListener("click", function () {
    if (state === "levelup") {
      state = "playing";
      overlay.hidden = true;
      loopTimes();
    } else {
      startGame();
    }
  });

  // ---- update ----
  function update(dt) {
    // Player movement from keys or pointer
    var dx = 0, dy = 0;
    if (keys.l) dx -= 1;
    if (keys.r) dx += 1;
    if (keys.u) dy -= 1;
    if (keys.d) dy += 1;
    if (pointer) {
      var px = pointer.x - player.x, py = pointer.y - player.y;
      var pd = Math.sqrt(px * px + py * py);
      if (pd > 6) { dx = px / pd; dy = py / pd; } else { dx = 0; dy = 0; }
    }
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len > 0) {
      var speed = 3.4;
      player.x += (dx / len) * speed * dt;
      player.y += (dy / len) * speed * dt;
      if (Math.abs(dx) > 0.2) player.face = dx > 0 ? 1 : -1;
    }
    player.x = Math.max(18, Math.min(W - 18, player.x));
    player.y = Math.max(BANK + 16, Math.min(H - 18, player.y));

    // Collect barley
    sheaves.forEach(function (s) {
      if (!s.got && Math.hypot(s.x - player.x, s.y - player.y) < 24) s.got = true;
    });

    // Alligators hunt the farmer
    gators.forEach(function (g) {
      var gx = player.x - g.x, gy = player.y - g.y;
      var gd = Math.hypot(gx, gy) || 1;
      var wob = Math.sin(frame / 18 + g.phase) * 0.6;
      g.x += ((gx / gd) * g.speed + (-gy / gd) * wob * 0.3) * dt;
      g.y += ((gy / gd) * g.speed + (gx / gd) * wob * 0.3) * dt;
      g.x = Math.max(10, Math.min(W - 10, g.x));
      g.y = Math.max(8, Math.min(H - 8, g.y));
      if (Math.hypot(player.x - g.x, player.y - g.y) < 26) {
        state = "over";
        showOverlay("The alligator got you!", "You gathered some barley, but the alligator reached the farmer first. Try again, and watch it coming up from the river.", "Try again");
      }
    });

    if (state === "playing" && sheaves.every(function (s) { return s.got; })) {
      if (level >= LEVELS) {
        state = "won";
        elapsed = (performance.now() - startedAt) / 1000;
        showOverlay("The harvest is saved!", "All the barley is safely gathered in " + elapsed.toFixed(1) + " seconds. The family will eat well this season.", "Play again");
      } else {
        level++;
        state = "levelup";
        setupLevel();
        showOverlay("Level " + level, "The barley is ripe in a new field, and more alligators have come up from the river. Keep your eyes on them!", "Continue");
      }
    }
  }

  // ---- drawing ----
  function drawWater(t) {
    var g = ctx.createLinearGradient(0, 0, 0, BANK);
    g.addColorStop(0, "#1f6f8b");
    g.addColorStop(1, "#4fa3b8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, BANK);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2;
    for (var y = 14; y < BANK; y += 18) {
      ctx.beginPath();
      for (var x = 0; x <= W; x += 20) {
        var yy = y + Math.sin((x + t / 25 + y * 3) / 22) * 2.5;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  function drawReeds() {
    ctx.fillStyle = "#4f7a2e";
    ctx.strokeStyle = "#3f6b2e";
    for (var x = 8; x < W; x += 34) {
      var h = 26 + ((x * 7) % 18);
      ctx.beginPath();
      ctx.moveTo(x, BANK + 4);
      ctx.quadraticCurveTo(x - 4, BANK - h / 2, x + ((x * 3) % 7) - 3, BANK - h);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x + ((x * 3) % 7) - 3, BANK - h - 4, 4, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#8a5a2b";
      ctx.fill();
      ctx.fillStyle = "#4f7a2e";
    }
  }

  function drawField() {
    var g = ctx.createLinearGradient(0, BANK, 0, H);
    g.addColorStop(0, "#c9a25a");
    g.addColorStop(1, "#8f7a3c");
    ctx.fillStyle = g;
    ctx.fillRect(0, BANK, W, H - BANK);
    ctx.strokeStyle = "rgba(90,60,20,0.25)";
    ctx.lineWidth = 2;
    for (var y = BANK + 18; y < H; y += 22) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + 4); ctx.stroke();
    }
  }

  function drawSheaf(s) {
    var x = s.x, y = s.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#e7c15a";
    ctx.strokeStyle = "#7a5520";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 9, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, -4); ctx.lineTo(-7, 6); ctx.moveTo(0, -6); ctx.lineTo(0, 7); ctx.moveTo(7, -4); ctx.lineTo(7, 6);
    ctx.stroke();
    ctx.restore();
  }

  function drawFarmer() {
    var x = player.x, y = player.y, f = player.face;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(f, 1);
    // legs
    ctx.strokeStyle = "#5a3b1e"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-3, 8); ctx.lineTo(-6, 20); ctx.moveTo(3, 8); ctx.lineTo(6, 20); ctx.stroke();
    // body (white linen)
    ctx.fillStyle = "#f5ecd2"; ctx.strokeStyle = "#7a5520"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(7, -6); ctx.lineTo(9, 9); ctx.lineTo(-9, 9); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // head and wig
    ctx.fillStyle = "#a86a3a";
    ctx.beginPath(); ctx.arc(0, -13, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#1f1408";
    ctx.beginPath(); ctx.arc(-1, -16, 7.5, Math.PI, Math.PI * 2); ctx.fill();
    // arm with sickle
    ctx.strokeStyle = "#a86a3a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(6, -2); ctx.lineTo(14, 4); ctx.stroke();
    ctx.strokeStyle = "#c0c0b8"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(14, -4, 9, 0.1, 1.6); ctx.stroke();
    ctx.restore();
  }

  function drawGator(g, t) {
    var dir = player.x >= g.x ? 1 : -1;
    var tail = Math.sin(t / 120 + g.phase) * 4;
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.scale(dir, 1);
    ctx.fillStyle = "#3d6b3a"; ctx.strokeStyle = "#1d3a1c"; ctx.lineWidth = 1.5;
    // tail
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-30, tail, -40, -2 + tail); ctx.lineTo(-38, 4 + tail);
    ctx.quadraticCurveTo(-26, 6, -14, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    // body
    ctx.beginPath(); ctx.ellipse(0, 0, 18, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // snout with teeth
    ctx.beginPath(); ctx.moveTo(14, -4); ctx.lineTo(30, -2); ctx.lineTo(30, 3); ctx.lineTo(14, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff8e6";
    ctx.beginPath(); ctx.moveTo(18, 3); ctx.lineTo(20, 6); ctx.lineTo(22, 3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(24, 3); ctx.lineTo(26, 6); ctx.lineTo(28, 3); ctx.fill();
    // eye
    ctx.fillStyle = "#f2d13c";
    ctx.beginPath(); ctx.arc(8, -5, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#000";
    ctx.beginPath(); ctx.arc(8.5, -5, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    drawWater(t);
    drawField();
    drawReeds();
    sheaves.forEach(function (s) { if (!s.got) drawSheaf(s); });
    gators.forEach(function (g) { drawGator(g, t); });
    if (player) drawFarmer();
    // HUD
    var left = sheaves.filter(function (s) { return !s.got; }).length;
    var total = sheaves.length;
    ctx.fillStyle = "rgba(59,36,18,0.75)";
    ctx.fillRect(10, 10, 230, 28);
    ctx.fillStyle = "#f6ead0";
    ctx.font = "bold 15px Georgia, serif";
    ctx.fillText("Level " + level + " of " + LEVELS + "   Barley left: " + left + "/" + total, 18, 29);
  }

  function updateHud() {
    if (!hud) return;
    if (state === "playing" || state === "levelup") {
      var left = sheaves.filter(function (x) { return !x.got; }).length;
      hud.textContent = "Level " + level + " of " + LEVELS + "  \u2022  Barley left: " + left + " of " + sheaves.length +
        "  \u2022  Alligators: " + gators.length;
    } else {
      hud.textContent = "";
    }
  }

  // ---- loop ----
  var last = 0;
  var looping = false;
  function loopTimes() {
    if (looping) return;
    looping = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
  function tick(now) {
    var dt = Math.min(2.2, (now - last) / 16.67);
    last = now;
    frame++;
    if (state === "playing") update(dt);
    draw(now);
    updateHud();
    if (state === "playing") {
      requestAnimationFrame(tick);
    } else {
      looping = false;
      if (state === "over" || state === "won" || state === "levelup") draw(now);
    }
  }

  // Start with the first screen
  setupLevel();
  draw(0);
  showOverlay("Harvest Race", "The barley is ready to cut, but an alligator is creeping up from the river. Gather every bundle before it catches you. Use the arrow keys, WASD, or press and drag on the field.", "Start harvest");
})();
