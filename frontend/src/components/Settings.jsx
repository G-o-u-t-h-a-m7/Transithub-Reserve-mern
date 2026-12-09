import { useEffect, useState } from "react";
import { Activity, Server, Sliders, UserCheck } from "lucide-react";
import { useAuth } from "@/context/useAuth";
import api from "@/services/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const Settings = () => {
  const { user, socketStatus, socketId } = useAuth();
  const [health, setHealth] = useState(null);
  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
  const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

  useEffect(() => {
    let active = true;
    api
      .get("/api/health")
      .then((res) => {
        if (active) setHealth(res.data);
      })
      .catch(() => {
        if (active) setHealth({ status: "unavailable", database: "unknown" });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="eyebrow">Environment &amp; Telemetry</p>
        <h1 className="page-title mt-2">System Settings</h1>
        <p className="mt-1 text-sm text-[#5c5156]">
          Endpoint configuration, database health, and active session summary.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="size-4 text-[#f39419]" />
              Client Endpoints
            </CardTitle>
            <CardDescription>
              Configured API and Socket.IO base URLs.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-[#5c5156]">
            <div>
              <span className="text-[#8a7f83]">REST API URL:</span>{" "}
              <code className="mono-data rounded-md bg-[#fdf0e7] px-2 py-0.5 text-xs text-[#1d1a1c]">
                {apiUrl}
              </code>
            </div>
            <div>
              <span className="text-[#8a7f83]">Socket.IO URL:</span>{" "}
              <code className="mono-data rounded-md bg-[#fdf0e7] px-2 py-0.5 text-xs text-[#1d1a1c]">
                {socketUrl}
              </code>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="size-4 text-[#15803d]" />
              Session Context
            </CardTitle>
            <CardDescription>
              Authenticated account, RBAC role, and Socket ID.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-[#5c5156]">
            <div>
              <span className="text-[#8a7f83]">Signed in as:</span>{" "}
              <span className="font-semibold text-[#1d1a1c]">
                {user ? user.email : "Guest (Not signed in)"}
              </span>
            </div>
            <div>
              <span className="text-[#8a7f83]">Access Role:</span>{" "}
              <span className="inline-flex items-center rounded-full bg-[#1d1a1c] px-2.5 py-0.5 text-xs font-medium uppercase text-white">
                {user?.role || "anonymous"}
              </span>
            </div>
            <div>
              <span className="text-[#8a7f83]">Socket:</span>{" "}
              <span className="mono-data text-xs text-[#1d1a1c]">
                {socketStatus} {socketId ? `(${socketId})` : ""}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="size-4 text-[#15803d]" />
            Server &amp; Database Health
          </CardTitle>
          <CardDescription>
            Live status from <code className="mono-data">GET /api/health</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3 text-xs">
          <span className="rounded-full border border-[rgba(29,26,28,0.1)] bg-[#fdf0e7] px-3.5 py-1.5 font-medium text-[#1d1a1c]">
            API: {health?.status || "checking…"}
          </span>
          <span className="rounded-full border border-[rgba(29,26,28,0.1)] bg-[#fdf0e7] px-3.5 py-1.5 font-medium text-[#1d1a1c]">
            Database: {health?.database || "checking…"}
          </span>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sliders className="size-4 text-[#f39419]" />
            Milestone 1 Scope
          </CardTitle>
          <CardDescription>
            Core Foundation, RBAC, Socket.IO &amp; AI Assistant active.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-[#5c5156]">
          Authentication, RBAC enforcement, real-time Socket.IO synchronization,
          Bus/Route/Schedule CRUD modules, Winston logging, and Gemini AI
          assistance are active in this build.
        </CardContent>
      </Card>
    </div>
  );
};

export default Settings;
