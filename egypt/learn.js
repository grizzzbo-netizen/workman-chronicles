/* Learn & Play: letter and number tracing, and barley math (addition and subtraction). */
(function () {
  var root = document.getElementById("tab-learn");
  if (!root) return;

  // ---------- Sub-tabs ----------
  var subBtns = Array.prototype.slice.call(root.querySelectorAll(".sub-btn"));
  var traceBox = document.getElementById("sub-trace");
  var mathBox = document.getElementById("sub-math");
  subBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var which = b.getAttribute("data-sub");
      subBtns.forEach(function (x) { x.classList.toggle("active", x === b); });
      traceBox.hidden = which !== "trace";
      mathBox.hidden = which !== "math";
      if (which === "math" && !mathStarted) startMath();
    });
  });

  // ================= TRACING =================
  var CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("");
  var canvas = document.getElementById("trace-canvas");
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;
  var idx = 0;
  var ink = document.createElement("canvas");
  ink.width = W; ink.height = H;
  var inkCtx = ink.getContext("2d");
  var mask = document.createElement("canvas");
  mask.width = W; mask.height = H;
  var maskCtx = mask.getContext("2d");
  var drawing = false, last = null, showHint = false, hintTimer = null, done = false;

  var traceChar = document.getElementById("trace-char");
  var traceCount = document.getElementById("trace-count");
  var traceMsg = document.getElementById("trace-msg");

  // Simple stroke letters and numbers for young children.
  // Each glyph is a list of lines drawn in a 100 x 140 box.
  var GLYPHS = {
    A: [[[0,140],[50,0],[100,140]], [[22,90],[78,90]]],
    B: [[[0,0],[0,140],[70,140],[90,120],[90,90],[70,70],[0,70]], [[0,0],[65,0],[85,20],[85,50],[65,70]]],
    C: [[[100,20],[80,0],[20,0],[0,20],[0,120],[20,140],[80,140],[100,120]]],
    D: [[[0,0],[0,140],[60,140],[100,100],[100,40],[60,0],[0,0]]],
    E: [[[100,0],[0,0],[0,140],[100,140]], [[0,70],[80,70]]],
    F: [[[100,0],[0,0],[0,140]], [[0,70],[80,70]]],
    G: [[[100,20],[80,0],[20,0],[0,20],[0,120],[20,140],[80,140],[100,120],[100,80],[55,80]]],
    H: [[[0,0],[0,140]], [[100,0],[100,140]], [[0,70],[100,70]]],
    I: [[[50,0],[50,140]], [[25,0],[75,0]], [[25,140],[75,140]]],
    J: [[[100,0],[100,120],[80,140],[20,140],[0,120]]],
    K: [[[0,0],[0,140]], [[100,0],[0,70]], [[30,50],[100,140]]],
    L: [[[0,0],[0,140],[100,140]]],
    M: [[[0,140],[0,0],[50,90],[100,0],[100,140]]],
    N: [[[0,140],[0,0],[100,140],[100,0]]],
    O: [[[20,0],[80,0],[100,20],[100,120],[80,140],[20,140],[0,120],[0,20],[20,0]]],
    P: [[[0,140],[0,0],[70,0],[90,20],[90,50],[70,70],[0,70]]],
    Q: [[[20,0],[80,0],[100,20],[100,120],[80,140],[20,140],[0,120],[0,20],[20,0]], [[60,100],[100,140]]],
    R: [[[0,140],[0,0],[70,0],[90,20],[90,50],[70,70],[0,70]], [[50,70],[100,140]]],
    S: [[[100,20],[80,0],[20,0],[0,20],[0,50],[20,70],[80,70],[100,90],[100,120],[80,140],[20,140],[0,120]]],
    T: [[[0,0],[100,0]], [[50,0],[50,140]]],
    U: [[[0,0],[0,120],[20,140],[80,140],[100,120],[100,0]]],
    V: [[[0,0],[50,140],[100,0]]],
    W: [[[0,0],[25,140],[50,50],[75,140],[100,0]]],
    X: [[[0,0],[100,140]], [[100,0],[0,140]]],
    Y: [[[0,0],[50,70],[100,0]], [[50,70],[50,140]]],
    Z: [[[0,0],[100,0],[0,140],[100,140]]],
    "0": [[[50,0],[85,15],[100,70],[85,125],[50,140],[15,125],[0,70],[15,15],[50,0]]],
    "1": [[[20,30],[50,0],[50,140]], [[20,140],[80,140]]],
    "2": [[[0,30],[20,0],[80,0],[100,30],[100,55],[0,140],[100,140]]],
    "3": [[[0,20],[20,0],[80,0],[100,20],[100,55],[80,70],[35,70]], [[80,70],[100,90],[100,120],[80,140],[20,140],[0,120]]],
    "4": [[[80,140],[80,0],[0,100],[100,100]]],
    "5": [[[100,0],[10,0],[0,60],[70,50],[100,70],[100,120],[80,140],[20,140],[0,120]]],
    "6": [[[80,0],[20,0],[0,20],[0,120],[20,140],[80,140],[100,120],[100,85],[80,65],[20,65],[0,85]]],
    "7": [[[0,0],[100,0],[40,140]]],
    "8": [[[20,70],[0,50],[0,20],[20,0],[80,0],[100,20],[100,50],[80,70],[20,70],[0,90],[0,120],[20,140],[80,140],[100,120],[100,90],[80,70]]],
    "9": [[[100,70],[20,70],[0,50],[0,20],[20,0],[80,0],[100,20],[100,120],[80,140],[20,140],[0,120]]]
  };
  var GLYPH_W = 34; // width of the tracing band (thick, easy to follow)

  // Draw the glyph's lines onto a context, scaled to fill the canvas.
  function glyphPath(c, context) {
    var lines = GLYPHS[c] || [];
    var sc = 2.0, ox = W / 2 - 50 * sc, oy = H / 2 - 70 * sc;
    context.beginPath();
    lines.forEach(function (line) {
      line.forEach(function (pt, i) {
        var x = ox + pt[0] * sc, y = oy + pt[1] * sc;
        if (i === 0) context.moveTo(x, y); else context.lineTo(x, y);
      });
    });
    return context;
  }

  function drawLetter(c, context, color) {
    context.save();
    glyphPath(c, context);
    context.lineWidth = GLYPH_W;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = color;
    context.stroke();
    context.restore();
  }

  function buildMask() {
    maskCtx.clearRect(0, 0, W, H);
    drawLetter(CHARS[idx], maskCtx, "#000");
  }

  function render() {
    ctx.fillStyle = "#f6ead0";
    ctx.fillRect(0, 0, W, H);
    if (showHint) {
      drawLetter(CHARS[idx], ctx, "rgba(31,78,140,0.45)");
      ctx.save();
      glyphPath(CHARS[idx], ctx);
      ctx.strokeStyle = "#1f4e8c"; ctx.lineWidth = 5;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.setLineDash([]);
      ctx.stroke();
      ctx.restore();
    } else {
      drawLetter(CHARS[idx], ctx, "rgba(201,154,46,0.25)");
      ctx.save();
      glyphPath(CHARS[idx], ctx);
      ctx.strokeStyle = "rgba(59,36,18,0.6)"; ctx.lineWidth = 3;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.setLineDash([12, 10]);
      ctx.stroke();
      ctx.restore();
    }
    ctx.drawImage(ink, 0, 0);
  }

  function pos(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
  }

  function coverage() {
    var m = maskCtx.getImageData(0, 0, W, H).data;
    var k = inkCtx.getImageData(0, 0, W, H).data;
    var total = 0, hit = 0;
    for (var i = 3; i < m.length; i += 4) {
      if (m[i] > 128) {
        total++;
        if (k[i] > 40) hit++;
      }
    }
    return total ? hit / total : 0;
  }

  function stroke(from, to) {
    inkCtx.strokeStyle = "#1f4e8c";
    inkCtx.lineWidth = 26;
    inkCtx.lineCap = "round";
    inkCtx.lineJoin = "round";
    inkCtx.beginPath();
    inkCtx.moveTo(from.x, from.y);
    inkCtx.lineTo(to.x, to.y);
    inkCtx.stroke();
  }

  canvas.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    drawing = true;
    last = pos(e);
    canvas.setPointerCapture(e.pointerId);
    stroke(last, last);
    render();
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drawing) return;
    var p = pos(e);
    stroke(last, p);
    last = p;
    render();
  });
  function endStroke() {
    if (!drawing) return;
    drawing = false;
    checkLetter();
  }
  canvas.addEventListener("pointerup", endStroke);
  canvas.addEventListener("pointercancel", endStroke);

  function checkLetter() {
    if (done) return;
    var c = coverage();
    if (c >= 0.5) {
      done = true;
      var stars = c >= 0.75 ? "\u2605\u2605\u2605" : c >= 0.6 ? "\u2605\u2605\u2606" : "\u2605\u2606\u2606";
      traceMsg.textContent = "Great job! You wrote " + CHARS[idx] + "! " + stars;
      traceMsg.className = "trace-msg good";
    } else {
      traceMsg.textContent = "";
      traceMsg.className = "trace-msg";
    }
  }

  function setLetter(i) {
    idx = (i + CHARS.length) % CHARS.length;
    buildMask();
    inkCtx.clearRect(0, 0, W, H);
    done = false;
    showHint = false;
    traceChar.textContent = CHARS[idx];
    var kind = /[0-9]/.test(CHARS[idx]) ? "number" : "letter";
    traceCount.textContent = "(" + kind + " " + (idx + 1) + " of " + CHARS.length + ")";
    traceMsg.textContent = "Follow the dashed line with your finger or mouse.";
    traceMsg.className = "trace-msg";
    render();
  }

  document.getElementById("trace-next").addEventListener("click", function () { setLetter(idx + 1); });
  document.getElementById("trace-prev").addEventListener("click", function () { setLetter(idx - 1); });
  document.getElementById("trace-clear").addEventListener("click", function () {
    inkCtx.clearRect(0, 0, W, H); done = false; traceMsg.textContent = ""; render();
  });
  document.getElementById("trace-hint").addEventListener("click", function () {
    showHint = true; render();
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () { showHint = false; render(); }, 2500);
  });

  setLetter(0);

  // ================= BARLEY MATH =================
  var mathStarted = false;
  var SHEAF = "\u{1F33E}";
  var maxSel = document.getElementById("math-max");
  var countEl = document.getElementById("math-count");
  var sceneEl = document.getElementById("math-scene");
  var questionEl = document.getElementById("math-question");
  var choicesEl = document.getElementById("math-choices");
  var mathMsg = document.getElementById("math-msg");
  var againBtn = document.getElementById("math-new");
  var QUESTIONS = 10;
  var qNo = 0, score = 0, cur = null, locked = false;

  function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function makeQuestion() {
    var max = parseInt(maxSel.value, 10);
    var op = Math.random() < 0.5 ? "+" : "-";
    var a, b, ans;
    if (op === "+") {
      a = randInt(0, max - 1);
      b = randInt(1, max - a);
      ans = a + b;
    } else {
      a = randInt(1, max);
      b = randInt(1, a);
      ans = a - b;
    }
    var options = [ans];
    var guard = 0;
    while (options.length < 4 && guard < 100) {
      guard++;
      var d = ans + randInt(-3, 3);
      if (d >= 0 && d <= max * 2 && options.indexOf(d) === -1) options.push(d);
    }
    for (var extra = 0; options.length < 4; extra++) {
      if (options.indexOf(ans + extra + 4) === -1) options.push(ans + extra + 4);
    }
    return { a: a, b: b, op: op, ans: ans, options: shuffle(options) };
  }

  function drawBundles(n, cls) {
    var out = "";
    for (var i = 0; i < n; i++) out += '<span class="bundle ' + (cls || "") + '">' + SHEAF + "</span>";
    return out;
  }

  function showQuestion() {
    cur = makeQuestion();
    locked = false;
    qNo++;
    countEl.textContent = "Question " + qNo + " of " + QUESTIONS + "   \u2022   Score: " + score;
    var left = drawBundles(cur.a);
    var right = cur.op === "+"
      ? '<span class="op">+</span>' + drawBundles(cur.b)
      : '<span class="op">\u2212</span>' + drawBundles(cur.b, "gone");
    sceneEl.innerHTML = '<div class="bundle-row">' + left + right + "</div>";
    questionEl.textContent = cur.a + " " + cur.op + " " + cur.b + " = ?";
    choicesEl.innerHTML = cur.options.map(function (n) {
      return '<button type="button" class="choice" data-n="' + n + '">' + n + "</button>";
    }).join("");
    mathMsg.textContent = cur.op === "+"
      ? "Count all the bundles together."
      : "Cross out the bundles taken away, then count what is left.";
    mathMsg.className = "trace-msg";
    againBtn.hidden = true;
  }

  function finish() {
    countEl.textContent = "All done!";
    sceneEl.innerHTML = "";
    questionEl.textContent = "You got " + score + " out of " + QUESTIONS + " right!";
    var msg = score >= 9 ? "Wonderful! You're a true harvest counter!" :
              score >= 6 ? "Well done. Keep practicing!" :
              "Good effort. Try again to beat your score!";
    choicesEl.innerHTML = "";
    mathMsg.textContent = msg;
    mathMsg.className = "trace-msg good";
    againBtn.hidden = false;
  }

  function startMath() {
    mathStarted = true;
    qNo = 0; score = 0;
    showQuestion();
  }

  choicesEl.addEventListener("click", function (e) {
    var btn = e.target.closest(".choice");
    if (!btn || locked || !cur) return;
    var n = parseInt(btn.getAttribute("data-n"), 10);
    if (n === cur.ans) {
      locked = true;
      score++;
      btn.classList.add("right");
      mathMsg.textContent = "Yes! " + cur.a + " " + cur.op + " " + cur.b + " = " + cur.ans + ".";
      mathMsg.className = "trace-msg good";
      countEl.textContent = "Question " + qNo + " of " + QUESTIONS + "   \u2022   Score: " + score;
      setTimeout(function () {
        if (qNo >= QUESTIONS) finish(); else showQuestion();
      }, 1400);
    } else {
      btn.classList.add("wrong");
      btn.disabled = true;
      mathMsg.textContent = "Not quite. Count the bundles again and try another number.";
      mathMsg.className = "trace-msg";
    }
  });

  maxSel.addEventListener("change", function () { startMath(); });
  againBtn.addEventListener("click", function () { startMath(); });
})();
