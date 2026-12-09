import { CLOUD_TEXTURE_URL } from "@/lib/transitVisuals";

const VolumetricClouds = ({ bankRef, topRef }) => {
  return (
    <>
      {/* Top inverted cloud layer — fades in on scroll */}
      <div
        ref={topRef}
        aria-hidden="true"
        className="pointer-events-none absolute -left-[4%] -right-[4%] -top-[30%] z-[7] h-[80%] opacity-0 mix-blend-screen"
      >
        <div
          className="cloud-layer-top h-full w-full -scale-y-100 bg-cover bg-center"
          style={{ backgroundImage: `url("${CLOUD_TEXTURE_URL}")` }}
        />
      </div>

      {/* Bottom cloud bank — dual screen-blended drifting layers */}
      <div
        ref={bankRef}
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[6%] -left-[4%] -right-[4%] z-[7] h-[78%] origin-bottom mix-blend-screen"
      >
        <div
          className="cloud-layer-back absolute inset-0 bg-cover bg-bottom"
          style={{ backgroundImage: `url("${CLOUD_TEXTURE_URL}")` }}
        />
        <div
          className="cloud-layer-front absolute inset-0 bg-cover bg-bottom"
          style={{ backgroundImage: `url("${CLOUD_TEXTURE_URL}")` }}
        />
      </div>

      {/* Bottom peach melt into #f7d9c6 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[8] h-[46%]"
        style={{
          background:
            "linear-gradient(180deg, rgba(247,217,198,0) 0%, rgba(247,217,198,0.45) 45%, rgba(247,217,198,0.92) 82%, #f7d9c6 100%)",
        }}
      />
    </>
  );
};

export default VolumetricClouds;
