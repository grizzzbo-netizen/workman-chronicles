/* Reading options for story pages: text size and color theme. Saved in the reader's browser. */
(function () {
  var KEY = "workman-chronicles-reading";
  var THEMES = [
    { id: "classic", label: "Classic" },
    { id: "contrast", label: "High contrast" },
    { id: "sepia", label: "Sepia" },
    { id: "dark", label: "Night" }
  ];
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

  // Panel
  var panel = document.createElement("div");
  panel.className = "rd-panel";
  panel.setAttribute("role", "group");
  panel.setAttribute("aria-label", "Reading options");
  panel.innerHTML =
    '<span class="rd-title">Reading</span>' +
    '<button type="button" id="rd-smaller" aria-label="Smaller text">A&minus;</button>' +
    '<span id="rd-size-label" class="rd-size"></span>' +
    '<button type="button" id="rd-larger" aria-label="Larger text">A+</button>' +
    '<label class="rd-label">Colors ' +
    '<select id="rd-theme" aria-label="Color theme">' +
    THEMES.map(function (t) { return '<option value="' + t.id + '">' + t.label + "</option>"; }).join("") +
    "</select></label>";
  document.body.appendChild(panel);

  document.getElementById("rd-smaller").addEventListener("click", function () {
    prefs.step = Math.max(0, prefs.step - 1); save(); apply();
  });
  document.getElementById("rd-larger").addEventListener("click", function () {
    prefs.step = Math.min(SCALES.length - 1, prefs.step + 1); save(); apply();
  });
  document.getElementById("rd-theme").addEventListener("change", function (e) {
    prefs.theme = e.target.value; save(); apply();
  });

  apply();
})();
