import crypto from "crypto";

/**
 * Generates a cryptographically secure invite code with 128 bits of entropy.
 */
export function generateInviteCode(): string {
  return crypto.randomBytes(16).toString("base64url");
}

/**
 * Hashes an invite code with SHA-256. Only the hash is stored in the database.
 */
export function hashInviteCode(code: string): string {
  return crypto.createHash("sha256").update(code.trim()).digest("hex");
}

/**
 * Constant-time string comparison to prevent timing side-channel attacks.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}
