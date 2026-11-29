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

  var TELAS_LAB = {
    1: ["tempo_parto", "Início"],
    2: ["tipo_pancia", "Tipo de barriga"],
    3: ["rilassamento", "Relaxamento da pele"],
    4: ["profilo", "Perfil"],
    8: ["segnali", "Sinais"],
    11: ["ostacoli", "Obstáculos"],
    12: ["analisi", "Análise"],
    13: ["riepilogo", "Resumo"],
    15: ["proposta", "Proposta"]
  };

  function informarTela(step) {
    var info = TELAS_LAB[stepId(step)];
    if (!info) return;
    try {
      if (typeof window.labTela === "function") window.labTela(info[0], info[1], current + 1);
      else (window.__labTelas = window.__labTelas || []).push([info[0], info[1], current + 1]);
    } catch (e) {}
  }

  function emitStep(step) {
    var detail = {
      stepId: stepId(step),
      name: step.getAttribute("data-name") || "",
      index: current + 1,
      total: steps.length
    };
    informarTela(step);
    document.dispatchEvent(new CustomEvent("sfida:step", { detail: detail }));
    if (typeof window.sfidaOnStep === "function") {
      try { window.sfidaOnStep(detail); } catch (e) {}
    }
  }

  var reactEl = document.getElementById("microReact");
  var reactTimer;
  var REACT = {
    tempo_parto: {
      "Meno di 1 anno": "Ok: un corpo che si sta ancora adattando.",
      "Da 1 a 5 anni": "Ok, lo mettiamo nel riepilogo.",
      "Da 5 a 10 anni": "Va bene: si può lavorare anche a distanza di anni.",
      "Più di 10 anni": "Va bene: si può lavorare anche a distanza di anni."
    },
    tipo_pancia: {
      "Pancia cadente / a grembiule": "Ok, partiamo da questa forma.",
      "Pancia gonfia": "Ok, partiamo da questa forma.",
      "Pancia a rotolino": "Ok, partiamo da questa forma.",
      "Pancia alta": "Ok, partiamo da questa forma."
    },
    rilassamento: {
      "POCA (quasi non si nota e non mi dà fastidio)": "Ok, lo teniamo presente.",
      "MEDIA (si vede, ma non è eccessiva)": "Ok, lo teniamo presente.",
      "TANTA (è molto evidente e mi dà fastidio)": "Ok, lo teniamo presente."
    },
    profilo: {
      "Sono tornata al mio peso, ma la pancia del post parto è ancora lì": "Ok: partiamo dalla pancia.",
      "Oltre alla pancia, voglio anche perdere peso": "Ok: pancia e corpo intero."
    }
  };

  function showReact(msg) {
    if (!reactEl || !msg) return;
    clearTimeout(reactTimer);
    reactEl.hidden = false;
    reactEl.textContent = msg;
    reactEl.classList.add("on");
    reactTimer = setTimeout(function () {
      reactEl.classList.remove("on");
      reactTimer = setTimeout(function () { reactEl.hidden = true; }, 220);
    }, 900);
  }

  function asList(v) {
    if (v == null || v === "") return [];
    return (Array.isArray(v) ? v : [v]).filter(Boolean);
  }

  function hasTxt(list, needle) {
    var t = list.join(" ").toLowerCase();
    return t.indexOf(String(needle).toLowerCase()) !== -1;
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var TIPO_TITLE = {
    "Pancia cadente / a grembiule": "PANCIA CADENTE",
    "Pancia gonfia": "PANCIA GONFIA",
    "Pancia a rotolino": "PANCIA A ROTOLINO",
    "Pancia alta": "PANCIA ALTA"
  };
  var TEMPO_LABEL = {
    "Meno di 1 anno": "Parto da meno di 1 anno",
    "Da 1 a 5 anni": "Parto da 1 a 5 anni",
    "Da 5 a 10 anni": "Parto da 5 a 10 anni",
    "Più di 10 anni": "Parto da più di 10 anni"
  };

  function fillDiagnosis() {
    var tipoEl = document.getElementById("dxTipo");
    var tempoEl = document.getElementById("dxTempo");
    var focusEl = document.getElementById("dxFocus");
    var trackEl = document.getElementById("dxTrack");
    var linesEl = document.getElementById("dxLines");
    if (!tipoEl || !linesEl) return;
    var tempo = (answers.tempo_parto || "").trim();
    var tipo = (answers.tipo_pancia || "").trim();
    var pelle = (answers.rilassamento || "").trim();
    var profilo = (answers.profilo || "").trim();
    var s1 = asList(answers.segnali_1);
    var s2 = asList(answers.segnali_2);
    var ost = asList(answers.ostacoli);
    tipoEl.textContent = TIPO_TITLE[tipo] || "IL TUO PROFILO";
    tempoEl.textContent = TEMPO_LABEL[tempo] || "";
    var focus = profilo.indexOf("perdere peso") !== -1
      ? "Focus: pancia e corpo intero"
      : "Focus: pancia e core";
    if (focusEl) focusEl.textContent = focus;
    if (trackEl) {
      trackEl.setAttribute("aria-label", "Punto di partenza: settimana 1 di 28. " + focus);
    }
    function line(icon, text) {
      return '<li class="dx-line"><img class="emoji" src="assets/img/emoji/' + icon + '.webp" alt="" width="96" height="96" decoding="async"><span>' + text + "</span></li>";
    }
    var items = [];
    items.push(line("check", "28 giorni con l’app: pancia e core, corpo intero e un giorno di recupero attivo."));
    if (profilo.indexOf("perdere peso") !== -1) {
      items.push(line("estrela", "Vuoi lavorare anche sul peso: ci sono anche giorni di corpo intero, gambe e cardio."));
    } else if (profilo) {
      items.push(line("check", "Il peso è tornato, la pancia no: nei giorni su addome e core lavori su questa tenuta."));
    }
    if (/TANTA/i.test(pelle)) {
      items.push(line("check", "Pelle molto rilassata: l’allenamento lavora sulla tenuta dell’addome."));
    }
    function shortSignal(s) {
      s = String(s);
      if (/Mal di schiena/i.test(s)) return "mal di schiena";
      if (/energia|stanchezza/i.test(s)) return "poca energia";
      if (/Addome debole|poco tono/i.test(s)) return "addome debole";
      if (/gonfia/i.test(s)) return "gonfiore nella giornata";
      if (/perdite/i.test(s)) return "perdite";
      if (/rapporti/i.test(s)) return "dolore nei rapporti";
      if (/stitichezza/i.test(s)) return "stitichezza";
      if (/fatica ad andare/i.test(s)) return "fatica in bagno";
      return s.split(" / ")[0].toLowerCase();
    }
    var clin = [];
    var other = [];
    s1.concat(s2).forEach(function (s) {
      if (/perdite|rapporti|stitichezza|fatica ad andare/i.test(s)) clin.push(s);
      else other.push(s);
    });
    var sig = (clin.length ? clin : other).map(shortSignal);
    if (sig.length > 2) sig = sig.slice(0, 2);
    if (clin.length) {
      items.push(line("pensando", "Hai indicato anche: " + esc(sig.join(", ")) + ". Parlane con la tua ostetrica o il medico."));
    } else if (other.length) {
      items.push(line("check", "Hai indicato anche: " + esc(sig.join(", ")) + ". Questo non sostituisce un parere medico."));
    }
    if (hasTxt(ost, "tempo") || hasTxt(ost, "stanchezza") || hasTxt(ost, "energia")) {
      items.push(line("relogio", "Poco tempo o poca energia: un video al giorno, a casa, quando hai un momento."));
    }
    if (items.length > 4) items = items.slice(0, 4);
    linesEl.innerHTML = items.join("");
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
      if (stepId(step) === 13) fillDiagnosis();
      if (step.hasAttribute("data-loading")) runLoading(step);
      emitStep(step);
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
    var progressLabel = document.getElementById("progressLabel");
    if (progressLabel) progressLabel.textContent = (i + 1) + " / " + steps.length;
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
      if (!opt.getAttribute("data-lab-resposta")) {
        opt.setAttribute("data-lab-resposta", labelOf(opt));
      }
      opt.addEventListener("click", function () {
        tap();
        if (type === "single") {
          if (group.dataset.locked) return;
          group.dataset.locked = "1";
          opts.forEach(function (o) { o.classList.remove("selected"); });
          opt.classList.add("selected");
          var chosen = labelOf(opt);
          remember(group.dataset.name, chosen);
          showReact((REACT[group.dataset.name] && REACT[group.dataset.name][chosen]) || "Ok, andiamo avanti.");
          setTimeout(function () {
            next();
            delete group.dataset.locked;
          }, 780);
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
      var stepEl = btn.closest(".step");
      var groups = stepEl ? stepEl.querySelectorAll('.options[data-type="multi"]') : [];
      var missing = false;
      Array.prototype.forEach.call(groups, function (group) {
        if (!group.querySelector(".opt.selected")) missing = true;
      });
      if (missing) {
        btn.classList.remove("shake");
        void btn.offsetWidth;
        btn.classList.add("shake");
        return;
      }
      if (groups.length) showReact("Ok, andiamo avanti.");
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

  var requested = parseInt(new URLSearchParams(window.location.search).get("etapa"), 10);
  var hashStep = parseInt(String(window.location.hash || "").replace("#", ""), 10);
  var startId = requested >= 1 ? requested : (hashStep >= 1 ? hashStep : 1);
  var start = startId >= 1 && startId <= stepId(steps[steps.length - 1]) ? indexForStep(startId) : 0;
  if (steps[start].hasAttribute("data-loading")) start = 0;
  history.replaceState({ stepId: stepId(steps[start]) }, "", urlFor(steps[start]));
  show(start, true);
})();
