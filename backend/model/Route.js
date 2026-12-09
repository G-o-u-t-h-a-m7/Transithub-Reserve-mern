import mongoose from "mongoose";

const routeSchema = new mongoose.Schema(
  {
    source: {
      type: String,
      required: [true, "Source is required"],
      trim: true,
    },
    destination: {
      type: String,
      required: [true, "Destination is required"],
      trim: true,
    },
    intermediateStops: {
      type: [String],
      default: [],
    },
    distanceKm: {
      type: Number,
      required: [true, "Distance in km is required"],
      min: [1, "Distance must be at least 1 km"],
    },
    estimatedDurationMinutes: {
      type: Number,
      required: [true, "Estimated duration is required"],
      min: [1, "Estimated duration must be at least 1 minute"],
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },
  { timestamps: true }
);

const Route = mongoose.model("Route", routeSchema);
export default Route;
