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
      <SiteFrame />
      <PageProgress />
      <CustomCursor />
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
  const rail = useRef<HTMLDivElement>(null);
  const value = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let frame: number | null = null;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${progress})`;
      if (rail.current) rail.current.style.transform = `scaleY(${progress})`;
      if (value.current)
        value.current.textContent = String(Math.round(progress * 100)).padStart(
          2,
          "0",
        );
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
      <div className="fixed bottom-8 right-5 z-40 hidden items-end gap-3 text-[9px] tracking-[.16em] text-white/55 lg:flex">
        <span ref={value}>00</span>
        <span className="relative h-24 w-px overflow-hidden bg-white/15">
          <span
            ref={rail}
            className="absolute inset-0 origin-top scale-y-0 bg-[var(--accent)]"
          />
        </span>
      </div>
    </div>
  );
}

function SiteFrame() {
  return (
    <div aria-hidden="true" className="site-frame">
      <span className="site-frame__rail site-frame__rail--left" />
      <span className="site-frame__rail site-frame__rail--right" />
      <span className="site-frame__mark site-frame__mark--left" />
      <span className="site-frame__mark site-frame__mark--right" />
    </div>
  );
}

function CustomCursor() {
  return (
    <>
      <span data-cursor-dot aria-hidden="true" className="cursor-dot" />
      <span data-cursor aria-hidden="true" className="cursor-ring">
        <span data-cursor-copy />
      </span>
    </>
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

function FrameRegister({
  index,
  label,
  quiet = false,
}: {
  index?: string;
  label?: string;
  quiet?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`frame-register ${quiet ? "frame-register--quiet" : ""}`}
    >
      <span className="frame-register__corner frame-register__corner--tl" />
      <span className="frame-register__corner frame-register__corner--tr" />
      <span className="frame-register__corner frame-register__corner--bl" />
      <span className="frame-register__corner frame-register__corner--br" />
      <span className="frame-register__orbit" />
      {index && <span className="frame-register__index">{index}</span>}
      {label && <span className="frame-register__label">{label}</span>}
    </div>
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
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-500 motion-reduce:transition-none ${scrolled ? "border-white/10 bg-[#121110]/92 backdrop-blur-md" : "border-transparent bg-transparent"}`}
    >
      <div
        className={`${wrap} flex items-center justify-between transition-[height] duration-500 motion-reduce:transition-none ${scrolled ? "h-16 md:h-[72px]" : "h-20 md:h-24"}`}
      >
        <Link
          to={projectsPage ? "/" : "/#hero"}
          aria-label="Aghimuan Creatives home"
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
          aria-hidden={!desktopNav && !menuOpen ? "true" : undefined}
          aria-modal={mobileMenuOpen ? "true" : undefined}
          inert={!desktopNav && !menuOpen}
          role={mobileMenuOpen ? "dialog" : undefined}
          className={`${menuOpen ? "translate-x-0 opacity-100" : "pointer-events-none translate-x-full opacity-0"} absolute left-0 top-0 z-40 flex h-dvh w-screen flex-col justify-between overflow-y-auto bg-[#121110] px-5 pb-8 pt-28 transition duration-500 md:pointer-events-auto md:static md:h-auto md:w-auto md:flex-row md:translate-x-0 md:items-center md:gap-7 md:overflow-visible md:bg-transparent md:p-0 md:opacity-100`}
        >
          <div className="border-t border-white/15 md:flex md:items-center md:gap-7 md:border-0">
            {navigationLinks.map((item, index) => (
              <Link
                key={item.label}
                to={item.to}
                aria-current={item.active ? "page" : undefined}
                className={`group flex min-h-16 items-center justify-between border-b border-white/15 font-sans text-[clamp(24px,8vw,42px)] font-medium tracking-[-.04em] transition-colors hover:text-white md:min-h-0 md:border-0 md:text-[10px] md:font-normal md:uppercase md:tracking-[.16em] ${item.active ? "text-white" : "text-[#aaa69d]"}`}
              >
                <span className="flex items-center gap-3">
                  <span className="text-[9px] tracking-[.12em] text-[var(--accent)] md:hidden">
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
            data-magnetic
            className={`${button} frame-button mt-10 justify-center bg-[var(--paper)] text-[var(--ink)] md:mt-0 md:min-h-10 md:px-5`}
          >
            Start a project <ArrowUpRight size={14} />
          </Link>
          <p className="mt-auto pt-10 text-[10px] uppercase leading-5 tracking-[.16em] text-[#77736c] md:hidden">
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
        className="relative min-h-[760px] overflow-hidden bg-[radial-gradient(circle_at_52%_48%,rgba(105,105,102,.24),transparent_35%)] md:min-h-dvh"
      >
        <Header />
        <FrameRegister index="00" label="Aghimuan / Creative frame" quiet />
        <div className={`${wrap} relative min-h-[760px] md:min-h-dvh`}>
          <div className="absolute left-0 top-[15%] md:top-[25%]">
            <h1
              aria-label="Shawn Camara"
              className="font-display text-[clamp(58px,18vw,84px)] uppercase leading-[.88] tracking-[-.055em] md:text-[clamp(78px,10.2vw,158px)]"
            >
              <span aria-hidden="true" className="hero-line-mask block">
                <span data-hero-line className="block">Shawn</span>
              </span>
              <span aria-hidden="true" className="hero-line-mask block">
                <span data-hero-line className="block">Camara</span>
              </span>
            </h1>
            <p data-hero-copy className="mt-4 text-[17px] text-[#d1cdc5] md:ml-2 md:mt-7 md:text-2xl">
              Photographer &amp;{" "}
              <em className="font-display text-white">multimedia creative</em>
            </p>
            <span data-hero-copy className="mt-4 block w-16 border-t border-white/80 md:ml-2 md:mt-7 md:w-24" />
            <Link
              to="/projects"
              data-hero-cta
              data-magnetic
              className={`${button} relative z-40 mt-7 bg-[#e9e6df] text-[#151514] hover:bg-transparent hover:text-white md:ml-2`}
            >
              View projects <ArrowRight size={16} />
            </Link>
          </div>
          <div data-hero-media className="absolute bottom-[4%] left-[5%] top-[23%] z-30 w-[96%] md:bottom-0 md:left-[25%] md:top-[16%] md:w-[57%]">
            <img
              data-mouse-depth="0.55"
              src={heroPortrait}
              alt="Shawn seated in a tailored jacket"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-contain object-bottom grayscale"
            />
          </div>
          <aside className="absolute bottom-[8%] right-0 z-40 hidden w-[48%] md:bottom-auto md:top-[43%] md:block md:w-[min(25vw,350px)]">
            <p data-hero-copy className="text-[15px] leading-relaxed text-[#e5e1da] md:text-[clamp(19px,1.55vw,26px)]">
              Photography and video for events, nightlife, portraits, brands,
              cars, and properties.
            </p>
            <span data-hero-copy className="my-5 block w-12 border-t border-white/30 md:my-9 md:w-20" />
            <p data-hero-copy className="hidden text-[11px] uppercase leading-[2.15] tracking-[.18em] text-[#c4c0b8] md:block">
              Based in Quezon City and available for freelance projects.
            </p>
          </aside>
          <Link
            to="#selected-work"
            data-hero-cta
            className="absolute bottom-[7%] left-0 z-30 hidden flex-col gap-4 text-[11px] uppercase tracking-[.18em] text-[#d0cbc2] transition-colors hover:text-white md:flex"
          >
            View portfolio <ArrowDown size={20} />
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
          <div data-image-reveal data-reveal-item className="group relative aspect-[4/5] max-w-[540px] overflow-hidden border border-white/15 bg-[#0d0d0c]">
            <img
              src={aboutPortrait}
              alt="Shawn speaking on a telephone"
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025]"
            />
            <ImageShutter />
            <FrameRegister index="04" label="Portrait / Shawn Camara" quiet />
          </div>
          <div data-reveal-item>
            <span className={eyebrow}>About Shawn</span>
            <h2
              data-motion-text="words"
              aria-label="Stories shaped in camera and in the edit."
              className="mt-5 font-display text-[38px] leading-[.98] tracking-[-.045em] md:text-[clamp(50px,5.4vw,78px)]"
            >
              <MotionWords text="Stories shaped in camera and in the edit." />
            </h2>
            <p className="mt-7 max-w-xl text-sm leading-7 text-[#c9c5bd] md:text-[15px] md:leading-8">
              I&apos;m{" "}
              <strong className="font-medium text-white">
                Shawn James N. Camara
              </strong>
              , a Quezon City-based multimedia creative and 2026 Multimedia Arts
              graduate from STI College Novaliches, specializing in{" "}
              <strong className="font-medium text-white">
                photography, videography, editing, graphic design, filmmaking,
                and creative direction
              </strong>
              .
            </p>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#c9c5bd] md:text-[15px] md:leading-8">
              Working independently since{" "}
              <strong className="font-medium text-white">2019</strong>, I take
              projects from concept and shooting through editing and delivery,
              including films, short-form content, client work, and Airbnb and
              real-estate photography.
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
          <div className="mb-14 grid gap-5 md:grid-cols-[.7fr_1.3fr] md:items-end md:gap-16">
            <span className={eyebrow}>What I do</span>
            <h2
              data-motion-text="words"
              aria-label="Production shaped around the story."
              className="font-sans text-[clamp(38px,5vw,72px)] font-medium leading-[.95] tracking-[-.055em]"
            >
              <MotionWords text="Production shaped around the story." />
            </h2>
          </div>
          <div data-reveal-group className="grid border-t border-white/15 md:grid-cols-2">
            {services.map(([, title, description], index) => (
              <article
                key={title}
                data-reveal-item
                className={`group grid min-h-48 content-between border-b border-white/15 py-7 md:min-h-56 md:px-8 md:py-8 ${index % 2 === 0 ? "md:border-r" : ""}`}
              >
                <div className="flex items-start justify-between">
                  <span className="text-[11px] uppercase tracking-[.16em] text-[#969188]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <ArrowUpRight className="text-[#817d75] transition duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-white" size={18} />
                </div>
                <div>
                  <h3 className="font-display text-3xl tracking-[-.035em] md:text-4xl">{title}</h3>
                  <p className="mt-3 max-w-sm text-sm leading-6 text-[#aaa69d]">{description}</p>
                </div>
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

function SelectedStories() {
  return (
    <section
      id="selected-stories"
      data-story-root
      className="relative border-b border-white/15 bg-[#12100f] py-20 md:py-28"
    >
      <div className={wrap}>
        <div className="grid gap-8 border-b border-white/15 pb-14 md:grid-cols-[.75fr_1.25fr] md:items-end md:pb-20">
          <div>
            <span className={eyebrow}>Selected stories / 01—03</span>
            <h2
              data-motion-text="words"
              aria-label="Projects with a point of view."
              className="mt-5 max-w-4xl font-sans text-[clamp(44px,6.8vw,104px)] font-medium leading-[.9] tracking-[-.065em]"
            >
              <MotionWords text="Projects with a point of view." />
            </h2>
          </div>
          <p className="max-w-lg text-base leading-8 text-[#b7b0a8] md:justify-self-end">
            Three bodies of work showing how an atmosphere, an idea, or a
            moving subject becomes a complete visual story.
          </p>
        </div>

        <div className="relative grid md:grid-cols-[.38fr_.62fr] md:gap-16">
          <aside className="hidden md:block">
            <div className="sticky top-24 flex h-[calc(100vh-6rem)] flex-col justify-between py-16">
              <div>
                <span className={eyebrow}>Now viewing</span>
                <div className="mt-5 flex items-end gap-4">
                  <span
                    data-story-current
                    className="font-display text-7xl leading-none text-[var(--accent)]"
                  >
                    01
                  </span>
                  <span className="pb-2 text-[10px] uppercase tracking-[.16em] text-[#77736c]">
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
              <div className="relative size-44">
                <span className="absolute inset-0 rounded-full border border-white/15" />
                <span className="absolute inset-5 rounded-full border border-[var(--accent)]/70" />
                <span className="absolute left-1/2 top-0 h-full w-px bg-white/10" />
                <span className="absolute left-0 top-1/2 h-px w-full bg-white/10" />
                <span className="absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 bg-[var(--accent)]" />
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
                className="flex min-h-[76svh] items-center border-b border-white/15 py-12 last:border-0 md:min-h-[84vh] md:py-16"
              >
                <Link
                  to={`/projects/${study.slug}`}
                  data-directional-card
                  data-cursor-label="Read story"
                  className="group relative block w-full overflow-hidden bg-[#1b1817]"
                >
                  <div
                    data-image-reveal
                    className="relative h-[58svh] overflow-hidden md:h-[68vh]"
                  >
                    <img
                      src={study.hero.src}
                      alt={study.hero.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025] motion-reduce:transition-none"
                    />
                    <ImageShutter />
                    <span
                      data-directional-wash
                      aria-hidden="true"
                      className="directional-wash"
                      style={{ backgroundColor: study.accent }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/25" />
                    <FrameRegister
                      index={study.index}
                      label={study.category}
                      quiet
                    />
                    <div className="absolute inset-x-6 bottom-6 z-20 md:inset-x-10 md:bottom-10">
                      <p className="text-[10px] uppercase tracking-[.17em] text-white/70">
                        {study.category} / {study.year}
                      </p>
                      <div className="mt-3 flex items-end justify-between gap-6">
                        <h3 className="font-display text-[clamp(48px,7vw,104px)] leading-[.86] tracking-[-.055em]">
                          {study.title}
                        </h3>
                        <span className="grid size-12 shrink-0 place-items-center rounded-full border border-white/50 transition duration-500 group-hover:rotate-45 group-hover:bg-white group-hover:text-black">
                          <ArrowUpRight size={16} />
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="grid gap-5 border-t border-white/15 px-6 py-6 md:grid-cols-[1fr_auto] md:items-center md:px-10">
                    <p className="max-w-2xl text-sm leading-7 text-[#b7b0a8]">
                      {study.summary}
                    </p>
                    <span className="text-[10px] uppercase tracking-[.16em] text-[#d29aa4]">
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
      imageFit: "cover",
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
      <div
        className={`${wrap} flex min-h-[48vh] flex-col justify-end py-20 md:min-h-[58vh] md:py-24`}
      >
        <span className={eyebrow}>Experience and education</span>
        <h2
          data-motion-text="words"
          aria-label="Seven years of making, learning, and delivering."
          className="mt-5 max-w-6xl font-sans text-[clamp(44px,7vw,108px)] font-medium leading-[.9] tracking-[-.065em]"
        >
          <MotionWords text="Seven years of making, learning, and delivering." />
        </h2>
        <div className="mt-10 flex items-center gap-5 text-[11px] uppercase tracking-[.16em] text-[#aaa69d]">
          <ArrowDown size={17} /> Scroll to view experience
        </div>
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
  imageFit?: "cover" | "contain" | "fill";
  tags: string[];
}

function ExperienceChapter({
  number,
  eyebrow: label,
  title,
  copy,
  image,
  alt,
  imageFit = "cover",
  tags,
}: ExperienceChapterProps) {
  return (
    <article
      data-parallax-section
      className="relative min-h-[78svh] border-t border-white/15 md:min-h-[82vh]"
    >
      <div className="group relative min-h-[78svh] overflow-hidden bg-[#111] md:min-h-[82vh]">
        <img
          data-parallax-image
          data-parallax-speed="0.08"
          src={image}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={`absolute -inset-y-[5%] inset-x-0 h-[110%] w-full ${imageFit === "contain" ? "object-contain" : imageFit === "fill" ? "object-fill" : "object-cover"} md:will-change-transform`}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/90 via-black/35 to-black/20" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
        <div
          data-reveal-group
          className={`${wrap} relative z-10 flex min-h-[78svh] flex-col justify-between py-12 md:min-h-[82vh] md:py-20`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[9px] uppercase tracking-[.22em] text-white/70">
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
              className="max-w-4xl font-display text-[clamp(46px,6.5vw,94px)] leading-[.9] tracking-[-.05em]"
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
                  className="border border-white/30 bg-black/15 px-3 py-2 text-[11px] uppercase tracking-[.13em] backdrop-blur-md"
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
  const { overlay, openOverlay, replaceOverlay, closeLayer } =
    useNavigationLayers();
  const activeImageIndex =
    overlay?.kind === "image" && overlay.source === "visual-archive"
      ? visualArchive.findIndex((item) => item.id === overlay.id)
      : -1;
  const activeArchiveItem =
    activeImageIndex >= 0 ? visualArchive[activeImageIndex] : undefined;
  const showPrevious = () => {
    if (activeImageIndex < 0) return;
    const nextItem =
      visualArchive[
        (activeImageIndex - 1 + visualArchive.length) % visualArchive.length
      ];
    if (nextItem)
      replaceOverlay({
        kind: "image",
        source: "visual-archive",
        id: nextItem.id,
      });
  };
  const showNext = () => {
    if (activeImageIndex < 0) return;
    const nextItem = visualArchive[(activeImageIndex + 1) % visualArchive.length];
    if (nextItem)
      replaceOverlay({
        kind: "image",
        source: "visual-archive",
        id: nextItem.id,
      });
  };

  return (
    <section id="selected-work" className="overflow-hidden border-b border-white/15 bg-[#0f0f0e] py-20 md:py-28">
      <div className={wrap}>
        <div className="grid items-end gap-8 md:grid-cols-[1.2fr_.8fr]">
          <div>
            <span className={eyebrow}>Selected work / 2019—2026</span>
            <h2
              data-motion-text="words"
              aria-label="A visual practice across people, places, and motion."
              className="mt-5 max-w-5xl font-sans text-[clamp(44px,7vw,104px)] font-medium leading-[.9] tracking-[-.065em]"
            >
              <MotionWords text="A visual practice across people, places, and motion." />
            </h2>
          </div>
          <p className="max-w-sm pb-2 text-sm leading-7 text-[#969188] md:justify-self-end">
            A selection of nightlife, portraits, fashion, live events, film
            production, and interior photography.
          </p>
        </div>
      </div>

      <div className="mt-14 grid auto-rows-[170px] grid-cols-2 gap-px bg-white/15 px-px md:auto-rows-[250px] md:grid-flow-dense md:grid-cols-12">
        {visualArchive.slice(0, 6).map((item, index) => {
          const layout = [
            "col-span-2 row-span-3 md:col-span-5 md:row-span-3",
            "row-span-2 md:col-span-3 md:row-span-2",
            "row-span-2 md:col-span-4 md:row-span-2",
            "col-span-2 md:col-span-3 md:row-span-1",
            "col-span-2 row-span-2 md:col-span-4 md:row-span-2",
            "col-span-2 row-span-2 md:col-span-5 md:row-span-2",
          ][index];
          return (
            <button
              key={item.id}
              type="button"
              data-image-reveal
              data-directional-card
              data-cursor-label="View"
              onClick={() =>
                openOverlay({
                  kind: "image",
                  source: "visual-archive",
                  id: item.id,
                })
              }
              className={`${layout} group relative m-0 cursor-zoom-in overflow-hidden bg-[#20201f] text-left`}
              aria-label={`View ${item.label}`}
            >
              <img
                src={item.src}
                alt={item.label}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 ease-out md:group-hover:scale-[1.035]"
              />
              <ImageShutter />
              <span
                data-directional-wash
                aria-hidden="true"
                className="directional-wash bg-[var(--accent)]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/10 opacity-70 transition group-hover:opacity-40" />
              <span className="absolute inset-x-4 bottom-4 flex items-end justify-between text-[9px] uppercase tracking-[.18em] text-white/80 md:inset-x-6 md:bottom-5">
                <span>{item.label}</span>
                <span>{item.number}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div
        className={`${wrap} mt-14 flex flex-col items-start gap-7 border-t border-white/15 pt-7 md:gap-8`}
      >
        <p className="max-w-xl font-sans text-xl font-medium tracking-[-.035em] text-[#b7b0a8] md:text-3xl">
          Six frames here. The complete archive is organized by discipline.
        </p>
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
          onPrevious={showPrevious}
          onNext={showNext}
        />
      )}
    </section>
  );
}

function Projects() {
  const location = useLocation();
  const navigate = useNavigate();
  const { overlay, openOverlay, replaceOverlay, closeLayer } =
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
      removeLayerSearchParams(location.search),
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
          <div className="grid items-end gap-8 md:grid-cols-[1.2fr_.8fr]">
            <div>
              <span className={eyebrow}>Complete archive</span>
              <h2
                data-motion-text="words"
                aria-label="Find the full body of work."
                className="mt-5 max-w-5xl font-sans text-[clamp(44px,7vw,100px)] font-medium leading-[.9] tracking-[-.065em]"
              >
                <MotionWords text="Find the full body of work." />
              </h2>
            </div>
            <p className="max-w-sm pb-2 text-sm leading-7 text-[#969188] md:justify-self-end">
              Choose a category, browse the pages, and click any photo or video
              to view it at full size.
            </p>
          </div>
        </div>
        <div className="sticky top-24 z-30 mt-14 border-y border-white/15 bg-[#101010]/95 backdrop-blur-xl">
          <div className={`${wrap} flex items-center justify-between gap-6 py-2`}>
            <div className="mobile-swipe filter-scroll flex min-w-0 flex-nowrap items-center gap-6 overflow-x-auto md:gap-8">
              {archiveFilters.map(({ label, slug }) => (
                <button
                  type="button"
                  key={label}
                  onClick={() => changeFilter(slug)}
                  aria-pressed={filter === label}
                  className={`relative flex min-h-11 shrink-0 items-center py-2 text-[11px] uppercase tracking-[.13em] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${filter === label ? "text-white" : "text-[#969188] hover:text-white"}`}
                >
                  <span>{label}</span>
                  <span
                    className={`absolute inset-x-0 bottom-0 h-px origin-left bg-white transition-transform duration-500 ${filter === label ? "scale-x-100" : "scale-x-0"}`}
                  />
                </button>
              ))}
            </div>
            {totalPages > 1 && (
              <div className="hidden md:block">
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
          className="archive-editorial mt-1 grid scroll-mt-20 grid-cols-2 gap-1 px-1 md:auto-rows-[180px] md:grid-cols-12"
        >
          {shown.map((item, index) =>
            item.video ? (
              <EditorialProject
                key={item.id}
                item={item}
                index={index}
                onPlay={() => openOverlay({ kind: "video", id: item.id })}
              />
            ) : (
              <EditorialProject
                key={item.id}
                item={item}
                index={index}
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
          onPrevious={() => {
            if (activeImageIndex < 0) return;
            const nextImage =
              imageNavigationProjects[
                (activeImageIndex - 1 + imageNavigationProjects.length) %
                  imageNavigationProjects.length
              ];
            if (nextImage)
              replaceOverlay({
                kind: "image",
                source: "projects",
                id: nextImage.id,
              });
          }}
          onNext={() => {
            if (activeImageIndex < 0) return;
            const nextImage =
              imageNavigationProjects[
                (activeImageIndex + 1) % imageNavigationProjects.length
              ];
            if (nextImage)
              replaceOverlay({
                kind: "image",
                source: "projects",
                id: nextImage.id,
              });
          }}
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
      data-parallax-section
      data-mouse-parallax
      className="relative min-h-dvh overflow-hidden bg-[#211b19]"
    >
      <div data-hero-media className="absolute inset-0 overflow-hidden">
        <img
          data-parallax-image
          data-parallax-speed="0.065"
          data-mouse-depth="0.35"
          src={study.hero.src}
          alt={study.hero.alt}
          fetchPriority="high"
          decoding="async"
          className="absolute -inset-y-[4%] inset-x-0 h-[108%] w-full object-cover md:will-change-transform"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/35 to-black/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/35" />
      <FrameRegister index={study.index} label={study.category} />
      <div className={`${wrap} relative z-10 flex min-h-dvh flex-col justify-between pb-10 pt-28 md:pb-14 md:pt-32`}>
        <div className="flex items-center justify-between gap-5">
          <Link
            to="/projects#projects-featured"
            data-hero-copy
            className="group flex items-center gap-3 text-[10px] uppercase tracking-[.16em] text-white/75 hover:text-white"
          >
            <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-1" />
            Project archive
          </Link>
          <span data-hero-copy className="text-[10px] uppercase tracking-[.16em] text-white/65">
            {study.year}
          </span>
        </div>

        <div>
          <p data-hero-copy className="mb-5 text-[10px] uppercase tracking-[.18em] text-white/70">
            {study.category}
          </p>
          <h1
            aria-label={study.title}
            className="max-w-6xl font-display text-[clamp(68px,13vw,188px)] uppercase leading-[.78] tracking-[-.065em]"
          >
            {study.title.split(/\s+/).map((word) => (
              <span key={word} aria-hidden="true" className="hero-line-mask block">
                <span data-hero-line className="block">
                  {word}
                </span>
              </span>
            ))}
          </h1>
          <div className="mt-7 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
            <p data-hero-copy className="max-w-xl text-sm leading-7 text-white/80 md:text-base md:leading-8">
              {study.summary}
            </p>
            <Link
              data-hero-cta
              to="#story"
              className="hidden items-center gap-3 text-[10px] uppercase tracking-[.16em] text-white/75 md:flex"
            >
              Enter the story <ArrowDown size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function CaseStudyOverview({ study }: { study: CaseStudy }) {
  return (
    <section className="border-b border-white/15 bg-[#141311] py-20 md:py-28">
      <div className={wrap}>
        <div className="grid gap-12 md:grid-cols-[1.15fr_.85fr] md:gap-24">
          <div>
            <span className={eyebrow}>The project</span>
            <h2
              data-motion-text="words"
              aria-label={study.summary}
              className="mt-5 max-w-4xl font-sans text-[clamp(38px,5.2vw,76px)] font-medium leading-[.95] tracking-[-.06em]"
            >
              <MotionWords text={study.summary} />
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
                  className="border border-white/20 px-3 py-2 text-[10px] uppercase tracking-[.13em] text-[#c6c0b7]"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>
        </div>
        <dl className="mt-16 grid border-y border-white/15 md:grid-cols-3">
          {study.facts.map(([label, value], index) => (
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
          <div className="sticky top-0 h-dvh py-6">
            <div className="relative h-full overflow-hidden bg-[#1b1817]">
              {study.chapters.map((chapter, index) => (
                <img
                  key={chapter.label}
                  data-story-image
                  data-story-index={String(index + 1).padStart(2, "0")}
                  src={chapter.src}
                  alt=""
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                  className={`absolute inset-0 h-full w-full object-cover ${index === 0 ? "is-initial" : ""}`}
                />
              ))}
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />
              <FrameRegister
                index={study.index}
                label={`${study.title} / Visual sequence`}
                quiet
              />
              <div className="absolute bottom-8 right-8 z-20 flex items-end gap-3 text-white">
                <span data-story-current className="font-display text-6xl leading-none">
                  01
                </span>
                <span className="pb-2 text-[10px] uppercase tracking-[.14em] text-white/60">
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
              <figure className="story-mobile-image relative mb-9 h-[52svh] overflow-hidden bg-[#1b1817] md:hidden">
                <img
                  src={chapter.src}
                  alt={chapter.alt}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                <FrameRegister index={String(index + 1).padStart(2, "0")} quiet />
              </figure>
              <span className="text-[10px] uppercase tracking-[.17em] text-[var(--accent)]">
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
  const layouts = [
    "md:col-span-7 md:row-span-2",
    "md:col-span-5",
    "md:col-span-5",
    "md:col-span-12",
  ];
  return (
    <section className="border-b border-white/15 bg-[#12110f] py-20 md:py-28">
      <div className={wrap}>
        <span className={eyebrow}>Selected frames</span>
        <h2
          data-motion-text="words"
          aria-label="The story beyond the hero image."
          className="mt-5 max-w-5xl font-sans text-[clamp(42px,6.5vw,92px)] font-medium leading-[.9] tracking-[-.065em]"
        >
          <MotionWords text="The story beyond the hero image." />
        </h2>
      </div>
      <div className="mt-14 grid gap-px bg-white/15 md:grid-cols-12 md:auto-rows-[360px]">
        {study.gallery.map((image, index) => (
          <figure
            key={image.src}
            data-image-reveal
            className={`${layouts[index] ?? "md:col-span-6"} relative h-[58svh] overflow-hidden bg-[#1b1817] md:h-auto`}
          >
            <img
              src={image.src}
              alt={image.alt}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
            <ImageShutter />
            <FrameRegister
              index={String(index + 1).padStart(2, "0")}
              label={study.shortTitle}
              quiet
            />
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
          data-cursor-label="Next story"
          className="group relative mt-6 block h-[66svh] overflow-hidden bg-[#1b1817] md:h-[78vh]"
        >
          <img
            src={study.hero.src}
            alt={study.hero.alt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025] motion-reduce:transition-none"
          />
          <span
            data-directional-wash
            aria-hidden="true"
            className="directional-wash"
            style={{ backgroundColor: study.accent }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/25" />
          <FrameRegister index={study.index} label={study.category} quiet />
          <div className="absolute inset-x-6 bottom-7 z-20 md:inset-x-10 md:bottom-10">
            <p className="text-[10px] uppercase tracking-[.17em] text-white/70">
              {study.category}
            </p>
            <div className="mt-3 flex items-end justify-between gap-6">
              <h2 className="font-display text-[clamp(54px,9vw,132px)] leading-[.84] tracking-[-.06em]">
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
  const size = compact ? "size-8 md:size-9" : "size-11";
  return (
    <nav
      aria-label={label}
      className={`flex shrink-0 items-center justify-center ${compact ? "gap-1" : "gap-2"}`}
    >
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        aria-label="Previous archive page"
        className={`grid ${size} place-items-center border border-white/25 text-white transition duration-300 hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:border-white/25 disabled:hover:bg-transparent disabled:hover:text-white`}
      >
        <ArrowLeft size={compact ? 13 : 16} />
      </button>
      <div className={`flex ${compact ? "gap-1" : "gap-2"}`}>
        {pages.map((pageNumber) => (
          <button
            type="button"
            key={pageNumber}
            onClick={() => onChange(pageNumber)}
            aria-label={`Go to archive page ${pageNumber}`}
            aria-current={page === pageNumber ? "page" : undefined}
            className={`grid ${size} place-items-center border text-[9px] tracking-[.12em] transition duration-300 ${page === pageNumber ? "border-white bg-white text-black" : "border-white/25 text-white hover:border-white"}`}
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
        className={`grid ${size} place-items-center border border-white/25 text-white transition duration-300 hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:border-white/25 disabled:hover:bg-transparent disabled:hover:text-white`}
      >
        <ArrowRight size={compact ? 13 : 16} />
      </button>
    </nav>
  );
}

function ProjectsHero() {
  return (
    <section
      id="projects-overview"
      data-hero
      data-parallax-section
      data-mouse-parallax
      className="group relative min-h-[calc(100vh-6rem)] overflow-hidden border-b border-white/15"
    >
      <div data-hero-media className="absolute inset-0 overflow-hidden">
        <img
          data-parallax-image
          data-parallax-speed="0.08"
          data-mouse-depth="0.35"
          src="/assets/projects-hero-portrait.webp"
          alt="Portrait of a woman holding a celebration cake"
          fetchPriority="high"
          decoding="async"
          className="absolute -inset-y-[5%] inset-x-0 h-[110%] w-full object-cover md:will-change-transform"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/35 to-black/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
      <FrameRegister index="00" label="Aghimuan / Project archive" />
      <div
        className={`${wrap} relative z-10 flex min-h-[calc(100vh-6rem)] flex-col justify-between pb-12 pt-32 md:pb-16 md:pt-36`}
      >
        <div className="flex justify-between">
          <span data-hero-copy className={eyebrow}>
            Project archive / 2019—Present
          </span>
          <span data-hero-copy className={eyebrow}>
            Photography + Video
          </span>
        </div>
        <div>
          <h1
            aria-label="Project archive"
            className="font-display text-[clamp(64px,12vw,178px)] uppercase leading-[.82] tracking-[-.06em]"
          >
            <span aria-hidden="true" className="hero-line-mask block">
              <span data-hero-line className="block">
                Project
              </span>
            </span>
            <span aria-hidden="true" className="hero-line-mask block">
              <em data-hero-line className="block text-[#b7b0a3]">
                archive.
              </em>
            </span>
          </h1>
          <div className="mt-9 flex items-end justify-between">
            <p data-hero-copy className="max-w-sm text-sm leading-7 text-white/70">
              Browse portraits, events, nightlife, automotive, property,
              fashion, and video projects.
            </p>
            <Link
              data-hero-cta
              to="#projects-featured"
              className="hidden items-center gap-3 text-[11px] uppercase tracking-[.16em] md:flex"
            >
              View selected projects{" "}
              <ArrowDown size={16} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeaturedProjects({
  items,
  onOpen,
}: {
  items: Project[];
  onOpen: (id: string) => void;
}) {
  const layouts = [
    "h-[68svh] md:col-span-7 md:h-[76vh]",
    "h-[50svh] md:col-span-5 md:h-[76vh]",
    "h-[50svh] md:col-span-5 md:h-[62vh]",
    "h-[50svh] md:col-span-7 md:h-[62vh]",
    "h-[62svh] md:col-span-12 md:h-[76vh]",
  ];

  return (
    <section id="projects-featured" className="border-b border-white/15 bg-[#101010]">
      <div className={`${wrap} grid gap-8 py-14 md:grid-cols-[.9fr_1.1fr] md:items-end md:py-20`}>
        <div>
          <span className={eyebrow}>Selected projects / 01—05</span>
          <h2
            data-motion-text="words"
            aria-label="Five disciplines. One point of view."
            className="mt-5 max-w-3xl font-sans text-[clamp(44px,6vw,86px)] font-medium leading-[.9] tracking-[-.065em]"
          >
            <MotionWords text="Five disciplines. One point of view." />
          </h2>
        </div>
        <p className="max-w-md text-sm leading-7 text-[#969188] md:justify-self-end">
          A concise edit spanning portraiture, live performance, automotive,
          events, and narrative film. Selected frames open into deeper stories.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-px bg-white/15 md:grid-cols-12">
        {items.map((item, index) => (
          <figure
            key={item.id}
            data-image-reveal
            data-directional-card
            className={`${layouts[index] ?? layouts[0]} group relative m-0 overflow-hidden bg-[#1a1a19]`}
          >
            <img
              src={item.image}
              alt={item.alt}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025] motion-reduce:transition-none"
            />
            <ImageShutter />
            <span
              data-directional-wash
              aria-hidden="true"
              className="directional-wash bg-[var(--accent)]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-black/20" />
            <FrameRegister
              index={String(index + 1).padStart(2, "0")}
              label={`${item.category} / ${item.year}`}
              quiet
            />
            {featuredStoryRoutes[item.id] ? (
              <Link
                to={`/projects/${featuredStoryRoutes[item.id]}`}
                data-cursor-label="Read story"
                className="absolute inset-0 z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-white"
                aria-label={`Read the ${item.title} case study`}
              />
            ) : (
              <button
                type="button"
                onClick={() => onOpen(item.id)}
                data-cursor-label="View"
                className="absolute inset-0 z-10 cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-white"
                aria-label={`View ${item.title}`}
              />
            )}
            <figcaption className="pointer-events-none absolute inset-x-6 bottom-6 z-20 flex items-end justify-between gap-5 pl-5 md:inset-x-8 md:bottom-8 md:pl-6">
              <div>
                <span className={eyebrow}>
                  {item.category} / {item.year}
                </span>
                <h3 className="mt-3 max-w-2xl font-display text-[clamp(36px,5vw,76px)] leading-[.9] tracking-[-.05em]">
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
  index,
  onPlay,
  onView,
}: {
  item: Project;
  index: number;
  onPlay?: () => void;
  onView?: () => void;
}) {
  const layouts = [
    "col-span-2 md:col-span-5 md:row-span-2",
    "col-span-1 md:col-span-3 md:row-span-2",
    "col-span-1 md:col-span-4 md:row-span-2",
    "col-span-2 md:col-span-4 md:row-span-2",
    "col-span-1 md:col-span-3 md:row-span-2",
    "col-span-1 md:col-span-5 md:row-span-2",
    "col-span-2 md:col-span-6 md:row-span-3",
    "col-span-2 md:col-span-6 md:row-span-3",
  ];
  const action = onPlay ?? onView;
  return (
    <figure
      className={`${layouts[index % layouts.length] ?? layouts[0]} archive-tile group relative m-0 min-h-[270px] overflow-hidden bg-[#222] sm:min-h-[340px] md:min-h-0`}
    >
      <img
        src={item.image}
        alt={item.alt}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover transition-transform duration-700 ease-out md:group-hover:scale-[1.025]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
      {action && (
        <button
          type="button"
          onClick={action}
          data-cursor-label="View"
          className={`absolute inset-0 z-10 ${onPlay ? "cursor-pointer" : "cursor-zoom-in"}`}
          aria-label={`${onPlay ? "Play" : "View"} ${item.title}`}
        >
          {onPlay && (
            <span className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/70 bg-black/20 backdrop-blur-sm transition group-hover:scale-110 group-hover:bg-white group-hover:text-black">
              <Play size={16} fill="currentColor" />
            </span>
          )}
        </button>
      )}
      <figcaption className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex items-end justify-between md:inset-x-5 md:bottom-5">
        <div>
          <span className="text-[11px] uppercase tracking-[.13em] text-white/75">
            {item.category}
          </span>
          <h3 className="mt-1 max-w-28 font-display text-xl leading-none md:mt-2 md:max-w-none md:text-3xl">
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
    "min-h-12 w-full border-b border-white/25 bg-transparent py-3 text-sm text-white outline-none transition-colors placeholder:text-[#66625c] focus:border-[var(--accent)]";
  const labelClass =
    "text-[10px] font-medium uppercase tracking-[.16em] text-[#aaa69d]";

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

    setStatus("Your email application is opening with the project details.");
    window.location.href = `mailto:camarashawnjames@gmail.com?subject=${subject}&body=${body}`;
  };

  return (
    <section
      id="inquiry"
      className="relative overflow-hidden border-b border-white/15 bg-[#181311] py-20 md:py-28"
    >
      <div aria-hidden="true" className="absolute -right-24 -top-24 size-[420px] rounded-full border border-[var(--accent)]/30" />
      <div aria-hidden="true" className="absolute -right-8 top-16 size-52 rounded-full border border-white/10" />
      <div className={`${wrap} relative grid gap-14 md:grid-cols-[.8fr_1.2fr] md:gap-24`}>
        <div data-reveal-group>
          <span data-reveal-item className={eyebrow}>
            Start a project
          </span>
          <h2
            data-motion-text="words"
            aria-label="Tell me what you want to make."
            className="mt-5 max-w-xl font-display text-[clamp(48px,6.7vw,96px)] leading-[.9] tracking-[-.055em]"
          >
            <MotionWords text="Tell me what you want to make." />
          </h2>
          <p data-reveal-item className="mt-7 max-w-md text-sm leading-7 text-[#b7b0a8]">
            Share the format, timing, location, and expected deliverables. The
            form prepares a complete email in your default mail application.
          </p>
          <div data-reveal-item className="mt-10 flex items-center gap-5 text-[10px] uppercase tracking-[.16em] text-[#918b82]">
            <span className="grid size-11 place-items-center rounded-full border border-[var(--accent)] text-[var(--accent)]">
              01
            </span>
            Quezon City / Available for freelance work
          </div>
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
          <div className="flex flex-col items-start gap-4 md:col-span-2 md:flex-row md:items-center md:justify-between">
            <button
              type="submit"
              data-magnetic
              className={`${button} frame-button bg-[var(--paper)] text-[var(--ink)]`}
            >
              Prepare inquiry <ArrowUpRight size={15} />
            </button>
            <p aria-live="polite" className="text-xs text-[#aaa69d]">
              {status}
            </p>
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
          <p className="mt-4 font-display italic text-[#79766f]">
            Photography, video, editing, and design.
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-2 break-words text-xs text-[#aaa69d]">
          <span className={eyebrow}>Contact</span>
          <a href="mailto:camarashawnjames@gmail.com">
            camarashawnjames@gmail.com
          </a>
          <a href="mailto:aghimuanfilms@gmail.com">aghimuanfilms@gmail.com</a>
          <a href="tel:+639995606454">+63 999 560 6454</a>
        </div>
        <div className="flex flex-col gap-2 text-xs text-[#aaa69d]">
          <span className={eyebrow}>Location</span>
          <span>Quezon City, Philippines</span>
          <span>Available for freelance work</span>
        </div>
        <div>
          <span className={eyebrow}>Links</span>
          <div className="mt-4 flex flex-col items-start gap-3 text-xs text-[#aaa69d]">
            {socials.map(([label, href]) => (
              <a
                key={label}
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noreferrer" : undefined}
                className="hover:text-white"
              >
                {label}
              </a>
            ))}
            <a href={cv} download className="hover:text-white">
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
        className={`${wrap} flex justify-between border-t border-white/15 py-4 text-[9px] uppercase tracking-[.12em] text-[#aaa69d]`}
      >
        <span>© {new Date().getFullYear()} Aghimuan Creatives</span>
        <span>Quezon City, Philippines</span>
      </div>
    </footer>
  );
}
