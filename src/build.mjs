// Builds the 7 static pages from src/content.json. No dependencies: `node src/build.mjs`.
// Every editable text carries data-field="<path in content.json>" so the Nixlab dashboard can edit it later.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const C = JSON.parse(readFileSync(join(root, "src/content.json"), "utf8"));
const S = C.site;
const PH_KEY = process.env.POSTHOG_KEY || "";
const PH_HOST = process.env.POSTHOG_HOST || "https://us.i.posthog.com";

const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f = (path, text, tag = "span", cls = "") => `<${tag}${cls ? ` class="${cls}"` : ""} data-field="${path}">${esc(text)}</${tag}>`;
const wa = (msg) => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(msg)}`;

const NAV = [
  ["index.html", "Home"],
  ["check-ups.html", "Check-ups"],
  ["braces.html", "Braces"],
  ["emergencies.html", "Emergencies"],
  ["about.html", "About"],
  ["faq.html", "FAQ"],
  ["contact.html", "Find us"],
];

const ICON = {
  wa: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35M12.05 21.8h-.01a9.9 9.9 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88a9.88 9.88 0 0 1 9.88 9.9c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.59 5.94L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.17-1.24-6.16-3.48-8.4"/></svg>`,
  star: `<svg class="star" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 14.9l-5.2 2.8 1-5.9L1.5 7.7l5.9-.8z"/></svg>`,
  arrowL: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M15 5l-7 7 7 7"/></svg>`,
  arrowR: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>`,
};
const stars = (n = 5) => `<span class="stars" aria-label="${n} out of 5 stars">${ICON.star.repeat(n)}</span>`;

// ── Shared pieces ──
// Every "book" action leads to the Smile Estimator on the home page: it is the lead form.
const REASON_TO_T = {
  "General check-up and cleaning": "checkup",
  "Braces or aligners consultation": "braces",
  "Emergency: toothache or broken tooth": "pain",
};
const estHref = (t = "", o = "") => `index.html${t ? `?t=${t}${o ? `&o=${o}` : ""}` : ""}#estimate`;
const waBtn = (label, { reason = "", source, cls = "btn btn--cta" } = {}) => {
  const t = REASON_TO_T[reason] || "";
  return `<a href="${estHref(t)}" class="${cls}" data-estimate="${t}" data-source="${source}"><span>${esc(label.replace(/ on WhatsApp$/, "").replace(/^Book$/, "Get my estimate"))}</span></a>`;
};
const directWa = (label, msg, source, cls = "btn btn--ghost") =>
  `<a href="${wa(msg)}" class="${cls}" data-wa-direct data-source="${source}" target="_blank" rel="noopener">${ICON.wa}<span>${esc(label)}</span></a>`;

const openNow = `<span class="open-now" data-open-now aria-live="polite"><span class="dot"></span><span data-open-text>Opening hours</span></span>`;

const hoursTable = () => `<table class="hours">
  ${S.hours.map((h, i) => `<tr data-dow="${h.dow.join(",")}"><th scope="row">${f(`site.hours.${i}.days`, h.days)}</th><td>${fmtT(h.open)} to ${fmtT(h.close)}</td></tr>`).join("\n  ")}
</table>
<p class="small muted">${f("site.holidayNote", S.holidayNote)}</p>`;
function fmtT(t) { const [h, m] = t.split(":").map(Number); const ap = h >= 12 ? "pm" : "am"; const hh = h % 12 || 12; return m ? `${hh}.${String(m).padStart(2, "0")}${ap}` : `${hh}${ap}`; }

const reviewCard = (r, i) => `<figure class="review" data-field-group="reviews.${i}">
  ${stars()}
  <blockquote>${f(`reviews.${i}.text`, r.text, "p")}</blockquote>
  <figcaption><strong>${f(`reviews.${i}.name`, r.name)}</strong> <span class="muted">${f(`reviews.${i}.for`, r.for)}, Google review, ${f(`reviews.${i}.when`, r.when)}</span></figcaption>
</figure>`;

const qa = (items, base) => items.map((x, i) => `<details class="qa">
  <summary>${f(`${base}.${i}.q`, x.q)}</summary>
  ${f(`${base}.${i}.a`, x.a, "p")}
</details>`).join("\n");

function layout({ file, title, desc, body, schema = "", over = false, preload = "", scripts = "" }) {
  const nav = NAV.map(([href, label]) => `<a href="${href}"${href === file ? ' aria-current="page"' : ""}>${esc(label)}</a>`).join("");
  const ph = PH_KEY ? `<script>
!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset identify alias people.set people.set_once set_config".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
posthog.init(${JSON.stringify(PH_KEY)},{api_host:${JSON.stringify(PH_HOST)},persistence:"memory",autocapture:false,capture_pageview:true,disable_session_recording:true});
posthog.register({site:"demo-dental",demo:${S.demo ? "true" : "false"}});
</script>` : "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${S.demo ? '<meta name="robots" content="noindex">' : ""}
<meta name="theme-color" content="#0F2A3A">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Young+Serif&display=swap" rel="stylesheet">
${preload}
<link rel="stylesheet" href="assets/css/site.css">
${schema}
${ph}
</head>
<body${over ? ' class="is-home"' : ""}>
<a class="skip" href="#main">Skip to content</a>
<aside class="offers" data-offers aria-label="Offers running now" hidden>
  <div class="wrap offers__row">
    <div class="offers__track" data-offers-track aria-live="polite"></div>
    <div class="offers__ctrl"><span class="offers__count" data-offers-count></span><button type="button" class="offers__next" data-offers-next aria-label="Next offer">${ICON.arrowR}</button></div>
  </div>
</aside>
<header class="top${over ? " top--over" : ""}">
  <div class="wrap top__row">
    <a href="index.html" class="brand"><span class="brand__mark" aria-hidden="true"></span><span class="brand__full" data-field="site.name">${esc(S.name)}</span><span class="brand__short" data-field="site.short">${esc(S.short)}</span></a>
    <nav class="top__nav" aria-label="Main">${nav}</nav>
    ${openNow}
    ${waBtn("Book", { source: "header", cls: "btn btn--cta btn--sm top__book" })}
    <button class="menu-btn" aria-expanded="false" aria-controls="menu" aria-label="Menu"><span></span><span></span></button>
  </div>
  <nav class="menu" id="menu" aria-label="Main" hidden>${nav}</nav>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <div class="wrap foot__grid">
    <div>
      <p class="brand">${esc(S.name)}</p>
      <p class="muted" data-field="site.address">${esc(S.address)}</p>
      <p><a href="tel:${S.phone.replace(/\D/g, "")}" data-tel data-source="footer">${esc(S.phone)}</a><br><a href="mailto:${S.email}">${esc(S.email)}</a></p>
    </div>
    <div><p class="foot__label">Opening hours</p>${S.hours.map((h) => `<p class="foot__hours"><span>${esc(h.days)}</span> <span>${fmtT(h.open)} to ${fmtT(h.close)}</span></p>`).join("")}</div>
    <nav class="foot__nav" aria-label="Footer">${NAV.map(([h, l]) => `<a href="${h}">${esc(l)}</a>`).join("")}</nav>
  </div>
  ${S.demo ? `<p class="wrap demo-note" data-field="site.demoNote">${esc(S.demoNote)}</p>` : ""}
</footer>
${waBtn("Get my estimate", { source: "floating", cls: "fab" })}
<script>window.SITE=${JSON.stringify({ wa: S.whatsapp, demo: S.demo, hours: S.hours, name: S.name, campaigns: C.campaigns || [] })};</script>
<script src="assets/js/site.js" defer></script>
${scripts}
</body>
</html>
`;
}

// ── Pages ──
const pageHead = (key, p, extra = "") => `<section class="page-head wrap">
  <div class="page-head__text">
    <p class="crumb"><a href="index.html">Home</a> / ${esc(p.nav || p.title)}</p>
    ${f(`${key}.title`, p.title, "h1")}
    ${f(`${key}.lead`, p.lead, "p", "lead")}
    ${p.price ? `<ul class="chips">${p.price.split(" · ").map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    <div class="actions">${waBtn("Book on WhatsApp", { reason: p.reason || "", source: `${key}-head` })}${extra}</div>
  </div>
  ${p.photo ? `<img class="page-head__img" src="${p.photo}" alt="" width="1000" height="750" fetchpriority="high">` : ""}
</section>`;

function home() {
  const H = C.home;
  const priceBoard = C.prices.map((g, gi) => `<div class="pb__group">
    ${f(`prices.${gi}.group`, g.group, "h3")}
    <ul>${g.items.map((it, ii) => `<li>
      ${it.page ? `<a href="${it.page}" class="pb__name" data-field="prices.${gi}.items.${ii}.name">${esc(it.name)}</a>` : `<span class="pb__name" data-field="prices.${gi}.items.${ii}.name">${esc(it.name)}</span>`}
      <span class="pb__dots" aria-hidden="true"></span>
      ${f(`prices.${gi}.items.${ii}.price`, it.price, "span", "pb__price")}
    </li>`).join("")}</ul>
  </div>`).join("\n");

  const schema = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "Dentist", name: S.name, telephone: S.phone, email: S.email,
    address: { "@type": "PostalAddress", streetAddress: S.address, addressLocality: "Kuala Lumpur", addressCountry: "MY" },
    aggregateRating: { "@type": "AggregateRating", ratingValue: S.rating, reviewCount: S.reviewCount.replace(/,/g, "") },
    openingHoursSpecification: S.hours.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.dow.map((d) => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d]), opens: h.open, closes: h.close })),
  })}</script>`;

  const E = C.estimator;
  const heroSrc = (w) => `${H.heroPhoto}?auto=format&fit=crop&q=72&w=${w}`;
  const tick = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
  const body = `
<section class="hero">
  <img class="hero__bg" src="${heroSrc(1600)}" srcset="${[640, 960, 1280, 1600, 2200].map((w) => `${heroSrc(w)} ${w}w`).join(", ")}" sizes="100vw" alt="${esc(H.heroAlt)}" width="1600" height="1067" fetchpriority="high" data-field="home.heroPhoto">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <a href="#reviews" class="proof">${stars()}<span><strong data-field="site.rating">${S.rating}</strong> from <span data-field="site.reviewCount">${S.reviewCount}</span> Google reviews</span></a>
      ${f("home.title", H.title, "h1", "hero__title")}
      ${f("home.lead", H.lead, "p", "hero__lead")}
      <div class="actions">
        <a href="#estimate" class="btn btn--cta btn--lg" data-estimate="" data-source="hero">Get my estimate</a>
        <a href="#prices" class="btn btn--glass btn--lg">See all prices</a>
      </div>
      <ul class="hero__points">${H.heroPoints.map((p, i) => `<li>${tick}${f(`home.heroPoints.${i}`, p)}</li>`).join("")}</ul>
    </div>
    <div class="est" id="estimate" data-est tabindex="-1" aria-labelledby="estTitle">
      <div class="est__media" aria-hidden="true"><img data-est-img src="${E.img}?auto=format&fit=crop&crop=faces,entropy&q=70&w=880&h=300" alt="" width="880" height="300"><span class="est__badge" data-est-badge hidden></span></div>
      <div class="est__head">
        <h2 class="est__title" id="estTitle" data-field="estimator.title">${esc(E.title)}</h2>
        <span class="est__step" data-est-stepnum>Step 1 of 4</span>
      </div>
      <div class="est__bar" aria-hidden="true"><span data-est-bar></span></div>
      <form class="est__body" data-est-form novalidate></form>
      <div class="est__foot" data-est-foot>
        <div class="est__price" aria-live="polite">
          <span class="est__label" data-est-label>Pick a treatment to see the price</span>
          <span class="est__total"><strong data-est-total></strong><s data-est-was></s></span>
          <span class="est__save" data-est-save></span>
        </div>
        <div class="est__nav">
          <button type="button" class="btn btn--quiet" data-est-back hidden>Back</button>
          <button type="button" class="btn btn--ink" data-est-next disabled>Continue</button>
        </div>
      </div>
      <p class="est__hint" data-est-hint hidden></p>
    </div>
  </div>
</section>

<section class="prices wrap" id="prices">
  <div class="sec-head">
    ${f("home.priceTitle", H.priceTitle, "h2")}
    ${f("home.priceNote", H.priceNote, "p", "muted")}
  </div>
  <div class="pb">${priceBoard}</div>
  <p class="prices__ask">Not on the list? ${directWa("Ask us on WhatsApp", "Hi, how much is ", "price-ask", "link-wa")}</p>
</section>

<section class="reviews" id="reviews">
  <div class="wrap reviews__head">
    <div>
      ${f("home.reviewsTitle", H.reviewsTitle, "h2")}
      <p class="score"><span class="score__num" data-field="site.rating">${S.rating}</span>${stars()}<span class="muted">from <span data-field="site.reviewCount">${S.reviewCount}</span> Google reviews. <span data-field="site.smiles">${esc(S.smiles)}</span>.</span></p>
    </div>
    <div class="carousel__btns">
      <button class="icon-btn" data-carousel-prev aria-label="Previous reviews">${ICON.arrowL}</button>
      <button class="icon-btn" data-carousel-next aria-label="Next reviews">${ICON.arrowR}</button>
    </div>
  </div>
  <div class="carousel" data-carousel tabindex="0" aria-label="Patient reviews">
    ${C.reviews.map(reviewCard).join("\n")}
  </div>
</section>

<section class="doctors wrap">
  ${f("home.doctorsTitle", H.doctorsTitle, "h2")}
  <div class="doctors__grid">
    ${C.doctors.map((d, i) => `<article class="doc">
      <img src="${d.photo}" alt="${esc(d.name)}" width="600" height="750" loading="lazy">
      <div>
        ${f(`doctors.${i}.name`, d.name, "h3")}
        ${f(`doctors.${i}.creds`, d.creds, "p", "muted small")}
        ${f(`doctors.${i}.line`, d.line, "p")}
        <a href="about.html" class="text-link">More about ${esc(d.book)}</a>
      </div>
    </article>`).join("\n")}
  </div>
</section>

<section class="visit wrap">
  ${f("home.visitTitle", H.visitTitle, "h2")}
  <div class="visit__grid">
    <div>
      <p data-field="site.address">${esc(S.address)}</p>
      <p class="muted" data-field="site.parking">${esc(S.parking)}</p>
      <p class="muted" data-field="site.transit">${esc(S.transit)}</p>
      <a class="btn btn--ghost" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(S.mapsQuery)}" target="_blank" rel="noopener" data-directions data-source="home">Get directions</a>
    </div>
    <div>${hoursTable()}</div>
  </div>
</section>`;
  const preload = `<link rel="preload" as="image" href="${heroSrc(1600)}" imagesrcset="${[640, 960, 1280, 1600, 2200].map((w) => `${heroSrc(w)} ${w}w`).join(", ")}" imagesizes="100vw">`;
  const scripts = `<script>window.EST=${JSON.stringify(E)};</script>\n<script src="assets/js/estimator.js" defer></script>`;
  return layout({ file: "index.html", title: `${S.name}: dentists in TTDI, open evenings and Sundays`, desc: H.lead, body, schema, over: true, preload, scripts });
}

function servicePage(key, file) {
  const p = C.pages[key];
  const base = `pages.${key}`;
  const r = C.reviews[p.review];
  let middle = "";
  if (p.steps) middle = `<section class="wrap block">
    ${f(`${base}.stepsTitle`, p.stepsTitle, "h2")}
    <ol class="steps">${p.steps.map((s, i) => `<li>${f(`${base}.steps.${i}.t`, s.t, "h3")}${f(`${base}.steps.${i}.d`, s.d, "p")}</li>`).join("")}</ol>
  </section>
  <section class="wrap block split">
    ${f(`${base}.kidsTitle`, p.kidsTitle, "h2")}
    ${f(`${base}.kids`, p.kids, "p", "lead")}
  </section>`;
  if (p.compare) middle = `<section class="wrap block">
    ${f(`${base}.compareTitle`, p.compareTitle, "h2")}
    <div class="table-scroll"><table class="compare">
      <thead><tr><td></td>${p.compare.cols.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>
      <tbody>${p.compare.rows.map((row, ri) => `<tr><th scope="row">${esc(row.label)}</th>${row.vals.map((v, vi) => `<td data-field="${base}.compare.rows.${ri}.vals.${vi}">${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>
  </section>
  <section class="wrap block split">
    ${f(`${base}.payTitle`, p.payTitle, "h2")}
    ${f(`${base}.pay`, p.pay, "p", "lead")}
  </section>`;
  if (p.now) middle = `<section class="wrap block">
    ${f(`${base}.nowTitle`, p.nowTitle, "h2")}
    <div class="now">${p.now.map((s, i) => `<div>${f(`${base}.now.${i}.t`, s.t, "h3")}${f(`${base}.now.${i}.d`, s.d, "p")}</div>`).join("")}</div>
  </section>`;

  const extra = key === "emergencies"
    ? `<a href="tel:${S.phone.replace(/\D/g, "")}" class="btn btn--ghost" data-tel data-source="emergency-head">Phone the clinic</a>`
    : directWa(key === "braces" ? "Ask about braces" : "Ask a question", `Hello, I'd like to know more about ${p.title.toLowerCase()}.`, `${key}-ask`);

  const body = `${pageHead(base, p, extra)}
${key === "emergencies" ? `<div class="wrap"><p class="today" data-today>Weekday evenings: emergency slots until 9pm.</p></div>` : ""}
${middle}
<section class="wrap block quote">
  ${reviewCard(r, p.review)}
</section>
<section class="wrap block">
  <h2>Quick answers</h2>
  ${qa(p.faq, `${base}.faq`)}
  <p class="muted">More in the <a href="faq.html" class="text-link">FAQ</a>.</p>
</section>
<section class="wrap cta-band">
  <p>${esc(p.reason === C.pages.emergencies.reason ? "In pain? Send us a photo now." : "Pick a day and time, we'll confirm on WhatsApp.")}</p>
  ${waBtn("Book on WhatsApp", { reason: p.reason, source: `${key}-foot` })}
</section>`;
  return layout({ file, title: `${p.title} | ${S.name}`, desc: p.lead, body });
}

function about() {
  const A = C.about;
  const body = `${pageHead("about", { ...A, nav: "About us" })}
<section class="wrap block">
  <div class="doctors__grid doctors__grid--full">
    ${C.doctors.map((d, i) => `<article class="doc doc--full">
      <img src="${d.photo}" alt="${esc(d.name)}" width="600" height="750" loading="lazy">
      <div>
        ${f(`doctors.${i}.name`, d.name, "h2")}
        ${f(`doctors.${i}.creds`, d.creds, "p", "muted")}
        ${f(`doctors.${i}.bio`, d.bio, "p")}
        <p class="small"><strong>Speaks:</strong> ${f(`doctors.${i}.langs`, d.langs)}</p>
        ${waBtn(`Book with ${d.book}`, { reason: `Appointment with ${d.book}`, source: `about-${i}`, cls: "btn btn--wa btn--sm" })}
      </div>
    </article>`).join("\n")}
  </div>
</section>
<section class="wrap block">
  <h2>How we work</h2>
  <div class="how">${A.how.map((h, i) => `<div>${f(`about.how.${i}.t`, h.t, "h3")}${f(`about.how.${i}.d`, h.d, "p")}</div>`).join("")}</div>
</section>`;
  return layout({ file: "about.html", title: `About us | ${S.name}`, desc: A.lead, body });
}

function faq() {
  const F = C.faq;
  const schema = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: F.items.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })),
  })}</script>`;
  const body = `<section class="page-head wrap page-head--narrow">
  <div class="page-head__text">
    <p class="crumb"><a href="index.html">Home</a> / FAQ</p>
    ${f("faq.title", F.title, "h1")}
  </div>
</section>
<section class="wrap block narrow">
  ${qa(F.items, "faq.items")}
</section>
<section class="wrap cta-band">
  <p>Didn't find your question? We reply on WhatsApp, usually within 15 minutes.</p>
  ${directWa("Ask on WhatsApp", "Hi, I have a question: ", "faq-ask", "btn btn--wa")}
</section>`;
  return layout({ file: "faq.html", title: `FAQ | ${S.name}`, desc: F.title, body, schema });
}

function contact() {
  const K = C.contact;
  const body = `<section class="page-head wrap page-head--narrow">
  <div class="page-head__text">
    <p class="crumb"><a href="index.html">Home</a> / Find us</p>
    ${f("contact.title", K.title, "h1")}
    ${f("contact.lead", K.lead, "p", "lead")}
  </div>
</section>
<section class="wrap block visit__grid">
  <div class="stack">
    <div><h2 class="h3">Address</h2><p data-field="site.address">${esc(S.address)}</p></div>
    <div><h2 class="h3">Parking</h2><p data-field="site.parking">${esc(S.parking)}</p></div>
    <div><h2 class="h3">By MRT</h2><p data-field="site.transit">${esc(S.transit)}</p></div>
    <div><h2 class="h3">Access</h2><p data-field="site.access">${esc(S.access)}</p></div>
    <div class="actions">
      <a class="btn btn--ghost" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(S.mapsQuery)}" target="_blank" rel="noopener" data-directions data-source="contact">Get directions</a>
      ${waBtn("Book on WhatsApp", { source: "contact" })}
    </div>
  </div>
  <div class="stack">
    <div><h2 class="h3">Opening hours</h2>${hoursTable()}</div>
    <div><h2 class="h3">Other ways to reach us</h2>
      <p>Phone <a href="tel:${S.phone.replace(/\D/g, "")}" data-tel data-source="contact">${esc(S.phone)}</a><br>Email <a href="mailto:${S.email}">${esc(S.email)}</a></p></div>
    <iframe class="map" title="Map" loading="lazy" src="https://www.google.com/maps?q=${encodeURIComponent(S.mapsQuery)}&output=embed"></iframe>
  </div>
</section>`;
  return layout({ file: "contact.html", title: `Find us | ${S.name}`, desc: S.address, body });
}

const out = {
  "index.html": home(),
  "check-ups.html": servicePage("check-ups", "check-ups.html"),
  "braces.html": servicePage("braces", "braces.html"),
  "emergencies.html": servicePage("emergencies", "emergencies.html"),
  "about.html": about(),
  "faq.html": faq(),
  "contact.html": contact(),
};
for (const [name, html] of Object.entries(out)) writeFileSync(join(root, name), html);
console.log(`Built ${Object.keys(out).length} pages${PH_KEY ? " with PostHog" : " (no POSTHOG_KEY: analytics off)"}.`);
