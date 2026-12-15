// ========================================
// MusePath Email Templates
// ========================================

const COLORS = {
  navy: "#101C2C",
  gold: "#B89B5E",
  ivory: "#F8F6F0",
  slate: "#34465A",
  champagne: "#D9C59A",
};

// ========================================
// Escape User Input
// ========================================

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMessage(value) {
  return escapeHtml(value)
    .replace(/\r\n|\r|\n/g, "<br>");
}

// ========================================
// Enquiry Reference
// ========================================

export function getReferenceId(contact) {
  return `MP-${String(contact._id)
    .toUpperCase()}`;
}

// ========================================
// Common Email Layout
// ========================================

function emailLayout(title, content) {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport"
        content="width=device-width, initial-scale=1.0">
      <title>${escapeHtml(title)}</title>
    </head>

    <body style="
      margin:0;
      padding:20px 10px;
      background:#EEECE6;
      font-family:Arial,Helvetica,sans-serif;
    ">

      <div style="
        max-width:600px;
        margin:0 auto;
        background:${COLORS.ivory};
        border:1px solid #E5DED0;
        border-radius:16px;
        overflow:hidden;
      ">

        <!-- Header -->

        <div style="
          background:${COLORS.navy};
          padding:40px 20px;
          text-align:center;
        ">

          <h1 style="
            margin:0;
            color:${COLORS.champagne};
            font-family:Georgia,serif;
            font-size:38px;
            letter-spacing:2px;
          ">
            musepath.
          </h1>

          <p style="
            margin:12px 0 0;
            color:#FFFFFF;
            font-size:11px;
            letter-spacing:4px;
          ">
            THE ART OF DISCOVERY
          </p>

        </div>

        <div style="
          height:4px;
          background:${COLORS.gold};
        "></div>

        <!-- Content -->

        <div style="
          padding:35px 28px;
          color:${COLORS.slate};
          font-size:15px;
          line-height:1.8;
          overflow-wrap:anywhere;
        ">

          <h2 style="
            margin-top:0;
            color:${COLORS.navy};
            font-family:Georgia,serif;
            font-size:26px;
          ">
            ${escapeHtml(title)}
          </h2>

          ${content}

        </div>

        <!-- Footer -->

        <div style="
          background:${COLORS.navy};
          color:${COLORS.champagne};
          text-align:center;
          padding:25px 20px;
          font-size:12px;
          line-height:1.8;
        ">

          <strong>MusePath</strong>

          <br>

          Interactive Museum Guide

          <br>

          Discover. Explore. Experience.

          <br><br>

          &copy; ${new Date().getFullYear()}
          MusePath. All rights reserved.

        </div>

      </div>

    </body>
    </html>
  `;
}

// ========================================
// Information Box
// ========================================

function informationBox(content) {
  return `
    <div style="
      background:#FFFFFF;
      padding:20px;
      margin:24px 0;
      border:1px solid #E5DED0;
      border-left:4px solid ${COLORS.gold};
      border-radius:8px;
    ">
      ${content}
    </div>
  `;
}

// ========================================
// 1. Admin Notification Email
// ========================================

export function adminNotificationTemplate(contact) {
  const reference = getReferenceId(contact);

  return emailLayout(
    "New Visitor Enquiry",
    `
      <p>Hello Administrator,</p>

      <p>
        A visitor has submitted a new enquiry
        through the MusePath Contact Us page.
      </p>

      ${informationBox(`
        <p>
          <strong>Reference:</strong>
          ${escapeHtml(reference)}
        </p>

        <p>
          <strong>Name:</strong>
          ${escapeHtml(contact.name)}
        </p>

        <p>
          <strong>Email:</strong>
          ${escapeHtml(contact.email)}
        </p>

        <p>
          <strong>Subject:</strong>
          ${escapeHtml(contact.subject)}
        </p>

        <p>
          <strong>Status:</strong>
          New enquiry
        </p>

        <hr style="
          border:0;
          border-top:1px solid #E5DED0;
        ">

        <p><strong>Visitor Message:</strong></p>

        <p>
          ${formatMessage(contact.message)}
        </p>
      `)}

      <p>
        Please open the MusePath Admin Dashboard
        to review and respond to this enquiry.
      </p>

      <p>
        Regards,<br>
        <strong>MusePath Notification System</strong>
      </p>
    `
  );
}

// ========================================
// 2. Visitor Confirmation Email
// ========================================

export function visitorConfirmationTemplate(contact) {
  const reference = getReferenceId(contact);

  return emailLayout(
    "Thank You for Contacting Us",
    `
      <p>Dear ${escapeHtml(contact.name)},</p>

      <p>
        Thank you for reaching out to MusePath.
        We have successfully received your enquiry.
      </p>

      <p>
        Our team will review your message and
        respond as soon as possible.
      </p>

      ${informationBox(`
        <p>
          <strong>Enquiry Reference:</strong>
          ${escapeHtml(reference)}
        </p>

        <p>
          <strong>Subject:</strong>
          ${escapeHtml(contact.subject)}
        </p>

        <p>
          <strong>Status:</strong>
          Awaiting review
        </p>
      `)}

      <p>
        Please keep your reference number for
        future communication regarding this enquiry.
      </p>

      <p>
        We appreciate your interest in MusePath
        and look forward to assisting you.
      </p>

      <p>
        Warm regards,<br>
        <strong>The MusePath Team</strong>
      </p>
    `
  );
}

// ========================================
// 3. Admin Reply Email
// ========================================

export function adminReplyTemplate(contact, reply) {
  const reference = getReferenceId(contact);

  return emailLayout(
    "Response to Your Enquiry",
    `
      <p>Dear ${escapeHtml(contact.name)},</p>

      <p>
        Thank you for your patience.
        Our team has responded to your enquiry.
      </p>

      ${informationBox(`
        <p>
          <strong>Reference:</strong>
          ${escapeHtml(reference)}
        </p>

        <p>
          <strong>Subject:</strong>
          ${escapeHtml(contact.subject)}
        </p>
      `)}

      <h3 style="color:${COLORS.navy};">
        Our Response
      </h3>

      ${informationBox(`
        <p>${formatMessage(reply)}</p>
      `)}

      <p>
        If you require further assistance,
        please feel free to contact us again.
      </p>

      <p>
        Warm regards,<br>
        <strong>MusePath Support Team</strong>
      </p>
    `
  );
}