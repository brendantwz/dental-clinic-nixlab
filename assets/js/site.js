/* Lim & Ismail Family Dental (Nixlab demo). Vanilla JS, no dependencies.
   - Open-now status from the opening hours (Malaysia time)
   - Reviews carousel buttons
   - Booking sheet: general "Book" buttons ask 5 quick questions, then open one pre-filled WhatsApp message.
     Direct WhatsApp links (service "Ask" buttons) skip the sheet: the visitor already knows what they want.
   - Demo mode: instead of messaging a fake number, show the message the clinic would receive.
   - PostHog events (if loaded): whatsapp_click, booking_open, booking_sent, call_click, directions_click */
(function () {
  "use strict";
  var SITE = window.SITE || {};
  var track = function (ev, props) { try { window.posthog && window.posthog.capture(ev, props || {}); } catch (e) {} };

  /* ── Menu ── */
  var btn = document.querySelector(".menu-btn"), menu = document.getElementById("menu");
  if (btn && menu) btn.addEventListener("click", function () {
    var open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open));
    menu.hidden = !open;
  });

  /* ── Open now (Asia/Kuala_Lumpur) ── */
  function myNow() {
    var parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kuala_Lumpur", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    var get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
    var dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    return { dow: dow, mins: (+get("hour") % 24) * 60 + +get("minute") };
  }
  var toMin = function (t) { var a = t.split(":"); return +a[0] * 60 + +a[1]; };
  function fmt(t) { var a = t.split(":"), h = +a[0], m = +a[1], ap = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return h + (m ? "." + String(m).padStart(2, "0") : "") + ap; }
  var dayHours = function (d) { return (SITE.hours || []).find(function (h) { return h.dow.indexOf(d) > -1; }); };
  function status() {
    var n = myNow(), today = dayHours(n.dow);
    if (today && n.mins >= toMin(today.open) && n.mins < toMin(today.close)) return { open: true, text: "Open now, until " + fmt(today.close) };
    if (today && n.mins < toMin(today.open)) return { open: false, text: "Closed, opens " + fmt(today.open) + " today" };
    for (var i = 1; i <= 7; i++) {
      var d = (n.dow + i) % 7, h = dayHours(d);
      if (h) return { open: false, text: "Closed, opens " + fmt(h.open) + (i === 1 ? " tomorrow" : " " + ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d]) };
    }
    return { open: false, text: "Closed" };
  }
  var st = status();
  document.querySelectorAll("[data-open-now]").forEach(function (el) {
    el.classList.add(st.open ? "is-open" : "is-closed");
    el.querySelector("[data-open-text]").textContent = st.text;
  });
  var dowNow = myNow().dow;
  document.querySelectorAll(".hours tr[data-dow]").forEach(function (tr) {
    if (tr.getAttribute("data-dow").split(",").indexOf(String(dowNow)) > -1) tr.classList.add("is-today");
  });
  var todayEl = document.querySelector("[data-today]");
  if (todayEl) todayEl.textContent = st.open
    ? st.text + ". Tell us what's wrong below and we'll find you a slot today."
    : st.text + ". Tell us what's wrong below and we'll keep the first slot for you.";

  /* ── Carousel ── */
  var car = document.querySelector("[data-carousel]");
  if (car) {
    var prev = document.querySelector("[data-carousel-prev]"), next = document.querySelector("[data-carousel-next]");
    var step = function () { var c = car.querySelector(".review"); return c ? c.getBoundingClientRect().width + 14 : 300; };
    var sync = function () {
      if (prev) prev.disabled = car.scrollLeft < 4;
      if (next) next.disabled = car.scrollLeft + car.clientWidth >= car.scrollWidth - 4;
    };
    prev && prev.addEventListener("click", function () { car.scrollBy({ left: -step(), behavior: "smooth" }); });
    next && next.addEventListener("click", function () { car.scrollBy({ left: step(), behavior: "smooth" }); });
    car.addEventListener("scroll", sync, { passive: true });
    car.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); car.scrollBy({ left: step(), behavior: "smooth" }); }
      if (e.key === "ArrowLeft") { e.preventDefault(); car.scrollBy({ left: -step(), behavior: "smooth" }); }
    });
    sync();
  }

  /* ── Demo toast ── */
  var toast = document.createElement("div");
  toast.className = "toast"; toast.setAttribute("role", "status");
  document.body.appendChild(toast);
  var toastTimer;
  function showToast(html) {
    toast.innerHTML = html + '<button type="button">Got it</button>';
    toast.classList.add("is-on");
    toast.querySelector("button").onclick = function () { toast.classList.remove("is-on"); };
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.classList.remove("is-on"); }, 9000);
  }
  var escapeHtml = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function sendWhatsApp(message, source) {
    track("whatsapp_click", { source: source, prefilled: true });
    if (SITE.demo) {
      showToast("<p>On the real site this opens WhatsApp with the message ready to send:</p><p class=\"msg\">" + escapeHtml(message) + "</p>");
      return;
    }
    window.open("https://wa.me/" + SITE.wa + "?text=" + encodeURIComponent(message), "_blank", "noopener");
  }

  document.querySelectorAll("[data-wa-direct]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var msg = decodeURIComponent((a.href.split("text=")[1] || ""));
      sendWhatsApp(msg, a.getAttribute("data-source"));
    });
  });
  document.querySelectorAll("[data-tel]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      track("call_click", { source: a.getAttribute("data-source") });
      if (SITE.demo) { e.preventDefault(); showToast("<p>On the real site this phones the clinic. This demo number isn't real.</p>"); }
    });
  });
  document.querySelectorAll("[data-directions]").forEach(function (a) {
    a.addEventListener("click", function () { track("directions_click", { source: a.getAttribute("data-source") }); });
  });

  /* ── Offers bar: the clinic's running campaigns (content.json "campaigns") ──
     Demo mode rolls an expired end date forward by demoDays so the showcase never shows a dead offer. */
  function offerEnd(c) {
    var end = new Date(c.ends);
    if (SITE.demo && (isNaN(end) || end < new Date())) {
      end = new Date(); end.setDate(end.getDate() + (c.demoDays || 7)); end.setHours(23, 59, 0, 0);
    }
    return end;
  }
  var offers = (SITE.campaigns || []).map(function (c) { return Object.assign({}, c, { end: offerEnd(c) }); })
    .filter(function (c) { return c.end > new Date(); });
  window.OFFERS = offers;
  function left(end) {
    var ms = end - new Date(), d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5);
    if (d >= 14) return "Until " + end.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    if (d >= 1) return d + (d === 1 ? " day " : " days ") + h + "h left";
    var m = Math.floor(ms % 36e5 / 6e4);
    return h + "h " + m + "m left";
  }
  window.offerLeft = left;
  var bar = document.querySelector("[data-offers]");
  if (bar && offers.length) {
    var otrack = bar.querySelector("[data-offers-track]"), count = bar.querySelector("[data-offers-count]"), nextBtn = bar.querySelector("[data-offers-next]");
    otrack.innerHTML = offers.map(function (c, i) {
      var href = "index.html?t=" + c.treatment + (c.option ? "&o=" + c.option : "") + "#estimate";
      return '<a class="offer' + (i ? "" : " is-on") + '" href="' + href + '" data-estimate="' + c.treatment + '" data-option="' + (c.option || "") + '" data-source="offers-bar" data-offer="' + c.id + '">' +
        '<span class="offer__tag">' + escapeHtml(c.label) + '</span><span class="offer__title">' + escapeHtml(c.title) + '</span>' +
        '<span class="offer__left" data-left="' + i + '">' + left(c.end) + '</span><span class="offer__go">See my price</span></a>';
    }).join("");
    var items = otrack.querySelectorAll(".offer"), cur = 0, paused = false;
    function show(n) {
      items[cur].classList.remove("is-on"); cur = (n + items.length) % items.length; items[cur].classList.add("is-on");
      count.textContent = items.length > 1 ? (cur + 1) + " of " + items.length : "";
    }
    show(0);
    if (items.length < 2) nextBtn.hidden = true;
    nextBtn.addEventListener("click", function () { show(cur + 1); });
    bar.addEventListener("mouseenter", function () { paused = true; });
    bar.addEventListener("mouseleave", function () { paused = false; });
    bar.addEventListener("focusin", function () { paused = true; });
    bar.addEventListener("focusout", function () { paused = false; });
    setInterval(function () { if (!paused && !document.hidden && items.length > 1) show(cur + 1); }, 5000);
    setInterval(function () { otrack.querySelectorAll("[data-left]").forEach(function (el) { el.textContent = left(offers[+el.getAttribute("data-left")].end); }); }, 30000);
    bar.hidden = false;
  }

  /* Offers section countdowns */
  document.querySelectorAll("[data-deal-left]").forEach(function (el) {
    var c = offers.find(function (o) { return o.id === el.getAttribute("data-deal-left"); });
    if (c) el.textContent = left(c.end); else el.closest(".deal").hidden = true;
  });

  /* ── Header over the hero: transparent at the top, solid once you scroll ── */
  var top = document.querySelector(".top--over");
  if (top) {
    var onScroll = function () { top.classList.toggle("is-solid", window.scrollY > 24); };
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
  }
  window.siteTrack = track; window.sendWhatsApp = sendWhatsApp;

  /* ── Floating button: hide when the footer is on screen (home page: estimator.js handles it) ── */
  var fab = document.querySelector(".fab"), foot = document.querySelector(".foot");
  if (fab && foot && !document.querySelector("[data-est]") && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { fab.classList.toggle("is-hidden", es[0].isIntersecting); }, { threshold: 0 }).observe(foot);
  }
})();
