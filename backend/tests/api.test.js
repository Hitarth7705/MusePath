
import "dotenv/config";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

import {
  User,
  Exhibit,
  Feedback,
} from "../models/index.js";

// ========================================
// Testing Configuration
// ========================================

const BASE_URL = "http://127.0.0.1:5002/api";

const RUN_ID = randomUUID();

const ADMIN_EMAIL = "admin@musepath.test";

const ADMIN_PASSWORD =
  process.env.TEST_ADMIN_PASSWORD;

const VISITOR_EMAIL =
  `visitor-${RUN_ID}@musepath.test`;

const VISITOR_PASSWORD =
  `Test-${RUN_ID}!`;

const EXHIBIT_CODE =
  `TEST-${RUN_ID.toUpperCase()}`;

let visitorToken = "";
let adminToken = "";

let visitorId = "";
let exhibitId = "";
let tourId = "";
let feedbackId = "";

let passed = 0;
let failed = 0;
let skipped = 0;

const results = [];

// ========================================
// API Request Helper
// ========================================

async function request(
  path,
  {
    method = "GET",
    body,
    token,
  } = {}
) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `${BASE_URL}${path}`,
    {
      method,
      headers,

      body:
        body === undefined
          ? undefined
          : JSON.stringify(body),

      signal: AbortSignal.timeout(15000),
    }
  );

  const raw = await response.text();

  let data;

  try {
    data = JSON.parse(raw);
  } catch {
    data = raw;
  }

  return {
    status: response.status,
    data,
  };
}

// ========================================
// Test Runner
// ========================================

async function test(
  name,
  callback,
  dependency = true
) {
  if (!dependency) {
    skipped++;

    results.push({
      Test: name,
      Status: "SKIPPED",
    });

    console.log(`⚪ SKIPPED: ${name}`);

    return;
  }

  const start = performance.now();

  try {
    await callback();

    passed++;

    results.push({
      Test: name,
      Status: "PASS",
      Time: `${Math.round(
        performance.now() - start
      )} ms`,
    });

    console.log(`✅ PASS: ${name}`);

  } catch (error) {
    failed++;

    results.push({
      Test: name,
      Status: "FAIL",
      Error: error.message,
    });

    console.log(`❌ FAIL: ${name}`);
    console.log(`   ${error.message}`);
  }
}

function expectStatus(response, expected) {
  assert.equal(
    response.status,
    expected,
    `Expected HTTP ${expected}, received ${response.status}`
  );
}

// ========================================
// Main Test Suite
// ========================================

async function runTests() {

  console.log("\n====================================");
  console.log("       MUSEPATH SYSTEM TESTING");
  console.log("====================================\n");

  if (!ADMIN_PASSWORD) {
    throw new Error(
      "TEST_ADMIN_PASSWORD is missing."
    );
  }

  await mongoose.connect(process.env.MONGO_URI);

  if (mongoose.connection.name !== "musepath_test") {
    throw new Error(
      "Tests must use the musepath_test database."
    );
  }

  // Verify server availability before
  // executing tests that modify data.

  const health = await request("/health");

  expectStatus(health, 200);

  assert.equal(
    health.data.database,
    "connected"
  );

  assert.equal(health.data.port, 5002);

  // ======================================
  // 1. Backend Health
  // ======================================

  await test("Backend health check", async () => {
    const response = await request("/health");

    expectStatus(response, 200);

    assert.equal(response.data.status, "ok");
  });

  await test("MongoDB connection", async () => {
    const response = await request("/health");

    assert.equal(
      response.data.database,
      "connected"
    );
  });

  // ======================================
  // 2. Visitor Authentication
  // ======================================

  await test("Visitor registration", async () => {
    const response = await request(
      "/auth/register",
      {
        method: "POST",

        body: {
          name: "MusePath Test Visitor",
          email: VISITOR_EMAIL,
          password: VISITOR_PASSWORD,

          // Registration must not allow
          // users to assign themselves admin.

          role: "admin",
        },
      }
    );

    expectStatus(response, 201);

    visitorId = response.data.user.id;

    visitorToken = response.data.token;

    assert.ok(visitorId);
    assert.ok(visitorToken);

    assert.equal(
      response.data.user.role,
      "visitor"
    );

    assert.equal(
      response.data.user.password,
      undefined
    );
  });

  await test(
    "Duplicate registration rejected",
    async () => {
      const response = await request(
        "/auth/register",
        {
          method: "POST",

          body: {
            name: "Duplicate Visitor",
            email: VISITOR_EMAIL,
            password: VISITOR_PASSWORD,
          },
        }
      );

      expectStatus(response, 409);
    },
    Boolean(visitorId)
  );

  await test(
    "Invalid registration rejected",
    async () => {
      const response = await request(
        "/auth/register",
        {
          method: "POST",

          body: {
            name: "",
            email: "",
            password: "123",
          },
        }
      );

      expectStatus(response, 400);
    }
  );

  await test(
    "Visitor login",
    async () => {
      const response = await request(
        "/auth/login",
        {
          method: "POST",

          body: {
            email: VISITOR_EMAIL,
            password: VISITOR_PASSWORD,
          },
        }
      );

      expectStatus(response, 200);

      assert.equal(
        response.data.user.role,
        "visitor"
      );

      visitorToken = response.data.token;
    },
    Boolean(visitorId)
  );

  await test(
    "Incorrect password rejected",
    async () => {
      const response = await request(
        "/auth/login",
        {
          method: "POST",

          body: {
            email: VISITOR_EMAIL,
            password: "IncorrectPassword",
          },
        }
      );

      expectStatus(response, 401);
    },
    Boolean(visitorId)
  );

  // ======================================
  // 3. JWT Authentication
  // ======================================

  await test(
    "Authenticated user profile",
    async () => {
      const response = await request(
        "/auth/me",
        {
          token: visitorToken,
        }
      );

      expectStatus(response, 200);

      assert.equal(
        response.data.email,
        VISITOR_EMAIL
      );
    },
    Boolean(visitorToken)
  );

  await test(
    "Missing JWT rejected",
    async () => {
      const response = await request("/auth/me");

      expectStatus(response, 401);
    }
  );

  await test(
    "Invalid JWT rejected",
    async () => {
      const response = await request(
        "/auth/me",
        {
          token: "invalid-test-token",
        }
      );

      expectStatus(response, 401);
    }
  );

  // ======================================
  // 4. Administrator Authentication
  // ======================================

  await test("Administrator login", async () => {
    const response = await request(
      "/auth/login",
      {
        method: "POST",

        body: {
          email: ADMIN_EMAIL,
          password: ADMIN_PASSWORD,
        },
      }
    );

    expectStatus(response, 200);

    assert.equal(
      response.data.user.role,
      "admin"
    );

    adminToken = response.data.token;

    assert.ok(adminToken);
  });

  await test(
    "Visitor denied administrator access",
    async () => {
      const response = await request(
        "/admin/dashboard",
        {
          token: visitorToken,
        }
      );

      expectStatus(response, 403);
    },
    Boolean(visitorToken)
  );

  await test(
    "Unauthenticated admin access rejected",
    async () => {
      const response = await request(
        "/admin/dashboard"
      );

      expectStatus(response, 401);
    }
  );

  await test(
    "Administrator dashboard access",
    async () => {
      const response = await request(
        "/admin/dashboard",
        {
          token: adminToken,
        }
      );

      expectStatus(response, 200);

      assert.ok(
        typeof response.data === "object"
      );
    },
    Boolean(adminToken)
  );

  // ======================================
  // 5. Exhibit Management
  // ======================================

  await test(
    "Create museum exhibit",
    async () => {
      const response = await request(
        "/admin/exhibits",
        {
          method: "POST",
          token: adminToken,

          body: {
            code: EXHIBIT_CODE,
            title: "Automated Test Exhibit",
            subtitle: "Testing collection",
            category: "Science & Technology",
            era: "Modern",
            location: "Test Gallery",
            duration: 5,
            description: "Automated testing data.",
            story: "This is a temporary exhibit.",
            audioText: "Welcome to MusePath.",
            featured: false,

            highlights: [
              "Automated test",
              "Museum exhibit",
            ],
          },
        }
      );

      expectStatus(response, 201);

      exhibitId = response.data.exhibit._id;

      assert.ok(exhibitId);
    },
    Boolean(adminToken)
  );

  await test(
    "Duplicate exhibit code rejected",
    async () => {
      const response = await request(
        "/admin/exhibits",
        {
          method: "POST",
          token: adminToken,

          body: {
            code: EXHIBIT_CODE,
            title: "Duplicate Test Exhibit",
          },
        }
      );

      expectStatus(response, 409);
    },
    Boolean(exhibitId)
  );

  await test("Retrieve exhibit collection", async () => {
    const response = await request("/exhibits");

    expectStatus(response, 200);

    assert.ok(Array.isArray(response.data));
  });

  await test(
    "Retrieve exhibit by ID",
    async () => {
      const response = await request(
        `/exhibits/${exhibitId}`
      );

      expectStatus(response, 200);

      assert.equal(
        response.data._id,
        exhibitId
      );
    },
    Boolean(exhibitId)
  );

  await test(
    "Retrieve exhibit by code",
    async () => {
      const response = await request(
        `/exhibits/code/${EXHIBIT_CODE}`
      );

      expectStatus(response, 200);

      assert.equal(
        response.data._id,
        exhibitId
      );
    },
    Boolean(exhibitId)
  );

  await test(
    "Search museum exhibits",
    async () => {
      const response = await request(
        `/exhibits?q=${encodeURIComponent(
          EXHIBIT_CODE
        )}`
      );

      expectStatus(response, 200);

      assert.ok(
        response.data.some(
          (item) => item._id === exhibitId
        )
      );
    },
    Boolean(exhibitId)
  );

  await test(
    "Update museum exhibit",
    async () => {
      const response = await request(
        `/admin/exhibits/${exhibitId}`,
        {
          method: "PUT",
          token: adminToken,

          body: {
            title: "Updated Test Exhibit",
            duration: 10,
          },
        }
      );

      expectStatus(response, 200);

      assert.equal(
        response.data.exhibit.title,
        "Updated Test Exhibit"
      );

      assert.equal(
        response.data.exhibit.duration,
        10
      );
    },
    Boolean(exhibitId)
  );

  await test(
    "Visitor cannot create exhibit",
    async () => {
      const response = await request(
        "/admin/exhibits",
        {
          method: "POST",
          token: visitorToken,

          body: {
            title: "Unauthorized Exhibit",
            code: `DENIED-${RUN_ID}`,
          },
        }
      );

      expectStatus(response, 403);
    },
    Boolean(visitorToken)
  );

  // ======================================
  // 6. QR Code Management
  // ======================================

  await test(
    "Generate exhibit QR code",
    async () => {
      const response = await request(
        `/admin/exhibits/${exhibitId}/qr`,
        {
          token: adminToken,
        }
      );

      expectStatus(response, 200);

      assert.ok(
        response.data.qrCode.startsWith(
          "data:image/png;base64,"
        )
      );

      assert.ok(
        response.data.url.endsWith(
          `/exhibit/${exhibitId}`
        )
      );
    },
    Boolean(exhibitId)
  );

  // ======================================
  // 7. Visitor Favorites
  // ======================================

  await test(
    "Add exhibit to favorites",
    async () => {
      const response = await request(
        `/visitor/favorites/${exhibitId}`,
        {
          method: "POST",
          token: visitorToken,
        }
      );

      expectStatus(response, 200);

      assert.equal(response.data.saved, true);
    },
    Boolean(exhibitId && visitorToken)
  );

  await test(
    "Retrieve saved favorites",
    async () => {
      const response = await request(
        "/visitor/favorites",
        {
          token: visitorToken,
        }
      );

      expectStatus(response, 200);

      assert.ok(
        response.data.some(
          (item) => item._id === exhibitId
        )
      );
    },
    Boolean(exhibitId && visitorToken)
  );

  await test(
    "Remove exhibit from favorites",
    async () => {
      const response = await request(
        `/visitor/favorites/${exhibitId}`,
        {
          method: "POST",
          token: visitorToken,
        }
      );

      expectStatus(response, 200);

      assert.equal(response.data.saved, false);
    },
    Boolean(exhibitId && visitorToken)
  );

  // ======================================
  // 8. Tour Management
  // ======================================

  await test(
    "Create custom visitor tour",
    async () => {
      const response = await request(
        "/visitor/tours",
        {
          method: "POST",
          token: visitorToken,

          body: {
            name: "Automated Museum Tour",
            exhibits: [exhibitId],
          },
        }
      );

      expectStatus(response, 201);

      tourId = response.data._id;

      assert.ok(tourId);
    },
    Boolean(exhibitId && visitorToken)
  );

  await test(
    "Retrieve saved tours",
    async () => {
      const response = await request(
        "/visitor/tours",
        {
          token: visitorToken,
        }
      );

      expectStatus(response, 200);

      assert.ok(
        response.data.some(
          (item) => item._id === tourId
        )
      );
    },
    Boolean(tourId)
  );

  await test(
    "Reject empty tour",
    async () => {
      const response = await request(
        "/visitor/tours",
        {
          method: "POST",
          token: visitorToken,

          body: {
            name: "",
            exhibits: [],
          },
        }
      );

      expectStatus(response, 400);
    },
    Boolean(visitorToken)
  );

  await test(
    "Delete visitor tour",
    async () => {
      const response = await request(
        `/visitor/tours/${tourId}`,
        {
          method: "DELETE",
          token: visitorToken,
        }
      );

      expectStatus(response, 200);

      const saved = await request(
        "/visitor/tours",
        {
          token: visitorToken,
        }
      );

      expectStatus(saved, 200);

      assert.ok(
        !saved.data.some(
          (item) => item._id === tourId
        )
      );
    },
    Boolean(tourId)
  );

  // ======================================
  // 9. Visitor Feedback
  // ======================================

  await test(
    "Submit exhibit feedback",
    async () => {
      const response = await request(
        `/visitor/feedback/${exhibitId}`,
        {
          method: "POST",
          token: visitorToken,

          body: {
            rating: 5,
            comment: "Excellent museum experience.",
          },
        }
      );

      expectStatus(response, 201);

      feedbackId = response.data._id;

      assert.equal(response.data.rating, 5);
      assert.ok(feedbackId);
    },
    Boolean(exhibitId && visitorToken)
  );

  await test(
    "Reject invalid feedback rating",
    async () => {
      const response = await request(
        `/visitor/feedback/${exhibitId}`,
        {
          method: "POST",
          token: visitorToken,

          body: {
            rating: 10,
            comment: "Invalid rating test.",
          },
        }
      );

      expectStatus(response, 400);
    },
    Boolean(exhibitId && visitorToken)
  );

  await test(
    "Retrieve exhibit feedback",
    async () => {
      const response = await request(
        `/visitor/feedback/${exhibitId}`
      );

      expectStatus(response, 200);

      assert.ok(
        response.data.some(
          (item) => item._id === feedbackId
        )
      );
    },
    Boolean(feedbackId)
  );

  await test(
    "Administrator retrieves feedback",
    async () => {
      const response = await request(
        "/admin/feedback",
        {
          token: adminToken,
        }
      );

      expectStatus(response, 200);

      assert.ok(
        response.data.some(
          (item) => item._id === feedbackId
        )
      );
    },
    Boolean(feedbackId && adminToken)
  );

  await test(
    "Administrator deletes feedback",
    async () => {
      const response = await request(
        `/admin/feedback/${feedbackId}`,
        {
          method: "DELETE",
          token: adminToken,
        }
      );

      expectStatus(response, 200);
    },
    Boolean(feedbackId && adminToken)
  );

  // ======================================
  // 10. Administrator Management
  // ======================================

  for (const endpoint of [
    "/admin/exhibits",
    "/admin/tours",
    "/admin/visitors",
    "/admin/feedback",
  ]) {
    await test(
      `Retrieve ${endpoint}`,
      async () => {
        const response = await request(
          endpoint,
          {
            token: adminToken,
          }
        );

        expectStatus(response, 200);

        assert.ok(Array.isArray(response.data));
      },
      Boolean(adminToken)
    );
  }

  await test(
    "Retrieve administrator profile",
    async () => {
      const response = await request(
        "/admin/profile",
        {
          token: adminToken,
        }
      );

      expectStatus(response, 200);

      assert.equal(
        response.data.email,
        ADMIN_EMAIL
      );

      assert.equal(
        response.data.password,
        undefined
      );
    },
    Boolean(adminToken)
  );

  // ======================================
  // 11. Exhibit Deletion
  // ======================================

  await test(
    "Delete museum exhibit",
    async () => {
      const response = await request(
        `/admin/exhibits/${exhibitId}`,
        {
          method: "DELETE",
          token: adminToken,
        }
      );

      expectStatus(response, 200);
    },
    Boolean(exhibitId)
  );

  await test(
    "Deleted exhibit no longer accessible",
    async () => {
      const response = await request(
        `/exhibits/${exhibitId}`
      );

      expectStatus(response, 404);
    },
    Boolean(exhibitId)
  );

  // ======================================
  // 12. Error Handling
  // ======================================

  await test(
    "Unknown API route returns 404",
    async () => {
      const response = await request(
        "/unknown-test-route"
      );

      expectStatus(response, 404);
    }
  );

  await test(
    "Unknown exhibit code returns 404",
    async () => {
      const response = await request(
        `/exhibits/code/MISSING-${RUN_ID}`
      );

      expectStatus(response, 404);
    }
  );

  await test(
    "Invalid exhibit ID returns 400",
    async () => {
      const response = await request(
        "/exhibits/invalid-id"
      );

      expectStatus(response, 400);
    }
  );
}

// ========================================
// Remove Temporary Testing Records
// ========================================

async function cleanup() {
  if (
    mongoose.connection.readyState !== 1 ||
    mongoose.connection.name !== "musepath_test"
  ) {
    return;
  }

  const temporaryExhibits = await Exhibit.find({
    code: {
      $in: [
        EXHIBIT_CODE,
        `DENIED-${RUN_ID}`.toUpperCase(),
      ],
    },
  }).select("_id");

  const ids = temporaryExhibits.map(
    (item) => item._id
  );

  if (exhibitId) {
    ids.push(exhibitId);
  }

  if (ids.length) {
    await Feedback.deleteMany({
      exhibit: { $in: ids },
    });

    await Exhibit.deleteMany({
      _id: { $in: ids },
    });
  }

  await User.deleteOne({
    email: VISITOR_EMAIL,
  });

  console.log(
    "\nTemporary testing records removed."
  );
}

// ========================================
// Execute Tests
// ========================================

try {
  await runTests();

} catch (error) {
  failed++;

  console.error(
    "\nTest suite stopped:",
    error.message
  );

} finally {
  try {
    await cleanup();

  } catch (error) {
    failed++;

    console.error(
      "Cleanup failed:",
      error.message
    );

  } finally {
    await mongoose.disconnect();
  }

  console.log("\n====================================");
  console.log("           TEST SUMMARY");
  console.log("====================================");

  console.table(results);

  console.log(`Passed:  ${passed}`);
  console.log(`Failed:  ${failed}`);
  console.log(`Skipped: ${skipped}`);

  const total = passed + failed + skipped;

  console.log(`Total:   ${total}`);

  console.log(
    `Pass rate: ${
      total
        ? ((passed / total) * 100).toFixed(2)
        : 0
    }%`
  );

  if (failed || skipped || !passed) {
    process.exitCode = 1;

    console.log(
      "\nTesting requires attention."
    );

  } else {
    console.log(
      "\nAll automated tests passed!"
    );
  }
}
