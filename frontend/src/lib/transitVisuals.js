export const CLOUD_TEXTURE_URL =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005635_6590354a-216c-40a2-9f84-93abe97dc7b1.png&w=2400&q=85";

export const HERO_SLIDES = [
  {
    id: 0,
    photo: "/images/hero-coach-viaduct.jpg",
    photoPosition: "center 62%",
    titleLines: ["WELCOME TO", "TRANSITHUB"],
    titleSizeClass: "text-[11vw] sm:text-[6.8vw]",
    titleLeftClass: "left-[2.6vw]",
    titleTopClass: "top-[calc(74px+3.2vh)]",
    titleLineHeight: "leading-[0.94]",
    captionTitle: "TransitHub Network",
    captionBody:
      "Monitor live Socket.IO telemetry, active fleet coaches, corridors, and trip timetables.",
  },
  {
    id: 1,
    photo: "/images/hero-cabin-sunset.jpg",
    photoPosition: "center 55%",
    titleLines: ["INSPECT THE FLEET"],
    titleSizeClass: "text-[13vw] sm:text-[8.25vw]",
    titleLeftClass: "left-[2.6vw]",
    titleTopClass: "top-[calc(74px+3.2vh)]",
    titleLineHeight: "leading-[0.9]",
    captionTitle: "Coaches & Layouts",
    captionBody:
      "Explore AC, Sleeper, and Semi-Sleeper cabins with interactive 2+2, 2+1, and 1+1 floorplans.",
  },
  {
    id: 2,
    photo: "/images/hero-terminal-corridor.jpg",
    photoPosition: "center 40%",
    titleLines: ["EXPLORE", "CORRIDORS"],
    titleSizeClass: "text-[13.5vw] sm:text-[9.6vw]",
    titleLeftClass: "left-[7vw]",
    titleTopClass: "top-[calc(74px+5vh)]",
    titleLineHeight: "leading-[0.95]",
    captionTitle: "Routes & Schedules",
    captionBody:
      "Inspect city corridors, intermediate stops, departure windows, and live schedule updates.",
  },
];

// Top -> Middle -> Bottom order matching slides 3 -> 2 -> 1
export const RAIL_THUMBNAILS = [
  {
    slideIndex: 2,
    label: "Terminal & Corridors",
    image: "/images/hero-terminal-corridor.jpg",
  },
  {
    slideIndex: 1,
    label: "Cabin & Seat Layouts",
    image: "/images/hero-cabin-sunset.jpg",
  },
  {
    slideIndex: 0,
    label: "Intercity Express Fleet",
    image: "/images/hero-coach-viaduct.jpg",
  },
];

export const getCoachVisual = (bus) => {
  if (bus?.imageUrl) return bus.imageUrl;
  const type = bus?.busType;
  if (type === "Sleeper" || type === "Semi-Sleeper") {
    return "/images/hero-cabin-sunset.jpg";
  }
  if (type === "Non-AC") {
    return "/images/hero-terminal-corridor.jpg";
  }
  return "/images/hero-coach-viaduct.jpg";
};

export const formatFare = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "—";
  return `₹${num.toLocaleString("en-IN")}`;
};

export const formatDuration = (minutes) => {
  const mins = Number(minutes);
  if (!Number.isFinite(mins) || mins <= 0) return "—";
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (!hrs) return `${rem}m`;
  return rem ? `${hrs}h ${rem}m` : `${hrs}h`;
};

export const formatShortDate = (isoValue) => {
  if (!isoValue) return "—";
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};
