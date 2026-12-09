# Dental demo: Lim & Ismail Family Dental (Nixlab)

A fictional clinic used to show what a Nixlab site looks like. Live at dental.nixlab.my. Not a real business; every page says so in the footer, and the pages are `noindex`.

**7 pages, the offer's fixed menu:** Home, 3 service pages (check-ups, braces, emergencies), About, FAQ, Contact.

## Edit and build
All text lives in `src/content.json`. Never edit the `.html` files by hand: they are generated.

```
POSTHOG_KEY=phc_... POSTHOG_HOST=https://us.i.posthog.com node src/build.mjs
```
Without `POSTHOG_KEY` the pages build with analytics off.

- Every editable text has `data-field="<path in content.json>"`. The Nixlab dashboard uses this to edit content.
- `site.demo: true`: WhatsApp and phone buttons show the message they would send instead of contacting a fake number. Set it to `false` for a real client.
- Booking: general "Book" buttons open 5 quick questions, then WhatsApp with one pre-filled message. Service "Ask" buttons go straight to WhatsApp with a short message.
- PostHog events (cookieless, `persistence: memory`): `$pageview`, `whatsapp_click`, `booking_open`, `booking_sent`, `call_click`, `directions_click`. Every event carries `site` and `demo`.
- `vercel.json` allows the site to be shown in a frame on nixlab.my (the `/launch` showcase).
