/* Sfida Mamma in Forma — configurazione
   Link Hotmart (in bozza: errore 005 finché il prodotto non è finalizzato).
   PRICE_ANCHOR è il prezzo barrato. PRICE_NOW è il prezzo mostrato. */
var CHECKOUT_URL = "https://pay.hotmart.com/C108705119K?off=f0boynso&checkoutMode=10";
var PRICE_ANCHOR = "49,00";
var PRICE_NOW = "24,90";

(function () {
  var STORAGE_KEY = "sfida.risposte";
  var steps = Array.prototype.slice.call(document.querySelectorAll(".step"));
  var progress = document.getElementById("progress");
  var progressTrack = document.getElementById("progressTrack");
  var backBtn = document.getElementById("back");
  var current = -1;
  var answers = readAnswers();
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  var RING = 339.3;

  document.querySelectorAll("[data-price-anchor]").forEach(function (el) {
    el.textContent = PRICE_ANCHOR;
  });
  document.querySelectorAll("[data-price-now]").forEach(function (el) {
    el.textContent = PRICE_NOW;
  });

  function tap() {
    if (navigator.vibrate) {
      try { navigator.vibrate(8); } catch (e) {}
    }
  }

  function readAnswers() {
    var params = new URLSearchParams(window.location.search);
    var fromUrl = params.get("risposte");
    if (fromUrl) {
      try {
        var parsed = JSON.parse(fromUrl);
        if (parsed && typeof parsed === "object") return parsed;
      } catch (e) {}
    }
    try {
      var stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (stored && typeof stored === "object") return stored;
    } catch (e2) {}
    return {};
  }

  function persistAnswers() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(answers)); } catch (e) {}
  }

  function queryWithAnswers() {
    var params = new URLSearchParams(window.location.search);
    if (Object.keys(answers).length) params.set("risposte", JSON.stringify(answers));
    else params.delete("risposte");
    return params.toString();
  }

  function urlFor(step) {
    var qs = queryWithAnswers();
    return (qs ? "?" + qs : "") + "#" + stepId(step);
  }

  function checkoutUrl() {
    var url = new URL(CHECKOUT_URL, window.location.href);
    new URLSearchParams(queryWithAnswers()).forEach(function (v, k) {
      if (k !== "etapa" && k !== "ttk" && !url.searchParams.has(k)) url.searchParams.set(k, v);
    });
    return url.toString();
  }

  function refreshCheckoutLinks() {
    var href = checkoutUrl();
    document.querySelectorAll("[data-checkout]").forEach(function (a) {
      a.setAttribute("href", href);
    });
  }

  function track(event, params) {
    if (typeof fbq !== "function") return;
    if (params) fbq("track", event, params);
    else fbq("track", event);
  }

  document.querySelectorAll("[data-checkout]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      tap();
      if (!CHECKOUT_URL) return;
      var href = checkoutUrl();
      var went = false;
      function go() {
        if (went) return;
        went = true;
        try {
          var next = new URL(href, window.location.href);
          var patched = new URL(a.href, window.location.href);
          ["lab", "xcod"].forEach(function (k) {
            var v = patched.searchParams.get(k);
            if (v && !next.searchParams.has(k)) {
              var q = next.searchParams.toString();
              next.search = k + "=" + encodeURIComponent(v) + (q ? "&" + q : "");
            }
          });
          href = next.toString();
        } catch (err) {}
        window.location.href = href;
      }
      track("InitiateCheckout", { value: 24.90, currency: "EUR" });
      setTimeout(go, typeof fbq === "function" ? 300 : 0);
    });
  });

  function stepId(step) {
    return parseInt(step.getAttribute("data-step"), 10);
  }

  function indexForStep(id) {
    for (var n = 0; n < steps.length; n++) if (stepId(steps[n]) >= id) return n;
    return 0;
  }

  function show(i, fromHistory) {
    if (i < 0 || i >= steps.length || i === current) return;
    var prev = current >= 0 ? steps[current] : null;
    current = i;
    var step = steps[i];
    function enter() {
      if (prev) prev.classList.remove("active", "leaving");
      Array.prototype.forEach.call(step.querySelector(".step-inner").children, function (el, n) {
        el.style.setProperty("--i", Math.min(n, 6));
      });
      step.classList.add("active");
      window.scrollTo(0, 0);
      if (step.hasAttribute("data-loading")) runLoading(step);
    }
    if (prev) {
      prev.classList.add("leaving");
      setTimeout(enter, 200);
    } else {
      enter();
    }
    progress.style.width = ((i + 1) / steps.length) * 100 + "%";
    if (progressTrack) {
      progressTrack.setAttribute("aria-valuenow", String(i + 1));
      progressTrack.setAttribute("aria-valuemax", String(steps.length));
      progressTrack.setAttribute("aria-valuetext", "Passo " + (i + 1) + " di " + steps.length);
    }
    backBtn.classList.toggle("hidden", i === 0 || step.hasAttribute("data-loading"));
    refreshCheckoutLinks();
    if (stepId(step) === 13) track("ViewContent");
    if (!fromHistory) history.pushState({ stepId: stepId(step) }, "", urlFor(step));
  }

  function next() {
    show(current + 1);
  }

  backBtn.addEventListener("click", function () {
    tap();
    history.back();
  });

  window.addEventListener("popstate", function (e) {
    var id = e.state && typeof e.state.stepId === "number"
      ? e.state.stepId
      : 1;
    var i = indexForStep(id);
    while (i > 0 && steps[i].hasAttribute("data-loading")) i--;
    show(i, true);
  });

  function labelOf(o) {
    var l = o.querySelector(".opt-label");
    return (l ? l.textContent : o.textContent).replace(/\s+/g, " ").trim();
  }

  function remember(name, value) {
    answers[name] = value;
    persistAnswers();
    if (current >= 0) history.replaceState({ stepId: stepId(steps[current]) }, "", urlFor(steps[current]));
    refreshCheckoutLinks();
  }

  document.querySelectorAll(".options").forEach(function (group) {
    var type = group.getAttribute("data-type");
    var opts = Array.prototype.slice.call(group.querySelectorAll(".opt"));
    opts.forEach(function (opt, idx) {
      opt.style.setProperty("--j", idx);
      var body = opt.querySelector(".opt-body");
      var radio = opt.querySelector(".radio");
      if (radio) radio.innerHTML = CHECK;
      if (group.getAttribute("data-icon") === "letter") {
        var letter = document.createElement("span");
        letter.className = "letter";
        letter.textContent = String.fromCharCode(65 + idx);
        body.insertBefore(letter, body.firstChild);
      }
      if (group.getAttribute("data-icon") === "emoji") {
        var end = document.createElement("span");
        end.className = "radio end";
        end.innerHTML = CHECK;
        body.appendChild(end);
      }
      opt.addEventListener("click", function () {
        tap();
        if (type === "single") {
          if (group.dataset.locked) return;
          group.dataset.locked = "1";
          opts.forEach(function (o) { o.classList.remove("selected"); });
          opt.classList.add("selected");
          remember(group.dataset.name, labelOf(opt));
          setTimeout(function () {
            next();
            delete group.dataset.locked;
          }, 420);
        } else {
          var isNone = opt.hasAttribute("data-none");
          opts.forEach(function (o) {
            if (o !== opt && (isNone || o.hasAttribute("data-none"))) o.classList.remove("selected");
          });
          opt.classList.toggle("selected");
          remember(group.dataset.name, opts.filter(function (o) {
            return o.classList.contains("selected");
          }).map(labelOf));
        }
      });
    });

    var saved = answers[group.dataset.name];
    if (saved == null) return;
    var wanted = Array.isArray(saved) ? saved : [saved];
    opts.forEach(function (opt) {
      if (wanted.indexOf(labelOf(opt)) !== -1) opt.classList.add("selected");
    });
  });

  document.querySelectorAll("[data-next]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      tap();
      var group = btn.closest(".step").querySelector('.options[data-type="multi"]');
      if (group && !group.querySelector(".opt.selected")) {
        btn.classList.remove("shake");
        void btn.offsetWidth;
        btn.classList.add("shake");
        return;
      }
      next();
    });
  });

  function runLoading(step) {
    var secs = parseFloat(step.getAttribute("data-seconds")) || 3;
    var bar = step.querySelector(".ring .bar");
    var pct = step.querySelector(".loading-pct");
    var start = performance.now();
    var idx = steps.indexOf(step);
    (function tick(now) {
      if (current !== idx) return;
      var t = Math.min(1, (now - start) / (secs * 1000));
      var p = 1 - Math.pow(1 - t, 2);
      bar.style.strokeDashoffset = String(RING * (1 - p));
      pct.textContent = Math.round(p * 100) + "%";
      if (t < 1) requestAnimationFrame(tick);
      else setTimeout(function () {
        if (current === idx) next();
      }, 350);
    })(start);
  }

  document.querySelectorAll(".carousel").forEach(function (car) {
    var slides = car.querySelectorAll(".slide");
    var dotsWrap = car.parentNode.querySelector(".dots");
    var dots = [];
    var active = 0;
    var auto = true;
    slides.forEach(function () {
      var d = document.createElement("span");
      d.className = "dot";
      dotsWrap.appendChild(d);
      dots.push(d);
    });
    function goTo(i) {
      var n = slides[i];
      car.scrollTo({ left: n.offsetLeft - (car.clientWidth - n.offsetWidth) / 2, behavior: "smooth" });
    }
    function update() {
      var center = car.scrollLeft + car.clientWidth / 2;
      var best = 0;
      var bestDist = Infinity;
      slides.forEach(function (s, i) {
        var dist = Math.abs(s.offsetLeft + s.offsetWidth / 2 - center);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      active = best;
      slides.forEach(function (s, i) { s.classList.toggle("current", i === best); });
      dots.forEach(function (d, i) { d.classList.toggle("on", i === best); });
    }
    car.addEventListener("scroll", update, { passive: true });
    ["touchstart", "mousedown", "wheel"].forEach(function (ev) {
      car.addEventListener(ev, function () { auto = false; }, { passive: true });
    });
    update();
    slides.forEach(function (s, i) {
      s.addEventListener("click", function () {
        auto = false;
        goTo((i + 1) % slides.length);
      });
    });
    setInterval(function () {
      if (!auto || !car.offsetParent) return;
      goTo((active + 1) % slides.length);
    }, 3200);
  });

  (function periodo() {
    var MESI = ["GENNAIO", "FEBBRAIO", "MARZO", "APRILE", "MAGGIO", "GIUGNO", "LUGLIO", "AGOSTO", "SETTEMBRE", "OTTOBRE", "NOVEMBRE", "DICEMBRE"];
    function formatPeriodo(now) {
      var today = new Date(now.getTime());
      today.setHours(12, 0, 0, 0);
      var daysFromMonday = (today.getDay() + 6) % 7;
      var ini = new Date(today);
      ini.setDate(today.getDate() - daysFromMonday);
      var fim = new Date(ini);
      fim.setDate(ini.getDate() + 6);
      if (ini.getMonth() === fim.getMonth()) {
        return "DAL " + ini.getDate() + " AL " + fim.getDate() + " " + MESI[fim.getMonth()];
      }
      return "DAL " + ini.getDate() + " " + MESI[ini.getMonth()] + " AL " + fim.getDate() + " " + MESI[fim.getMonth()];
    }
    var txt = formatPeriodo(new Date());
    document.querySelectorAll("[data-grupo]").forEach(function (el) {
      el.textContent = txt;
    });
  })();

  var requested = parseInt(new URLSearchParams(window.location.search).get("etapa"), 10);
  var hashStep = parseInt(String(window.location.hash || "").replace("#", ""), 10);
  var startId = requested >= 1 ? requested : (hashStep >= 1 ? hashStep : 1);
  var start = startId >= 1 && startId <= stepId(steps[steps.length - 1]) ? indexForStep(startId) : 0;
  if (steps[start].hasAttribute("data-loading")) start = 0;
  history.replaceState({ stepId: stepId(steps[start]) }, "", urlFor(steps[start]));
  show(start, true);
})();
