# Dental Clinic Website Template — Nixlab Sprint Tier

> **Niche:** Dental Clinic
> **Template type:** Sprint tier outreach showcase
> **Built by:** Nixlab

A production-ready 5-page HTML/CSS/JS website template built specifically for the **dental clinic niche**. Designed as a sales showcase for outreach to dental clinics that don't have a website. Zero dependencies — open `index.html` directly in any browser, or deploy to any static host.

**Pages:** Home · Services · About · Testimonials · Location
**Conversion focus:** General "Book Appointment" CTAs open a short questionnaire (patient type, reason, preferred date/time) before routing to WhatsApp — new patients arrive already qualified. Service-specific CTAs skip that and go straight to a pre-filled enquiry, since intent is already clear.

---

## Placeholder Tokens

Find-and-replace these across all files before handing to a client:

| Token | Replace With | Example |
|---|---|---|
| `[Clinic Name]` | Actual clinic name | `Bright Dental Clinic` |
| `[WHATSAPP_NUMBER]` | Full number, country code, no `+` or spaces | `60123456789` |
| `[City]` | City or area name | `Petaling Jaya` |
| `[State]` | State | `Selangor` |
| `[Postcode]` | Postcode | `47500` |
| `[Address]` | Full street address | `No. 12, Jalan SS2/24` |
| `[Phone]` | Local phone number | `03-7876 5432` |
| `[EMAIL]` | Clinic email | `hello@brightdental.com` |
| `[Doctor Name]` | Lead dentist's name | `Dr. Aisha Rahman` |
| `[Year]` | Year clinic was founded | `2012` |
| `[X]` (in about.html) | Years of experience | `12` |
| `[University Name]` | Dentist's university | `University of Malaya` |
| `[University]` | Short degree e.g. `BDS UM` | `BDS UM` |
| `[Nearest LRT/MRT Station]` | Nearest transit stop | `Asia Jaya LRT` |
| `[Price]` (services.html, ×6) | Real starting price per treatment | `120` |

---

## "Book Your Visit" Questionnaire CTA (`assets/js/booking-flow.js`)

There are two distinct CTA behaviours on this site, by design:

**1. General booking CTAs** (nav, hero, banners, floating button, the doctor's
"Book a Consultation") open a short modal instead of linking straight to
WhatsApp — Patient Type (New/Returning), Reason for Visit, Preferred Date,
Preferred Time, Name, Phone. On submit it compiles to exactly:

```
Hi, my name is [Name]. I am a [New/Returning] patient looking to book a
[Reason for Visit] on [Date] at [Preferred Time]. Is this slot available?
```

The point: a new patient arrives in WhatsApp having already answered the
questions a receptionist would normally ask first, instead of a blank "hi."

**2. Dedicated service-page CTAs** (the 6 buttons in `services.html`, one
per treatment) deliberately skip the modal — someone reading a specific
service's detail page already knows what they want, so the button is a
plain, low-friction link that pre-fills:

```
Hello, I am interested to know more about [Service]
```

Don't merge these two patterns — the whole point of the split is that a
generic "Book Appointment" click needs qualifying questions, while a
service-specific "tell me more" click doesn't.

**No backend on a static template** — "storing" the modal's answers means
logging to `localStorage['ndc_bookings']` as a lightweight client-side
record, then merging into the outbound WhatsApp message, which becomes the
real system of record once the chat starts.

There is deliberately no separate contact/lead form anywhere on the site
(the old form on the former "Contact" page was removed) — one entry
point, straight to WhatsApp, keeps the funnel to a single path instead of
two competing ones.

The floating green button (bottom-right) appears on all 5 pages and opens
the general booking modal.

---

## "What to Expect" Process Section (index.html)

A 5-step timeline — Message Us → We Confirm Your Slot → Check-In &
Consultation → Your Treatment → Aftercare & Follow-Up — placed right after
"Why Choose Us" on the home page. This exists specifically for a first-time
patient's biggest hesitation: not knowing what a visit actually involves.

The `.process-note` beneath it states plainly that treatment length varies
by procedure (~30 min for a check-up, ~1 hour for most single treatments,
1–2 hours or multiple sessions for implants/root canals/orthodontic
fittings) and explicitly defers the real timeline to a consultation with
the dentist — the site never promises a specific duration it can't back up.

---

## Pricing Transparency (services.html)

Each of the 6 service sections now shows a `.price-tag` badge ("Starting
from RM `[Price]`") directly under the heading, before the reader even
gets to the CTA. This is deliberate — an unstated price is the most common
objection in dental outreach, and showing a starting figure (even a low
anchor one) defuses it before it's asked. Fill in real per-treatment
prices before handing this to a client; a wrong or guessed number here is
worse than no template at all.

---

## Google Maps Embed (location.html)

Replace the map placeholder div with a real Google Maps iframe:

```html
<iframe
  src="https://maps.google.com/maps?q=[ADDRESS]&output=embed"
  width="100%" height="400"
  style="border:0; border-radius: 16px;"
  allowfullscreen loading="lazy">
</iframe>
```

---

## Replacing the Demo Photography

Every image is now a real, verified Unsplash photo (free license) hotlinked
from `images.unsplash.com` — a modern clinic interior, a dentist actively
treating a patient, a teeth-whitening close-up, braces, a dental implant
model, a panoramic x-ray, and a dentist portrait — chosen to match each
section's subject instead of gray placeholder boxes. These are **demo
photography, not the client's real clinic** — swap every `src` for the
clinic's own photos before launch (their actual space, their actual
dentist) since real photos build far more trust than any stock image:

```html
<!-- Demo (current) -->
<img src="https://images.unsplash.com/photo-1677026010083-78ec7f1b84ed?auto=format&fit=crop&q=80&w=640&h=480" alt="..." />

<!-- After -->
<img src="assets/images/whitening.jpg" alt="Teeth whitening at [Clinic Name]" />
```

The doctor portrait (`about.html`) is the highest-value photo to swap first
— a real photo of the actual dentist matters more here than anywhere else
on the site.

---

## File Structure

```
dental-clinic/
├── index.html          Home page — hero + "What to Expect" process section
├── services.html       Services listing — pricing badges + direct enquiry CTAs
├── about.html          About & doctor profile
├── testimonials.html   Patient reviews
├── location.html        Address, hours, parking, map & directions (no lead form — WhatsApp only)
├── assets/
│   ├── css/style.css         All styles (CSS custom properties)
│   ├── js/main.js            Nav, scroll reveal, counter animation
│   └── js/booking-flow.js    "Book Your Visit" questionnaire CTA — see below
└── README.md           This file
```

---

## Colour Tokens (CSS variables in style.css)

```css
--bg-light:  #D6F3F4   /* section tints, card backgrounds */
--accent:    #74B3CE   /* hovers, borders, badges */
--primary:   #004346   /* CTAs, headings, nav */
--mid:       #508991   /* secondary text, icons */
--dark:      #172A3A   /* body text, footer */
--white:     #FFFFFF   /* base backgrounds */
--wa-green:  #25D366   /* WhatsApp brand colour */
```

To change the palette, edit these 6 variables in `:root` and the whole site updates.
