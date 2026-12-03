import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/security/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/SignOutButton";
import CustomerPortalClient from "@/components/CustomerPortalClient";

export const dynamic = "force-dynamic";

export default async function CustomerPortalPage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-10">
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
        <CustomerPortalClient
          customerName="Ananya"
          eventType="Bridal"
          eventDate="2026-12-20"
          status="active"
        />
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
    <main className="mx-auto max-w-4xl px-6 py-10">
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
        <CustomerPortalClient
          customerName={ctx.displayName}
          eventType={booking.event_type}
          eventDate={booking.event_date}
          status={booking.status}
        />
      ) : (
        <p className="mt-8 text-sm text-stone-600">
          No active booking found for your account.
        </p>
      )}
    </main>
  );
}
