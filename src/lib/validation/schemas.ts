import { z } from "zod";

export const redeemInviteSchema = z
  .object({
    code: z.string().trim().min(10).max(128),
    email: z.string().trim().email().max(254),
  })
  .strict();

export const verifyOtpSchema = z
  .object({
    code: z.string().trim().min(10).max(128),
    email: z.string().trim().email().max(254),
    token: z.string().trim().min(6).max(12),
  })
  .strict();

export const createBookingSchema = z
  .object({
    customer_name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(254),
    phone: z.string().trim().min(7).max(20).optional(),
    event_type: z.string().trim().min(2).max(80),
    event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  })
  .strict();

export const generateInviteSchema = z
  .object({
    booking_id: z.string().uuid(),
    expires_in_days: z.number().int().min(1).max(30).optional(),
  })
  .strict();

export const revokeAccessSchema = z
  .object({
    booking_id: z.string().uuid(),
  })
  .strict();
