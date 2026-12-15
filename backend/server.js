import dns from "node:dns";
import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import morgan from "morgan";
import http from "node:http";
import {
  Exhibit,
  User,
  Feedback,
  Contact,
} from "./models/index.js";
// ========================================
// Import Routes
// ========================================

import authRoutes from "./routes/auth.js";
import exhibitRoutes from "./routes/exhibits.js";
import visitorRoutes from "./routes/visitor.js";
import adminRoutes from "./routes/adminRoutes.js";
import contactRoutes from "./routes/contact.js";
// ========================================
// MongoDB Atlas DNS Configuration
// ========================================

dns.setServers([
  "8.8.8.8",
  "1.1.1.1",
]);

// ========================================
// Initialize Express
// ========================================

const app = express();
app.use(express.json({ limit: "10mb" }));

app.use(express.urlencoded({
  extended: true,
  limit: "10mb"
}));
const PORT = Number(process.env.PORT || 5001);

//const HOST = "127.0.0.1";
const HOST = process.env.HOST || "0.0.0.0";
// ========================================
// Middleware
// ========================================

// ========================================
// CORS Configuration
// ========================================
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "http://192.168.29.88:5173",
  "http://192.168.29.88:5174",
  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean),
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.log("CORS blocked origin:", origin);

      return callback(
        new Error("Origin not allowed by CORS")
      );
    },

    credentials: true,

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "x-admin-key",
    ],
  })
);
// ========================================
// Health Check
// ========================================

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "MusePath API",
    port: PORT,
    pid: process.pid,
    database:
      mongoose.connection.readyState === 1
        ? "connected"
        : "disconnected",
  });
});

// ========================================
// API Routes
// ========================================

app.use("/api/auth", authRoutes);

app.use("/api/exhibits", exhibitRoutes);

app.use("/api/visitor", visitorRoutes);

app.use("/api/admin", adminRoutes);

app.use("/api/contact", contactRoutes);
// ========================================
// API Welcome Route
// ========================================

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to MusePath API",
    project: "MusePath - Interactive Museum Guide",
    status: "Running",
    version: "1.0.0",
    endpoints: {
      health: "/api/health",
      exhibits: "/api/exhibits",
    },
  });
});

// ========================================
// 404 Handler
// ========================================

app.use((req, res) => {
  res.status(404).json({
    message: "API route not found",
  });
});

// ========================================
// Global Error Handler
// ========================================

app.use((err, req, res, next) => {
  console.error(err);

  if (err.code === 11000) {
    return res.status(409).json({
      message: "Duplicate value",
    });
  }

  if (
    err.name === "ValidationError" ||
    err.name === "CastError"
  ) {
    return res.status(400).json({
      message: err.message,
    });
  }

  res.status(500).json({
    message: "Internal server error",
  });
});

// ========================================
// Validate Environment Variables
// ========================================

if (
  !process.env.MONGO_URI ||
  !process.env.JWT_SECRET
) {
  console.error(
    "Set MONGO_URI and JWT_SECRET in backend/.env"
  );

  process.exit(1);
}

if (
  !Number.isInteger(PORT) ||
  PORT < 1 ||
  PORT > 65535
) {
  console.error("Invalid server port");

  process.exit(1);
}

// ========================================
// Create HTTP Server
// ========================================

const server = http.createServer(app);

// ========================================
// Handle Server Errors
// ========================================

server.on("error", async (error) => {
  if (error.code === "EADDRINUSE") {
    console.error("\n================================");
    console.error(`Port ${PORT} is already in use`);
    console.error(`Current process ID: ${process.pid}`);
    console.error(`Host: ${HOST}`);
    console.error("================================\n");
  } else {
    console.error("Server error:", error.message);
  }

  await mongoose.disconnect();

  process.exit(1);
});

// ========================================
// Start Server
// ========================================

async function startServer() {
  try {
    console.log("Starting MusePath backend...");
    console.log(`Process ID: ${process.pid}`);
    console.log(`Configured port: ${PORT}`);

await mongoose.connect(process.env.MONGO_URI);

console.log("MongoDB connected successfully");

// Ensure database indexes exist before starting the API.

await Promise.all([
  Exhibit.createIndexes(),
  User.createIndexes(),
  Feedback.createIndexes(),
  Contact.createIndexes(),
]);
console.log("MongoDB indexes initialized successfully");

console.log(
  `Connected database: ${mongoose.connection.name}`
);

    server.listen(PORT, HOST, () => {
      console.log("\n================================");
      console.log("MusePath API started successfully");
      console.log(`Process ID: ${process.pid}`);
      console.log(`Server: http://${HOST}:${PORT}`);
      console.log(
        `Health: http://${HOST}:${PORT}/api/health`
      );
      console.log(
        `Admin API: http://${HOST}:${PORT}/api/admin`
      );
      console.log("================================\n");
    });
  } catch (error) {
    console.error(
      "MongoDB connection failed:",
      error.message
    );

    process.exit(1);
  }
}

// ========================================
// Graceful Shutdown
// ========================================

let shuttingDown = false;

function shutdown(signal) {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log(`\nReceived ${signal}`);
  console.log("Stopping MusePath backend...");

  server.close(async () => {
    await mongoose.disconnect();

    console.log("MongoDB disconnected");
    console.log("Server stopped successfully");

    process.exit(0);
  });

  setTimeout(() => {
    process.exit(1);
  }, 5000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));

process.on("SIGTERM", () => shutdown("SIGTERM"));

// ========================================
// Initialize Application
// ========================================

startServer();