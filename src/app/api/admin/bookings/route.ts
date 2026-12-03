import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/security/auth";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { createBookingSchema } from "@/lib/validation/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/security/audit";

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (ctx.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("bookings")
    .select("id, customer_id, customer_name, email, phone, event_type, event_date, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Failed to load bookings" }, { status: 500 });
  }

  return NextResponse.json({ bookings: data ?? [] });
}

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

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("bookings")
    .insert({
      ...parsed.data,
      created_by: ctx.userId,
    })
    .select("id, customer_name, email, event_type, event_date, status, created_at")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
  }

  await writeAuditLog({
    actorId: ctx.userId,
    action: "booking_created",
    entity: "booking",
    entityId: data.id,
  });

  return NextResponse.json({ booking: data }, { status: 201 });
}
