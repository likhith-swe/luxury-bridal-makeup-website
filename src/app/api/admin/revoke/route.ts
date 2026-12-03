import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/security/auth";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { revokeAccessSchema } from "@/lib/validation/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/security/audit";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (ctx.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = revokeAccessSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const { booking_id } = parsed.data;
  const now = new Date().toISOString();
  const admin = createSupabaseAdminClient();

  const { data: booking } = await admin
    .from("bookings")
    .select("id, customer_id")
    .eq("id", booking_id)
    .single();

  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  await admin
    .from("invites")
    .update({ revoked_at: now })
    .eq("booking_id", booking_id)
    .is("revoked_at", null);

  if (booking.customer_id) {
    await admin
      .from("user_sessions")
      .update({ revoked_at: now })
      .eq("user_id", booking.customer_id)
      .is("revoked_at", null);
  }

  await admin
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("id", booking_id);

  await writeAuditLog({
    actorId: ctx.userId,
    action: "access_revoked",
    entity: "booking",
    entityId: booking_id,
  });

  return NextResponse.json({ ok: true });
}
