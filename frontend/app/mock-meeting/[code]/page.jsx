'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Video, AlertTriangle } from 'lucide-react';
import { Suspense } from 'react';
import { Navbar } from '../../../components/Navbar';
import { Button } from '../../../components/Button';

function MockMeetingContent() {
  const { code } = useParams();
  const params = useSearchParams();
  const role = params.get('role') || 'participant';

  return (
    <div className="max-w-xl mx-auto bg-white rounded-xl border border-zinc-200 p-8 text-center shadow-sm">
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium mb-4">
        <AlertTriangle className="h-3.5 w-3.5" /> Development Mock Meeting Provider
      </div>
      <div className="h-14 w-14 mx-auto rounded-2xl bg-zinc-900 text-white flex items-center justify-center mb-4">
        <Video className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-semibold text-zinc-900">Meeting Room: {code}</h1>
      <p className="text-sm text-zinc-500 mt-2">
        Joined as <span className="font-medium text-zinc-900 capitalize">{role}</span>.
      </p>
      <p className="text-sm text-zinc-600 mt-4 leading-relaxed">
        This placeholder room is generated when no live Google Meet, Zoom, or Microsoft Teams
        credentials are configured in <code className="bg-zinc-100 px-1.5 py-0.5 rounded text-xs">backend/.env</code>.
        It is not connected to a real video call.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/dashboard">
          <Button variant="secondary">Return to Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}

export default function MockMeetingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <Suspense fallback={null}>
          <MockMeetingContent />
        </Suspense>
      </main>
    </div>
  );
}
