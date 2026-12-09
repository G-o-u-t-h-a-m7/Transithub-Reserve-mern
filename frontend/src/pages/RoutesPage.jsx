import { useCallback, useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Info, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/useAuth";
import { routeSchema } from "@/lib/schemas";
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

const defaultRouteValues = {
  source: "",
  destination: "",
  intermediateStopsText: "",
  distanceKm: 100,
  estimatedDurationMinutes: 120,
  status: "active",
};

const selectClass =
  "flex h-11 w-full rounded-xl border border-[rgba(29,26,28,0.15)] bg-white px-3.5 py-2 text-sm text-[#1d1a1c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d1a1c]";

const RoutesPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [actionMsg, setActionMsg] = useState("");
  const [editingRoute, setEditingRoute] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(routeSchema),
    defaultValues: defaultRouteValues,
  });

  const fetchRoutes = useCallback(async () => {
    try {
      const response = await api.get("/api/routes", { params: { page } });
      setRoutes(response.data?.routes || []);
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
          ? "Please sign in to view routes."
          : error.response?.data?.message || "Failed to load routes."
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const response = await api.get("/api/routes", { params: { page } });
        if (!cancelled) {
          setRoutes(response.data?.routes || []);
          const pages = response.data?.pagination?.pages || 1;
          setTotalPages(pages);
          setPage((current) => Math.min(current, pages));
          setErrorMsg("");
          setIsUnauthorized(false);
        }
      } catch (error) {
        if (!cancelled) {
          const status = error.response?.status;
          setIsUnauthorized(status === 401);
          setErrorMsg(
            status === 401
              ? "Please sign in to view routes."
              : error.response?.data?.message || "Failed to load routes."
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
      fetchRoutes();
    };
    socket.on("routes:updated", handleRealtimeUpdate);

    return () => {
      cancelled = true;
      socket.off("routes:updated", handleRealtimeUpdate);
    };
  }, [fetchRoutes, page]);

  const startEdit = (route) => {
    setEditingRoute(route);
    setActionMsg("");
    reset({
      source: route.source,
      destination: route.destination,
      intermediateStopsText: (route.intermediateStops || []).join(", "),
      distanceKm: route.distanceKm,
      estimatedDurationMinutes: route.estimatedDurationMinutes,
      status: route.status,
    });
  };

  const cancelEdit = () => {
    setEditingRoute(null);
    reset(defaultRouteValues);
  };

  const onSubmit = async (values) => {
    setActionMsg("");
    setErrorMsg("");
    try {
      const intermediateStops = (values.intermediateStopsText || "")
        .split(",")
        .map((stop) => stop.trim())
        .filter(Boolean);

      const payload = {
        source: values.source,
        destination: values.destination,
        intermediateStops,
        distanceKm: values.distanceKm,
        estimatedDurationMinutes: values.estimatedDurationMinutes,
        status: values.status,
      };

      if (editingRoute) {
        await api.put(`/api/routes/${editingRoute._id}`, payload);
        setActionMsg("Route updated successfully.");
      } else {
        await api.post("/api/routes", payload);
        setActionMsg("Route created successfully.");
      }

      cancelEdit();
      await fetchRoutes();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Failed to save route.");
    }
  };

  const handleDelete = async (routeId) => {
    setActionMsg("");
    setErrorMsg("");
    try {
      await api.delete(`/api/routes/${routeId}`);
      setActionMsg("Route deleted successfully.");
      if (editingRoute?._id === routeId) {
        cancelEdit();
      }
      await fetchRoutes();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Failed to delete route.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Network planning</p>
        <h1 className="page-title mt-2">
          Transit Routes
        </h1>
        <p className="mt-2 text-sm text-soft">
          Explore city corridors, intermediate stops, distances, and durations.
        </p>
      </div>

      {!isAdmin && user && (
        <div className="flex items-center gap-2 rounded-xl border border-[#f39419]/35 bg-[#fff7ed] px-4 py-3 text-sm text-[#7c2d12]">
          <Info className="h-4 w-4 shrink-0" />
          <span>
            Passenger view: you have read-only access to routes. Only
            administrators can create, edit, or delete routes.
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
              {editingRoute
                ? `Edit Route: ${editingRoute.source} → ${editingRoute.destination}`
                : "Add New Route"}
            </CardTitle>
            <CardDescription>
              Define origin, destination, intermediate stops, and travel
              metrics.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <div className="space-y-1.5">
                <Label htmlFor="source">Source</Label>
                <Input
                  id="source"
                  placeholder="Bengaluru"
                  {...register("source")}
                />
                {errors.source && (
                  <p className="text-xs text-red-400">
                    {errors.source.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="destination">Destination</Label>
                <Input
                  id="destination"
                  placeholder="Mysuru"
                  {...register("destination")}
                />
                {errors.destination && (
                  <p className="text-xs text-red-400">
                    {errors.destination.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="route-status">Status</Label>
                <select
                  id="route-status"
                  {...register("status")}
                  className={selectClass}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="distanceKm">Distance (km)</Label>
                <Input
                  id="distanceKm"
                  type="number"
                  min={1}
                  {...register("distanceKm")}
                />
                {errors.distanceKm && (
                  <p className="text-xs text-red-400">
                    {errors.distanceKm.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="estimatedDurationMinutes">
                  Estimated Duration (minutes)
                </Label>
                <Input
                  id="estimatedDurationMinutes"
                  type="number"
                  min={1}
                  {...register("estimatedDurationMinutes")}
                />
                {errors.estimatedDurationMinutes && (
                  <p className="text-xs text-red-400">
                    {errors.estimatedDurationMinutes.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="intermediateStopsText">
                  Intermediate Stops (comma-separated)
                </Label>
                <Input
                  id="intermediateStopsText"
                  placeholder="Ramanagara, Maddur, Mandya"
                  {...register("intermediateStopsText")}
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2 pt-2">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? "Saving..."
                    : editingRoute
                      ? "Update Route"
                      : "Create Route"}
                </Button>
                {editingRoute && (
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
            <MapPin className="h-4 w-4 text-indigo-400" />
            Available Routes
          </CardTitle>
          <CardDescription>
            {routes.length} {routes.length === 1 ? "route" : "routes"}{" "}
            configured
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-400 py-4">Loading routes...</p>
          ) : routes.length === 0 ? (
            <p className="text-sm text-slate-400 py-4">
              No routes configured yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted">
                    <th className="py-2.5 pr-4">Corridor</th>
                    <th className="py-2.5 pr-4">Stops</th>
                    <th className="py-2.5 pr-4">Distance</th>
                    <th className="py-2.5 pr-4">Est. Duration</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {isAdmin && <th className="py-2.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {routes.map((route) => (
                    <tr
                      key={route._id}
                      className="transition-colors hover:bg-raised/60"
                    >
                      <td className="py-3 pr-4 font-medium text-foreground">
                        <span className="inline-flex items-center gap-2">
                          <span>{route.source}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#f39419]" />
                          <span>{route.destination}</span>
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-soft">
                        {route.intermediateStops?.length
                          ? route.intermediateStops.join(", ")
                          : "Direct"}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-[#b45309]">
                        {route.distanceKm} km
                      </td>
                      <td className="py-3 pr-4 text-soft">
                        {route.estimatedDurationMinutes} min
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                            route.status === "active"
                              ? "bg-[#15803d]/10 text-[#15803d] border-[#15803d]/30"
                              : "bg-raised text-soft border-border"
                          }`}
                        >
                          {route.status}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => startEdit(route)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => setDeleteTarget(route)}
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
      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete this route?" itemLabel={deleteTarget ? `${deleteTarget.source} → ${deleteTarget.destination}` : ""} onClose={() => setDeleteTarget(null)} onConfirm={async () => { const target = deleteTarget; if (target) await handleDelete(target._id); setDeleteTarget(null); }} />
    </div>
  );
};

export default RoutesPage;
