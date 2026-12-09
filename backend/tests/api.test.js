import "dotenv/config";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app.js";
import connectDB from "../config/db.js";
import Bus from "../model/Bus.js";
import Route from "../model/Route.js";
import Schedule from "../model/Schedule.js";
import User from "../model/User.js";

const uniqueTag = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
const passengerCreds = {
  name: "Test Passenger",
  email: `test-passenger-${uniqueTag}@example.com`,
  phone: "9998887776",
  password: `Pass#${uniqueTag}#123`,
};
const adminCreds = {
  name: "Test Admin",
  email: `test-admin-${uniqueTag}@example.com`,
  phone: "9998887775",
  password: `Admin#${uniqueTag}#123`,
};

const createdUserIds = [];
const createdBusIds = [];
const createdRouteIds = [];
const createdScheduleIds = [];

beforeAll(async () => {
  await connectDB();

  const hashedPassword = await bcrypt.hash(adminCreds.password, 10);
  const adminUser = await User.create({
    name: adminCreds.name,
    email: adminCreds.email,
    phone: adminCreds.phone,
    password: hashedPassword,
    role: "admin",
  });
  createdUserIds.push(adminUser._id);
}, 30000);

afterAll(async () => {
  if (createdScheduleIds.length) {
    await Schedule.deleteMany({ _id: { $in: createdScheduleIds } });
  }
  if (createdBusIds.length) {
    await Bus.deleteMany({ _id: { $in: createdBusIds } });
  }
  if (createdRouteIds.length) {
    await Route.deleteMany({ _id: { $in: createdRouteIds } });
  }
  if (createdUserIds.length) {
    await User.deleteMany({ _id: { $in: createdUserIds } });
  }
  await mongoose.connection.close();
});

describe("TransitHub API Integration Suite", () => {
  test("GET /api/health returns database-aware ok status", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.database).toBe("connected");
  });

  test("Protected endpoints reject unauthenticated requests with 401", async () => {
    const [profileRes, busesRes, routesRes, schedulesRes] = await Promise.all([
      request(app).get("/api/auth/profile"),
      request(app).get("/api/buses"),
      request(app).get("/api/routes"),
      request(app).get("/api/schedules"),
    ]);

    expect(profileRes.statusCode).toBe(401);
    expect(busesRes.statusCode).toBe(401);
    expect(routesRes.statusCode).toBe(401);
    expect(schedulesRes.statusCode).toBe(401);
  });

  test("Passenger registration, duplicate check, login, profile update, and RBAC", async () => {
    const shortPassRes = await request(app)
      .post("/api/auth/register")
      .send({ ...passengerCreds, password: "short" });
    expect(shortPassRes.statusCode).toBe(400);

    const regRes = await request(app)
      .post("/api/auth/register")
      .send(passengerCreds);
    expect(regRes.statusCode).toBe(201);
    expect(regRes.body.user.role).toBe("passenger");
    expect(regRes.body.user.password).toBeUndefined();
    createdUserIds.push(regRes.body.user._id);

    const dupRes = await request(app)
      .post("/api/auth/register")
      .send(passengerCreds);
    expect(dupRes.statusCode).toBe(409);

    const agent = request.agent(app);
    const loginRes = await agent.post("/api/auth/login").send({
      email: passengerCreds.email,
      password: passengerCreds.password,
    });
    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.headers["set-cookie"]).toBeDefined();

    const profileRes = await agent.get("/api/auth/profile");
    expect(profileRes.statusCode).toBe(200);
    expect(profileRes.body.user.email).toBe(passengerCreds.email);

    const updateRes = await agent
      .put("/api/auth/profile")
      .send({ name: "Updated Passenger", phone: "8887776665" });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.user.name).toBe("Updated Passenger");

    const forbiddenBusRes = await agent.post("/api/buses").send({
      busName: "Unauthorized Coach",
      registrationNumber: `KA-99-${uniqueTag.slice(0, 6)}`,
      operatorName: "Test Ops",
      busType: "AC",
      seatCapacity: 40,
    });
    expect(forbiddenBusRes.statusCode).toBe(403);

    const logoutRes = await agent.post("/api/auth/logout");
    expect(logoutRes.statusCode).toBe(200);
  });

  test("Admin Bus, Route, and Schedule CRUD, pagination, validation, and reference integrity", async () => {
    const adminAgent = request.agent(app);
    const loginRes = await adminAgent.post("/api/auth/login").send({
      email: adminCreds.email,
      password: adminCreds.password,
    });
    expect(loginRes.statusCode).toBe(200);

    // Create Bus
    const createBusRes = await adminAgent.post("/api/buses").send({
      busName: "Jest Express Coach",
      registrationNumber: `TS-${uniqueTag.slice(0, 8).toUpperCase()}`,
      operatorName: "TransitHub Test Ops",
      busType: "AC",
      seatCapacity: 40,
      seatLayout: { rows: 10, cols: 4, layoutType: "2+2" },
      amenities: ["WiFi", "USB"],
      status: "active",
    });
    expect(createBusRes.statusCode).toBe(201);
    const busId = createBusRes.body.bus._id;
    createdBusIds.push(busId);

    // List Buses (paginated)
    const listBusesRes = await adminAgent.get("/api/buses?page=1&limit=10");
    expect(listBusesRes.statusCode).toBe(200);
    expect(listBusesRes.body.pagination).toBeDefined();
    expect(Array.isArray(listBusesRes.body.buses)).toBe(true);

    // Update Bus
    const updateBusRes = await adminAgent
      .put(`/api/buses/${busId}`)
      .send({ busName: "Jest Express Coach Updated" });
    expect(updateBusRes.statusCode).toBe(200);
    expect(updateBusRes.body.bus.busName).toBe("Jest Express Coach Updated");

    // Create Route
    const createRouteRes = await adminAgent.post("/api/routes").send({
      source: "Bengaluru",
      destination: "Mysuru",
      intermediateStops: ["Mandya"],
      distanceKm: 145,
      estimatedDurationMinutes: 180,
      status: "active",
    });
    expect(createRouteRes.statusCode).toBe(201);
    const routeId = createRouteRes.body.route._id;
    createdRouteIds.push(routeId);

    // List Routes
    const listRoutesRes = await adminAgent.get("/api/routes?page=1&limit=10");
    expect(listRoutesRes.statusCode).toBe(200);
    expect(listRoutesRes.body.pagination).toBeDefined();

    // Update Route
    const updateRouteRes = await adminAgent
      .put(`/api/routes/${routeId}`)
      .send({ distanceKm: 150 });
    expect(updateRouteRes.statusCode).toBe(200);
    expect(updateRouteRes.body.route.distanceKm).toBe(150);

    // Schedule chronological validation (arrival <= departure -> 400)
    const dep = new Date(Date.now() + 3600_000);
    const badScheduleRes = await adminAgent.post("/api/schedules").send({
      bus: busId,
      route: routeId,
      departureTime: dep.toISOString(),
      arrivalTime: dep.toISOString(),
      price: 550,
      boardingPoint: "Majestic Terminal",
      droppingPoint: "Mysuru Bus Stand",
      status: "scheduled",
    });
    expect(badScheduleRes.statusCode).toBe(400);

    // Create valid Schedule
    const arr = new Date(dep.getTime() + 3 * 3600_000);
    const createScheduleRes = await adminAgent.post("/api/schedules").send({
      bus: busId,
      route: routeId,
      departureTime: dep.toISOString(),
      arrivalTime: arr.toISOString(),
      price: 550,
      boardingPoint: "Majestic Terminal",
      droppingPoint: "Mysuru Bus Stand",
      status: "scheduled",
    });
    expect(createScheduleRes.statusCode).toBe(201);
    const scheduleId = createScheduleRes.body.schedule._id;
    createdScheduleIds.push(scheduleId);

    // List Schedules (populated bus & route)
    const listSchedulesRes = await adminAgent.get(
      "/api/schedules?page=1&limit=10"
    );
    expect(listSchedulesRes.statusCode).toBe(200);
    expect(listSchedulesRes.body.pagination).toBeDefined();

    // Reference integrity: cannot delete Bus or Route referenced by a Schedule
    const refBusDelRes = await adminAgent.delete(`/api/buses/${busId}`);
    expect([400, 409]).toContain(refBusDelRes.statusCode);
    const refRouteDelRes = await adminAgent.delete(`/api/routes/${routeId}`);
    expect([400, 409]).toContain(refRouteDelRes.statusCode);

    // Clean delete order: Schedule -> Bus -> Route
    const delScheduleRes = await adminAgent.delete(
      `/api/schedules/${scheduleId}`
    );
    expect(delScheduleRes.statusCode).toBe(200);

    const delBusRes = await adminAgent.delete(`/api/buses/${busId}`);
    expect(delBusRes.statusCode).toBe(200);

    const delRouteRes = await adminAgent.delete(`/api/routes/${routeId}`);
    expect(delRouteRes.statusCode).toBe(200);
  }, 20000);
});
