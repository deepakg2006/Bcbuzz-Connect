'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, Clock, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { Button } from '../components/Button';
import { fetchProducts } from '../services/productService';

export default function LandingPage() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProducts()
      .then(setProducts)
      .catch(() => setError('Backend API is currently offline. Start the server to load live products.'));
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-white border-b border-zinc-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-teal-700 mb-3">
                BCBUZZ Connect
              </p>
              <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-900 leading-[1.1]">
                Schedule product demos without the back-and-forth.
              </h1>
              <p className="text-base sm:text-lg text-zinc-600 mt-5 leading-relaxed">
                Explore our three flagship products, pick an available specialist host, and book a
                confirmed session with real-time conflict protection.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/book">
                  <Button size="lg">
                    Book a Demo
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/products">
                  <Button variant="secondary" size="lg">
                    Explore Products
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Products preview */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
                Our three core products
              </h2>
              <p className="text-sm text-zinc-500 mt-1">
                Select a product to view features, assigned specialists, and open time slots.
              </p>
            </div>
            <Link href="/products" className="text-sm font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1">
              View all details <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {error ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
              {error}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="bg-white rounded-xl border border-zinc-200 p-6 flex flex-col hover:border-zinc-300 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-medium text-teal-700 bg-teal-50 border border-teal-100 px-2 py-0.5 rounded-md">
                      {product.default_duration_minutes} min demo
                    </span>
                    <span className="text-xs text-zinc-500">
                      {product.hosts?.length || 0} specialist{product.hosts?.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-zinc-900">{product.name}</h3>
                  <p className="text-sm text-zinc-500 mt-2 flex-1">{product.tagline || product.description}</p>
                  <div className="mt-6 pt-4 border-t border-zinc-100 flex items-center justify-between gap-2">
                    <Link
                      href={`/products/${product.slug}`}
                      className="text-sm font-medium text-zinc-700 hover:text-zinc-900"
                    >
                      Details
                    </Link>
                    <Link href={`/book?product=${product.slug}`}>
                      <Button size="sm">Schedule</Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* How it works */}
        <section className="border-t border-zinc-200 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900 mb-8">
              Built for reliable scheduling
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  icon: Calendar,
                  title: 'Live availability',
                  desc: 'Slots respect weekly host schedules, blocked dates, and buffer times.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Zero double bookings',
                  desc: 'Transactional PostgreSQL checks and exclusion constraints guard every slot.',
                },
                {
                  icon: SlidersHorizontal,
                  title: 'Full host controls',
                  desc: 'Start, end, extend, or reduce meeting duration with instant conflict validation.',
                },
                {
                  icon: Clock,
                  title: 'Complete audit trail',
                  desc: 'Every booking change and duration update is logged and notified.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="space-y-2">
                    <div className="h-9 w-9 rounded-lg bg-zinc-100 text-zinc-700 flex items-center justify-center">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-900">{item.title}</h3>
                    <p className="text-sm text-zinc-500 leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
