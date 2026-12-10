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

  function drawLetter(c, context, fill) {
    context.save();
    context.font = "bold 290px Georgia, 'Times New Roman', serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = fill;
    context.fillText(c, W / 2, H / 2 + 14);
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
      drawLetter(CHARS[idx], ctx, "rgba(31,78,140,0.22)");
      ctx.save();
      ctx.font = "bold 290px Georgia, 'Times New Roman', serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.strokeStyle = "#1f4e8c"; ctx.lineWidth = 4;
      ctx.setLineDash([]);
      ctx.strokeText(CHARS[idx], W / 2, H / 2 + 14);
      ctx.restore();
    } else {
      drawLetter(CHARS[idx], ctx, "rgba(201,154,46,0.22)");
      ctx.save();
      ctx.font = "bold 290px Georgia, 'Times New Roman', serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.strokeStyle = "rgba(59,36,18,0.55)"; ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      ctx.strokeText(CHARS[idx], W / 2, H / 2 + 14);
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
