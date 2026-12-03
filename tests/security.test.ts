import { describe, expect, it, beforeEach } from "vitest";
import {
  generateInviteCode,
  hashInviteCode,
  constantTimeEqual,
} from "@/lib/security/crypto";
import { checkRateLimit, resetRateLimitStore } from "@/lib/security/rate-limit";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import {
  redeemInviteSchema,
  createBookingSchema,
  generateInviteSchema,
} from "@/lib/validation/schemas";

describe("crypto utilities", () => {
  it("generates invite codes with at least 128 bits of entropy", () => {
    const code = generateInviteCode();
    // 16 bytes base64url = 22 chars
    expect(code.length).toBeGreaterThanOrEqual(22);
    expect(generateInviteCode()).not.toBe(code);
  });

  it("hashes invite codes with SHA-256 and never stores plain code", () => {
    const code = generateInviteCode();
    const hash = hashInviteCode(code);
    expect(hash).toHaveLength(64);
    expect(hash).not.toBe(code);
    expect(hashInviteCode(code)).toBe(hash);
  });

  it("compares strings in constant time", () => {
    expect(constantTimeEqual("abc123", "abc123")).toBe(true);
    expect(constantTimeEqual("abc123", "abc124")).toBe(false);
    expect(constantTimeEqual("abc", "abcd")).toBe(false);
  });
});

describe("rate limiter", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("blocks requests after maxRequests is reached", () => {
    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit("ip:1.2.3.4", 5, 60_000).allowed).toBe(true);
    }
    expect(checkRateLimit("ip:1.2.3.4", 5, 60_000).allowed).toBe(false);
  });
});

describe("CSRF origin verification", () => {
  it("allows GET requests without origin", () => {
    const req = new Request("http://localhost:3000/api/admin/bookings", {
      method: "GET",
    });
    expect(verifyCsrfOrigin(req)).toBe(true);
  });

  it("rejects POST requests without origin", () => {
    const req = new Request("http://localhost:3000/api/invites/redeem", {
      method: "POST",
    });
    expect(verifyCsrfOrigin(req)).toBe(false);
  });

  it("rejects POST requests from a different origin", () => {
    const req = new Request("http://localhost:3000/api/invites/redeem", {
      method: "POST",
      headers: {
        origin: "https://evil.example.com",
        host: "localhost:3000",
      },
    });
    expect(verifyCsrfOrigin(req)).toBe(false);
  });

  it("allows POST requests from the same host", () => {
    const req = new Request("http://localhost:3000/api/invites/redeem", {
      method: "POST",
      headers: {
        origin: "http://localhost:3000",
        host: "localhost:3000",
      },
    });
    expect(verifyCsrfOrigin(req)).toBe(true);
  });
});

describe("Zod validation schemas", () => {
  it("rejects unknown fields on redeemInviteSchema", () => {
    const res = redeemInviteSchema.safeParse({
      code: "abcdefghijklmnop",
      email: "bride@example.com",
      role: "admin",
    });
    expect(res.success).toBe(false);
  });

  it("rejects invalid date format on createBookingSchema", () => {
    const res = createBookingSchema.safeParse({
      customer_name: "Ananya",
      email: "ananya@example.com",
      event_type: "Bridal",
      event_date: "12/03/2026",
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid generateInviteSchema", () => {
    const res = generateInviteSchema.safeParse({
      booking_id: "550e8400-e29b-41d4-a716-446655440000",
      expires_in_days: 7,
    });
    expect(res.success).toBe(true);
  });
});
