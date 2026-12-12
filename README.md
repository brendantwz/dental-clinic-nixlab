# Dental demo: Lim & Ismail Family Dental (Nixlab)

A fictional clinic used to show what a Nixlab site looks like. Live at dental.nixlab.my. Not a real business; every page says so in the footer, and the pages are `noindex`.

**Template structure (reuse for every client):** offers bar > hero with estimator > trust strip > treatments as products + full price list > offers > the team > first visit start to finish > two-row reviews marquee > visit (gallery, facts, hours) > FAQ > footer call to action. Inner pages: hero with photo + pinned review > page-specific block (steps, compare, before-you-come) > estimator band > FAQ.

**7 pages, the offer's fixed menu:** Home, 3 service pages (check-ups, braces, emergencies), About, FAQ, Contact.

## Edit and build
All text lives in `src/content.json`. Never edit the `.html` files by hand: they are generated.

```
POSTHOG_KEY=phc_... POSTHOG_HOST=https://us.i.posthog.com node src/build.mjs
```
Without `POSTHOG_KEY` the pages build with analytics off. The page code is in `src/render.mjs`; the dashboard uses a copy, so after changing it (or the assets) run `node scripts/sync-templates.mjs` in `nixlab-client-portal`.

- Every editable text has `data-field="<path in content.json>"`. The Nixlab dashboard uses this to edit content.
- `site.demo: true`: WhatsApp and phone buttons show the message they would send instead of contacting a fake number. Set it to `false` for a real client.
- **Smile Estimator** (home hero, `estimator` in content.json) is the lead form: treatment > details > when > name and number, with a live price on every tap. It sends one WhatsApp message with the whole estimate. It sits in the home hero and in a band on every inner page (service pages preselect their treatment), so every "Get my estimate" button scrolls to it on the same page. `?t=<treatment>&o=<option>` preselects.
- **Offers** (`campaigns` in content.json): rotate in the bar at the top of every page, are applied in the estimator when they match, and are recommended when the visitor is one tap away. Each has an end date; with `site.demo: true`, an expired offer rolls forward `demoDays` so the showcase never shows a dead one.
- PostHog events (cookieless, `persistence: memory`): `$pageview`, `whatsapp_click`, `estimate_start`, `estimate_step`, `estimate_offer_taken`, `estimate_sent`, `call_click`, `directions_click`. Every event carries `site` and `demo`.
- `vercel.json` allows the site to be shown in a frame on nixlab.my (the `/launch` showcase).
