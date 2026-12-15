import crypto from "node:crypto";

const ALGORITHM = "aes-256-gcm";

function getEncryptionKey() {
  const key = process.env.EMAIL_ENCRYPTION_KEY;

  if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
    throw new Error(
      "EMAIL_ENCRYPTION_KEY must be a 64-character hexadecimal key"
    );
  }

  return Buffer.from(key, "hex");
}

// ========================================
// Encrypt sensitive credentials
// ========================================

export function encrypt(value) {
  if (typeof value !== "string" || !value) {
    throw new Error("A valid encryption value is required");
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);

  const cipher = crypto.createCipheriv(
    ALGORITHM,
    key,
    iv
  );

  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return {
    iv: iv.toString("hex"),
    authTag: authTag.toString("hex"),
    encryptedData: encrypted.toString("hex"),
  };
}

// ========================================
// Decrypt sensitive credentials
// ========================================

export function decrypt(payload) {
  if (
    !payload?.iv ||
    !payload?.authTag ||
    !payload?.encryptedData
  ) {
    throw new Error("Invalid encrypted payload");
  }

  const key = getEncryptionKey();

  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(payload.iv, "hex")
  );

  decipher.setAuthTag(
    Buffer.from(payload.authTag, "hex")
  );

  const decrypted = Buffer.concat([
    decipher.update(
      Buffer.from(payload.encryptedData, "hex")
    ),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}