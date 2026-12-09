import { useCallback, useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  CalendarClock,
  Info,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/useAuth";
import { scheduleSchema } from "@/lib/schemas";
import api from "@/services/api";
import socket from "@/services/socket";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PaginationControls from "@/components/PaginationControls";
import ConfirmDialog from "@/components/ConfirmDialog";

const toDateTimeLocal = (isoValue) => {
  if (!isoValue) return "";
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
};

const formatDisplayDate = (isoValue) => {
  if (!isoValue) return "—";
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
};

const defaultScheduleValues = {
  bus: "",
  route: "",
  departureTime: "",
  arrivalTime: "",
  price: 500,
  boardingPoint: "",
  droppingPoint: "",
  status: "scheduled",
};

const selectClass =
  "flex h-11 w-full rounded-xl border border-[rgba(29,26,28,0.15)] bg-white px-3.5 py-2 text-sm text-[#1d1a1c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d1a1c]";

const Schedules = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [schedules, setSchedules] = useState([]);
  const [activeBuses, setActiveBuses] = useState([]);
  const [activeRoutes, setActiveRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [actionMsg, setActionMsg] = useState("");
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(scheduleSchema),
    defaultValues: defaultScheduleValues,
  });

  const fetchSchedules = useCallback(async () => {
    try {
      const response = await api.get("/api/schedules", { params: { page } });
      setSchedules(response.data?.schedules || []);
      const pages = response.data?.pagination?.pages || 1;
      setTotalPages(pages);
      setPage((current) => Math.min(current, pages));
      setErrorMsg("");
      setIsUnauthorized(false);
    } catch (error) {
      const status = error.response?.status;
      setIsUnauthorized(status === 401);
      setErrorMsg(
        status === 401
          ? "Please sign in to view schedules."
          : error.response?.data?.message || "Failed to load schedules."
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const scheduleRes = await api.get("/api/schedules", { params: { page } });
        if (!cancelled) {
          setSchedules(scheduleRes.data?.schedules || []);
          const pages = scheduleRes.data?.pagination?.pages || 1;
          setTotalPages(pages);
          setPage((current) => Math.min(current, pages));
          setErrorMsg("");
          setIsUnauthorized(false);
        }

        if (isAdmin) {
          const [busesRes, routesRes] = await Promise.all([
            api.get("/api/buses"),
            api.get("/api/routes"),
          ]);
          if (!cancelled) {
            setActiveBuses(
              (busesRes.data?.buses || []).filter((b) => b.status === "active")
            );
            setActiveRoutes(
              (routesRes.data?.routes || []).filter(
                (r) => r.status === "active"
              )
            );
          }
        }
      } catch (error) {
        if (error.code === "ERR_CANCELED" || error.name === "CanceledError") {
          return;
        }
        if (!cancelled) {
          const status = error.response?.status;
          setIsUnauthorized(status === 401);
          setErrorMsg(
            status === 401
              ? "Please sign in to view schedules."
              : error.response?.data?.message || "Failed to load schedules."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadInitial();

    const handleRealtimeUpdate = () => {
      fetchSchedules();
    };
    socket.on("schedules:updated", handleRealtimeUpdate);

    return () => {
      cancelled = true;
      socket.off("schedules:updated", handleRealtimeUpdate);
    };
  }, [fetchSchedules, isAdmin, page]);

  const startEdit = (schedule) => {
    setEditingSchedule(schedule);
    setActionMsg("");
    reset({
      bus: schedule.bus?._id || "",
      route: schedule.route?._id || "",
      departureTime: toDateTimeLocal(schedule.departureTime),
      arrivalTime: toDateTimeLocal(schedule.arrivalTime),
      price: schedule.price,
      boardingPoint: schedule.boardingPoint,
      droppingPoint: schedule.droppingPoint,
      status: schedule.status,
    });
  };

  const cancelEdit = () => {
    setEditingSchedule(null);
    reset(defaultScheduleValues);
  };

  const onSubmit = async (values) => {
    setActionMsg("");
    setErrorMsg("");
    try {
      const payload = {
        bus: values.bus,
        route: values.route,
        departureTime: new Date(values.departureTime).toISOString(),
        arrivalTime: new Date(values.arrivalTime).toISOString(),
        price: values.price,
        boardingPoint: values.boardingPoint,
        droppingPoint: values.droppingPoint,
        status: values.status,
      };

      if (editingSchedule) {
        await api.put(`/api/schedules/${editingSchedule._id}`, payload);
        setActionMsg("Schedule updated successfully.");
      } else {
        await api.post("/api/schedules", payload);
        setActionMsg("Schedule created successfully.");
      }

      cancelEdit();
      await fetchSchedules();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Failed to save schedule.");
    }
  };

  const handleDelete = async (scheduleId) => {
    setActionMsg("");
    setErrorMsg("");
    try {
      await api.delete(`/api/schedules/${scheduleId}`);
      setActionMsg("Schedule deleted successfully.");
      if (editingSchedule?._id === scheduleId) {
        cancelEdit();
      }
      await fetchSchedules();
    } catch (error) {
      setErrorMsg(
        error.response?.data?.message || "Failed to delete schedule."
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Timetable control</p>
        <h1 className="page-title mt-2">
          Trip Schedules
        </h1>
        <p className="mt-2 text-sm text-soft">
          View bus departures, route assignments, boarding points, and fares.
        </p>
      </div>

      {!isAdmin && user && (
        <div className="flex items-center gap-2 rounded-xl border border-[#f39419]/35 bg-[#fff7ed] px-4 py-3 text-sm text-[#7c2d12]">
          <Info className="h-4 w-4 shrink-0" />
          <span>
            Passenger view: you have read-only access to trip schedules. Only
            administrators can create, edit, or delete schedules.
          </span>
        </div>
      )}

      {errorMsg && (
        <div className="flex flex-col gap-2 rounded-xl border border-[#ff4d5e]/40 bg-[#fff1f2] px-4 py-3 text-sm text-[#9f1239] sm:flex-row sm:items-center sm:justify-between">
          <span>{errorMsg}</span>
          {isUnauthorized && (
            <Link to="/login">
              <Button variant="outline" size="sm">
                Sign In
              </Button>
            </Link>
          )}
        </div>
      )}

      {actionMsg && (
        <div className="animate-in fade-in rounded-xl border border-[#15803d]/35 bg-[#f0fdf4] px-4 py-3 text-sm text-[#14532d]">
          {actionMsg}
        </div>
      )}

      {isAdmin && (
        <Card className="motion-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4 text-sky-400" />
              {editingSchedule ? "Edit Schedule" : "Create New Schedule"}
            </CardTitle>
            <CardDescription>
              Link an active bus and active route with departure/arrival times
              and fare.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <div className="space-y-1.5">
                <Label htmlFor="schedule-bus">Active Bus</Label>
                <select
                  id="schedule-bus"
                  {...register("bus")}
                  className={selectClass}
                >
                  <option value="">Select active bus...</option>
                  {activeBuses.map((bus) => (
                    <option key={bus._id} value={bus._id}>
                      {bus.busName} ({bus.registrationNumber})
                    </option>
                  ))}
                </select>
                {errors.bus && (
                  <p className="text-xs text-red-400">{errors.bus.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="schedule-route">Active Route</Label>
                <select
                  id="schedule-route"
                  {...register("route")}
                  className={selectClass}
                >
                  <option value="">Select active route...</option>
                  {activeRoutes.map((route) => (
                    <option key={route._id} value={route._id}>
                      {route.source} &rarr; {route.destination}
                    </option>
                  ))}
                </select>
                {errors.route && (
                  <p className="text-xs text-red-400">{errors.route.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="schedule-status">Status</Label>
                <select
                  id="schedule-status"
                  {...register("status")}
                  className={selectClass}
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="departureTime">Departure Time</Label>
                <Input
                  id="departureTime"
                  type="datetime-local"
                  {...register("departureTime")}
                />
                {errors.departureTime && (
                  <p className="text-xs text-red-400">
                    {errors.departureTime.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="arrivalTime">Arrival Time</Label>
                <Input
                  id="arrivalTime"
                  type="datetime-local"
                  {...register("arrivalTime")}
                />
                {errors.arrivalTime && (
                  <p className="text-xs text-red-400">
                    {errors.arrivalTime.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="price">Ticket Fare</Label>
                <Input
                  id="price"
                  type="number"
                  min={1}
                  {...register("price")}
                />
                {errors.price && (
                  <p className="text-xs text-red-400">{errors.price.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="boardingPoint">Boarding Point</Label>
                <Input
                  id="boardingPoint"
                  placeholder="Majestic Terminal Bay 4"
                  {...register("boardingPoint")}
                />
                {errors.boardingPoint && (
                  <p className="text-xs text-red-400">
                    {errors.boardingPoint.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="droppingPoint">Dropping Point</Label>
                <Input
                  id="droppingPoint"
                  placeholder="Suburban Bus Stand"
                  {...register("droppingPoint")}
                />
                {errors.droppingPoint && (
                  <p className="text-xs text-red-400">
                    {errors.droppingPoint.message}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2 pt-2">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? "Saving..."
                    : editingSchedule
                      ? "Update Schedule"
                      : "Create Schedule"}
                </Button>
                {editingSchedule && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={cancelEdit}
                  >
                    Cancel Edit
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="motion-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarClock className="h-4 w-4 text-emerald-400" />
            Scheduled Trips
          </CardTitle>
          <CardDescription>
            {schedules.length}{" "}
            {schedules.length === 1 ? "schedule" : "schedules"} listed
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-400 py-4">Loading schedules...</p>
          ) : schedules.length === 0 ? (
            <p className="text-sm text-slate-400 py-4">
              No schedules published yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted">
                    <th className="py-2.5 pr-4">Route</th>
                    <th className="py-2.5 pr-4">Bus</th>
                    <th className="py-2.5 pr-4">Departure</th>
                    <th className="py-2.5 pr-4">Arrival</th>
                    <th className="py-2.5 pr-4">Boarding / Dropping</th>
                    <th className="py-2.5 pr-4">Fare</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {isAdmin && <th className="py-2.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {schedules.map((schedule) => (
                    <tr
                      key={schedule._id}
                      className="transition-colors hover:bg-raised/60"
                    >
                      <td className="py-3 pr-4 font-medium text-foreground">
                        {schedule.route ? (
                          <span className="inline-flex items-center gap-1.5">
                            <span>{schedule.route.source}</span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#f39419]" />
                            <span>{schedule.route.destination}</span>
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 pr-4 text-soft">
                        {schedule.bus
                          ? `${schedule.bus.busName} (${schedule.bus.busType})`
                          : "—"}
                      </td>
                      <td className="py-3 pr-4 text-soft text-xs">
                        {formatDisplayDate(schedule.departureTime)}
                      </td>
                      <td className="py-3 pr-4 text-soft text-xs">
                        {formatDisplayDate(schedule.arrivalTime)}
                      </td>
                      <td className="py-3 pr-4 text-soft">
                        {schedule.boardingPoint} &rarr;{" "}
                        {schedule.droppingPoint}
                      </td>
                      <td className="py-3 pr-4 font-mono font-semibold text-[#15803d]">
                        ₹{schedule.price}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                            schedule.status === "scheduled"
                              ? "bg-[#15803d]/10 text-[#15803d] border-[#15803d]/30"
                              : schedule.status === "cancelled"
                                ? "bg-[#ff4d5e]/12 text-[#be123c] border-[#ff4d5e]/30"
                                : "bg-raised text-soft border-border"
                          }`}
                        >
                          {schedule.status}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => startEdit(schedule)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => setDeleteTarget(schedule)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
        <PaginationControls page={page} pages={totalPages} onPageChange={setPage} />
      </Card>
      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete this schedule?" itemLabel={deleteTarget ? `${deleteTarget.route?.source || "Route"} → ${deleteTarget.route?.destination || "destination"}` : ""} onClose={() => setDeleteTarget(null)} onConfirm={async () => { const target = deleteTarget; if (target) await handleDelete(target._id); setDeleteTarget(null); }} />
    </div>
  );
};

export default Schedules;
