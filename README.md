# Credstacks

Marketing site for Credstacks — an AI-powered business software suite covering CRM, ERP,
HRMS, and E-commerce.

Static HTML/CSS/JS with no build step. Deployed on Vercel (`vercel.json`, `cleanUrls: true`).

## Local preview

```bash
npm start        # serves the site at http://localhost:3000
```

## Structure

```
index.html          Homepage
crm.html            CRM product page
erp.html            ERP product page
hrms.html           HRMS product page
ecommerce.html      E-commerce product page
about.html          About
contact.html        Contact + message form
book-demo.html      14-day free trial signup
privacy.html        Privacy Policy
terms.html          Terms of Service

css/credstacks.css  Design tokens, components, responsive rules
js/site.js          Header nav, products dropdown, FAQ accordions, form handling
assets/             Logo and social images
```

## Design system

| Token | Value | Use |
| --- | --- | --- |
| `--ink` | `#15302A` | Primary text, dark bands, primary buttons |
| `--gold` | `#C08A34` | Accent, eyebrows, hover states, CTA band |
| `--paper` | `#F5F5F2` | Page background |
| `--muted` | `#5c5a52` | Body copy |

Type: **Space Grotesk** for display headings, **IBM Plex Sans** for body.

The header and footer are duplicated across pages (no templating layer). When changing
navigation or footer links, update every page.

## Forms

`contact.html` and `book-demo.html` validate client-side and show an inline confirmation.
They are not wired to a backend yet — connect the `form[data-form]` submit handler in
`js/site.js` to a real endpoint before relying on lead capture.
