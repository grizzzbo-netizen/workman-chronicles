/* Home page tabs, hieroglyphic alphabet and name writer. */
(function () {
  // Standard uniliteral signs used for the alphabet (approximate, for fun)
  var ALPHABET = [
    { sign: "\u{1313F}", sound: "A", name: "vulture" },
    { sign: "\u{131CB}", sound: "I", name: "reed" },
    { sign: "\u{13171}", sound: "W", name: "quail chick" },
    { sign: "\u{130C0}", sound: "B", name: "foot" },
    { sign: "\u{132AA}", sound: "P", name: "stool" },
    { sign: "\u{13191}", sound: "F", name: "horned viper" },
    { sign: "\u{13153}", sound: "M", name: "owl" },
    { sign: "\u{13216}", sound: "N", name: "water" },
    { sign: "\u{1308B}", sound: "R", name: "mouth" },
    { sign: "\u{13254}", sound: "H", name: "reed shelter" },
    { sign: "\u{1339B}", sound: "K", name: "basket" },
    { sign: "\u{132F4}", sound: "S", name: "folded cloth" },
    { sign: "\u{13219}", sound: "SH", name: "pool" },
    { sign: "\u{13209}", sound: "Q", name: "hill" },
    { sign: "\u{133BC}", sound: "G", name: "jar stand" },
    { sign: "\u{133CF}", sound: "T", name: "loaf" },
    { sign: "\u{130A7}", sound: "D", name: "hand" },
    { sign: "\u{13193}", sound: "J", name: "cobra" }
  ];

  // Letters without their own sign borrow the closest one
  var MAP = {
    a: "A", b: "B", c: "K", d: "D", e: "A", f: "F", g: "G", h: "H", i: "I",
    j: "J", k: "K", l: "R", m: "M", n: "N", o: "W", p: "P", q: "Q", r: "R",
    s: "S", t: "T", u: "W", v: "F", w: "W", x: "K", y: "I", z: "S"
  };
  var SIGN_FOR = {};
  ALPHABET.forEach(function (a) { SIGN_FOR[a.sound] = a.sign; });

  // ----- Tabs -----
  var SCENES = {
    stories: "images/home-nile.jpg",
    names: "images/names-scribe.jpg",
    egypt: "images/egypt-nile-info.jpg",
    game: "images/game-field.jpg",
    learn: "images/names-scribe.jpg",
    options: "images/home-nile.jpg",
    gods: "images/egypt-nile-info.jpg",
    coloring: "images/names-scribe.jpg",
    animals: "images/egypt-nile-info.jpg",
    pyramid: "images/game-field.jpg",
    timeline: "images/egypt-nile-info.jpg",
    match: "images/names-scribe.jpg",
    nile: "images/egypt-nile-info.jpg"
  };
  var scene = document.querySelector(".scene");
  var buttons = Array.prototype.slice.call(document.querySelectorAll(".tab-btn"));
  var panels = Array.prototype.slice.call(document.querySelectorAll(".tab-panel"));

  function openTab(name, updateHash) {
    if (!SCENES[name]) name = "stories";
    buttons.forEach(function (b) {
      var on = b.getAttribute("data-tab") === name;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    panels.forEach(function (p) {
      p.hidden = p.id !== "tab-" + name;
    });
    if (scene) scene.style.backgroundImage = "url('" + SCENES[name] + "')";
    if (updateHash) {
      try { history.replaceState(null, "", "#" + name); } catch (e) {}
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      openTab(b.getAttribute("data-tab"), true);
    });
  });
  window.addEventListener("hashchange", function () {
    openTab(location.hash.replace("#", ""), false);
  });
  openTab(location.hash.replace("#", "") || "stories", false);

  // ----- Alphabet grid -----
  var grid = document.getElementById("alphabet-grid");
  if (grid) {
    grid.innerHTML = ALPHABET.map(function (a) {
      return '<div class="alpha-cell"><div class="alpha-sign" aria-hidden="true">' + a.sign +
             '</div><div class="alpha-sound">' + a.sound + '</div><div class="alpha-name">' + a.name + '</div></div>';
    }).join("");
  }

  // ----- Name writer -----
  var input = document.getElementById("name-input");
  var out = document.getElementById("name-output");
  var note = document.getElementById("name-note");
  function render() {
    if (!input || !out) return;
    var text = input.value.toLowerCase();
    var html = "";
    var letters = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === " ") {
        html += '<span class="name-gap"></span>';
      } else if (MAP[ch]) {
        letters++;
        html += '<div class="name-cell"><div class="name-sign" aria-hidden="true">' + SIGN_FOR[MAP[ch]] +
                '</div><div class="name-letter">' + ch.toUpperCase() + '</div></div>';
      }
    }
    out.innerHTML = html || '<p class="name-hint">Type a name above to see it written in hieroglyphs.</p>';
    if (note) note.textContent = letters ? "Your name uses " + letters + " signs." : "";
  }
  if (input) {
    input.addEventListener("input", render);
    render();
  }
})();

// Book covers: on touch screens (no hover) the first tap opens the cover
// to show the title page; a second tap goes to the story.
(function () {
  var touchOnly = window.matchMedia && window.matchMedia("(hover: none)");
  var books = document.querySelectorAll(".book");
  books.forEach(function (b) {
    b.addEventListener("click", function (e) {
      if (!touchOnly || !touchOnly.matches) return;
      if (!b.classList.contains("is-open")) {
        e.preventDefault();
        books.forEach(function (o) { if (o !== b) o.classList.remove("is-open"); });
        b.classList.add("is-open");
      }
    });
  });
})();

// ----- Egyptian Gods: open a stone tablet to read about the god -----
(function () {
  var modal = document.getElementById("god-modal");
  var body = document.getElementById("god-modal-body");
  var closeBtn = document.getElementById("god-close");
  if (!modal || !body) return;
  function close() { modal.hidden = true; body.innerHTML = ""; }
  var busy = false;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function showGod(btn) {
    var src = document.getElementById("god-" + btn.getAttribute("data-god"));
    if (!src) return;
    var copy = src.cloneNode(true);
    copy.removeAttribute("hidden");
    body.innerHTML = "";
    body.appendChild(copy);
    modal.hidden = false;
    modal.scrollTop = 0;
    closeBtn.focus();
  }
  // Tablet cracks open, then the god's details appear.
  function crackOpen(btn, done) {
    var img = btn.querySelector("img");
    var src = img ? img.getAttribute("src") : "";
    var ov = document.createElement("div");
    ov.className = "crack-overlay";
    ov.setAttribute("aria-hidden", "true");
    var pic = '<img src="' + src + '" alt="">';
    ov.innerHTML = '<div class="crack-tablet">' +
      '<div class="crack-half crack-l">' + pic + '</div>' +
      '<div class="crack-half crack-r">' + pic + '</div>' +
      '<svg class="crack-line" viewBox="0 0 100 100" preserveAspectRatio="none">' +
      '<polyline points="52,0 46,18 55,32 44,48 54,64 46,80 52,100"/></svg></div>';
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add("shake"); });
    setTimeout(function () { ov.classList.add("split"); }, 380);
    setTimeout(function () { ov.remove(); done(); }, 1150);
  }
  Array.prototype.forEach.call(document.querySelectorAll(".tablet[data-god]"), function (btn) {
    btn.addEventListener("click", function () {
      if (busy) return;
      busy = true;
      if (reduceMotion) { showGod(btn); busy = false; return; }
      crackOpen(btn, function () { showGod(btn); busy = false; });
    });
  });
  closeBtn.addEventListener("click", close);
  modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) close(); });
})();

// ----- Coloring page: pick a color and paint a part of the picture -----
(function () {
  var tab = document.getElementById("tab-coloring");
  if (!tab) return;
  var color = "#e7c15a";
  var pics = Array.prototype.slice.call(tab.querySelectorAll(".pic"));
  var picBtns = Array.prototype.slice.call(tab.querySelectorAll(".pic-btn"));
  var swatches = Array.prototype.slice.call(tab.querySelectorAll(".swatch"));
  swatches.forEach(function (sw) {
    sw.addEventListener("click", function () {
      color = sw.getAttribute("data-color");
      swatches.forEach(function (s) { s.classList.toggle("on", s === sw); });
    });
  });
  picBtns.forEach(function (pb) {
    pb.addEventListener("click", function () {
      var id = pb.getAttribute("data-pic");
      picBtns.forEach(function (b) { b.classList.toggle("active", b === pb); });
      pics.forEach(function (p) { p.hidden = p.getAttribute("data-pic") !== id; });
    });
  });
  tab.querySelectorAll(".region").forEach(function (r) {
    r.addEventListener("click", function () { r.style.fill = color; });
  });
  var reset = document.getElementById("color-reset");
  if (reset) reset.addEventListener("click", function () {
    tab.querySelectorAll(".region").forEach(function (r) { r.style.fill = ""; });
  });
})();

// ----- Guess the Animal quiz -----
(function () {
  var panel = document.getElementById("tab-animals");
  if (!panel) return;
  var all = Array.prototype.slice.call(panel.querySelectorAll(".animal-data")).map(function (d) {
    return { name: d.getAttribute("data-name"), slug: d.getAttribute("data-slug"), clue: d.getAttribute("data-clue"), fact: d.getAttribute("data-fact") };
  });
  var progress = document.getElementById("quiz-progress");
  var clue = document.getElementById("quiz-clue");
  var opts = document.getElementById("quiz-options");
  var feedback = document.getElementById("quiz-feedback");
  var next = document.getElementById("quiz-next");
  var order = [], idx = 0, score = 0;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function start() {
    order = shuffle(all.slice());
    idx = 0; score = 0;
    show();
  }

  function show() {
    if (idx >= order.length) return finish();
    var q = order[idx];
    progress.textContent = "Question " + (idx + 1) + " of " + order.length + "  \u2022  Score " + score;
    clue.textContent = q.clue;
    feedback.textContent = "";
    next.hidden = true;
    var others = shuffle(all.filter(function (a) { return a.name !== q.name; })).slice(0, 3);
    var choices = shuffle([q].concat(others));
    opts.innerHTML = "";
    choices.forEach(function (c) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", "Choice: picture " + (choices.indexOf(c) + 1));
      btn.setAttribute("data-name", c.name);
      var img = document.createElement("img");
      img.alt = "";
      img.src = "images/animals/" + c.slug + ".jpg";
      img.onerror = function () { img.remove(); btn.textContent = c.name; };
      btn.appendChild(img);
      btn.addEventListener("click", function () { answer(btn, c, q); });
      opts.appendChild(btn);
    });
  }

  function answer(btn, chosen, q) {
    var buttons = Array.prototype.slice.call(opts.querySelectorAll("button"));
    buttons.forEach(function (b) { b.disabled = true; });
    if (chosen.name === q.name) {
      btn.classList.add("right");
      score++;
      feedback.textContent = "Correct! It was the " + q.name + ". " + q.fact;
    } else {
      btn.classList.add("wrong");
      buttons.forEach(function (b) { if (b.getAttribute("data-name") === q.name) b.classList.add("right"); });
      feedback.textContent = "Not quite. It was the " + q.name + ". " + q.fact;
    }
    progress.textContent = "Question " + (idx + 1) + " of " + order.length + "  \u2022  Score " + score;
    next.textContent = idx + 1 < order.length ? "Next" : "See my score";
    next.hidden = false;
  }

  function finish() {
    progress.textContent = "Quiz complete";
    clue.textContent = "You scored " + score + " out of " + order.length + ".";
    opts.innerHTML = "";
    feedback.textContent = score === order.length
      ? "Perfect! You know your animals of ancient Egypt."
      : "Well done. Play again to try for a higher score.";
    next.textContent = "Play again";
    next.hidden = false;
  }

  next.addEventListener("click", function () {
    if (next.textContent === "Play again") return start();
    if (idx + 1 < order.length) { idx++; show(); }
    else finish();
  });

  start();
})();

// ----- Pyramid Builder: drop sliding blocks onto a growing pyramid -----
(function () {
  var panel = document.getElementById("tab-pyramid");
  if (!panel) return;
  var stage = document.getElementById("pyr-stage");
  var msg = document.getElementById("pyr-msg");
  var fact = document.getElementById("pyr-fact");
  var scoreEl = document.getElementById("pyr-score");
  var drop = document.getElementById("pyr-drop");
  var again = document.getElementById("pyr-again");
  var W = 320, H = 24, BASE = 240, TARGET = 12;
  var FACTS = {
    3: "The Great Pyramid was the tallest human-made structure in the world for more than 3,800 years.",
    6: "Workers at Giza were fed bread and beer, and they had their own village near the pyramid.",
    9: "Heavy blocks were often dragged on sledges over wet sand, which made them slide more easily.",
    12: "The Great Pyramid is built from about 2.3 million blocks of stone."
  };
  var blocks, moving, moveEl, phase, running, over, last = null;

  function placed() { return blocks.length - 1; }
  function speed() { return 1.8 + 0.12 * placed(); }
  function offset() { return Math.max(0, blocks.length - 11) * H; }

  function addBlock(left, w, bottom, isMove, i) {
    var d = document.createElement("div");
    d.className = "pyr-block" + (isMove ? " pyr-move" : "");
    d.style.left = left + "px";
    d.style.width = w + "px";
    d.style.bottom = bottom + "px";
    if (!isMove) d.style.filter = "brightness(" + (1 - (i % 4) * 0.03) + ")";
    stage.appendChild(d);
    return d;
  }

  function render() {
    stage.innerHTML = "";
    var off = offset();
    blocks.forEach(function (b, i) { addBlock(b.left, b.w, i * H - off, false, i); });
    moveEl = null;
    if (running && !over) moveEl = addBlock(moving.left, moving.w, blocks.length * H - off, true, blocks.length);
    scoreEl.textContent = "Levels: " + placed() + " of " + TARGET;
  }

  function finish(text, factText) {
    over = true;
    running = false;
    msg.textContent = text;
    fact.textContent = factText || "";
    drop.disabled = true;
    again.hidden = false;
    render();
  }

  function start() {
    blocks = [{ left: (W - BASE) / 2, w: BASE }];
    moving = { left: 0, w: BASE };
    phase = -Math.PI / 2;
    over = false;
    running = true;
    drop.disabled = false;
    again.hidden = true;
    msg.textContent = "Tap Drop block to place each block.";
    fact.textContent = "";
    render();
  }

  function tryDrop() {
    if (!running || over) return;
    var prev = blocks[blocks.length - 1];
    var l = Math.max(prev.left, moving.left);
    var r = Math.min(prev.left + prev.w, moving.left + moving.w);
    var ow = r - l;
    if (ow <= 6) {
      finish("The block slipped off! You built " + placed() + " levels.", "Try again and line the block up with the one below it.");
      return;
    }
    var perfect = Math.abs(moving.left - prev.left) < 3;
    blocks.push({ left: l, w: ow });
    moving = { left: l, w: ow };
    var k = placed();
    if (k >= TARGET) {
      finish("Your pyramid is complete with " + k + " levels!", FACTS[12]);
      return;
    }
    msg.textContent = perfect ? "Perfect! Keep going." : "Nice. The top is getting narrower.";
    fact.textContent = FACTS[k] || "";
    render();
  }

  function frame(t) {
    if (last === null) last = t;
    var dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (running && !over && moveEl && !panel.hidden) {
      phase += speed() * dt;
      moving.left = (W - moving.w) / 2 * (1 + Math.sin(phase));
      moveEl.style.left = moving.left + "px";
    }
    requestAnimationFrame(frame);
  }

  drop.addEventListener("click", tryDrop);
  stage.addEventListener("click", tryDrop);
  stage.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tryDrop(); }
  });
  again.addEventListener("click", start);
  start();
  requestAnimationFrame(frame);
})();

// ----- Memory Match: find the pairs of Egyptian symbols -----
(function () {
  var grid = document.getElementById("mm-grid");
  if (!grid) return;
  var msg = document.getElementById("mm-msg");
  var movesEl = document.getElementById("mm-moves");
  var again = document.getElementById("mm-again");
  var C = "#7a3d12";
  var ITEMS = [
    { id: "ankh", name: "Ankh", svg: '<ellipse cx="30" cy="19" rx="9" ry="12" fill="none" stroke="' + C + '" stroke-width="5"/><path d="M30 31 V56 M18 40 H42" stroke="' + C + '" stroke-width="5" fill="none"/>' },
    { id: "pyramid", name: "Pyramid", svg: '<polygon points="30,8 54,50 6,50" fill="' + C + '"/><rect x="4" y="50" width="52" height="4" fill="' + C + '"/>' },
    { id: "scarab", name: "Scarab", svg: '<ellipse cx="30" cy="36" rx="15" ry="19" fill="' + C + '"/><circle cx="30" cy="16" r="6" fill="' + C + '"/><path d="M15 30 L4 24 M15 40 L4 42 M45 30 L56 24 M45 40 L56 42" stroke="' + C + '" stroke-width="3"/>' },
    { id: "lotus", name: "Lotus", svg: '<path d="M30 52 C20 40 16 28 30 10 C44 28 40 40 30 52 Z" fill="' + C + '"/><path d="M30 52 C12 46 8 30 20 24 C24 36 28 44 30 52 Z" fill="' + C + '"/><path d="M30 52 C48 46 52 30 40 24 C36 36 32 44 30 52 Z" fill="' + C + '"/>' },
    { id: "eye", name: "Eye of Horus", svg: '<path d="M6 30 Q30 4 54 30 Q30 56 6 30 Z" fill="none" stroke="' + C + '" stroke-width="4"/><circle cx="30" cy="30" r="9" fill="' + C + '"/>' },
    { id: "feather", name: "Ma\u2019at Feather", svg: '<path d="M30 6 C46 20 46 42 30 56 C14 42 14 20 30 6 Z" fill="' + C + '"/><path d="M30 8 V56" stroke="#fff8e6" stroke-width="2"/>' },
    { id: "sun", name: "Sun Disk", svg: '<circle cx="30" cy="30" r="13" fill="' + C + '"/><path d="M30 4 V12 M30 48 V56 M4 30 H12 M48 30 H56 M11 11 L17 17 M49 49 L43 43 M49 11 L43 17 M11 49 L17 43" stroke="' + C + '" stroke-width="4"/>' },
    { id: "papyrus", name: "Papyrus", svg: '<path d="M20 56 V14 M30 56 V8 M40 56 V14" stroke="' + C + '" stroke-width="4"/><ellipse cx="20" cy="12" rx="5" ry="8" fill="' + C + '"/><ellipse cx="30" cy="6" rx="5" ry="8" fill="' + C + '"/><ellipse cx="40" cy="12" rx="5" ry="8" fill="' + C + '"/>' }
  ];
  var first = null, lock = false, moves = 0, found = 0;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function flip(b, c) {
    if (lock || b.classList.contains("flipped") || b.classList.contains("matched")) return;
    b.classList.add("flipped");
    if (!first) { first = { b: b, c: c }; return; }
    moves++;
    movesEl.textContent = "Moves: " + moves;
    if (first.c.id === c.id) {
      first.b.classList.add("matched");
      b.classList.add("matched");
      found++;
      first = null;
      if (found === ITEMS.length) {
        msg.textContent = "You found all " + ITEMS.length + " pairs in " + moves + " moves!";
        again.textContent = "Play again";
      } else {
        msg.textContent = "Match! That is the " + c.name + ".";
      }
    } else {
      lock = true;
      var a = first.b;
      first = null;
      msg.textContent = "Not a match. Try again.";
      setTimeout(function () {
        a.classList.remove("flipped");
        b.classList.remove("flipped");
        lock = false;
      }, 900);
    }
  }

  function build() {
    grid.innerHTML = "";
    first = null; lock = false; moves = 0; found = 0;
    msg.textContent = "Find the matching pairs.";
    movesEl.textContent = "Moves: 0";
    again.textContent = "New game";
    shuffle(ITEMS.concat(ITEMS)).forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "mm-card";
      b.setAttribute("aria-label", "Hidden card");
      b.innerHTML = '<span class="mm-inner"><span class="mm-face mm-front"></span>' +
        '<span class="mm-face mm-back"><svg viewBox="0 0 60 60" aria-hidden="true">' + c.svg + '</svg>' +
        '<img class="mm-pic" src="images/more/match-' + c.id + '.jpg" alt="" onerror="this.remove()">' +
        '<span class="mm-name">' + c.name + '</span></span></span>';
      b.addEventListener("click", function () { flip(b, c); });
      grid.appendChild(b);
    });
  }

  again.addEventListener("click", build);
  build();
})();

// ----- Nile Map Explorer: tap a city to learn about it (north is up) -----
(function () {
  var box = document.getElementById("nile-map");
  var info = document.getElementById("nile-info");
  if (!box || !info) return;
  var NS = "http://www.w3.org/2000/svg";
  var CITIES = JSON.parse(box.getAttribute("data-cities") || "[]");
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }
  // Smooth curve through points (Catmull-Rom converted to cubic Bezier)
  function smooth(pts) {
    var d = "M" + pts[0][0] + " " + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += " C" + c1x.toFixed(1) + " " + c1y.toFixed(1) + " " + c2x.toFixed(1) + " " + c2y.toFixed(1) + " " + p2[0] + " " + p2[1];
    }
    return d;
  }
  // Geography is drawn south-at-top and then rotated 180 degrees about the centre,
  // so the final map has north at the top, the Mediterranean on top, and the Nile flowing north.
  var RIVER = [[62, 24], [70, 58], [80, 100], [92, 128], [100, 160], [108, 190], [116, 214], [126, 240],
               [134, 266], [144, 296], [152, 326], [160, 360], [170, 392], [180, 420], [192, 458],
               [200, 486], [208, 512], [214, 540]];
  var DELTA = [
    [[214, 540], [222, 556], [230, 572]],
    [[212, 530], [216, 552], [212, 574]],
    [[210, 522], [204, 548], [194, 574]],
    [[208, 516], [226, 530], [246, 572]],
    [[206, 512], [186, 532], [180, 574]]
  ];
  function place(x, y) { return [360 - x, 600 - y]; }

  var svg = el("svg", { viewBox: "0 0 360 600", role: "img", "aria-label": "Map of the Nile from the Mediterranean at Alexandria south to Lake Nasser at Abu Simbel, with north at the top" }, box);
  var defs = el("defs", {}, svg);
  var grad = el("linearGradient", { id: "nile-sand", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el("stop", { offset: "0", "stop-color": "#f1d9a2" }, grad);
  el("stop", { offset: "1", "stop-color": "#d9ad6a" }, grad);
  el("rect", { x: 0, y: 0, width: 360, height: 600, fill: "url(#nile-sand)" }, svg);

  var geo = el("g", { transform: "rotate(180 180 300)" }, svg);
  // Lake Nasser (south end, drawn at the top before rotation)
  el("path", { d: "M10 0 L120 0 L110 30 Q98 60 74 56 Q44 56 28 40 Q14 24 10 0 Z", fill: "#6fa6c8", opacity: "0.9" }, geo);
  // Floodplain
  el("path", { d: smooth(RIVER), fill: "none", stroke: "#a9b862", "stroke-width": 26, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: "0.85" }, geo);
  el("path", { d: "M214 540 L246 572 L180 574 Z", fill: "#a9b862", opacity: "0.85" }, geo);
  // River
  el("path", { d: smooth(RIVER), fill: "none", stroke: "#3d7fae", "stroke-width": 7, "stroke-linecap": "round", "stroke-linejoin": "round" }, geo);
  el("path", { d: smooth(RIVER), fill: "none", stroke: "#8cc3e3", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: "0.7" }, geo);
  DELTA.forEach(function (pts) {
    el("path", { d: smooth(pts), fill: "none", stroke: "#3d7fae", "stroke-width": 3, "stroke-linecap": "round" }, geo);
  });

  // Labels and the sea, drawn upright in final coordinates
  el("path", { d: "M0 0 L360 0 L360 18 Q330 26 300 18 T240 18 T180 18 T120 18 T60 18 T0 18 Z", fill: "#3f7fae" }, svg);
  el("path", { d: "M0 18 Q30 26 60 18 T120 18 T180 18 T240 18 T300 18 T360 18", fill: "none", stroke: "#e8f4fa", "stroke-width": 1.5, opacity: "0.8" }, svg);
  el("text", { x: 120, y: 14, "font-size": 10, "font-style": "italic", fill: "#eaf6ff" }, svg).textContent = "Mediterranean Sea";
  el("text", { x: 340, y: 300, "font-size": 11, "letter-spacing": 2, "text-anchor": "end", fill: "#9a6a34", "font-style": "italic" }, svg).textContent = "EASTERN DESERT";
  el("text", { x: 20, y: 300, "font-size": 11, "letter-spacing": 2, fill: "#9a6a34", "font-style": "italic" }, svg).textContent = "WESTERN DESERT";
  el("text", { x: 350, y: 596, "font-size": 9, "font-style": "italic", "text-anchor": "end", fill: "#eaf6ff" }, svg).textContent = "Lake Nasser";
  // Compass (bottom left)
  el("path", { d: "M26 530 L30 546 L26 542 L22 546 Z", fill: "#7a3d12" }, svg);
  el("text", { x: 26, y: 526, "font-size": 11, "text-anchor": "middle", fill: "#3b2412", "font-weight": "bold" }, svg).textContent = "N";

  var selected = null;
  function show(c, g) {
    if (selected) selected.classList.remove("on");
    selected = g;
    g.classList.add("on");
    info.textContent = "";
    if (c.pic) {
      var img = document.createElement("img");
      img.className = "nile-pic";
      img.src = "images/more/" + c.pic;
      img.alt = "";
      img.onerror = function () { img.remove(); };
      info.appendChild(img);
    }
    var h = document.createElement("h3"); h.textContent = c.name;
    var p = document.createElement("p"); p.textContent = c.text;
    info.appendChild(h); info.appendChild(p);
  }
  CITIES.forEach(function (c) {
    var q = place(c.x, c.y);
    var g = el("g", { class: "nile-city", tabindex: "0", role: "button", "aria-label": c.name }, svg);
    el("circle", { cx: q[0], cy: q[1], r: 6 }, g);
    var t2 = el("text", { x: q[0] - 10, y: q[1] + 4, "text-anchor": "end" }, g);
    t2.textContent = c.name;
    g.addEventListener("click", function () { show(c, g); });
    g.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(c, g); }
    });
  });
  info.innerHTML = "<h3>The Nile</h3><p>Tap a city on the map to learn about it.</p>";
})();

// ----- Bookshelf: pull a book off the shelf, open its cover, and read on the same page -----
(function () {
  var stage = document.getElementById("bk-stage");
  if (!stage) return;
  var cover = document.getElementById("bk-cover");
  var img = document.getElementById("bk-img");
  var num = document.getElementById("bk-num");
  var ttl = document.getElementById("bk-title");
  var reader = document.getElementById("bk-reader-body");
  var closeBtn = document.getElementById("bk-close");
  var src = "";
  var timers = [];
  var lastSpine = null;

  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function openBook(spine) {
    clearTimers();
    lastSpine = spine;
    src = spine.getAttribute("data-src");
    img.src = spine.getAttribute("data-cover");
    img.alt = "";
    num.textContent = spine.getAttribute("data-num") || "";
    ttl.textContent = spine.getAttribute("data-title") || "";
    reader.innerHTML = "";
    stage.classList.remove("opened", "pulled");
    stage.classList.add("open");
    document.body.style.overflow = "hidden";
    void stage.offsetWidth;
    stage.classList.add("pulled");
    timers.push(setTimeout(function () { closeBtn.focus(); }, 300));
  }

  function loadStory() {
    if (!src) return;
    reader.innerHTML = '<p class="narr-msg" style="text-align:center;padding-top:40px">Opening the book...</p>';
    fetch(src).then(function (r) {
      if (!r.ok) throw new Error("bad status");
      return r.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      var art = doc.querySelector("article.paper");
      reader.innerHTML = art ? art.outerHTML : "<p>This story could not be opened.</p>";
      document.getElementById("bk-reader").scrollTop = 0;
    }).catch(function () {
      reader.innerHTML = "<p>This story could not be opened.</p>";
    });
  }

  function openCover() {
    if (stage.classList.contains("opened")) return;
    stage.classList.add("opened");
    loadStory();
  }

  function closeBook() {
    if (!stage.classList.contains("open")) return;
    clearTimers();
    stage.classList.remove("opened");
    stage.classList.remove("pulled");
    timers.push(setTimeout(function () {
      stage.classList.remove("open");
      reader.innerHTML = "";
      document.body.style.overflow = "";
      if (lastSpine) lastSpine.focus();
    }, 900));
  }

  document.querySelectorAll(".spine").forEach(function (sp) {
    sp.addEventListener("click", function () { openBook(sp); });
  });
  cover.addEventListener("click", openCover);
  cover.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCover(); }
  });
  closeBtn.addEventListener("click", closeBook);
  stage.querySelector(".bk-backdrop").addEventListener("click", closeBook);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeBook();
  });
})();
