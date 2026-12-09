import { createElement, useEffect } from "react";
import {
  Bot,
  BusFront,
  CalendarDays,
  CircleHelp,
  Info,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Settings2,
  UserRound,
  X,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/useAuth";
import { cn } from "@/lib/utils";

const primaryItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/buses", label: "Buses", icon: BusFront },
  { to: "/routes", label: "Where to go (Routes)", icon: MapPinned },
  { to: "/schedules", label: "Schedules", icon: CalendarDays },
  { to: "/ai-chat", label: "Transit AI", icon: Bot },
];

const accountItems = [
  { to: "/profile", label: "Profile", icon: UserRound },
  { to: "/settings", label: "Settings", icon: Settings2 },
  { to: "/about", label: "About", icon: Info },
  { to: "/help", label: "Help & diagnostics", icon: CircleHelp },
];

const Sidebar = ({ open, onClose }) => {
  const { user, logout, socketStatus, socketId } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleLogout = async () => {
    onClose();
    await logout();
    navigate("/login");
  };

  if (!open) return null;

  const renderLinks = (items) =>
    items.map(({ to, label, icon: IconComponent, end }) => (
      <NavLink
        key={to}
        to={to}
        end={end}
        onClick={onClose}
        className={({ isActive }) =>
          cn(
            "focus-ring flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors",
            isActive
              ? "bg-[#1d1a1c] text-white"
              : "text-[#5c5156] hover:bg-[#fbe7da] hover:text-[#1d1a1c]"
          )
        }
      >
        {createElement(IconComponent, {
          size: 17,
          strokeWidth: 1.7,
          "aria-hidden": "true",
        })}
        <span>{label}</span>
      </NavLink>
    ));

  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      <button
        type="button"
        aria-label="Close menu backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-[rgba(29,26,28,0.35)] backdrop-blur-xs"
      />

      <aside
        id="primary-navigation"
        aria-label="Account and navigation menu"
        className="relative z-10 flex h-full w-[min(90vw,22rem)] flex-col border-l border-[rgba(29,26,28,0.1)] bg-[#fdf6f1] p-6 text-[#1d1a1c] shadow-[-24px_0_64px_rgba(90,45,40,0.2)] animate-in slide-in-from-right duration-200"
      >
        <div className="flex items-center justify-between border-b border-[rgba(29,26,28,0.08)] pb-4">
          <div className="flex items-center gap-3 min-w-0">
            {user?.imageUrl ? (
              <img
                src={user.imageUrl}
                alt=""
                className="size-10 rounded-full object-cover border border-[rgba(29,26,28,0.12)]"
              />
            ) : (
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#1d1a1c] text-sm font-semibold text-white">
                {user?.name?.slice(0, 1).toUpperCase() || "T"}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#1d1a1c]">
                {user?.name}
              </p>
              <p className="mono-data text-[10px] uppercase tracking-wider text-[#8a7f83]">
                {user?.role} · {socketStatus}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="focus-ring inline-flex size-10 items-center justify-center rounded-full border border-[rgba(29,26,28,0.12)] text-[#5c5156] hover:bg-[#1d1a1c] hover:text-white"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 flex-1 space-y-5 overflow-y-auto pr-1">
          <div>
            <p className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a7f83]">
              Explore &amp; Manage
            </p>
            <nav className="space-y-1">{renderLinks(primaryItems)}</nav>
          </div>

          <div className="border-t border-[rgba(29,26,28,0.08)] pt-4">
            <p className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a7f83]">
              Account &amp; Info
            </p>
            <nav className="space-y-1">{renderLinks(accountItems)}</nav>
          </div>
        </div>

        <div className="mt-4 space-y-3 border-t border-[rgba(29,26,28,0.08)] pt-4">
          {socketId && (
            <p className="mono-data truncate text-[11px] text-[#8a7f83]">
              Socket: {socketId}
            </p>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="focus-ring flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[rgba(29,26,28,0.16)] bg-white px-4 text-sm font-semibold text-[#1d1a1c] transition-colors hover:bg-[#ff4d5e] hover:border-[#ff4d5e] hover:text-white"
          >
            <LogOut size={16} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>
    </div>
  );
};

export default Sidebar;
