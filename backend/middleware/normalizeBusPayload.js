const normalizeBusPayload = (req, _res, next) => {
  const body = { ...req.body };
  for (const key of ["seatLayout", "amenities"]) {
    if (typeof body[key] !== "string") continue;
    try {
      body[key] = JSON.parse(body[key]);
    } catch {
      if (key === "amenities") body[key] = body[key].split(",").map((value) => value.trim());
    }
  }
  req.body = body;
  next();
};

export default normalizeBusPayload;
