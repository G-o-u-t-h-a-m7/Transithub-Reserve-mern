import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BusFront,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Heart,
  LayoutGrid,
  MapPin,
  Send,
  Star,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/useAuth";
import {
  HERO_SLIDES,
  RAIL_THUMBNAILS,
  formatFare,
  formatShortDate,
  getCoachVisual,
} from "@/lib/transitVisuals";
import api from "@/services/api";
import socket from "@/services/socket";
import AnimatedCounter from "@/components/AnimatedCounter";
import ScheduleDetailOverlay from "@/components/ScheduleDetailOverlay";
import VolumetricClouds from "@/components/VolumetricClouds";

const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const formatDateChip = (date) =>
  date
    ? date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : null;

const DashBoard = () => {
  const { user, socketStatus, recentEvents } = useAuth();
  const isAdmin = user?.role === "admin";

  // Live API Data
  const [counts, setCounts] = useState({ buses: 0, routes: 0, schedules: 0 });
  const [schedules, setSchedules] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  // Hero Slides & Misty Wipe State
  const [activeSlide, setActiveSlide] = useState(0);
  const [outgoingSlide, setOutgoingSlide] = useState(null);
  const [wipeProgress, setWipeProgress] = useState(1);
  const [captionReady, setCaptionReady] = useState(false);
  const [introReady, setIntroReady] = useState(false);
  const [heroPaused, setHeroPaused] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1440
  );
  const [viewportHeight, setViewportHeight] = useState(() =>
    typeof window !== "undefined" ? window.innerHeight : 900
  );

  // Refs for GPU rAF choreography
  const heroRef = useRef(null);
  const slideStackRef = useRef(null);
  const cloudBankRef = useRef(null);
  const cloudTopRef = useRef(null);
  const railRef = useRef(null);
  const showcaseRef = useRef(null);
  const searchBarRef = useRef(null);
  const activeSlideRef = useRef(0);
  const pointerShiftRef = useRef({ x: 0, y: 0 });
  const kenBurnsRef = useRef(0);

  // Search Capsule & Popovers
  const [activeField, setActiveField] = useState("corridor");
  const [openPopover, setOpenPopover] = useState(null); // "corridor" | "date" | "type" | "layout" | null
  const [selectedRouteId, setSelectedRouteId] = useState("");
  const [selectedBusType, setSelectedBusType] = useState("");
  const [selectedLayout, setSelectedLayout] = useState("");
  const [dateStart, setDateStart] = useState(null);
  const [dateEnd, setDateEnd] = useState(null);
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Showcase & Detail Flight
  const [showcaseMode, setShowcaseMode] = useState("schedules"); // "schedules" | "buses"
  const [likedIds, setLikedIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("transithub_saved") || "[]");
      return new Set(Array.isArray(saved) ? saved : []);
    } catch {
      return new Set();
    }
  });
  const [detailState, setDetailState] = useState(null); // { item, mode, originRect }

  const loadDashboardData = useCallback(async () => {
    try {
      const [busesRes, routesRes, schedulesRes] = await Promise.all([
        api.get("/api/buses", { params: { page: 1, limit: 12 } }),
        api.get("/api/routes", {
          params: { page: 1, limit: 20, status: "active" },
        }),
        api.get("/api/schedules", { params: { page: 1, limit: 12 } }),
      ]);
      setBuses(busesRes.data?.buses || []);
      setRoutes(routesRes.data?.routes || []);
      setSchedules(schedulesRes.data?.schedules || []);
      setCounts({
        buses: busesRes.data?.pagination?.total ?? busesRes.data?.buses?.length ?? 0,
        routes: routesRes.data?.pagination?.total ?? routesRes.data?.routes?.length ?? 0,
        schedules:
          schedulesRes.data?.pagination?.total ??
          schedulesRes.data?.schedules?.length ??
          0,
      });
    } catch {
      // Retain existing state if API temporarily unavailable
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
    const sync = () => loadDashboardData();
    socket.on("buses:updated", sync);
    socket.on("routes:updated", sync);
    socket.on("schedules:updated", sync);
    return () => {
      socket.off("buses:updated", sync);
      socket.off("routes:updated", sync);
      socket.off("schedules:updated", sync);
    };
  }, [loadDashboardData]);

  // Intro timings: 250ms words, 900ms caption
  useEffect(() => {
    const t1 = window.setTimeout(() => setIntroReady(true), 250);
    const t2 = window.setTimeout(() => setCaptionReady(true), 900);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  // Viewport tracking for concentric ring geometry
  useEffect(() => {
    const onResize = () => {
      setViewportWidth(window.innerWidth);
      setViewportHeight(window.innerHeight);
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Soft misty right-to-left wipe transition (1.25s easeInOutCubic via rAF)
  const goToSlide = useCallback((nextIndex) => {
    if (nextIndex === activeSlideRef.current) return;
    const prev = activeSlideRef.current;
    activeSlideRef.current = nextIndex;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setOutgoingSlide(prev);
    setActiveSlide(nextIndex);
    kenBurnsRef.current = 0;

    if (reduced) {
      setWipeProgress(1);
      setOutgoingSlide(null);
      setCaptionReady(true);
      return;
    }

    setCaptionReady(false);
    setWipeProgress(0);
    const start = performance.now();
    const duration = 1250;
    let rafId = 0;

    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setWipeProgress(easeInOutCubic(t));
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setOutgoingSlide(null);
      }
    };
    rafId = window.requestAnimationFrame(step);

    const captionTimer = window.setTimeout(() => setCaptionReady(true), 650);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(captionTimer);
    };
  }, []);

  // Auto-advance every 5.2s
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || heroPaused || detailState) return undefined;

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        goToSlide((activeSlideRef.current + 1) % HERO_SLIDES.length);
      }
    }, 5200);
    return () => window.clearInterval(timer);
  }, [goToSlide, heroPaused, detailState]);

  // Scroll choreography + Ken Burns + Pointer Parallax
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return undefined;

    let rafScroll = 0;
    const onScroll = () => {
      if (rafScroll) return;
      rafScroll = window.requestAnimationFrame(() => {
        rafScroll = 0;
        const y = window.scrollY;
        const vh = window.innerHeight || 900;

        if (slideStackRef.current) {
          slideStackRef.current.style.transform = `translate3d(0, ${y * 0.42}px, 0)`;
        }
        if (cloudBankRef.current) {
          const scale = 1 + (0.35 * y) / vh;
          cloudBankRef.current.style.transform = `translate3d(0, ${-y * 0.38}px, 0) scale(${scale})`;
        }
        if (cloudTopRef.current) {
          cloudTopRef.current.style.opacity = `${Math.min(1, y / (0.45 * vh))}`;
          cloudTopRef.current.style.transform = `translate3d(0, ${-y * 0.18}px, 0)`;
        }
        if (railRef.current) {
          railRef.current.style.transform = `translate3d(0, ${y * 0.2}px, 0)`;
          railRef.current.style.opacity = `${Math.max(0, 1 - y / (0.5 * vh))}`;
        }
      });
    };

    const onPointerMove = (event) => {
      const nx = (event.clientX / (window.innerWidth || 1) - 0.5) * 2;
      const ny = (event.clientY / (window.innerHeight || 1) - 0.5) * 2;
      pointerShiftRef.current = { x: -nx * 0.6, y: -ny * 0.5 };
    };

    let lastTick = performance.now();
    let rafKb = 0;
    const tickKb = (now) => {
      const dt = (now - lastTick) / 1000;
      lastTick = now;
      kenBurnsRef.current = Math.min(0.042, kenBurnsRef.current + dt * 0.0035);
      const activePhotoEl = heroRef.current?.querySelector("[data-live-photo='true']");
      if (activePhotoEl) {
        const s = 1.04 + kenBurnsRef.current;
        const { x, y } = pointerShiftRef.current;
        activePhotoEl.style.transform = `translate3d(${x}%, ${y}%, 0) scale(${s})`;
      }
      rafKb = window.requestAnimationFrame(tickKb);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    rafKb = window.requestAnimationFrame(tickKb);
    onScroll();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      if (rafScroll) window.cancelAnimationFrame(rafScroll);
      if (rafKb) window.cancelAnimationFrame(rafKb);
    };
  }, []);

  // Close search popovers on outside click / Escape
  useEffect(() => {
    if (!openPopover) return undefined;
    const onPointerDown = (event) => {
      if (!searchBarRef.current?.contains(event.target)) {
        setOpenPopover(null);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpenPopover(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openPopover]);

  const toggleLike = (id) => {
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem("transithub_saved", JSON.stringify([...next]));
      return next;
    });
  };

  // Filtered items for the Showcase Grid
  const filteredItems = useMemo(() => {
    if (showcaseMode === "buses") {
      return buses
        .filter((bus) => {
          if (selectedBusType && bus.busType !== selectedBusType) return false;
          if (selectedLayout && bus.seatLayout?.layoutType !== selectedLayout)
            return false;
          return true;
        })
        .slice(0, 8);
    }

    return schedules
      .filter((sch) => {
        if (selectedRouteId && sch.route?._id !== selectedRouteId) return false;
        if (selectedBusType && sch.bus?.busType !== selectedBusType) return false;
        if (selectedLayout && sch.bus?.seatLayout?.layoutType !== selectedLayout)
          return false;
        if (dateStart) {
          const dep = new Date(sch.departureTime);
          const startDay = new Date(
            dateStart.getFullYear(),
            dateStart.getMonth(),
            dateStart.getDate()
          );
          if (dep < startDay) return false;
          if (dateEnd) {
            const endDay = new Date(
              dateEnd.getFullYear(),
              dateEnd.getMonth(),
              dateEnd.getDate(),
              23,
              59,
              59
            );
            if (dep > endDay) return false;
          }
        }
        return true;
      })
      .slice(0, 8);
  }, [
    buses,
    schedules,
    showcaseMode,
    selectedRouteId,
    selectedBusType,
    selectedLayout,
    dateStart,
    dateEnd,
  ]);

  // Right-rail layout geometry (exact concentric rings & reflow)
  const activeThumbSize = Math.min(190, Math.max(96, viewportWidth * 0.113));
  const inactiveThumbSize = Math.min(92, Math.max(46, viewportWidth * 0.054));
  const thumbGap = Math.max(8, viewportWidth * 0.009);
  const railTop = 74 + viewportHeight * 0.085;
  const railCenterX = viewportWidth * 0.855;

  let yCursor = railTop;
  const thumbLayouts = RAIL_THUMBNAILS.map((item) => {
    const isLit = item.slideIndex === activeSlide;
    const size = isLit ? activeThumbSize : inactiveThumbSize;
    const top = yCursor;
    const left = railCenterX - size / 2;
    const centerY = top + size / 2;
    yCursor += size + thumbGap;
    return { ...item, isLit, size, top, left, centerY };
  });

  const litThumb =
    thumbLayouts.find((t) => t.isLit) || thumbLayouts[thumbLayouts.length - 1];
  const innerRingR = activeThumbSize / 2 + viewportWidth * 0.05;
  const outerRingR = activeThumbSize / 2 + viewportWidth * 0.108;
  const connectorWidth = Math.max(40, viewportWidth * 0.047);
  const connectorLeft = litThumb.left - viewportWidth * 0.008 - connectorWidth;

  // Calendar grid days (Monday first)
  const calendarDays = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7; // Monday=0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    return cells;
  }, [calMonth]);

  const handleDateClick = (day) => {
    if (!day) return;
    if (!dateStart || (dateStart && dateEnd)) {
      setDateStart(day);
      setDateEnd(null);
    } else if (day < dateStart) {
      setDateStart(day);
    } else {
      setDateEnd(day);
      setOpenPopover("type");
      setActiveField("type");
    }
  };

  const openDetailFromCard = (item, event) => {
    const cardEl = event.currentTarget;
    const rect = cardEl.getBoundingClientRect();
    setDetailState({ item, mode: showcaseMode, originRect: rect });
  };

  const selectedRouteObj = routes.find((r) => r._id === selectedRouteId);
  const currentSlideData = HERO_SLIDES[activeSlide];
  const mistOpacity =
    outgoingSlide !== null ? Math.sin(Math.PI * wipeProgress) * 0.95 : 0;

  return (
    <div className="relative w-full">
      {/* HERO: 100vh, min-height 680px, full-bleed */}
      <section
        ref={heroRef}
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative h-screen min-h-[680px] w-full overflow-hidden bg-[#54404a]"
      >
        {/* Slide Stack (lags on scroll) */}
        <div ref={slideStackRef} className="absolute inset-0">
          {HERO_SLIDES.map((slide, index) => {
            const isIncoming = index === activeSlide;
            const isOutgoing = index === outgoingSlide;
            if (!isIncoming && !isOutgoing) return null;

            const isWiping = isIncoming && outgoingSlide !== null;
            const p = wipeProgress;
            const maskStyle = isWiping
              ? {
                  WebkitMaskImage: `linear-gradient(to left, #000 ${Math.max(
                    0,
                    p * 135 - 35
                  )}%, rgba(0,0,0,0.6) ${Math.max(
                    0,
                    p * 135 - 17.5
                  )}%, transparent ${p * 135}%)`,
                  maskImage: `linear-gradient(to left, #000 ${Math.max(
                    0,
                    p * 135 - 35
                  )}%, rgba(0,0,0,0.6) ${Math.max(
                    0,
                    p * 135 - 17.5
                  )}%, transparent ${p * 135}%)`,
                }
              : undefined;

            const photoScale = isWiping
              ? 1.12 - 0.08 * p
              : isOutgoing
                ? 1.04 + 0.05 * p
                : 1.04;
            const photoShiftX = isWiping ? 2 * (1 - p) : isOutgoing ? -2 * p : 0;

            return (
              <div
                key={slide.id}
                style={{
                  zIndex: isIncoming ? 3 : 2,
                  ...maskStyle,
                }}
                className="absolute inset-0 overflow-hidden"
              >
                {/* Photo layer */}
                <div
                  data-live-photo={isIncoming && !isWiping ? "true" : undefined}
                  className="absolute -inset-[3%] bg-cover will-change-transform"
                  style={{
                    backgroundImage: `linear-gradient(135deg, rgba(84,64,74,0.38), rgba(247,217,198,0.18)), url("${slide.photo}")`,
                    backgroundPosition: slide.photoPosition,
                    transform: `translate3d(${photoShiftX}%, 0, 0) scale(${photoScale})`,
                  }}
                />

                {/* Top Mauve Tint */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(84,64,74,0.42) 0%, rgba(84,64,74,0.08) 26%, transparent 46%)",
                  }}
                />

                {/* Giant Gradient-Clipped Frosted-Metal Title */}
                <h1
                  className={`pointer-events-none absolute ${slide.titleLeftClass} ${slide.titleTopClass} ${slide.titleLineHeight} font-urbanist font-bold uppercase tracking-[-0.02em] ${slide.titleSizeClass} max-w-[66vw] sm:whitespace-nowrap`}
                >
                  {slide.titleLines.map((line, lineIdx) => (
                    <span key={lineIdx} className="block">
                      {line.split(" ").map((word, wordIdx) => (
                        <span
                          key={`${lineIdx}-${wordIdx}`}
                          className="mr-[0.22em] inline-block overflow-hidden align-top"
                        >
                          <span
                            className="hero-metal-word"
                            style={{
                              transform: introReady
                                ? "translateY(0)"
                                : "translateY(105%)",
                              transition: `transform 1.15s var(--out) ${(lineIdx * 2 + wordIdx) * 90}ms`,
                            }}
                          >
                            {word}
                          </span>
                        </span>
                      ))}
                    </span>
                  ))}
                </h1>
              </div>
            );
          })}
        </div>

        {/* Soft Misty Wipe Edge Band */}
        {outgoingSlide !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 z-[5] w-[34vw] blur-[10px]"
            style={{
              right: `${wipeProgress * 110 - 17}%`,
              opacity: mistOpacity,
              background:
                "radial-gradient(ellipse at center, rgba(255,236,226,0.75) 0%, transparent 70%)",
            }}
          />
        )}

        {/* Volumetric Screen-Blended Drifting Clouds + Bottom Peach Fade */}
        <VolumetricClouds bankRef={cloudBankRef} topRef={cloudTopRef} />

        {/* Right Rail: Concentric Rings + Thumbnails + Connector + Caption */}
        <div
          ref={railRef}
          className="pointer-events-none absolute inset-0 z-10"
        >
          {/* Two thin concentric rings centered on lit thumbnail */}
          {[innerRingR, outerRingR].map((radius, idx) => (
            <div
              key={idx}
              aria-hidden="true"
              className="absolute rounded-full border-[1.6px] border-white/50 transition-all duration-[900ms]"
              style={{
                transitionTimingFunction: "var(--ease)",
                width: `${radius * 2}px`,
                height: `${radius * 2}px`,
                left: `${railCenterX - radius}px`,
                top: `${litThumb.centerY - radius}px`,
                opacity: introReady ? 1 : 0,
              }}
            />
          ))}

          {/* Three Circular Thumbnails */}
          {thumbLayouts.map((thumb, idx) => (
            <button
              key={thumb.slideIndex}
              type="button"
              onClick={() => goToSlide(thumb.slideIndex)}
              aria-label={`View slide: ${thumb.label}`}
              className="pointer-events-auto absolute overflow-hidden rounded-full border-[3px] border-white/92 shadow-[0_10px_26px_rgba(60,30,30,0.28)] transition-all duration-[900ms] hover:scale-[1.07] hover:shadow-[0_14px_34px_rgba(60,30,30,0.38)]"
              style={{
                transitionTimingFunction: "var(--ease)",
                top: `${thumb.top}px`,
                left: `${thumb.left}px`,
                width: `${thumb.size}px`,
                height: `${thumb.size}px`,
                transform: introReady ? "scale(1)" : "scale(0)",
                transitionDelay: introReady ? "0ms" : `${350 + idx * 140}ms`,
              }}
            >
              <img
                src={thumb.image}
                alt={thumb.label}
                className="h-full w-full object-cover"
              />
            </button>
          ))}

          {/* Active 9px outer halo ring */}
          <div
            aria-hidden="true"
            className="absolute rounded-full border border-white/55 transition-all duration-[900ms]"
            style={{
              transitionTimingFunction: "var(--ease)",
              width: `${litThumb.size + 18}px`,
              height: `${litThumb.size + 18}px`,
              left: `${litThumb.left - 9}px`,
              top: `${litThumb.top - 9}px`,
              opacity: introReady ? 1 : 0,
            }}
          />

          {/* Connector Line (hidden on <= 640px) */}
          <div
            aria-hidden="true"
            className="hidden h-[3px] rounded-full bg-white transition-all duration-[650ms] sm:block"
            style={{
              position: "absolute",
              width: `${connectorWidth}px`,
              left: `${connectorLeft}px`,
              top: `${litThumb.centerY - 1.5}px`,
              transformOrigin: "right center",
              transform: captionReady ? "scaleX(1)" : "scaleX(0)",
              transitionTimingFunction: "var(--ease)",
            }}
          />

          {/* Caption Block (hidden on <= 640px) */}
          <div
            className="hidden items-center gap-4 transition-all duration-[900ms] sm:flex"
            style={{
              position: "absolute",
              right: `${viewportWidth - connectorLeft + 18}px`,
              top: `${litThumb.centerY}px`,
              transform: "translateY(-50%)",
              transitionTimingFunction: "var(--ease)",
            }}
          >
            <div
              className="text-right text-white transition-[clip-path] duration-[900ms]"
              style={{
                transitionTimingFunction: "var(--out)",
                clipPath: captionReady
                  ? "inset(0 0% 0 0)"
                  : "inset(0 100% 0 0)",
              }}
            >
              <h2 className="font-urbanist text-[clamp(26px,2.75vw,40px)] font-light leading-tight drop-shadow-[0_2px_14px_rgba(40,20,25,0.35)]">
                {currentSlideData.captionTitle}
              </h2>
              <p className="ml-auto mt-1.5 max-w-[250px] text-[clamp(12px,1vw,14.5px)] leading-relaxed text-white/88 drop-shadow-[0_1px_10px_rgba(40,20,25,0.35)]">
                {currentSlideData.captionBody}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="w-[3px] shrink-0 rounded-full bg-white transition-transform duration-[600ms]"
              style={{
                height: `${Math.max(84, viewportWidth * 0.065)}px`,
                transformOrigin: "top center",
                transform: captionReady ? "scaleY(1)" : "scaleY(0)",
              }}
            />
          </div>
        </div>

        {/* Floating White Search & Filter Capsule */}
        <div
          ref={searchBarRef}
          className="absolute left-1/2 z-20 w-[min(900px,calc(100%-40px))] transition-all duration-1000 bottom-[16vh] sm:bottom-[calc(20vh+2px)]"
          style={{
            transitionTimingFunction: "var(--out)",
            opacity: introReady ? 1 : 0,
            transform: introReady
              ? "translate3d(-50%, 0, 0)"
              : "translate3d(-50%, 30px, 0)",
          }}
        >
          <div className="grid grid-cols-2 items-center gap-2 rounded-[26px] bg-[rgba(255,255,255,0.93)] p-2.5 shadow-[0_18px_60px_rgba(120,70,60,0.16)] backdrop-blur-md sm:flex sm:h-[90px] sm:gap-1 sm:px-3 sm:py-2">
            {/* Field 1: Corridor (1.35x) */}
            <button
              type="button"
              onClick={() => {
                setActiveField("corridor");
                setOpenPopover((p) => (p === "corridor" ? null : "corridor"));
              }}
              className={`flex min-w-0 flex-col justify-center rounded-[14px] px-4 text-left transition-all duration-200 sm:h-[72px] sm:flex-[1.35] ${
                activeField === "corridor" || openPopover === "corridor"
                  ? "bg-white py-2.5 shadow-[0_8px_24px_rgba(120,80,70,0.14)]"
                  : "py-2 hover:bg-white/80"
              }`}
            >
              <span className="flex items-center gap-2 font-urbanist text-[17px] font-medium text-[#1d1a1c] sm:text-[20px]">
                <MapPin size={16} strokeWidth={1.6} className="shrink-0" />
                Corridor
              </span>
              <span className="truncate pl-6 text-[13px] text-[#5c5156]">
                {selectedRouteObj
                  ? `${selectedRouteObj.source} → ${selectedRouteObj.destination}`
                  : "All active routes"}
              </span>
            </button>

            {/* Field 2: Departure Date */}
            <button
              type="button"
              onClick={() => {
                setActiveField("date");
                setOpenPopover((p) => (p === "date" ? null : "date"));
              }}
              className={`flex min-w-0 flex-col justify-center rounded-[14px] px-4 text-left transition-all duration-200 sm:h-[72px] sm:flex-1 ${
                activeField === "date" || openPopover === "date"
                  ? "bg-white py-2.5 shadow-[0_8px_24px_rgba(120,80,70,0.14)]"
                  : "py-2 hover:bg-white/80"
              }`}
            >
              <span className="flex items-center gap-2 font-urbanist text-[17px] font-medium text-[#1d1a1c] sm:text-[20px]">
                <Calendar size={16} strokeWidth={1.6} className="shrink-0" />
                Departure
              </span>
              <span className="truncate pl-6 text-[13px] text-[#5c5156]">
                {dateStart
                  ? `${formatDateChip(dateStart)}${dateEnd ? ` – ${formatDateChip(dateEnd)}` : ""}`
                  : "Add date"}
              </span>
            </button>

            {/* Field 3: Coach Type */}
            <button
              type="button"
              onClick={() => {
                setActiveField("type");
                setOpenPopover((p) => (p === "type" ? null : "type"));
              }}
              className={`flex min-w-0 flex-col justify-center rounded-[14px] px-4 text-left transition-all duration-200 sm:h-[72px] sm:flex-1 ${
                activeField === "type" || openPopover === "type"
                  ? "bg-white py-2.5 shadow-[0_8px_24px_rgba(120,80,70,0.14)]"
                  : "py-2 hover:bg-white/80"
              }`}
            >
              <span className="flex items-center gap-2 font-urbanist text-[17px] font-medium text-[#1d1a1c] sm:text-[20px]">
                <BusFront size={16} strokeWidth={1.6} className="shrink-0" />
                Coach
              </span>
              <span className="truncate pl-6 text-[13px] text-[#5c5156]">
                {selectedBusType || "Any type"}
              </span>
            </button>

            {/* Field 4: Seat Layout */}
            <button
              type="button"
              onClick={() => {
                setActiveField("layout");
                setOpenPopover((p) => (p === "layout" ? null : "layout"));
              }}
              className={`flex min-w-0 flex-col justify-center rounded-[14px] px-4 text-left transition-all duration-200 sm:h-[72px] sm:flex-1 ${
                activeField === "layout" || openPopover === "layout"
                  ? "bg-white py-2.5 shadow-[0_8px_24px_rgba(120,80,70,0.14)]"
                  : "py-2 hover:bg-white/80"
              }`}
            >
              <span className="flex items-center gap-2 font-urbanist text-[17px] font-medium text-[#1d1a1c] sm:text-[20px]">
                <LayoutGrid size={16} strokeWidth={1.6} className="shrink-0" />
                Layout
              </span>
              <span className="truncate pl-6 text-[13px] text-[#5c5156]">
                {selectedLayout || "All layouts"}
              </span>
            </button>

            {/* Black Send / Filter Button */}
            <button
              type="button"
              aria-label="Filter and scroll to schedules"
              onClick={() => {
                setOpenPopover(null);
                showcaseRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
              className="col-span-2 flex h-11 w-full items-center justify-center rounded-[11px] bg-[#1d1a1c] text-white transition-transform duration-200 hover:scale-105 sm:ml-2 sm:size-[42px] sm:shrink-0 sm:hover:scale-110 sm:hover:-rotate-8"
            >
              <Send size={16} strokeWidth={1.8} />
            </button>
          </div>

          {/* Popovers (absolute out-of-flow below search capsule so bar never shifts) */}
          {openPopover === "corridor" && (
            <div className="absolute left-0 top-[calc(100%+10px)] z-30 w-full max-w-sm rounded-[18px] bg-white p-3 shadow-[0_24px_60px_rgba(90,45,40,0.2)] animate-in fade-in slide-in-from-top-2 duration-200">
              <button
                type="button"
                onClick={() => {
                  setSelectedRouteId("");
                  setOpenPopover("date");
                  setActiveField("date");
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm ${
                  !selectedRouteId
                    ? "bg-[#f7d9c6] font-semibold text-[#1d1a1c]"
                    : "text-[#5c5156] hover:bg-[#fdf0e7]"
                }`}
              >
                <span>All active corridors</span>
                <span className="mono-data text-xs">{routes.length}</span>
              </button>
              <div className="mt-1 max-h-52 space-y-1 overflow-y-auto">
                {routes.map((route) => (
                  <button
                    key={route._id}
                    type="button"
                    onClick={() => {
                      setSelectedRouteId(route._id);
                      setOpenPopover("date");
                      setActiveField("date");
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm ${
                      selectedRouteId === route._id
                        ? "bg-[#1d1a1c] text-white"
                        : "text-[#1d1a1c] hover:bg-[#fdf0e7]"
                    }`}
                  >
                    <span>
                      {route.source} → {route.destination}
                    </span>
                    <span className="mono-data text-xs opacity-70">
                      {route.distanceKm} km
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {openPopover === "date" && (
            <div className="absolute left-1/2 top-[calc(100%+10px)] z-30 w-[min(100%,300px)] -translate-x-1/2 rounded-[18px] bg-white p-4 shadow-[0_24px_60px_rgba(90,45,40,0.2)] animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() =>
                    setCalMonth(
                      (m) => new Date(m.getFullYear(), m.getMonth() - 1, 1)
                    )
                  }
                  className="grid size-8 place-items-center rounded-full hover:bg-[#fdf0e7]"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-sm font-semibold text-[#1d1a1c]">
                  {calMonth.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </span>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() =>
                    setCalMonth(
                      (m) => new Date(m.getFullYear(), m.getMonth() + 1, 1)
                    )
                  }
                  className="grid size-8 place-items-center rounded-full hover:bg-[#fdf0e7]"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#8a7f83]">
                {WEEKDAYS.map((d) => (
                  <span key={d} className="py-1">
                    {d}
                  </span>
                ))}
                {calendarDays.map((day, idx) => {
                  if (!day) return <span key={`empty-${idx}`} />;
                  const isStart =
                    dateStart && day.toDateString() === dateStart.toDateString();
                  const isEnd =
                    dateEnd && day.toDateString() === dateEnd.toDateString();
                  const inRange =
                    dateStart && dateEnd && day > dateStart && day < dateEnd;
                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      onClick={() => handleDateClick(day)}
                      className={`h-[34px] rounded-lg text-xs font-medium transition-colors ${
                        isStart || isEnd
                          ? "bg-[#1d1a1c] text-white"
                          : inRange
                            ? "bg-[#f7d9c6] text-[#1d1a1c]"
                            : "text-[#1d1a1c] hover:bg-[#fbe7da]"
                      }`}
                    >
                      {day.getDate()}
                    </button>
                  );
                })}
              </div>
              {(dateStart || dateEnd) && (
                <button
                  type="button"
                  onClick={() => {
                    setDateStart(null);
                    setDateEnd(null);
                  }}
                  className="mt-3 w-full rounded-lg py-1.5 text-xs font-medium text-[#5c5156] hover:bg-[#fdf0e7]"
                >
                  Clear dates
                </button>
              )}
            </div>
          )}

          {openPopover === "type" && (
            <div className="absolute right-0 top-[calc(100%+10px)] z-30 w-56 rounded-[18px] bg-white p-2 shadow-[0_24px_60px_rgba(90,45,40,0.2)] animate-in fade-in slide-in-from-top-2 duration-200 sm:right-28">
              {["", "AC", "Non-AC", "Sleeper", "Semi-Sleeper"].map((t) => (
                <button
                  key={t || "all"}
                  type="button"
                  onClick={() => {
                    setSelectedBusType(t);
                    setOpenPopover("layout");
                    setActiveField("layout");
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm ${
                    selectedBusType === t
                      ? "bg-[#1d1a1c] text-white"
                      : "text-[#1d1a1c] hover:bg-[#fdf0e7]"
                  }`}
                >
                  <span>{t || "All Coach Types"}</span>
                </button>
              ))}
            </div>
          )}

          {openPopover === "layout" && (
            <div className="absolute right-0 top-[calc(100%+10px)] z-30 w-56 rounded-[18px] bg-white p-2 shadow-[0_24px_60px_rgba(90,45,40,0.2)] animate-in fade-in slide-in-from-top-2 duration-200">
              {["", "2+2", "2+1", "1+1"].map((l) => (
                <button
                  key={l || "all"}
                  type="button"
                  onClick={() => {
                    setSelectedLayout(l);
                    setOpenPopover(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm ${
                    selectedLayout === l
                      ? "bg-[#1d1a1c] text-white"
                      : "text-[#1d1a1c] hover:bg-[#fdf0e7]"
                  }`}
                >
                  <span>{l ? `${l} Cabin` : "All Layouts"}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* PULLED-UP SHOWCASE SECTION (-17vh desktop / -8vh mobile) */}
      <section
        ref={showcaseRef}
        className="relative z-15 -mt-[8vh] px-[clamp(20px,9.5vw,170px)] pb-20 sm:-mt-[17vh]"
      >
        {/* Compact Live Telemetry Strip */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[rgba(29,26,28,0.08)] bg-white/80 px-5 py-3.5 shadow-[0_12px_32px_rgba(110,60,50,0.08)] backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#5c5156]">
            <div>
              <span className="mono-data text-base font-semibold text-[#1d1a1c]">
                <AnimatedCounter value={counts.buses} />
              </span>{" "}
              Fleet Coaches
            </div>
            <div>
              <span className="mono-data text-base font-semibold text-[#1d1a1c]">
                <AnimatedCounter value={counts.routes} />
              </span>{" "}
              Active Corridors
            </div>
            <div>
              <span className="mono-data text-base font-semibold text-[#1d1a1c]">
                <AnimatedCounter value={counts.schedules} />
              </span>{" "}
              Published Schedules
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#15803d]">
              <span
                className={`size-2 rounded-full ${
                  socketStatus === "connected" ? "bg-[#15803d]" : "bg-[#f39419]"
                }`}
              />
              {recentEvents[0]
                ? `${recentEvents[0].kind} ${recentEvents[0].action}`
                : `Socket ${socketStatus}`}
            </span>
            <Link
              to="/ai-chat"
              className="rounded-full bg-[#fdf0e7] px-3 py-1 font-semibold text-[#1d1a1c] transition-colors hover:bg-[#1d1a1c] hover:text-white"
            >
              Ask Transit AI
            </Link>
          </div>
        </div>

        {/* Section Heading + See All Pill */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-baseline gap-4">
            <h2 className="font-display text-[clamp(26px,2.45vw,36px)] leading-tight text-[#1d1a1c]">
              {showcaseMode === "schedules"
                ? "Recommended Trips & Coaches"
                : "Registered Fleet Coaches"}
            </h2>
            <div className="inline-flex rounded-full border border-[rgba(29,26,28,0.14)] bg-white/70 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setShowcaseMode("schedules")}
                className={`rounded-full px-3.5 py-1 font-medium transition-colors ${
                  showcaseMode === "schedules"
                    ? "bg-[#1d1a1c] text-white"
                    : "text-[#5c5156] hover:text-[#1d1a1c]"
                }`}
              >
                Schedules
              </button>
              <button
                type="button"
                onClick={() => setShowcaseMode("buses")}
                className={`rounded-full px-3.5 py-1 font-medium transition-colors ${
                  showcaseMode === "buses"
                    ? "bg-[#1d1a1c] text-white"
                    : "text-[#5c5156] hover:text-[#1d1a1c]"
                }`}
              >
                Fleet
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isAdmin && (
              <Link
                to={showcaseMode === "schedules" ? "/schedules" : "/buses"}
                className="rounded-[20px] bg-[#f39419] px-4 py-2 text-xs font-semibold text-[#1d1a1c] transition-colors hover:bg-[#df820c]"
              >
                Manage Console
              </Link>
            )}
            <Link
              to={showcaseMode === "schedules" ? "/schedules" : "/buses"}
              className="rounded-[20px] border-[1.4px] border-[#1d1a1c] px-5 py-1.5 text-xs font-semibold text-[#1d1a1c] transition-colors hover:bg-[#1d1a1c] hover:text-white"
            >
              See All
            </Link>
          </div>
        </div>

        {/* 4-Column Photo Card Grid (2 cols <= 1000px) */}
        {loadingData ? (
          <div className="grid grid-cols-1 gap-[clamp(14px,2.2vw,30px)] sm:grid-cols-2 min-[1001px]:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="shimmer aspect-[203/268] rounded-[12px]"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="surface-card rounded-3xl p-10 text-center">
            <h3 className="font-display text-2xl text-[#1d1a1c]">
              No matching {showcaseMode} found
            </h3>
            <p className="mt-2 text-sm text-[#5c5156]">
              Adjust the corridor, date, or coach filters above, or open the full{" "}
              {showcaseMode} directory.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedRouteId("");
                  setSelectedBusType("");
                  setSelectedLayout("");
                  setDateStart(null);
                  setDateEnd(null);
                }}
                className="rounded-full border border-[#1d1a1c] px-5 py-2 text-xs font-semibold text-[#1d1a1c] hover:bg-[#1d1a1c] hover:text-white"
              >
                Reset Filters
              </button>
              {isAdmin && (
                <Link
                  to={showcaseMode === "schedules" ? "/schedules" : "/buses"}
                  className="rounded-full bg-[#f39419] px-5 py-2 text-xs font-semibold text-[#1d1a1c]"
                >
                  Add {showcaseMode === "schedules" ? "Schedule" : "Bus"}
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-[clamp(14px,2.2vw,30px)] sm:grid-cols-2 min-[1001px]:grid-cols-4">
            {filteredItems.map((item, idx) => {
              const isSchedule = showcaseMode === "schedules";
              const bus = isSchedule ? item.bus : item;
              const route = isSchedule ? item.route : null;
              const liked = likedIds.has(item._id);
              const cardTitle = isSchedule
                ? `${route?.source || "Origin"} → ${route?.destination || "Dest"}`
                : bus?.busName;
              const cardSub = isSchedule
                ? `${bus?.busName || "Coach"} · ${item.boardingPoint}`
                : `${bus?.operatorName} · ${bus?.registrationNumber}`;

              return (
                <article
                  key={item._id}
                  role="button"
                  tabIndex={0}
                  onClick={(event) => openDetailFromCard(item, event)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openDetailFromCard(item, event);
                    }
                  }}
                  style={{ transitionDelay: `${(idx % 4) * 90}ms` }}
                  className="group relative aspect-[203/268] cursor-pointer overflow-hidden rounded-[12px] bg-[#fbe7da] shadow-[0_12px_30px_rgba(110,60,50,0.16)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_44px_rgba(110,60,50,0.24)]"
                >
                  <img
                    src={getCoachVisual(bus)}
                    alt={cardTitle}
                    className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.07]"
                  />

                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[rgba(20,16,18,0.85)] via-[rgba(20,16,18,0.15)] to-transparent"
                  />

                  {/* Top-left Price / Seat Pill */}
                  <span className="absolute left-3 top-3 rounded-[6px] bg-white/82 px-2.5 py-1 text-[11.5px] font-semibold text-[#1d1a1c] backdrop-blur-[6px]">
                    {isSchedule ? (
                      <>
                        {formatFare(item.price)}
                        <span className="font-normal opacity-60">/trip</span>
                      </>
                    ) : (
                      <>
                        {bus?.seatCapacity || 40}{" "}
                        <span className="font-normal opacity-60">seats</span>
                      </>
                    )}
                  </span>

                  {/* Top-right 30px Heart Button */}
                  <button
                    type="button"
                    aria-label={liked ? "Unsave item" : "Save item"}
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleLike(item._id);
                    }}
                    className={`absolute right-3 top-3 grid size-[30px] place-items-center rounded-full bg-white text-[#1d1a1c] shadow-sm transition-transform duration-200 ${
                      liked ? "scale-110" : "hover:scale-110"
                    }`}
                  >
                    <Heart
                      size={14}
                      className={
                        liked
                          ? "scale-125 fill-[#ff4d5e] text-[#ff4d5e] transition-transform"
                          : "transition-transform"
                      }
                    />
                  </button>

                  {/* Bottom-left Metadata */}
                  <div className="absolute inset-x-3.5 bottom-3.5 text-white">
                    <h3 className="truncate font-urbanist text-[15.5px] font-semibold leading-snug">
                      {cardTitle}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-white/85">
                      <MapPin size={12} className="shrink-0" />
                      <span className="truncate">{cardSub}</span>
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11.5px] text-white/90">
                      <span className="inline-flex items-center gap-1">
                        <Star
                          size={12}
                          className="fill-[#f7c325] text-[#f7c325]"
                        />
                        {bus?.busType} · {bus?.seatLayout?.layoutType || "2+2"}
                      </span>
                      <span className="mono-data text-[10.5px] opacity-85">
                        {isSchedule
                          ? formatShortDate(item.departureTime)
                          : bus?.status}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Shared-Element Flight Detail Overlay */}
      {detailState && (
        <ScheduleDetailOverlay
          item={detailState.item}
          mode={detailState.mode}
          originRect={detailState.originRect}
          similarItems={(detailState.mode === "schedules"
            ? schedules
            : buses
          ).filter((entry) => entry._id !== detailState.item._id)}
          likedIds={likedIds}
          onToggleLike={toggleLike}
          onSelectSimilar={(other, event) => openDetailFromCard(other, event)}
          onClose={() => setDetailState(null)}
        />
      )}
    </div>
  );
};

export default DashBoard;
