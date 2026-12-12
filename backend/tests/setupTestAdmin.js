
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { User } from "../models/index.js";

const TEST_EMAIL = "admin@musepath.test";

const TEST_PASSWORD =
  process.env.TEST_ADMIN_PASSWORD;

async function setupTestAdmin() {
  try {
    if (!TEST_PASSWORD || TEST_PASSWORD.length < 12) {
      throw new Error(
        "Set TEST_ADMIN_PASSWORD with at least 12 characters."
      );
    }

    await mongoose.connect(process.env.MONGO_URI);

    // Prevent accidental modification of the
    // actual development or production database.

    if (mongoose.connection.name !== "musepath_test") {
      throw new Error(
        "This script must only run on musepath_test."
      );
    }

    const password = await bcrypt.hash(
      TEST_PASSWORD,
      12
    );

    await User.findOneAndUpdate(
      { email: TEST_EMAIL },
      {
        $set: {
          name: "MusePath Test Administrator",
          email: TEST_EMAIL,
          password,
          role: "admin",
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    console.log(
      "Test administrator created successfully."
    );

    console.log("Database: musepath_test");
    console.log(`Email: ${TEST_EMAIL}`);

  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
  }
}

setupTestAdmin();
