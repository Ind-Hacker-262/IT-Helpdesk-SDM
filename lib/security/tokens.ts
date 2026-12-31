import crypto from "node:crypto";

/** Generates a URL-safe opaque cryptographic token (256-bit default). */
export function generateOpaqueToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString("base64url");
}

/** Generates a short human-readable tracking code for staff confirmation receipts. */
export function generateStaffTrackingCode(): string {
  // Uses unambiguous alphanumeric characters (no 0/O, 1/I/L) with 12 chars (~60 bits)
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = crypto.randomBytes(12);
  let out = "";
  for (let i = 0; i < 12; i++) {
    const b = bytes[i] ?? 0;
    out += alphabet[b % alphabet.length];
    if (i === 3 || i === 7) out += "-";
  }
  return out;
}

/** SHA-256 hex digest for storing QR and tracking tokens without plaintext persistence. */
export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}

/** Constant-time verification of a raw token against a stored SHA-256 hex hash. */
export function verifyTokenHash(rawToken: string, storedHexHash: string): boolean {
  const computed = Buffer.from(hashToken(rawToken), "hex");
  const expected = Buffer.from(storedHexHash, "hex");
  if (computed.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(computed, expected);
}
