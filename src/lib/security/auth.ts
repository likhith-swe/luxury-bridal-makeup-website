import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const SESSION_COOKIE_NAME = "studio_session_id";

export interface AuthContext {
  userId: string;
  role: "customer" | "admin";
  displayName: string;
  sessionId: string | null;
}

/**
 * Verifies the Supabase user AND checks that their studio session is not revoked.
 */
export async function getAuthenticatedContext(): Promise<AuthContext | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const admin = createSupabaseAdminClient();
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id, role, display_name")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return null;
  }

  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;

  if (profile.role === "customer") {
    if (!sessionId) {
      return null;
    }

    const { data: session } = await admin
      .from("user_sessions")
      .select("id, revoked_at")
      .eq("id", sessionId)
      .eq("user_id", user.id)
      .single();

    if (!session || session.revoked_at !== null) {
      return null;
    }

    await admin
      .from("user_sessions")
      .update({ last_seen_at: new Date().toISOString() })
      .eq("id", sessionId);
  }

  return {
    userId: user.id,
    role: profile.role as "customer" | "admin",
    displayName: profile.display_name,
    sessionId,
  };
}

/**
 * Revokes all previous sessions for a user and creates a single new active session.
 */
export async function createSingleActiveSession(
  userId: string,
  deviceLabel = "web"
): Promise<string> {
  const admin = createSupabaseAdminClient();

  await admin
    .from("user_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("revoked_at", null);

  const { data, error } = await admin
    .from("user_sessions")
    .insert({
      user_id: userId,
      device_label: deviceLabel.slice(0, 100),
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error("Failed to create user session");
  }

  return data.id;
}
