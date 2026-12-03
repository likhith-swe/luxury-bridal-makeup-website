import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { constantTimeEqual, hashInviteCode } from "@/lib/security/crypto";
import { redeemInviteSchema } from "@/lib/validation/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const GENERIC_ERROR = "Invalid or expired invite.";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const ipLimit = checkRateLimit(`redeem:ip:${ip}`, 10, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const parsed = redeemInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const { code, email } = parsed.data;

  // Demo mode when Supabase is not yet configured
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    if (code === "DEMO-BRIDE-2026" && email.toLowerCase() === "demo@atelierbridal.com") {
      return NextResponse.json({
        message: "Demo mode: use verification code 123456.",
      });
    }
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const codeHash = hashInviteCode(code);

  const codeLimit = checkRateLimit(`redeem:code:${codeHash}`, 5, 15 * 60 * 1000);
  if (!codeLimit.allowed) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }

  const admin = createSupabaseAdminClient();
  const { data: invite } = await admin
    .from("invites")
    .select("id, booking_id, code_hash, expires_at, redeemed_at, revoked_at, failed_attempts, bookings(email)")
    .eq("code_hash", codeHash)
    .single();

  if (!invite) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const bookingData = Array.isArray(invite.bookings) ? invite.bookings[0] : invite.bookings;
  const bookingEmail = (bookingData as { email?: string } | null)?.email?.toLowerCase() ?? "";

  const isExpired = new Date(invite.expires_at).getTime() <= Date.now();
  const isLocked = invite.failed_attempts >= 5;
  const isHashMatch = constantTimeEqual(invite.code_hash, codeHash);
  const isEmailMatch = bookingEmail === email.toLowerCase();

  if (
    invite.revoked_at !== null ||
    invite.redeemed_at !== null ||
    isExpired ||
    isLocked ||
    !isHashMatch ||
    !isEmailMatch
  ) {
    await admin
      .from("invites")
      .update({ failed_attempts: invite.failed_attempts + 1 })
      .eq("id", invite.id);
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { error: otpError } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });

  if (otpError) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  return NextResponse.json({
    message: "Verification code sent to your email.",
  });
}
