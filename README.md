# Azubi Africa – employer site

Static site, no build step. Open `index.html` or upload the folder to any static host (Netlify, Vercel, GitHub Pages, cPanel).

Pages: `index.html` (hub), `hire-digital.html`, `hire-tech.html`, `404.html`.

## Before you go live – edit `assets/js/config.js`
- `whatsappNumber`: e.g. "233201234567" (digits only). Empty = WhatsApp opens with the message ready and the user picks the contact.
- `formEndpoint`: a JSON POST endpoint (Formspree, Make/Zapier webhook, own API). Empty = after validation the employer chooses "Send on WhatsApp" / "Send by email" / "Copy details".
- `testimonial`, `teamNotes`, `statsNote`: shown only when filled in.

## Updating candidates
Edit `assets/js/data-digital.js` and `assets/js/data-tech.js` (names, roles, skills, tab counts).
