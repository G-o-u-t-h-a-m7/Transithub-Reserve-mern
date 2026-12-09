import { useEffect, useMemo, useRef, useState } from "react";
import { useGSAP, gsap } from "@/lib/motion";

const CorridorMap = ({ routes = [] }) => {
  const [activeId, setActiveId] = useState(routes[0]?._id || "");
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(document.visibilityState === "visible");
  const root = useRef(null);
  const busMarker = useRef(null);
  const routePath = useRef(null);
  const route = routes.find((item) => item._id === activeId) || routes[0];
  const stops = useMemo(() => [route?.source, ...(route?.intermediateStops || []), route?.destination].filter(Boolean), [route]);
  const waypoints = useMemo(() => stops.map((name, index) => ({ name, x: stops.length < 2 ? 210 : 28 + index * (364 / (stops.length - 1)), y: [69, 49, 60, 38, 54, 43][index % 6] })), [stops]);
  const pathData = useMemo(() => waypoints.length < 2 ? "" : waypoints.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" "), [waypoints]);

  useEffect(() => {
    const node = root.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(node);
    const onVisibility = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", onVisibility); };
  }, []);

  useGSAP(() => {
    if (!routePath.current || !busMarker.current) return undefined;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      if (!inView || !pageVisible) return undefined;
      const path = routePath.current;
      const marker = busMarker.current;
      const length = path.getTotalLength();
      gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
      const timeline = gsap.timeline({ repeat: -1, repeatDelay: 0.9 });
      timeline.to(path, { strokeDashoffset: 0, duration: 1.6, ease: "power2.out" }, 0);
      timeline.to(marker, { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: false }, duration: 5, ease: "none" }, 0.4);
      return () => timeline.kill();
    });
    media.add("(prefers-reduced-motion: reduce)", () => {
      gsap.set(routePath.current, { strokeDashoffset: 0 });
      gsap.set(busMarker.current, { x: 0, y: 0 });
    });
    return () => media.revert();
  }, { dependencies: [route?._id, inView, pageVisible], scope: root });

  return (
    <section ref={root} className="surface-card overflow-hidden rounded-2xl" aria-labelledby="corridor-title">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-5 py-4">
        <div><p className="eyebrow">Network visualization</p><h2 id="corridor-title" className="mt-1 font-display text-lg font-semibold">Active corridor</h2></div>
        {route && <div className="mono-data text-right text-xs text-muted"><div>{route.distanceKm} km</div><div>{Math.floor((route.estimatedDurationMinutes || 0) / 60)}h {(route.estimatedDurationMinutes || 0) % 60}m</div></div>}
      </div>
      {routes.length ? <>
        <div className="flex gap-2 overflow-x-auto px-5 pt-4" role="tablist" aria-label="Active routes">
          {routes.map((item) => <button key={item._id} type="button" role="tab" aria-selected={route?._id === item._id} onClick={() => setActiveId(item._id)} className={`min-h-10 shrink-0 rounded-lg border px-3 text-xs font-medium transition-colors ${route?._id === item._id ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-raised text-soft hover:text-foreground"}`}>{item.source} <span aria-hidden="true">→</span> {item.destination}</button>)}
        </div>
        <div className="corridor-grid mx-5 my-4 overflow-hidden rounded-xl border border-border bg-background px-3 py-4 sm:px-5">
          <svg viewBox="0 0 420 110" className="h-36 w-full overflow-visible" role="img" aria-label={`${route.source} to ${route.destination} with ${Math.max(stops.length - 2, 0)} intermediate stops`}>
            <path d={pathData} fill="none" stroke="var(--line)" strokeWidth="5" strokeLinecap="round" />
            <path ref={routePath} d={pathData} fill="none" stroke="var(--amber)" strokeWidth="3" strokeLinecap="round" className="route-track" />
            {waypoints.map((point, index) => <g key={`${point.name}-${index}`} className="route-station" style={{ animationDelay: `${index * 120}ms` }}>
              <circle cx={point.x} cy={point.y} r={index === 0 || index === waypoints.length - 1 ? 8 : 6} fill={index === 0 || index === waypoints.length - 1 ? "var(--mint)" : "var(--cyan)"} stroke="var(--canvas)" strokeWidth="3" />
              <text x={point.x} y={Math.min(point.y + 24, 103)} textAnchor={index === 0 ? "start" : index === waypoints.length - 1 ? "end" : "middle"} fill="var(--soft)" fontSize="9">{point.name.length > 18 ? `${point.name.slice(0, 16)}…` : point.name}</text>
            </g>)}
            <g ref={busMarker} aria-hidden="true"><rect x="-9" y="-6" width="18" height="12" rx="3" fill="var(--amber)" stroke="var(--canvas)" strokeWidth="2" /><circle cx="-5" cy="7" r="2" fill="var(--ink)" /><circle cx="5" cy="7" r="2" fill="var(--ink)" /></g>
          </svg>
        </div>
        <div className="flex flex-wrap gap-2 px-5 pb-5" aria-label="Route stops">{stops.map((stop, index) => <span key={`${stop}-${index}`} className="inline-flex min-h-8 items-center gap-2 rounded-full border border-border bg-surface px-3 text-xs text-soft"><span className={`size-1.5 rounded-full ${index === 0 || index === stops.length - 1 ? "bg-live" : "bg-data"}`} />{stop}</span>)}</div>
      </> : <div className="px-5 py-12 text-center"><p className="font-medium text-foreground">No active routes yet</p><p className="mt-1 text-sm text-muted">Published corridors will appear here when they’re added.</p></div>}
    </section>
  );
};

export default CorridorMap;
