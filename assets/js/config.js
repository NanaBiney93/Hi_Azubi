/* Azubi Africa employer site: settings you can edit without touching the code.
   ------------------------------------------------------------------------- */
window.AZUBI_CONFIG = {
  // WhatsApp number in international format, digits only (e.g. "233201234567").
  // Leave empty and the WhatsApp buttons open WhatsApp with the message ready
  // and let the employer pick the contact.
  whatsappNumber: "",

  // Where requests and the footer contact link go.
  email: "partnerships@azubiafrica.org",

  // Optional: a form endpoint that accepts JSON via POST (Formspree, Getform,
  // a Zapier/Make webhook, your own API...). When set, "Send me the CVs"
  // submits directly. When empty, the employer chooses WhatsApp or email.
  formEndpoint: "https://script.google.com/macros/s/AKfycbzRXTymvPCAdL0hGtrA5fls6hKC-z0c3selgLHxwUdbxphvosML-RKkdzHRJkgR6Rtx2w/exec",

  // Optional employer testimonial. Shown on the pages only when "quote" is filled in.
  testimonial: { quote: "", name: "", title: "", company: "" },

  // Optional one-line descriptions for each partnerships team member (shown when filled in).
  teamNotes: { Bernice: "", Cyril: "", Linda: "", Edwin: "" },

  // Survey footnote shown under the results strip.
  statsNote: "Employer feedback and placement tracking by Azubi Africa. Retention measured 6 months after start."
};
