"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import type { PortfolioContent } from "@/data/content";
import type { ResolvedMedia } from "@/lib/media";
import {
  DEFAULT_LANDMARKS,
  type SceneLandmarks,
} from "@/lib/sceneTimeline";
import type { ParticleShapeId } from "./scene/proceduralTextures";
import { ArcticWebGLFallback } from "./scene/ArcticWebGLFallback";
import { Hud } from "./Hud";
import { Navbar } from "./Navbar";
import { Hero } from "./Hero";
import { TransitionBand } from "./TransitionBand";
import { Projects } from "./Projects";
import { About } from "./About";
import { EducationSkills } from "./EducationSkills";
import { Socials } from "./Socials";
import { Contact } from "./Contact";
import { Footer } from "./Footer";

const DynamicSceneCanvas = dynamic(
  () => import("./scene/SceneCanvas").then((mod) => mod.SceneCanvas),
  {
    ssr: false,
    loading: () => <ArcticWebGLFallback />,
  }
);

interface PortfolioClientProps {
  content: PortfolioContent;
  media: ResolvedMedia;
}

const SECTION_IDS = ["home", "work", "about", "skills", "socials", "contact"];

export function PortfolioClient({ content, media }: PortfolioClientProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef<number>(0);
  const landmarksRef = useRef<SceneLandmarks>({ ...DEFAULT_LANDMARKS });
  const lenisRef = useRef<Lenis | null>(null);

  const [activeSection, setActiveSection] = useState<string>("home");
  const [activeStageIndex, setActiveStageIndex] = useState<number>(0);
  const [activeProjectIndex, setActiveProjectIndex] = useState<number>(0);
  const [activeLogoShape, setActiveLogoShape] = useState<ParticleShapeId>("r");

  const measureLandmarks = useCallback(() => {
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const getPos = (id: string, fallback: number) => {
      const el = document.getElementById(id);
      if (!el) return fallback;
      return Math.max(0, Math.min(1, el.offsetTop / maxScroll));
    };

    landmarksRef.current = {
      home: 0,
      transition: getPos("transition", DEFAULT_LANDMARKS.transition),
      work: getPos("work", DEFAULT_LANDMARKS.work),
      about: getPos("about", DEFAULT_LANDMARKS.about),
      skills: getPos("skills", DEFAULT_LANDMARKS.skills),
      socials: getPos("socials", DEFAULT_LANDMARKS.socials),
      contact: getPos("contact", DEFAULT_LANDMARKS.contact),
    };
  }, []);

  const scrollToSection = useCallback((id: string) => {
    const navKey = id === "socials" ? "contact" : id;
    setActiveSection(navKey);
    const target = document.getElementById(id);
    if (!target) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (lenisRef.current && !reduced) {
      lenisRef.current.scrollTo(target, {
        duration: 1.6,
        easing: (t) => 1 - Math.pow(1 - t, 3),
      });
    } else {
      target.scrollIntoView({ behavior: "auto" });
    }
  }, []);

  // Section scroll-spy for Navbar active indicator
  useEffect(() => {
    const sections = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (sections.length === 0) return;

    const ratios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.intersectionRatio);
        }

        const nearBottom =
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 60;
        if (nearBottom) {
          setActiveSection("contact");
          return;
        }

        let bestId = "";
        let bestRatio = -1;
        for (const id of SECTION_IDS) {
          const r = ratios.get(id) ?? 0;
          if (r > bestRatio) {
            bestRatio = r;
            bestId = id;
          }
        }
        if (bestRatio > 0 && bestId) {
          setActiveSection(bestId === "socials" ? "contact" : bestId);
        }
      },
      {
        rootMargin: "-15% 0px -35% 0px",
        threshold: [0, 0.15, 0.35, 0.6],
      }
    );

    for (const s of sections) observer.observe(s);

    const onScrollTopBottom = () => {
      if (window.scrollY < 40) {
        setActiveSection("home");
      } else if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 60
      ) {
        setActiveSection("contact");
      }
    };

    window.addEventListener("scroll", onScrollTopBottom, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScrollTopBottom);
    };
  }, []);

  // GSAP + ScrollTrigger (scrub ~1.2) + Lenis (lerp ~0.085) + damped scrollProgressRef
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncScrollValue = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      scrollProgressRef.current = Math.max(
        0,
        Math.min(1, window.scrollY / maxScroll)
      );
    };

    measureLandmarks();
    syncScrollValue();

    let lenis: Lenis | null = null;
    let tickerFn: ((time: number) => void) | null = null;

    if (!reducedMq.matches) {
      lenis = new Lenis({
        lerp: 0.085,
        smoothWheel: true,
      });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);

      tickerFn = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);
    }

    const cleanups: Array<() => void> = [];

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: document.documentElement,
        start: "top top",
        end: "bottom bottom",
        scrub: 1.2,
        onRefresh: () => {
          measureLandmarks();
          syncScrollValue();
        },
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
        },
      });

      if (reducedMq.matches) {
        return;
      }

      // 1. Page Entrance: Nav, Hero blurb, label, headline lines, subtext, CTA
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.fromTo(
        "[data-nav-pill]",
        { y: -14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.06,
          clearProps: "transform,opacity",
        },
        0
      )
        .fromTo(
          "[data-hero-blurb]",
          { y: 12, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            clearProps: "transform,opacity",
          },
          0.1
        )
        .fromTo(
          "[data-hero-label]",
          { y: 10, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            clearProps: "transform,opacity",
          },
          0.12
        )
        .fromTo(
          "[data-hero-line]",
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.72,
            stagger: 0.1,
            clearProps: "transform,opacity",
          },
          0.18
        )
        .fromTo(
          "[data-hero-sub]",
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            clearProps: "transform,opacity",
          },
          0.34
        )
        .fromTo(
          "[data-hero-cta]",
          { y: 14, scale: 0.96, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.55,
            clearProps: "transform,opacity",
          },
          0.42
        );

      // 2. Hero soft scroll fade/blur as transition begins
      const heroBlock = document.querySelector<HTMLElement>("[data-hero-block]");
      const transEl = document.getElementById("transition");
      if (heroBlock && transEl) {
        gsap.fromTo(
          heroBlock,
          { opacity: 1, filter: "blur(0px)" },
          {
            opacity: 0.2,
            filter: "blur(8px)",
            ease: "none",
            immediateRender: false,
            scrollTrigger: {
              trigger: transEl,
              start: "top 95%",
              end: "bottom 45%",
              scrub: 0.6,
            },
          }
        );
      }

      // 3. Section eyebrows & titles stagger
      gsap.utils.toArray<HTMLElement>("[data-section-eyebrow]").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 12, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            ease: "power2.out",
            immediateRender: false,
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: el,
              start: "top 92%",
              once: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-section-title]").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: "power3.out",
            immediateRender: false,
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: el,
              start: "top 92%",
              once: true,
            },
          }
        );
      });

      // 4. Cards eased slide + fade (scrub-linked settle with guaranteed opacity 1)
      gsap.utils.toArray<HTMLElement>("[data-reveal-card]").forEach((card) => {
        gsap.fromTo(
          card,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            ease: "power2.out",
            immediateRender: false,
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: card,
              start: "top 95%",
              end: "top 72%",
              scrub: 0.5,
            },
          }
        );
      });

      const skillChips = gsap.utils.toArray<HTMLElement>("[data-skill-chip]");
      if (skillChips.length > 0) {
        gsap.fromTo(
          skillChips,
          { y: 10, scale: 0.95, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.45,
            stagger: 0.04,
            ease: "power2.out",
            immediateRender: false,
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: skillChips[0],
              start: "top 92%",
              once: true,
            },
          }
        );
      }

      // 5. About portrait clip-mask + word light-up
      const aboutFrame = document.querySelector<HTMLElement>("[data-about-frame]");
      if (aboutFrame) {
        gsap.fromTo(
          aboutFrame,
          { clipPath: "inset(8% 0% 8% 0% round 0.75rem)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 0.75rem)",
            duration: 0.8,
            ease: "power3.out",
            immediateRender: false,
            clearProps: "clipPath",
            scrollTrigger: {
              trigger: aboutFrame,
              start: "top 90%",
              once: true,
            },
          }
        );
      }

      const aboutWords = gsap.utils.toArray<HTMLElement>("[data-about-word]");
      const aboutPara = document.querySelector<HTMLElement>("[data-about-paragraph]");
      if (aboutWords.length > 0 && aboutPara) {
        gsap.fromTo(
          aboutWords,
          { opacity: 0.35 },
          {
            opacity: 1,
            stagger: 0.035,
            ease: "none",
            immediateRender: false,
            scrollTrigger: {
              trigger: aboutPara,
              start: "top 88%",
              end: "center 52%",
              scrub: 0.45,
            },
          }
        );
      }

      // 6. Contact lines + Footer entrance
      const contactLines = gsap.utils.toArray<HTMLElement>("[data-contact-line]");
      if (contactLines.length > 0) {
        gsap.fromTo(
          contactLines,
          { yPercent: 100, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.1,
            ease: "power3.out",
            immediateRender: false,
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: contactLines[0],
              start: "top 92%",
              once: true,
            },
          }
        );
      }

      const footer = document.querySelector<HTMLElement>("[data-footer]");
      if (footer) {
        gsap.fromTo(
          footer,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            ease: "power2.out",
            immediateRender: false,
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: footer,
              start: "top 98%",
              once: true,
            },
          }
        );
      }

      // 7. Magnetic CTAs on desktop fine pointers
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        gsap.utils.toArray<HTMLElement>("[data-magnetic]").forEach((btn) => {
          const moveX = gsap.quickTo(btn, "x", { duration: 0.3, ease: "power3.out" });
          const moveY = gsap.quickTo(btn, "y", { duration: 0.3, ease: "power3.out" });
          const onMove = (e: MouseEvent) => {
            const rect = btn.getBoundingClientRect();
            const dx = e.clientX - rect.left - rect.width / 2;
            const dy = e.clientY - rect.top - rect.height / 2;
            moveX(Math.max(-10, Math.min(10, dx * 0.2)));
            moveY(Math.max(-8, Math.min(8, dy * 0.2)));
          };
          const onLeave = () => {
            moveX(0);
            moveY(0);
          };
          btn.addEventListener("mousemove", onMove);
          btn.addEventListener("mouseleave", onLeave);
          cleanups.push(() => {
            btn.removeEventListener("mousemove", onMove);
            btn.removeEventListener("mouseleave", onLeave);
          });
        });
      }
    }, rootRef);

    const onResize = () => {
      measureLandmarks();
      syncScrollValue();
      ScrollTrigger.refresh();
    };
    window.addEventListener("resize", onResize);

    let rafId = requestAnimationFrame(() => {
      measureLandmarks();
      ScrollTrigger.refresh();
    });
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        rafId = requestAnimationFrame(() => {
          measureLandmarks();
          ScrollTrigger.refresh();
        });
      });
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      cleanups.forEach((fn) => fn());
      ctx.revert();
      if (tickerFn) gsap.ticker.remove(tickerFn);
      if (lenis) {
        lenis.destroy();
        lenisRef.current = null;
      }
    };
  }, [measureLandmarks]);

  const activeProject =
    content.projects[activeProjectIndex % content.projects.length] ??
    content.projects[0];

  return (
    <div ref={rootRef} className="relative min-h-screen text-text-white">
      <DynamicSceneCanvas
        scrollProgressRef={scrollProgressRef}
        landmarksRef={landmarksRef}
        activeProject={activeProject}
        activeLogoShape={activeLogoShape}
        heightmapSrc={media.heightmapSrc}
        iceTextures={media.iceTextures}
        terrainTextures={media.terrainTextures}
        onStageChange={setActiveStageIndex}
      />

      <Hud activeStageIndex={activeStageIndex} />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-hud focus:border focus:border-[#171717] focus:bg-lemon focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:font-semibold focus:text-[#171717]"
      >
        Skip to content
      </a>

      <Navbar
        wordmark={content.person.wordmark}
        copyrightLine={content.person.copyrightLine}
        items={content.nav}
        activeSection={activeSection}
        onNavigate={scrollToSection}
      />

      <main id="main-content" className="relative z-20">
        <Hero
          introBlurb={content.person.introBlurb}
          headlineLines={content.person.headlineLines}
          subheadline={content.person.heroSub}
          ctaLabel={content.person.heroCta}
          onCtaClick={() => scrollToSection("work")}
        />

        <TransitionBand />

        <Projects
          projects={content.projects}
          activeProjectIndex={activeProjectIndex}
          onChangeActiveProject={setActiveProjectIndex}
          projectScreenshots={media.projectScreenshots}
        />

        <About
          about={content.about}
          photoPlaceholder={content.person.photo}
          photoSrc={media.photoSrc}
        />

        <EducationSkills data={content.educationSkills} />

        <Socials
          items={content.socialsCarousel}
          activeShape={activeLogoShape}
          onChangeShape={setActiveLogoShape}
        />

        <Contact contact={content.contact} links={content.links} />
      </main>

      <div className="relative z-20">
        <Footer
          name={content.footer.copyrightName}
          year={content.footer.year}
          onBackToTop={() => scrollToSection("home")}
        />
      </div>
    </div>
  );
}
