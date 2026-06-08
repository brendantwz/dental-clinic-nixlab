# Dental Clinic Website Template — Nixlab Sprint Tier

> **Niche:** Dental Clinic
> **Template type:** Sprint tier outreach showcase
> **Built by:** Nixlab

A production-ready 5-page HTML/CSS/JS website template built specifically for the **dental clinic niche**. Designed as a sales showcase for outreach to dental clinics that don't have a website. Zero dependencies — open `index.html` directly in any browser, or deploy to any static host.

**Pages:** Home · Services · About · Testimonials · Contact
**Conversion focus:** All primary CTAs route to WhatsApp for instant booking.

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

---

## WhatsApp Button Logic

Every CTA routes to:
```
https://wa.me/[WHATSAPP_NUMBER]?text=Hi%2C%20I'd%20like%20to%20book%20an%20appointment%20at%20[Clinic%20Name]
```

Service-specific buttons use contextual pre-filled messages (e.g., "I'd like to enquire about Teeth Whitening").

The floating green button (bottom-right) appears on all 5 pages with a pulse animation.

---

## Google Maps Embed (contact.html)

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

## Replacing Placeholder Images

Images use `https://placehold.co` for visual structure.
Replace `src` attributes with real photos:

```html
<!-- Before -->
<img src="https://placehold.co/480x600/D6F3F4/004346?text=Clinic+Photo" alt="..." />

<!-- After -->
<img src="assets/images/hero-photo.jpg" alt="[Clinic Name] reception" />
```

---

## File Structure

```
dental-clinic/
├── index.html          Home page
├── services.html       Services listing (quick-nav + alternating detail sections)
├── about.html          About & doctor profile
├── testimonials.html   Patient reviews
├── contact.html        Contact, map & booking form
├── assets/
│   ├── css/style.css   All styles (CSS custom properties)
│   └── js/main.js      Nav, scroll reveal, counter animation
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
