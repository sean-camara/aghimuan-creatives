export interface CaseStudyImage {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface CaseStudyChapter extends CaseStudyImage {
  label: string;
  title: string;
  body: string;
}

export interface CaseStudy {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  year: string;
  index: string;
  summary: string;
  hero: CaseStudyImage;
  roles: string[];
  facts: Array<readonly [string, string]>;
  chapters: CaseStudyChapter[];
  gallery: CaseStudyImage[];
  accent: string;
  nextSlug: string;
}

export const caseStudies: CaseStudy[] = [
  {
    slug: "after-hours",
    title: "After Hours",
    shortTitle: "Nightlife",
    category: "Nightlife / Event coverage",
    year: "2019—Present",
    index: "01",
    summary:
      "An ongoing body of nightlife photography and short-form event coverage built around available light, crowd energy, and live performance.",
    hero: {
      src: "/assets/nightlife-dj.webp",
      width: 1400,
      height: 1050,
      alt: "DJ performing under blue and violet nightclub lights",
    },
    roles: ["Photography", "Event reels", "Promotional video", "Editing"],
    facts: [
      ["Context", "Live venues and events"],
      ["Selected work", "Alibi Music Lounge / Corte Ibiza"],
      ["Output", "Photography / reels / event visuals"],
    ],
    chapters: [
      {
        label: "01 / Atmosphere",
        title: "Read the room",
        body: "The work begins with the atmosphere already present: practical light, haze, movement, and the relationship between the performer and the crowd. The camera stays responsive instead of forcing the venue into a studio treatment.",
        src: "/assets/project-nocturne-study.webp",
        width: 1254,
        height: 1254,
        alt: "Live performer under colorful stage lighting",
      },
      {
        label: "02 / Performance",
        title: "Follow the energy",
        body: "Wide crowd frames establish scale while tighter portraits preserve expressions, gestures, and moments around the stage. The sequence is built to feel active without losing visual clarity.",
        src: "/assets/live-atmosphere.webp",
        width: 1400,
        height: 933,
        alt: "Crowd gathered on a nightclub dance floor",
      },
      {
        label: "03 / Delivery",
        title: "Edit for momentum",
        body: "Photography, reels, promotional clips, and event visuals are shaped into a consistent set of deliverables for venues, models, brands, and social channels.",
        src: "/assets/club-confetti.jpg",
        width: 2048,
        height: 1365,
        alt: "Nightclub crowd celebrating beneath colorful confetti",
      },
    ],
    gallery: [
      {
        src: "/assets/project-after-hours.webp",
        width: 1400,
        height: 1400,
        alt: "Phone recording a colorful nightlife performance",
      },
      {
        src: "/assets/club-dj-dance.jpg",
        width: 1400,
        height: 933,
        alt: "DJ dancing behind decks beneath blue lasers",
      },
      {
        src: "/assets/club-host.jpg",
        width: 1400,
        height: 933,
        alt: "Host speaking into a microphone on a nightclub stage",
      },
      {
        src: "/assets/club-friends.webp",
        width: 1400,
        height: 933,
        alt: "Friends sharing drinks at a neon-lit bar",
      },
    ],
    accent: "#c4576b",
    nextSlug: "pasanin",
  },
  {
    slug: "pasanin",
    title: "Pasanin",
    shortTitle: "Narrative film",
    category: "Short film / Capstone production",
    year: "2026",
    index: "02",
    summary:
      "A capstone short film about the challenges faced by family breadwinners, developed from concept and planning through production and editing.",
    hero: {
      src: "/assets/pasanin-poster.webp",
      width: 1400,
      height: 1050,
      alt: "Red-toned PASANIN short film poster featuring the cast",
    },
    roles: ["Concept", "Planning", "Production", "Editing"],
    facts: [
      ["Format", "Narrative short film"],
      ["Focus", "Family breadwinners"],
      ["Scope", "Concept through post-production"],
    ],
    chapters: [
      {
        label: "01 / Premise",
        title: "Start with the weight",
        body: "The film was conceived around the pressure carried by family breadwinners. That central idea guided the visual tone, the performance direction, and the way the production framed responsibility and sacrifice.",
        src: "/assets/pasanin-cast.webp",
        width: 1400,
        height: 1050,
        alt: "PASANIN cast portrait against a red studio background",
      },
      {
        label: "02 / Production",
        title: "Move from plan to set",
        body: "The project moved through concept development, practical planning, and production as one connected process. Each stage served the same narrative rather than operating as a separate visual exercise.",
        src: "/assets/film-production.webp",
        width: 1400,
        height: 1050,
        alt: "Film production team working around a camera setup",
      },
      {
        label: "03 / Completion",
        title: "Shape the final film",
        body: "Editing brought the performances and photographed material into the completed capstone film, preserving the direct and grounded tone established during development.",
        src: "/assets/pasanin-screening.webp",
        width: 1400,
        height: 1050,
        alt: "PASANIN team seated beneath the film title at a screening",
      },
    ],
    gallery: [
      {
        src: "/assets/pasanin-screening.webp",
        width: 1400,
        height: 1050,
        alt: "PASANIN screening and production team",
      },
      {
        src: "/assets/pasanin-cast.webp",
        width: 1400,
        height: 1050,
        alt: "PASANIN cast promotional portrait",
      },
      {
        src: "/assets/film-production.webp",
        width: 1400,
        height: 1050,
        alt: "Behind-the-scenes film production setup",
      },
    ],
    accent: "#d05255",
    nextSlug: "motion-studies",
  },
  {
    slug: "motion-studies",
    title: "Motion Studies",
    shortTitle: "Automotive",
    category: "Automotive photography",
    year: "2025—2026",
    index: "03",
    summary:
      "A photographic study of modified cars across rolling roads, wet city streets, parking structures, static lineups, and mechanical details.",
    hero: {
      src: "/assets/car-red-civic-motion-optimized.webp",
      width: 1400,
      height: 1051,
      alt: "Red Honda Civic driving along a wet roadway",
    },
    roles: ["Photography", "Visual direction", "Location coverage", "Editing"],
    facts: [
      ["Subjects", "Honda / Subaru"],
      ["Approach", "Rolling / static / detail"],
      ["Output", "Automotive photo series"],
    ],
    chapters: [
      {
        label: "01 / Movement",
        title: "Keep the road alive",
        body: "Rolling frames use the road, weather, and background movement to communicate speed while keeping the vehicle readable as the subject.",
        src: "/assets/project-quiet-geometry.webp",
        width: 1254,
        height: 1254,
        alt: "Gray sedan photographed in motion on a tree-lined road",
      },
      {
        label: "02 / Form",
        title: "Let the location frame it",
        body: "Static portraits place each car against city skylines, garages, and wet streets. The environment provides scale and atmosphere without competing with the body lines.",
        src: "/assets/car-blue-impreza-optimized.webp",
        width: 1400,
        height: 1051,
        alt: "Blue Subaru Impreza parked against a city skyline",
      },
      {
        label: "03 / Detail",
        title: "Finish with the machine",
        body: "Close views of wheels, engines, paint, and modifications complete the sequence and give the broader photographs a more tactile context.",
        src: "/assets/car-vtec-engine-optimized.webp",
        width: 1400,
        height: 1051,
        alt: "Close-up photograph of a Honda VTEC engine",
      },
    ],
    gallery: [
      {
        src: "/assets/car-rainy-lineup-optimized.webp",
        width: 1400,
        height: 1051,
        alt: "White cars lined up on a rain-soaked city street",
      },
      {
        src: "/assets/car-color-lineup-optimized.webp",
        width: 1051,
        height: 1400,
        alt: "Colorful Honda hatchbacks arranged in a city lineup",
      },
      {
        src: "/assets/car-yellow-civic-optimized.webp",
        width: 1400,
        height: 1051,
        alt: "Yellow modified Honda Civic in a parking garage",
      },
      {
        src: "/assets/car-blue-fit-optimized.webp",
        width: 1400,
        height: 1051,
        alt: "Blue Honda Fit parked in the rain",
      },
    ],
    accent: "#74a386",
    nextSlug: "after-hours",
  },
];

export const findCaseStudy = (slug: string | undefined) =>
  caseStudies.find((study) => study.slug === slug);
