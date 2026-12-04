import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const LENIS_OPTIONS = {
  duration: 1.6,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  orientation: "vertical",
  gestureOrientation: "vertical",
  smoothWheel: true,
  wheelMultiplier: 1,
  touchMultiplier: 2,
};

/**
 * Lenis smooth scrolling synced with GSAP ScrollTrigger.
 * Avoids DOM transforms so CSS `position: sticky` and Framer Motion `useScroll`
 * work smoothly on every viewport (including Windows touch-capable laptops).
 */
const GsapSmoothWrapper = ({ children }) => {
  const wrapperRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let lenis = null;
    let raf = null;

    if (!prefersReducedMotion) {
      lenis = new Lenis(LENIS_OPTIONS);
      lenis.on("scroll", ScrollTrigger.update);

      raf = (time) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }

    const handleAnchorClick = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      const element = document.querySelector(href);
      if (!(element instanceof HTMLElement)) return;
      event.preventDefault();

      if (lenis) {
        lenis.scrollTo(element);
      } else {
        element.scrollIntoView({
          behavior: prefersReducedMotion ? "instant" : "smooth",
        });
      }
    };

    document.addEventListener("click", handleAnchorClick);

    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-gsap="reveal"]').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 44, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: el,
              start: "top 86%",
              once: true,
            },
          }
        );
      });

      gsap.utils.toArray('[data-gsap="stagger-group"]').forEach((group) => {
        const items = group.querySelectorAll('[data-gsap="stagger-item"]');
        if (!items.length) return;
        gsap.fromTo(
          items,
          { y: 36, opacity: 0, scale: 0.96 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.7,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: group,
              start: "top 84%",
              once: true,
            },
          }
        );
      });

      gsap.utils.toArray('[data-gsap="btn-pop"]').forEach((btn) => {
        gsap.fromTo(
          btn,
          { y: 20, scale: 0.92, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.65,
            ease: "back.out(1.6)",
            clearProps: "transform",
            scrollTrigger: {
              trigger: btn,
              start: "top 90%",
              once: true,
            },
          }
        );
      });
    }, wrapperRef);

    const refreshTimer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 600);

    return () => {
      clearTimeout(refreshTimer);
      document.removeEventListener("click", handleAnchorClick);
      if (raf) gsap.ticker.remove(raf);
      if (lenis) lenis.destroy();
      ctx.revert();
    };
  }, []);

  return <div ref={wrapperRef}>{children}</div>;
};

export default GsapSmoothWrapper;
