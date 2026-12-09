import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, MotionPathPlugin, ScrollTrigger);

export const motionTokens = Object.freeze({
  fast: 0.15,
  standard: 0.32,
  expressive: 0.58,
  ease: "power3.out",
  routeEase: "expo.inOut",
});

export { gsap, useGSAP, MotionPathPlugin, ScrollTrigger };
