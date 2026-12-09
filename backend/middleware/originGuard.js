const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const originGuard = (allowedOrigins) => (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get("origin");
  const fetchSite = req.get("sec-fetch-site");
  if ((origin && !allowedOrigins.includes(origin)) || fetchSite === "cross-site") {
    return res.status(403).json({ message: "Request origin is not allowed" });
  }
  return next();
};

export default originGuard;
