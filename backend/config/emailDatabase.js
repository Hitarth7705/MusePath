import mongoose from "mongoose";
import dns from "node:dns";

// ========================================
// Configure DNS for MongoDB Atlas
// ========================================

dns.setServers([
  "8.8.8.8",
  "1.1.1.1",
]);

let emailConnectionPromise = null;

// ========================================
// Connect Separate Email Database
// ========================================

export async function connectEmailDatabase() {
  if (emailConnectionPromise) {
    return emailConnectionPromise;
  }

  const uri = process.env.EMAIL_MONGO_URI;

  if (!uri) {
    throw new Error("EMAIL_MONGO_URI is missing");
  }

  console.log("Connecting to MusePath email database...");

  const connection = mongoose.createConnection(uri, {
    dbName:
      process.env.EMAIL_DB_NAME || "musepath_email",

    maxPoolSize: 5,

    serverSelectionTimeoutMS: 30000,

    connectTimeoutMS: 30000,
  });

  emailConnectionPromise = connection
    .asPromise()
    .then((conn) => {
      console.log(
        "MusePath email database connected successfully"
      );

      return conn;
    })
    .catch(async (error) => {
      emailConnectionPromise = null;

      await connection.close().catch(() => {});

      throw error;
    });

  return emailConnectionPromise;
}

// ========================================
// Close Email Database Connection
// ========================================

export async function disconnectEmailDatabase() {
  if (!emailConnectionPromise) return;

  const pending = emailConnectionPromise;

  emailConnectionPromise = null;

  const connection = await pending.catch(() => null);

  if (connection) {
    await connection.close();

    console.log("Email database disconnected");
  }
}