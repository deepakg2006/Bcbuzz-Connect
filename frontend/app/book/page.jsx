'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Calendar, CheckCircle2, Clock, User, Video } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { Button } from '../../components/Button';
import { LoadingSpinner } from '../../components/Feedback';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { fetchProducts } from '../../services/productService';
import { fetchAvailableSlots } from '../../services/availabilityService';
import { createBooking } from '../../services/bookingService';

function getTomorrowIsoDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function BookingFlow() {
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedHost, setSelectedHost] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getTomorrowIsoDate());
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [slotTimezone, setSlotTimezone] = useState('UTC');

  const [form, setForm] = useState({
    customer_name: '',
    customer_email: '',
    customer_company: '',
    customer_phone: '',
    notes: '',
    provider: 'mock',
  });

  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProducts()
      .then((list) => {
        setProducts(list);
        const paramProduct = searchParams.get('product');
        const paramHost = searchParams.get('host');
        if (paramProduct) {
          const matched = list.find((p) => p.slug === paramProduct || p.id === paramProduct);
          if (matched) {
            setSelectedProduct(matched);
            if (paramHost) {
              const mh = matched.hosts?.find((h) => h.id === paramHost);
              if (mh) setSelectedHost(mh);
            }
          }
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingProducts(false));
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customer_name: prev.customer_name || user.full_name || '',
        customer_email: prev.customer_email || user.email || '',
        customer_company: prev.customer_company || user.company || '',
        customer_phone: prev.customer_phone || user.phone || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!selectedHost || !selectedProduct || !selectedDate) {
      setSlots([]);
      return;
    }
    setLoadingSlots(true);
    setSelectedSlot(null);
    fetchAvailableSlots({
      hostId: selectedHost.id,
      productId: selectedProduct.id,
      date: selectedDate,
    })
      .then((res) => {
        setSlots(res.slots || []);
        setSlotTimezone(res.timezone || 'UTC');
      })
      .catch((err) => {
        setSlots([]);
        toast.error(err.message);
      })
      .finally(() => setLoadingSlots(false));
  }, [selectedHost, selectedProduct, selectedDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please sign in or register to confirm your booking.');
      return;
    }
    if (!selectedProduct || !selectedHost || !selectedSlot) {
      toast.error('Please select a product, host, and time slot.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const booking = await createBooking({
        product_id: selectedProduct.id,
        host_id: selectedHost.id,
        start_time: selectedSlot.start_time,
        duration_minutes: selectedProduct.default_duration_minutes,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        ...form,
      });
      setConfirmation(booking);
      toast.success('Meeting booked and confirmed!');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-xl border border-zinc-200 p-8 shadow-sm">
        <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-semibold text-zinc-900">Booking confirmed</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Reference code: <span className="font-mono font-semibold text-zinc-900">{confirmation.reference_code}</span>
        </p>

        <div className="mt-6 space-y-3 rounded-lg bg-zinc-50 border border-zinc-200 p-5 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-zinc-500">Product</span>
            <span className="font-medium text-zinc-900">{confirmation.product_name}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-zinc-500">Host</span>
            <span className="font-medium text-zinc-900">{confirmation.host_name}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-zinc-500">Date & Time</span>
            <span className="font-medium text-zinc-900">
              {new Date(confirmation.start_time).toLocaleString()} ({confirmation.duration_minutes} min)
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-zinc-500">Meeting Provider</span>
            <span className="font-medium text-zinc-900">
              {confirmation.provider} {confirmation.is_mock ? '(Dev Mock Link)' : ''}
            </span>
          </div>
          {confirmation.join_url && (
            <div className="pt-3 border-t border-zinc-200">
              <span className="text-xs text-zinc-500 block mb-1">Meeting Link</span>
              <a
                href={confirmation.join_url}
                target="_blank"
                rel="noreferrer"
                className="text-teal-700 hover:underline break-all font-medium"
              >
                {confirmation.join_url}
              </a>
              {confirmation.is_mock && (
                <p className="text-xs text-amber-700 mt-1">
                  This is a development mock link. Real Google Meet/Zoom/Teams URLs are generated when API credentials are configured in backend/.env.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/dashboard/customer/upcoming">
            <Button>View My Meetings</Button>
          </Link>
          <Button
            variant="secondary"
            onClick={() => {
              setConfirmation(null);
              setSelectedSlot(null);
            }}
          >
            Book Another Demo
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">Book a Product Demo</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Select a product, choose an available host, and pick a time slot that works for you.
        </p>
      </div>

      {!authLoading && !user && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-amber-900">
            You can browse availability freely. Sign in or create an account to confirm your booking.
          </p>
          <div className="flex gap-2">
            <Link href="/login">
              <Button size="sm" variant="secondary">Sign in</Button>
            </Link>
            <Link href="/register">
              <Button size="sm">Register</Button>
            </Link>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      {loadingProducts ? (
        <LoadingSpinner label="Loading booking options..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: Product */}
            <section className="bg-white rounded-xl border border-zinc-200 p-6">
              <h2 className="text-sm font-semibold text-zinc-900 mb-3 flex items-center gap-2">
                <span className="h-5 w-5 rounded-full bg-zinc-900 text-white text-xs flex items-center justify-center">1</span>
                Select a product
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {products.map((p) => {
                  const active = selectedProduct?.id === p.id;
                  return (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => {
                        setSelectedProduct(p);
                        setSelectedHost(null);
                        setSelectedSlot(null);
                      }}
                      className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-zinc-200 hover:border-zinc-400 bg-white text-zinc-900'
                      }`}
                    >
                      <p className="text-sm font-semibold">{p.name}</p>
                      <p className={`text-xs mt-1 ${active ? 'text-zinc-300' : 'text-zinc-500'}`}>
                        {p.default_duration_minutes} min session
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Host */}
            {selectedProduct && (
              <section className="bg-white rounded-xl border border-zinc-200 p-6">
                <h2 className="text-sm font-semibold text-zinc-900 mb-3 flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-zinc-900 text-white text-xs flex items-center justify-center">2</span>
                  Choose a specialist host
                </h2>
                {selectedProduct.hosts?.length ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedProduct.hosts.map((h) => {
                      const active = selectedHost?.id === h.id;
                      return (
                        <button
                          type="button"
                          key={h.id}
                          onClick={() => {
                            setSelectedHost(h);
                            setSelectedSlot(null);
                          }}
                          className={`text-left p-4 rounded-lg border transition-colors cursor-pointer flex items-start gap-3 ${
                            active
                              ? 'border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900'
                              : 'border-zinc-200 hover:border-zinc-400 bg-white'
                          }`}
                        >
                          <div className="h-9 w-9 rounded-full bg-zinc-100 text-zinc-600 flex items-center justify-center shrink-0">
                            <User className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-zinc-900">{h.full_name}</p>
                            <p className="text-xs text-zinc-500">{h.job_title || 'Product Specialist'}</p>
                            <p className="text-xs text-zinc-400 mt-0.5">{h.timezone}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-zinc-500">No hosts are assigned to this product yet.</p>
                )}
              </section>
            )}

            {/* Step 3: Date & Slot */}
            {selectedHost && (
              <section className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
                <h2 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-zinc-900 text-white text-xs flex items-center justify-center">3</span>
                  Pick a date and time
                </h2>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Date</label>
                    <input
                      type="date"
                      value={selectedDate}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900"
                    />
                  </div>
                  <p className="text-xs text-zinc-500 sm:pt-5">
                    Host timezone: <span className="font-medium text-zinc-700">{slotTimezone}</span>
                  </p>
                </div>

                {loadingSlots ? (
                  <LoadingSpinner label="Checking available slots..." />
                ) : slots.length === 0 ? (
                  <p className="text-sm text-zinc-500 py-4 border border-dashed border-zinc-200 rounded-lg text-center">
                    No open slots on this date. Try another weekday.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                    {slots.map((slot) => {
                      const active = selectedSlot?.start_time === slot.start_time;
                      return (
                        <button
                          type="button"
                          key={slot.start_time}
                          onClick={() => setSelectedSlot(slot)}
                          className={`py-2 px-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-900'
                          }`}
                        >
                          {slot.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Step 4: Details Form */}
            {selectedSlot && (
              <section className="bg-white rounded-xl border border-zinc-200 p-6">
                <h2 className="text-sm font-semibold text-zinc-900 mb-4 flex items-center gap-2">
                  <span className="h-5 w-5 rounded-full bg-zinc-900 text-white text-xs flex items-center justify-center">4</span>
                  Your details
                </h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">Full name *</label>
                      <input
                        required
                        type="text"
                        value={form.customer_name}
                        onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">Email *</label>
                      <input
                        required
                        type="email"
                        value={form.customer_email}
                        onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">Company</label>
                      <input
                        type="text"
                        value={form.customer_company}
                        onChange={(e) => setForm({ ...form, customer_company: e.target.value })}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">Meeting platform</label>
                      <select
                        value={form.provider}
                        onChange={(e) => setForm({ ...form, provider: e.target.value })}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:border-zinc-900 bg-white"
                      >
                        <option value="mock">Development Mock Room</option>
                        <option value="google_meet">Google Meet (if configured)</option>
                        <option value="zoom">Zoom (if configured)</option>
                        <option value="teams">Microsoft Teams (if configured)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 mb-1">Notes / agenda (optional)</label>
                    <textarea
                      rows={3}
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      placeholder="What would you like to focus on during the demo?"
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:border-zinc-900"
                    />
                  </div>
                  <Button type="submit" size="lg" disabled={submitting || !user} className="w-full sm:w-auto">
                    {submitting ? 'Confirming booking...' : 'Confirm Booking'}
                  </Button>
                </form>
              </section>
            )}
          </div>

          {/* Summary sidebar */}
          <aside className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-zinc-200 p-6 sticky top-24 space-y-4">
              <h3 className="text-sm font-semibold text-zinc-900">Booking summary</h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-2.5 text-zinc-600">
                  <Calendar className="h-4 w-4 shrink-0 mt-0.5 text-zinc-400" />
                  <div>
                    <p className="text-xs text-zinc-400">Product</p>
                    <p className="font-medium text-zinc-900">{selectedProduct?.name || 'Not selected'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 text-zinc-600">
                  <User className="h-4 w-4 shrink-0 mt-0.5 text-zinc-400" />
                  <div>
                    <p className="text-xs text-zinc-400">Specialist Host</p>
                    <p className="font-medium text-zinc-900">{selectedHost?.full_name || 'Not selected'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 text-zinc-600">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5 text-zinc-400" />
                  <div>
                    <p className="text-xs text-zinc-400">Time Slot</p>
                    <p className="font-medium text-zinc-900">
                      {selectedSlot
                        ? `${selectedDate} at ${selectedSlot.label} (${selectedSlot.duration_minutes} min)`
                        : 'Not selected'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 text-zinc-600">
                  <Video className="h-4 w-4 shrink-0 mt-0.5 text-zinc-400" />
                  <div>
                    <p className="text-xs text-zinc-400">Provider</p>
                    <p className="font-medium text-zinc-900 capitalize">{form.provider.replace('_', ' ')}</p>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default function BookPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 px-4 sm:px-6 py-10">
        <Suspense fallback={<LoadingSpinner label="Loading booking page..." />}>
          <BookingFlow />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
