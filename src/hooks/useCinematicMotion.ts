import { useEffect } from "react";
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

const revealFrom = {
  y: 22,
  opacity: 0,
};

export function useCinematicMotion() {
  const { pathname } = useLocation();

  useEffect(() => {
    const root = document.documentElement;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarsePointer = matchMedia("(pointer: coarse)").matches;
    const useSmoothScroll = !reduceMotion && !coarsePointer;
    const cleanups: Array<() => void> = [];
    let active = true;
    let lenis: Lenis | undefined;
    let ticker: ((time: number) => void) | undefined;

    if (!reduceMotion) {
      root.classList.add("has-motion");
    }

    if (useSmoothScroll) {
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
      context = gsap.context(() => {
      if (reduceMotion) {
        gsap.set(
          "[data-hero-line], [data-hero-copy], [data-hero-media], [data-hero-cta], [data-motion-text], [data-reveal], [data-reveal-item], [data-image-reveal]",
          { opacity: 1, clearProps: "all" },
        );
        return;
      }

      const hero = document.querySelector<HTMLElement>("[data-hero]");
      if (hero) {
        const heroTimeline = gsap.timeline({ defaults: { ease: "power4.out" } });
        heroTimeline
          .fromTo(
            hero.querySelectorAll("[data-hero-line]"),
            { yPercent: 112, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 1.05, stagger: 0.1 },
          )
          .fromTo(
            hero.querySelector("[data-hero-media]"),
            { y: 34, scale: 1.035, opacity: 0 },
            { y: 0, scale: 1, opacity: 1, duration: 1.15 },
            0.08,
          )
          .fromTo(
            hero.querySelectorAll("[data-hero-copy]"),
            { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.8, stagger: 0.08 },
            0.42,
          )
          .fromTo(
            hero.querySelectorAll("[data-hero-cta]"),
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.75, stagger: 0.06 },
            0.62,
          );
      }

      gsap.utils
        .toArray<HTMLElement>("[data-motion-text='words']")
        .forEach((element) => {
          const words = element.querySelectorAll<HTMLElement>("[data-motion-word]");
          gsap.set(element, { opacity: 1 });
          if (!words.length) return;
          gsap.fromTo(
            words,
            { yPercent: 112, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.84,
              ease: "power4.out",
              stagger: 0.035,
              scrollTrigger: {
                trigger: element,
                start: "top 86%",
                once: true,
              },
            },
          );
        });

      gsap.utils
        .toArray<HTMLElement>("[data-motion-text]:not([data-motion-text='words'])")
        .forEach((element) => {
        gsap.fromTo(element, revealFrom, {
          y: 0,
          opacity: 1,
          duration: 0.72,
          ease: "power4.out",
          scrollTrigger: {
            trigger: element,
            start: "top 84%",
            once: true,
          },
        });
        });

      gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
        const items = group.querySelectorAll("[data-reveal-item]");
        if (!items.length) return;
        gsap.fromTo(items, revealFrom, {
          y: 0,
          opacity: 1,
          duration: 0.68,
          ease: "power4.out",
          stagger: 0.045,
          scrollTrigger: {
            trigger: group,
            start: "top 82%",
            once: true,
          },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-image-reveal]").forEach((figure) => {
        const image = figure.querySelector("img");
        const shutter = figure.querySelector<HTMLElement>("[data-image-shutter]");
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: figure,
            start: "top 86%",
            once: true,
          },
        });
        timeline.fromTo(
          figure,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.76,
            ease: "power4.out",
          },
        );
        if (image) {
          timeline.fromTo(
            image,
            { scale: 1.07 },
            { scale: 1, duration: 0.9, ease: "power4.out" },
            0,
          );
        }
        if (shutter) {
          timeline.fromTo(
            shutter,
            { scaleY: 1 },
            {
              scaleY: 0,
              duration: 0.82,
              ease: "power4.inOut",
            },
            0.04,
          );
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

        if (images.length) {
          gsap.set(images, { autoAlpha: 0, scale: 1.025 });
          const firstImage = images[0];
          if (firstImage) gsap.set(firstImage, { autoAlpha: 1, scale: 1 });
        }

        const activate = (index: number) => {
          if (activeIndex === index) return;
          activeIndex = index;
          const step = steps[index];
          if (!step) return;

          if (images.length) {
            gsap.to(images, {
              autoAlpha: 0,
              duration: 0.42,
              ease: "power2.out",
              overwrite: true,
            });
            if (images[index]) {
              gsap.fromTo(
                images[index],
                { autoAlpha: 0, scale: 1.025 },
                {
                  autoAlpha: 1,
                  scale: 1,
                  duration: 0.72,
                  ease: "power3.out",
                  overwrite: true,
                },
              );
            }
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
        };

        activate(0);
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

      if (matchMedia("(min-width: 1024px) and (pointer: fine)").matches) {
        gsap.utils.toArray<HTMLElement>("[data-parallax-image]").forEach((image) => {
          const section =
            image.closest<HTMLElement>("[data-parallax-section]") ?? image;
          const speed = Number(image.dataset.parallaxSpeed ?? 0.09);
          gsap.fromTo(
            image,
            { yPercent: -speed * 50 },
            {
              yPercent: speed * 50,
              ease: "none",
              scrollTrigger: {
                trigger: section,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.25,
                invalidateOnRefresh: true,
              },
            },
          );
        });
      }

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

        const dot = document.querySelector<HTMLElement>("[data-cursor-dot]");
        const cursor = document.querySelector<HTMLElement>("[data-cursor]");
        const cursorCopy = cursor?.querySelector<HTMLElement>("[data-cursor-copy]");
        if (dot && cursor) {
          cursor.classList.remove("is-active");
          if (cursorCopy) cursorCopy.textContent = "";
          gsap.killTweensOf([dot, cursor]);
          gsap.set([dot, cursor], { autoAlpha: 0 });
          const xTo = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3.out" });
          const yTo = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3.out" });
          const move = (event: PointerEvent) => {
            if (
              event.clientX <= 1 ||
              event.clientY <= 1 ||
              event.clientX >= window.innerWidth - 1 ||
              event.clientY >= window.innerHeight - 1
            ) {
              gsap.set([dot, cursor], { autoAlpha: 0 });
              return;
            }
            gsap.set(dot, { x: event.clientX, y: event.clientY, autoAlpha: 1 });
            xTo(event.clientX);
            yTo(event.clientY);
            gsap.to(cursor, { autoAlpha: 1, duration: 0.2, overwrite: true });
          };
          const hide = () => gsap.set([dot, cursor], { autoAlpha: 0 });
          document.addEventListener("pointermove", move, { passive: true });
          window.addEventListener("blur", hide);
          document.addEventListener("mouseleave", hide);
          cleanups.push(() => {
            document.removeEventListener("pointermove", move);
            window.removeEventListener("blur", hide);
            document.removeEventListener("mouseleave", hide);
            cursor.classList.remove("is-active");
            if (cursorCopy) cursorCopy.textContent = "";
            gsap.killTweensOf([dot, cursor]);
            gsap.set([dot, cursor], { autoAlpha: 0 });
          });

          document.querySelectorAll<HTMLElement>("[data-cursor-label]").forEach((target) => {
            const enter = () => {
              if (cursorCopy) cursorCopy.textContent = target.dataset.cursorLabel ?? "View";
              cursor.classList.add("is-active");
              gsap.to(cursor, { scale: 1.55, duration: 0.35, ease: "power3.out" });
            };
            const leave = () => {
              if (cursorCopy) cursorCopy.textContent = "";
              cursor.classList.remove("is-active");
              gsap.to(cursor, { scale: 1, duration: 0.35, ease: "power3.out" });
            };
            target.addEventListener("pointerenter", enter);
            target.addEventListener("pointerleave", leave);
            cleanups.push(() => {
              target.removeEventListener("pointerenter", enter);
              target.removeEventListener("pointerleave", leave);
            });
          });
        }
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
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      root.classList.remove("has-motion");
    };
  }, [pathname]);
}
