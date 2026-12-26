'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Calendar,
  LayoutDashboard,
  Clock,
  History,
  User,
  Users,
  Settings,
  Package,
  CalendarClock,
  LogOut,
  ShieldCheck,
  Home,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from './Feedback';

const NAV_BY_ROLE = {
  customer: [
    { href: '/dashboard/customer', label: 'Overview', icon: LayoutDashboard },
    { href: '/dashboard/customer/upcoming', label: 'Upcoming Meetings', icon: CalendarClock },
    { href: '/dashboard/customer/history', label: 'Previous Meetings', icon: History },
    { href: '/dashboard/customer/profile', label: 'Profile Settings', icon: User },
  ],
  host: [
    { href: '/dashboard/host', label: 'Overview', icon: LayoutDashboard },
    { href: '/dashboard/host/calendar', label: 'Calendar', icon: Calendar },
    { href: '/dashboard/host/meetings', label: 'Meetings & Controls', icon: CalendarClock },
    { href: '/dashboard/host/availability', label: 'Availability', icon: Clock },
    { href: '/dashboard/host/customers', label: 'Customers', icon: Users },
  ],
  admin: [
    { href: '/dashboard/admin', label: 'Overview', icon: LayoutDashboard },
    { href: '/dashboard/admin/products', label: 'Products', icon: Package },
    { href: '/dashboard/admin/hosts', label: 'Hosts', icon: ShieldCheck },
    { href: '/dashboard/admin/customers', label: 'Customers', icon: Users },
    { href: '/dashboard/admin/bookings', label: 'All Bookings', icon: CalendarClock },
    { href: '/dashboard/admin/settings', label: 'Platform Settings', icon: Settings },
  ],
};

export function DashboardShell({ allowedRoles, title, subtitle, children }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa]">
        <LoadingSpinner label="Loading workspace..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa] p-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-8 max-w-md w-full text-center shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900">Sign in required</h2>
          <p className="text-sm text-zinc-500 mt-1">
            Please log in to access your BCBUZZ Connect dashboard.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800"
            >
              Sign in
            </Link>
            <Link
              href="/"
              className="px-4 py-2 text-sm font-medium border border-zinc-200 rounded-lg hover:bg-zinc-50"
            >
              Back home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const homeMap = {
      customer: '/dashboard/customer',
      host: '/dashboard/host',
      admin: '/dashboard/admin',
    };
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa] p-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-8 max-w-md w-full text-center shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900">Access restricted</h2>
          <p className="text-sm text-zinc-500 mt-1">
            Your account ({user.role}) does not have permission to view this section.
          </p>
          <Link
            href={homeMap[user.role] || '/'}
            className="mt-5 inline-block px-4 py-2 text-sm font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800"
          >
            Go to my dashboard
          </Link>
        </div>
      </div>
    );
  }

  const navItems = NAV_BY_ROLE[user.role] || [];

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#fafafa]">
      {/* Sidebar */}
      <aside className="lg:w-64 lg:min-h-screen bg-white border-b lg:border-b-0 lg:border-r border-zinc-200 flex flex-col">
        <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-100">
          <Link href="/" className="flex items-center gap-2 font-semibold text-zinc-900 text-sm">
            <span className="h-7 w-7 rounded-md bg-zinc-900 text-white flex items-center justify-center">
              <Calendar className="h-3.5 w-3.5" />
            </span>
            <span>BCBUZZ Connect</span>
          </Link>
          <span className="text-[11px] uppercase tracking-wider font-medium px-2 py-0.5 rounded bg-zinc-100 text-zinc-600">
            {user.role}
          </span>
        </div>

        <nav className="flex-1 p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-zinc-900 text-white font-medium'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex flex-col gap-2 p-4 border-t border-zinc-100">
          <div className="px-2">
            <p className="text-sm font-medium text-zinc-900 truncate">{user.full_name}</p>
            <p className="text-xs text-zinc-500 truncate">{user.email}</p>
          </div>
          <div className="flex items-center gap-1 pt-1">
            <Link
              href="/"
              className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs text-zinc-600 hover:bg-zinc-100 rounded-md"
            >
              <Home className="h-3.5 w-3.5" />
              Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
          {(title || subtitle) && (
            <div className="mb-6">
              {title && <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{title}</h1>}
              {subtitle && <p className="text-sm text-zinc-500 mt-1">{subtitle}</p>}
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
