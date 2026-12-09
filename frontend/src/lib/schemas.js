import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name cannot exceed 80 characters"),
  email: z.string().trim().email("Please enter a valid email address"),
  phone: z
    .string()
    .trim()
    .max(20, "Phone number cannot exceed 20 characters")
    .optional()
    .default(""),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(100, "Password cannot exceed 100 characters"),
});

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name cannot exceed 80 characters"),
  phone: z
    .string()
    .trim()
    .max(20, "Phone number cannot exceed 20 characters")
    .optional()
    .default(""),
});

export const busSchema = z.object({
  busName: z.string().trim().min(1, "Bus name is required"),
  registrationNumber: z
    .string()
    .trim()
    .min(1, "Registration number is required"),
  operatorName: z.string().trim().min(1, "Operator name is required"),
  busType: z.enum(["AC", "Non-AC", "Sleeper", "Semi-Sleeper"]),
  seatCapacity: z.coerce
    .number()
    .int("Seat capacity must be a whole number")
    .min(1, "Minimum 1 seat")
    .max(100, "Maximum 100 seats"),
  rows: z.coerce.number().int().min(1, "Rows must be at least 1"),
  cols: z.coerce.number().int().min(1, "Cols must be at least 1"),
  layoutType: z.enum(["2+2", "2+1", "1+1"]),
  amenitiesText: z.string().optional().default(""),
  status: z.enum(["active", "inactive", "maintenance"]),
});

export const routeSchema = z.object({
  source: z.string().trim().min(1, "Source city is required"),
  destination: z.string().trim().min(1, "Destination city is required"),
  intermediateStopsText: z.string().optional().default(""),
  distanceKm: z.coerce.number().min(1, "Distance must be at least 1 km"),
  estimatedDurationMinutes: z.coerce
    .number()
    .int("Duration must be a whole number of minutes")
    .min(1, "Duration must be at least 1 minute"),
  status: z.enum(["active", "inactive"]),
});

export const scheduleSchema = z
  .object({
    bus: z.string().min(1, "Please select an active bus"),
    route: z.string().min(1, "Please select an active route"),
    departureTime: z.string().min(1, "Departure time is required"),
    arrivalTime: z.string().min(1, "Arrival time is required"),
    price: z.coerce.number().min(1, "Fare price must be at least 1"),
    boardingPoint: z.string().trim().min(1, "Boarding point is required"),
    droppingPoint: z.string().trim().min(1, "Dropping point is required"),
    status: z.enum(["scheduled", "cancelled", "completed"]),
  })
  .refine(
    (data) => new Date(data.arrivalTime) > new Date(data.departureTime),
    {
      message: "Arrival time must be strictly after departure time",
      path: ["arrivalTime"],
    }
  );
