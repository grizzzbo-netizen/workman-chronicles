/* Harvest Race: gather every barley sheaf before the alligators reach you. */
(function () {
  var canvas = document.getElementById("game-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;
  var BANK = 104;                 // river bank line
  var LEVELS = 8;
  var BOOST_COUNT = 5;            // bundles needed...
  var BOOST_WINDOW = 3000;        // ...within this many milliseconds
  var BOOST_LENGTH = 4000;        // how long the speed boost lasts
  var BASE_SPEED = 3.4, BOOST_SPEED = 6.0;
  var BOARD_KEY = "workman-chronicles-harvest-board";
  var NAME_KEY = "workman-chronicles-harvest-name";
  var MAX_BOARD = 10;

  var overlay = document.getElementById("game-overlay");
  var goTitle = document.getElementById("go-title");
  var goText = document.getElementById("go-text");
  var goBtn = document.getElementById("go-btn");
  var goSave = document.getElementById("go-save");
  var goBoardBtn = document.getElementById("go-board-btn");
  var goNameBox = document.getElementById("go-name-box");
  var goName = document.getElementById("go-name");
  var goBoard = document.getElementById("go-board");
  var boardList = document.getElementById("board-list");
  var boardEmpty = document.getElementById("board-empty");
  var goMsg = document.getElementById("go-msg");
  var hud = document.getElementById("game-hud");
  var wrap = document.getElementById("game-wrap");
  var fullBtn = document.getElementById("game-full");
  var fullExitBtn = document.getElementById("game-full-exit");
  var boardOpenBtn = document.getElementById("game-board-open");

  var state = "menu";            // menu | playing | levelup | over | won
  var level = 1, sheaves = [], gators = [], player, keys = {}, pointer = null;
  var frame = 0, gameMs = 0, recent = [], boostLeft = 0, finalMs = 0;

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
    recent = [];
    boostLeft = 0;
  }

  function startGame() {
    level = 1;
    gameMs = 0;
    setupLevel();
    state = "playing";
    overlay.hidden = true;
    loopTimes();
  }

  // ---- overlay card ----
  function showCard(o) {
    goTitle.textContent = o.title || "";
    goText.textContent = o.text || "";
    goBtn.hidden = !o.btn;
    if (o.btn) goBtn.textContent = o.btn;
    goSave.hidden = !o.save;
    goNameBox.hidden = !o.form;
    goBoard.hidden = !o.board;
    goBoardBtn.hidden = !o.boardBtn;
    goMsg.textContent = o.msg || "";
    overlay.hidden = false;
  }

  // ---- best times board ----
  function formatTime(ms) {
    var secs = ms / 1000;
    var m = Math.floor(secs / 60);
    var s = (secs - m * 60).toFixed(1);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function loadBoard() {
    try {
      var list = JSON.parse(localStorage.getItem(BOARD_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function saveBoard(list) {
    try { localStorage.setItem(BOARD_KEY, JSON.stringify(list)); } catch (e) { /* storage full or blocked */ }
  }

  // Names must be friendly for a family site: simple characters only, and
  // no crude or vile words, including common spelling tricks like "sh1t".
  var BLOCKED_SUBSTRINGS = ["fuck", "shit", "bitch", "cunt", "pussy", "nigg", "faggot", "whore", "slut", "rape",
    "porn", "penis", "vagina", "bastard", "retard", "nazi", "hitler", "dildo", "boob", "wank", "twat", "bollock",
    "jizz", "sperm", "nutsack", "dyke"];
  var BLOCKED_WORDS = ["ass", "asses", "tit", "tits", "cum", "sex", "fag", "fags", "dick", "dicks", "cock",
    "cocks", "anal", "hoe", "hoes", "homo", "poop"];

  function isCrude(name) {
    var s = name.toLowerCase()
      .replace(/[@4]/g, "a").replace(/3/g, "e").replace(/[1!|]/g, "i")
      .replace(/0/g, "o").replace(/[5$]/g, "s").replace(/7/g, "t");
    var tokens = s.split(/[^a-z]+/).filter(Boolean);
    var squashed = tokens.join("");
    var collapsed = squashed.replace(/(.)\1+/g, "$1");
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i], tc = t.replace(/(.)\1+/g, "$1");
      if (BLOCKED_WORDS.indexOf(t) >= 0 || BLOCKED_WORDS.indexOf(tc) >= 0) return true;
    }
    for (var j = 0; j < BLOCKED_SUBSTRINGS.length; j++) {
      var w = BLOCKED_SUBSTRINGS[j];
      if (squashed.indexOf(w) >= 0 || collapsed.indexOf(w) >= 0) return true;
    }
    return false;
  }

  // Returns { ok, name, msg }
  function checkName(raw) {
    var name = String(raw || "").replace(/\s+/g, " ").trim();
    if (name.length < 2) return { ok: false, msg: "Please type a name with at least 2 letters." };
    if (name.length > 16) return { ok: false, msg: "Please keep names to 16 characters or fewer." };
    if (!/^[A-Za-z0-9 '\-]+$/.test(name)) {
      return { ok: false, msg: "Use only letters, numbers, spaces, apostrophes, or hyphens." };
    }
    if (isCrude(name)) return { ok: false, msg: "Please choose a friendly name for the family's best times list." };
    return { ok: true, name: name };
  }

  function renderBoard(highlightId) {
    var list = loadBoard();
    boardList.innerHTML = "";
    boardEmpty.hidden = list.length > 0;
    list.forEach(function (entry, idx) {
      var li = document.createElement("li");
      if (entry.id === highlightId) li.className = "new";
      var rk = document.createElement("span");
      rk.className = "rk";
      rk.textContent = (idx + 1) + ".";
      var input = document.createElement("input");
      input.type = "text";
      input.maxLength = 16;
      input.value = entry.name;
      input.setAttribute("aria-label", "Name for time " + (idx + 1));
      input.dataset.id = entry.id;
      input.addEventListener("change", function () {
        var result = checkName(input.value);
        var all = loadBoard();
        var target = all.filter(function (x) { return x.id === entry.id; })[0];
        if (!result.ok || !target) {
          goMsg.textContent = result.ok ? "" : result.msg;
          input.value = target ? target.name : "";
          return;
        }
        target.name = result.name;
        saveBoard(all);
        input.value = result.name;
        goMsg.textContent = "Name saved.";
      });
      var tm = document.createElement("span");
      tm.className = "tm";
      tm.textContent = formatTime(entry.ms);
      li.appendChild(rk);
      li.appendChild(input);
      li.appendChild(tm);
      boardList.appendChild(li);
    });
  }

  function showBoard(highlightId, btnLabel) {
    showCard({
      title: "Best times",
      text: "The fastest times to save the whole harvest. You can change any name on this list.",
      btn: btnLabel,
      board: true
    });
    renderBoard(highlightId);
  }

  function addEntry(name, ms) {
    var list = loadBoard();
    var entry = { id: Date.now() + "-" + Math.floor(Math.random() * 100000), name: name, ms: ms };
    list.push(entry);
    list.sort(function (a, b) { return a.ms - b.ms; });
    list = list.slice(0, MAX_BOARD);
    saveBoard(list);
    var kept = list.some(function (x) { return x.id === entry.id; });
    return kept ? entry.id : null;
  }

  // ---- input ----
  function setKey(e, down) {
    var panel = document.getElementById("tab-game");
    if (!panel || panel.hidden) { keys = {}; return; }
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) return;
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

  goBoardBtn.addEventListener("click", function () { showBoard(null, "Start harvest"); });
  boardOpenBtn.addEventListener("click", function () { showBoard(null, "Start harvest"); });

  goSave.addEventListener("click", function () {
    var result = checkName(goName.value);
    if (!result.ok) { goMsg.textContent = result.msg; return; }
    try { localStorage.setItem(NAME_KEY, result.name); } catch (e) { /* ignore */ }
    var id = addEntry(result.name, finalMs);
    showBoard(id, "Play again");
    goMsg.textContent = id ? "Your time is on the list!" : "Great run! Your time was not in the top " + MAX_BOARD + ", but try again to beat it.";
  });

  // ---- full screen ----
  function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function fullSupported() { return !!(wrap.requestFullscreen || wrap.webkitRequestFullscreen); }
  if (!fullSupported()) {
    fullBtn.hidden = true;
  } else {
    fullBtn.addEventListener("click", function () {
      if (isFull()) {
        var exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) exit.call(document);
      } else {
        var req = wrap.requestFullscreen || wrap.webkitRequestFullscreen;
        var p = req.call(wrap);
        if (p && p.catch) p.catch(function () { /* not allowed here */ });
      }
    });
  }
  function updateFullBtn() {
    var on = isFull();
    fullBtn.textContent = on ? "Exit full screen" : "Full screen";
    fullExitBtn.hidden = !on;
  }
  fullExitBtn.addEventListener("click", function () {
    var exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit) exit.call(document);
  });
  document.addEventListener("fullscreenchange", updateFullBtn);
  document.addEventListener("webkitfullscreenchange", updateFullBtn);

  // ---- update ----
  function quickCount() {
    return recent.filter(function (t) { return gameMs - t <= BOOST_WINDOW; }).length;
  }

  function onGather() {
    recent.push(gameMs);
    recent = recent.filter(function (t) { return gameMs - t <= BOOST_WINDOW; });
    if (recent.length >= BOOST_COUNT) {
      boostLeft = BOOST_LENGTH;
      recent = [];
    }
  }

  function update(dt) {
    gameMs += dt * 16.67;
    if (boostLeft > 0) boostLeft = Math.max(0, boostLeft - dt * 16.67);
    var speed = boostLeft > 0 ? BOOST_SPEED : BASE_SPEED;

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
      player.x += (dx / len) * speed * dt;
      player.y += (dy / len) * speed * dt;
      if (Math.abs(dx) > 0.2) player.face = dx > 0 ? 1 : -1;
    }
    player.x = Math.max(18, Math.min(W - 18, player.x));
    player.y = Math.max(BANK + 16, Math.min(H - 18, player.y));

    // Collect barley
    sheaves.forEach(function (s) {
      if (!s.got && Math.hypot(s.x - player.x, s.y - player.y) < 24) {
        s.got = true;
        onGather();
      }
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
      if (Math.hypot(player.x - g.x, player.y - g.y) < 26 && state === "playing") {
        state = "over";
        showCard({
          title: "The alligator got you!",
          text: "You gathered some barley, but the alligator reached the farmer first. Try again, and watch it coming up from the river.",
          btn: "Try again",
          boardBtn: true
        });
      }
    });

    if (state === "playing" && sheaves.every(function (s) { return s.got; })) {
      if (level >= LEVELS) {
        state = "won";
        finalMs = Math.round(gameMs);
        showCard({
          title: "The harvest is saved!",
          text: "All the barley is safely gathered in " + formatTime(finalMs) + ". Type your name to add this time to the best times list.",
          form: true,
          save: true,
          msg: ""
        });
        try { goName.value = localStorage.getItem(NAME_KEY) || ""; } catch (e) { goName.value = ""; }
        goName.placeholder = "Your name";
      } else {
        level++;
        state = "levelup";
        setupLevel();
        showCard({
          title: "Level " + level + " of " + LEVELS,
          text: "The barley is ripe in a new field, and more alligators have come up from the river. Keep your eyes on them!",
          btn: "Continue"
        });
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
    if (boostLeft > 0) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(frame / 4);
      ctx.fillStyle = "#f2d13c";
      ctx.beginPath(); ctx.ellipse(x, y + 2, 22, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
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
    var label = "Level " + level + " of " + LEVELS + "   Barley left: " + left + "/" + total;
    var extra = boostLeft > 0
      ? "   SPEED BOOST " + (boostLeft / 1000).toFixed(1) + "s"
      : "   Quick gathers: " + quickCount() + "/" + BOOST_COUNT;
    ctx.fillStyle = "rgba(59,36,18,0.75)";
    ctx.fillRect(10, 10, 430, 28);
    ctx.fillStyle = boostLeft > 0 ? "#ffe27a" : "#f6ead0";
    ctx.font = "bold 15px Georgia, serif";
    ctx.fillText(label + extra, 18, 29);
  }

  function updateHud() {
    if (!hud) return;
    if (state === "playing" || state === "levelup") {
      var left = sheaves.filter(function (x) { return !x.got; }).length;
      var boost = boostLeft > 0 ? "  \u2022  Speed boost: " + (boostLeft / 1000).toFixed(1) + "s" : "  \u2022  Quick gathers: " + quickCount() + " of " + BOOST_COUNT;
      hud.textContent = "Level " + level + " of " + LEVELS + "  \u2022  Barley left: " + left + " of " + sheaves.length +
        "  \u2022  Alligators: " + gators.length + boost;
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
      draw(now);
    }
  }

  // Start with the first screen
  setupLevel();
  draw(0);
  showCard({
    title: "Harvest Race",
    text: "The barley is ready to cut, but alligators are creeping up from the river. Gather every bundle before they catch you. Gather 5 bundles within 3 seconds for a 4-second speed boost! Use the arrow keys, WASD, the arrows below, or press and drag on the field.",
    btn: "Start harvest",
    boardBtn: true
  });
})();
