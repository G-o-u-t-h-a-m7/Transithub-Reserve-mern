import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/motion";

const AnimatedCounter = ({ value = 0, className = "", label }) => {
  const numberRef = useRef(null);
  const count = Number.isFinite(Number(value)) ? Number(value) : 0;

  useGSAP(() => {
    const node = numberRef.current;
    if (!node) return undefined;
    const counter = { value: 0 };
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.to(counter, {
        value: count,
        duration: 0.75,
        ease: "power2.out",
        onUpdate: () => { node.textContent = Math.round(counter.value).toLocaleString(); },
      });
    });
    media.add("(prefers-reduced-motion: reduce)", () => {
      node.textContent = count.toLocaleString();
    });
    return () => media.revert();
  }, { dependencies: [count], scope: numberRef });

  return <span ref={numberRef} className={`tabular-nums ${className}`} aria-label={label} aria-live="polite">{count.toLocaleString()}</span>;
};

export default AnimatedCounter;
