import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/lib/security/auth";
import AdminDashboard from "@/components/AdminDashboard";
import SignOutButton from "@/components/SignOutButton";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const ctx = await getAuthenticatedContext();
  if (!ctx || ctx.role !== "admin") {
    redirect("/admin/login");
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="flex items-center justify-between border-b border-stone-200 pb-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-stone-500">
            Studio Admin
          </p>
          <h1 className="font-serif text-2xl font-semibold text-stone-900">
            Bookings &amp; Access Control
          </h1>
        </div>
        <SignOutButton />
      </div>

      <AdminDashboard />
    </main>
  );
}
