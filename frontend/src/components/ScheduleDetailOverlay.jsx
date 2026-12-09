import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Compass,
  Heart,
  MapPin,
  Pencil,
  ShieldCheck,
  Sparkles,
  Tv,
  UserRound,
  Wifi,
  Zap,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/useAuth";
import {
  formatDuration,
  formatFare,
  formatShortDate,
  getCoachVisual,
} from "@/lib/transitVisuals";
import CorridorMap from "@/components/CorridorMap";
import SeatMatrix from "@/components/SeatMatrix";

const AMENITY_ICONS = [Wifi, Zap, ShieldCheck, Sparkles, Tv, Compass];

const ScheduleDetailOverlay = ({
  item,
  mode,
  originRect,
  similarItems = [],
  likedIds,
  onToggleLike,
  onSelectSimilar,
  onClose,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";
  const targetPhotoRef = useRef(null);
  const [flightDone, setFlightDone] = useState(false);
  const [activeTab, setActiveTab] = useState("photo");

  const isSchedule = mode === "schedules";
  const bus = isSchedule ? item?.bus : item;
  const route = isSchedule ? item?.route : null;
  const photoUrl = getCoachVisual(bus);
  const title = isSchedule
    ? `${route?.source || "Origin"} → ${route?.destination || "Destination"}`
    : bus?.busName || "Fleet Coach";
  const subtitle = isSchedule
    ? `${bus?.busName || "Coach"} · ${route?.source || ""}, ${route?.destination || ""}`
    : `${bus?.operatorName || "Operator"} · ${bus?.registrationNumber || ""}`;

  const itemId = item?._id;
  const isLiked = likedIds?.has(itemId);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("transithub:detail-state", { detail: { open: true } })
    );
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    const onCloseEvent = () => onClose();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("transithub:close-detail", onCloseEvent);
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("transithub:close-detail", onCloseEvent);
      window.dispatchEvent(
        new CustomEvent("transithub:detail-state", { detail: { open: false } })
      );
    };
  }, [onClose]);

  // 900ms shared-element photo flight using getBoundingClientRect + rAF
  useLayoutEffect(() => {
    const targetEl = targetPhotoRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!originRect || !targetEl || reduced) {
      setFlightDone(true);
      return undefined;
    }

    setFlightDone(false);
    const destRect = targetEl.getBoundingClientRect();
    const clone = document.createElement("img");
    clone.src = photoUrl;
    clone.alt = "";
    clone.style.position = "fixed";
    clone.style.left = `${originRect.left}px`;
    clone.style.top = `${originRect.top}px`;
    clone.style.width = `${originRect.width}px`;
    clone.style.height = `${originRect.height}px`;
    clone.style.objectFit = "cover";
    clone.style.borderRadius = "12px";
    clone.style.zIndex = "80";
    clone.style.pointerEvents = "none";
    clone.style.boxShadow = "0 20px 50px rgba(90, 45, 40, 0.25)";
    document.body.appendChild(clone);

    const startTime = performance.now();
    const duration = 900;
    const easeInOutCubic = (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    let rafId = 0;
    const tick = (now) => {
      const elapsed = now - startTime;
      const raw = Math.min(1, elapsed / duration);
      const p = easeInOutCubic(raw);

      const x = originRect.left + (destRect.left - originRect.left) * p;
      const y = originRect.top + (destRect.top - originRect.top) * p;
      const w = originRect.width + (destRect.width - originRect.width) * p;
      const h = originRect.height + (destRect.height - originRect.height) * p;
      const r = 12 + (10 - 12) * p;

      clone.style.left = `${x}px`;
      clone.style.top = `${y}px`;
      clone.style.width = `${w}px`;
      clone.style.height = `${h}px`;
      clone.style.borderRadius = `${r}px`;

      if (raw < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setFlightDone(true);
        clone.remove();
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      clone.remove();
    };
  }, [itemId, originRect, photoUrl]);

  const amenitiesList =
    bus?.amenities?.length > 0
      ? bus.amenities.slice(0, 6)
      : ["Climate AC", "Reading Lamp", "USB Power", "Verified Crew", "Luggage Bay", "Live Sync"];

  const askAiQuestion = isSchedule
    ? `Tell me about the ${bus?.busName || "coach"} (${bus?.busType || "AC"}, ${bus?.seatLayout?.layoutType || "2+2"}) on route ${route?.source || ""} to ${route?.destination || ""} departing ${formatShortDate(item?.departureTime)}.`
    : `Tell me about the ${bus?.busName} (${bus?.busType}, ${bus?.seatCapacity} seats, ${bus?.seatLayout?.layoutType || "2+2"} layout) fleet specifications.`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-40 overflow-y-auto bg-white text-[#1d1a1c] animate-in fade-in duration-500"
    >
      {/* 290px Top Peach Band */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[290px] bg-[#f7d9c6]"
      />

      <div className="relative mx-auto max-w-[1600px] px-[clamp(20px,9.5vw,170px)] pb-20 pt-[100px]">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-7 flex flex-wrap items-center gap-2 text-[12.5px] text-[#5c5156]"
        >
          <button
            type="button"
            onClick={onClose}
            className="focus-ring font-medium text-[#1d1a1c] hover:underline"
          >
            Dashboard
          </button>
          <span aria-hidden="true">›</span>
          <span>{isSchedule ? "Schedules" : "Fleet Coaches"}</span>
          <span aria-hidden="true">›</span>
          <span className="text-[#8a7f83]">{subtitle}</span>
        </nav>

        {/* Two Columns: 1.18fr / 1fr */}
        <div className="grid gap-10 lg:grid-cols-[1.18fr_1fr] lg:items-start">
          {/* Left Column */}
          <div className="space-y-4">
            <div
              ref={targetPhotoRef}
              className="relative aspect-[512/445] w-full overflow-hidden rounded-[10px] bg-[#fbe7da] shadow-[0_18px_48px_rgba(110,60,50,0.16)]"
            >
              <img
                src={photoUrl}
                alt={title}
                className={`h-full w-full object-cover transition-opacity duration-200 ${
                  flightDone ? "opacity-100" : "opacity-0"
                }`}
              />
              <button
                type="button"
                onClick={() => onToggleLike(itemId)}
                aria-label={isLiked ? "Remove from saved" : "Save item"}
                className="focus-ring absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-white/90 text-[#1d1a1c] shadow-md transition-transform hover:scale-110"
              >
                <Heart
                  size={17}
                  className={
                    isLiked ? "fill-[#ff4d5e] text-[#ff4d5e]" : "text-[#1d1a1c]"
                  }
                />
              </button>
            </div>

            {/* 3 Square Inspection Tabs */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { id: "photo", label: "Coach Exterior", badge: bus?.busType || "Coach" },
                {
                  id: "seats",
                  label: "Seat Matrix",
                  badge: bus?.seatLayout?.layoutType || "2+2",
                },
                {
                  id: "corridor",
                  label: "Corridor Stops",
                  badge: `+${route?.intermediateStops?.length || 0}`,
                },
              ].map((tab, idx) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`focus-ring group relative aspect-[1.25/1] overflow-hidden rounded-[10px] border text-left transition-all duration-300 hover:-translate-y-1 ${
                    activeTab === tab.id
                      ? "border-[#1d1a1c] ring-2 ring-[#1d1a1c]/20"
                      : "border-[rgba(29,26,28,0.1)]"
                  }`}
                >
                  <img
                    src={
                      idx === 0
                        ? photoUrl
                        : idx === 1
                          ? "/images/hero-cabin-sunset.jpg"
                          : "/images/hero-terminal-corridor.jpg"
                    }
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    className={`absolute inset-0 flex flex-col justify-between p-3 text-white ${
                      idx === 2
                        ? "bg-[rgba(29,26,28,0.55)]"
                        : "bg-gradient-to-t from-[rgba(29,26,28,0.75)] via-[rgba(29,26,28,0.2)] to-transparent"
                    }`}
                  >
                    <span className="mono-data self-end rounded-full bg-white/20 px-2 py-0.5 text-[10px] backdrop-blur-sm">
                      {tab.badge}
                    </span>
                    <span className="text-xs font-semibold">{tab.label}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Interactive Milestone 1 Inspection Area */}
            {activeTab === "seats" && (
              <SeatMatrix
                rows={bus?.seatLayout?.rows || 10}
                cols={bus?.seatLayout?.cols || 4}
                layoutType={bus?.seatLayout?.layoutType || "2+2"}
                seatCapacity={bus?.seatCapacity || 40}
                busType={bus?.busType || "AC"}
                title={`${bus?.busName || "Coach"} Floorplan (${bus?.seatLayout?.layoutType || "2+2"})`}
              />
            )}

            {activeTab === "corridor" && route && (
              <CorridorMap
                routes={[route]}
                selectedId={route._id}
                onSelect={() => {}}
              />
            )}
          </div>

          {/* Right Column */}
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
              <h1 className="font-display text-[clamp(28px,3.2vw,40px)] leading-[1.12] text-[#1d1a1c]">
                {title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2.5 text-sm text-[#5c5156]">
                <span>Operated by</span>
                <span className="grid size-5 place-items-center rounded-full bg-[#1d1a1c] text-[10px] font-semibold text-white">
                  {(bus?.operatorName || "T").slice(0, 1).toUpperCase()}
                </span>
                <strong className="font-semibold text-[#1d1a1c]">
                  {bus?.operatorName || "TransitHub Fleet"}
                </strong>
                {bus?.registrationNumber && (
                  <span className="mono-data rounded-full border border-[rgba(29,26,28,0.12)] bg-[#fdf0e7] px-2.5 py-0.5 text-xs text-[#1d1a1c]">
                    {bus.registrationNumber}
                  </span>
                )}
              </div>
            </div>

            <div>
              <h2 className="font-display text-xl text-[#1d1a1c]">
                About {isSchedule ? "this trip" : bus?.busName}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#5c5156]">
                {isSchedule
                  ? `Scheduled ${bus?.busType || "AC"} service departing from ${item.boardingPoint} and arriving at ${item.droppingPoint}${route?.distanceKm ? ` across ${route.distanceKm} km (${formatDuration(route.estimatedDurationMinutes)})` : ""}. Configured with a ${bus?.seatLayout?.layoutType || "2+2"} cabin layout (${bus?.seatCapacity || 40} total seats).`
                  : `${bus?.busName} is an active ${bus?.busType} coach configured with a ${bus?.seatLayout?.layoutType || "2+2"} floorplan (${bus?.seatLayout?.rows || 10} rows × ${bus?.seatLayout?.cols || 4} columns, ${bus?.seatCapacity || 40} seats).`}
              </p>
              {route?.intermediateStops?.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-[#8a7f83]">
                    Stops:
                  </span>
                  {route.intermediateStops.map((stop) => (
                    <span
                      key={stop}
                      className="rounded-full border border-[rgba(29,26,28,0.1)] bg-[#fdf6f1] px-2.5 py-0.5 text-xs text-[#5c5156]"
                    >
                      {stop}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* White Inspection Summary Card (Milestone 1 — No Fake Checkout) */}
            <div className="rounded-[18px] border border-[rgba(29,26,28,0.08)] bg-white p-5 shadow-[0_18px_48px_rgba(110,60,50,0.14)]">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="font-urbanist text-[26px] font-bold text-[#1d1a1c]">
                    {isSchedule
                      ? formatFare(item.price)
                      : `${bus?.seatCapacity || 40} seats`}
                  </span>
                  <span className="ml-1 text-sm text-[#8a7f83]">
                    {isSchedule ? "/trip" : `· ${bus?.seatLayout?.layoutType || "2+2"}`}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#15803d]/10 px-3 py-1 text-xs font-semibold text-[#15803d]">
                  <CheckCircle2 size={13} />
                  {item.status}
                </span>
              </div>

              {isSchedule ? (
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f6f4f5] p-3.5 text-xs">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#8a7f83]">
                      Departure
                    </p>
                    <p className="mt-1 font-semibold text-[#1d1a1c]">
                      {formatShortDate(item.departureTime)}
                    </p>
                    <p className="mt-0.5 truncate text-[#5c5156]">
                      {item.boardingPoint}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#8a7f83]">
                      Arrival
                    </p>
                    <p className="mt-1 font-semibold text-[#1d1a1c]">
                      {formatShortDate(item.arrivalTime)}
                    </p>
                    <p className="mt-0.5 truncate text-[#5c5156]">
                      {item.droppingPoint}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f6f4f5] p-3.5 text-xs">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#8a7f83]">
                      Coach Class
                    </p>
                    <p className="mt-1 font-semibold text-[#1d1a1c]">
                      {bus?.busType}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#8a7f83]">
                      Matrix Size
                    </p>
                    <p className="mt-1 font-semibold text-[#1d1a1c]">
                      {bus?.seatLayout?.rows || 10} × {bus?.seatLayout?.cols || 4}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab("seats")}
                  className="focus-ring flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#f39419] px-5 text-sm font-semibold text-[#1d1a1c] transition-colors hover:bg-[#df820c]"
                >
                  Inspect Seat Matrix
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(
                      `/ai-chat?prompt=${encodeURIComponent(askAiQuestion)}`
                    );
                  }}
                  className="focus-ring inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[rgba(29,26,28,0.18)] bg-white px-4 text-xs font-semibold text-[#1d1a1c] hover:bg-[#1d1a1c] hover:text-white"
                >
                  <Bot size={14} />
                  Ask AI
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(isSchedule ? "/schedules" : "/buses");
                    }}
                    className="focus-ring inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[rgba(29,26,28,0.18)] bg-white px-4 text-xs font-semibold text-[#1d1a1c] hover:bg-[#1d1a1c] hover:text-white"
                  >
                    <Pencil size={14} />
                    Manage
                  </button>
                )}
              </div>
            </div>

            {/* Metrics Hairline Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[rgba(29,26,28,0.1)] py-3.5 text-xs text-[#5c5156]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 font-semibold text-[#1d1a1c]">
                  <CalendarClock size={14} className="text-[#f39419]" />
                  {route?.distanceKm ? `${route.distanceKm} km` : bus?.busType}
                </span>
                {route?.estimatedDurationMinutes && (
                  <span>
                    · Est. {formatDuration(route.estimatedDurationMinutes)}
                  </span>
                )}
                <span>· {bus?.seatCapacity || 40} seats</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate(isSchedule ? "/schedules" : "/buses");
                }}
                className="focus-ring rounded-full border border-[rgba(29,26,28,0.2)] px-3.5 py-1.5 text-xs font-medium text-[#1d1a1c] hover:bg-[#1d1a1c] hover:text-white"
              >
                Open Full Table
              </button>
            </div>

            {/* 3x2 Amenities Grid */}
            <div>
              <h3 className="font-display text-lg text-[#1d1a1c]">Amenities</h3>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {amenitiesList.map((amenity, idx) => {
                  const Icon = AMENITY_ICONS[idx % AMENITY_ICONS.length];
                  return (
                    <div
                      key={amenity}
                      className="flex items-center gap-2.5 rounded-xl border border-[rgba(29,26,28,0.08)] bg-[#fdf6f1] px-3 py-2.5 text-xs font-medium text-[#1d1a1c]"
                    >
                      <Icon
                        size={15}
                        strokeWidth={1.6}
                        className="shrink-0 text-[#5c5156]"
                      />
                      <span className="truncate">{amenity}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Similar Items Row */}
        {similarItems.length > 0 && (
          <section className="mt-16 border-t border-[rgba(29,26,28,0.1)] pt-10">
            <h2 className="font-display text-[clamp(24px,2.3vw,32px)] text-[#1d1a1c]">
              {isSchedule ? "More Active Schedules" : "More Fleet Coaches"}
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-[clamp(14px,2.2vw,30px)] sm:grid-cols-2 min-[1001px]:grid-cols-4">
              {similarItems.slice(0, 4).map((other) => {
                const otherBus = isSchedule ? other.bus : other;
                const otherRoute = isSchedule ? other.route : null;
                const otherLiked = likedIds?.has(other._id);
                return (
                  <article
                    key={other._id}
                    onClick={(event) => onSelectSimilar(other, event)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onSelectSimilar(other, event);
                      }
                    }}
                    className="group relative aspect-[203/268] cursor-pointer overflow-hidden rounded-[12px] shadow-[0_12px_30px_rgba(110,60,50,0.16)] transition-all duration-300 hover:-translate-y-1.5"
                  >
                    <img
                      src={getCoachVisual(otherBus)}
                      alt={otherBus?.busName || "Coach"}
                      className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.07]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[rgba(20,16,18,0.82)] via-transparent to-transparent" />
                    <span className="absolute left-3 top-3 rounded-[6px] bg-white/85 px-2.5 py-1 text-[11.5px] font-semibold text-[#1d1a1c] backdrop-blur-[6px]">
                      {isSchedule
                        ? formatFare(other.price)
                        : `${otherBus?.seatCapacity || 40} seats`}
                    </span>
                    <button
                      type="button"
                      aria-label="Toggle saved"
                      onClick={(event) => {
                        event.stopPropagation();
                        onToggleLike(other._id);
                      }}
                      className="absolute right-3 top-3 grid size-[30px] place-items-center rounded-full bg-white text-[#1d1a1c] shadow-sm"
                    >
                      <Heart
                        size={14}
                        className={
                          otherLiked ? "fill-[#ff4d5e] text-[#ff4d5e]" : ""
                        }
                      />
                    </button>
                    <div className="absolute inset-x-3.5 bottom-3.5 text-white">
                      <p className="truncate font-urbanist text-[15.5px] font-semibold">
                        {isSchedule
                          ? `${otherRoute?.source || "Origin"} → ${otherRoute?.destination || "Dest"}`
                          : otherBus?.busName}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-white/85">
                        <MapPin size={12} />
                        {otherBus?.busName}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ScheduleDetailOverlay;
