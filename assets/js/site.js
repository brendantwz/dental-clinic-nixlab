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
    ? st.text + ". WhatsApp us now and we'll tell you the next free slot."
    : st.text + ". WhatsApp us now and we'll keep the first slot for you.";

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
  var escapeHtml = function (s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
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

  /* ── Booking sheet ── */
  var REASONS = ["General check-up and cleaning", "Braces or aligners consultation", "Emergency: toothache or broken tooth", "Filling", "Whitening", "Implant or dentures", "Not sure yet"];
  var SLOTS = ["Morning (9am to 12pm)", "Afternoon (12pm to 5pm)", "Evening (5pm to 9pm)"];
  var sheet = document.createElement("div");
  sheet.className = "bflow"; sheet.setAttribute("aria-hidden", "true");
  sheet.innerHTML =
    '<div class="bflow__backdrop" data-close></div>' +
    '<div class="bflow__panel" role="dialog" aria-modal="true" aria-labelledby="bfT">' +
    '<button type="button" class="bflow__close" data-close aria-label="Close">&times;</button>' +
    '<h2 id="bfT">Book your visit</h2>' +
    '<p class="bflow__sub">Five quick answers, then WhatsApp opens with your message ready. We confirm the slot there.</p>' +
    '<form novalidate>' +
    '<div class="field"><span>Have you been here before?</span><div class="seg">' +
    '<label><input type="radio" name="type" value="new" checked><span>First visit</span></label>' +
    '<label><input type="radio" name="type" value="returning"><span>Been before</span></label></div></div>' +
    '<label class="field"><span>What do you need?</span><select name="reason"></select></label>' +
    '<div class="row2"><label class="field"><span>Day</span><input type="date" name="date" required></label>' +
    '<label class="field"><span>Time</span><select name="time"></select></label></div>' +
    '<label class="field"><span>Your name</span><input name="name" autocomplete="name" required></label>' +
    '<p class="bflow__err" aria-live="polite"></p>' +
    '<button type="submit" class="btn btn--wa">Continue to WhatsApp</button>' +
    "</form></div>";
  document.body.appendChild(sheet);
  var form = sheet.querySelector("form"), err = sheet.querySelector(".bflow__err");
  REASONS.forEach(function (r) { form.reason.add(new Option(r, r)); });
  SLOTS.forEach(function (s) { form.time.add(new Option(s, s)); });
  var my = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(new Date());
  form.date.min = my; form.date.value = my;
  var lastFocus, source = "";

  function openSheet(reason, src) {
    lastFocus = document.activeElement; source = src || "";
    if (reason && REASONS.indexOf(reason) > -1) form.reason.value = reason;
    sheet.classList.add("is-open"); sheet.setAttribute("aria-hidden", "false");
    document.documentElement.style.overflow = "hidden";
    setTimeout(function () { form.reason.focus(); }, 60);
    track("booking_open", { source: source, reason: form.reason.value });
  }
  function closeSheet() {
    sheet.classList.remove("is-open"); sheet.setAttribute("aria-hidden", "true");
    document.documentElement.style.overflow = ""; err.textContent = "";
    lastFocus && lastFocus.focus && lastFocus.focus();
  }
  sheet.querySelectorAll("[data-close]").forEach(function (el) { el.addEventListener("click", closeSheet); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet.classList.contains("is-open")) closeSheet(); });
  document.querySelectorAll("[data-booking-open]").forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); openSheet(a.getAttribute("data-reason"), a.getAttribute("data-source")); });
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = form.name.value.trim();
    if (!form.date.value) { err.textContent = "Pick a day."; form.date.focus(); return; }
    if (!name) { err.textContent = "Add your name so we know who's messaging."; form.name.focus(); return; }
    var d = new Date(form.date.value + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
    var first = form.type.value === "new";
    var msg = "Hi, I'm " + name + (first ? ", a new patient" : ", I've been to the clinic before") + ". I'd like to book: " +
      form.reason.value.toLowerCase() + ", on " + d + ", " + form.time.value.toLowerCase() + ". Is there a slot?";
    track("booking_sent", { source: source, reason: form.reason.value, first_visit: first });
    closeSheet();
    sendWhatsApp(msg, source || "booking");
    form.name.value = "";
  });

  /* ── Floating button: hide when the footer or a sheet is on screen ── */
  var fab = document.querySelector(".fab"), foot = document.querySelector(".foot");
  if (fab && foot && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { fab.classList.toggle("is-hidden", es[0].isIntersecting); }, { threshold: 0 }).observe(foot);
  }
})();
