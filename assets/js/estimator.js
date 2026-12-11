/* Smile Estimator: the site's lead form, built as a live price calculator.
   Four small yeses: what (treatment) > details > when > who. The price updates on every tap, running offers are
   applied or recommended, and the last step sends one WhatsApp message with the whole estimate.
   Data: window.EST (content.json "estimator"), window.OFFERS (site.js, from content.json "campaigns").
   PostHog events: estimate_start, estimate_step, estimate_sent. */
(function () {
  "use strict";
  var E = window.EST, root = document.querySelector("[data-est]");
  if (!E || !root) return;
  var SITE = window.SITE || {}, OFFERS = window.OFFERS || [];
  var track = window.siteTrack || function () {};
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s) { return root.querySelector(s); };
  var form = $("[data-est-form]"), nextBtn = $("[data-est-next]"), backBtn = $("[data-est-back]");
  var totalEl = $("[data-est-total]"), wasEl = $("[data-est-was]"), saveEl = $("[data-est-save]"), labelEl = $("[data-est-label]");
  var bar = $("[data-est-bar]"), stepNum = $("[data-est-stepnum]"), img = $("[data-est-img]"), badge = $("[data-est-badge]"), hint = $("[data-est-hint]");
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var rm = function (n) { return "RM" + Math.round(n).toLocaleString("en-MY"); };
  var ASK = { checkup: "Who's coming?", whitening: "Which suits you?", braces: "Which are you thinking of?", gap: "What would you like?", pain: "What's happening?" };

  var S = { pos: 0, know: null, t: null, o: null, counts: {}, qty: 1, first: null, day: null, time: null, name: "", phone: "", started: false, done: false };
  /* The route branches: know what you need > treatment and details; not sure > a consultation. */
  var path = function () { if (S.direct) return ["what", "details", "when", "contact"]; return ["visit", "know"].concat(S.know === "no" ? ["consult", "when", "contact"] : ["what", "details", "when", "contact"]); };
  var scr = function () { return path()[S.pos]; };
  var T = function () { return E.treatments.find(function (x) { return x.id === S.t; }); };
  var opt = function () { var t = T(); return t && t.options ? t.options.find(function (x) { return x.id === S.o; }) : null; };
  var offerFor = function (tid) { return OFFERS.find(function (c) { return c.treatment === tid; }); };

  function resetCounts(t) { S.counts = {}; (t.counts || []).forEach(function (c) { S.counts[c.id] = c.start; }); S.qty = t.qty ? t.qty.start : 1; }
  function fromPrice(t) {
    if (t.counts) return t.counts[0].min;
    return Math.min.apply(null, t.options.map(function (o) { return o.min; }));
  }

  /* Price for the current answers. Returns null until there is enough to price. */
  function calc() {
    if (S.know === "no") return { min: E.consult.price, max: E.consult.price, save: 0, offer: null, nudge: null, from: false, consult: true };
    var t = T(); if (!t) return null;
    var r = { min: 0, max: 0, save: 0, offer: null, nudge: null, from: false };
    var c = offerFor(t.id);
    if (t.counts) {
      t.counts.forEach(function (k) { r.min += k.min * (S.counts[k.id] || 0); r.max += k.max * (S.counts[k.id] || 0); });
      if (c) { r.save = c.save * (c.per ? (S.counts[c.per] || 0) : 1); if (r.save) r.offer = c; }
      return r;
    }
    var o = opt();
    if (!o) { r.min = r.max = fromPrice(t); r.from = true; if (c) r.nudge = c; return r; }
    var mult = o.perTooth ? S.qty : 1;
    r.min = o.min * mult; r.max = o.max * mult;
    if (c && (!c.option || c.option === o.id)) { r.save = c.save; r.offer = c; }
    else if (c) r.nudge = c;
    return r;
  }

  /* Count the numbers up or down so every change is felt. */
  var shown = { min: 0, max: 0 }, raf;
  function renderTotal(min, max, from) {
    cancelAnimationFrame(raf);
    var a = { min: shown.min, max: shown.max }, t0 = performance.now(), dur = reduce ? 0 : 420;
    var paint = function (lo, hi) { totalEl.textContent = (from ? "from " : "") + (Math.round(lo) === Math.round(hi) ? rm(hi) : rm(lo) + "–" + Math.round(hi).toLocaleString("en-MY")); };
    (function frame(now) {
      var k = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
      shown.min = a.min + (min - a.min) * e; shown.max = a.max + (max - a.max) * e;
      paint(shown.min, shown.max);
      if (k < 1) raf = requestAnimationFrame(frame);
    })(t0);
  }

  function updatePrice() {
    var r = calc(), t = T();
    if (!r) { labelEl.textContent = "Pick a treatment to see the price"; totalEl.textContent = ""; wasEl.textContent = ""; saveEl.innerHTML = ""; root.classList.remove("has-price"); return; }
    root.classList.add("has-price");
    labelEl.textContent = r.consult ? "Consultation" : r.from ? t.name : "Your estimate";
    renderTotal(r.min - r.save, r.max - r.save, r.from);
    wasEl.textContent = r.save ? (r.min === r.max ? rm(r.max) : rm(r.min) + "–" + r.max.toLocaleString("en-MY")) : "";
    var bits = [];
    if (r.offer) bits.push('<span class="est__deal">' + esc(r.offer.label) + " price: you save " + rm(r.save) + "</span>");
    if (r.consult) { saveEl.innerHTML = esc(E.consult.note); hint.hidden = true; return; }
    if (t.monthly && !r.from) {
      var m = Math.max(0, Math.round((r.min - r.save - t.monthly.deposit) / t.monthly.months / 10) * 10);
      bits.push(rm(t.monthly.deposit) + " to start, then from " + rm(m) + " a month");
    }
    if (t.visitNote && !r.from) bits.push(esc(t.visitNote));
    saveEl.innerHTML = bits.join("<br>");
    /* Recommend the running offer when the visitor is one tap away from it. */
    if (r.nudge && scr() === "details") {
      var target = r.nudge.option && t.options ? t.options.find(function (x) { return x.id === r.nudge.option; }) : null;
      hint.innerHTML = '<span class="est__deal">' + esc(r.nudge.label) + "</span> " + esc(r.nudge.title) + ". " +
        (target ? '<button type="button" data-nudge="' + target.id + '">Choose ' + esc(target.label.toLowerCase()) + "</button>" : "") +
        ' <span class="est__left">' + window.offerLeft(r.nudge.end) + "</span>";
      hint.hidden = false;
    } else if ((scr() === "details" || scr() === "when") && !r.offer && !r.nudge && OFFERS.length) {
      var other = OFFERS[0];
      hint.innerHTML = 'Also on now: <span class="est__deal">' + esc(other.label) + "</span> " + esc(other.title) + ".";
      hint.hidden = false;
    } else hint.hidden = true;
  }

  function setMedia() {
    var t = S.know === "no" ? null : T(), src = (S.know === "no" ? E.consult.img : t ? t.img : E.img) + "?auto=format&fit=crop&crop=faces,entropy&q=72&w=1280&h=260";
    if (img.getAttribute("src") !== src) {
      img.classList.add("is-swapping");
      var pre = new Image(); pre.onload = pre.onerror = function () { img.src = src; img.classList.remove("is-swapping"); }; pre.src = src;
    }
    var c = t && offerFor(t.id);
    if (c) { badge.textContent = c.label + ": " + c.title; badge.hidden = false; }
    else if (t) { badge.textContent = t.time; badge.hidden = false; }
    else if (S.know === "no") { badge.textContent = "About 30 minutes, RM" + E.consult.price; badge.hidden = false; }
    else badge.hidden = true;
  }

  /* ── Days and times from the clinic's opening hours (Malaysia time) ── */
  function myDate(offsetDays) {
    var d = new Date(Date.now() + offsetDays * 864e5);
    var p = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kuala_Lumpur", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
    var g = function (k) { return (p.find(function (x) { return x.type === k; }) || {}).value; };
    return { dow: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday")), wd: g("weekday"), day: g("day"), mon: g("month"), mins: (+g("hour") % 24) * 60 + +g("minute") };
  }
  var toMin = function (s) { var a = s.split(":"); return +a[0] * 60 + +a[1]; };
  var hoursOn = function (dow) { return (SITE.hours || []).find(function (h) { return h.dow.indexOf(dow) > -1; }); };
  var SLOTS = [{ id: "morning", label: "Morning", sub: "before 12pm", from: 0, to: 720 }, { id: "afternoon", label: "Afternoon", sub: "12pm to 5pm", from: 720, to: 1020 }, { id: "evening", label: "Evening", sub: "after 5pm", from: 1020, to: 1440 }];
  function slotsFor(dayIdx, info) {
    var h = hoursOn(info.dow); if (!h) return [];
    var open = toMin(h.open), close = toMin(h.close), now = dayIdx === 0 ? info.mins + 60 : 0;
    return SLOTS.filter(function (s) { var a = Math.max(s.from, open, now), b = Math.min(s.to, close); return b - a >= 60; }).map(function (s) { return s.id; });
  }
  function days() {
    var out = [];
    for (var i = 0; out.length < 6 && i < 14; i++) {
      var info = myDate(i), sl = slotsFor(i, info);
      if (sl.length) out.push({ key: info.wd + " " + info.day + " " + info.mon, label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : info.wd, date: info.day + " " + info.mon, slots: sl });
    }
    return out;
  }

  /* ── Steps ── */
  function stepper(id, label, note, val, min, max) {
    return '<div class="stp"><div><span class="stp__label">' + esc(label) + "</span>" + (note ? '<span class="stp__note">' + esc(note) + "</span>" : "") + "</div>" +
      '<div class="stp__ctrl"><button type="button" data-dec="' + id + '" aria-label="Fewer ' + esc(label.toLowerCase()) + '"' + (val <= min ? " disabled" : "") + ">&minus;</button>" +
      '<output aria-live="polite">' + val + "</output>" +
      '<button type="button" data-inc="' + id + '" aria-label="More ' + esc(label.toLowerCase()) + '"' + (val >= max ? " disabled" : "") + ">+</button></div></div>";
  }

  function render(dir) {
    var t = T(), html = "", sc = scr();
    if (S.done) return renderDone();
    var choice = function (name, val, label, sub) { return '<label class="pick"><input type="radio" name="' + name + '" value="' + val + '"' + (S[name] === val ? " checked" : "") + '><span><b>' + esc(label) + "</b>" + esc(sub) + "</span></label>"; };
    if (sc === "visit") {
      html = '<fieldset><legend class="est__q">' + esc(E.steps[0]) + '</legend><div class="picks">' +
        choice("first", "new", "This is my first visit", "Welcome. We'll take a little extra time to get to know you.") +
        choice("first", "back", "I've been before", "Good to see you again. We'll pull up your records.") + "</div></fieldset>";
    } else if (sc === "know") {
      html = '<fieldset><legend class="est__q">' + esc(E.steps[1]) + '</legend><div class="picks">' +
        choice("know", "yes", "Yes, I know what I need", "Pick a treatment and see its price as you go.") +
        choice("know", "no", "Not sure yet", "Start with a consultation. We'll check and explain your options.") + "</div></fieldset>";
    } else if (sc === "consult") {
      var K = E.consult;
      html = '<fieldset><legend class="est__q">' + esc(K.title) + '</legend><p class="consult__lead">' + esc(K.lead) + '</p><ol class="consult">' +
        K.points.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ol><p class="consult__price"><b>RM' + K.price + "</b> " + esc(K.note.replace(/^Consultation and check-up RM\d+\.\s*/, "")) + "</p></fieldset>";
    } else if (sc === "what") {
      html = '<fieldset><legend class="est__q">' + esc(E.steps[2]) + '</legend><div class="tiles">' +
        E.treatments.map(function (x) {
          var c = offerFor(x.id);
          return '<label class="tile' + (x.urgent ? " tile--urgent" : "") + '"><input type="radio" name="t" value="' + x.id + '"' + (S.t === x.id ? " checked" : "") + ">" +
            '<img src="' + x.img + '?auto=format&fit=crop&crop=faces,entropy&q=65&w=360&h=200" alt="" width="180" height="100" loading="lazy">' +
            '<span class="tile__name">' + esc(x.name) + "</span>" +
            '<span class="tile__from">' + (x.urgent ? "Seen today" : "from " + rm(fromPrice(x))) + "</span>" +
            (c ? '<span class="tile__offer">' + esc(c.label) + "</span>" : "") + "</label>";
        }).join("") + "</div></fieldset>";
    } else if (sc === "details") {
      html = '<fieldset><legend class="est__q">' + esc(t.ask || ASK[t.id] || E.steps[3]) + "</legend>";
      if (t.counts) html += '<div class="stps">' + t.counts.map(function (k) { return stepper(k.id, k.label, k.note, S.counts[k.id], 0, 6); }).join("") + "</div>";
      if (t.options) {
        var c = offerFor(t.id);
        html += '<div class="opts">' + t.options.map(function (o) {
          var deal = c && c.option === o.id;
          return '<label class="opt"><input type="radio" name="o" value="' + o.id + '"' + (S.o === o.id ? " checked" : "") + ">" +
            '<span class="opt__text"><span class="opt__label">' + esc(o.label) + "</span>" + '<span class="opt__sub">' + esc(o.sub) + "</span></span>" +
            '<span class="opt__price">' + (deal ? '<span class="tile__offer">' + esc(c.label) + "</span>" : "") + (o.min === o.max ? rm(o.min) : rm(o.min) + "+") + (o.perTooth ? "<small> per tooth</small>" : "") + "</span></label>";
        }).join("") + "</div>";
        var o = opt();
        if (t.qty && o && o.perTooth) html += '<div class="stps stps--qty">' + stepper("qty", t.qty.label, "", S.qty, t.qty.min, t.qty.max) + "</div>";
      }
      html += "</fieldset>";
    } else if (sc === "when") {
      var ds = days();
      if (!S.day && t && t.urgent && ds[0] && ds[0].label === "Today") S.day = ds[0].key;
      var cur = ds.find(function (d) { return d.key === S.day; });
      if (S.time && cur && cur.slots.indexOf(S.time) < 0) S.time = null;
      if (S.know === "no") t = null;
      html = '<fieldset><legend class="est__q">' + esc(E.steps[4]) + "</legend>" +
        '<div class="days" role="radiogroup" aria-label="Day">' + ds.map(function (d) {
          return '<label class="day"><input type="radio" name="day" value="' + d.key + '"' + (S.day === d.key ? " checked" : "") + '><span><b>' + d.label + "</b>" + d.date + "</span></label>";
        }).join("") + "</div>" +
        '<div class="times" role="radiogroup" aria-label="Time of day">' + SLOTS.map(function (s) {
          var off = !cur || cur.slots.indexOf(s.id) < 0;
          return '<label class="time"><input type="radio" name="time" value="' + s.id + '"' + (S.time === s.id ? " checked" : "") + (off ? " disabled" : "") + '><span><b>' + s.label + "</b>" + s.sub + "</span></label>";
        }).join("") + "</div>" +
        (!cur ? '<p class="est__tip">Pick a day to see the times we have.</p>' : t && t.urgent ? '<p class="est__tip">We keep weekday evening slots free for emergencies.</p>' : '<p class="est__tip">Weekday evenings book up first.</p>') +
        "</fieldset>";
    } else if (sc === "contact") {
      html = '<fieldset><legend class="est__q">' + esc(E.steps[5]) + "</legend>" +
        (S.first ? "" : '<div class="seg2" role="radiogroup" aria-label="Have you been here before?">' +
        '<label><input type="radio" name="first" value="new"' + (S.first === "new" ? " checked" : "") + "><span>First visit</span></label>" +
        '<label><input type="radio" name="first" value="back"><span>I\'ve been before</span></label></div>') +
        '<label class="fld"><span>Your name</span><input name="name" autocomplete="name" value="' + esc(S.name) + '" required></label>' +
        '<label class="fld"><span>WhatsApp number</span><span class="fld__tel"><span aria-hidden="true">+60</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="12 345 6789" value="' + esc(S.phone) + '" required></span></label>' +
        '<p class="est__err" data-est-err aria-live="polite"></p>' +
        '<button type="submit" class="btn btn--cta btn--block btn--lg">' + esc(E.submit) + "</button>" +
        '<p class="est__tip">We reply on WhatsApp, usually within 15 minutes during opening hours.</p>' +
        "</fieldset>";
    }
    swap(html, dir);
    var n = path().length;
    bar.style.transform = "scaleX(" + Math.max(0.1, (S.pos + 0.6) / n) + ")";
    stepNum.textContent = "Step " + (S.pos + 1) + " of " + n;
    backBtn.hidden = S.pos === 0;
    nextBtn.hidden = sc === "contact";
    root.classList.toggle("is-last", sc === "contact");
    validate(); setMedia(); updatePrice();
  }

  function swap(html, dir) {
    form.innerHTML = html;
    if (reduce || !dir) return;
    form.classList.remove("in-fwd", "in-back"); void form.offsetWidth; form.classList.add(dir > 0 ? "in-fwd" : "in-back");
  }

  function valid() {
    var t = T(), sc = scr();
    if (sc === "visit") return !!S.first;
    if (sc === "know") return !!S.know;
    if (sc === "what") return !!t;
    if (sc === "details") return t.counts ? Object.keys(S.counts).some(function (k) { return S.counts[k] > 0; }) : !!opt();
    if (sc === "when") return !!(S.day && S.time);
    return true;
  }
  function validate() { nextBtn.disabled = !valid(); }

  function go(n) {
    var dir = n > S.pos ? 1 : -1;
    S.pos = Math.max(0, Math.min(path().length - 1, n));
    render(dir);
    track("estimate_step", { step: S.pos + 1, screen: scr(), treatment: S.t, route: S.know });
  }

  /* ── Input ── */
  form.addEventListener("change", function (e) {
    var el = e.target;
    if (el.name === "t") {
      var changed = S.t !== el.value; S.t = el.value;
      if (changed) { S.o = null; resetCounts(T()); }
      if (!S.started) { S.started = true; track("estimate_start", { treatment: S.t, source: "tile" }); }
      setMedia(); updatePrice(); validate();
    }
    if (el.name === "o") { S.o = el.value; render(0); }
    if (el.name === "first") { S.first = el.value; validate(); if (!S.started) { S.started = true; track("estimate_start", { source: "first-step" }); } }
    if (el.name === "know") { S.know = el.value; setMedia(); updatePrice(); validate(); }
    if (el.name === "day") { S.day = el.value; render(0); }
    if (el.name === "time") { S.time = el.value; validate(); }
  });
  form.addEventListener("input", function (e) { if (e.target.name === "name") S.name = e.target.value; if (e.target.name === "phone") S.phone = e.target.value; });
  form.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-inc],button[data-dec]"); if (!b) return;
    var id = b.getAttribute("data-inc") || b.getAttribute("data-dec"), d = b.hasAttribute("data-inc") ? 1 : -1, t = T();
    if (id === "qty") S.qty = Math.max(t.qty.min, Math.min(t.qty.max, S.qty + d));
    else S.counts[id] = Math.max(0, Math.min(6, (S.counts[id] || 0) + d));
    var focusKey = b.hasAttribute("data-inc") ? '[data-inc="' + id + '"]' : '[data-dec="' + id + '"]';
    render(0);
    var again = form.querySelector(focusKey); if (again && !again.disabled) again.focus();
  });
  hint.addEventListener("click", function (e) {
    var b = e.target.closest("[data-nudge]"); if (!b) return;
    S.o = b.getAttribute("data-nudge"); render(0);
    track("estimate_offer_taken", { treatment: S.t, option: S.o });
  });
  nextBtn.addEventListener("click", function () { if (valid()) go(S.pos + 1); });
  backBtn.addEventListener("click", function () { go(S.pos - 1); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var err = form.querySelector("[data-est-err]"), digits = S.phone.replace(/\D/g, "").replace(/^60/, "").replace(/^0/, "");
    if (!S.name.trim()) { err.textContent = "Add your name so we know who to reply to."; form.name.focus(); return; }
    if (digits.length < 8 || digits.length > 11) { err.textContent = "Check your number. It should look like 12 345 6789."; form.phone.focus(); return; }
    if (!S.first) S.first = "new";
    S.phone = digits; S.done = true;
    var r = calc();
    track("estimate_sent", { route: S.know, treatment: S.know === "no" ? "consultation" : S.t, option: S.o, min: r.min - r.save, max: r.max - r.save, offer: r.offer ? r.offer.id : null, first_visit: S.first === "new" });
    render();
  });

  function summary() {
    var t = T(), o = opt(), r = calc();
    var what = S.know === "no" ? (S.first === "back" ? "a consultation" : "a first consultation") : t.counts ? t.counts.filter(function (k) { return S.counts[k.id]; }).map(function (k) { return S.counts[k.id] + " " + k.label.toLowerCase(); }).join(" and ") + ", " + t.name.toLowerCase()
      : o.what || (o.perTooth ? S.qty + " x " : "") + o.label.toLowerCase();
    var price = r.min - r.save === r.max - r.save ? rm(r.max - r.save) : rm(r.min - r.save) + "–" + (r.max - r.save).toLocaleString("en-MY");
    var d = days().find(function (x) { return x.key === S.day; });
    var when = (d ? (d.label === "Today" || d.label === "Tomorrow" ? d.label.toLowerCase() + " (" + d.date + ")" : d.label + " " + d.date) : "") + ", " + S.time;
    return { what: what, price: price, when: when, offer: r.offer };
  }

  function renderDone() {
    var s = summary();
    var msg = "Hi " + (SITE.name || "") + ", I'm " + S.name.trim() + (S.first === "new" ? ", a new patient" : ", I've been to the clinic before") + ". " +
      "I'd like to book: " + s.what + " (estimate " + s.price + (s.offer ? ", " + s.offer.label + " price" : "") + "). " +
      "Preferred time: " + s.when + ". My number is +60" + S.phone + ".";
    form.innerHTML = '<div class="done">' +
      '<span class="done__tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
      '<p class="est__q">You\'re all set, ' + esc(S.name.trim().split(" ")[0]) + ".</p>" +
      "<p>" + esc(s.what.charAt(0).toUpperCase() + s.what.slice(1)) + ", " + esc(s.when) + ". We'll confirm the exact time on WhatsApp.</p>" +
      (SITE.demo ? '<p class="done__demo">This is a demo. On the real site, WhatsApp opens with this message ready to send:</p><p class="msg">' + esc(msg) + "</p>"
        : '<a class="btn btn--cta btn--block" href="https://wa.me/' + SITE.wa + "?text=" + encodeURIComponent(msg) + '" target="_blank" rel="noopener">Open WhatsApp to send it</a>') +
      '<button type="button" class="link" data-restart>Start a new estimate</button></div>';
    root.classList.add("is-done");
    bar.style.transform = "scaleX(1)";
    stepNum.textContent = "Booked";
    backBtn.hidden = true; nextBtn.hidden = true; hint.hidden = true;
    labelEl.textContent = "Your estimate";
    if (!SITE.demo) window.open("https://wa.me/" + SITE.wa + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    form.querySelector("[data-restart]").addEventListener("click", function () {
      S = { pos: 0, know: null, t: null, o: null, counts: {}, qty: 1, first: null, day: null, time: null, name: "", phone: "", started: true, done: false };
      root.classList.remove("is-done"); shown = { min: 0, max: 0 }; render(-1);
    });
  }

  /* ── Open from anywhere: hero button, offers bar, ?t=&o= links from other pages ── */
  function preselect(t, o, source) {
    var tr = E.treatments.find(function (x) { return x.id === t; });
    if (S.done) return;
    if (tr) {
      if (S.t !== t) { S.t = t; resetCounts(tr); S.o = null; }
      if (o && tr.options && tr.options.some(function (x) { return x.id === o; })) S.o = o;
      S.know = "yes"; S.direct = true; S.pos = path().indexOf("details");
      if (!S.started) { S.started = true; track("estimate_start", { treatment: t, source: source || "link" }); }
    }
    render(1);
  }
  function bringIntoView() {
    var y = root.getBoundingClientRect().top + window.scrollY - 88;
    if (Math.abs(window.scrollY - y) > 40 && root.getBoundingClientRect().top > window.innerHeight * 0.6 || root.getBoundingClientRect().top < 0) window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
    root.focus({ preventScroll: true });
    root.classList.remove("is-pinged"); void root.offsetWidth; root.classList.add("is-pinged");
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-estimate]"); if (!a || root.contains(a)) return;
    e.preventDefault();
    var t = a.getAttribute("data-estimate"), o = a.getAttribute("data-option") || "";
    if (t) preselect(t, o, a.getAttribute("data-source"));
    bringIntoView();
  });

  /* Phones: the hero photo is as tall as the promise; the floating button hides while the hero or estimator is on screen. */
  var hero = document.querySelector(".hero"), copy = document.querySelector(".hero__copy"), fab = document.querySelector(".fab");
  if (hero && copy) {
    var size = function () { hero.style.setProperty("--copy-h", copy.offsetHeight + "px"); };
    size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(copy);
  }
  if (fab && "IntersectionObserver" in window) {
    var seen = new Set();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); });
      fab.classList.toggle("is-hidden", seen.size > 0);
    }, { threshold: 0.15 });
    [copy, root, document.querySelector(".foot")].forEach(function (el) { el && io.observe(el); });
  }

  var q = new URLSearchParams(location.search);
  if (q.get("t")) preselect(q.get("t"), q.get("o"), "link");
  else if (root.getAttribute("data-preset")) { S.t = root.getAttribute("data-preset"); resetCounts(T()); S.know = "yes"; S.direct = true; S.pos = path().indexOf("details"); render(0); }
  else render(0);
})();
