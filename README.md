# Axiovel — Company Website

Static multi-page site for [Axiovel, S.L.](https://axiovel.com) — no build step, no dependencies.

## Structure

```
index.html              Home — swarm hero (V → ring → "AXIOVEL" → wave, pointer-reactive)
system.html             The system — interactive UWB positioning playground hero
products.html           Products — animated PCB hero (traces + signal pulses)
company.html            Company — rotating 3D drone-dome hero
contact.html            Contact — pulse-ring mark, contact paths

assets/css/style.css    All styling (V2 "Light Stage": light base #F6F8FA, white header,
                        dark rounded .stage hero panels hosting the canvas animations;
                        brand: slate #244C5A, orange #FF4814)
assets/js/common.js     Shared: nav, mobile menu, reveal-on-scroll, canvas helper
assets/js/home.js       Swarm formations (canvas)
assets/js/system.js     UWB playground (canvas) — cursor becomes the tracked target
assets/js/products.js   PCB traces (canvas)
assets/js/company.js    Drone dome (canvas)
assets/img/             Logo + mark + favicon, transparent, derived from brand PNGs
```

All animations are vanilla canvas, respect `prefers-reduced-motion` (static frame
instead), and dim themselves on narrow screens where they sit behind text.

## Preview locally

```bash
cd /home/singu-dev/dev/web
python3 -m http.server 8080
# open http://localhost:8080
```

## Deploy

Any static host works (Cloudflare Pages, Netlify, GitHub Pages, S3): point it at this
directory, no build command needed.

## Before going live — TODO

- [ ] **Email**: the site uses `contact@axiovel.com` everywhere. Create that
      alias/inbox (or search-replace with the address you want).
- [ ] **Domain**: point `axiovel.com` at the host.
- [ ] **Contact form**: links are `mailto:` for now (honest for a static site). If you
      want a real form, wire up Formspree/Basin or a tiny serverless endpoint.
- [ ] **Legal pages**: as an EU (Spanish) company you'll want an *Aviso legal* /
      imprint and a privacy note before collecting any form data. The current site
      sets no cookies and loads no third-party resources, which keeps this minimal.
- [ ] **Photos/video**: when prototype-2 drones are show-ready, add real show footage —
      nothing sells a light show like one.
- [ ] **Product claims**: the home stats band shows headline figures, each marked
      with `<!-- TODO(marc): confirm figure -->` in `index.html` — confirm every
      number before launch.
- [ ] **Media placeholders**: home ("See it fly"), products (per-row photos) and
      company ("How we build") reserve layout with `.media-frame` placeholders —
      swap in real photos/video when available.

## Notes on the assets

`assets/img/logo.png` and `logo-mark.png` were generated from
`~/dev/enterprise/website/media/logos/Logo.png`: white background removed by edge
flood-fill **plus** removal of the enclosed white counters inside the A and O
(classified by surrounding hue, so the white "V" inside the slate square is kept).
Regenerate from the original if the brand assets change.
