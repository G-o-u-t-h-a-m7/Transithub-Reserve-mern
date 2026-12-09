import { lazy, Suspense, useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { useAuth } from "@/context/useAuth";
import CustomCursor from "@/components/CustomCursor";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { Button } from "@/components/ui/button";

const About = lazy(() => import("@/components/About"));
const Help = lazy(() => import("@/components/Help"));
const Settings = lazy(() => import("@/components/Settings"));
const AiChat = lazy(() => import("@/pages/AiChat"));
const Buses = lazy(() => import("@/pages/Buses"));
const Crash = lazy(() => import("@/pages/Crash"));
const DashBoard = lazy(() => import("@/pages/DashBoard"));
const Login = lazy(() => import("@/pages/Login"));
const Profile = lazy(() => import("@/pages/Profile"));
const Register = lazy(() => import("@/pages/Register"));
const RoutesPage = lazy(() => import("@/pages/RoutesPage"));
const Schedules = lazy(() => import("@/pages/Schedules"));

const RouteLoader = () => (
  <div
    className="flex min-h-56 items-center justify-center gap-3 text-sm text-[#5c5156]"
    role="status"
  >
    <span className="size-6 animate-spin rounded-full border-2 border-[#f39419] border-t-transparent" />
    Loading page…
  </div>
);

const NotFound = () => (
  <div className="flex flex-col items-center justify-center space-y-4 py-24 text-center">
    <h1 className="font-display text-6xl text-[#1d1a1c]">404</h1>
    <p className="text-sm text-[#5c5156]">
      The page you requested could not be found.
    </p>
    <Link to="/">
      <Button variant="ink">Back to Dashboard</Button>
    </Link>
  </div>
);

const AppRoutes = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    const onDetailState = (event) => {
      setDetailOpen(Boolean(event.detail?.open));
    };
    window.addEventListener("transithub:detail-state", onDetailState);
    return () => {
      window.removeEventListener("transithub:detail-state", onDetailState);
    };
  }, []);

  if (loading) {
    return (
      <div className="app-shell flex min-h-screen flex-col items-center justify-center gap-3 text-sm text-[#5c5156]">
        <span className="size-8 animate-spin rounded-full border-2 border-[#f39419] border-t-transparent" />
        <span>Checking session…</span>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <CustomCursor />
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </>
    );
  }

  const isDashboard = location.pathname === "/";

  return (
    <div className="app-shell flex min-h-screen flex-col overflow-x-clip">
      <CustomCursor />
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <Navbar
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        detailOpen={detailOpen}
      />

      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main
        id="main-content"
        tabIndex="-1"
        className={
          isDashboard
            ? "w-full flex-1"
            : "mx-auto w-full max-w-[1600px] flex-1 px-5 pb-12 pt-[104px] sm:px-[clamp(20px,9.5vw,170px)]"
        }
      >
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<DashBoard />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/register" element={<Navigate to="/" replace />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/buses" element={<Buses />} />
            <Route path="/routes" element={<RoutesPage />} />
            <Route path="/schedules" element={<Schedules />} />
            <Route path="/ai-chat" element={<AiChat />} />
            <Route path="/about" element={<About />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/help" element={<Help />} />
            <Route path="/crash" element={<Crash />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />
    </div>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
};

export default App;
