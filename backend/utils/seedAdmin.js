import "dotenv/config";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../model/User.js";

const ensureUser = async ({ name, email, password, phone, role }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail }).select(
    "+password"
  );

  if (existingUser) {
    let changed = false;
    if (existingUser.role !== role) {
      existingUser.role = role;
      changed = true;
    }
    if (!(await bcrypt.compare(password, existingUser.password))) {
      existingUser.password = await bcrypt.hash(password, 10);
      existingUser.sessionVersion = (existingUser.sessionVersion || 0) + 1;
      changed = true;
    }
    if (changed) await existingUser.save();
    console.log(
      changed
        ? `Updated configured ${role} seed account (${normalizedEmail}).`
        : `${role.toUpperCase()} seed account already matches its configured credentials.`
    );
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    password: hashedPassword,
    role,
  });

  console.log(`${role.toUpperCase()} user created successfully: ${normalizedEmail}`);
};

const seedUsers = async () => {
  try {
    if (
      !process.env.ADMIN_PASSWORD ||
      process.env.ADMIN_PASSWORD.length < 12 ||
      process.env.ADMIN_PASSWORD === "Admin@123456"
    ) {
      throw new Error("Set ADMIN_PASSWORD to a private, unique password of at least 12 characters before seeding.");
    }
    await connectDB();

    await ensureUser({
      name: process.env.ADMIN_NAME || "System Admin",
      email: process.env.ADMIN_EMAIL || "admin@busreserve.local",
      password: process.env.ADMIN_PASSWORD,
      phone: process.env.ADMIN_PHONE || "9999999999",
      role: "admin",
    });

    if (process.env.PASSENGER_PASSWORD) {
      if (
        process.env.PASSENGER_PASSWORD.length < 12 ||
        process.env.PASSENGER_PASSWORD === "Passenger@123"
      ) {
        throw new Error("PASSENGER_PASSWORD must be private, unique, and at least 12 characters.");
      }
      await ensureUser({
        name: process.env.PASSENGER_NAME || "Demo Passenger",
        email: process.env.PASSENGER_EMAIL || "passenger@busreserve.local",
        password: process.env.PASSENGER_PASSWORD,
        phone: process.env.PASSENGER_PHONE || "",
        role: "passenger",
      });
    }
  } catch (error) {
    console.error("Error seeding users:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedUsers();
