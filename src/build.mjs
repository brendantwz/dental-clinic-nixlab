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
  return `<a href="${estHref(t)}" class="${cls}" data-estimate="${t}" data-source="${source}"><span>${esc(label.replace(/ on WhatsApp$/, "").replace(/^Book$/, "Book a visit"))}</span></a>`;
};
const directWa = (label, msg, source, cls = "btn btn--ghost") =>
  `<a href="${wa(msg)}" class="${cls}" data-wa-direct data-source="${source}" target="_blank" rel="noopener">${ICON.wa}<span>${esc(label)}</span></a>`;

const openNow = `<span class="open-now" data-open-now aria-live="polite"><span class="dot"></span><span data-open-text>Opening hours</span></span>`;

const hoursTable = () => `<table class="hours">
  ${S.hours.map((h, i) => `<tr data-dow="${h.dow.join(",")}"><th scope="row">${f(`site.hours.${i}.days`, h.days)}</th><td>${fmtT(h.open)} to ${fmtT(h.close)}</td></tr>`).join("\n  ")}
</table>
<p class="small muted">${f("site.holidayNote", S.holidayNote)}</p>`;
function fmtT(t) { const [h, m] = t.split(":").map(Number); const ap = h >= 12 ? "pm" : "am"; const hh = h % 12 || 12; return m ? `${hh}.${String(m).padStart(2, "0")}${ap}` : `${hh}${ap}`; }

function layout({ file, title, desc, body, schema = "", over = false, preload = "", footCta = true }) {
  const nav = NAV.filter(([href]) => href !== "index.html").map(([href, label]) => `<a href="${href}"${href === file ? ' aria-current="page"' : ""}>${esc(label)}</a>`).join("");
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
    <div class="top__end">
    ${openNow}
    ${waBtn("Book", { source: "header", cls: "btn btn--cta btn--sm top__book" })}
    <button class="menu-btn" aria-expanded="false" aria-controls="menu" aria-label="Menu"><span></span><span></span></button>
    </div>
  </div>
  <nav class="menu" id="menu" aria-label="Main" hidden>${nav}</nav>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  ${footCta ? `<div class="wrap foot__cta">
    <p class="foot__big">${esc(C.home.ctaTitle)}</p>
    ${waBtn("Book a visit", { source: "footer", cls: "btn btn--cta btn--lg" })}
  </div>` : ""}
  <div class="wrap foot__grid">
    <div>
      <p class="brand"><span class="brand__mark" aria-hidden="true"></span>${esc(S.name)}</p>
      <p class="muted" data-field="site.address">${esc(S.address)}</p>
      <p><a href="tel:${S.phone.replace(/\D/g, "")}" data-tel data-source="footer">${esc(S.phone)}</a><br><a href="mailto:${S.email}">${esc(S.email)}</a></p>
    </div>
    <div><p class="foot__label">Opening hours</p>${S.hours.map((h) => `<p class="foot__hours"><span>${esc(h.days)}</span> <span>${fmtT(h.open)} to ${fmtT(h.close)}</span></p>`).join("")}</div>
    <nav class="foot__nav" aria-label="Footer"><p class="foot__label">Pages</p>${NAV.map(([h, l]) => `<a href="${h}">${esc(l)}</a>`).join("")}</nav>
  </div>
  ${S.demo ? `<p class="wrap demo-note" data-field="site.demoNote">${esc(S.demoNote)}</p>` : ""}
</footer>
${waBtn("Book a visit", { source: "floating", cls: "fab" })}
<script>window.SITE=${JSON.stringify({ wa: S.whatsapp, demo: S.demo, hours: S.hours, name: S.name, campaigns: C.campaigns || [] })};</script>
<script src="assets/js/site.js" defer></script>
<script>window.EST=${JSON.stringify(C.estimator)};</script>
<script src="assets/js/estimator.js" defer></script>
</body>
</html>
`;
}

// ── Pages ──
const img = (src, w, h, extra = "") => `${src.split("?")[0]}?auto=format&fit=crop${extra}&q=72&w=${w}${h ? `&h=${h}` : ""}`;
const T = C.estimator.treatments;
const offerFor = (id) => (C.campaigns || []).find((c) => c.treatment === id);
const minPrice = (t) => (t.counts ? t.counts[0].min : Math.min(...t.options.map((o) => o.min)));
const rm = (n) => `RM${n.toLocaleString("en-MY")}`;
const tick = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

// The Smile Estimator card. One per page; preset = treatment preselected on load.
const estCard = (preset = "") => {
  const E = C.estimator;
  return `<div class="est" id="estimate" data-est${preset ? ` data-preset="${preset}"` : ""} tabindex="-1" aria-labelledby="estTitle">
  <div class="est__media" aria-hidden="true"><img data-est-img src="${img(E.img, 1280, 260, "&crop=faces,entropy")}" alt="" width="1280" height="260"><span class="est__badge" data-est-badge hidden></span></div>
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
    <p class="est__hint" data-est-hint hidden></p>
  </div>
</div>`;
};

// Estimator band for inner pages: the same lead form, preselected for the page.
const estBand = (preset, title, lead, points) => `<section class="band band--ink est-band" aria-label="Get your estimate">
  <div class="wrap est-band__grid">
    <div class="est-band__copy">
      <h2>${esc(title)}</h2>
      <p class="band__lead">${esc(lead)}</p>
      <ul class="ticks">${points.map((p) => `<li>${tick}<span>${esc(p)}</span></li>`).join("")}</ul>
    </div>
    ${estCard(preset)}
  </div>
</section>`;

const secHead = (title, lead = "", path = "") => `<div class="sec-head">
  <h2${path ? ` data-field="${path}Title"` : ""}>${esc(title)}</h2>
  ${lead ? `<p class="sec-head__lead"${path ? ` data-field="${path}Lead"` : ""}>${esc(lead)}</p>` : ""}
</div>`;

const TRUST_ICONS = [
  `<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>`,
  `<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8.5 14.5l2 2 4-4"/>`,
  `<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/><path d="M17.5 4.5l1.2 1.2 2.3-2.3"/>`,
  `<path d="M4 5.5h10a2 2 0 0 1 2 2V13a2 2 0 0 1-2 2H9l-3.5 3v-3H4a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2z"/><path d="M16 9h4a2 2 0 0 1 2 2v5.5a2 2 0 0 1-2 2h-1.5v2.5L15 18.5h-3"/>`,
];
const trustStrip = () => `<section class="trust" aria-label="Why patients trust us">
  <ul class="wrap trust__row">${C.trust.map((x, i) => `<li><span class="trust__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${TRUST_ICONS[i % 4]}</svg></span><span class="trust__txt"><strong data-field="trust.${i}.k">${esc(x.k)}</strong><span data-field="trust.${i}.v">${esc(x.v)}</span></span></li>`).join("")}</ul>
</section>`;

// Treatments as products: photo, promise, price, time, one action.
const treatCard = (t, i) => {
  const c = offerFor(t.id);
  return `<article class="prod prod--${i}${t.urgent ? " prod--urgent" : ""}">
    <img src="${img(t.img, 900, 640, "&crop=faces,entropy")}" alt="" width="900" height="640" loading="lazy">
    ${c ? `<span class="prod__offer">${esc(c.label)} offer on</span>` : ""}
    <div class="prod__body">
      <h3>${esc(t.name)}</h3>
      <p class="prod__line" data-field="estimator.treatments.${i}.line">${esc(t.line)}</p>
      <p class="prod__meta"><strong>${t.urgent ? "Visit RM60" : `from ${rm(minPrice(t))}`}</strong><span>${esc(t.time)}</span></p>
      <div class="prod__actions">
        <a href="${estHref(t.id)}" class="btn btn--cta btn--sm" data-estimate="${t.id}" data-source="treatments">${t.urgent ? "Get seen today" : "See my price"}</a>
        ${t.page ? `<a href="${t.page}" class="text-link">How it works</a>` : ""}
      </div>
    </div>
  </article>`;
};

// Offers as posters: a photo, one big number, the deal, the deadline. A client's own poster image (campaigns[].poster) replaces the generated one.
const offersSection = () => (C.campaigns || []).length ? `<section class="band band--ink offers-band" id="offers">
  <div class="wrap block">
    <div class="sec-head"><h2 data-field="home.offersTitle">${esc(C.home.offersTitle)}</h2></div>
    <div class="posters">${C.campaigns.map((c, i) => `<a class="poster" href="${estHref(c.treatment, c.option || "")}" data-estimate="${c.treatment}" data-option="${c.option || ""}" data-source="offers-section" data-deal="${c.id}">
      ${c.poster ? `<img class="poster__own" src="${c.poster}" alt="${esc(c.title)}" loading="lazy">` : `<img src="${img(c.photo, 800, 1000, "&crop=faces,entropy")}" alt="" width="800" height="1000" loading="lazy">
      <span class="poster__tag">${esc(c.label)}</span>
      <span class="poster__text"><strong class="poster__big" data-field="campaigns.${i}.big">${esc(c.big)}</strong><span class="poster__small" data-field="campaigns.${i}.small">${esc(c.small)}</span></span>`}
      <span class="poster__foot"><span class="poster__left" data-deal-left="${c.id}"></span><span class="poster__go">Claim this offer</span></span>
    </a>`).join("")}</div>
  </div>
</section>` : "";

const priceBoard = () => `<details class="pb" id="prices">
  <summary><span>${esc(C.home.pricesTitle)}</span><span class="pb__hint">Every treatment, every price</span></summary>
  <div class="pb__grid">${C.prices.map((g, gi) => `<div class="pb__group">
    ${f(`prices.${gi}.group`, g.group, "h3")}
    <ul>${g.items.map((it, ii) => `<li>
      ${it.page ? `<a href="${it.page}" class="pb__name" data-field="prices.${gi}.items.${ii}.name">${esc(it.name)}</a>` : `<span class="pb__name" data-field="prices.${gi}.items.${ii}.name">${esc(it.name)}</span>`}
      <span class="pb__dots" aria-hidden="true"></span>
      ${f(`prices.${gi}.items.${ii}.price`, it.price, "span", "pb__price")}
    </li>`).join("")}</ul>
  </div>`).join("")}</div>
  <p class="pb__note">${f("home.priceNote", C.home.priceNote)}</p>
</details>`;

const doctorCards = (full = false) => `<div class="docs">${C.doctors.map((d, i) => `<article class="doc">
  <img src="${img(d.photo, 720, 880, "&crop=faces")}" alt="${esc(d.name)}" width="720" height="880" loading="lazy">
  <div class="doc__body">
    <p class="doc__role">${esc(d.role)}</p>
    ${f(`doctors.${i}.name`, d.name, "h3")}
    ${f(`doctors.${i}.creds`, d.creds, "p", "doc__creds")}
    ${f(`doctors.${i}.${full ? "bio" : "line"}`, full ? d.bio : d.line, "p")}
    <p class="doc__langs"><span>Speaks</span> ${f(`doctors.${i}.langs`, d.langs)}</p>
    ${waBtn(`Book with ${d.book}`, { source: `doctor-${i}`, cls: "btn btn--ghost btn--sm" })}
  </div>
</article>`).join("")}</div>`;

const visitSteps = () => `<section class="wrap block" id="first-visit">
  ${secHead(C.home.stepsTitle, "", "home.steps")}
  <ol class="journey">${C.home.steps.map((s, i) => `<li class="journey__step">
    <img src="${img(s.img, 600, 440)}" alt="" width="600" height="440" loading="lazy">
    <span class="journey__n" aria-hidden="true">${i + 1}</span>
    ${f(`home.steps.${i}.t`, s.t, "h3")}
    ${f(`home.steps.${i}.d`, s.d, "p")}
  </li>`).join("")}</ol>
</section>`;

const reviewCard = (r, i) => `<figure class="review">
  ${stars()}
  <blockquote>${f(`reviews.${i}.text`, r.text, "p")}</blockquote>
  <figcaption><span class="review__av" aria-hidden="true">${esc(r.name[0])}</span><span><strong data-field="reviews.${i}.name">${esc(r.name)}</strong><span class="muted">${esc(r.for)}, ${esc(r.when)}</span></span></figcaption>
</figure>`;

// Two rows moving in opposite directions; pause on hover. Reduced motion: a still row you can scroll.
const reviewsMarquee = () => {
  const half = Math.ceil(C.reviews.length / 2);
  const rows = [C.reviews.slice(0, half).map((r, i) => [r, i]), C.reviews.slice(half).map((r, i) => [r, i + half])];
  return `<section class="reviews" id="reviews">
  <div class="wrap reviews__head">
    <h2 data-field="home.reviewsTitle">${esc(C.home.reviewsTitle)}</h2>
    <p class="score"><span class="score__num" data-field="site.rating">${S.rating}</span>${stars()}<span>from <span data-field="site.reviewCount">${S.reviewCount}</span> Google reviews. <span data-field="site.smiles">${esc(S.smiles)}</span>.</span></p>
  </div>
  ${rows.map((row, ri) => `<div class="marquee${ri ? " marquee--rev" : ""}" tabindex="0" aria-label="Patient reviews, row ${ri + 1}">
    <div class="marquee__track">${row.map(([r, i]) => reviewCard(r, i)).join("")}<div class="marquee__dup" aria-hidden="true">${row.map(([r, i]) => reviewCard(r, i)).join("")}</div></div>
  </div>`).join("")}
</section>`;
};

const visitBlock = (title, path) => `<section class="wrap block visit" id="visit">
  <div class="visit__gallery">${C.home.gallery.map((g, i) => `<img src="${img(g, i ? 600 : 1000, i ? 600 : 760)}" alt="${i ? "" : "Inside the clinic"}" width="${i ? 600 : 1000}" height="${i ? 600 : 760}" loading="lazy">`).join("")}</div>
  <div class="visit__info">
    <h2${path ? ` data-field="${path}"` : ""}>${esc(title)}</h2>
    <p class="visit__open">${openNow}</p>
    <dl class="facts">
      <div><dt>Address</dt><dd data-field="site.address">${esc(S.address)}</dd></div>
      <div><dt>Parking</dt><dd data-field="site.parking">${esc(S.parking)}</dd></div>
      <div><dt>By MRT</dt><dd data-field="site.transit">${esc(S.transit)}</dd></div>
    </dl>
    ${hoursTable()}
    <div class="actions"><a class="btn btn--ghost" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(S.mapsQuery)}" target="_blank" rel="noopener" data-directions data-source="visit">Get directions</a>${waBtn("Book a visit", { source: "visit" })}</div>
  </div>
</section>`;

const qa = (items, base) => items.map((x, i) => `<details class="qa">
  <summary>${f(`${base}.${i}.q`, x.q)}</summary>
  ${f(`${base}.${i}.a`, x.a, "p")}
</details>`).join("\n");

const faqBlock = (title, items, base, more = true) => `<section class="wrap block faq-block">
  <div class="faq-block__side">
    <h2>${esc(title)}</h2>
    <p class="muted">Still unsure? The estimator answers the price question in a minute, and we reply on WhatsApp within 15 minutes.</p>
    ${more ? `<a href="faq.html" class="text-link">All questions</a>` : ""}
  </div>
  <div class="faq-block__list">${qa(items, base)}</div>
</section>`;

function home() {
  const H = C.home;
  const schema = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "Dentist", name: S.name, telephone: S.phone, email: S.email,
    address: { "@type": "PostalAddress", streetAddress: S.address, addressLocality: "Kuala Lumpur", addressCountry: "MY" },
    aggregateRating: { "@type": "AggregateRating", ratingValue: S.rating, reviewCount: S.reviewCount.replace(/,/g, "") },
    openingHoursSpecification: S.hours.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.dow.map((d) => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d]), opens: h.open, closes: h.close })),
  })}</script>`;
  const heroSet = [640, 960, 1280, 1600, 2200].map((w) => `${img(H.heroPhoto, w)} ${w}w`).join(", ");
  const body = `
<section class="hero">
  <img class="hero__bg" src="${img(H.heroPhoto, 1600)}" srcset="${heroSet}" sizes="100vw" alt="${esc(H.heroAlt)}" width="1600" height="1067" fetchpriority="high" data-field="home.heroPhoto">
  <div class="wrap hero__grid">
    <div class="hero__copy">
      <a href="#reviews" class="proof">${stars()}<span><span data-field="site.reviewCount">${S.reviewCount}</span> Google reviews</span></a>
      ${f("home.title", H.title, "h1", "hero__title")}
      ${f("home.lead", H.lead, "p", "hero__lead")}
      <div class="actions">
        <a href="#estimate" class="btn btn--cta btn--lg" data-estimate="" data-source="hero">Book a visit</a>
        <a href="#treatments" class="btn btn--glass btn--lg">See prices</a>
      </div>
      <ul class="hero__points">${H.heroPoints.map((p, i) => `<li>${tick}${f(`home.heroPoints.${i}`, p)}</li>`).join("")}</ul>
    </div>
    ${estCard()}
  </div>
</section>
${trustStrip()}
${offersSection()}
<section class="wrap block" id="treatments">
  ${secHead(H.treatTitle, H.treatLead, "home.treat")}
  <div class="prods">${T.map(treatCard).join("")}</div>
  ${priceBoard()}
</section>
<section class="band band--sky">
  <div class="wrap block">
    ${secHead(H.doctorsTitle, H.doctorsLead, "home.doctors")}
    ${doctorCards()}
  </div>
</section>
${visitSteps()}
${reviewsMarquee()}
${visitBlock(H.clinicTitle, "home.clinicTitle")}
${faqBlock(H.faqTitle, C.faq.items.slice(0, 5), "faq.items")}`;
  const preload = `<link rel="preload" as="image" href="${img(H.heroPhoto, 1600)}" imagesrcset="${heroSet}" imagesizes="100vw">`;
  return layout({ file: "index.html", title: `${S.name}: dentists in TTDI, open evenings and Sundays`, desc: H.lead, body, schema, over: true, preload });
}

// Inner-page hero: the promise on the left, a big photo with a real review pinned to it on the right.
const pageHero = (base, p, preset, label) => {
  const r = p.review != null ? C.reviews[p.review] : null;
  return `<section class="phero">
  <div class="wrap phero__grid">
    <div class="phero__copy">
      <p class="crumb"><a href="index.html">Home</a> <span aria-hidden="true">/</span> ${esc(label)}</p>
      ${f(`${base}.hook`, p.hook, "h1")}
      ${f(`${base}.lead`, p.lead, "p", "lead")}
      ${p.price ? `<ul class="chips">${p.price.split(" · ").map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      <div class="actions">${preset ? `<a href="#estimate" class="btn btn--cta btn--lg" data-estimate="${preset}" data-source="${label}-hero">${preset === "pain" ? "Get seen today" : preset === "checkup" ? "Book a check-up" : "See my price"}</a>` : waBtn("Book a visit", { source: `${label}-hero`, cls: "btn btn--cta btn--lg" })}</div>
    </div>
    <figure class="phero__media">
      <img src="${img(p.photo, 1100, 900, "&crop=faces,entropy")}" alt="" width="1100" height="900" fetchpriority="high">
      ${r ? `<figcaption class="phero__quote">${stars()}<span>“${esc(r.text.split(". ").slice(0, 2).join(". ").replace(/\.?$/, "."))}”</span><strong>${esc(r.name)}, ${esc(r.for.toLowerCase())}</strong></figcaption>` : ""}
    </figure>
  </div>
</section>`;
};

function servicePage(key, file) {
  const p = C.pages[key];
  const base = `pages.${key}`;
  const t = T.find((x) => x.id === p.t);
  let middle = "";
  if (p.steps) middle = `<section class="wrap block">
    ${secHead(p.stepsTitle)}
    <ol class="steps">${p.steps.map((s, i) => `<li><span class="steps__n" aria-hidden="true">${i + 1}</span>${f(`${base}.steps.${i}.t`, s.t, "h3")}${f(`${base}.steps.${i}.d`, s.d, "p")}</li>`).join("")}</ol>
  </section>
  <section class="wrap block split-media">
    <img src="${img(p.kidsImg, 900, 700)}" alt="" width="900" height="700" loading="lazy">
    <div>${f(`${base}.kidsTitle`, p.kidsTitle, "h2")}${f(`${base}.kids`, p.kids, "p", "lead")}</div>
  </section>`;
  if (p.compare) middle = `<section class="wrap block">
    ${secHead(p.compareTitle, "Prices are totals for the whole treatment, not per visit.")}
    <div class="cmp">${p.compare.cols.map((c, ci) => `<article class="cmp__col${ci === 2 && offerFor("braces") ? " cmp__col--deal" : ""}">
      ${ci === 2 && offerFor("braces") ? `<span class="prod__offer">${esc(offerFor("braces").label)}: RM${offerFor("braces").save} off</span>` : ""}
      <h3>${esc(c)}</h3>
      <dl>${p.compare.rows.map((row, ri) => `<div><dt>${esc(row.label)}</dt><dd data-field="${base}.compare.rows.${ri}.vals.${ci}">${esc(row.vals[ci])}</dd></div>`).join("")}</dl>
      <a href="#estimate" class="btn btn--ghost btn--sm" data-estimate="braces" data-option="${["metal", "ceramic", "aligners"][ci]}" data-source="compare">Price ${esc(c.toLowerCase())}</a>
    </article>`).join("")}</div>
  </section>
  <section class="wrap block split">
    ${f(`${base}.payTitle`, p.payTitle, "h2")}
    ${f(`${base}.pay`, p.pay, "p", "lead")}
  </section>`;
  if (p.now) middle = `<div class="wrap"><p class="today" data-today>Weekday evenings: emergency slots until 9pm.</p></div>
  <section class="wrap block">
    ${secHead(p.nowTitle, "What to do in the next hour, before you reach us.")}
    <div class="now">${p.now.map((s, i) => `<div>${f(`${base}.now.${i}.t`, s.t, "h3")}${f(`${base}.now.${i}.d`, s.d, "p")}</div>`).join("")}</div>
  </section>`;

  const body = `${pageHero(base, p, p.t, p.nav)}
${middle}
${estBand(p.t, key === "emergencies" ? "Tell us what's wrong, get a slot today" : `Price your ${t.short.toLowerCase()} in a minute`, t.line, [t.time, key === "emergencies" ? "RM60 same-day visit" : "Price confirmed before anything starts", "We reply on WhatsApp within 15 minutes"])}
${faqBlock("Quick answers", p.faq, `${base}.faq`)}`;
  return layout({ file, title: `${p.title} | ${S.name}`, desc: p.lead, body });
}

function about() {
  const A = C.about;
  const body = `${pageHero("about", { ...A, review: 7 }, "", "About us")}
<section class="wrap block story">
  <h2>How it started</h2>
  ${f("about.story", A.story, "p", "story__text")}
</section>
<section class="band band--sky"><div class="wrap block">
  ${secHead("Your dentists", "Book with either. Most families see both: Dr. Nurul for check-ups and the kids, Dr. Lim when braces come up.")}
  ${doctorCards(true)}
</div></section>
<section class="wrap block">
  ${secHead("How we work")}
  <div class="how">${A.how.map((h, i) => `<div><span class="how__n" aria-hidden="true">${tick}</span>${f(`about.how.${i}.t`, h.t, "h3")}${f(`about.how.${i}.d`, h.d, "p")}</div>`).join("")}</div>
</section>
${visitBlock("Come and see us")}
${estBand("", "See your price before you come in", "Pick a treatment and a time. Every tap shows the price.", ["Prices confirmed before anything starts", "Evening and Sunday slots", "We reply on WhatsApp within 15 minutes"])}`;
  return layout({ file: "about.html", title: `About us | ${S.name}`, desc: A.lead, body, footCta: false });
}

function faq() {
  const F = C.faq;
  const schema = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: F.items.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })),
  })}</script>`;
  const body = `<section class="phero phero--plain"><div class="wrap">
  <p class="crumb"><a href="index.html">Home</a> <span aria-hidden="true">/</span> FAQ</p>
  ${f("faq.hook", F.hook, "h1")}
</div></section>
<section class="wrap block faq-page">
  <div class="faq-page__list">${qa(F.items, "faq.items")}</div>
  <aside class="faq-page__side">
    <p class="h3">Most questions are about price.</p>
    <p class="muted">The estimator shows yours in a minute, with any offer that's running.</p>
    ${waBtn("Book a visit", { source: "faq-side", cls: "btn btn--cta btn--block" })}
    <p class="small muted">Something else? ${directWa("Ask on WhatsApp", "Hi, I have a question: ", "faq-ask", "link-wa")}</p>
  </aside>
</section>
${estBand("", "Ready when you are", "Pick a treatment and a time. Every tap shows the price.", ["Prices confirmed before anything starts", "Evening and Sunday slots", "We reply on WhatsApp within 15 minutes"])}`;
  return layout({ file: "faq.html", title: `FAQ | ${S.name}`, desc: F.hook, body, schema, footCta: false });
}

function contact() {
  const K = C.contact;
  const body = `<section class="phero phero--plain"><div class="wrap">
  <p class="crumb"><a href="index.html">Home</a> <span aria-hidden="true">/</span> Find us</p>
  ${f("contact.hook", K.hook, "h1")}
  ${f("contact.lead", K.lead, "p", "lead")}
</div></section>
<section class="wrap block contact">
  <iframe class="map" title="Map to the clinic" loading="lazy" src="https://www.google.com/maps?q=${encodeURIComponent(S.mapsQuery)}&output=embed"></iframe>
  <div class="contact__info">
    <p class="visit__open">${openNow}</p>
    <dl class="facts">
      <div><dt>Address</dt><dd data-field="site.address">${esc(S.address)}</dd></div>
      <div><dt>Parking</dt><dd data-field="site.parking">${esc(S.parking)}</dd></div>
      <div><dt>By MRT</dt><dd data-field="site.transit">${esc(S.transit)}</dd></div>
      <div><dt>Access</dt><dd data-field="site.access">${esc(S.access)}</dd></div>
      <div><dt>Phone and email</dt><dd><a href="tel:${S.phone.replace(/\D/g, "")}" data-tel data-source="contact">${esc(S.phone)}</a>, <a href="mailto:${S.email}">${esc(S.email)}</a></dd></div>
    </dl>
    ${hoursTable()}
    <div class="actions"><a class="btn btn--ghost" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(S.mapsQuery)}" target="_blank" rel="noopener" data-directions data-source="contact">Get directions</a></div>
  </div>
</section>
${estBand("", "Book your visit", "Pick a treatment and a time. We confirm on WhatsApp.", ["Prices confirmed before anything starts", "Evening and Sunday slots", "We reply on WhatsApp within 15 minutes"])}`;
  return layout({ file: "contact.html", title: `Find us | ${S.name}`, desc: S.address, body, footCta: false });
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
