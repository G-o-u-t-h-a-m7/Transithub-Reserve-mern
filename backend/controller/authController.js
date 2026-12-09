import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../model/User.js";
import logger from "../utils/logger.js";
import { sanitizeText } from "../utils/sanitizeText.js";
import {
  deleteFromCloudinary,
  uploadToCloudinary,
} from "../utils/uploadToCloudinary.js";

const toSafeUser = (userDoc) => {
  if (!userDoc) return null;
  const obj = typeof userDoc.toObject === "function" ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  return obj;
};

const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    maxAge: 24 * 60 * 60 * 1000, // 1 day
  };
};

export const register = async (req, res, next) => {
  try {
    const name = sanitizeText(req.body.name);
    const email = req.body.email.trim().toLowerCase();
    const phone = sanitizeText(req.body.phone || "");
    const { password } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Name is required" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Always force passenger role on public registration
    const user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "passenger",
    });

    logger.info("User registered", { userId: user.id });

    return res.status(201).json({
      message: "Registration successful",
      user: toSafeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Invalid credentials format" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      "+password"
    );

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      const err = new Error("JWT_SECRET is not configured");
      err.statusCode = 500;
      return next(err);
    }

    const token = jwt.sign(
      {
        id: user._id.toString(),
        role: user.role,
        sessionVersion: user.sessionVersion || 0,
      },
      secret,
      { expiresIn: "1d" }
    );

    res.cookie("token", token, getCookieOptions());
    logger.info("User logged in", { userId: user.id });

    return res.status(200).json({
      message: "Login successful",
      user: toSafeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = (_req, res) => {
  const isProd = process.env.NODE_ENV === "production";
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
  });
  return res.status(200).json({ message: "Logged out successfully" });
};

export const getProfile = (req, res) => {
  return res.status(200).json({ user: toSafeUser(req.user) });
};

export const updateProfile = async (req, res, next) => {
  try {
    const updates = {};

    if (typeof req.body.name === "string") {
      const sanitizedName = sanitizeText(req.body.name);
      if (!sanitizedName) {
        return res.status(400).json({ message: "Name cannot be empty" });
      }
      updates.name = sanitizedName;
    }

    if (typeof req.body.phone === "string") {
      updates.phone = sanitizeText(req.body.phone);
    }

    let newUpload = null;
    if (req.file) {
      newUpload = await uploadToCloudinary(
        req.file.buffer,
        "bus-reservation/profiles"
      );
      updates.imageUrl = newUpload.imageUrl;
      updates.imagePublicId = newUpload.imagePublicId;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }

    const previousPublicId = req.user.imagePublicId;
    const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
      returnDocument: "after",
      runValidators: true,
    }).select("-password");

    if (!updatedUser) {
      if (newUpload?.imagePublicId) {
        await deleteFromCloudinary(newUpload.imagePublicId);
      }
      return res.status(404).json({ message: "User not found" });
    }

    if (newUpload && previousPublicId) {
      await deleteFromCloudinary(previousPublicId);
    }

    logger.info("Profile updated", { userId: updatedUser.id });

    return res.status(200).json({
      message: "Profile updated successfully",
      user: toSafeUser(updatedUser),
    });
  } catch (error) {
    return next(error);
  }
};
