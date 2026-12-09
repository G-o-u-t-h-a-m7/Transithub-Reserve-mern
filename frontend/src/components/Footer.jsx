const Footer = () => {
  return (
    <footer className="border-t border-[rgba(29,26,28,0.08)] bg-[#fdf0e7]/80 px-5 py-5 text-xs text-[#5c5156] sm:px-[clamp(20px,9.5vw,170px)]">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <span>
          TransitHub — Bus Reservation &amp; Real-Time Fleet Operations
        </span>
        <span className="mono-data text-[11px] uppercase tracking-wider text-[#8a7f83]">
          Milestone 01 · Fleet &amp; Schedule Control
        </span>
      </div>
    </footer>
  );
};

export default Footer;
