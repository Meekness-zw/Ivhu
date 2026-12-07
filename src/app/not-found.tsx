import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 px-3 pt-3 pb-24 sm:px-5">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col items-center justify-center rounded-[36px] bg-white px-6 py-32 text-center">
        <p className="text-sm text-stone">/ 404</p>
        <h1 className="mt-4 text-5xl tracking-[-0.03em] sm:text-7xl">
          Lost in the <span className="font-serif italic">garden</span>
        </h1>
        <p className="mt-4 text-ink-soft">We couldn&apos;t find that page.</p>
        <Link href="/shop" className="mt-8 rounded-full bg-ink px-6 py-3 text-sm text-white transition hover:bg-moss">
          Back to the shop
        </Link>
      </div>
    </main>
  );
}
