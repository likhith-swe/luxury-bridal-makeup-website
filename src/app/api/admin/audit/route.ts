import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/security/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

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
    .from("audit_log")
    .select("id, actor_id, action, entity, entity_id, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: "Failed to load audit log" }, { status: 500 });
  }

  return NextResponse.json({ logs: data ?? [] });
}
