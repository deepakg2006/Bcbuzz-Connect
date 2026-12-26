'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Calendar, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from './Button';

function getDashboardHome(role) {
  if (role === 'admin') return '/dashboard/admin';
  if (role === 'host') return '/dashboard/host';
  return '/dashboard/customer';
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, loading } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 text-zinc-900 font-semibold tracking-tight">
          <span className="h-8 w-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center">
            <Calendar className="h-4 w-4" />
          </span>
          <span>BCBUZZ Connect</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-600">
          <Link
            href="/products"
            className={`hover:text-zinc-900 transition-colors ${pathname?.startsWith('/products') ? 'text-zinc-900 font-medium' : ''}`}
          >
            Products
          </Link>
          <Link
            href="/book"
            className={`hover:text-zinc-900 transition-colors ${pathname?.startsWith('/book') ? 'text-zinc-900 font-medium' : ''}`}
          >
            Book a Demo
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          {loading ? (
            <div className="h-8 w-20 bg-zinc-100 rounded-lg animate-pulse" />
          ) : user ? (
            <>
              <Link href={getDashboardHome(user.role)}>
                <Button variant="secondary" size="sm">
                  Dashboard
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout} title="Log out">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="primary" size="sm">
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
