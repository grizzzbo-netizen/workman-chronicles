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
    animals: "images/egypt-nile-info.jpg"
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
    document.body.classList.toggle("reeds-off", ["names", "egypt", "gods", "coloring", "animals", "game", "learn"].indexOf(name) !== -1);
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
