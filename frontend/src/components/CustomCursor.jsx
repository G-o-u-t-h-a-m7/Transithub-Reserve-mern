import { useEffect, useRef, useState } from "react";

const CLICKABLE_SELECTOR =
  'a, button, [role="button"], input, select, textarea, label[for], [data-clickable="true"]';

const CustomCursor = () => {
  const cursorRef = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const [isRec] = useState(() =>
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("rec")
  );

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const sync = () => {
      const active = finePointer.matches && !reducedMotion.matches;
      setEnabled(active);
      document.body.classList.toggle("has-custom-cursor", active);
    };

    sync();
    finePointer.addEventListener("change", sync);
    reducedMotion.addEventListener("change", sync);

    return () => {
      document.body.classList.remove("has-custom-cursor");
      finePointer.removeEventListener("change", sync);
      reducedMotion.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const node = cursorRef.current;
    if (!node) return undefined;

    let rafId = 0;
    let targetX = -100;
    let targetY = -100;

    const renderPos = () => {
      rafId = 0;
      node.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
    };

    const onPointerMove = (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(renderPos);
      }
      const clickable = event.target?.closest?.(CLICKABLE_SELECTOR);
      node.classList.toggle("is-hover", Boolean(clickable));
    };

    const onPointerDown = () => {
      node.classList.add("is-down");
    };

    const onPointerUp = () => {
      node.classList.remove("is-down");
    };

    const onLeave = () => {
      node.style.opacity = "0";
    };

    const onEnter = () => {
      node.style.opacity = "1";
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    document.addEventListener("mouseenter", onEnter);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("mouseenter", onEnter);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className={`custom-cursor${isRec ? " is-rec" : ""}`}
    />
  );
};

export default CustomCursor;
