/* Reading options: text size and color theme.
   Chosen on the home page (Options tab); applied on every page. Saved in the reader's browser. */
(function () {
  var KEY = "workman-chronicles-reading";
  var SCALES = [0.9, 1, 1.15, 1.3, 1.5];
  var prefs = { theme: "classic", step: 1 };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved) prefs = Object.assign(prefs, saved);
  } catch (e) {}

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) {}
  }
  function apply() {
    var root = document.documentElement;
    root.setAttribute("data-theme", prefs.theme);
    root.style.setProperty("--text-scale", SCALES[prefs.step]);
    var sel = document.getElementById("rd-theme");
    if (sel) sel.value = prefs.theme;
    var label = document.getElementById("rd-size-label");
    if (label) label.textContent = Math.round(SCALES[prefs.step] * 100) + "%";
  }

  var smaller = document.getElementById("rd-smaller");
  var larger = document.getElementById("rd-larger");
  var theme = document.getElementById("rd-theme");
  if (smaller) smaller.addEventListener("click", function () {
    prefs.step = Math.max(0, prefs.step - 1); save(); apply();
  });
  if (larger) larger.addEventListener("click", function () {
    prefs.step = Math.min(SCALES.length - 1, prefs.step + 1); save(); apply();
  });
  if (theme) theme.addEventListener("change", function (e) {
    prefs.theme = e.target.value; save(); apply();
  });

  apply();
})();
