(function () {
  var KEY = "workman-chronicles-narrator";
  var LABELS = { female: "Female narrator", male: "Male narrator", none: "No narration" };
  function get() { try { return localStorage.getItem(KEY) || "none"; } catch (e) { return "none"; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function render(slot) {
    var v = get();
    slot.innerHTML = "";
    if (v === "none" || !LABELS[v]) { slot.hidden = true; return; }
    slot.hidden = false;
    var n = slot.getAttribute("data-book");
    var src = "../audio/book" + n + "-" + v + ".mp3";
    var box = document.createElement("div");
    box.className = "narr-box";
    var title = document.createElement("div");
    title.className = "narr-title";
    title.textContent = "Listen: " + LABELS[v];
    var a = document.createElement("audio");
    a.controls = true;
    a.preload = "metadata";
    a.src = src;
    var msg = document.createElement("p");
    msg.className = "narr-msg";
    a.addEventListener("error", function () { msg.textContent = "The narration for this story is not ready yet."; });
    var dl = document.createElement("a");
    dl.href = src;
    dl.setAttribute("download", "");
    dl.className = "narr-dl";
    dl.textContent = "Download MP3";
    box.appendChild(title);
    box.appendChild(a);
    box.appendChild(dl);
    box.appendChild(msg);
    slot.appendChild(box);
  }

  function refresh() { document.querySelectorAll(".narr").forEach(render); }

  var radios = document.querySelectorAll('input[name="narrator"]');
  radios.forEach(function (r) {
    r.checked = (r.value === get());
    r.addEventListener("change", function () { set(r.value); refresh(); });
  });
  refresh();
})();
