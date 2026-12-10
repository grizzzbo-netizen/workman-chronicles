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
    coloring: "images/names-scribe.jpg"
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
    document.body.classList.toggle("reeds-off", ["names", "egypt", "gods", "coloring", "game", "learn"].indexOf(name) !== -1);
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
  Array.prototype.forEach.call(document.querySelectorAll(".tablet[data-god]"), function (btn) {
    btn.addEventListener("click", function () {
      var src = document.getElementById("god-" + btn.getAttribute("data-god"));
      if (!src) return;
      var copy = src.cloneNode(true);
      copy.removeAttribute("hidden");
      body.innerHTML = "";
      body.appendChild(copy);
      modal.hidden = false;
      modal.scrollTop = 0;
      closeBtn.focus();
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
