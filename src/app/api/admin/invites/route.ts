import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/security/auth";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { generateInviteSchema } from "@/lib/validation/schemas";
import { generateInviteCode, hashInviteCode } from "@/lib/security/crypto";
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

  const parsed = generateInviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const { booking_id, expires_in_days = 7 } = parsed.data;
  const plainCode = generateInviteCode();
  const codeHash = hashInviteCode(plainCode);
  const expiresAt = new Date(Date.now() + expires_in_days * 24 * 60 * 60 * 1000).toISOString();

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("invites")
    .insert({
      booking_id,
      code_hash: codeHash,
      expires_at: expiresAt,
    })
    .select("id, expires_at")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Failed to generate invite" }, { status: 500 });
  }

  await writeAuditLog({
    actorId: ctx.userId,
    action: "invite_generated",
    entity: "invite",
    entityId: data.id,
  });

  // Plain code is returned exactly once and never stored.
  return NextResponse.json(
    {
      invite_id: data.id,
      code: plainCode,
      expires_at: data.expires_at,
    },
    { status: 201 }
  );
}
