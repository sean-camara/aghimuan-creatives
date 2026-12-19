import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Download,
  Menu,
  Play,
  X,
} from "lucide-react";
import { ImageViewer, VideoViewer } from "./components/MediaViewers";
import { layout } from "./config/design";
import {
  caseStudies,
  findCaseStudy,
  type CaseStudy,
} from "./data/caseStudies";
import {
  assets,
  projects,
  services,
  socials,
  software,
  visualArchive,
  type Project,
} from "./data/portfolio";
import {
  hasLayerSearchParams,
  parseOverlay,
  removeLayerSearchParams,
  toSearchString,
  useNavigationLayers,
} from "./hooks/useNavigationLayers";
import { useModalLayer } from "./hooks/useModalLayer";
import { useRouteScroll } from "./hooks/useRouteScroll";
import { useCinematicMotion } from "./hooks/useCinematicMotion";

const { heroPortrait, aboutPortrait, logo, cv } = assets;
const { wrap, eyebrow, button } = layout;
const archiveFilters: ReadonlyArray<{
  label: string;
  slug: string;
  matches: (project: Project) => boolean;
}> = [
  { label: "All Works", slug: "all", matches: () => true },
  {
    label: "Event",
    slug: "event",
    matches: (project) => project.category === "Events",
  },
  {
    label: "Portrait",
    slug: "portrait",
    matches: (project) =>
      project.category === "Portraits" || project.category === "Fashion",
  },
  {
    label: "Club",
    slug: "club",
    matches: (project) => project.category === "Club",
  },
  {
    label: "Car",
    slug: "car",
    matches: (project) => project.category === "Automotive",
  },
  {
    label: "Airbnb",
    slug: "airbnb",
    matches: (project) => project.category === "Airbnb",
  },
  {
    label: "Videos",
    slug: "videos",
    matches: (project) => project.type === "video",
  },
];

const archivePageSize = 8;

// Lead with the strongest, most varied frames; deterministically mix the rest so
// All Works feels editorial rather than grouped by category on every visit.
const allWorksHighlights = [
  "nocturne",
  "portrait-direction",
  "confetti-night",
  "garden-wedding",
  "blue-impreza",
  "airbnb-city-view",
  "fashion-form",
  "nightlife-energy",
  "poolside-portrait",
  "red-civic-motion",
  "editorial-story",
  "friends-at-the-bar",
] as const;

const stableProjectHash = (id: string) =>
  [...id].reduce(
    (hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0,
    2166136261,
  );

const curateAllWorks = (items: Project[]) => {
  const priority = new Map<string, number>(
    allWorksHighlights.map((id, index) => [id, index]),
  );
  return [...items].sort((a, b) => {
    const aPriority = priority.get(a.id);
    const bPriority = priority.get(b.id);
    if (aPriority !== undefined || bPriority !== undefined)
      return (
        (aPriority ?? Number.MAX_SAFE_INTEGER) -
        (bPriority ?? Number.MAX_SAFE_INTEGER)
      );
    return stableProjectHash(a.id) - stableProjectHash(b.id);
  });
};

const selectProjects = (ids: readonly string[]) =>
  ids
    .map((id) => projects.find((project) => project.id === id))
    .filter((project): project is Project => Boolean(project));

const featuredStoryRoutes: Readonly<Record<string, string>> = {
  nocturne: "after-hours",
  geometry: "motion-studies",
  "pasanin-film": "pasanin",
};

function NavigationStateGuard() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const isProjectsRoute =
      location.pathname === "/portfolio" ||
      location.pathname.startsWith("/projects");
    const hasLayer = hasLayerSearchParams(location.search);
    const overlay = parseOverlay(location.search);
    let changed = false;

    if (!isProjectsRoute) {
      if (params.has("filter")) {
        params.delete("filter");
        changed = true;
      }
      if (params.has("page")) {
        params.delete("page");
        changed = true;
      }
    }

    if (hasLayer) {
      const menu = params.get("menu");
      if (menu !== null && menu !== "open") {
        params.delete("menu");
        changed = true;
      }

      if (overlay && params.has("menu")) {
        params.delete("menu");
        changed = true;
      }

      if (!overlay && params.has("overlay")) {
        params.delete("overlay");
        params.delete("source");
        params.delete("id");
        changed = true;
      }

      if (!overlay && !params.has("overlay")) {
        if (params.has("source")) {
          params.delete("source");
          changed = true;
        }
        if (params.has("id")) {
          params.delete("id");
          changed = true;
        }
      }

      if (overlay) {
        const validOverlay =
          overlay.kind === "video"
            ? isProjectsRoute &&
              projects.some(
                (project) => project.id === overlay.id && project.type === "video",
              )
            : overlay.source === "projects"
              ? isProjectsRoute &&
                projects.some(
                  (project) => project.id === overlay.id && project.type !== "video",
                )
              : location.pathname === "/" &&
                overlay.source === "visual-archive" &&
                visualArchive.some((item) => item.id === overlay.id);

        if (!validOverlay) {
          params.delete("overlay");
          params.delete("source");
          params.delete("id");
          changed = true;
        }
      }
    }

    if (!changed) return;

    navigate(
      {
        pathname: location.pathname,
        search: toSearchString(params),
        hash: location.hash,
      },
      { replace: true, preventScrollReset: true },
    );
  }, [location.hash, location.pathname, location.search, navigate]);

  return null;
}

function RouteMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    const study = pathname.startsWith("/projects/")
      ? findCaseStudy(pathname.split("/").filter(Boolean).at(-1))
      : undefined;
    const isProjectsPage =
      pathname === "/portfolio" || pathname.startsWith("/projects");
    const title = study
      ? `${study.title} — Aghimuan Creatives`
      : isProjectsPage
        ? "Project Archive — Aghimuan Creatives"
        : "Aghimuan Creatives — Photography and Video";
    const description = study
      ? study.summary
      : isProjectsPage
        ? "Browse photography and video projects by Shawn James N. Camara, including portraits, events, nightlife, automotive, property, and brand work."
        : "Photography, videography, editing, and creative direction by Shawn James N. Camara in Quezon City, Philippines.";

    document.title = title;
    document
      .querySelector<HTMLMetaElement>('meta[name="description"]')
      ?.setAttribute("content", description);
    document
      .querySelector<HTMLMetaElement>('meta[property="og:title"]')
      ?.setAttribute("content", title);
    document
      .querySelector<HTMLMetaElement>('meta[property="og:description"]')
      ?.setAttribute("content", description);
    document
      .querySelector<HTMLMetaElement>('meta[name="twitter:title"]')
      ?.setAttribute("content", title);
    document
      .querySelector<HTMLMetaElement>('meta[name="twitter:description"]')
      ?.setAttribute("content", description);
  }, [pathname]);

  return null;
}

export default function App() {
  useRouteScroll();
  useCinematicMotion();
  return (
    <>
      <NavigationStateGuard />
      <RouteMetadata />
      <PageProgress />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:studySlug" element={<CaseStudyPage />} />
        <Route path="/portfolio" element={<Projects />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </>
  );
}

function PageProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame: number | null = null;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${progress})`;
      frame = null;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div aria-hidden="true">
      <div
        ref={bar}
        className="fixed inset-x-0 top-0 z-[100] h-[2px] origin-left scale-x-0 bg-[var(--accent)]"
      />
    </div>
  );
}

function MotionWords({ text }: { text: string }) {
  return (
    <>
      {text.split(/\s+/).map((word, index) => (
        <span key={`${word}-${index}`} aria-hidden="true" className="motion-word-mask">
          <span data-motion-word className="motion-word">
            {word}
          </span>
        </span>
      ))}
    </>
  );
}

function ImageShutter() {
  return <span aria-hidden="true" data-image-shutter className="image-shutter" />;
}

function Header({ projectsPage = false }: { projectsPage?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [desktopNav, setDesktopNav] = useState(() =>
    matchMedia("(min-width: 768px)").matches,
  );
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const { menuOpen, openMenu, closeLayer } = useNavigationLayers();
  const mobileMenuOpen = menuOpen && !desktopNav;
  const headerLayerRef = useModalLayer<HTMLElement>({
    active: mobileMenuOpen,
    onClose: closeLayer,
    initialFocusRef: menuButtonRef,
  });
  const returnMenuFocus = () => {
    if (mobileMenuOpen) menuButtonRef.current?.focus({ preventScroll: true });
  };
  const isProjectsRoute =
    projectsPage || pathname === "/portfolio" || pathname.startsWith("/projects");
  const navigationLinks = [
    { label: "Home", to: "/", active: pathname === "/" },
    { label: "Work", to: "/projects", active: isProjectsRoute },
    { label: "About", to: "/#about", active: false },
    { label: "Services", to: "/#services", active: false },
  ] as const;

  useEffect(() => {
    const mediaQuery = matchMedia("(min-width: 768px)");
    const updateDesktopNav = () => setDesktopNav(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateDesktopNav);
    return () => mediaQuery.removeEventListener("change", updateDesktopNav);
  }, []);

  useEffect(() => {
    setScrolled(window.scrollY > 12);
    const handleScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      ref={headerLayerRef}
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-500 motion-reduce:transition-none ${scrolled ? "border-b border-white/10 bg-[#121110]/92 backdrop-blur-md" : ""}`}
    >
      <div
        className={`${wrap} flex items-center justify-between transition-[height] duration-500 motion-reduce:transition-none ${scrolled ? "h-16 md:h-[72px]" : "h-20 md:h-24"}`}
      >
        <Link
          to={projectsPage ? "/" : "/#hero"}
          aria-label="Aghimuan Creatives home"
          onClick={returnMenuFocus}
          className="relative z-50 shrink-0"
        >
          <img
            src={logo}
            alt="Aghimuan Creatives"
            width="125"
            height="74"
            decoding="async"
            className={`object-contain transition-[width,height] duration-500 motion-reduce:transition-none ${scrolled ? "h-12 w-[92px] md:h-14 md:w-[104px]" : "h-16 w-[112px] md:h-[74px] md:w-[125px]"}`}
          />
        </Link>
        <nav
          id="primary-navigation"
          aria-label="Primary navigation"
          aria-modal={mobileMenuOpen ? "true" : undefined}
          inert={!desktopNav && !menuOpen}
          role={mobileMenuOpen ? "dialog" : undefined}
          className={`${menuOpen ? "translate-x-0 opacity-100" : "pointer-events-none translate-x-full opacity-0"} absolute left-0 top-0 z-40 flex h-dvh w-screen flex-col justify-between overflow-y-auto bg-[#121110] px-5 pb-8 pt-28 transition duration-500 md:pointer-events-auto md:static md:h-auto md:w-auto md:flex-row md:translate-x-0 md:items-center md:gap-4 lg:gap-7 md:overflow-visible md:bg-transparent md:p-0 md:opacity-100`}
        >
          <div className="border-t border-white/15 md:flex md:items-center md:gap-4 lg:gap-7 md:border-0">
            {navigationLinks.map((item, index) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={returnMenuFocus}
                aria-current={item.active ? "page" : undefined}
                className={`group flex min-h-16 items-center justify-between border-b border-white/15 font-sans text-[clamp(24px,8vw,42px)] font-medium tracking-[-.04em] transition-colors hover:text-white md:min-h-11 md:min-w-11 md:justify-center md:border-0 md:text-xs md:font-normal md:uppercase md:tracking-[.16em] ${item.active ? "text-white" : "text-[#aaa69d]"}`}
              >
                <span className="flex items-center gap-3">
                  <span className="text-xs tracking-[.12em] text-[#e495a5] md:hidden">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {item.label}
                </span>
                <ArrowUpRight
                  size={18}
                  className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 md:hidden"
                />
              </Link>
            ))}
          </div>
          <Link
            to={`${pathname}#inquiry`}
            state={{ focusInquiry: true }}
            onClick={returnMenuFocus}
            data-magnetic
            className={`${button} frame-button mt-10 justify-center bg-[var(--paper)] text-[var(--ink)] md:mt-0 md:border-transparent md:bg-transparent md:px-2 md:text-white md:hover:text-[var(--ink)]`}
          >
            Start a project <ArrowUpRight size={14} />
          </Link>
          <p className="mt-auto pt-10 text-xs uppercase leading-5 tracking-[.16em] text-[#aaa69d] md:hidden">
            Photography / Video / Creative Direction
            <br />
            Quezon City, Philippines
          </p>
        </nav>
        <button
          ref={menuButtonRef}
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={menuOpen ? closeLayer : openMenu}
          className="relative z-50 grid size-11 place-items-center border border-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:hidden"
        >
          {menuOpen ? <X size={20} /> : <Menu size={21} />}
        </button>
      </div>
    </header>
  );
}

function Home() {
  return (
    <main className="overflow-x-clip bg-[#151514] text-[#e9e6df]">
      <section
        id="hero"
        data-hero
        data-mouse-parallax
        className="relative min-h-[760px] overflow-hidden bg-[radial-gradient(circle_at_52%_48%,rgba(105,105,102,.24),transparent_35%)] md:min-h-[max(680px,100dvh)]"
      >
        <Header />
        <div className={`${wrap} relative min-h-[760px] md:min-h-[max(680px,100dvh)]`}>
          <div className="absolute left-0 top-[14%] z-[31] md:top-[23%]">
            <h1
              aria-label="Shawn Camara"
              className="font-display text-[clamp(58px,18vw,84px)] uppercase leading-[.88] tracking-[-.055em] md:text-[clamp(66px,9.4vw,140px)]"
            >
              <span aria-hidden="true" className="hero-line-mask block">
                <span data-hero-line className="block">Shawn</span>
              </span>
              <span aria-hidden="true" className="hero-line-mask block">
                <span data-hero-line className="block">Camara</span>
              </span>
            </h1>
            <p data-hero-copy className="mt-4 text-[17px] text-[#d1cdc5] md:mt-6 md:text-[clamp(16px,1.65vw,24px)]">
              Photographer &amp;{" "}
              <em className="font-display text-white">multimedia creative</em>
            </p>
            <span data-hero-copy className="mt-4 block w-16 border-t border-white/80 md:mt-7 md:w-16" />
            <Link
              to="/projects"
              data-hero-cta
              data-magnetic
              className={`${button} relative z-40 mt-7 bg-[#e9e6df] text-[#151514] hover:bg-transparent hover:text-white`}
            >
              View projects <ArrowRight size={16} />
            </Link>
          </div>
          <div data-hero-media className="absolute bottom-[4%] left-[5%] top-[39%] z-30 w-[96%] md:bottom-0 md:left-[32%] md:top-[16%] md:w-[43%] md:portrait:left-[14%] md:portrait:w-[60%]">
            <img
              data-mouse-depth="0.55"
              src={heroPortrait}
              alt="Shawn seated in a tailored jacket"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-contain object-bottom grayscale"
            />
          </div>
          <aside className="absolute bottom-[8%] right-0 z-40 hidden w-[48%] md:bottom-auto md:top-[42%] md:block md:w-[min(23vw,320px)]">
            <p data-hero-copy className="text-[15px] leading-relaxed text-[#e5e1da] md:text-[clamp(16px,1.45vw,22px)]">
              Photography and video for events, nightlife, portraits, brands,
              cars, and properties.
            </p>
            <span data-hero-copy className="my-5 block w-12 border-t border-white/30 md:my-9 md:w-20" />
            <p data-hero-copy className="hidden text-xs uppercase leading-[2.15] tracking-[.18em] text-[#c4c0b8] md:block">
              Based in Quezon City and available for freelance projects.
            </p>
          </aside>
          <Link
            to="#selected-work"
            data-hero-cta
            className="absolute bottom-[7%] left-0 z-30 hidden min-h-11 flex-col gap-4 text-xs uppercase tracking-[.18em] text-[#d0cbc2] transition-colors hover:text-white md:flex"
          >
            Selected work <ArrowDown size={20} />
          </Link>
        </div>
      </section>

      <SelectedStories />
      <VisualArchive />

      <section id="about" className="border-b border-white/15 bg-[#151412] py-20 md:py-28">
        <div
          data-reveal-group
          className={`${wrap} grid items-start gap-12 md:grid-cols-[.85fr_1fr] md:gap-20`}
        >
          <div data-image-reveal data-reveal-item className="group relative max-w-[540px] overflow-hidden border border-white/15 bg-[#0d0d0c]">
            <img
              width={1120}
              height={1400}
              src={aboutPortrait}
              alt="Shawn speaking on a telephone"
              loading="lazy"
              decoding="async"
              className="h-auto max-h-[80svh] w-full object-contain transition-[filter] group-hover:brightness-110"
            />
            <ImageShutter />
          </div>
          <div data-reveal-item>
            <span className={eyebrow}>About</span>
            <h2
              data-motion-text="words"
              aria-label="Shawn James N. Camara"
              className="mt-5 font-display text-[38px] leading-[.98] tracking-[-.045em] md:text-[clamp(50px,5.4vw,78px)]"
            >
              <MotionWords text="Shawn James N. Camara" />
            </h2>
            <p className="mt-7 max-w-xl text-base leading-8 text-[#c9c5bd]">
              I’m a photographer and filmmaker based in Quezon City. I’ve worked
              independently since 2019, shooting portraits, events and property
              interiors. My nightlife work includes Alibi Music Lounge and Corte Ibiza.
            </p>
            <p className="mt-4 max-w-xl text-base leading-8 text-[#c9c5bd]">
              I also work on creative direction, editing and graphic design.
              I studied Multimedia Arts at STI College Novaliches, where I made
              the short film <em>Pasanin</em> for my capstone project.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/projects"
                data-magnetic
                className={`${button} frame-button bg-[#e9e6df] text-[#151514] hover:bg-transparent hover:text-white`}
              >
                View projects <ArrowRight size={16} />
              </Link>
              <a href={cv} download className={button}>
                Download CV <Download size={15} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <Experience />

      <section
        id="services"
        className="border-b border-white/15 bg-[#11100f] py-20 md:py-24"
      >
        <div className={wrap}>
          <SectionTitle text="Services" />
          <div data-reveal-group className="mt-10 border-t border-white/15">
            {services.map(([, title, description]) => (
              <article
                key={title}
                data-reveal-item
                className="grid items-baseline gap-3 border-b border-white/15 py-7 md:grid-cols-2 md:gap-12 md:py-9"
              >
                <h3 className="font-display text-3xl tracking-[-.035em] md:text-4xl">{title}</h3>
                <p className="max-w-lg text-base leading-7 text-[#b7b0a8]">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <InquirySection />
      <Footer />
    </main>
  );
}

function SectionTitle({ text }: { text: string }) {
  return (
    <h2
      data-motion-text="words"
      aria-label={text}
      className="font-display text-[clamp(40px,5.6vw,80px)] leading-[1.04] tracking-[-.045em]"
    >
      <MotionWords text={text} />
    </h2>
  );
}

function SelectedStories() {
  return (
    <section
      id="selected-stories"
      data-story-root
      className="relative border-b border-white/15 bg-[#12100f] py-20 md:py-28"
    >
      <div className={wrap}>
        <SectionTitle text="Project stories" />

        <div className="relative grid md:grid-cols-[.25fr_.75fr] md:gap-16">
          <aside className="hidden md:block">
            <div className="sticky top-24 py-16">
              <div>
                <span className={eyebrow}>Now viewing</span>
                <div className="mt-5 flex items-end gap-4">
                  <span
                    data-story-current
                    className="font-display text-7xl leading-none text-[var(--accent)]"
                  >
                    01
                  </span>
                  <span className="pb-2 text-xs uppercase tracking-[.16em] text-[#aaa69d]">
                    / 03
                  </span>
                </div>
                <p
                  data-story-title
                  className="mt-6 max-w-xs font-sans text-2xl font-medium tracking-[-.04em]"
                >
                  Nightlife
                </p>
              </div>
            </div>
          </aside>

          <div>
            {caseStudies.map((study) => (
              <article
                key={study.slug}
                data-story-step
                data-story-index={study.index}
                data-story-title-value={study.shortTitle}
                data-story-accent={study.accent}
                className="py-8 md:py-14"
              >
                <Link
                  to={`/projects/${study.slug}`}
                  data-directional-card
                  className="group relative block w-full overflow-hidden focus-visible:outline-offset-[-4px]"
                >
                  <div
                    data-image-reveal
                    className="relative overflow-hidden"
                  >
                    <img
                      width={study.hero.width}
                      height={study.hero.height}
                      src={study.hero.src}
                      alt={study.hero.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-auto max-h-[80svh] w-full object-contain transition-[filter] group-hover:brightness-110"
                    />
                    <ImageShutter />
                    <span
                      data-directional-wash
                      aria-hidden="true"
                      className="directional-wash"
                      style={{ backgroundColor: study.accent }}
                    />
                    <div className="relative z-20 mt-5">
                      <p className="media-label text-xs uppercase tracking-[.17em]">
                        {study.category} <span className="whitespace-nowrap">/ {study.year}</span>
                      </p>
                      <div className="mt-3 flex items-end justify-between gap-6">
                        <h3 className="font-display text-[clamp(38px,6vw,86px)] leading-[.86] tracking-[-.055em]">
                          {study.title}
                        </h3>
                        <span className="grid size-12 shrink-0 place-items-center rounded-full border border-white/50 transition duration-500 group-hover:rotate-45 group-hover:bg-white group-hover:text-black">
                          <ArrowUpRight size={16} />
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="grid gap-5 pt-5 md:grid-cols-[1fr_auto] md:items-center">
                    <p className="max-w-2xl text-sm leading-7 text-[#b7b0a8]">
                      {study.summary}
                    </p>
                    <span className="text-xs uppercase tracking-[.16em] text-[#d29aa4]">
                      Read case study
                    </span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Experience() {
  const chapters: ExperienceChapterProps[] = [
    {
      number: "01",
      eyebrow: "Freelance work / 2019—Present",
      title: "Event and nightlife coverage.",
      copy: "Photography, reels, promotional videos, and event visuals for models, brands, Alibi Music Lounge, Corte Ibiza, and other clients.",
      image: "/assets/nightlife-dj.webp",
      alt: "DJ performing under blue and violet venue lighting",
      tags: ["Nightlife", "Events", "Reels", "Photography"],
    },
    {
      number: "02",
      eyebrow: "Short film / PASANIN",
      title: "Short film production.",
      copy: "A capstone short film about the challenges faced by family breadwinners, developed from concept and planning through production and editing.",
      image: "/assets/pasanin-screening.webp",
      alt: "PASANIN production team seated beneath the film title",
      tags: ["Narrative", "Direction", "Production", "Post"],
    },
    {
      number: "03",
      eyebrow: "Education / STI Novaliches",
      title: "Multimedia arts training.",
      copy: "Bachelor of Multimedia Arts, July 2026. Training included design, publishing, photography, film, interactive media, and 2D/3D animation.",
      image: "/assets/pasanin-poster.webp",
      alt: "Red-toned PASANIN film poster featuring the cast",
      tags: software,
    },
  ];
  return (
    <section id="experience" className="experience-story bg-[#0e0e0e]">
      <div className={`${wrap} py-14 md:py-20`}>
        <SectionTitle text="Experience and education" />
      </div>
      {chapters.map((chapter) => (
        <ExperienceChapter key={chapter.number} {...chapter} />
      ))}
    </section>
  );
}

interface ExperienceChapterProps {
  number: string;
  eyebrow: string;
  title: string;
  copy: string;
  image: string;
  alt: string;
  tags: string[];
}

function ExperienceChapter({
  number,
  eyebrow: label,
  title,
  copy,
  image,
  alt,
  tags,
}: ExperienceChapterProps) {
  return (
    <article className="border-t border-white/15 bg-[#111]">
      <div className={`${wrap} grid items-center gap-8 py-12 md:grid-cols-2 md:gap-14 md:py-20`}>
        <img
          width={1400}
          height={1050}
          src={image}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="max-h-[75svh] w-full object-contain"
        />
        <div data-reveal-group className="grid gap-8">
          <div className="flex items-center justify-between">
            <span className="media-label text-xs uppercase tracking-[.22em]">
              {label}
            </span>
            <span className="font-display text-4xl italic text-white/60">
              {number}
            </span>
          </div>
          <div className="max-w-4xl">
            <h3
              data-motion-text="words"
              aria-label={String(title)}
              className="max-w-4xl font-display text-[clamp(36px,4.4vw,72px)] leading-[.9] tracking-[-.05em]"
            >
              <MotionWords text={String(title)} />
            </h3>
            <p data-reveal-item className="mt-7 max-w-xl text-sm leading-7 text-white/80 md:text-base">
              {copy}
            </p>
            <div data-reveal-item className="mt-7 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="border border-white/30 bg-black/65 px-3 py-2 text-xs uppercase tracking-[.13em] backdrop-blur-md"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function VisualArchive() {
  const { overlay, openOverlay, stepImageOverlay, closeLayer } =
    useNavigationLayers();
  const activeImageIndex =
    overlay?.kind === "image" && overlay.source === "visual-archive"
      ? visualArchive.findIndex((item) => item.id === overlay.id)
      : -1;
  const activeArchiveItem =
    activeImageIndex >= 0 ? visualArchive[activeImageIndex] : undefined;
  return (
    <section id="selected-work" className="overflow-hidden border-b border-white/15 bg-[#0f0f0e] py-20 md:py-28">
      <div className={wrap}>
        <SectionTitle text="Selected photographs" />
      </div>

      <div className={`${wrap} mt-10 grid gap-6 md:gap-8`}>
        {[visualArchive.slice(0, 3), visualArchive.slice(3, 6)].map((row) => (
          <div key={row[0]?.id} className="grid gap-6 md:flex md:gap-3">
            {row.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  openOverlay({
                    kind: "image",
                    source: "visual-archive",
                    id: item.id,
                  })
                }
                className="group flex min-w-0 cursor-zoom-in flex-col text-left md:basis-0"
                style={{ flexGrow: item.width / item.height }}
                aria-label={`View ${item.label}`}
              >
                <img
                  src={item.src}
                  alt={item.label}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  decoding="async"
                  className="h-auto max-h-[80svh] w-full object-contain transition-[filter] group-hover:brightness-110"
                />
                <span className="mt-3 flex w-full items-baseline justify-between gap-2 text-xs uppercase tracking-[.09em] text-[#c9c5bd] group-hover:text-white">
                  <span>{item.label}</span>
                  <span className="md:max-lg:hidden">{item.number}</span>
                </span>
              </button>
            ))}
          </div>
        ))}
      </div>

      <div
        className={`${wrap} mt-14 flex flex-col items-start gap-7 border-t border-white/15 pt-7 md:gap-8`}
      >
        <Link
          to="/projects"
          data-magnetic
          className={`${button} group self-start`}
        >
          View all projects
          <ArrowUpRight
            size={15}
            className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
          />
        </Link>
      </div>
      {activeArchiveItem && (
        <ImageViewer
          src={activeArchiveItem.src}
          alt={activeArchiveItem.label}
          label={activeArchiveItem.label}
          counter={activeArchiveItem.number}
          total={visualArchive.length}
          onClose={closeLayer}
          onPrevious={() => stepImageOverlay("visual-archive", visualArchive, -1)}
          onNext={() => stepImageOverlay("visual-archive", visualArchive, 1)}
        />
      )}
    </section>
  );
}

function Projects() {
  const location = useLocation();
  const navigate = useNavigate();
  const { overlay, openOverlay, stepImageOverlay, closeLayer } =
    useNavigationLayers();
  const archiveGrid = useRef<HTMLDivElement>(null);
  const archiveQuery = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const requestedFilter = params.get("filter") ?? "all";
    const selectedFilter =
      archiveFilters.find(({ slug }) => slug === requestedFilter) ??
      archiveFilters.find(({ slug }) => slug === "all")!;
    const requestedPageValue = Number(params.get("page"));
    const requestedPage =
      Number.isInteger(requestedPageValue) && requestedPageValue > 0
        ? requestedPageValue
        : 1;

    return {
      filter: selectedFilter.label,
      filterSlug: selectedFilter.slug,
      matches: selectedFilter.matches,
      requestedPage,
    };
  }, [location.search]);
  const { filter, filterSlug, matches, requestedPage } = archiveQuery;
  const filteredProjects = useMemo(() => {
    const matchingProjects = projects.filter(matches);
    return filterSlug === "all"
      ? curateAllWorks(matchingProjects)
      : matchingProjects;
  }, [filterSlug, matches]);
  const viewableProjects = useMemo(
    () => filteredProjects.filter((project) => project.type !== "video"),
    [filteredProjects],
  );
  const allViewableProjects = useMemo(
    () => projects.filter((project) => project.type !== "video"),
    [],
  );
  const totalPages = Math.max(
    1,
    Math.ceil(filteredProjects.length / archivePageSize),
  );
  const page = Math.min(requestedPage, totalPages);
  const shown = useMemo(() => {
    const start = (page - 1) * archivePageSize;
    return filteredProjects.slice(start, start + archivePageSize);
  }, [filteredProjects, page]);
  const activeImage =
    overlay?.kind === "image" && overlay.source === "projects"
      ? allViewableProjects.find((project) => project.id === overlay.id)
      : undefined;
  const imageNavigationProjects = activeImage
    ? viewableProjects.some((project) => project.id === activeImage.id)
      ? viewableProjects
      : allViewableProjects
    : viewableProjects;
  const activeImageIndex = activeImage
    ? imageNavigationProjects.findIndex((project) => project.id === activeImage.id)
    : -1;
  const activeVideo =
    overlay?.kind === "video"
      ? projects.find(
          (project) => project.id === overlay.id && project.type === "video",
        )
      : undefined;

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (filterSlug === "all") params.delete("filter");
    else params.set("filter", filterSlug);
    if (page === 1) params.delete("page");
    else params.set("page", String(page));

    const normalizedSearch = toSearchString(params);
    if (normalizedSearch === location.search) return;

    navigate(
      {
        pathname: location.pathname,
        search: normalizedSearch,
        hash: location.hash,
      },
      { replace: true, preventScrollReset: true },
    );
  }, [
    filterSlug,
    location.hash,
    location.pathname,
    location.search,
    navigate,
    page,
  ]);

  const changeFilter = (nextFilterSlug: string) => {
    if (nextFilterSlug === filterSlug && page === 1) return;
    const params = new URLSearchParams(
      removeLayerSearchParams(location.search),
    );
    if (nextFilterSlug === "all") params.delete("filter");
    else params.set("filter", nextFilterSlug);
    params.delete("page");
    navigate(
      {
        pathname: location.pathname,
        search: toSearchString(params),
        hash: location.hash,
      },
      { preventScrollReset: true },
    );
  };

  const changePage = (nextPage: number) => {
    const target = Math.min(Math.max(nextPage, 1), totalPages);
    if (target === page) return;
    const params = new URLSearchParams(
      removeLayerSearchParams(window.location.search),
    );
    if (target === 1) params.delete("page");
    else params.set("page", String(target));
    navigate(
      {
        pathname: location.pathname,
        search: toSearchString(params),
        hash: location.hash,
      },
      { preventScrollReset: true },
    );
    requestAnimationFrame(() => {
      if (!archiveGrid.current) return;
      if (window.aghimuanLenis) {
        window.aghimuanLenis.scrollTo(archiveGrid.current, {
          offset: -160,
          duration: 0.95,
          force: true,
        });
      } else {
        archiveGrid.current.scrollIntoView({ behavior: "auto", block: "start" });
      }
    });
  };

  return (
    <main className="min-h-dvh overflow-x-clip bg-[#101010] text-[#e9e6df]">
      <Header projectsPage />
      <ProjectsHero />
      <FeaturedProjects
        items={selectProjects([
          "portrait-direction",
          "nocturne",
          "geometry",
          "garden-wedding",
          "pasanin-film",
        ])}
        onOpen={(id) =>
          openOverlay({ kind: "image", source: "projects", id })
        }
      />

      <section id="archive" className="border-t border-white/15 pt-20 md:pt-32">
        <div className={wrap}>
          <SectionTitle text="Full archive" />
        </div>
        <div className="sticky top-16 z-30 mt-8 bg-[#101010] md:top-[72px]">
          <div className={`${wrap} flex items-center justify-between gap-3 border-b border-white/15 py-2`}>
            <select
              aria-label="Filter projects"
              value={filterSlug}
              onChange={(event) => changeFilter(event.target.value)}
              className="min-h-11 min-w-0 bg-transparent pr-2 text-base text-white min-[960px]:hidden"
            >
              {archiveFilters.map(({ slug, label }) => (
                <option key={slug} value={slug}>{label}</option>
              ))}
            </select>
            <div className="hidden items-center gap-5 min-[960px]:flex xl:gap-8">
              {archiveFilters.map(({ label, slug }) => (
                <button
                  type="button"
                  key={label}
                  onClick={() => changeFilter(slug)}
                  aria-pressed={filter === label}
                  className={`min-h-11 min-w-11 text-sm transition-colors ${filter === label ? "text-white underline decoration-1 underline-offset-8" : "text-[#aaa69d] hover:text-white"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {totalPages > 1 && (
              <div>
                <ArchivePagination
                  page={page}
                  totalPages={totalPages}
                  onChange={changePage}
                  compact
                />
              </div>
            )}
          </div>
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {filter}: showing {shown.length} of {filteredProjects.length} projects,
          page {page} of {totalPages}.
        </p>
        <div
          ref={archiveGrid}
          className={`${wrap} photo-rows mt-6 scroll-mt-20`}
        >
          {shown.map((item) =>
            item.video ? (
              <EditorialProject
                key={item.id}
                item={item}
                onPlay={() => openOverlay({ kind: "video", id: item.id })}
              />
            ) : (
              <EditorialProject
                key={item.id}
                item={item}
                onView={() =>
                  openOverlay({ kind: "image", source: "projects", id: item.id })
                }
              />
            ),
          )}
        </div>
        {totalPages > 1 && (
          <div className={`${wrap} py-10 md:py-14`}>
            <ArchivePagination
              page={page}
              totalPages={totalPages}
              onChange={changePage}
              label={`${filter} archive pages`}
            />
          </div>
        )}
      </section>
      {activeVideo?.video && (
        <VideoViewer
          src={activeVideo.video}
          poster={activeVideo.image}
          title={activeVideo.title}
          onClose={closeLayer}
        />
      )}
      {activeImage && (
        <ImageViewer
          src={activeImage.image}
          alt={activeImage.alt}
          label={activeImage.title}
          counter={String(activeImageIndex + 1).padStart(2, "0")}
          total={imageNavigationProjects.length}
          onClose={closeLayer}
          onPrevious={() => stepImageOverlay("projects", imageNavigationProjects, -1)}
          onNext={() => stepImageOverlay("projects", imageNavigationProjects, 1)}
        />
      )}

      <InquirySection />
      <Footer />
    </main>
  );
}

function CaseStudyPage() {
  const { studySlug } = useParams();
  const study = findCaseStudy(studySlug);

  if (!study) return <Navigate to="/projects" replace />;

  const nextStudy = findCaseStudy(study.nextSlug) ?? caseStudies[0];
  return (
    <main
      style={{ "--accent": study.accent } as CSSProperties}
      className="min-h-dvh overflow-x-clip bg-[#10100f] text-[#e9e6df]"
    >
      <Header projectsPage />
      <CaseStudyHero study={study} />
      <CaseStudyOverview study={study} />
      <CaseStudyNarrative study={study} />
      <CaseStudyGallery study={study} />
      {nextStudy && <NextCaseStudy study={nextStudy} />}
      <InquirySection />
      <Footer />
    </main>
  );
}

function CaseStudyHero({ study }: { study: CaseStudy }) {
  return (
    <section
      data-hero
      className="border-b border-white/15"
    >
      <div className={`${wrap} grid items-center gap-8 pb-12 pt-24 md:grid-cols-2 md:gap-12 md:pb-16 md:pt-32`}>
        <div data-hero-media className="md:order-last">
          <img
            width={study.hero.width}
            height={study.hero.height}
            src={study.hero.src}
            alt={study.hero.alt}
            fetchPriority="high"
            decoding="async"
            className="max-h-[72svh] w-full object-contain"
          />
        </div>
        <div className="grid gap-8">
          <div className="flex items-center justify-between gap-5">
            <Link
              to="/projects#projects-featured"
              data-hero-copy
              className="group flex min-h-11 items-center gap-3 text-xs uppercase tracking-[.16em] text-white/75 hover:text-white"
            >
              <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-1" />
              Project archive
            </Link>
            <span data-hero-copy className="media-label text-xs uppercase tracking-[.16em]">
              {study.year}
            </span>
          </div>

          <div>
            <p data-hero-copy className="media-label mb-5 text-xs uppercase tracking-[.18em]">
              {study.category}
            </p>
            <h1
              aria-label={study.title}
              className="max-w-6xl font-display text-[clamp(42px,11vw,140px)] md:text-[clamp(44px,7.7vw,108px)] uppercase leading-[.78] tracking-[-.065em]"
            >
              {study.title.split(/\s+/).map((word) => (
                <span key={word} aria-hidden="true" className="hero-line-mask block">
                  <span data-hero-line className="block">
                    {word}
                  </span>
                </span>
              ))}
            </h1>
            <div className="mt-7 grid gap-4">
              <p data-hero-copy className="max-w-xl text-sm leading-7 text-white/80 md:text-base md:leading-8">
                {study.summary}
              </p>
              <Link
                data-hero-cta
                to="#story"
                className="hidden min-h-11 items-center gap-3 text-xs uppercase tracking-[.16em] text-white/75 md:flex"
              >
                Enter the story <ArrowDown size={15} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function CaseStudyOverview({ study }: { study: CaseStudy }) {
  const headingFact =
    study.facts.find(([label, value]) => label === "Output" && value) ??
    study.facts.find(([label, value]) => label === "Format" && value);
  const heading = headingFact?.[1] ?? study.category;
  const facts = study.facts.filter((fact) => fact !== headingFact);

  return (
    <section className="border-b border-white/15 bg-[#141311] py-20 md:py-28">
      <div className={wrap}>
        <div className="grid gap-12 md:grid-cols-[1.15fr_.85fr] md:gap-24">
          <div>
            <span className={eyebrow}>
              {headingFact ? `The project / ${headingFact[0]}` : "The project"}
            </span>
            <h2
              data-motion-text="words"
              aria-label={heading}
              className="mt-5 max-w-4xl font-sans text-[clamp(38px,5.2vw,76px)] font-medium leading-[.95] tracking-[-.06em]"
            >
              <MotionWords text={heading} />
            </h2>
          </div>
          <div data-reveal-group className="md:pt-10">
            <span data-reveal-item className={eyebrow}>
              Scope
            </span>
            <div data-reveal-item className="mt-5 flex flex-wrap gap-2">
              {study.roles.map((role) => (
                <span
                  key={role}
                  className="border border-white/20 px-3 py-2 text-xs uppercase tracking-[.13em] text-[#c6c0b7]"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>
        </div>
        <dl className="mt-16 grid border-y border-white/15 md:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
          {facts.map(([label, value], index) => (
            <div
              key={label}
              className={`grid min-h-32 content-center gap-3 border-b border-white/15 py-6 last:border-b-0 md:border-b-0 md:px-8 ${index > 0 ? "md:border-l" : ""}`}
            >
              <dt className={eyebrow}>{label}</dt>
              <dd className="font-sans text-lg font-medium tracking-[-.025em] text-[#d7d2c9]">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function CaseStudyNarrative({ study }: { study: CaseStudy }) {
  return (
    <section
      id="story"
      data-story-root
      data-case-story
      className="border-b border-white/15 bg-[#0d0d0c]"
    >
      <div className={`${wrap} grid md:grid-cols-[1.08fr_.92fr] md:gap-16`}>
        <div className="relative hidden md:block">
          <div className="sticky top-20 h-[calc(100dvh-5rem)] py-6">
            <div className="relative h-full overflow-hidden bg-[#1b1817]">
              {study.chapters.map((chapter, index) => (
                <img
                  key={chapter.label}
                  data-story-image
                  data-story-index={String(index + 1).padStart(2, "0")}
                  width={chapter.width}
                  height={chapter.height}
                  src={chapter.src}
                  alt=""
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                  className={`absolute inset-0 h-full w-full bg-[#0d0d0c] object-contain ${index === 0 ? "is-initial" : ""}`}
                />
              ))}
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />
              <div className="absolute bottom-8 right-8 z-20 flex items-end gap-3 text-white">
                <span data-story-current className="font-display text-6xl leading-none">
                  01
                </span>
                <span className="media-label mb-1 text-xs uppercase tracking-[.14em]">
                  / 03
                </span>
              </div>
            </div>
          </div>
        </div>

        <div>
          {study.chapters.map((chapter, index) => (
            <article
              key={chapter.label}
              data-story-step
              data-story-index={String(index + 1).padStart(2, "0")}
              data-story-title-value={chapter.title}
              className="flex min-h-[82svh] flex-col justify-center border-b border-white/15 py-16 last:border-b-0 md:min-h-dvh md:py-24"
            >
              <figure className="story-mobile-image relative mb-9 md:hidden">
                <img
                  width={chapter.width}
                  height={chapter.height}
                  src={chapter.src}
                  alt={chapter.alt}
                  loading="lazy"
                  decoding="async"
                  className="max-h-[80svh] w-full object-contain"
                />
              </figure>
              <span className="text-xs uppercase tracking-[.17em] text-[#d7a4ae]">
                {chapter.label}
              </span>
              <h2
                data-motion-text="words"
                aria-label={chapter.title}
                className="mt-5 font-display text-[clamp(48px,6.2vw,88px)] leading-[.9] tracking-[-.055em]"
              >
                <MotionWords text={chapter.title} />
              </h2>
              <p className="mt-7 max-w-xl text-base leading-8 text-[#b7b0a8]">
                {chapter.body}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function CaseStudyGallery({ study }: { study: CaseStudy }) {
  return (
    <section className="border-b border-white/15 bg-[#12110f] py-20 md:py-28">
      <div className={wrap}>
        <SectionTitle text="Selected frames" />
      </div>
      <div className="mt-14 grid items-center gap-4 md:grid-cols-2">
        {study.gallery.map((image, index) => (
          <figure
            key={image.src}
            data-image-reveal
            className={`relative ${index === study.gallery.length - 1 && index % 2 === 0 ? "md:col-span-2" : ""}`}
          >
            <img
              width={image.width}
              height={image.height}
              src={image.src}
              alt={image.alt}
              loading="lazy"
              decoding="async"
              className="max-h-[80svh] w-full object-contain"
            />
            <ImageShutter />
          </figure>
        ))}
      </div>
    </section>
  );
}

function NextCaseStudy({ study }: { study: CaseStudy }) {
  return (
    <section className="border-b border-white/15 bg-[#0d0d0c] py-20 md:py-28">
      <div className={wrap}>
        <span className={eyebrow}>Next story / {study.index}</span>
        <Link
          to={`/projects/${study.slug}`}
          data-directional-card
          className="group relative mt-6 block overflow-hidden"
        >
          <img
            width={study.hero.width}
            height={study.hero.height}
            src={study.hero.src}
            alt={study.hero.alt}
            loading="lazy"
            decoding="async"
            className="h-auto max-h-[80svh] w-full object-contain transition-[filter] group-hover:brightness-110"
          />
          <span
            data-directional-wash
            aria-hidden="true"
            className="directional-wash"
            style={{ backgroundColor: study.accent }}
          />
          <div className="relative z-20 mt-5">
            <p className="media-label text-xs uppercase tracking-[.17em]">
              {study.category}
            </p>
            <div className="mt-3 flex items-end justify-between gap-6">
              <h2 className="font-display text-[clamp(40px,7vw,104px)] leading-[.84] tracking-[-.06em]">
                {study.title}
              </h2>
              <span className="grid size-12 shrink-0 place-items-center rounded-full border border-white/50 transition duration-500 group-hover:rotate-45 group-hover:bg-white group-hover:text-black">
                <ArrowUpRight size={16} />
              </span>
            </div>
          </div>
        </Link>
      </div>
    </section>
  );
}

function ArchivePagination({
  page,
  totalPages,
  onChange,
  compact = false,
  label = "Archive pages",
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  compact?: boolean;
  label?: string;
}) {
  const visibleCount = Math.min(4, totalPages);
  const start = Math.min(
    Math.max(page - 1, 1),
    Math.max(1, totalPages - visibleCount + 1),
  );
  const pages = Array.from(
    { length: visibleCount },
    (_, index) => start + index,
  );
  const size = "size-11";
  const gap = compact ? "gap-0" : "gap-[3px] sm:gap-2";
  return (
    <nav
      aria-label={label}
      className={`flex shrink-0 items-center justify-center ${gap}`}
    >
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        aria-label="Previous archive page"
        className={`grid ${size} place-items-center text-[#c9c5bd] transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <ArrowLeft size={17} />
      </button>
      {compact && (
        <select
          aria-label="Archive page"
          className="min-h-11 bg-transparent text-sm text-white min-[960px]:hidden"
          value={page}
          onChange={(event) => onChange(Number(event.target.value))}
        >
          {Array.from({ length: totalPages }, (_, i) => (
            <option key={i} value={i + 1}>{i + 1} / {totalPages}</option>
          ))}
        </select>
      )}
      <div className={`${compact ? "hidden min-[960px]:flex" : "flex"} ${gap}`}>
        {pages.map((pageNumber) => (
          <button
            type="button"
            key={pageNumber}
            onClick={() => onChange(pageNumber)}
            aria-label={`Go to archive page ${pageNumber}`}
            aria-current={page === pageNumber ? "page" : undefined}
            className={`grid ${size} place-items-center text-sm tabular-nums transition-colors ${page === pageNumber ? "text-white underline underline-offset-8" : "text-[#aaa69d] hover:text-white"}`}
          >
            {String(pageNumber).padStart(2, "0")}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === totalPages}
        aria-label="Next archive page"
        className={`grid ${size} place-items-center text-[#c9c5bd] transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <ArrowRight size={17} />
      </button>
    </nav>
  );
}

function ProjectsHero() {
  return (
    <section
      id="projects-overview"
      data-hero
      className="relative isolate flex min-h-svh items-end overflow-hidden bg-[#151514]"
    >
      <img
        width={1400}
        height={665}
        src="/assets/projects-hero-portrait.webp"
        alt="Portrait of a woman holding a celebration cake"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[55%_top] md:object-[12%_top]"
      />
      <div aria-hidden="true" className="archive-hero-shade absolute inset-0 -z-10" />
      <div className={`${wrap} pb-[8svh] pt-28 md:pt-36`}>
        <p data-hero-copy className="mb-6 text-xs uppercase tracking-[.15em] text-white/90">
          Photography + Video &nbsp; / &nbsp; 2019—Present
        </p>
        <h1
          aria-label="Project archive"
          className="font-display text-[clamp(48px,15vw,92px)] uppercase leading-[.9] tracking-[-.055em] text-[#f4f1eb] md:text-[clamp(72px,8.6vw,142px)]"
        >
          <span aria-hidden="true" data-hero-line className="block">Project</span>
          <em aria-hidden="true" data-hero-line className="block">archive.</em>
        </h1>
        <p data-hero-copy className="mt-6 max-w-sm text-sm leading-6 text-white/90 md:text-base">
          Browse portraits, events, nightlife, automotive, property,
          fashion, and video projects.
        </p>
        <Link
          data-hero-cta
          to="#projects-featured"
          className="mt-5 inline-flex min-h-11 items-center gap-3 text-xs uppercase tracking-[.14em] text-white hover:underline"
        >
          View selected projects <ArrowDown size={16} />
        </Link>
      </div>
    </section>
  );
}

function photoStyle(item: Project) {
  return { "--photo-ratio": item.width / item.height } as CSSProperties;
}

function FeaturedProjects({
  items,
  onOpen,
}: {
  items: Project[];
  onOpen: (id: string) => void;
}) {
  return (
    <section id="projects-featured" className="border-b border-white/15 bg-[#101010]">
      <div className={`${wrap} py-14 md:py-20`}>
        <SectionTitle text="Selected projects" />
      </div>
      <div className={`${wrap} photo-rows pb-14 md:[--row-height:24rem]`}>
        {items.map((item) => (
          <figure
            key={item.id}
            data-image-reveal
            data-directional-card
            className="group relative overflow-hidden"
            style={photoStyle(item)}
          >
            <img
              width={item.width}
              height={item.height}
              src={item.image}
              alt={item.alt}
              loading="lazy"
              decoding="async"
              className="h-auto max-h-[80svh] w-full object-contain transition-[filter] group-hover:brightness-110"
            />
            <ImageShutter />
            <span
              data-directional-wash
              aria-hidden="true"
              className="directional-wash bg-[var(--accent)]"
            />
            {featuredStoryRoutes[item.id] ? (
              <Link
                to={`/projects/${featuredStoryRoutes[item.id]}`}
                className="absolute inset-0 z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-white"
                aria-label={`Read the ${item.title} case study`}
              />
            ) : (
              <button
                type="button"
                onClick={() => onOpen(item.id)}
                className="absolute inset-0 z-10 cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-white"
                aria-label={`View ${item.title}`}
              />
            )}
            <figcaption className="pointer-events-none relative z-20 mt-4 flex items-end justify-between gap-3">
              <div>
                <span className={`${eyebrow} media-label`}>
                  {item.category} / {item.year}
                </span>
                <h3 className="mt-3 max-w-2xl font-display text-[clamp(26px,2.8vw,46px)] leading-[.9] tracking-[-.05em]">
                  {item.title}
                </h3>
              </div>
              <span className="grid size-11 shrink-0 place-items-center rounded-full border border-white/50 transition duration-300 group-hover:rotate-45 group-hover:bg-white group-hover:text-black">
                <ArrowUpRight size={15} />
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function EditorialProject({
  item,
  onPlay,
  onView,
}: {
  item: Project;
  onPlay?: () => void;
  onView?: () => void;
}) {
  const action = onPlay ?? onView;
  return (
    <figure className="archive-tile group relative" style={photoStyle(item)}>
      <img
        width={item.width}
        height={item.height}
        src={item.image}
        alt={item.alt}
        loading="lazy"
        decoding="async"
        className="h-auto max-h-[80svh] w-full object-contain transition-[filter] group-hover:brightness-110"
      />
      {action && (
        <button
          type="button"
          onClick={action}
          className={`absolute inset-0 z-10 focus-visible:outline-offset-[-4px] ${onPlay ? "cursor-pointer" : "cursor-zoom-in"}`}
          aria-label={`${onPlay ? "Play" : "View"} ${item.title}`}
        >
          {onPlay && (
            <span className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/70 bg-black/20 backdrop-blur-sm transition group-hover:scale-110 group-hover:bg-white group-hover:text-black">
              <Play size={16} fill="currentColor" />
            </span>
          )}
        </button>
      )}
      <figcaption className="pointer-events-none relative z-20 mt-3 flex items-end justify-between gap-2">
        <div>
          <span className="media-label text-xs uppercase tracking-[.13em]">
            {item.category}
          </span>
          <h3 className="mt-1 wrap-anywhere font-display text-xl leading-none md:mt-2 md:max-w-none md:text-3xl">
            {item.title}
          </h3>
        </div>
        <div className="grid size-8 shrink-0 place-items-center rounded-full border border-white/40 transition duration-300 group-hover:rotate-45 group-hover:bg-white group-hover:text-black md:size-10">
          {item.type === "video" ? (
            <Play size={13} fill="currentColor" />
          ) : (
            <ArrowUpRight size={14} />
          )}
        </div>
      </figcaption>
    </figure>
  );
}

function InquirySection() {
  const [status, setStatus] = useState("");
  const fieldClass =
    "min-h-12 w-full min-w-0 border-b border-white/25 bg-transparent py-3 text-base text-white transition-colors placeholder:text-[#aaa69d] focus:border-[var(--accent)] md:pointer-fine:text-sm";
  const labelClass =
    "text-xs font-medium uppercase tracking-[.16em] text-[#aaa69d]";

  const submitInquiry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const projectType = String(data.get("projectType") ?? "").trim();
    const date = String(data.get("date") ?? "").trim();
    const location = String(data.get("location") ?? "").trim();
    const budget = String(data.get("budget") ?? "").trim();
    const details = String(data.get("details") ?? "").trim();
    const subject = encodeURIComponent(
      `Project inquiry — ${projectType || "Creative project"}`,
    );
    const body = encodeURIComponent(
      [
        `Name: ${name}`,
        `Email: ${email}`,
        `Project type: ${projectType}`,
        `Preferred date: ${date || "To discuss"}`,
        `Location: ${location || "To discuss"}`,
        `Budget range: ${budget || "To discuss"}`,
        "",
        "Project details:",
        details,
      ].join("\n"),
    );

    setStatus("Email draft requested.");
    window.location.href = `mailto:camarashawnjames@gmail.com?subject=${subject}&body=${body}`;
  };

  return (
    <section
      id="inquiry"
      tabIndex={-1}
      aria-labelledby="inquiry-heading"
      className="relative overflow-hidden border-b border-white/15 bg-[#181311] py-20 md:py-28"
    >
      <div className={`${wrap} grid gap-10 md:grid-cols-[.8fr_1.2fr] md:gap-20`}>
        <div data-reveal-group>
          <h2
            id="inquiry-heading"
            data-motion-text="words"
            aria-label="Start a project"
            className="mt-5 max-w-xl font-display text-[clamp(48px,6.7vw,96px)] leading-[.9] tracking-[-.055em]"
          >
            <MotionWords text="Start a project" />
          </h2>
          <p data-reveal-item className="mt-7 max-w-md text-sm leading-7 text-[#b7b0a8]">
            Tell me what you’re planning, where it’s happening and what you need me to deliver.
          </p>
        </div>

        <form onSubmit={submitInquiry} className="grid gap-x-8 gap-y-7 md:grid-cols-2">
          <label className="grid gap-2">
            <span className={labelClass}>Name *</span>
            <input
              required
              name="name"
              autoComplete="name"
              className={fieldClass}
              placeholder="Your name"
            />
          </label>
          <label className="grid gap-2">
            <span className={labelClass}>Email *</span>
            <input
              required
              type="email"
              name="email"
              autoComplete="email"
              className={fieldClass}
              placeholder="you@example.com"
            />
          </label>
          <label className="grid gap-2">
            <span className={labelClass}>Project type *</span>
            <select required name="projectType" defaultValue="" className={fieldClass}>
              <option value="" disabled>
                Choose a service
              </option>
              <option>Photography</option>
              <option>Videography</option>
              <option>Event coverage</option>
              <option>Creative direction</option>
              <option>Other</option>
            </select>
          </label>
          <label className="grid gap-2">
            <span className={labelClass}>Preferred date</span>
            <input type="date" name="date" className={fieldClass} />
          </label>
          <label className="grid gap-2">
            <span className={labelClass}>Location</span>
            <input
              name="location"
              autoComplete="address-level2"
              className={fieldClass}
              placeholder="City or venue"
            />
          </label>
          <label className="grid gap-2">
            <span className={labelClass}>Budget range</span>
            <select name="budget" defaultValue="To discuss" className={fieldClass}>
              <option>To discuss</option>
              <option>Below ₱20,000</option>
              <option>₱20,000–₱50,000</option>
              <option>Above ₱50,000</option>
            </select>
          </label>
          <label className="grid gap-2 md:col-span-2">
            <span className={labelClass}>Project details *</span>
            <textarea
              required
              name="details"
              rows={4}
              className={`${fieldClass} resize-y`}
              placeholder="What are you making, and what should be delivered?"
            />
          </label>
          <div className="flex flex-wrap items-start gap-x-5 gap-y-3 md:col-span-2">
            <button
              type="submit"
              aria-describedby="inquiry-email-help"
              data-magnetic
              className={`${button} frame-button bg-[var(--paper)] text-[var(--ink)]`}
            >
              Prepare inquiry <ArrowUpRight size={15} />
            </button>
            <div className="max-w-full text-xs leading-5 text-[#c9c5bd]">
              <p id="inquiry-email-help">
                Opens a prefilled email draft in your default mail app. You must send it yourself.
              </p>
              <a
                className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-white"
                href="mailto:camarashawnjames@gmail.com"
              >
                Email camarashawnjames@gmail.com directly
              </a>
              <p aria-live="polite">{status}</p>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer id="contact" className="border-t border-white/15">
      <div
        className={`${wrap} grid grid-cols-2 gap-x-5 gap-y-10 py-14 md:grid-cols-[1.25fr_1.45fr_1fr_1.1fr_auto]`}
      >
        <div className="col-span-2 md:col-span-1">
          <img
            src={logo}
            alt="Aghimuan Creatives"
            loading="lazy"
            decoding="async"
            className="h-16 w-32 object-contain"
          />
          <p className="mt-4 font-display italic text-[#aaa69d]">
            Photography, video, editing, and design.
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-1 break-words text-xs text-[#aaa69d]">
          <span className={eyebrow}>Contact</span>
          <a className="flex min-h-11 items-center wrap-anywhere" href="mailto:camarashawnjames@gmail.com">
            camarashawnjames@gmail.com
          </a>
          <a className="flex min-h-11 items-center wrap-anywhere" href="mailto:aghimuanfilms@gmail.com">aghimuanfilms@gmail.com</a>
          <a className="flex min-h-11 items-center" href="tel:+639995606454">+63 999 560 6454</a>
        </div>
        <div className="flex flex-col gap-2 text-xs text-[#aaa69d]">
          <span className={eyebrow}>Location</span>
          <span>Quezon City, Philippines</span>
          <span>Available for freelance work</span>
        </div>
        <div>
          <span className={eyebrow}>Links</span>
          <div className="mt-2 flex flex-col items-start text-xs text-[#aaa69d]">
            {socials.map(([label, href]) => (
              <a
                key={label}
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noreferrer" : undefined}
                className="inline-flex min-h-11 min-w-11 items-center hover:text-white"
              >
                {label}
              </a>
            ))}
            <a href={cv} download className="inline-flex min-h-11 items-center hover:text-white">
              Download CV
            </a>
          </div>
        </div>
        <a
          href="mailto:camarashawnjames@gmail.com"
          className={`${button} col-span-2 justify-center self-start md:col-span-1`}
        >
          Send an inquiry <ArrowUpRight size={14} />
        </a>
      </div>
      <div
        className={`${wrap} flex flex-wrap justify-between gap-2 border-t border-white/15 py-4 text-xs uppercase tracking-[.12em] text-[#aaa69d]`}
      >
        <span>© {new Date().getFullYear()} Aghimuan Creatives</span>
        <span>Quezon City, Philippines</span>
      </div>
    </footer>
  );
}
