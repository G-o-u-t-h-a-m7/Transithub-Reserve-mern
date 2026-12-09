import Route from "../model/Route.js";
import logger from "../utils/logger.js";
import { sanitizeStringArray, sanitizeText } from "../utils/sanitizeText.js";
import Schedule from "../model/Schedule.js";

export const getRoutes = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 100));
    const filter = ["active", "inactive"].includes(req.query.status)
      ? { status: req.query.status }
      : {};
    const [routes, total] = await Promise.all([
      Route.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Route.countDocuments(filter),
    ]);
    return res.status(200).json({ routes, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (error) {
    return next(error);
  }
};

export const getRouteById = async (req, res, next) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) {
      return res.status(404).json({ message: "Route not found" });
    }
    return res.status(200).json({ route });
  } catch (error) {
    return next(error);
  }
};

export const createRoute = async (req, res, next) => {
  try {
    const source = sanitizeText(req.body.source);
    const destination = sanitizeText(req.body.destination);
    const intermediateStops = sanitizeStringArray(
      req.body.intermediateStops || []
    );

    if (!source || !destination) {
      return res
        .status(400)
        .json({ message: "Source and destination are required" });
    }

    const route = await Route.create({
      source,
      destination,
      intermediateStops,
      distanceKm: req.body.distanceKm,
      estimatedDurationMinutes: req.body.estimatedDurationMinutes,
      status: req.body.status || "active",
    });

    req.app.get("io")?.emit("routes:updated", { action: "created", route });
    logger.info("Route created", { routeId: route.id });

    return res.status(201).json({
      message: "Route created successfully",
      route,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateRoute = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.source !== undefined) {
      const source = sanitizeText(req.body.source);
      if (!source) {
        return res.status(400).json({ message: "Source cannot be empty" });
      }
      updates.source = source;
    }
    if (req.body.destination !== undefined) {
      const destination = sanitizeText(req.body.destination);
      if (!destination) {
        return res.status(400).json({ message: "Destination cannot be empty" });
      }
      updates.destination = destination;
    }
    if (req.body.intermediateStops !== undefined) {
      updates.intermediateStops = sanitizeStringArray(
        req.body.intermediateStops
      );
    }
    if (req.body.distanceKm !== undefined) {
      updates.distanceKm = req.body.distanceKm;
    }
    if (req.body.estimatedDurationMinutes !== undefined) {
      updates.estimatedDurationMinutes = req.body.estimatedDurationMinutes;
    }
    if (req.body.status !== undefined) {
      updates.status = req.body.status;
    }

    const updatedRoute = await Route.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!updatedRoute) {
      return res.status(404).json({ message: "Route not found" });
    }

    req.app
      .get("io")
      ?.emit("routes:updated", { action: "updated", route: updatedRoute });
    logger.info("Route updated", { routeId: updatedRoute.id });

    return res.status(200).json({
      message: "Route updated successfully",
      route: updatedRoute,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteRoute = async (req, res, next) => {
  try {
    if (await Schedule.exists({ route: req.params.id })) {
      return res.status(409).json({ message: "This route is assigned to one or more schedules. Remove or reassign those schedules first." });
    }
    const route = await Route.findByIdAndDelete(req.params.id);
    if (!route) {
      return res.status(404).json({ message: "Route not found" });
    }

    req.app
      .get("io")
      ?.emit("routes:updated", { action: "deleted", routeId: route._id });
    logger.info("Route deleted", { routeId: route.id });

    return res.status(200).json({ message: "Route deleted successfully" });
  } catch (error) {
    return next(error);
  }
};
