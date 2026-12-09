import { useCallback, useEffect, useState } from "react";
import api from "@/services/api";
import socket from "@/services/socket";
import { AuthContext } from "@/context/useAuth";

const SESSION_FLAG = "bus_reserve_has_session";

export const AuthProvider = ({ children }) => {
  const [user, setUserState] = useState(null);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(SESSION_FLAG))
  );
  const [socketStatus, setSocketStatus] = useState("offline");
  const [socketId, setSocketId] = useState("");
  const [recentEvents, setRecentEvents] = useState([]);

  const setUser = useCallback((nextUser) => {
    if (nextUser) {
      localStorage.setItem(SESSION_FLAG, "1");
    } else {
      localStorage.removeItem(SESSION_FLAG);
    }
    setUserState(nextUser);
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const response = await api.get("/api/auth/profile");
      const profileUser = response.data?.user || null;
      setUser(profileUser);
      return profileUser;
    } catch {
      setUser(null);
      return null;
    }
  }, [setUser]);

  const logout = useCallback(async () => {
    try {
      await api.post("/api/auth/logout");
    } finally {
      setUser(null);
    }
  }, [setUser]);

  useEffect(() => {
    if (!localStorage.getItem(SESSION_FLAG)) {
      return undefined;
    }

    let cancelled = false;

    const loadProfile = async () => {
      try {
        const response = await api.get("/api/auth/profile");
        if (!cancelled) {
          const profileUser = response.data?.user || null;
          if (!profileUser) {
            localStorage.removeItem(SESSION_FLAG);
          }
          setUserState(profileUser);
        }
      } catch {
        if (!cancelled) {
          localStorage.removeItem(SESSION_FLAG);
          setUserState(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    const timerId = setTimeout(loadProfile, 0);

    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }, []);

  const userId = user?._id;
  useEffect(() => {
    if (!userId) {
      socket.disconnect();
      setSocketStatus("offline");
      setSocketId("");
      return undefined;
    }

    const onConnect = () => { setSocketStatus("connected"); setSocketId(socket.id || ""); };
    const onDisconnect = () => { setSocketStatus("reconnecting"); setSocketId(""); };
    const onConnectError = () => { setSocketStatus("offline"); setSocketId(""); };
    const record = (kind) => (payload) => {
      const entry = { id: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, kind, action: payload?.action || "updated", at: new Date() };
      setRecentEvents((current) => [entry, ...current].slice(0, 5));
    };
    const onBus = record("Fleet");
    const onRoute = record("Route");
    const onSchedule = record("Schedule");
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("buses:updated", onBus);
    socket.on("routes:updated", onRoute);
    socket.on("schedules:updated", onSchedule);
    if (socket.connected) onConnect();
    else { setSocketStatus("connecting"); socket.connect(); }

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("buses:updated", onBus);
      socket.off("routes:updated", onRoute);
      socket.off("schedules:updated", onSchedule);
      socket.disconnect();
    };
  }, [userId]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        setUser,
        refreshProfile,
        logout,
        socketStatus,
        socketId,
        recentEvents,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
