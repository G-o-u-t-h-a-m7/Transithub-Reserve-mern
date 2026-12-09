import { Bus, Route, ShieldCheck, Zap } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const About = () => {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="eyebrow">Architecture Overview</p>
        <h1 className="page-title mt-2">About TransitHub</h1>
        <p className="mt-1 text-sm text-[#5c5156]">
          Bus Reservation and Real-Time Seat Allocation System — Milestone 1:
          Core Foundation &amp; Management.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-[#f39419]" />
              Role-Based Access Control
            </CardTitle>
            <CardDescription>
              Secure HTTP-only JWT authentication for passengers and fleet
              administrators.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-[#5c5156]">
            Passengers browse fleets, routes, and active schedules, while
            administrators manage buses, routes, and trip timetables.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="size-4 text-[#15803d]" />
              Real-Time Socket.IO Sync
            </CardTitle>
            <CardDescription>
              Live event broadcasting across connected clients.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-[#5c5156]">
            Mutations on buses, routes, and schedules trigger instant Socket.IO
            events so dashboards and views stay synchronized.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bus className="size-4 text-[#1d1a1c]" />
              Fleet &amp; Layout Modeling
            </CardTitle>
            <CardDescription>
              Configurable seat layouts (2+2, 2+1, 1+1) and amenities.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-[#5c5156]">
            Each bus stores capacity, row/column configuration, status, and
            optional Cloudinary-hosted vehicle imagery.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Route className="size-4 text-[#b45309]" />
              Validated Schedule Linking
            </CardTitle>
            <CardDescription>
              Integrity checks across active buses and routes.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-[#5c5156]">
            Schedules enforce active bus and route status as well as strict
            chronological arrival times before persistence.
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default About;
