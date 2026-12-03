"use client";

import { useEffect, useState } from "react";

interface Booking {
  id: string;
  customer_name: string;
  email: string;
  phone: string | null;
  event_type: string;
  event_date: string;
  status: string;
}

interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  created_at: string;
}

export default function AdminDashboard() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [revealedCode, setRevealedCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [eventType, setEventType] = useState("Bridal");
  const [eventDate, setEventDate] = useState("");

  async function loadData() {
    const [bRes, aRes] = await Promise.all([
      fetch("/api/admin/bookings"),
      fetch("/api/admin/audit"),
    ]);
    if (bRes.ok) {
      const bData = (await bRes.json()) as { bookings: Booking[] };
      setBookings(bData.bookings);
    }
    if (aRes.ok) {
      const aData = (await aRes.json()) as { logs: AuditLog[] };
      setLogs(aData.logs);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/admin/bookings"), fetch("/api/admin/audit")]).then(
      async ([bRes, aRes]) => {
        if (!active) return;
        if (bRes.ok) {
          const bData = (await bRes.json()) as { bookings: Booking[] };
          setBookings(bData.bookings);
        }
        if (aRes.ok) {
          const aData = (await aRes.json()) as { logs: AuditLog[] };
          setLogs(aData.logs);
        }
      }
    );
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_name: customerName,
        email,
        phone: phone || undefined,
        event_type: eventType,
        event_date: eventDate,
      }),
    });
    if (!res.ok) {
      setError("Failed to create booking.");
      return;
    }
    setCustomerName("");
    setEmail("");
    setPhone("");
    setEventDate("");
    await loadData();
  }

  async function handleGenerateInvite(bookingId: string) {
    setError(null);
    setRevealedCode(null);
    const res = await fetch("/api/admin/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ booking_id: bookingId, expires_in_days: 7 }),
    });
    if (!res.ok) {
      setError("Failed to generate invite.");
      return;
    }
    const data = (await res.json()) as { code: string };
    setRevealedCode(data.code);
    await loadData();
  }

  async function handleRevoke(bookingId: string) {
    setError(null);
    const res = await fetch("/api/admin/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ booking_id: bookingId }),
    });
    if (!res.ok) {
      setError("Failed to revoke access.");
      return;
    }
    await loadData();
  }

  return (
    <div className="mt-8 space-y-10">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {revealedCode && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-900">
            One-Time Invite Code (copy now — it will not be shown again):
          </p>
          <p className="mt-1 font-mono text-lg font-semibold text-amber-950">
            {revealedCode}
          </p>
        </div>
      )}

      <section className="rounded-lg border border-stone-200 bg-white p-6">
        <h2 className="text-lg font-medium text-stone-900">Create Booking</h2>
        <form onSubmit={handleCreateBooking} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Customer Name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Customer Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Phone (optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Event Type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            type="date"
            required
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="rounded-md border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
          >
            Create Booking
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-6">
        <h2 className="text-lg font-medium text-stone-900">Bookings</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 text-stone-500">
              <tr>
                <th className="py-2">Customer</th>
                <th className="py-2">Event</th>
                <th className="py-2">Date</th>
                <th className="py-2">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-2 font-medium text-stone-900">{b.customer_name}</td>
                  <td className="py-2 text-stone-600">{b.event_type}</td>
                  <td className="py-2 text-stone-600">{b.event_date}</td>
                  <td className="py-2 capitalize text-stone-600">{b.status}</td>
                  <td className="py-2 space-x-2">
                    <button
                      type="button"
                      onClick={() => handleGenerateInvite(b.id)}
                      className="rounded border border-stone-300 px-2.5 py-1 text-xs font-medium hover:bg-stone-100"
                    >
                      Generate Invite
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRevoke(b.id)}
                      className="rounded border border-red-300 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      Revoke
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-6">
        <h2 className="text-lg font-medium text-stone-900">Audit Log</h2>
        <div className="mt-4 max-h-64 overflow-y-auto text-xs text-stone-600">
          {logs.map((l) => (
            <div key={l.id} className="border-b border-stone-100 py-1.5">
              <span className="font-mono">{l.created_at}</span> —{" "}
              <span className="font-medium text-stone-900">{l.action}</span> ({l.entity})
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
