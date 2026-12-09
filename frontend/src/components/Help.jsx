import { BookOpen, KeyRound, Radio, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const Help = () => {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="eyebrow">Operations Guide</p>
        <h1 className="page-title mt-2">Help &amp; Documentation</h1>
        <p className="mt-1 text-sm text-[#5c5156]">
          Quick reference for navigating TransitHub features.
        </p>
      </div>

      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-4 text-[#f39419]" />
              Authentication &amp; Roles
            </CardTitle>
            <CardDescription>
              Registering creates a passenger account; admin accounts are seeded
              on the backend.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-[#5c5156]">
            Use the <strong>Register</strong> page to create a passenger
            account, or sign in with your seeded administrator credentials to
            unlock create, edit, and delete controls on Buses, Routes, and
            Schedules.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Radio className="size-4 text-[#15803d]" />
              Socket.IO Connection Status
            </CardTitle>
            <CardDescription>
              Verifying real-time server connectivity from the top bar or
              Settings.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-[#5c5156]">
            Check the top bar status indicator or{" "}
            <Link to="/settings" className="font-semibold underline">
              System Settings
            </Link>{" "}
            to inspect live WebSocket connection status and your Socket ID.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="size-4 text-[#1d1a1c]" />
              Creating Schedules
            </CardTitle>
            <CardDescription>
              Prerequisites before adding a trip schedule.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-[#5c5156]">
            At least one <strong>active</strong> Bus and one{" "}
            <strong>active</strong> Route must exist before creating a
            schedule. Arrival time must be strictly after departure time.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="size-4 text-[#be123c]" />
              Error Boundary Diagnostic
            </CardTitle>
            <CardDescription>
              Verify client crash recovery via the diagnostic route.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4 text-sm text-[#5c5156]">
            <span>
              Triggers a test exception caught by the root ErrorBoundary fallback
              screen.
            </span>
            <Link
              to="/crash"
              className="shrink-0 rounded-full border border-[rgba(29,26,28,0.18)] px-3.5 py-1.5 text-xs font-semibold text-[#1d1a1c] hover:bg-[#1d1a1c] hover:text-white"
            >
              Test /crash
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Help;
