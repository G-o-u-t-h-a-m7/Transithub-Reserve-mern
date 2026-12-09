import mongoose from "mongoose";

const seatLayoutSchema = new mongoose.Schema(
  {
    rows: {
      type: Number,
      required: true,
      min: [1, "Rows must be at least 1"],
      default: 10,
    },
    cols: {
      type: Number,
      required: true,
      min: [1, "Columns must be at least 1"],
      default: 4,
    },
    layoutType: {
      type: String,
      enum: ["2+2", "2+1", "1+1"],
      default: "2+2",
    },
  },
  { _id: false }
);

const busSchema = new mongoose.Schema(
  {
    busName: {
      type: String,
      required: [true, "Bus name is required"],
      trim: true,
    },
    registrationNumber: {
      type: String,
      required: [true, "Registration number is required"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    operatorName: {
      type: String,
      required: [true, "Operator name is required"],
      trim: true,
    },
    busType: {
      type: String,
      enum: ["AC", "Non-AC", "Sleeper", "Semi-Sleeper"],
      required: [true, "Bus type is required"],
    },
    seatCapacity: {
      type: Number,
      required: [true, "Seat capacity is required"],
      min: [1, "Seat capacity must be at least 1"],
      max: [100, "Seat capacity cannot exceed 100"],
    },
    seatLayout: {
      type: seatLayoutSchema,
      default: () => ({ rows: 10, cols: 4, layoutType: "2+2" }),
    },
    amenities: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ["active", "inactive", "maintenance"],
      default: "active",
    },
    imageUrl: {
      type: String,
      default: "",
    },
    imagePublicId: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

const Bus = mongoose.model("Bus", busSchema);
export default Bus;
