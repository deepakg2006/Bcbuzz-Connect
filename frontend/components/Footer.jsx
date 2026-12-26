import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-white mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-zinc-500">
        <div>
          <span className="font-medium text-zinc-900">BCBUZZ Connect</span>
          <span className="mx-2 text-zinc-300">|</span>
          <span>Product demonstration scheduling platform</span>
        </div>
        <div className="flex items-center gap-5">
          <Link href="/products" className="hover:text-zinc-900">
            Products
          </Link>
          <Link href="/book" className="hover:text-zinc-900">
            Book a Demo
          </Link>
          <Link href="/login" className="hover:text-zinc-900">
            Sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}
