import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    aghimuanLenis?: Lenis;
  }
}

export function useCinematicMotion() {
  const { pathname } = useLocation();
  const [reduceMotion, setReduceMotion] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;

    const coarsePointer = matchMedia("(pointer: coarse)").matches;
    const cleanups: Array<() => void> = [];
    let active = true;
    let lenis: Lenis | undefined;
    let ticker: ((time: number) => void) | undefined;

    if (!coarsePointer) {
      lenis = new Lenis({
        lerp: 0.18,
        smoothWheel: true,
        wheelMultiplier: 1,
      });
      lenis.on("scroll", ScrollTrigger.update);
      window.aghimuanLenis = lenis;
      ticker = (time) => lenis?.raf(time * 1000);
      gsap.ticker.add(ticker);
    }

    let context: ReturnType<typeof gsap.context> | undefined;
    let refreshFrame: number | undefined;
    const refresh = () => active && ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh);

    const setupFrame = requestAnimationFrame(() => {
      if (!active) return;
      context = gsap.context((motionContext) => {
      const hero = document.querySelector<HTMLElement>("[data-hero]");
      if (hero) {
        const lines = hero.querySelectorAll("[data-hero-line]");
        const copy = hero.querySelectorAll("[data-hero-copy], [data-hero-cta]");
        const media = hero.querySelector("[data-hero-media]");
        const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
        if (lines.length) {
          timeline.fromTo(
            lines,
            { y: 8 },
            { y: 0, duration: 0.46, stagger: 0.045 },
          );
        }
        if (copy.length) {
          timeline.fromTo(
            copy,
            { y: 6 },
            { y: 0, duration: 0.4, stagger: 0.025 },
            0,
          );
        }
        if (media) {
          timeline.fromTo(media, { scale: 0.98 }, { scale: 1, duration: 0.55 }, 0);
        }
      }

      const reveal = (
        trigger: HTMLElement,
        targets: NodeListOf<HTMLElement> | HTMLElement,
        stagger = 0,
      ) => {
        if (targets instanceof NodeList && !targets.length) return;
        // The default toggle action plays once without removing a trigger mid-refresh.
        gsap.fromTo(targets, { y: 8 }, {
          y: 0,
          duration: 0.38,
          stagger,
          ease: "power3.out",
          immediateRender: false,
          scrollTrigger: { trigger, start: "top bottom" },
        });
      };

      gsap.utils.toArray<HTMLElement>("[data-motion-text]").forEach((element) => {
        if (element.dataset.motionText === "words") {
          reveal(element, element.querySelectorAll("[data-motion-word]"), 0.02);
        } else {
          reveal(element, element);
        }
      });

      gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>("[data-reveal-item]");
        if (items.length) reveal(group, items, 0.035);
      });

      gsap.utils.toArray<HTMLElement>("[data-image-reveal]").forEach((figure) => {
        const image = figure.querySelector("img");
        if (!image) return;
        const shutter = figure.querySelector("[data-image-shutter]");
        const timeline = gsap.timeline({
          scrollTrigger: { trigger: figure, start: "top bottom" },
        });
        timeline.fromTo(image, { scale: 0.98 }, {
          scale: 1,
          duration: 0.45,
          ease: "power3.out",
          immediateRender: false,
          clearProps: "transform",
        });
        if (shutter) {
          timeline.fromTo(shutter, { scaleY: 1 }, {
            scaleY: 0,
            duration: 0.4,
            ease: "power3.out",
            immediateRender: false,
          }, 0);
        }
      });

      gsap.utils.toArray<HTMLElement>("[data-story-root]").forEach((story) => {
        const steps = gsap.utils.toArray<HTMLElement>(
          story.querySelectorAll("[data-story-step]"),
        );
        const images = gsap.utils.toArray<HTMLElement>(
          story.querySelectorAll("[data-story-image]"),
        );
        const current = story.querySelector<HTMLElement>("[data-story-current]");
        const title = story.querySelector<HTMLElement>("[data-story-title]");
        let activeIndex = -1;

        const detailImages = images.slice(1);
        if (detailImages.length) gsap.set(detailImages, { scale: 0.98 });

        const activate = (index: number) => motionContext.add(() => {
          if (activeIndex === index) return;
          activeIndex = index;
          const step = steps[index];
          if (!step) return;

          const inactiveImages = detailImages.filter((image) => image !== images[index]);
          if (inactiveImages.length) {
            gsap.to(inactiveImages, {
              autoAlpha: 0,
              scale: 0.98,
              duration: 0.3,
              ease: "power2.out",
              overwrite: true,
            });
          }
          if (index > 0 && images[index]) {
            gsap.to(images[index], {
              autoAlpha: 1,
              scale: 1,
              duration: 0.38,
              ease: "power2.out",
              overwrite: true,
            });
          }

          if (current) current.textContent = step.dataset.storyIndex ?? "01";
          if (title) title.textContent = step.dataset.storyTitleValue ?? "";
          if (step.dataset.storyAccent) {
            gsap.to(story, {
              "--accent": step.dataset.storyAccent,
              duration: 0.45,
              ease: "power2.out",
            });
          }
        });

        activate(0);
        story.classList.add("has-story-motion");
        cleanups.push(() => story.classList.remove("has-story-motion"));
        steps.forEach((step, index) => {
          ScrollTrigger.create({
            trigger: step,
            start: "top 58%",
            end: "bottom 42%",
            onEnter: () => activate(index),
            onEnterBack: () => activate(index),
          });
        });
      });

      if (!coarsePointer) {
        gsap.utils.toArray<HTMLElement>("[data-directional-card]").forEach((card) => {
          const wash = card.querySelector<HTMLElement>("[data-directional-wash]");
          if (!wash) return;

          const edge = (event: PointerEvent) => {
            const rect = card.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width - 0.5;
            const y = (event.clientY - rect.top) / rect.height - 0.5;
            if (Math.abs(x) > Math.abs(y)) {
              return { xPercent: x > 0 ? 105 : -105, yPercent: 0 };
            }
            return { xPercent: 0, yPercent: y > 0 ? 105 : -105 };
          };
          const enter = (event: PointerEvent) => {
            const from = edge(event);
            gsap.killTweensOf(wash);
            gsap.set(wash, { ...from, autoAlpha: 0 });
            gsap.to(wash, {
              xPercent: 0,
              yPercent: 0,
              autoAlpha: 0.22,
              duration: 0.4,
              ease: "power3.out",
            });
          };
          const leave = (event: PointerEvent) => {
            gsap.to(wash, {
              ...edge(event),
              autoAlpha: 0,
              duration: 0.34,
              ease: "power3.inOut",
              overwrite: true,
            });
          };
          card.addEventListener("pointerenter", enter);
          card.addEventListener("pointerleave", leave);
          cleanups.push(() => {
            card.removeEventListener("pointerenter", enter);
            card.removeEventListener("pointerleave", leave);
          });
        });

        gsap.utils.toArray<HTMLElement>("[data-mouse-parallax]").forEach((area) => {
          const layers = gsap.utils.toArray<HTMLElement>(
            area.querySelectorAll("[data-mouse-depth]"),
          );
          if (!layers.length) return;
          const movers = layers.map((layer) => ({
            layer,
            depth: Number(layer.dataset.mouseDepth ?? 1),
            xTo: gsap.quickTo(layer, "x", { duration: 0.8, ease: "power3.out" }),
            yTo: gsap.quickTo(layer, "y", { duration: 0.8, ease: "power3.out" }),
          }));
          const move = (event: PointerEvent) => {
            const rect = area.getBoundingClientRect();
            const x = (event.clientX - rect.left) / rect.width - 0.5;
            const y = (event.clientY - rect.top) / rect.height - 0.5;
            movers.forEach(({ depth, xTo, yTo }) => {
              xTo(x * 18 * depth);
              yTo(y * 12 * depth);
            });
          };
          const leave = () => {
            movers.forEach(({ xTo, yTo }) => {
              xTo(0);
              yTo(0);
            });
          };
          area.addEventListener("pointermove", move, { passive: true });
          area.addEventListener("pointerleave", leave);
          cleanups.push(() => {
            area.removeEventListener("pointermove", move);
            area.removeEventListener("pointerleave", leave);
          });
        });

        gsap.utils.toArray<HTMLElement>("[data-magnetic]").forEach((element) => {
          const xTo = gsap.quickTo(element, "x", { duration: 0.45, ease: "power3.out" });
          const yTo = gsap.quickTo(element, "y", { duration: 0.45, ease: "power3.out" });
          const move = (event: PointerEvent) => {
            const rect = element.getBoundingClientRect();
            xTo((event.clientX - rect.left - rect.width / 2) * 0.14);
            yTo((event.clientY - rect.top - rect.height / 2) * 0.14);
          };
          const leave = () => {
            xTo(0);
            yTo(0);
          };
          element.addEventListener("pointermove", move);
          element.addEventListener("pointerleave", leave);
          cleanups.push(() => {
            element.removeEventListener("pointermove", move);
            element.removeEventListener("pointerleave", leave);
          });
        });
      }
      });
      refreshFrame = requestAnimationFrame(refresh);
    });

    return () => {
      active = false;
      cancelAnimationFrame(setupFrame);
      if (refreshFrame !== undefined) cancelAnimationFrame(refreshFrame);
      window.removeEventListener("load", refresh);
      if (ticker) gsap.ticker.remove(ticker);
      if (window.aghimuanLenis === lenis) delete window.aghimuanLenis;
      lenis?.destroy();
      cleanups.forEach((cleanup) => cleanup());
      context?.revert();
    };
  }, [pathname, reduceMotion]);
}
