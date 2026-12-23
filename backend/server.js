const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");

// Always load the backend's own .env file, even if the command is
// started from a different working directory.
require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Frontend domains allowed to call this API.
const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://culturebridge-one.vercel.app",
  ...(process.env.CLIENT_URLS || process.env.CLIENT_URL || "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean),
];

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without an Origin header (e.g. server-to-server/Postman).
    if (!origin) {
      return callback(null, true);
    }

    // Allow local development on any localhost/127.0.0.1 port.
    const isLocalDevelopment =
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

    if (allowedOrigins.includes(origin) || isLocalDevelopment) {
      return callback(null, true);
    }

    return callback(new Error("Origin not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));

// This project currently verifies Razorpay checkout signatures in
// /api/billing/verify. No webhook route is registered here.
// If a Razorpay webhook is added later, its express.raw() route must be
// registered BEFORE this JSON parser.
app.use(express.json({ limit: "1mb" }));

// API routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/workshops", require("./routes/workshops"));
app.use("/api/progress", require("./routes/progress"));
app.use("/api/organisations", require("./routes/organisations"));
app.use("/api/users", require("./routes/users"));
app.use("/api/ai", require("./routes/ai"));
app.use("/api/simulator", require("./routes/simulator"));
app.use("/api/billing", require("./routes/billing"));

// Basic health check
app.get("/", (req, res) => {
  res.status(200).json({
    message: "CultureBridge Backend is running successfully!",
    status: "ok",
  });
});

// CORS and other Express error handler
app.use((err, req, res, next) => {
  console.error("API error:", err.message);

  if (res.headersSent) {
    return next(err);
  }

  const statusCode =
    err.message === "Origin not allowed by CORS" ? 403 : 500;

  return res.status(statusCode).json({
    message:
      statusCode === 403
        ? "This website is not allowed to access the API."
        : "Internal server error.",
  });
});

async function startServer() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in backend/.env");
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing in backend/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected successfully");

    app.listen(PORT, () => {
      console.log(`CultureBridge server running on port ${PORT}`);
      console.log(`Local API: http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
