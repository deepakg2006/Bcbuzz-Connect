'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../hooks/useAuth';
import { LoadingSpinner } from '../../components/Feedback';

export default function DashboardRedirectPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role === 'admin') router.replace('/dashboard/admin');
    else if (user.role === 'host') router.replace('/dashboard/host');
    else router.replace('/dashboard/customer');
  }, [user, loading, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fafafa]">
      <LoadingSpinner label="Opening your dashboard..." />
    </div>
  );
}
