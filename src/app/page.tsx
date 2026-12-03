import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-xs uppercase tracking-[0.25em] text-stone-500">
        Private Studio Portal
      </p>
      <h1 className="mt-3 font-serif text-3xl font-semibold text-stone-900">
        Bridal Skin &amp; Prep
      </h1>
      <p className="mt-4 max-w-md text-sm text-stone-600">
        Access is by studio-issued single-use invite only.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link
          href="/redeem"
          className="rounded-md bg-stone-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-800"
        >
          Redeem Invite
        </Link>
        <Link
          href="/admin/login"
          className="rounded-md border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
        >
          Studio Admin
        </Link>
      </div>
    </main>
  );
}
