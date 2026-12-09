import { useEffect, useState } from "react";
import { ChevronDown, Globe, Menu, UserRound } from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/useAuth";

const HERO_ROUTES = new Set(["/"]);

const Navbar = ({ sidebarOpen, onToggleSidebar, detailOpen = false }) => {
  const { user, socketStatus, socketId } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolledPastThreshold, setScrolledPastThreshold] = useState(false);

  const isHeroRoute = HERO_ROUTES.has(location.pathname);

  useEffect(() => {
    const onScroll = () => {
      const threshold = window.innerHeight * 0.3;
      setScrolledPastThreshold(window.scrollY > threshold);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [location.pathname]);

  const isSolid = !isHeroRoute || scrolledPastThreshold || detailOpen;
  const isAdmin = user?.role === "admin";
  const statusLabel = {
    connected: "Live",
    connecting: "Syncing",
    reconnecting: "Reconnecting",
    offline: "Offline",
  }[socketStatus];

  const handleBrandClick = () => {
    window.dispatchEvent(new CustomEvent("transithub:close-detail"));
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 h-[74px] border-b transition-[background-color,color,border-color] duration-500 ${
        isSolid
          ? "border-[rgba(29,26,28,0.08)] bg-[rgba(247,217,198,0.86)] text-[#1d1a1c] backdrop-blur-[14px]"
          : "border-[rgba(255,255,255,0.28)] bg-transparent text-[rgba(255,255,255,0.92)]"
      }`}
    >
      <div className="flex h-full w-full items-center justify-between px-[clamp(20px,9.5vw,170px)]">
        {/* Left: Wordmark + 1x42 divider + Role indicator */}
        <div className="flex items-center">
          <Link
            to="/"
            onClick={handleBrandClick}
            className="focus-ring font-urbanist text-[26px] font-light tracking-tight transition-opacity hover:opacity-80"
          >
            TransitHub
          </Link>

          <span
            aria-hidden="true"
            className="mx-[28px] hidden h-[42px] w-px bg-current opacity-45 sm:block"
          />

          {user && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="focus-ring hidden items-center gap-1.5 text-[12.5px] font-medium tracking-wide opacity-90 transition-opacity hover:opacity-100 sm:inline-flex"
            >
              <span>{isAdmin ? "Admin Ops" : "Passengers"}</span>
              <ChevronDown size={13} strokeWidth={1.8} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Center: Editorial navigation links with left-in/right-out wipe */}
        {user && (
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-[44px] min-[1001px]:flex"
          >
            {[
              { to: "/buses", label: "Buses" },
              { to: "/routes", label: "Where to go" },
              { to: "/schedules", label: "Schedules" },
              { to: "/ai-chat", label: "Transit AI" },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className="nav-wipe-link focus-ring text-[14.5px] font-normal tracking-wide"
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}

        {/* Right: Live telemetry dot + Globe + Signature Pill Button */}
        <div className="flex items-center gap-3.5 sm:gap-4">
          {user && (
            <button
              type="button"
              onClick={() => navigate("/settings")}
              title={
                socketId
                  ? `Socket.IO ${statusLabel} (${socketId})`
                  : `Socket.IO ${statusLabel}`
              }
              className="focus-ring hidden items-center gap-2 text-[14px] font-normal opacity-90 transition-opacity hover:opacity-100 min-[1001px]:inline-flex"
            >
              <span
                className={`size-2 rounded-full ${
                  socketStatus === "connected"
                    ? "status-pulse bg-[#15803d]"
                    : socketStatus === "offline"
                      ? "bg-[#ff4d5e]"
                      : "bg-[#f39419]"
                }`}
              />
              <span>{statusLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate(user ? "/routes" : "/login")}
            aria-label="Explore network routes"
            className="focus-ring inline-flex size-8 items-center justify-center rounded-full opacity-90 transition-opacity hover:opacity-100"
          >
            <Globe size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>

          {user ? (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label={
                sidebarOpen ? "Close account menu" : "Open account menu"
              }
              aria-expanded={sidebarOpen}
              className={`focus-ring inline-flex items-center gap-2 rounded-[9px] border-[1.5px] px-2.5 py-1.5 transition-all ${
                isSolid
                  ? "border-[rgba(29,26,28,0.28)] bg-white/40 hover:bg-white/75"
                  : "border-[rgba(255,255,255,0.65)] bg-white/10 hover:bg-white/20"
              }`}
            >
              <Menu size={16} strokeWidth={1.75} aria-hidden="true" />
              {user.imageUrl ? (
                <img
                  src={user.imageUrl}
                  alt=""
                  className="size-[22px] rounded-full object-cover"
                />
              ) : (
                <span
                  className={`grid size-[22px] place-items-center rounded-full ${
                    isSolid
                      ? "bg-[#1d1a1c] text-white"
                      : "bg-white text-[#1d1a1c]"
                  }`}
                >
                  <UserRound size={13} strokeWidth={2} aria-hidden="true" />
                </span>
              )}
            </button>
          ) : (
            <Link
              to="/register"
              className="focus-ring rounded-full border-[1.5px] border-current px-4 py-1.5 text-[13px] font-medium transition-opacity hover:opacity-80"
            >
              Register
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
