# Aghimuan Creatives

Portfolio website for Shawn James N. Camara — a multimedia creative working across photography, videography, film production, graphic art, editing, and creative direction.

The site presents a visual archive of portrait, nightlife, event, fashion, brand, and narrative-film work through a dark editorial interface with motion-led interactions.

## Highlights

- A studio homepage, complete project archive, and three editorial case-study routes
- Responsive layouts designed for desktop, tablet, and touch devices
- GSAP ScrollTrigger chapters, masked type and image reveals, and directional hover states
- Lenis smooth scrolling on fine-pointer devices with native scrolling on touch devices
- A restrained frame-register graphic language derived from the Aghimuan mark
- A complete project inquiry form that prepares a structured email draft
- Transparent, optimized WebP hero and logo assets
- Reduced-motion support and touch-device fallbacks
- Tailwind CSS v4 utility-first styling with a focused global interaction layer

## Tech stack

- React
- TypeScript 7
- Vite
- React Router
- Tailwind CSS v4
- GSAP + ScrollTrigger
- Lenis
- Lucide React

## Local development

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Open the local URL shown by Vite, usually `http://localhost:5173`.

## Production build

```bash
npm run build
```

The optimized output is generated in `dist/`.

## Asset provenance

The repository uses local portfolio photographs, video reels, portraits, the Aghimuan mark, and Shawn's CV supplied with the project. No stock or generated testimonial imagery is presented as client proof. Before public release, the site owner should confirm publication rights and subject/client consent for every event, venue, brand, and portrait asset.

## Project structure

```text
src/
├── App.tsx                     # Routes and page composition
├── components/MediaViewers.tsx # Accessible image and video overlays
├── config/design.ts            # Shared layout and visual tokens
├── data/caseStudies.ts         # Truthful long-form project narratives
├── data/portfolio.ts           # Typed portfolio content and asset references
├── hooks/useCinematicMotion.ts # GSAP, ScrollTrigger, Lenis, and pointer motion
├── hooks/useModalLayer.ts      # Focus, scroll-lock, and inert-layer behavior
├── hooks/useRouteScroll.ts     # Route/hash scroll restoration
└── styles.css                  # Tailwind entry plus browser-level motion rules
public/assets/              # Local photography, logo, and CV assets
```

## Contact

Shawn James N. Camara

- Email: camarashawnjames@gmail.com
- Email: aghimuanfilms@gmail.com
- Location: Quezon City, Philippines
