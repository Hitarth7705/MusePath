import dotenv from "dotenv";
import mongoose from "mongoose";

import { Exhibit } from "../models/index.js";
import exhibits from "../data/museumExhibits.js";

dotenv.config();

// ========================================
// Seed Museum Exhibits
// ========================================

async function seedExhibits() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error(
        "MONGO_URI is missing in backend/.env"
      );
    }

    console.log("================================");
    console.log("MusePath Exhibit Seeder");
    console.log("================================");

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully");
    console.log("Database:", mongoose.connection.name);

    let inserted = 0;
    let skipped = 0;

    // Ensure the unique code index is ready
    await Exhibit.init();

    for (const exhibit of exhibits) {
      const result = await Exhibit.updateOne(
        { code: exhibit.code },
        {
          $setOnInsert: exhibit,
        },
        {
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
          timestamps: false,
        }
      );

      if (result.upsertedCount > 0) {
        inserted++;

        console.log(
          `[ADDED] ${exhibit.code} - ${exhibit.title}`
        );
      } else {
        skipped++;

        console.log(
          `[SKIPPED] ${exhibit.code} already exists`
        );
      }
    }

    const totalExhibits =
      await Exhibit.countDocuments();

    const categories =
      await Exhibit.distinct("category");

    console.log("\n================================");
    console.log("Exhibit seeding completed");
    console.log("================================");

    console.log("New exhibits:", inserted);
    console.log("Existing codes skipped:", skipped);
    console.log("Total exhibits:", totalExhibits);
    console.log("Total categories:", categories.length);

    console.log("\nAvailable categories:");

    categories.forEach((category, index) => {
      console.log(`${index + 1}. ${category}`);
    });

  } catch (error) {
    console.error(
      "Exhibit seeding failed:",
      error.message
    );

    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();

    console.log("\nMongoDB disconnected");
  }
}

seedExhibits();