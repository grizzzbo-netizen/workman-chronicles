/* Bookmarks for story pages. Saved in the reader's own browser (localStorage). */
(function () {
  var KEY = "workman-chronicles-bookmarks";
  var slug = location.pathname.split("/").pop();
  var paras = Array.prototype.slice.call(document.querySelectorAll("article p[id^='p-']"));
  if (!paras.length) return;

  function readAll() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; }
  }
  function writeAll(o) {
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
  }
  function currentIndex() {
    var best = 0;
    for (var i = 0; i < paras.length; i++) {
      if (paras[i].getBoundingClientRect().top < window.innerHeight * 0.4) best = i;
      else break;
    }
    return best;
  }
  function toast(msg) {
    var t = document.createElement("div");
    t.className = "bm-toast";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add("bm-hide"); }, 1800);
    setTimeout(function () { t.remove(); }, 2300);
  }

  // Floating bookmark button
  var btn = document.createElement("button");
  btn.className = "bm-btn";
  btn.type = "button";
  btn.setAttribute("aria-label", "Bookmark this spot");
  btn.textContent = "\u{13002} Bookmark this spot";
  document.body.appendChild(btn);

  // Resume banner at the top of the story
  var resume = document.createElement("button");
  resume.className = "bm-resume";
  resume.type = "button";
  resume.style.display = "none";
  var back = document.querySelector("a.back");
  if (back && back.parentNode) back.parentNode.insertBefore(resume, back.nextSibling);

  function refresh() {
    var mark = readAll()[slug];
    if (mark && paras[mark.i]) {
      resume.style.display = "inline-block";
      resume.textContent = "Continue from your bookmark (" + mark.d + ")";
      btn.textContent = "\u{13002} Move bookmark to this spot";
    } else {
      resume.style.display = "none";
      btn.textContent = "Bookmark this spot";
    }
  }

  btn.addEventListener("click", function () {
    var o = readAll();
    var i = currentIndex();
    o[slug] = { i: i, d: new Date().toLocaleString() };
    writeAll(o);
    refresh();
    toast("Bookmark saved");
  });

  resume.addEventListener("click", function () {
    var mark = readAll()[slug];
    if (mark && paras[mark.i]) {
      paras[mark.i].scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  refresh();
})();
