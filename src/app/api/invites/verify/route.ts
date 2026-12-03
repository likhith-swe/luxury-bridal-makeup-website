import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { constantTimeEqual, hashInviteCode } from "@/lib/security/crypto";
import { verifyOtpSchema } from "@/lib/validation/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSingleActiveSession, SESSION_COOKIE_NAME } from "@/lib/security/auth";
import { writeAuditLog } from "@/lib/security/audit";

const GENERIC_ERROR = "Invalid or expired verification code.";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const ipLimit = checkRateLimit(`verify:ip:${ip}`, 10, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const parsed = verifyOtpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const { code, email, token } = parsed.data;

  // Demo mode when Supabase is not yet configured
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    if (
      code === "DEMO-BRIDE-2026" &&
      email.toLowerCase() === "demo@atelierbridal.com" &&
      token === "123456"
    ) {
      const response = NextResponse.json({ ok: true });
      response.cookies.set(SESSION_COOKIE_NAME, "demo-session", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24,
      });
      return response;
    }
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const codeHash = hashInviteCode(code);

  const admin = createSupabaseAdminClient();
  const { data: invite } = await admin
    .from("invites")
    .select("id, booking_id, code_hash, expires_at, redeemed_at, revoked_at, failed_attempts, bookings(customer_name, email)")
    .eq("code_hash", codeHash)
    .single();

  if (!invite) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const bookingData = Array.isArray(invite.bookings) ? invite.bookings[0] : invite.bookings;
  const booking = bookingData as { customer_name?: string; email?: string } | null;

  if (
    invite.revoked_at !== null ||
    invite.redeemed_at !== null ||
    new Date(invite.expires_at).getTime() <= Date.now() ||
    invite.failed_attempts >= 5 ||
    !constantTimeEqual(invite.code_hash, codeHash) ||
    booking?.email?.toLowerCase() !== email.toLowerCase()
  ) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: authData, error: authError } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "email",
  });

  if (authError || !authData.user) {
    await admin
      .from("invites")
      .update({ failed_attempts: invite.failed_attempts + 1 })
      .eq("id", invite.id);
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  const userId = authData.user.id;

  await admin.from("profiles").upsert({
    id: userId,
    role: "customer",
    display_name: booking?.customer_name ?? "Customer",
  });

  await admin
    .from("bookings")
    .update({ customer_id: userId, status: "active" })
    .eq("id", invite.booking_id);

  await admin
    .from("invites")
    .update({
      redeemed_at: new Date().toISOString(),
      redeemed_by: userId,
    })
    .eq("id", invite.id);

  const deviceLabel = request.headers.get("user-agent") ?? "web";
  const sessionId = await createSingleActiveSession(userId, deviceLabel);

  await writeAuditLog({
    actorId: userId,
    action: "invite_redeemed",
    entity: "invite",
    entityId: invite.id,
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
