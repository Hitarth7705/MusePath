import "dotenv/config";

import {
  sendEmail,
} from "../services/emailService.js";

import {
  disconnectEmailDatabase,
} from "../config/emailDatabase.js";

async function testEmail() {
  try {
    if (!process.env.ADMIN_EMAIL) {
      throw new Error(
        "ADMIN_EMAIL is missing"
      );
    }

    console.log("Sending MusePath test email...");

    const result = await sendEmail({
      to: process.env.ADMIN_EMAIL,

      subject: "MusePath - Gmail API Test",

      html: `
        <div style="
          max-width:600px;
          margin:30px auto;
          font-family:Arial,sans-serif;
          background:#F8F6F0;
          border:1px solid #E5DED0;
          border-radius:16px;
          overflow:hidden;
        ">
          <div style="
            background:#101C2C;
            padding:35px;
            text-align:center;
          ">
            <h1 style="
              color:#D9C59A;
              margin:0;
              font-size:32px;
            ">
              musepath.
            </h1>

            <p style="
              color:#FFFFFF;
              letter-spacing:3px;
              font-size:11px;
            ">
              THE ART OF DISCOVERY
            </p>
          </div>

          <div style="
            padding:35px;
            color:#34465A;
          ">
            <h2 style="color:#101C2C;">
              Email integration successful
            </h2>

            <p>
              Congratulations! MusePath has
              successfully sent a test email
              using the Gmail API.
            </p>

            <div style="
              background:#FFFFFF;
              padding:20px;
              border-left:4px solid #B89B5E;
              border-radius:8px;
            ">
              <p><strong>Provider:</strong> Gmail API</p>
              <p><strong>Authentication:</strong> OAuth 2.0</p>
              <p><strong>Encryption:</strong> AES-256-GCM</p>
              <p><strong>Status:</strong> Operational</p>
            </div>

            <p>
              Warm regards,<br/>
              <strong>The MusePath Team</strong>
            </p>
          </div>

          <div style="
            background:#101C2C;
            color:#D9C59A;
            text-align:center;
            padding:20px;
            font-size:12px;
          ">
            &copy; ${new Date().getFullYear()} MusePath
            | Interactive Museum Guide
          </div>
        </div>
      `,
    });

    console.log("\n================================");
    console.log("Test email accepted by Gmail API");
    console.log(`Message ID: ${result.messageId}`);
    console.log("Check your inbox and spam folder");
    console.log("================================\n");
  } catch (error) {
    console.error(
      "Test email failed:",
      error.message
    );

    process.exitCode = 1;
  } finally {
    await disconnectEmailDatabase();
  }
}

await testEmail();