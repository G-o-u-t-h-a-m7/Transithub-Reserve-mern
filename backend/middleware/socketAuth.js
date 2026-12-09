import jwt from "jsonwebtoken";
import User from "../model/User.js";

const parseCookies = (cookieHeader = "") => {
  const cookies = {};
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      cookies[key] = decodeURIComponent(val);
    }
  }
  return cookies;
};

const socketAuth = async (socket, next) => {
  try {
    const cookies = parseCookies(socket.handshake.headers.cookie || "");
    const token = cookies.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return next(new Error("Server configuration error"));
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id).select("role sessionVersion");
    if (
      !user ||
      user.role !== decoded.role ||
      (decoded.sessionVersion ?? -1) !== (user.sessionVersion || 0)
    ) {
      return next(new Error("Invalid or expired session"));
    }
    socket.user = { id: user.id, role: user.role };
    return next();
  } catch (error) {
    console.error("Socket authentication error:", error.message);
    return next(new Error("Invalid or expired token"));
  }
};

export default socketAuth;
