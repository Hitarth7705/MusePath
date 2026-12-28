import dns from "node:dns";
import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import http from "node:http";
import {
  Exhibit,
  User,
  Feedback,
  Contact,
} from "./models/index.js";

// ========================================
// Email Services
// ========================================

import {
  disconnectEmailDatabase,
} from "./config/emailDatabase.js";

import {
  recoverInterruptedEmails,
} from "./services/emailRecoveryService.js";

// ========================================
// Import Routes
// ========================================

import authRoutes from "./routes/auth.js";
import exhibitRoutes from "./routes/exhibits.js";
import visitorRoutes from "./routes/visitor.js";
import paymentRoutes from "./routes/payments.js";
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
// ========================================
// Reverse Proxy Configuration
// ========================================

if (process.env.TRUST_PROXY === "1") {
  app.set("trust proxy", 1);
}

// ========================================
// Body Parsing Middleware
// ========================================

app.use(
  express.json({
    limit: "10mb",
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "10mb",
  })
);

// ========================================
// Server Configuration
// ========================================

const PORT = Number(
  process.env.PORT || 5001
);

const HOST =
  process.env.HOST || "0.0.0.0";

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
      if (
        !origin ||
        allowedOrigins.includes(origin)
      ) {
        return callback(null, true);
      }

      console.log(
        "CORS blocked origin:",
        origin
      );

      return callback(
        new Error(
          "Origin not allowed by CORS"
        )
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

    emailRecovery:
      emailRecoveryTimer
        ? "active"
        : "inactive",
  });
});

// ========================================
// API Routes
// ========================================

app.use("/api/auth", authRoutes);

app.use("/api/exhibits", exhibitRoutes);

app.use("/api/visitor", visitorRoutes);

app.use("/api/payments", paymentRoutes);

app.use("/api/admin", adminRoutes);

app.use("/api/contact", contactRoutes);

// ========================================
// API Welcome Route
// ========================================

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to MusePath API",

    project:
      "MusePath - Interactive Museum Guide",

    status: "Running",

    version: "1.0.0",

    endpoints: {
      health: "/api/health",

      exhibits: "/api/exhibits",

      contact: "/api/contact",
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
  // Avoid logging complete error objects
  // that could contain sensitive information.

  console.error("API error:", {
    name: err.name,
    code: err.code,
  });

  if (res.headersSent) {
    return next(err);
  }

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
      message: "Invalid request data",
    });
  }

  if (
    err.message ===
    "Origin not allowed by CORS"
  ) {
    return res.status(403).json({
      message: "Origin not allowed",
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request body is too large",
    });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON request",
    });
  }

  return res.status(500).json({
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
// Validate Email Configuration
// ========================================

const requiredEmailVariables = [
  "EMAIL_MONGO_URI",
  "EMAIL_DB_NAME",
  "EMAIL_ENCRYPTION_KEY",
  "ADMIN_EMAIL",
];

const missingEmailVariables =
  requiredEmailVariables.filter(
    (key) => !process.env[key]
  );

if (missingEmailVariables.length > 0) {
  console.warn(
    "Missing email environment variables:",
    missingEmailVariables.join(", ")
  );

  console.warn(
    "MusePath can start, but email functionality may fail."
  );
}

if (
  process.env.EMAIL_ENCRYPTION_KEY &&
  !/^[a-fA-F0-9]{64}$/.test(
    process.env.EMAIL_ENCRYPTION_KEY
  )
) {
  console.warn(
    "EMAIL_ENCRYPTION_KEY must contain exactly 64 hexadecimal characters."
  );
}

// ========================================
// Create HTTP Server
// ========================================

const server = http.createServer(app);

// ========================================
// Email Recovery Monitoring
// ========================================

let emailRecoveryTimer = null;

let recoveryRunning = false;

let recoveryTask = null;

let shuttingDown = false;

async function runEmailRecovery() {
  if (
    recoveryRunning ||
    shuttingDown
  ) {
    return;
  }

  recoveryRunning = true;

  recoveryTask = (async () => {
    try {
      await recoverInterruptedEmails();
    } catch (error) {
      console.error(
        "Email recovery check failed:",
        error.name
      );
    } finally {
      recoveryRunning = false;
    }
  })();

  await recoveryTask;
}

function startEmailRecovery() {
  if (emailRecoveryTimer) {
    return;
  }

  void runEmailRecovery();

  emailRecoveryTimer = setInterval(
    runEmailRecovery,

    5 * 60 * 1000
  );

  emailRecoveryTimer.unref();

  console.log(
    "Email recovery monitoring initialized"
  );
}

function stopEmailRecovery() {
  if (emailRecoveryTimer) {
    clearInterval(emailRecoveryTimer);

    emailRecoveryTimer = null;
  }
}

// ========================================
// Handle Server Errors
// ========================================

server.on("error", async (error) => {
  stopEmailRecovery();

  if (error.code === "EADDRINUSE") {
    console.error(
      "\n================================"
    );

    console.error(
      `Port ${PORT} is already in use`
    );

    console.error(
      `Current process ID: ${process.pid}`
    );

    console.error(`Host: ${HOST}`);

    console.error(
      "================================\n"
    );
  } else {
    console.error(
      "Server error:",
      error.message
    );
  }

  await Promise.allSettled([
    mongoose.disconnect(),

    disconnectEmailDatabase(),
  ]);

  process.exit(1);
});

// ========================================
// Start Server
// ========================================

async function startServer() {
  try {
    console.log(
      "Starting MusePath backend..."
    );

    console.log(
      `Process ID: ${process.pid}`
    );

    console.log(
      `Configured port: ${PORT}`
    );

    // ====================================
    // Connect Main MongoDB Database
    // ====================================

    await mongoose.connect(
      process.env.MONGO_URI
    );

    console.log(
      "MongoDB connected successfully"
    );

    console.log(
      `Connected database: ${mongoose.connection.name}`
    );

    // ====================================
    // Initialize Database Indexes
    // ====================================

    await Promise.all([
      Exhibit.createIndexes(),

      User.createIndexes(),

      Feedback.createIndexes(),

      Contact.createIndexes(),
    ]);

    console.log(
      "MongoDB indexes initialized successfully"
    );

    // ====================================
    // Start HTTP Server
    // ====================================

    server.listen(PORT, HOST, () => {
      startEmailRecovery();

      console.log(
        "\n================================"
      );

      console.log(
        "MusePath API started successfully"
      );

      console.log(
        `Process ID: ${process.pid}`
      );

      console.log(
        `Server: http://${HOST}:${PORT}`
      );

      console.log(
        `Health: http://${HOST}:${PORT}/api/health`
      );

      console.log(
        `Admin API: http://${HOST}:${PORT}/api/admin`
      );

      console.log(
        `Contact API: http://${HOST}:${PORT}/api/contact`
      );

      console.log(
        "Email recovery: Enabled"
      );

      console.log(
        "================================\n"
      );
    });
  } catch (error) {
    console.error(
      "Server initialization failed:",
      error.name
    );

    stopEmailRecovery();

    await Promise.allSettled([
      mongoose.disconnect(),

      disconnectEmailDatabase(),
    ]);

    process.exit(1);
  }
}

// ========================================
// Graceful Shutdown
// ========================================

function shutdown(signal) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  console.log(`\nReceived ${signal}`);

  console.log(
    "Stopping MusePath backend..."
  );

  // Stop scheduled recovery checks.

  stopEmailRecovery();

  // Stop accepting new HTTP connections.

  server.close(async () => {
    try {
      // Wait for an active recovery check.

      if (recoveryTask) {
        await recoveryTask;
      }

      // Close both database connections.

      const results =
        await Promise.allSettled([
          mongoose.disconnect(),

          disconnectEmailDatabase(),
        ]);

      const failed = results.some(
        (result) =>
          result.status === "rejected"
      );

      if (failed) {
        console.error(
          "Database shutdown was not fully successful"
        );
      } else {
        console.log(
          "Main MongoDB database disconnected"
        );

        console.log(
          "Email database connection closed"
        );
      }

      console.log(
        "MusePath backend stopped"
      );

      process.exit(failed ? 1 : 0);
    } catch (error) {
      console.error(
        "Shutdown error:",
        error.name
      );

      process.exit(1);
    }
  });

  // Force shutdown if cleanup takes too long.

  setTimeout(() => {
    console.error(
      "Graceful shutdown timeout"
    );

    process.exit(1);
  }, 15000).unref();
}

// ========================================
// Process Signal Handlers
// ========================================

process.on(
  "SIGINT",
  () => shutdown("SIGINT")
);

process.on(
  "SIGTERM",
  () => shutdown("SIGTERM")
);

// ========================================
// Initialize Application
// ========================================

startServer();