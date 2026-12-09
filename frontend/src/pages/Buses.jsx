import { useCallback, useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Bus as BusIcon,
  Eye,
  Info,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/useAuth";
import { busSchema } from "@/lib/schemas";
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
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import { gsap, useGSAP } from "@/lib/motion";
import ImageDropzone from "@/components/ImageDropzone";

const defaultBusValues = {
  busName: "",
  registrationNumber: "",
  operatorName: "",
  busType: "AC",
  seatCapacity: 40,
  rows: 10,
  cols: 4,
  layoutType: "2+2",
  amenitiesText: "",
  status: "active",
};

const selectClass =
  "flex h-11 w-full rounded-xl border border-border bg-raised px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const SeatGrid = ({ rows, cols, layoutType, busType, seatCapacity, title }) => {
  const [selectedSeat, setSelectedSeat] = useState(null);
  const gridRef = useRef(null);
  const previewRows = Math.min(Math.max(Number(rows) || 1, 1), 12);
  const previewCols = Math.min(Math.max(Number(cols) || 1, 1), 5);
  const cap = Number(seatCapacity) || 1;
  const leftSplit = layoutType === "1+1" ? 1 : layoutType === "2+1" ? Math.min(2, Math.ceil(previewCols / 2)) : Math.ceil(previewCols / 2);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => gsap.from(".coach-seat:not(:disabled)", { opacity: 0, y: 5, duration: 0.22, stagger: 0.012, ease: "power2.out" }));
    media.add("(prefers-reduced-motion: reduce)", () => gsap.set(".coach-seat", { clearProps: "all" }));
    return () => media.revert();
  }, { dependencies: [previewRows, previewCols, layoutType, cap], scope: gridRef });

  return (
    <div ref={gridRef} className="space-y-4 rounded-xl border border-border bg-background p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-primary">
          {title || `Live Seat Matrix Preview (${layoutType})`}
        </span>
        <span className="mono-data text-muted">
          {rows} rows &times; {cols} cols · Cap {cap}
        </span>
      </div>
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-surface p-4">
        <div className="mb-4 flex items-center justify-between rounded-lg border border-border bg-raised px-3 py-2 text-[10px] uppercase tracking-wider text-soft"><span>Driver cab</span><BusIcon size={15} aria-hidden="true" /><span>Front</span></div>
        <div className="space-y-2 overflow-x-auto">
        {Array.from({ length: previewRows }).map((_, rowIndex) => (
          <div key={rowIndex} className="flex items-center justify-center gap-1.5">
            <span className="w-7 shrink-0 text-[10px] font-mono text-muted">
              R{rowIndex + 1}
            </span>
            {Array.from({ length: previewCols }).map((__, colIndex) => {
              const seatNumber = rowIndex * previewCols + colIndex + 1;
              const isOverCap = seatNumber > cap;
              const side = colIndex < leftSplit ? "left" : "right";
              const aisle = side === "left" ? colIndex === leftSplit - 1 : colIndex === leftSplit;
              const position = aisle ? "Aisle" : (side === "left" ? colIndex === 0 : colIndex === previewCols - 1) ? "Window" : "Inner seat";
              const seatLabel = `R${rowIndex + 1} · Seat ${seatNumber} · ${position}`;
              return (
                <span key={colIndex} className="contents">
                  {colIndex === leftSplit && <span className="w-4 shrink-0" aria-hidden="true" />}
                  <button type="button" disabled={isOverCap} aria-label={seatLabel} aria-pressed={selectedSeat === seatLabel} onMouseEnter={() => setSelectedSeat(seatLabel)} onFocus={() => setSelectedSeat(seatLabel)} onClick={() => setSelectedSeat(seatLabel)} className={`coach-seat inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border text-[10px] font-semibold ${isOverCap ? "cursor-not-allowed border-dashed border-border text-muted/60" : `border-live/40 bg-live/10 text-live ${busType === "Sleeper" ? "min-h-11 min-w-14 rounded-md" : ""}`}`}>
                    {seatNumber}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
        </div>
        <div className="mt-4 rounded-lg border border-border bg-raised px-3 py-2 text-center text-[10px] uppercase tracking-wider text-muted">Rear engine / coach end</div>
      </div>
      <p aria-live="polite" className="text-xs text-soft">{selectedSeat || "Select a seat to inspect its row and position."}</p>
    </div>
  );
};

const SeatLayoutPreview = ({ control }) => {
  const rowsVal = useWatch({ control, name: "rows" }) || 1;
  const colsVal = useWatch({ control, name: "cols" }) || 1;
  const layoutType = useWatch({ control, name: "layoutType" }) || "2+2";
  const busType = useWatch({ control, name: "busType" }) || "AC";
  const seatCapacity = useWatch({ control, name: "seatCapacity" }) || 1;

  return (
    <SeatGrid
      rows={rowsVal}
      cols={colsVal}
      layoutType={layoutType}
      busType={busType}
      seatCapacity={seatCapacity}
    />
  );
};

const Buses = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [actionMsg, setActionMsg] = useState("");
  const [editingBus, setEditingBus] = useState(null);
  const [inspectedBus, setInspectedBus] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(busSchema),
    defaultValues: defaultBusValues,
  });

  const fetchBuses = useCallback(async () => {
    try {
      const response = await api.get("/api/buses", { params: { page } });
      setBuses(response.data?.buses || []);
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
          ? "Please sign in to view fleet buses."
          : error.response?.data?.message || "Failed to load buses."
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const response = await api.get("/api/buses", { params: { page } });
        if (!cancelled) {
          setBuses(response.data?.buses || []);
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
              ? "Please sign in to view fleet buses."
              : error.response?.data?.message || "Failed to load buses."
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
      fetchBuses();
    };
    socket.on("buses:updated", handleRealtimeUpdate);

    return () => {
      cancelled = true;
      socket.off("buses:updated", handleRealtimeUpdate);
    };
  }, [fetchBuses, page]);

  const startEdit = (bus) => {
    setEditingBus(bus);
    setDrawerOpen(true);
    setActionMsg("");
    setSelectedFile(null);
    reset({
      busName: bus.busName,
      registrationNumber: bus.registrationNumber,
      operatorName: bus.operatorName,
      busType: bus.busType,
      seatCapacity: bus.seatCapacity,
      rows: bus.seatLayout?.rows || 10,
      cols: bus.seatLayout?.cols || 4,
      layoutType: bus.seatLayout?.layoutType || "2+2",
      amenitiesText: (bus.amenities || []).join(", "),
      status: bus.status,
    });
  };

  const cancelEdit = () => {
    setEditingBus(null);
    setDrawerOpen(false);
    setSelectedFile(null);
    reset(defaultBusValues);
  };

  const onSubmit = async (values) => {
    setActionMsg("");
    setErrorMsg("");
    try {
      const amenities = (values.amenitiesText || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      const formData = new FormData();
      formData.append("busName", values.busName);
      formData.append("registrationNumber", values.registrationNumber);
      formData.append("operatorName", values.operatorName);
      formData.append("busType", values.busType);
      formData.append("seatCapacity", String(values.seatCapacity));
      formData.append(
        "seatLayout",
        JSON.stringify({
          rows: values.rows,
          cols: values.cols,
          layoutType: values.layoutType,
        })
      );
      formData.append("amenities", JSON.stringify(amenities));
      formData.append("status", values.status);
      if (selectedFile) {
        formData.append("file", selectedFile);
      }

      if (editingBus) {
        await api.put(`/api/buses/${editingBus._id}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setActionMsg("Bus updated successfully.");
      } else {
        await api.post("/api/buses", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setActionMsg("Bus added successfully.");
      }

      cancelEdit();
      await fetchBuses();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Failed to save bus.");
    }
  };

  const handleDelete = async (busId) => {
    setActionMsg("");
    setErrorMsg("");
    try {
      await api.delete(`/api/buses/${busId}`);
      setActionMsg("Bus deleted successfully.");
      if (editingBus?._id === busId) cancelEdit();
      if (inspectedBus?._id === busId) setInspectedBus(null);
      await fetchBuses();
    } catch (error) {
      setErrorMsg(error.response?.data?.message || "Failed to delete bus.");
    }
  };

  const visibleBuses = buses.filter((bus) => {
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch = !term || [bus.busName, bus.registrationNumber, bus.operatorName, bus.busType].some((value) => value?.toLowerCase().includes(term));
    return matchesSearch && (statusFilter === "all" || bus.status === statusFilter);
  });

  return (
    <div className="space-y-6 lg:space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">Fleet operations / {String(page).padStart(2, "0")}</p><h1 className="page-title mt-2">Bus fleet</h1>
        <p className="mt-2 text-sm text-soft">Vehicle records, coach layouts, amenities and operational status.</p></div>
        {isAdmin && <Button onClick={() => { setEditingBus(null); reset(defaultBusValues); setDrawerOpen(true); }}><Plus size={16} /> Add bus</Button>}
      </div>

      {!isAdmin && user && (
        <div className="flex items-center gap-2 rounded-xl border border-[#f39419]/35 bg-[#fff7ed] px-4 py-3 text-sm text-[#7c2d12]">
          <Info className="h-4 w-4 shrink-0" />
          <span>
            Passenger view: you have read-only access to the bus fleet. Click{" "}
            <strong>Preview Seats</strong> on any bus to inspect its layout.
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
        <div className="animate-in fade-in rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
          {actionMsg}
        </div>
      )}

      {inspectedBus && (
        <Drawer open={Boolean(inspectedBus)} title={`${inspectedBus.busName} floorplan`} description={`${inspectedBus.registrationNumber} · ${inspectedBus.busType} · ${inspectedBus.seatCapacity} seats`} onClose={() => setInspectedBus(null)}>
        <Card className="animate-enter-up">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">
                {inspectedBus.busName} ({inspectedBus.registrationNumber})
              </CardTitle>
              <CardDescription>
                {inspectedBus.operatorName} · {inspectedBus.busType} ·{" "}
                {inspectedBus.seatCapacity} seats
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setInspectedBus(null)}
            >
              <X className="h-4 w-4" />
              Close
            </Button>
          </CardHeader>
          <CardContent>
            <SeatGrid
              rows={inspectedBus.seatLayout?.rows || 10}
              cols={inspectedBus.seatLayout?.cols || 4}
              layoutType={inspectedBus.seatLayout?.layoutType || "2+2"}
              busType={inspectedBus.busType}
              seatCapacity={inspectedBus.seatCapacity}
              title={`Coach Floorplan (${inspectedBus.seatLayout?.layoutType || "2+2"})`}
            />
          </CardContent>
        </Card>
        </Drawer>
      )}

      {isAdmin && drawerOpen && (
        <Drawer open={drawerOpen} title={editingBus ? `Edit ${editingBus.busName}` : "Add bus"} description="Configure vehicle details and inspect the coach layout as you edit." onClose={cancelEdit}>
        <Card className="motion-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4 text-sky-400" />
              {editingBus ? `Edit Bus: ${editingBus.busName}` : "Add New Bus"}
            </CardTitle>
            <CardDescription>
              Configure bus metadata, live seat layout matrix, amenities, and
              optional photo.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <div className="space-y-1.5">
                <Label htmlFor="busName">Bus Name</Label>
                <Input
                  id="busName"
                  placeholder="Express Cruiser"
                  {...register("busName")}
                />
                {errors.busName && (
                  <p className="text-xs text-red-400">
                    {errors.busName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="registrationNumber">Registration Number</Label>
                <Input
                  id="registrationNumber"
                  placeholder="KA-01-AB-1234"
                  {...register("registrationNumber")}
                />
                {errors.registrationNumber && (
                  <p className="text-xs text-red-400">
                    {errors.registrationNumber.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="operatorName">Operator Name</Label>
                <Input
                  id="operatorName"
                  placeholder="Metro Travels"
                  {...register("operatorName")}
                />
                {errors.operatorName && (
                  <p className="text-xs text-red-400">
                    {errors.operatorName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="busType">Bus Type</Label>
                <select
                  id="busType"
                  {...register("busType")}
                  className={selectClass}
                >
                  <option value="AC">AC</option>
                  <option value="Non-AC">Non-AC</option>
                  <option value="Sleeper">Sleeper</option>
                  <option value="Semi-Sleeper">Semi-Sleeper</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="seatCapacity">Seat Capacity</Label>
                <Input
                  id="seatCapacity"
                  type="number"
                  min={1}
                  max={100}
                  {...register("seatCapacity")}
                />
                {errors.seatCapacity && (
                  <p className="text-xs text-red-400">
                    {errors.seatCapacity.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  {...register("status")}
                  className={selectClass}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rows">Layout Rows</Label>
                <Input id="rows" type="number" min={1} {...register("rows")} />
                {errors.rows && (
                  <p className="text-xs text-red-400">{errors.rows.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cols">Layout Columns</Label>
                <Input id="cols" type="number" min={1} {...register("cols")} />
                {errors.cols && (
                  <p className="text-xs text-red-400">{errors.cols.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="layoutType">Layout Type</Label>
                <select
                  id="layoutType"
                  {...register("layoutType")}
                  className={selectClass}
                >
                  <option value="2+2">2+2</option>
                  <option value="2+1">2+1</option>
                  <option value="1+1">1+1</option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="amenitiesText">
                  Amenities (comma-separated)
                </Label>
                <Input
                  id="amenitiesText"
                  placeholder="WiFi, USB Charging, Water Bottle"
                  {...register("amenitiesText")}
                />
              </div>

              <div className="space-y-2 sm:col-span-2"><Label htmlFor="bus-image">Vehicle image (optional)</Label><ImageDropzone id="bus-image" label="Upload a bus image" file={selectedFile} onFile={setSelectedFile} /></div>

              <div className="sm:col-span-2 lg:col-span-3">
                <SeatLayoutPreview control={control} />
              </div>

              <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2 pt-1">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? "Saving..."
                    : editingBus
                      ? "Update Bus"
                      : "Create Bus"}
                </Button>
                {editingBus && (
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
        </Drawer>
      )}

      <Card className="motion-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><BusIcon className="h-4 w-4 text-primary" /> Fleet register</CardTitle>
          <CardDescription>
            {buses.length} records on this page
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Input aria-label="Search buses" placeholder="Search name, plate or operator" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} className="sm:max-w-sm" />
            <div className="flex flex-wrap gap-2" aria-label="Filter buses by status">{["all", "active", "maintenance", "inactive"].map((status) => <button type="button" key={status} aria-pressed={statusFilter === status} onClick={() => setStatusFilter(status)} className={`min-h-10 rounded-lg border px-3 text-xs font-medium capitalize ${statusFilter === status ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-background text-soft hover:text-foreground"}`}>{status}</button>)}</div>
          </div>
          {loading ? (
            <p className="text-sm text-slate-400 py-4">Loading buses...</p>
          ) : buses.length === 0 ? (
            <p className="text-sm text-slate-400 py-4">
                No buses yet. {isAdmin ? "Use Add bus to create the first fleet record." : "Ask an administrator to publish fleet records."}
            </p>
          ) : visibleBuses.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No buses match these filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted">
                    <th className="py-2.5 pr-4">Bus</th>
                    <th className="py-2.5 pr-4">Reg. Number</th>
                    <th className="py-2.5 pr-4">Operator</th>
                    <th className="py-2.5 pr-4">Type</th>
                    <th className="py-2.5 pr-4">Seats / Layout</th>
                    <th className="py-2.5 pr-4">Amenities</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visibleBuses.map((bus) => (
                    <tr
                      key={bus._id}
                      className="transition-colors hover:bg-raised/60"
                    >
                      <td className="py-3 pr-4 font-medium text-foreground">
                        <div className="flex items-center gap-2.5">
                          {bus.imageUrl && (
                            <img
                              src={bus.imageUrl}
                              alt={bus.busName}
                              className="h-8 w-10 rounded object-cover border border-border"
                            />
                          )}
                          <span>{bus.busName}</span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-[#b45309]">
                        {bus.registrationNumber}
                      </td>
                      <td className="py-3 pr-4 text-soft">
                        {bus.operatorName}
                      </td>
                      <td className="py-3 pr-4 text-soft">{bus.busType}</td>
                      <td className="py-3 pr-4 text-soft">
                        {bus.seatCapacity} ({bus.seatLayout?.layoutType || "2+2"}
                        )
                      </td>
                      <td className="py-3 pr-4 text-muted max-w-xs truncate">
                        {bus.amenities?.length
                          ? bus.amenities.join(", ")
                          : "—"}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                            bus.status === "active"
                              ? "bg-[#15803d]/10 text-[#15803d] border-[#15803d]/30"
                              : bus.status === "maintenance"
                                ? "bg-[#f39419]/15 text-[#b45309] border-[#f39419]/35"
                                : "bg-raised text-soft border-border"
                          }`}
                        >
                          {bus.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setInspectedBus(bus)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Preview Seats
                          </Button>
                          {isAdmin && (
                            <>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => startEdit(bus)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => setDeleteTarget(bus)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
        <PaginationControls page={page} pages={totalPages} onPageChange={setPage} />
      </Card>
      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete bus" itemLabel={deleteTarget ? `${deleteTarget.busName} · ${deleteTarget.registrationNumber}` : "bus"} onClose={() => setDeleteTarget(null)} onConfirm={() => handleDelete(deleteTarget?._id)} />
    </div>
  );
};

export default Buses;
