import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/security/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/SignOutButton";

export const dynamic = "force-dynamic";

export default async function CustomerPortalPage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-500">
              Private Client Portal (Demo)
            </p>
            <h1 className="font-serif text-2xl font-semibold text-stone-900">
              Welcome, Ananya (Demo)
            </h1>
          </div>
          <SignOutButton />
        </div>
        <section className="mt-8 rounded-lg border border-stone-200 bg-white p-6">
          <h2 className="text-sm font-medium uppercase tracking-wider text-stone-500">
            Your Booking
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-stone-500">Event</dt>
              <dd className="font-medium text-stone-900">Bridal</dd>
            </div>
            <div>
              <dt className="text-stone-500">Event Date</dt>
              <dd className="font-medium text-stone-900">2026-12-20</dd>
            </div>
            <div>
              <dt className="text-stone-500">Status</dt>
              <dd className="font-medium capitalize text-stone-900">active</dd>
            </div>
          </dl>
        </section>
      </main>
    );
  }

  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/redeem");
  }

  const supabase = await createSupabaseServerClient();
  const { data: booking } = await supabase
    .from("bookings")
    .select("id, customer_name, event_type, event_date, status")
    .eq("customer_id", ctx.userId)
    .single();

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <div className="flex items-center justify-between border-b border-stone-200 pb-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-stone-500">
            Private Client Portal
          </p>
          <h1 className="font-serif text-2xl font-semibold text-stone-900">
            Welcome, {ctx.displayName}
          </h1>
        </div>
        <SignOutButton />
      </div>

      {booking ? (
        <section className="mt-8 rounded-lg border border-stone-200 bg-white p-6">
          <h2 className="text-sm font-medium uppercase tracking-wider text-stone-500">
            Your Booking
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-stone-500">Event</dt>
              <dd className="font-medium text-stone-900">{booking.event_type}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Event Date</dt>
              <dd className="font-medium text-stone-900">{booking.event_date}</dd>
            </div>
            <div>
              <dt className="text-stone-500">Status</dt>
              <dd className="font-medium capitalize text-stone-900">{booking.status}</dd>
            </div>
          </dl>
        </section>
      ) : (
        <p className="mt-8 text-sm text-stone-600">
          No active booking found for your account.
        </p>
      )}

      <p className="mt-8 text-xs text-stone-500">
        For your privacy, only one active session is allowed at a time. Signing in on another
        device will sign this session out.
      </p>
    </main>
  );
}
