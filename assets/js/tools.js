/* Free tools: wa.me link generator, WhatsApp QR code, message cost calculator, lost-lead calculator.
   Everything runs in the browser. Nothing is sent to a server. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- link generator + QR ---------- */
  var cc = $("lgCc");
  if (cc) {
    var COUNTRIES = [
      ["India", "91"], ["United States / Canada", "1"], ["United Kingdom", "44"], ["United Arab Emirates", "971"],
      ["Saudi Arabia", "966"], ["Singapore", "65"], ["Australia", "61"], ["Nepal", "977"], ["Bangladesh", "880"],
      ["Sri Lanka", "94"], ["Pakistan", "92"], ["Qatar", "974"], ["Kuwait", "965"], ["Oman", "968"],
      ["Malaysia", "60"], ["Indonesia", "62"], ["South Africa", "27"], ["Nigeria", "234"], ["Kenya", "254"],
      ["Germany", "49"], ["France", "33"], ["Brazil", "55"]
    ];
    cc.innerHTML = COUNTRIES.map(function (c) { return '<option value="' + c[1] + '">' + c[0] + " (+" + c[1] + ")</option>"; }).join("");

    var num = $("lgNum"), msg = $("lgMsg"), err = $("lgErr"), out = $("lgLink");
    var copyBtn = $("lgCopy"), testBtn = $("lgTest"), htmlOut = $("lgHtml"), copyHtml = $("lgCopyHtml");
    var qrOut = $("qrOut"), qrPng = $("qrPng"), qrSvg = $("qrSvg"), qrSize = $("qrSize"), qrFg = $("qrFg");
    var link = "";

    var build = function () {
      var digits = num.value.replace(/\D/g, "").replace(/^0+/, "");
      /* if the user pasted the number with the country code already, do not double it */
      if (digits.indexOf(cc.value) === 0 && digits.length > cc.value.length + 7) digits = digits.slice(cc.value.length);
      var ok = digits.length >= 6 && digits.length <= 14;
      err.hidden = !num.value || ok;
      if (!ok) return "";
      var url = "https://wa.me/" + cc.value + digits;
      var m = msg.value.trim();
      return m ? url + "?text=" + encodeURIComponent(m) : url;
    };

    var makeQr = function (cell, margin) {
      var qr = qrcode(0, "M");
      qr.addData(link);
      qr.make();
      return qr;
    };

    var update = function () {
      link = build();
      if (out) {
        out.textContent = link || (qrOut ? "" : "Enter a number to see your link");
      }
      if (copyBtn) {
        copyBtn.disabled = !link;
        testBtn.setAttribute("aria-disabled", link ? "false" : "true");
        testBtn.href = link || "#";
        copyHtml.disabled = !link;
        htmlOut.textContent = link
          ? '<a href="' + link.replace(/"/g, "&quot;") + '" target="_blank" rel="noopener" style="display:inline-block;background:#25D366;color:#fff;padding:12px 20px;border-radius:999px;font-weight:700;text-decoration:none;font-family:sans-serif">Chat on WhatsApp</a>'
          : "Your button code appears here.";
      }
      if (qrOut && window.qrcode) {
        qrPng.disabled = qrSvg.disabled = !link;
        if (!link) {
          qrOut.innerHTML = '<p class="qr-empty">Enter a number to generate your QR code</p>';
        } else {
          var q = makeQr();
          qrOut.innerHTML = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }).replace(/fill="black"/g, 'fill="' + qrFg.value + '"');
          var svg = qrOut.querySelector("svg");
          if (svg) { svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "WhatsApp QR code"); }
        }
      }
    };

    var flash = function (btn, text) {
      var old = btn.textContent;
      btn.textContent = text;
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    var copy = function (text, btn) {
      var done = function () { flash(btn, "Copied ✓"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
      function fallback() {
        var t = document.createElement("textarea");
        t.value = text; document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); done(); } catch (e) { flash(btn, "Press Ctrl+C"); }
        document.body.removeChild(t);
      }
    };
    var save = function (blob, name) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    };

    if (copyBtn) {
      copyBtn.addEventListener("click", function () { if (link) copy(link, copyBtn); });
      copyHtml.addEventListener("click", function () { if (link) copy(htmlOut.textContent, copyHtml); });
    }
    if (qrOut) {
      qrSvg.addEventListener("click", function () {
        if (!link) return;
        var svg = qrOut.querySelector("svg");
        save(new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }), "whatsapp-qr-code.svg");
      });
      qrPng.addEventListener("click", function () {
        if (!link) return;
        var q = makeQr(), n = q.getModuleCount(), size = +qrSize.value, margin = 2;
        var cell = size / (n + margin * 2), c = document.createElement("canvas");
        c.width = c.height = size;
        var g = c.getContext("2d");
        g.fillStyle = "#fff"; g.fillRect(0, 0, size, size);
        g.fillStyle = qrFg.value;
        for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) {
          if (q.isDark(r, k)) g.fillRect(Math.floor((k + margin) * cell), Math.floor((r + margin) * cell), Math.ceil(cell), Math.ceil(cell));
        }
        c.toBlob(function (b) { save(b, "whatsapp-qr-code.png"); }, "image/png");
      });
    }
    ["input", "change"].forEach(function (ev) { $("lgForm").addEventListener(ev, update); });
    update();
  }

  /* ---------- message cost calculator ---------- */
  if ($("mcForm")) {
    var RATES = { marketing: 1, utility: 0.15 };
    var inr = function (n, d) { return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }); };
    var money = function (n) { return inr(n, Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2); };
    var mcPeople = $("mcPeople"), mcTimes = $("mcTimes");
    var mcCalc = function () {
      var people = Math.max(0, Math.floor(+mcPeople.value || 0)), times = Math.min(60, Math.max(1, Math.floor(+mcTimes.value || 1)));
      var cat = document.querySelector('input[name="mcCat"]:checked').value, other = cat === "marketing" ? "utility" : "marketing";
      var msgs = people * times, cost = msgs * RATES[cat], alt = msgs * RATES[other];
      $("mcTotal").textContent = money(cost);
      $("mcLine").textContent = people.toLocaleString("en-IN") + " people × " + times + " " + cat + " message" + (times > 1 ? "s" : "") + " × " + inr(RATES[cat], 2);
      $("mcMsgs").textContent = msgs.toLocaleString("en-IN");
      $("mcRate").textContent = inr(RATES[cat], 2);
      $("mcYear").textContent = money(cost * 12);
      $("mcAlt").textContent = "The same send as " + other[0].toUpperCase() + other.slice(1) + " messages would cost " + money(alt) + ".";
      document.querySelectorAll("#mcQuick button").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.v === people); });
    };
    $("mcQuick").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; mcPeople.value = b.dataset.v; mcCalc(); });
    $("mcMinus").addEventListener("click", function () { mcTimes.value = Math.max(1, (+mcTimes.value || 1) - 1); mcCalc(); });
    $("mcPlus").addEventListener("click", function () { mcTimes.value = Math.min(60, (+mcTimes.value || 1) + 1); mcCalc(); });
    $("mcForm").addEventListener("input", mcCalc);
    $("mcForm").addEventListener("change", mcCalc);
    mcCalc();
  }

  /* ---------- lost-lead calculator ---------- */
  if ($("calcForm")) {
    var fmt = function (n) { return "₹" + Math.round(n).toLocaleString("en-IN"); };
    var calc = function () {
      var leads = +$("cLeads").value, miss = +$("cMiss").value / 100, conv = +$("cConv").value / 100, val = Math.max(0, +$("cVal").value || 0);
      $("oLeads").textContent = leads.toLocaleString("en-IN");
      $("oMiss").textContent = $("cMiss").value + "%";
      $("oConv").textContent = $("cConv").value + "%";
      var late = leads * miss, cust = late * conv;
      $("rLate").textContent = Math.round(late).toLocaleString("en-IN");
      $("rCust").textContent = cust.toFixed(1);
      $("rBig").textContent = fmt(cust * val);
    };
    ["cLeads", "cMiss", "cConv", "cVal"].forEach(function (id) { $(id).addEventListener("input", calc); });
    calc();
  }
})();
